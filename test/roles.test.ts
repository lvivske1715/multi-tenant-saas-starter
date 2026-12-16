import { afterAll, beforeAll, describe, expect, it } from "vitest";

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

describe("roles", () => {
  let owner: TestUser;
  let ownerClient: UserClient;
  let admin: TestMember;
  let orgId: string;

  async function roles() {
    const { data } = await ownerClient
      .from("memberships")
      .select("user_id, role")
      .eq("organization_id", orgId);
    return Object.fromEntries((data ?? []).map((row) => [row.user_id, row.role]));
  }

  beforeAll(async () => {
    owner = await createConfirmedUser();
    ownerClient = await signInAs(owner);
    orgId = await createOrganization(ownerClient, "Roles Org");
    admin = await addMember(ownerClient, orgId, "admin");
  });

  afterAll(async () => {
    await serviceClient().from("organizations").delete().eq("id", orgId);
    await Promise.all([deleteUser(owner.id), deleteUser(admin.id)]);
  });

  it("keeps the owner in place against an admin and against leaving", async () => {
    const demoted = await admin.client.rpc("change_member_role", {
      organization_id: orgId,
      user_id: owner.id,
      role: "member",
    });
    expect(demoted.error?.code).toBe("42501");

    const left = await ownerClient.rpc("leave_organization", { organization_id: orgId });
    expect(left.error?.code).toBe("OW003");

    const direct = await admin.client
      .from("memberships")
      .update({ role: "owner" })
      .eq("organization_id", orgId)
      .eq("user_id", admin.id);
    expect(direct.error?.code).toBe("42501");

    expect(await roles()).toEqual({ [owner.id]: "owner", [admin.id]: "admin" });
  });

  it("hands ownership over so there is still exactly one owner", async () => {
    const transferred = await ownerClient.rpc("transfer_ownership", {
      organization_id: orgId,
      user_id: admin.id,
    });
    expect(transferred.error).toBeNull();

    expect(await roles()).toEqual({ [owner.id]: "admin", [admin.id]: "owner" });
  });
});
