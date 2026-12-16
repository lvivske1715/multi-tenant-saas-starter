"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";

import { getSupabase } from "@/lib/supabase/server";
import {
  checkEmailUrl,
  DEFAULT_NEXT,
  emailForm,
  emailLinkKind,
  emailLinkType,
  newPasswordForm,
  parseEmailLink,
  requestPasswordReset,
  resendEmailLink,
  safeNext,
  SIGN_IN,
  signInForm,
  signInWithPassword,
  signOut,
  signUp,
  signUpForm,
  updatePassword,
  verifyEmailLink,
} from "@/server/auth";
import type { AuthResult } from "@/server/auth";

import type { FormState } from "./form-state";
import { parseForm, text } from "./parse-form";

type Failure = Extract<AuthResult, { ok: false }>;

function failed(result: Failure, extra: Partial<FormState> = {}): FormState {
  return { error: result.error, ...extra };
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const form = parseForm(signInForm, formData);
  if (!form.ok) return form.state;

  const result = await signInWithPassword(await getSupabase(), form.data);
  if (!result.ok) return failed(result, { email: form.data.email });
  redirect(safeNext(text(formData, "next")) as Route);
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const form = parseForm(signUpForm, formData);
  if (!form.ok) return form.state;

  const result = await signUp(form.data);
  if (!result.ok) return failed(result, { email: form.data.email, name: form.data.name });
  redirect(checkEmailUrl("signup", form.data.email));
}

export async function requestPasswordResetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const form = parseForm(emailForm, formData);
  if (!form.ok) return form.state;

  const result = await requestPasswordReset(form.data.email);
  if (!result.ok) return failed(result, { email: form.data.email });
  redirect(checkEmailUrl("recovery", form.data.email));
}

export async function resendEmailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const form = parseForm(emailForm, formData);
  const type = emailLinkType(text(formData, "type"));
  if (!form.ok || !type) return { error: "unknown" };

  const result = await resendEmailLink(type, form.data.email);
  return result.ok ? { sent: true } : failed(result);
}

export async function updatePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const form = parseForm(newPasswordForm, formData);
  if (!form.ok) return form.state;

  const result = await updatePassword(await getSupabase(), form.data.password);
  if (!result.ok) return failed(result);
  redirect(DEFAULT_NEXT);
}

export async function confirmEmailAction(formData: FormData): Promise<void> {
  const link = parseEmailLink({
    token_hash: text(formData, "token_hash"),
    type: text(formData, "type"),
    email: text(formData, "email"),
  });
  if (!link) redirect("/auth/confirm?error=invalid_link");

  const result = await verifyEmailLink(await getSupabase(), link);
  if (!result.ok) {
    redirect(
      `/auth/confirm?error=${result.error === "rate_limited" ? "rate_limited" : "invalid_link"}`,
    );
  }

  redirect(emailLinkKind(link.type).next);
}

export async function signOutAction(formData: FormData): Promise<void> {
  await signOut(await getSupabase());
  const next = safeNext(text(formData, "next"));
  redirect(
    next === DEFAULT_NEXT
      ? SIGN_IN
      : (`${SIGN_IN}?${new URLSearchParams({ next }).toString()}` as Route),
  );
}
