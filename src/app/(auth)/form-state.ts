import { PASSWORD_LENGTH_MESSAGE } from "@/lib/password";
import type { AuthError } from "@/server/auth";

export const FIELD_NAMES = ["name", "email", "password", "confirm"] as const;
export type FieldName = (typeof FIELD_NAMES)[number];

export interface FormState {
  error?: AuthError;
  fieldErrors?: Partial<Record<FieldName, string>>;
  email?: string;
  name?: string;
  sent?: boolean;
}

export const initialState: FormState = {};

export const errorMessages: Record<AuthError, string> = {
  invalid_credentials: "Email or password is incorrect.",
  email_not_confirmed: "Confirm your email before signing in.",
  weak_password: PASSWORD_LENGTH_MESSAGE,
  same_password: "Choose a password you have not used before.",
  rate_limited: "Too many attempts. Try again in a few minutes.",
  invalid_link: "This link is not valid or has expired.",
  unknown: "Something went wrong. Try again.",
};
