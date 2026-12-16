import { assertEquals } from "@std/assert";

import { createServiceClient } from "../supabase.ts";
import { handleCheckout } from "./handlers/checkout.ts";
import { handleWebhook } from "./handlers/webhook.ts";
import {
  addMember,
  APP_URL,
  cleanUp,
  createOrganization,
  createUser,
  databaseAvailable,
  signWebhook,
  WEBHOOK_SECRET,
} from "./test_fixtures.ts";
import { createMemoryGateway } from "./gateway/memory.ts";

const ignore = !databaseAvailable;

Deno.test({
  name: "webhooks converge after duplicates and out of order delivery; a forged signature gets 400",
  ignore,
  async fn() {
    const owner = await createUser();
    const organization = await createOrganization(owner);
    const db = createServiceClient();
    const customerId = `cus_${crypto.randomUUID()}`;
    const subscriptionId = `sub_${crypto.randomUUID()}`;
    const trialEnd = new Date(Date.now() + 14 * 86400 * 1000).toISOString();

    try {
      await db.rpc("link_billing_customer", {
        organization_id: organization.id,
        stripe_customer_id: customerId,
      });

      const gateway = createMemoryGateway();
      gateway.subscriptions.set(subscriptionId, {
        id: subscriptionId,
        customerId,
        plan: "pro",
        interval: "month",
        status: "trialing",
        currentPeriodEnd: trialEnd,
        cancelAtPeriodEnd: false,
        canceledAt: null,
        trialEnd,
      });

      const buildEvent = (type: string) =>
        JSON.stringify({
          id: `evt_${crypto.randomUUID()}`,
          object: "event",
          type,
          data: { object: { id: subscriptionId } },
        });
      const deliver = async (payload: string, signature?: string) =>
        (await handleWebhook(
          new Request("http://localhost/stripe-webhook", {
            method: "POST",
            headers: { "stripe-signature": signature ?? await signWebhook(payload) },
            body: payload,
          }),
          { gateway, db, webhookSecret: WEBHOOK_SECRET },
        )).status;
      const readSubscriptions = async () =>
        (await db.from("subscriptions").select("id, plan, status").eq(
          "organization_id",
          organization.id,
        )).data;

      const created = buildEvent("customer.subscription.created");
      assertEquals(await deliver(created), 200);
      assertEquals(await deliver(created), 200);
      assertEquals(await readSubscriptions(), [{
        id: subscriptionId,
        plan: "pro",
        status: "trialing",
      }]);

      gateway.subscriptions.set(subscriptionId, {
        ...gateway.subscriptions.get(subscriptionId)!,
        status: "active",
      });
      assertEquals(await deliver(buildEvent("customer.subscription.updated")), 200);
      assertEquals(await deliver(created), 200);
      assertEquals(await readSubscriptions(), [{
        id: subscriptionId,
        plan: "pro",
        status: "active",
      }]);

      const stale = await db.rpc("sync_subscription", {
        subscription: {
          id: subscriptionId,
          organization_id: organization.id,
          plan: "pro",
          interval: "month",
          status: "trialing",
          cancel_at_period_end: false,
        },
        fetched_at: new Date(Date.now() - 3600 * 1000).toISOString(),
      });
      assertEquals(stale.data, false);
      assertEquals(await readSubscriptions(), [{
        id: subscriptionId,
        plan: "pro",
        status: "active",
      }]);

      const audit = await db.from("audit_log").select("action").eq(
        "organization_id",
        organization.id,
      ).like("action", "subscription.%").order("id");
      assertEquals(audit.data, [
        { action: "subscription.created" },
        { action: "subscription.updated" },
      ]);

      assertEquals(await deliver(created, "t=1,v1=deadbeef"), 400);
    } finally {
      await cleanUp([organization.id], [owner]);
    }
  },
});

Deno.test({
  name: "checkout returns a URL with a trial for the owner and 403 for a member",
  ignore,
  async fn() {
    const owner = await createUser();
    const member = await createUser();
    const organization = await createOrganization(owner);
    const db = createServiceClient();

    try {
      await addMember(organization.id, member);

      const gateway = createMemoryGateway();
      const request = (token: string) =>
        new Request("http://localhost/create-checkout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            organization_id: organization.id,
            plan: "pro",
            interval: "month",
          }),
        });

      const ok = await handleCheckout(request(owner.token), { gateway, db, appUrl: APP_URL });
      assertEquals(ok.status, 200);
      assertEquals((await ok.json()).url, gateway.checkouts[0]?.url);
      assertEquals(gateway.checkouts[0]?.plan, "pro");
      assertEquals(gateway.checkouts[0]?.trialDays, 14);

      const denied = await handleCheckout(request(member.token), { gateway, db, appUrl: APP_URL });
      await denied.body?.cancel();
      assertEquals(denied.status, 403);
      assertEquals(gateway.checkouts.length, 1);
    } finally {
      await cleanUp([organization.id], [owner, member]);
    }
  },
});
