export const MAX_INVITE_EMAILS = 20;

export type InviteRole = "admin" | "member";

export type InviteStatus =
  | "sent"
  | "mail_failed"
  | "already_member"
  | "already_invited"
  | "seat_limit"
  | "invalid_email";

export function canManageMembers(role: string) {
  return role === "owner" || role === "admin";
}
