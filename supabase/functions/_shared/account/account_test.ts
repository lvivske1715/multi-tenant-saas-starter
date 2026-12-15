import { assertEquals } from "@std/assert";

import { createMemoryGateway } from "../billing/gateway/memory.ts";
import {
  addMember,
  cleanUp,
  createOrganization,
  createUser,
  databaseAvailable,
} from "../billing/test_fixtures.ts";
import { createServiceClient } from "../supabase.ts";
import { handleDeleteOrganization } from "./delete.ts";

Deno.test({
  name: "an Owner deletes the organization and its subscription is cancelled; an Admin gets 403",
  ignore: !databaseAvailable,
  async fn() {
    const owner = await createUser();
    const admin = await createUser();
    const organization = await createOrganization(owner);
    const db = createServiceClient();
    const gateway = createMemoryGateway();
    const customerId = `cus_${crypto.randomUUID()}`;
    const subscriptionId = `sub_${crypto.randomUUID()}`;

    try {
      await addMember(organization.id, admin);
      await db.from("memberships").update({ role: "admin" }).eq("user_id", admin.id);
      await db.rpc("link_billing_customer", {
        organization_id: organization.id,
        stripe_customer_id: customerId,
      });
      gateway.subscriptions.set(subscriptionId, {
        id: subscriptionId,
        customerId,
        plan: "pro",
        interval: "month",
        status: "active",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        canceledAt: null,
        trialEnd: null,
      });

      const remove = (token: string) =>
        handleDeleteOrganization(
          new Request("http://localhost/delete-organization", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({ organization_id: organization.id, confirm_name: "Billing Org" }),
          }),
          { gateway, db },
        );

      assertEquals((await remove(admin.token)).status, 403);
      assertEquals(gateway.subscriptions.get(subscriptionId)?.status, "active");

      assertEquals((await remove(owner.token)).status, 200);
      assertEquals(gateway.subscriptions.get(subscriptionId)?.status, "canceled");
      const { data } = await db.from("organizations").select("id").eq("id", organization.id);
      assertEquals(data, []);
    } finally {
      await cleanUp([organization.id], [owner, admin]);
    }
  },
});
