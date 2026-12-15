import { requireEnv } from "../_shared/env.ts";
import { preflight } from "../_shared/http.ts";
import { handleSendInvitation } from "../_shared/invitations/send.ts";
import { createMailGateway } from "../_shared/mail/gateway/index.ts";
import { createServiceClient } from "../_shared/supabase.ts";

const deps = {
  db: createServiceClient(),
  mail: createMailGateway(),
  appUrl: requireEnv("APP_URL"),
};

Deno.serve((req) => preflight(req) ?? handleSendInvitation(req, deps));
