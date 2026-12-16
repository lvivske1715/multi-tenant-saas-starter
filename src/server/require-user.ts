import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { getSupabase } from "@/lib/supabase/server";
import { SIGN_IN, getSessionUser } from "@/server/auth";

export const requireUser = cache(async () => {
  const client = await getSupabase();
  const user = await getSessionUser(client);
  if (!user?.email) redirect(SIGN_IN);
  return { client, user: { ...user, email: user.email } };
});
