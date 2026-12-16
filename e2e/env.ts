import { existsSync } from "node:fs";
import { resolve } from "node:path";

export function loadTestEnv() {
  const file = resolve(import.meta.dirname, "..", ".env.test");
  if (existsSync(file)) process.loadEnvFile(file);
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Run yarn db:env:test > .env.test`);
  return value;
}

export function assertLocalStack() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(url)) {
    throw new Error("The e2e tests create and delete users and only run against the local stack");
  }
}
