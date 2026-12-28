// @vitest-environment node
import { inspectEventSchema as inspect } from "@/lib/persistence/compatibility";
import { PGlite } from "@electric-sql/pglite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

async function inDirectory(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "agrelli-sql-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function withDatabase(dir: string, run: (db: PGlite) => Promise<void>) {
  const db = new PGlite(dir);
  try {
    await db.waitReady;
    await run(db);
  } finally {
    await db.close();
  }
}

it("AC-SCHEMA-1: PostgreSQL embarcado persiste um commit e descarta o rollback na reabertura", async () => {
  await inDirectory(async (dir) => {
    await withDatabase(dir, async (db) => {
      await db.exec(`CREATE TABLE marker (id bigint PRIMARY KEY, amount numeric(10,2));
        BEGIN; INSERT INTO marker VALUES (9007199254740993, 19.90); COMMIT;
        BEGIN; INSERT INTO marker VALUES (42, 1); ROLLBACK;`);
    });
    await withDatabase(dir, async (db) => {
      const { rows } = await db.query("SELECT id::text, amount::text FROM marker ORDER BY id");
      expect(rows).toEqual([{ id: "9007199254740993", amount: "19.90" }]);
      const server = await db.query("SHOW server_version");
      expect(server.rows[0]).toHaveProperty("server_version", expect.stringMatching(/^\d+\./));
    });
  });
}, 45_000);

// O recorte é SQL do checkout, nunca de uma conexão ou de um arquivo enviado pelo usuário.
const source = readFileSync("supabase/baseline.sql", "utf8");
const lines = source.split("\n");
function ddl(start: number, end = start) {
  if (createHash("sha256").update(source).digest("hex") !==
      "0bb8d2ac3aacf4d7e2475e408daf8e2ce2c9ee6bc1348371ef1e0605f1c24347") {
    throw new Error("Revisar o recorte SQL e suas assinaturas antes de mudar a referência");
  }
  return lines.slice(start - 1, end).join("\n");
}

async function installEvents(db: PGlite) {
  await db.exec([ddl(734, 741), ddl(1522, 1539), ddl(2240, 2241), ddl(2594), ddl(3014), ddl(4101)].join("\n"));
}

it("AC-SCHEMA-1: confere DDL, índice, trigger e assinatura no catálogo reaberto", async () => {
  await inDirectory(async (dir) => {
    await withDatabase(dir, async (db) => {
      await installEvents(db);
      await db.exec(`INSERT INTO public.event_log (organization_id, event_type, entity_kind, updated_at)
        VALUES ('00000000-0000-4000-8000-000000000001', 'case.opened', 'case', '2001-01-01');
        UPDATE public.event_log SET status = 'done';`);
    });
    await withDatabase(dir, async (db) => {
      const report = await inspect(db);
      expect(report.preserved).toEqual([
        "public.event_log", "public.event_log_pkey", "public.event_log_org_type_idx",
        "public.fn_touch_updated_at()", "public.event_log.trg_event_log_touch",
      ]);
      const saved = await db.query(`SELECT status, updated_at > '2001-01-01' AS touched
        FROM public.event_log WHERE organization_id = '00000000-0000-4000-8000-000000000001'
        AND event_type = 'case.opened' ORDER BY created_at DESC`);
      expect(saved.rows).toEqual([{ status: "done", touched: true }]);
      await expect(db.exec("UPDATE public.event_log SET status = 'outside'"))
        .rejects.toMatchObject({ code: "23514", constraint: "event_log_status_check" });
      await db.exec(`DROP INDEX public.event_log_org_type_idx;
        CREATE INDEX event_log_org_type_idx ON public.event_log (id);
        ALTER TABLE public.event_log DISABLE TRIGGER trg_event_log_touch;`);
      const changed = await inspect(db);
      expect(changed.preserved).not.toContain("public.event_log_org_type_idx");
      expect(changed.preserved).not.toContain("public.event_log.trg_event_log_touch");
      expect(changed.blocked).toContain("public.event_log_org_type_idx");
      expect(changed.blocked).toContain("public.event_log.trg_event_log_touch");
    });
  });
}, 45_000);


it("AC-SCHEMA-2: criar emit_event não substitui auth.uid nem libera serviços Supabase", async () => {
  await inDirectory(async (dir) => {
    await withDatabase(dir, async (db) => {
      await installEvents(db);
      await db.exec(ddl(20443, 20529));
      await expect(db.query(`SELECT public.emit_event('case.opened', 'case', gen_random_uuid())`))
        .rejects.toMatchObject({ code: "3F000" });
      await expect(db.exec(ddl(4104, 4108))).rejects.toMatchObject({ code: "42883" });
      await expect(db.exec(ddl(4782))).rejects.toMatchObject({ code: "42704" });
      await expect(db.exec(ddl(4910, 4918))).rejects.toMatchObject({ code: "42P01" });
      await db.exec(ddl(5003, 5007));
      await expect(db.exec(ddl(5008, 5023))).rejects.toMatchObject({ code: "42P01" });
      const report = await inspect(db);
      expect(report.dependencies).toEqual(expect.arrayContaining([
        { object: "public.emit_event(text,text,uuid,jsonb,jsonb,uuid)", requires: "auth.uid()" },
        { object: "public.event_log.event_log_select", requires: "public.fn_user_org_ids()" },
        { object: "public.event_log.GRANT", requires: "authenticated" },
        { object: "storage.buckets.INSERT", requires: "storage.buckets" },
        { object: "supabase_realtime", requires: "public.messages" },
        { object: "public.retrieve_top_k_chunks", requires: "public.vector" },
      ]));
      expect(report.blocked).toContain("public.emit_event(text,text,uuid,jsonb,jsonb,uuid)");
      expect(report.transformed).toEqual([]);
      expect(report.preserved).not.toContain("supabase_realtime");
      expect((await db.query(`SELECT to_regprocedure('auth.uid()') AS uid, count(*)::int AS n
        FROM public.event_log`)).rows).toEqual([{ uid: null, n: 0 }]);
    });
  });
}, 45_000);
