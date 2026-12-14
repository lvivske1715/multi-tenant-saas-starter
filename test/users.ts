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

export async function deleteUser(id: string) {
  await serviceClient().auth.admin.deleteUser(id);
}
