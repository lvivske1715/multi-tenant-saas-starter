import { ROLE_LABEL } from "./team";

export type AuditArea = "members" | "invitations" | "billing" | "settings";

export const AUDIT_AREAS: readonly { id: AuditArea; label: string; actions: readonly string[] }[] =
  [
    {
      id: "members",
      label: "Members",
      actions: [
        "member.joined",
        "member.left",
        "member.removed",
        "member.role_changed",
        "ownership.transferred",
      ],
    },
    {
      id: "invitations",
      label: "Invitations",
      actions: [
        "invitation.sent",
        "invitation.accepted",
        "invitation.declined",
        "invitation.revoked",
      ],
    },
    {
      id: "billing",
      label: "Billing",
      actions: ["subscription.created", "subscription.updated", "subscription.canceled"],
    },
    { id: "settings", label: "Settings", actions: ["organization.updated"] },
  ];

export function isAuditArea(value: string | undefined): value is AuditArea {
  return AUDIT_AREAS.some((area) => area.id === value);
}

export function actionsForArea(area: AuditArea): readonly string[] {
  return AUDIT_AREAS.find((item) => item.id === area)?.actions ?? [];
}

export function areaOf(action: string) {
  return AUDIT_AREAS.find((area) => area.actions.includes(action)) ?? null;
}

export const STRIPE_ACTOR = "stripe";

export interface AuditEntry {
  id: number;
  action: string;
  actorId: string | null;
  actorEmail: string | null;
  target: string | null;
  metadata: unknown;
  createdAt: string;
}

type Meta = Record<string, unknown>;

function asMeta(value: unknown): Meta {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Meta)
    : {};
}

function text(meta: Meta, key: string): string | null {
  const value = meta[key];
  return typeof value === "string" && value ? value : null;
}

function roleName(value: string | null): string {
  return value && value in ROLE_LABEL ? ROLE_LABEL[value as keyof typeof ROLE_LABEL] : "a role";
}

function planName(value: string | null): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "a paid";
}

function intervalName(value: string | null): string {
  return value === "year" ? "yearly" : "monthly";
}

function subscriptionUpdate(plan: string | null, meta: Meta): string {
  const from = asMeta(meta.from);
  const fromPlan = text(from, "plan");
  const fromInterval = text(from, "interval");
  const interval = text(meta, "interval");
  const name = planName(plan);

  if (fromPlan && plan && fromPlan !== plan) {
    return `Changed the plan from ${planName(fromPlan)} to ${name}`;
  }
  if (fromInterval && interval && fromInterval !== interval) {
    return `Switched the ${name} plan to ${intervalName(interval)} billing`;
  }
  if (meta.cancel_at_period_end === true) {
    return `Set the ${name} plan to end with the current period`;
  }
  const status = text(meta, "status");
  const fromStatus = text(from, "status");
  if (fromStatus === "trialing" && status === "active")
    return `Trial ended, the ${name} plan is active`;
  if (status === "past_due") return `The payment for the ${name} plan failed`;
  if (fromStatus && fromStatus !== status)
    return `The ${name} plan changed from ${fromStatus} to ${status ?? "another state"}`;
  return `Updated the ${name} plan`;
}

function organizationUpdate(meta: Meta): string {
  const from = asMeta(meta.from);
  const to = asMeta(meta.to);
  const parts: string[] = [];
  const fromName = text(from, "name");
  const toName = text(to, "name");
  const fromSlug = text(from, "slug");
  const toSlug = text(to, "slug");
  if (fromName && toName && fromName !== toName) {
    parts.push(`Renamed the organization from ${fromName} to ${toName}`);
  }
  if (fromSlug && toSlug && fromSlug !== toSlug) {
    parts.push(`${parts.length ? "changed" : "Changed"} the address from ${fromSlug} to ${toSlug}`);
  }
  return parts.length ? parts.join(" and ") : "Updated the organization";
}

export function describeEntry(entry: AuditEntry): string {
  const meta = asMeta(entry.metadata);
  const target = entry.target ?? "someone";
  const role = roleName(text(meta, "role"));

  switch (entry.action) {
    case "member.joined":
      return entry.actorEmail && entry.actorEmail === entry.target
        ? `Joined as ${role}`
        : `Added ${target} as ${role}`;
    case "member.left":
      return "Left the organization";
    case "member.removed":
      return `Removed ${target} from the organization`;
    case "member.role_changed":
      return `Changed ${target} from ${roleName(text(meta, "from"))} to ${roleName(text(meta, "to"))}`;
    case "ownership.transferred":
      return `Made ${target} the owner`;
    case "invitation.sent":
      return `Invited ${target} as ${role}`;
    case "invitation.accepted":
      return `Accepted the invitation and joined as ${role}`;
    case "invitation.declined":
      return "Declined the invitation";
    case "invitation.revoked":
      return `Revoked the invitation for ${target}`;
    case "organization.updated":
      return organizationUpdate(meta);
    case "subscription.created":
      return text(meta, "status") === "trialing"
        ? `Trial started on the ${planName(entry.target)} plan`
        : `Subscribed to the ${planName(entry.target)} plan, billed ${intervalName(text(meta, "interval"))}`;
    case "subscription.updated":
      return subscriptionUpdate(entry.target, meta);
    case "subscription.canceled":
      return `The ${planName(entry.target)} plan was canceled`;
    default:
      return entry.action;
  }
}

export function actorLabel(
  entry: Pick<AuditEntry, "actorId" | "actorEmail">,
  names: ReadonlyMap<string, string>,
): string {
  const named = entry.actorId ? names.get(entry.actorId) : undefined;
  return named ?? entry.actorEmail ?? "Stripe";
}

const CURSOR = /^(\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))_(\d{1,18})$/;

export function encodeCursor(entry: Pick<AuditEntry, "createdAt" | "id">): string {
  return `${entry.createdAt}_${String(entry.id)}`;
}

export function decodeCursor(value: string | undefined) {
  const match = value ? CURSOR.exec(value) : null;
  return match?.[1] && match[2] ? { createdAt: match[1], id: match[2] } : null;
}
