import { handleDeleteOrganization } from "../_shared/account/delete.ts";
import { createStripeGateway } from "../_shared/billing/gateway/stripe.ts";
import { requireEnv } from "../_shared/env.ts";
import { preflight } from "../_shared/http.ts";
import { createServiceClient } from "../_shared/supabase.ts";

const deps = {
  gateway: createStripeGateway(requireEnv("STRIPE_SECRET_KEY")),
  db: createServiceClient(),
};

Deno.serve((req) => preflight(req) ?? handleDeleteOrganization(req, deps));
