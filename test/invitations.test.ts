import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  createConfirmedUser,
  createOrganization,
  deleteUser,
  invite,
  serviceClient,
  signInAs,
  type TestUser,
  type UserClient,
} from "./users";

describe("invitations", () => {
  let owner: TestUser;
  let invitee: TestUser;
  let stranger: TestUser;
  let other: TestUser;
  let orgId: string;
  let ownerClient: UserClient;

  beforeAll(async () => {
    [owner, invitee, stranger, other] = await Promise.all([
      createConfirmedUser(),
      createConfirmedUser(),
      createConfirmedUser(),
      createConfirmedUser(),
    ]);
    ownerClient = await signInAs(owner);
    orgId = await createOrganization(ownerClient, "Invite Org");
  });

  afterAll(async () => {
    await serviceClient().from("organizations").delete().eq("id", orgId);
    await Promise.all([owner, invitee, stranger, other].map((user) => deleteUser(user.id)));
  });

  it("lets the invited email join with the invited role", async () => {
    const invitationId = await invite(ownerClient, orgId, invitee.email, "admin");
    const client = await signInAs(invitee);

    const accepted = await client.rpc("accept_invitation", { invitation_id: invitationId });
    expect(accepted.error).toBeNull();

    const membership = await client
      .from("memberships")
      .select("role")
      .eq("organization_id", orgId)
      .eq("user_id", invitee.id)
      .single();
    expect(membership.data?.role).toBe("admin");
  });

  it("refuses an invitation claimed by another email", async () => {
    const invitationId = await invite(ownerClient, orgId, other.email, "member");
    const client = await signInAs(stranger);

    const accepted = await client.rpc("accept_invitation", { invitation_id: invitationId });
    expect(accepted.error?.code).toBe("IV001");

    const orgs = await client.from("organizations").select().eq("id", orgId);
    expect(orgs).toMatchObject({ data: [], error: null });
  });
});
