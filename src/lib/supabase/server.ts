import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getEnv } from "@/lib/env";

import { sessionCookies } from "./cookies";
import type { Database } from "./database.types";
import type { Client } from "./types";

export async function getSupabase(): Promise<Client> {
  const store = await cookies();
  const env = getEnv();

  return createServerClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of sessionCookies(env.appUrl, toSet)) {
            store.set(name, value, options);
          }
        } catch {
          return;
        }
      },
    },
  });
}

export function getSessionlessSupabase(): Client {
  const env = getEnv();
  return createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
