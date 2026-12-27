#!/usr/bin/env node
/**
 * Importador de Respostas TypeForm C.A.S.A. (Form hoK1IYVf)
 * Vincula respostas diretamente aos visitantes do Fingerprint e promove a Leads no CRM
 * node --env-file=.env.local scripts/agrelli-import-typeform-local.mjs [--apply-local] --tenant=<uuid>
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { parseEnv } from 'node:util';
import { createHmac, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { z } from 'zod';
import { cleanCampaignName, cleanContentName, localConfig } from './agrelli-import-fingerprint-local.mjs';

const FORM_ID = 'hoK1IYVf';

export function normalizeTypeformResponse(raw, hmac, tenant, environment) {
  const responseId = raw.response_id || raw.token;
  const submittedAt = raw.submitted_at;
  const hidden = raw.hidden || {};
  const answers = raw.answers || [];
  const variables = raw.variables || [];

  // Extração de dados de contato
  const firstName = answers.find(a => a.field?.ref === 'cap_contact_first_name')?.text?.trim() || '';
  const lastName = answers.find(a => a.field?.ref === 'cap_contact_last_name')?.text?.trim() || '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  const phone = answers.find(a => a.field?.type === 'phone_number')?.phone_number?.trim() || null;
  const email = answers.find(a => a.field?.type === 'email')?.email?.trim()?.toLowerCase() || null;

  // Extração de perguntas de qualificação
  const fit1 = answers.find(a => a.field?.ref === 'cap_fit1_situacao_atual')?.choice?.label || null;
  const fit2 = answers.find(a => a.field?.ref === 'cap_fit2_experiencia_imoveis')?.choice?.label || null;
  const fit3 = answers.find(a => a.field?.ref === 'cap_fit3_capacidade_investimento')?.choice?.label || null;
  const fit4 = answers.find(a => a.field?.ref === 'cap_fit4_disponibilidade_tempo')?.choice?.label || null;
  const temp1 = answers.find(a => a.field?.ref === 'cap_temp1_busca_ativa')?.choice?.label || null;
  const temp2 = answers.find(a => a.field?.ref === 'cap_temp2_urgencia_timing')?.choice?.label || null;
  const temp3 = answers.find(a => a.field?.ref === 'cap_temp3_consciencia_produto')?.choice?.label || null;

  // Extração de variáveis de inteligência calculadas pelo TypeForm
  const leadScoring = variables.find(v => v.key === 'prd_resultado_lead_scoring')?.text || 'DESQUALIFICADO';
  const rota = variables.find(v => v.key === 'prd_resultado_rota')?.text || 'PADRAO_FORM';
  const temperatura = variables.find(v => v.key === 'prd_resultado_temperatura')?.text || 'FRIO';
  const sqlStatus = variables.find(v => v.key === 'prd_resultado_sql')?.text || 'PENDENTE_CRM';
  const scoreFit = variables.find(v => v.key === 'prd_score_fit')?.number ?? 0;
  const scoreLead = variables.find(v => v.key === 'prd_score_lead')?.number ?? 0;
  const scoreTemp = variables.find(v => v.key === 'prd_score_temperatura')?.number ?? 0;

  // Rastreamento e identidade de hardware
  const rawFp = hidden.fingerprint || hidden.visitor_id || null;
  const visitorHmac = rawFp ? hmac('visitor', environment + ':' + rawFp) : null;
  const responseHmac = hmac('response', 'typeform:' + FORM_ID + ':' + responseId);

  // Atribuição de mídia decodificada
  const attribution = {
    utm_campaign: cleanCampaignName(hidden.utm_campaign),
    utm_campaign_raw: hidden.utm_campaign || null,
    utm_content: cleanContentName(hidden.utm_content),
    utm_source: hidden.utm_source ? hidden.utm_source.slice(0, 80) : null,
    utm_medium: hidden.utm_medium ? hidden.utm_medium.split('|')[0]?.slice(0, 80) : null,
    utm_term: hidden.utm_term ? hidden.utm_term.slice(0, 80) : null,
    utm_id: hidden.utm_id ? hidden.utm_id.slice(0, 80) : null,
    fbclid: hidden.fbclid || null
  };

  return {
    response_id: responseId,
    submitted_at: submittedAt,
    response_hmac: responseHmac,
    visitor_fp: rawFp,
    visitor_hmac: visitorHmac,
    lead: {
      first_name: firstName,
      last_name: lastName,
      full_name: fullName,
      phone,
      email,
      fit: { fit1, fit2, fit3, fit4 },
      temperature_answers: { temp1, temp2, temp3 },
      scores: {
        lead_scoring: leadScoring,
        rota,
        temperatura,
        sql_status: sqlStatus,
        score_fit: scoreFit,
        score_lead: scoreLead,
        score_temp: scoreTemp
      }
    },
    attribution
  };
}

export async function main(args = process.argv.slice(2)) {
  const tenant = z.string().uuid().parse(args.find(a => a.startsWith('--tenant='))?.slice(9));
  const apply = args.includes('--apply-local');
  const secrets = {
    ...parseEnv(readFileSync(homedir() + '/.dsh/env', 'utf8')),
    ...parseEnv(readFileSync(homedir() + '/.hermes/.env', 'utf8'))
  };

  const token = secrets.TYPEFORM_ACCESS_TOKEN || secrets.TYPEFORM_API_TOKEN;
  const secret = secrets.HERMES_RECEIPT_IDENTITY_HMAC_KEY;
  if (!token || !secret || secret.length < 32) throw new Error('configured_typeform_and_hmac_keys_required');

  const environment = 'fingerprint:us:ae_N5UbzLrecQilPHFI';
  const hmac = (kind, value) => createHmac('sha256', secret).update(JSON.stringify(['agrelli.local.fp.v1', tenant, 'fingerprint:us', kind, value])).digest('hex');

  const c = new pg.Client(localConfig(process.env.SUPABASE_DB_URL));
  await c.connect();

  try {
    const orgRes = await c.query('select o.id, o.display_name as name from public.organizations o where o.id=$1', [tenant]);
    if (orgRes.rowCount !== 1) throw new Error('tenant_membership_required');

    // Busca respostas dos últimos 7 dias
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const url = `https://api.typeform.com/forms/${FORM_ID}/responses?since=${encodeURIComponent(sevenDaysAgo)}&page_size=100`;

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`typeform_http_${res.status}`);
    const body = await res.json();
    const rawResponses = body.items || [];

    const normalized = rawResponses.map(r => normalizeTypeformResponse(r, hmac, tenant, environment)).filter(Boolean);
    const received = new Date().toISOString();

    const summary = {
      mode: apply ? 'apply-local' : 'dry-run',
      tenant: orgRes.rows[0],
      form_id: FORM_ID,
      total_fetched: rawResponses.length,
      with_fingerprint: normalized.filter(n => n.visitor_fp).length,
      sample_leads: normalized.slice(0, 3).map(n => ({
        name: n.lead.full_name,
        phone: n.lead.phone,
        email: n.lead.email,
        score: n.lead.scores.lead_scoring,
        rota: n.lead.scores.rota,
        has_visitor_match: !!n.visitor_hmac
      }))
    };

    if (!apply) {
      process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
      return;
    }

    await c.query('begin');
    try {
      await c.query('select pg_advisory_xact_lock(hashtext($1))', ['agrelli.typeform:' + tenant]);

      let importedSources = 0;
      let matchedVisitors = 0;
      let upsertedContacts = 0;
      let journeyEventsCount = 0;

      for (const item of normalized) {
        const payloadDigest = createHash('sha256').update(JSON.stringify(item)).digest('hex');

        // 1. Inserção imutável em agrelli_source.source_records
        await c.query(
          "insert into agrelli_source.source_records(organization_id,namespace,object_type,external_id_hmac,source_revision,content_sha256,occurred_at,received_at,imported_at,clock_quality,payload_class,import_mode) values($1,$2,'typeform_response',$3,1,$4,$5,$6,$6,'provider_event','minimized',true) on conflict do nothing",
          [tenant, 'typeform:' + FORM_ID, item.response_hmac, payloadDigest, item.submitted_at, received]
        );
        importedSources++;

        const source = (await c.query(
          'select id from agrelli_source.source_records where organization_id=$1 and namespace=$2 and object_type=$3 and external_id_hmac=$4 and source_revision=1',
          [tenant, 'typeform:' + FORM_ID, 'typeform_response', item.response_hmac]
        )).rows[0];
        if (!source) continue;

        // 2. Localização do visitante no banco via visitor_id_hmac
        let visitorId = null;
        if (item.visitor_hmac) {
          const vRow = (await c.query(
            'select id from agrelli_identity.visitor_identities where organization_id=$1 and visitor_id_hmac=$2',
            [tenant, item.visitor_hmac]
          )).rows[0];
          if (vRow) {
            visitorId = vRow.id;
            matchedVisitors++;
          }
        }

        // 3. Atualização / Inserção do evento de jornada em agrelli_journey.events
        await c.query(
          `insert into agrelli_journey.events(
            organization_id, source_record_id, visitor_identity_id, source_namespace,
            occurrence_id_hmac, event_type, occurred_at, received_at, page_path,
            trust, consent_state, attributes
          ) values($1, $2, $3, $4, $5, 'form_intent', $6, $7, '/aplicacao-form-v2', 'provider_verified', 'granted', $8::jsonb)
          on conflict(organization_id, source_namespace, occurrence_id_hmac, event_type, event_revision)
          do update set attributes = excluded.attributes`,
          [
            tenant,
            source.id,
            visitorId,
            'typeform:' + FORM_ID,
            item.response_hmac,
            item.submitted_at,
            received,
            JSON.stringify({
              typeform_response_id: item.response_id,
              visitor_fp: item.visitor_fp,
              lead: item.lead,
              attribution: item.attribution,
              ...item.attribution,
              import_contract: 'typeform.responses.v1'
            })
          ]
        );
        journeyEventsCount++;

        // 4. Promoção de Identidade no CRM: public.contacts (ANTI-DUPLICAÇÃO)
        if (item.lead.phone || item.lead.email) {
          const cleanPhone = item.lead.phone;
          const cleanEmail = item.lead.email;

          // Busca contato existente por telefone ou e-mail na mesma organização
          const existing = (await c.query(
            `select id, name, tags, source_metadata from public.contacts
             where organization_id = $1 and is_merged_into is null
             and (
               ($2::text is not null and phone_number = $2)
               or ($3::text is not null and email_normalized = $3)
             ) limit 1`,
            [tenant, cleanPhone, cleanEmail]
          )).rows[0];

          const scoreTag = item.lead.scores.lead_scoring ? `score:${item.lead.scores.lead_scoring.toLowerCase()}` : 'score:lead';
          const rotaTag = item.lead.scores.rota ? `rota:${item.lead.scores.rota.toLowerCase()}` : null;
          const newTags = ['typeform', 'vsl2', scoreTag, rotaTag].filter(Boolean);

          if (existing) {
            // Contato já existe: atualiza enriquecendo com a aplicação, sem duplicar!
            const mergedTags = Array.from(new Set([...(existing.tags || []), ...newTags]));
            await c.query(
              `update public.contacts
               set name = coalesce(contacts.name, $2),
                   display_name = coalesce(contacts.display_name, $2),
                   tags = $3,
                   last_activity_at = $4,
                   source_metadata = jsonb_set(
                     coalesce(source_metadata, '{}'::jsonb),
                     '{latest_application}',
                     $5::jsonb
                   ),
                   updated_at = now()
               where id = $1`,
              [
                existing.id,
                item.lead.full_name || null,
                mergedTags,
                item.submitted_at,
                JSON.stringify({
                  typeform_response_id: item.response_id,
                  score: item.lead.scores.lead_scoring,
                  rota: item.lead.scores.rota,
                  attribution: item.attribution
                })
              ]
            );
            upsertedContacts++;
          } else {
            // Contato novo: cria com restrição de unicidade
            await c.query(
              `insert into public.contacts(
                 organization_id, name, display_name, email,
                 phone_number, tags, consent, source, source_metadata, custom_fields
               ) values(
                 $1, $2, $2, $3, $4, $5, '{"source": "typeform_c_a_s_a", "status": "granted"}'::jsonb,
                 'typeform', $6::jsonb, $7::jsonb
               ) on conflict do nothing`,
              [
                tenant,
                item.lead.full_name || 'Candidato C.A.S.A.',
                cleanEmail,
                cleanPhone,
                newTags,
                JSON.stringify({
                  agrelli_application_id: item.response_id,
                  first_utm_campaign: item.attribution.utm_campaign,
                  first_utm_content: item.attribution.utm_content,
                  visitor_identity_id: visitorId
                }),
                JSON.stringify({
                  qualification_score: item.lead.scores.score_lead,
                  fit_score: item.lead.scores.score_fit,
                  temperature: item.lead.scores.temperatura,
                  routing: item.lead.scores.rota
                })
              ]
            );
            upsertedContacts++;
          }
        }
      }

      await c.query('commit');

      const result = {
        ...summary,
        imported_sources: importedSources,
        matched_visitors: matchedVisitors,
        upserted_contacts: upsertedContacts,
        journey_events: journeyEventsCount,
        completed: true
      };
      process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    } catch (err) {
      await c.query('rollback');
      throw err;
    }
  } finally {
    await c.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error('Import failed:', error);
    process.exit(1);
  });
}
