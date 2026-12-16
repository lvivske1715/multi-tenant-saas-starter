import { cx } from "@/lib/cx";
import { ROLE_LABEL } from "@/lib/team";
import type { Role } from "@/lib/team";

export function OrgBadge({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        "flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-[14px] font-semibold text-primary-foreground",
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cx(
        "inline-flex h-[26px] items-center rounded-md px-2.5 text-[12px] font-medium",
        role === "owner" ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground",
      )}
    >
      {ROLE_LABEL[role]}
    </span>
  );
}
