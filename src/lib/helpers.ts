import { z } from "zod";

const emailSchema = z.email();

export function isEmail(value: string): boolean {
  return emailSchema.safeParse(value).success;
}

export function readFormString(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export function displayName(person: { name?: string | null; email: string }): string {
  return person.name?.trim() ? person.name : person.email;
}

export function firstName(label: string): string {
  return label.split(" ")[0] ?? label;
}

const MS_PER_DAY = 86_400_000;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDate(iso: string) {
  return DATE.format(new Date(iso));
}

export function daysLeft(iso: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / MS_PER_DAY));
}

export function expiresIn(iso: string, now = Date.now()): string {
  const days = daysLeft(iso, now);
  if (new Date(iso).getTime() <= now) return "Expired";
  if (days <= 1) return "Tomorrow";
  return `In ${String(days)} days`;
}

export function pluralize(count: number, one: string, many: string) {
  return count === 1 ? one : many;
}

const MESSAGES: Record<string, string> = {
  SL001: "There are no free seats left. Remove someone or upgrade the plan.",
  "23505": "That address is already taken.",
  "42501": "You are not allowed to do that.",
  OW001: "An organization needs an owner. Transfer ownership first.",
  OW002: "Use transfer ownership to change the owner.",
  OW003: "Transfer ownership before leaving.",
  IV001: "This invitation is no longer available.",
  P0002: "That member no longer belongs to this organization.",
};

export const GENERIC_ERROR = "Something went wrong. Try again.";

export function getPgErrorMessage(error: { code?: string | undefined } | null | undefined): string {
  return (error?.code ? MESSAGES[error.code] : undefined) ?? GENERIC_ERROR;
}
