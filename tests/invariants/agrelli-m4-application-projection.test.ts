import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const container = process.env.TEST_DB_CONTAINER;
if (!container) throw new Error("TEST_DB_CONTAINER not set — rode via pnpm test:db");

const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
  max: 8,
});

const run = randomUUID().slice(0, 8);
const ORG_A = randomUUID();
const ORG_B = randomUUID();
let pipelineA = "";
let stageA = "";
let pipelineB = "";
let stageB = "";

async function seedOrg(org: string, suffix: string) {
  await pool.query(
    `insert into public.organizations(id, slug, legal_name, display_name)
     values ($1, $2, 'M4 Synthetic LTDA', 'M4 Synthetic')`,
    [org, `m4-synthetic-${run}-${suffix}`],
  );
  const pipeline = await pool.query<{ id: string }>(
    `insert into public.crm_pipelines(organization_id, name, slug, position)
     values ($1, 'Funil M4', $2, 1) returning id`,
    [org, `m4-pipeline-${run}-${suffix}`],
  );
  const stage = await pool.query<{ id: string }>(
    `insert into public.crm_stages(organization_id, pipeline_id, name, slug, position)
     values ($1, $2, 'Entrada M4', $3, 1) returning id`,
    [org, pipeline.rows[0]!.id, `m4-stage-${run}-${suffix}`],
  );
  return { pipeline: pipeline.rows[0]!.id, stage: stage.rows[0]!.id };
}

async function asWorker<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, values: unknown[] = []) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("set local role agrelli_worker");
    const result = await client.query<T>(sql, values);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

function projection(name: string, pipeline = pipelineA, stage = stageA) {
  return {
    name,
    email: `m4-${run}@example.invalid`,
    phone_number: "+5511999990000",
    lead_title: `Aplicação M4 ${run}`,
    pipeline_id: pipeline,
    stage_id: stage,
  };
}

beforeAll(async () => {
  const a = await seedOrg(ORG_A, "a");
  const b = await seedOrg(ORG_B, "b");
  pipelineA = a.pipeline;
  stageA = a.stage;
  pipelineB = b.pipeline;
  stageB = b.stage;
  await pool.query(
    `insert into application.form_bindings(provider, form_id, organization_id, pipeline_id, stage_id)
     values ('m4-test', $1, $2, $3, $4), ('m4-test', $5, $6, $7, $8)`,
    [`form-a-${run}`, ORG_A, pipelineA, stageA, `form-b-${run}`, ORG_B, pipelineB, stageB],
  );
});

