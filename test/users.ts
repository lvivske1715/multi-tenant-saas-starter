import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

import { testEnv } from "./env";

export function serviceClient() {
  return createClient<Database>(
    testEnv("NEXT_PUBLIC_SUPABASE_URL"),
    testEnv("SUPABASE_SECRET_KEY"),
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export function anonClient() {
  return createClient<Database>(
    testEnv("NEXT_PUBLIC_SUPABASE_URL"),
    testEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function createConfirmedUser() {
  const email = `user-${randomUUID()}@example.test`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  return { id: data.user.id, email, password };
}

export type TestUser = Awaited<ReturnType<typeof createConfirmedUser>>;
export type UserClient = ReturnType<typeof anonClient>;

export async function signInAs(user: TestUser) {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });
  if (error) throw error;
  return client;
}

export async function createOrganization(client: UserClient, name: string) {
  const slug = `org-${randomUUID().slice(0, 8)}`;
  const { error } = await client.from("organizations").insert({ name, slug });
  if (error) throw error;
  const { data, error: readError } = await client
    .from("organizations")
    .select("id")
    .eq("slug", slug)
    .single();
  if (readError) throw readError;
  return data.id;
}

export async function invite(
  client: UserClient,
  organizationId: string,
  email: string,
  role: "admin" | "member",
) {
  const { data, error } = await client
    .from("invitations")
    .insert({ organization_id: organizationId, email, role })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function addMember(
  ownerClient: UserClient,
  organizationId: string,
  role: "admin" | "member",
) {
  const user = await createConfirmedUser();
  const client = await signInAs(user);
  const invitationId = await invite(ownerClient, organizationId, user.email, role);
  const { error } = await client.rpc("accept_invitation", { invitation_id: invitationId });
  if (error) throw error;
  return { ...user, client };
}

export type TestMember = Awaited<ReturnType<typeof addMember>>;

export async function deleteUser(id: string) {
  await serviceClient().auth.admin.deleteUser(id);
}
