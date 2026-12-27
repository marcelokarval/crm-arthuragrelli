import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

if (!process.env.TEST_DB_CONTAINER) throw new Error("TEST_DB_CONTAINER not set — rode via pnpm test:db");
const pool = new pg.Pool({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres` });
const org = randomUUID();
const otherOrg = randomUUID();
const run = randomUUID().slice(0, 8);
let binding = "";
let contact = "";
let decision = "";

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
  } finally { client.release(); }
}

beforeAll(async () => {
  await pool.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'P1 V2','P1 V2'),($3,$4,'Other','Other')", [org, `p1-v2-${run}`, otherOrg, `p1-v2-other-${run}`]);
  const pipeline = String((await pool.query<{ id: string }>("insert into crm_pipelines(organization_id,name,slug,position) values($1,'P1 V2',$2,1) returning id", [org, `p1-v2-${run}`])).rows[0]!.id);
  const stage = String((await pool.query<{ id: string }>("insert into crm_stages(organization_id,pipeline_id,name,slug,position) values($1,$2,'Entrada',$3,1) returning id", [org, pipeline, `p1-v2-entry-${run}`])).rows[0]!.id);
  binding = String((await pool.query<{ id: string }>("insert into application.form_bindings(provider,form_id,organization_id,pipeline_id,stage_id) values('p1-v2',$1,$2,$3,$4) returning id", [`form-${run}`, org, pipeline, stage])).rows[0]!.id);
  contact = String((await pool.query<{ id: string }>("insert into contacts(organization_id,name,display_name,source) values($1,'Pessoa V2','Pessoa V2','agrelli_application') returning id", [org])).rows[0]!.id);
  const identity = String((await pool.query<{ id: string }>("insert into agrelli_identity.external_identities(organization_id,state,crm_contact_id) values($1,'resolved',$2) returning id", [org, contact])).rows[0]!.id);
  decision = String((await pool.query<{ id: string }>("insert into agrelli_identity.identity_decisions(organization_id,external_identity_id,decision_revision,status,crm_contact_id,decided_at) values($1,$2,1,'approved',$3,now()) returning id", [org, identity, contact])).rows[0]!.id);
});

afterAll(async () => {
  await pool.query("delete from integration.receipts where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from integration.outbox where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from application.application_contacts where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from application.applications where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from application.form_bindings where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from agrelli_identity.identity_decisions where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from agrelli_identity.external_identities where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from crm_leads where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from contacts where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from crm_stages where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from crm_pipelines where organization_id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.query("delete from organizations where id=any($1::uuid[])", [[org, otherOrg]]);
  await pool.end();
});

async function project(applicationId: string, identityDecision: string | null) {
  const event = (await asWorker<{ result: { event_id: string } }>("select integration.enqueue_projection_v2($1,$2) result", [applicationId, randomUUID()])).rows[0]!.result;
  const lease = String((await asWorker<{ token: string }>("select integration.claim_projection_v2($1,60) token", [event.event_id])).rows[0]!.token);
  return (await asWorker<{ result: { data: Record<string, unknown>; meta: Record<string, unknown> } }>("select integration.project_application_to_crm_v2($1,$2,$3,1,$4,$5) result", [event.event_id, lease, applicationId, identityDecision, { name: "Pessoa V2", lead_title: `Application ${applicationId}` }])).rows[0]!.result;
}

describe("P1 projection v2 Contact-pessoa", () => {
  it("liga N Applications ao mesmo Contact e cria provisório sem identidade", async () => {
    const apps = [randomUUID(), randomUUID(), randomUUID()];
    for (let i=0;i<apps.length;i++) await pool.query("insert into application.applications(id,organization_id,binding_id,provider,external_event_id,form_id,submitted_at,normalized_payload,request_id) values($1,$2,$3,'p1-v2',$4,$5,now(),'{}',$6)", [apps[i], org, binding, `event-${run}-${i}`, `form-${run}`, randomUUID()]);
    const first = await project(apps[0]!, decision);
    const second = await project(apps[1]!, decision);
    expect(first.data.crm_contact_id).toBe(contact);
    expect(second.data.crm_contact_id).toBe(contact);
    expect(first.data.identity_state).toBe("resolved");
    expect((await pool.query("select count(*)::int n from application.application_contacts where crm_contact_id=$1 and valid_to is null", [contact])).rows[0].n).toBe(2);
    const provisional = await project(apps[2]!, null);
    expect(provisional.data.identity_state).toBe("provisional");
    expect(provisional.data.crm_contact_id).not.toBe(contact);
    const readback = await pool.query("select public.agrelli_read_projection_v2($1,$2) result", [org, apps[2]]);
    expect(readback.rows[0].result).toEqual(expect.objectContaining({ application_id: apps[2], identity_state: "provisional", application_contact_link_id: provisional.data.application_contact_link_id }));
    await expect(pool.query("insert into application.application_contacts(organization_id,application_id,crm_contact_id,identity_state) values($1,$2,$3,'provisional')", [otherOrg, randomUUID(), contact])).rejects.toMatchObject({ code: expect.stringMatching(/^2350[35]$/) });
    await expect(pool.query("insert into application.application_contacts(organization_id,application_id,crm_contact_id,identity_state) values($1,$2,$3,'provisional')", [org, apps[2], provisional.data.crm_contact_id])).rejects.toMatchObject({ code: "23505" });
  });

  it("promove Application provisória na mesma source_version e consolida o Contact", async () => {
    const applicationId = randomUUID();
    await pool.query("insert into application.applications(id,organization_id,binding_id,provider,external_event_id,form_id,submitted_at,normalized_payload,request_id) values($1,$2,$3,'p1-v2',$4,$5,now(),'{}',$6)", [applicationId, org, binding, `promotion-${run}`, `form-${run}`, randomUUID()]);

    const provisional = await project(applicationId, null);
    const provisionalContact = String(provisional.data.crm_contact_id);
    const provisionalLink = String(provisional.data.application_contact_link_id);
    const provisionalLead = String(provisional.data.crm_lead_id);
    expect(provisional.data).toEqual(expect.objectContaining({ identity_state: "provisional", applied_version: 1 }));

    const promotion = (await pool.query<{ result: { event_id: string; application_id: string; identity_decision_id: string; duplicate: boolean } }>("select integration.enqueue_identity_promotion_v2($1,$2,$3) result", [applicationId, decision, randomUUID()])).rows[0]!.result;
    const promotionEvent = (await pool.query<{ event_type: string; aggregate_id: string; source_version: string }>("select event_type,aggregate_id,source_version from integration.outbox where id=$1", [promotion.event_id])).rows[0]!;
    expect(promotion).toEqual(expect.objectContaining({ application_id: applicationId, identity_decision_id: decision, duplicate: false }));
    expect(promotionEvent).toEqual({ event_type: "application.identity_resolved_v2", aggregate_id: applicationId, source_version: "1" });

    const lease = String((await asWorker<{ token: string }>("select integration.claim_projection_v2($1,60) token", [promotion.event_id])).rows[0]!.token);
    const promoted = (await asWorker<{ result: { data: Record<string, unknown> } }>("select integration.project_application_to_crm_v2($1,$2,$3,1,null,$4) result", [promotion.event_id, lease, applicationId, { name: "Pessoa V2", lead_title: `Application ${applicationId}` }])).rows[0]!.result;
    expect(promoted.data).toEqual(expect.objectContaining({ crm_contact_id: contact, crm_lead_id: provisionalLead, identity_state: "resolved", applied_version: 1 }));

    const links = await pool.query<{ id: string; crm_contact_id: string; decision_id: string | null; identity_state: string; valid_to: Date | null }>("select id,crm_contact_id,decision_id,identity_state,valid_to from application.application_contacts where application_id=$1 order by valid_from,id", [applicationId]);
    expect(links.rows).toHaveLength(2);
    expect(links.rows[0]).toEqual(expect.objectContaining({ id: provisionalLink, crm_contact_id: provisionalContact, identity_state: "provisional" }));
    expect(links.rows[0]!.valid_to).not.toBeNull();
    expect(links.rows[1]).toEqual(expect.objectContaining({ crm_contact_id: contact, decision_id: decision, identity_state: "resolved", valid_to: null }));

    expect((await pool.query("select contact_id from crm_leads where id=$1", [provisionalLead])).rows[0]).toEqual({ contact_id: contact });
    expect((await pool.query("select is_merged_into,merged_at,source_metadata->>'agrelli_identity_state' identity_state from contacts where id=$1", [provisionalContact])).rows[0]).toEqual(expect.objectContaining({ is_merged_into: contact, identity_state: "merged_into_resolved" }));
    expect((await pool.query("select merged_at is not null merged from contacts where id=$1", [provisionalContact])).rows[0]).toEqual({ merged: true });
    expect((await pool.query("select is_merged_into from contacts where id=$1", [contact])).rows[0]).toEqual({ is_merged_into: null });
  });

  it("separa evento/claim v2 e preserva as funções v1", async () => {
    const defs = await pool.query("select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='integration' and p.proname in('claim_projection_v1','project_contact_to_crm_v1','claim_projection_v2','project_application_to_crm_v2')");
    expect(new Set(defs.rows.map((r) => r.proname))).toEqual(new Set(["claim_projection_v1","project_contact_to_crm_v1","claim_projection_v2","project_application_to_crm_v2"]));
    const v2 = await pool.query("select id from integration.outbox where organization_id=$1 and event_type='application.confirmed_v2' limit 1", [org]);
    await expect(asWorker("select integration.claim_projection_v1($1,60)", [v2.rows[0].id])).rejects.toMatchObject({ code: "42501" });
  });
});