afterAll(async () => {
  // O banco é descartável e também é recriado por arquivo, mas a fixture não
  // depende disso: remove explicitamente tudo que criou, em ordem de FK.
  await pool.query("delete from integration.reconciliation_attempts where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from integration.receipts where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from integration.outbox where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from application.applications where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from application.form_bindings where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from public.crm_leads where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from public.contacts where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from public.crm_stages where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from public.crm_pipelines where organization_id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.query("delete from public.organizations where id = any($1::uuid[])", [[ORG_A, ORG_B]]);
  await pool.end();
});

describe("M4 Application → CRM no Postgres descartável", () => {
  it("prova os oito alvos, inclusive convergência, isolamento, readback e recuperação", async () => {
    const key = `m4-confirm-${run}`;
    const submittedAt = "2026-09-12T12:00:00.000Z";
    const payload = { name: "Contato M4", consent: true };
    const args = [key, "m4-test", `event-${run}`, `form-a-${run}`, submittedAt, payload];

    // 1–3: receipt + Application canônica + outbox, com duas confirmações concorrentes.
    const [left, right] = await Promise.all([
      asWorker<{ result: { data: Record<string, unknown>; meta: Record<string, unknown> } }>(
        "select application.confirm_application_v1($1,$2,$3,$4,$5,$6,$7) result",
        [...args, randomUUID()],
      ),
      asWorker<{ result: { data: Record<string, unknown>; meta: Record<string, unknown> } }>(
        "select application.confirm_application_v1($1,$2,$3,$4,$5,$6,$7) result",
        [...args, randomUUID()],
      ),
    ]);
    const outcomes = [left.rows[0]!.result, right.rows[0]!.result];
    expect(outcomes.map((r) => r.data.status).sort()).toEqual(["accepted", "duplicate"]);
    const applicationId = String(outcomes[0]!.data.application_id);
    const eventId = String(outcomes[0]!.data.event_id);
    expect(new Set(outcomes.map((r) => r.data.application_id))).toEqual(new Set([applicationId]));
    expect(new Set(outcomes.map((r) => r.data.event_id))).toEqual(new Set([eventId]));
    expect((await pool.query("select count(*)::int n from application.applications where id=$1", [applicationId])).rows[0].n).toBe(1);
    const receipt = await pool.query("select id,state,resource_id,event_id from integration.receipts where boundary='application.confirm_application_v1' and organization_id=$1 and idempotency_key=$2", [ORG_A, key]);
    expect(receipt.rows).toEqual([expect.objectContaining({ state: "committed", resource_id: applicationId, event_id: eventId })]);
    expect((await pool.query("select status,aggregate_id,attempts from integration.outbox where id=$1", [eventId])).rows[0]).toEqual({ status: "pending", aggregate_id: applicationId, attempts: 0 });

    // 5: replay idêntico converge; mesma chave com outro hash é conflito explícito.
    const replay = await asWorker<{ result: { data: Record<string, unknown>; meta: Record<string, unknown> } }>(
      "select application.confirm_application_v1($1,$2,$3,$4,$5,$6,$7) result",
      [...args, randomUUID()],
    );
    expect(replay.rows[0]!.result).toEqual(expect.objectContaining({ data: expect.objectContaining({ status: "duplicate", application_id: applicationId, event_id: eventId }), meta: expect.objectContaining({ duplicate: true }) }));
    await expect(asWorker("select application.confirm_application_v1($1,$2,$3,$4,$5,$6,$7)", [key, "m4-test", `event-${run}`, `form-a-${run}`, submittedAt, { ...payload, name: "hash diferente" }, randomUUID()])).rejects.toMatchObject({ code: "23505" });

    // 8: lease expirada e estado failed podem ser reclamados sem reutilizar token.
    const firstToken = String((await asWorker<{ token: string }>("select integration.claim_projection_v1($1,60) token", [eventId])).rows[0]!.token);
    await pool.query("update integration.outbox set lease_expires_at=clock_timestamp()-interval '1 second' where id=$1", [eventId]);
    const expiredRecovery = String((await asWorker<{ token: string }>("select integration.claim_projection_v1($1,60) token", [eventId])).rows[0]!.token);
    expect(expiredRecovery).not.toBe(firstToken);
    await pool.query("update integration.outbox set status='failed' where id=$1", [eventId]);
    const failureRecovery = String((await asWorker<{ token: string }>("select integration.claim_projection_v1($1,60) token", [eventId])).rows[0]!.token);
    expect(failureRecovery).not.toBe(expiredRecovery);
    expect((await pool.query("select attempts from integration.outbox where id=$1", [eventId])).rows[0].attempts).toBe(3);

    // 7: uma projeção de A não pode apontar para pipeline/stage de B.
    await expect(asWorker("select integration.project_contact_to_crm_v1($1,$2,$3,1)", [eventId, failureRecovery, projection("Invasão M4", pipelineB, stageB)])).rejects.toMatchObject({ code: "22023" });
    expect((await pool.query("select count(*)::int n from contacts where organization_id=$1", [ORG_B])).rows[0].n).toBe(0);

    // 4: uma Application concluída vira exatamente um Contact e um lead do mesmo tenant.
    const projected = await asWorker<{ result: { data: Record<string, unknown>; meta: Record<string, unknown> } }>(
      "select integration.project_contact_to_crm_v1($1,$2,$3,1) result",
      [eventId, failureRecovery, projection("Contato M4")],
    );
    const projectedData = projected.rows[0]!.result.data;
    expect(projectedData.status).toBe("projected");
    const contactId = String(projectedData.crm_contact_id);
    const leadId = String(projectedData.crm_lead_id);
    const visible = await pool.query(
      `select c.id contact_id,c.organization_id,c.name,c.source,c.source_metadata,
              l.id lead_id,l.pipeline_id,l.stage_id,l.title,l.external_id
         from public.contacts c join public.crm_leads l on l.contact_id=c.id
        where c.id=$1 and l.id=$2`,
      [contactId, leadId],
    );
    expect(visible.rows).toEqual([expect.objectContaining({ contact_id: contactId, lead_id: leadId, organization_id: ORG_A, name: "Contato M4", source: "agrelli_application", pipeline_id: pipelineA, stage_id: stageA, external_id: `agrelli-application:${applicationId}` })]);
    expect(visible.rows[0]!.source_metadata).toEqual(expect.objectContaining({ agrelli_application_id: applicationId, agrelli_source_version: 1 }));
    expect((await pool.query("select count(*)::int n from contacts where organization_id=$1 and source_metadata->>'agrelli_application_id'=$2", [ORG_A, applicationId])).rows[0].n).toBe(1);
    expect((await pool.query("select count(*)::int n from crm_leads where organization_id=$1 and external_id=$2", [ORG_A, `agrelli-application:${applicationId}`])).rows[0].n).toBe(1);

    // 6 + evidência de visibilidade: o read model consultável coincide e a reconciliação fecha o recibo.
    const projectionReceiptId = String(projectedData.receipt_id);
    const readback = { crm_contact_id: contactId, crm_lead_id: leadId, applied_version: 1 };
    const reconciled = await asWorker<{ result: { data: Record<string, unknown> } }>(
      "select integration.reconcile_delivery_v1($1,$2,clock_timestamp(),$3) result",
      [projectionReceiptId, readback, randomUUID()],
    );
    expect(reconciled.rows[0]!.result.data).toEqual(expect.objectContaining({ status: "matched", state: "matched", next_action: "none", readback }));
    expect((await pool.query("select state,readback from integration.receipts where id=$1", [projectionReceiptId])).rows[0]).toEqual({ state: "reconciled", readback });
    expect((await pool.query("select state,next_action from integration.reconciliation_attempts where receipt_id=$1", [projectionReceiptId])).rows).toEqual([{ state: "matched", next_action: "none" }]);
    expect((await pool.query("select status,lease_token,lease_expires_at from integration.outbox where id=$1", [eventId])).rows[0]).toEqual({ status: "delivered", lease_token: null, lease_expires_at: null });
    const deliveredReplay = await asWorker<{ result: { data: Record<string, unknown> } }>("select integration.project_contact_to_crm_v1($1,$2,$3,1) result", [eventId, randomUUID(), projection("Contato M4")]);
    expect(deliveredReplay.rows[0]!.result.data.status).toBe("duplicate");
    await expect(asWorker("select integration.project_contact_to_crm_v1($1,$2,$3,1)", [eventId, randomUUID(), projection("Hash distinto")])).rejects.toMatchObject({ code: "23505" });
    await expect(asWorker("select integration.claim_projection_v1($1,null)", [eventId])).rejects.toMatchObject({ code: "22023" });
    const roles = await pool.query("select rolcanlogin,rolinherit,rolbypassrls from pg_roles where rolname like 'agrelli_%'");
    expect(roles.rows.every((r) => !r.rolcanlogin && !r.rolinherit && !r.rolbypassrls)).toBe(true);
    await expect(asWorker("insert into integration.outbox(organization_id,event_type,aggregate_id,source_version) values($1,'application.confirmed_v1',$2,1)", [ORG_A, applicationId])).rejects.toMatchObject({ code: "42501" });
  });
});
