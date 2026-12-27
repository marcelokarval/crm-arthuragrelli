import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const container = process.env.TEST_DB_CONTAINER;
if (!container) throw new Error("TEST_DB_CONTAINER not set — rode via pnpm test:db");
const pool = new pg.Pool({
  connectionString: [
    "postgresql:/",
    "/postgres:postgres@127.0.0.1:",
    process.env.TEST_DB_PORT,
    "/postgres",
  ].join(""),
});
const run = randomUUID().slice(0, 8);
const mission = `m5-local-${run}`;
const targetOrg = randomUUID();
const laterOrg = randomUUID();

beforeAll(async () => {
  await pool.query(
    `insert into public.organizations(id,slug,legal_name,display_name,settings) values
    ($1,$2,'Synthetic Organization','Synthetic Organization','{"branding":{"app_name":"Before target"}}'),
    ($3,$4,'Synthetic Organization','Synthetic Organization','{}')`,
    [targetOrg, `agrelli-mission-probe-a-${run}`, laterOrg, `agrelli-mission-probe-z-${run}`],
  );
  await pool.query(`insert into public.platform_branding(id,app_name,accent_hex,show_powered_by,seeded_from_env)
    values(1,'Before platform','#112233',true,true) on conflict(id) do update set app_name=excluded.app_name,
    accent_hex=excluded.accent_hex,show_powered_by=excluded.show_powered_by,seeded_from_env=excluded.seeded_from_env`);
});

afterAll(async () => {
  await pool.query("select application.rollback_local_product_v1($1)", [mission]);
  await pool.query(
    "delete from public.platform_branding where id=1 and app_name='Before platform'",
  );
  await pool.query("delete from public.organizations where id=any($1::uuid[])", [
    [targetOrg, laterOrg],
  ]);
  await pool.end();
});

