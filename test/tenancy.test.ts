import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { testEnv } from "./env";
import {
  createConfirmedUser,
  createOrganization,
  deleteUser,
  signInAs,
  type UserClient,
} from "./users";

interface Member {
  id: string;
  client: UserClient;
  orgId: string;
  projectId: string;
}

describe("tenant isolation", () => {
  const db = new pg.Client({ connectionString: testEnv("SUPABASE_DB_URL") });
  let a: Member;
  let b: Member;

  async function member(name: string): Promise<Member> {
    const user = await createConfirmedUser();
    const client = await signInAs(user);
    const orgId = await createOrganization(client, name);
    const { data, error } = await client
      .from("projects")
      .insert({ organization_id: orgId, name: `${name} project` })
      .select("id")
      .single();
    if (error) throw error;
    return { id: user.id, client, orgId, projectId: data.id };
  }

  beforeAll(async () => {
    await db.connect();
    [a, b] = await Promise.all([member("Org A"), member("Org B")]);
  });

  afterAll(async () => {
    await db.query("delete from public.organizations where id = any($1)", [[a.orgId, b.orgId]]);
    await Promise.all([deleteUser(a.id), deleteUser(b.id)]);
    await db.end();
  });

  it("lets each user read and rename only their own organization", async () => {
    for (const user of [a, b]) {
      const orgs = await user.client.from("organizations").select("id");
      expect(orgs).toMatchObject({ data: [{ id: user.orgId }], error: null });

      const members = await user.client
        .from("memberships")
        .select("organization_id, user_id, role");
      expect(members).toMatchObject({
        data: [{ organization_id: user.orgId, user_id: user.id, role: "owner" }],
        error: null,
      });

      const projects = await user.client.from("projects").select("id");
      expect(projects).toMatchObject({ data: [{ id: user.projectId }], error: null });

      const audit = await user.client.from("audit_log").select("organization_id");
      expect(audit.error).toBeNull();
      expect(audit.data?.length).toBeGreaterThan(0);
      expect(audit.data?.every((row) => row.organization_id === user.orgId)).toBe(true);
    }

    const renamed = await a.client
      .from("organizations")
      .update({ name: "Org A renamed" })
      .eq("id", a.orgId)
      .select("name");
    expect(renamed).toMatchObject({ data: [{ name: "Org A renamed" }], error: null });
  });

  it("returns no rows for another organization and does not update it", async () => {
    const org = await a.client.from("organizations").select().eq("id", b.orgId);
    expect(org).toMatchObject({ data: [], error: null });

    const members = await a.client.from("memberships").select().eq("organization_id", b.orgId);
    expect(members).toMatchObject({ data: [], error: null });

    const updated = await a.client
      .from("organizations")
      .update({ name: "Hijacked" })
      .eq("id", b.orgId)
      .select();
    expect(updated).toMatchObject({ data: [], error: null });

    const own = await b.client.from("organizations").select("name").eq("id", b.orgId).single();
    expect(own.data?.name).toBe("Org B");

    const projects = await a.client.from("projects").select().eq("organization_id", b.orgId);
    expect(projects).toMatchObject({ data: [], error: null });

    const renamedProject = await a.client
      .from("projects")
      .update({ name: "Hijacked" })
      .eq("id", b.projectId)
      .select();
    expect(renamedProject).toMatchObject({ data: [], error: null });

    const ownProject = await b.client
      .from("projects")
      .select("name")
      .eq("id", b.projectId)
      .single();
    expect(ownProject.data?.name).toBe("Org B project");

    const planted = await a.client
      .from("projects")
      .insert({ organization_id: b.orgId, name: "Planted" });
    expect(planted.error?.code).toBe("42501");

    const audit = await a.client.from("audit_log").select().eq("organization_id", b.orgId);
    expect(audit).toMatchObject({ data: [], error: null });
  });

  it("lists members only for the caller's own organization", async () => {
    const own = await a.client.rpc("organization_members", { organization_id: a.orgId });
    expect(own.error).toBeNull();
    expect(own.data).toMatchObject([{ user_id: a.id, role: "owner" }]);

    const foreign = await a.client.rpc("organization_members", { organization_id: b.orgId });
    expect(foreign).toMatchObject({ data: [], error: null });
  });
});
