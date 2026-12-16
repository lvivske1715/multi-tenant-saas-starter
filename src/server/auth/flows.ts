import "server-only";

import { personNameSchema } from "@/lib/schemas";
import { getSessionlessSupabase, getSupabase } from "@/lib/supabase/server";
import type { Client } from "@/lib/supabase/types";

import type { EmailLink, EmailLinkType } from "./schemas";

export type AuthError =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "weak_password"
  | "same_password"
  | "rate_limited"
  | "invalid_link"
  | "unknown";

export type AuthResult = { ok: true } | { ok: false; error: AuthError };

interface RawAuthError {
  code?: string | undefined;
  status?: number | undefined;
  message: string;
}

const KNOWN: Partial<Record<string, AuthError>> = {
  invalid_credentials: "invalid_credentials",
  email_not_confirmed: "email_not_confirmed",
  weak_password: "weak_password",
  same_password: "same_password",
  over_request_rate_limit: "rate_limited",
  otp_expired: "invalid_link",
  flow_state_not_found: "invalid_link",
  flow_state_expired: "invalid_link",
};

function fail(error: RawAuthError): { ok: false; error: AuthError } {
  const known =
    (error.code ? KNOWN[error.code] : undefined) ??
    (error.status === 429 ? "rate_limited" : undefined);
  if (known) return { ok: false, error: known };

  console.error("Unexpected auth error", {
    code: error.code,
    status: error.status,
    message: error.message,
  });
  return { ok: false, error: "unknown" };
}

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
}

export async function getSessionUser(client: Client): Promise<SessionUser | null> {
  const { data, error } = await client.auth.getClaims();
  if (error || !data) return null;

  const { claims } = data;
  return {
    id: claims.sub,
    email: claims.email ?? null,
    name: personNameSchema.safeParse(claims.user_metadata?.name).data ?? null,
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  return getSessionUser(await getSupabase());
}

const OK = { ok: true } as const;

const EMAIL_SEND_LIMIT = "over_email_send_rate_limit";

function result(error: RawAuthError | null, tolerated: string[] = []): AuthResult {
  if (!error) return OK;
  if (error.code && tolerated.includes(error.code)) return OK;
  return fail(error);
}

export async function signUp({
  email,
  password,
  name,
}: {
  email: string;
  password: string;
  name: string;
}): Promise<AuthResult> {
  const { error } = await getSessionlessSupabase().auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  return result(error, ["email_exists", "user_already_exists", EMAIL_SEND_LIMIT]);
}

export async function signInWithPassword(
  client: Client,
  credentials: { email: string; password: string },
): Promise<AuthResult> {
  const { error } = await client.auth.signInWithPassword(credentials);
  return result(error);
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const { error } = await getSessionlessSupabase().auth.resetPasswordForEmail(email);
  return result(error, [EMAIL_SEND_LIMIT]);
}

export async function resendEmailLink(type: EmailLinkType, email: string): Promise<AuthResult> {
  if (type === "recovery") return requestPasswordReset(email);
  const { error } = await getSessionlessSupabase().auth.resend({ type: "signup", email });
  return result(error, [EMAIL_SEND_LIMIT]);
}

export async function verifyEmailLink(
  client: Client,
  { tokenHash, type, email }: EmailLink,
): Promise<AuthResult> {
  const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) return result(error);

  const user = await getSessionUser(client);
  if (user?.email?.toLowerCase() !== email) {
    await signOut(client);
    return { ok: false, error: "invalid_link" };
  }
  return OK;
}

export async function updatePassword(client: Client, password: string): Promise<AuthResult> {
  if (!(await getSessionUser(client))) {
    return { ok: false, error: "invalid_link" };
  }
  const { error } = await client.auth.updateUser({ password });
  if (error) return result(error);

  const { error: othersError } = await client.auth.signOut({ scope: "others" });
  if (othersError) {
    console.error("Could not sign out other sessions", {
      code: othersError.code,
      status: othersError.status,
    });
  }
  return OK;
}

export async function signOut(client: Client): Promise<AuthResult> {
  const { error } = await client.auth.signOut({ scope: "local" });
  return result(error);
}
