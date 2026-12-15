import { z } from "zod";

import { PASSWORD_LENGTH_MESSAGE, PASSWORD_MIN_LENGTH } from "./password";

export const personNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name, up to 80 characters.")
  .max(80, "Enter your name, up to 80 characters.")
  .refine((value) => !/\p{C}/u.test(value), "Enter your name, up to 80 characters.");

export const organizationNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name for the organization.")
  .max(80, "Use at most 80 characters.")
  .refine((value) => !/\p{C}/u.test(value), "Remove special characters from the name.");

export const newPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH, PASSWORD_LENGTH_MESSAGE);

const SLUG_MIN = 3;
const SLUG_MAX = 48;

export const slugSchema = z
  .string()
  .min(SLUG_MIN, `Use at least ${String(SLUG_MIN)} characters.`)
  .max(SLUG_MAX, `Use at most ${String(SLUG_MAX)} characters.`)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.");

const UNDECOMPOSED: Record<string, string> = { ł: "l", đ: "d", ø: "o", ß: "ss", æ: "ae", œ: "oe" };

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[łđøßæœ]/g, (char) => UNDECOMPOSED[char] ?? "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/, "");
}
