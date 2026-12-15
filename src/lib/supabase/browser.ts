"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";

import { getEnv } from "@/lib/env";

import type { Database } from "./database.types";
import type { Client } from "./types";

export function createBrowserSupabase(): Client {
  const env = getEnv();
  return createBrowserClient<Database>(env.supabaseUrl, env.supabasePublishableKey);
}

export function useSupabase() {
  const [client] = useState(createBrowserSupabase);
  return client;
}

type FunctionResult<T> = { ok: true; data: T } | { ok: false; status: number; data: unknown };

export async function callFunction<T>(
  client: Client,
  name: string,
  body: Record<string, unknown>,
): Promise<FunctionResult<T>> {
  const response = await client.functions.invoke<T>(name, { body });
  const error: unknown = response.error;
  if (!error) return { ok: true, data: response.data as T };
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    return { ok: false, status: response.status, data: await response.json().catch(() => null) };
  }
  return { ok: false, status: 0, data: null };
}
