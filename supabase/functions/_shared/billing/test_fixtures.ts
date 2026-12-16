import Stripe from "stripe";

import { createClient } from "@supabase/supabase-js";

import { createServiceClient } from "../supabase.ts";
import { cryptoProvider } from "./gateway/stripe.ts";

export const WEBHOOK_SECRET = "whsec_test_secret";
export const APP_URL = "http://localhost:3000";

const localEnv: Record<string, string> = {
  SUPABASE_URL: "NEXT_PUBLIC_SUPABASE_URL",
  SUPABASE_ANON_KEY: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  SUPABASE_SERVICE_ROLE_KEY: "SUPABASE_SECRET_KEY",
};

for (const [name, source] of Object.entries(localEnv)) {
  const value = Deno.env.get(source);
  if (value && !Deno.env.get(name)) Deno.env.set(name, value);
}

export const databaseAvailable = Boolean(
  Deno.env.get("SUPABASE_URL") && Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
);

export function signWebhook(payload: string): Promise<string> {
  return Stripe.webhooks.generateTestHeaderStringAsync({
    payload,
    secret: WEBHOOK_SECRET,
    cryptoProvider,
  });
}

export async function createUser() {
  const email = `user-${crypto.randomUUID()}@example.test`;
  const password = `pw-${crypto.randomUUID()}`;
  const service = createServiceClient();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;

  const client = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;

  return { id: data.user.id, client, token: signedIn.data.session.access_token };
}

export type TestUser = Awaited<ReturnType<typeof createUser>>;

export async function createOrganization(owner: TestUser) {
  const slug = `org-${crypto.randomUUID().slice(0, 8)}`;
  const { error } = await owner.client.from("organizations").insert({ name: "Billing Org", slug });
  if (error) throw error;
  const { data, error: readError } = await owner.client
    .from("organizations")
    .select("id, slug")
    .eq("slug", slug)
    .single();
  if (readError) throw readError;
  return data as { id: string; slug: string };
}

export async function addMember(organizationId: string, user: TestUser) {
  const { error } = await createServiceClient()
    .from("memberships")
    .insert({ organization_id: organizationId, user_id: user.id, role: "member" });
  if (error) throw error;
}

export async function cleanUp(organizationIds: string[], users: TestUser[]) {
  const service = createServiceClient();
  for (const id of organizationIds) await service.from("organizations").delete().eq("id", id);
  for (const user of users) await service.auth.admin.deleteUser(user.id);
}
