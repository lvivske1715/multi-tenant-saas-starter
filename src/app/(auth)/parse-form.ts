import "server-only";

import type { z } from "zod";

import { FIELD_NAMES } from "./form-state";
import type { FieldName, FormState } from "./form-state";

export function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

type Parsed<T> = { ok: true; data: T } | { ok: false; state: FormState };

function isFieldName(value: unknown): value is FieldName {
  return FIELD_NAMES.some((name) => name === value);
}

export function parseForm<T extends z.ZodObject>(
  schema: T,
  formData: FormData,
): Parsed<z.output<T>> {
  const raw: Record<string, string> = {};
  for (const key of Object.keys(schema.shape)) raw[key] = text(formData, key);

  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };

  const fieldErrors: Partial<Record<FieldName, string>> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (isFieldName(field)) fieldErrors[field] ??= issue.message;
  }

  const state: FormState = { fieldErrors };
  if (raw.email !== undefined) state.email = raw.email.trim();
  if (raw.name !== undefined) state.name = raw.name.trim();
  return { ok: false, state };
}
