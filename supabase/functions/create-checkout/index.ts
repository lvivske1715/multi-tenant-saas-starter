import { handleCheckout } from "../_shared/billing/handlers/checkout.ts";
import { createStripeGateway } from "../_shared/billing/gateway/stripe.ts";
import { requireEnv } from "../_shared/env.ts";
import { preflight } from "../_shared/http.ts";
import { createServiceClient } from "../_shared/supabase.ts";

const deps = {
  gateway: createStripeGateway(requireEnv("STRIPE_SECRET_KEY")),
  db: createServiceClient(),
  appUrl: requireEnv("APP_URL"),
};

Deno.serve((req) => preflight(req) ?? handleCheckout(req, deps));
