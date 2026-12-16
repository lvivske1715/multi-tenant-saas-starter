import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { requireEnv } from "./env.ts";

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export type Client = SupabaseClient;

export function createUserClient(req: Request): Client {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_ANON_KEY"), {
    ...options,
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

export function createServiceClient(): Client {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), options);
}
