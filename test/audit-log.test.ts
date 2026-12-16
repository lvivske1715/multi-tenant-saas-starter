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
} from "./users";

describe("audit log", () => {
  let owner: TestUser;
  let admin: TestMember;
  let member: TestMember;
  let orgId: string;

  beforeAll(async () => {
    owner = await createConfirmedUser();
    const ownerClient = await signInAs(owner);
    orgId = await createOrganization(ownerClient, "Audit Org");
    admin = await addMember(ownerClient, orgId, "admin");
    member = await addMember(ownerClient, orgId, "member");
    const changed = await admin.client.rpc("change_member_role", {
      organization_id: orgId,
      user_id: member.id,
      role: "admin",
    });
    if (changed.error) throw changed.error;
    const back = await admin.client.rpc("change_member_role", {
      organization_id: orgId,
      user_id: member.id,
      role: "member",
    });
    if (back.error) throw back.error;
  });

  afterAll(async () => {
    await serviceClient().from("organizations").delete().eq("id", orgId);
    await Promise.all([owner, admin, member].map((user) => deleteUser(user.id)));
  });

  it("shows an admin who did what in the organization", async () => {
    const { data, error } = await admin.client
      .from("audit_log")
      .select("action, actor_id, target_id")
      .eq("organization_id", orgId)
      .order("id");
    expect(error).toBeNull();
    expect(data?.map((row) => row.action)).toEqual([
      "member.joined",
      "invitation.sent",
      "member.joined",
      "invitation.accepted",
      "invitation.sent",
      "member.joined",
      "invitation.accepted",
      "member.role_changed",
      "member.role_changed",
    ]);
    expect(data?.at(-1)).toMatchObject({ actor_id: admin.id, target_id: member.id });
  });

  it("hides the log from a member and lets nobody change it", async () => {
    const read = await member.client.from("audit_log").select().eq("organization_id", orgId);
    expect(read).toMatchObject({ data: [], error: null });

    const inserted = await admin.client
      .from("audit_log")
      .insert({ organization_id: orgId, action: "member.joined" });
    expect(inserted.error?.code).toBe("42501");

    const updated = await admin.client
      .from("audit_log")
      .update({ action: "member.left" })
      .eq("organization_id", orgId);
    expect(updated.error?.code).toBe("42501");

    const deleted = await admin.client.from("audit_log").delete().eq("organization_id", orgId);
    expect(deleted.error?.code).toBe("42501");
  });
});
