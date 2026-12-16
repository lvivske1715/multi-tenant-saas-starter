import { isPaidStatus, PLANS, type PlanId } from "../../supabase/functions/_shared/plans";
import { MAX_INVITE_EMAILS } from "../../supabase/functions/_shared/invitations/types";
import type { InviteStatus } from "../../supabase/functions/_shared/invitations/types";

export type Role = "owner" | "admin" | "member";
export type { InviteRole } from "../../supabase/functions/_shared/invitations/types";

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

export { canManageMembers as canManage } from "../../supabase/functions/_shared/invitations/types";

export function canReadAuditLog(role: string) {
  return role === "owner" || role === "admin";
}

export function getCurrentPlan(subscriptions: { plan: string; status: string }[]): PlanId {
  let best: PlanId = "free";
  for (const { plan, status } of subscriptions) {
    if (!isPaidStatus(status) || !(plan in PLANS)) continue;
    const candidate = plan as PlanId;
    if (PLANS[candidate].rank > PLANS[best].rank) best = candidate;
  }
  return best;
}

export function getSeatLimit(plan: PlanId): number | null {
  return PLANS[plan].seatLimit;
}

export function getProjectLimit(plan: PlanId): number | null {
  return PLANS[plan].projectLimit;
}

export function getPlanName(plan: PlanId): string {
  return PLANS[plan].name;
}

export { MAX_INVITE_EMAILS };

export const INVITE_STATUS_MESSAGE: Record<Exclude<InviteStatus, "sent">, string> = {
  mail_failed:
    "Invitation saved, but the email could not be sent. Resend it from Pending invitations.",
  already_member: "Already a member.",
  already_invited: "Already invited.",
  seat_limit: "No free seats left.",
  invalid_email: "Not a valid email.",
};

export interface InviteResult {
  email: string;
  status: InviteStatus;
}
