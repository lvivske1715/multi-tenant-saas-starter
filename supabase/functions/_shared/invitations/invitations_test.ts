import { assertEquals } from "@std/assert";

import {
  addMember,
  APP_URL,
  cleanUp,
  createOrganization,
  createUser,
  databaseAvailable,
} from "../billing/test_fixtures.ts";
import { createMemoryMailGateway } from "../mail/gateway/providers.ts";
import { createServiceClient } from "../supabase.ts";
import { handleSendInvitation } from "./send.ts";

Deno.test({
  name: "an Admin invites a person and the email goes out; a Member gets 403 and no invitation",
  ignore: !databaseAvailable,
  async fn() {
    const owner = await createUser();
    const admin = await createUser();
    const member = await createUser();
    const organization = await createOrganization(owner);
    const db = createServiceClient();
    const mail = createMemoryMailGateway();

    try {
      await addMember(organization.id, admin);
      await db.from("memberships").update({ role: "admin" }).eq("user_id", admin.id);

      const invite = (token: string, email: string) =>
        handleSendInvitation(
          new Request("http://localhost/send-invitation", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              organizationId: organization.id,
              emails: [email],
              role: "member",
            }),
          }),
          { db, mail, appUrl: APP_URL },
        );

      const invitee = `new-${crypto.randomUUID()}@example.test`;
      const allowed = await invite(admin.token, invitee);
      assertEquals(allowed.status, 200);
      assertEquals((await allowed.json()).results, [{ email: invitee, status: "sent" }]);
      assertEquals(mail.sent.length, 1);
      assertEquals(mail.sent[0]?.to, invitee);

      await db.from("invitations").delete().eq("organization_id", organization.id);
      await addMember(organization.id, member);

      const denied = await invite(member.token, `other-${crypto.randomUUID()}@example.test`);
      assertEquals(denied.status, 403);
      assertEquals(mail.sent.length, 1);

      const { count } = await db
        .from("invitations")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organization.id);
      assertEquals(count, 0);
    } finally {
      await cleanUp([organization.id], [owner, admin, member]);
    }
  },
});
