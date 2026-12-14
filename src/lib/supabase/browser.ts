import { createBrowserClient } from "@supabase/ssr";

import { getEnv } from "@/lib/env";

import type { Database } from "./database.types";
import type { Client } from "./types";

export function createBrowserSupabase(): Client {
  const env = getEnv();
  return createBrowserClient<Database>(env.supabaseUrl, env.supabasePublishableKey);
}
