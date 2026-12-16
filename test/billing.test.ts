import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PLANS } from "../supabase/functions/_shared/plans";
import { testEnv } from "./env";
import {
  addMember,
  createConfirmedUser,
  createOrganization,
  deleteUser,
  serviceClient,
  signInAs,
  type TestMember,
  type TestUser,
  type UserClient,
} from "./users";

describe("plan limits", () => {
  let owner: TestUser;
  let admin: TestMember;
  let ownerClient: UserClient;
  let orgId: string;

  beforeAll(async () => {
    owner = await createConfirmedUser();
    ownerClient = await signInAs(owner);
    orgId = await createOrganization(ownerClient, "Limits Org");
    admin = await addMember(ownerClient, orgId, "admin");
  });

  afterAll(async () => {
    await serviceClient().from("organizations").delete().eq("id", orgId);
    await Promise.all([owner, admin].map((user) => deleteUser(user.id)));
  });

  it("lets an invitation in while a seat is free and refuses it once the free plan is full", async () => {
    const within = await admin.client
      .from("invitations")
      .insert({ organization_id: orgId, email: "first@example.test", role: "member" });
    expect(within.error).toBeNull();

    const over = await admin.client
      .from("invitations")
      .insert({ organization_id: orgId, email: "second@example.test", role: "member" });
    expect(over.error?.code).toBe("SL001");
  });

  it("stops new projects at the free limit and allows them below it", async () => {
    for (const name of ["One", "Two", "Three"]) {
      const created = await ownerClient.from("projects").insert({ organization_id: orgId, name });
      expect(created.error).toBeNull();
    }

    const over = await ownerClient
      .from("projects")
      .insert({ organization_id: orgId, name: "Four" });
    expect(over.error?.code).toBe("PL001");
  });
});

describe("seat usage", () => {
  let owner: TestUser;
  let member: TestMember;
  let outsider: TestUser;
  let outsiderClient: UserClient;
  let orgId: string;

  beforeAll(async () => {
    owner = await createConfirmedUser();
    const ownerClient = await signInAs(owner);
    orgId = await createOrganization(ownerClient, "Seats Org");
    member = await addMember(ownerClient, orgId, "member");
    const invited = await ownerClient
      .from("invitations")
      .insert({ organization_id: orgId, email: "pending@example.test", role: "member" });
    expect(invited.error).toBeNull();
    outsider = await createConfirmedUser();
    outsiderClient = await signInAs(outsider);
  });

  afterAll(async () => {
    await serviceClient().from("organizations").delete().eq("id", orgId);
    await Promise.all([owner, member, outsider].map((user) => deleteUser(user.id)));
  });

  it("counts pending invitations for a member and gives an outsider nothing", async () => {
    const forMember = await member.client.rpc("organization_seat_usage", {
      organization_id: orgId,
    });
    expect(forMember.data).toBe(3);

    const forOutsider = await outsiderClient.rpc("organization_seat_usage", {
      organization_id: orgId,
    });
    expect(forOutsider.data).toBeNull();
  });
});

describe("plan config", () => {
  const client = new pg.Client({ connectionString: testEnv("SUPABASE_DB_URL") });

  beforeAll(() => client.connect());
  afterAll(() => client.end());

  it("matches private.plans", async () => {
    const { rows } = await client.query<{
      id: string;
      seat_limit: number | null;
      project_limit: number | null;
      rank: number;
    }>("select id, seat_limit, project_limit, rank from private.plans order by rank");

    expect(rows).toEqual(
      Object.entries(PLANS).map(([id, plan]) => ({
        id,
        seat_limit: plan.seatLimit,
        project_limit: plan.projectLimit,
        rank: plan.rank,
      })),
    );
  });
});
