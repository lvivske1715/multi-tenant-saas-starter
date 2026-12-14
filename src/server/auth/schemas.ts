import "server-only";

import type { Route } from "next";
import { z } from "zod";

import { PASSWORD_LENGTH_MESSAGE, PASSWORD_MIN_LENGTH } from "@/lib/password";

import { DEFAULT_NEXT } from "./access";

const NAME_MAX = 80;
const NAME_MESSAGE = `Enter your name, up to ${String(NAME_MAX)} characters.`;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH, PASSWORD_LENGTH_MESSAGE);

export const nameSchema = z
  .string()
  .trim()
  .min(1, NAME_MESSAGE)
  .max(NAME_MAX, NAME_MESSAGE)
  .refine((value) => !/\p{C}/u.test(value), NAME_MESSAGE);

export const signInForm = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpForm = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const emailForm = z.object({ email: emailSchema });

export const newPasswordForm = z
  .object({ password: passwordSchema, confirm: z.string() })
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
