import "server-only";

import type { Route } from "next";
import { z } from "zod";

import { newPasswordSchema, personNameSchema } from "@/lib/schemas";

import { DEFAULT_NEXT } from "./access";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

export const signInForm = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpForm = z.object({
  name: personNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export const emailForm = z.object({ email: emailSchema });

export const newPasswordForm = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((value) => value.password === value.confirm, {
    path: ["confirm"],
    error: "Passwords do not match.",
  });

const emailLinkTypeSchema = z.enum(["signup", "recovery"]);

const emailLinkSchema = z.object({
  tokenHash: z.string().min(1),
  type: emailLinkTypeSchema,
  email: emailSchema,
});

export type EmailLink = z.infer<typeof emailLinkSchema>;
export type EmailLinkType = EmailLink["type"];

export function parseEmailLink(params: {
  token_hash?: unknown;
  type?: unknown;
  email?: unknown;
}): EmailLink | null {
  const parsed = emailLinkSchema.safeParse({
    tokenHash: params.token_hash,
    type: params.type,
    email: params.email,
  });
  return parsed.success ? parsed.data : null;
}

interface EmailLinkKind {
  title: string;
  retry: Route;
  next: Route;
}

const kinds: Record<EmailLinkType, EmailLinkKind> = {
  signup: { title: "Confirm your email", retry: "/sign-up", next: DEFAULT_NEXT },
  recovery: { title: "Reset your password", retry: "/forgot-password", next: "/reset-password" },
};

export function emailLinkType(value: unknown): EmailLinkType | null {
  return emailLinkTypeSchema.safeParse(value).data ?? null;
}

export function emailLinkKind(type: EmailLinkType): EmailLinkKind {
  return kinds[type];
}

export function checkEmailUrl(type: EmailLinkType, email: string): Route {
  const params = new URLSearchParams({ type, email });
  return `/check-email?${params.toString()}` as Route;
}
