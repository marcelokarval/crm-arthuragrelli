import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import { analyticsTransaction } from "../../lib/agrelli/journey/analytics/transaction";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
});
const options = {
  connect: () => pool.connect(),
  authorize: async () => {},
  beforeCommit: async () => {},
};
beforeAll(async () => {
  await pool.query(
    "create table public.analytics_transaction_fixture (id integer primary key, value integer not null); insert into public.analytics_transaction_fixture values(1,0); grant select,update on public.analytics_transaction_fixture to agrelli_worker",
  );
});
afterAll(() => pool.end());
it("server statement timeout is 57014 and prior writes roll back", async () => {
  await expect(
    analyticsTransaction(options, async (c) => {
      await c.query("update public.analytics_transaction_fixture set value=1 where id=1");
      await c.query("select pg_sleep(11)");
    }),
  ).rejects.toMatchObject({ code: "57014" });
  expect(
    (await pool.query("select value from public.analytics_transaction_fixture")).rows[0].value,
  ).toBe(0);
}, 15000);
it("server lock timeout is 55P03 and local settings reset on reuse", async () => {
  const owner = await pool.connect();
  await owner.query("begin");
  await owner.query("update public.analytics_transaction_fixture set value=2 where id=1");
  try {
    await expect(
      analyticsTransaction(options, (c) =>
        c.query("update public.analytics_transaction_fixture set value=3 where id=1"),
      ),
    ).rejects.toMatchObject({ code: "55P03" });
  } finally {
    await owner.query("rollback");
    owner.release();
  }
  const client = await pool.connect();
  const settings =
    "select current_setting('statement_timeout') s,current_setting('lock_timeout') l,current_setting('idle_in_transaction_session_timeout') i";
  const before = (await client.query(settings)).rows;
  // Pin this checkout to prove SET LOCAL resets on the same backend.
  await analyticsTransaction(
    { ...options, connect: async () => ({ query: client.query.bind(client), release: () => {} }) },
    async (c) => {
      const row = (await c.query(settings)).rows[0];
      expect(row?.s).toBe("10s");
      expect(row?.l).toBe("1s");
    },
  );
  expect((await client.query(settings)).rows).toEqual(before);
  client.release();
});
it("late authorization crosses an effective-clock gate and rolls back writes", async () => {
  const deadline = (
    await pool.query("select clock_timestamp()+interval '100 milliseconds' deadline")
  ).rows[0].deadline;
  await expect(
    analyticsTransaction(
      {
        ...options,
        beforeCommit: async () => {
          await pool.query("select pg_sleep(0.2)");
        },
        finalStatements: [
          {
            sql: "select clock_timestamp() < $1::timestamptz valid",
            values: [deadline],
            accept: (r) => r.rows[0]?.valid === true,
          },
        ],
      },
      async (c) => {
        await c.query("update public.analytics_transaction_fixture set value=4 where id=1");
      },
    ),
  ).rejects.toThrow("unavailable");
  expect(
    (await pool.query("select value from public.analytics_transaction_fixture")).rows[0].value,
  ).toBe(0);
});
it("abort of an active statement destroys checkout and never commits prior write", async () => {
  const controller = new AbortController();
  let destroyed: boolean | undefined;
  const operation = analyticsTransaction(
    {
      ...options,
      signal: controller.signal,
      connect: async () => {
        const c = await pool.connect();
        return {
          query: c.query.bind(c),
          release: (destroy?: boolean) => {
            destroyed = destroy;
            c.release(destroy);
          },
        };
      },
    },
    async (c) => {
      await c.query("update public.analytics_transaction_fixture set value=5 where id=1");
      setTimeout(() => controller.abort(), 30);
      await c.query("select pg_sleep(0.3)");
    },
  );
  await expect(operation).rejects.toMatchObject({ reason: "aborted", outcome: "unknown" });
  expect(destroyed).toBe(true);
  await pool.query("select pg_sleep(0.4)");
  expect(
    (await pool.query("select value from public.analytics_transaction_fixture")).rows[0].value,
  ).toBe(0);
});