describe("M5 local sobre branding, funil e projeção M4", () => {
  it("mantém o owner application sem acesso direto às tabelas public", async () => {
    const privileges = await pool.query(
      `select c.relname, p.privilege, has_table_privilege('agrelli_application_owner', c.oid, p.privilege) allowed
       from pg_class c
       join pg_namespace n on n.oid=c.relnamespace
       cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(privilege)
       where n.nspname='public' and c.relname in
         ('organizations','platform_branding','crm_pipelines','crm_stages','contacts','crm_leads')
       order by c.relname,p.privilege`,
    );
    expect(privileges.rows).toHaveLength(24);
    expect(privileges.rows.every(({ allowed }) => allowed === false)).toBe(true);

    const helpers = await pool.query(
      `select p.proname, r.rolname owner,
         has_function_privilege('agrelli_application_owner',p.oid,'EXECUTE') app_exec,
         has_function_privilege('agrelli_operator',p.oid,'EXECUTE') operator_exec,
         has_function_privilege('authenticated',p.oid,'EXECUTE') authenticated_exec
       from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_roles r on r.oid=p.proowner
       where n.nspname='public' and p.proname in
         ('agrelli_configure_local_product_v1','agrelli_rollback_local_product_v1') order by p.proname`,
    );
    expect(helpers.rows).toEqual([
      expect.objectContaining({ owner: "postgres", app_exec: true, operator_exec: false, authenticated_exec: false }),
      expect.objectContaining({ owner: "postgres", app_exec: true, operator_exec: false, authenticated_exec: false }),
    ]);
  });

  it("configura deterministicamente, converge e reverte só o footprint mission-tagged", async () => {
    const first = (
      await pool.query<{ result: Record<string, string> }>(
        "select application.configure_local_product_v1($1) result",
        [mission],
      )
    ).rows[0]!.result;
    expect(first).toEqual(
      expect.objectContaining({ status: "configured", organization_id: targetOrg }),
    );

    const platform = (
      await pool.query(
        "select app_name,accent_hex,show_powered_by from public.platform_branding where id=1",
      )
    ).rows[0];
    expect(platform).toEqual({
      app_name: "Agrelli Local",
      accent_hex: "#246b45",
      show_powered_by: false,
    });
    const branding = (
      await pool.query(
        "select settings->'branding' branding from public.organizations where id=$1",
        [targetOrg],
      )
    ).rows[0].branding;
    expect(branding).toEqual(
      expect.objectContaining({
        app_name: "Agrelli Local",
        source: "agrelli_m5",
        mission_key: mission,
      }),
    );

    const pipeline = (
      await pool.query("select vocabulary,settings from public.crm_pipelines where id=$1", [
        first.pipeline_id,
      ])
    ).rows[0];
    expect(pipeline.vocabulary).toEqual(
      expect.objectContaining({ lead: "Application", source: "agrelli_m5" }),
    );
    expect(pipeline.settings).toEqual(
      expect.objectContaining({ source: "agrelli_m5", mission_key: mission }),
    );
    const stages = await pool.query(
      "select name,description,is_won,is_lost from public.crm_stages where pipeline_id=$1 order by position",
      [first.pipeline_id],
    );
    expect(stages.rows).toHaveLength(4);
    expect(
      stages.rows.every(
        (stage) => stage.description === `source=agrelli_m5;mission_key=${mission}`,
      ),
    ).toBe(true);

    // Mesmos campos consultados pelas superfícies existentes de contatos e leads.
    const visible = await pool.query(
      `select c.id contact_id,c.name,c.email,c.phone_number,c.source,
      l.id lead_id,l.title,l.pipeline_id,l.stage_id,l.source lead_source
      from public.contacts c join public.crm_leads l on l.contact_id=c.id and l.organization_id=c.organization_id
      where c.id=$1 and l.id=$2`,
      [first.contact_id, first.lead_id],
    );
    expect(visible.rows).toEqual([
      expect.objectContaining({
        contact_id: first.contact_id,
        lead_id: first.lead_id,
        name: "Synthetic Application",
        email: null,
        phone_number: null,
        source: "agrelli_application",
        lead_source: "agrelli_application",
        pipeline_id: first.pipeline_id,
        stage_id: first.stage_id,
      }),
    ]);

    const replay = (
      await pool.query<{ result: Record<string, string> }>(
        "select application.configure_local_product_v1($1) result",
        [mission],
      )
    ).rows[0]!.result;
    expect(replay).toEqual(
      expect.objectContaining({
        status: "duplicate",
        pipeline_id: first.pipeline_id,
        application_id: first.application_id,
        contact_id: first.contact_id,
        lead_id: first.lead_id,
      }),
    );
    expect(
      (
        await pool.query(
          "select count(*)::int n from public.crm_pipelines where settings->>'mission_key'=$1",
          [mission],
        )
      ).rows[0].n,
    ).toBe(1);

    await pool.query(
      "update public.organizations set settings=jsonb_set(settings,'{unrelated}','true'::jsonb,true) where id=$1",
      [targetOrg],
    );
    expect(
      (
        await pool.query<{ result: Record<string, string> }>(
          "select application.rollback_local_product_v1($1) result",
          [mission],
        )
      ).rows[0]!.result.status,
    ).toBe("rolled_back");
    expect(
      (await pool.query("select settings from public.organizations where id=$1", [targetOrg]))
        .rows[0].settings,
    ).toEqual(
      expect.objectContaining({ branding: { app_name: "Before target" }, unrelated: true }),
    );
    expect(
      (
        await pool.query(
          "select app_name,accent_hex,show_powered_by,seeded_from_env from public.platform_branding where id=1",
        )
      ).rows[0],
    ).toEqual({
      app_name: "Before platform",
      accent_hex: "#112233",
      show_powered_by: true,
      seeded_from_env: true,
    });
    expect(
      (
        await pool.query("select count(*)::int n from public.crm_pipelines where id=$1", [
          first.pipeline_id,
        ])
      ).rows[0].n,
    ).toBe(0);
    expect(
      (
        await pool.query("select count(*)::int n from public.contacts where id=$1", [
          first.contact_id,
        ])
      ).rows[0].n,
    ).toBe(0);
    expect(
      (await pool.query("select count(*)::int n from public.organizations where id=$1", [laterOrg]))
        .rows[0].n,
    ).toBe(1);
    expect(
      (
        await pool.query<{ result: Record<string, string> }>(
          "select application.rollback_local_product_v1($1) result",
          [mission],
        )
      ).rows[0]!.result.status,
    ).toBe("absent");
  });
});
