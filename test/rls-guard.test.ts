import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { testEnv } from "./env";

const tablesWithoutRls = `
  select c.relname as name
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
  order by c.relname
`;

describe("RLS guard", () => {
  const client = new pg.Client({ connectionString: testEnv("SUPABASE_DB_URL") });

  beforeAll(() => client.connect());
  afterAll(() => client.end());

  it("finds no public table without RLS", async () => {
    const { rows } = await client.query<{ name: string }>(tablesWithoutRls);
    expect(rows.map((row) => row.name)).toEqual([]);
  });

  it("catches a public table without RLS", async () => {
    await client.query("begin");
    try {
      await client.query("create table public.rls_guard_probe (id int)");
      const { rows } = await client.query<{ name: string }>(tablesWithoutRls);
      expect(rows.map((row) => row.name)).toContain("rls_guard_probe");
    } finally {
      await client.query("rollback");
    }
  });
});
