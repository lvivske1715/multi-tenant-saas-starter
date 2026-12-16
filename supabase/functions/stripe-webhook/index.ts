import { createStripeGateway } from "../_shared/billing/gateway/stripe.ts";
import { handleWebhook } from "../_shared/billing/handlers/webhook.ts";
import { requireEnv } from "../_shared/env.ts";
import { createServiceClient } from "../_shared/supabase.ts";

const deps = {
  gateway: createStripeGateway(requireEnv("STRIPE_SECRET_KEY")),
  db: createServiceClient(),
  webhookSecret: requireEnv("STRIPE_WEBHOOK_SECRET"),
};

Deno.serve((req) => handleWebhook(req, deps));
