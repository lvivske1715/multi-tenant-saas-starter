"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cx } from "@/lib/cx";
import { displayName } from "@/lib/helpers";
import { orgPath } from "@/lib/routes";
import { canReadAuditLog } from "@/lib/team";
import type { MyInvitation, MyOrganization } from "@/server/organizations";

import { OrgSwitcher } from "./org-switcher";

const NAV = [
  { section: "projects", label: "Projects" },
  { section: "members", label: "Members" },
  { section: "billing", label: "Billing" },
  { section: "audit", label: "Audit log" },
  { section: "settings", label: "Settings" },
] as const;

export function Sidebar({
  current,
  planLabel,
  organizations,
  invitations,
  user,
  onNavigate,
}: ShellProps & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = NAV.filter(({ section }) => section !== "audit" || canReadAuditLog(current.role));

  return (
    <nav aria-label="Organization" className="flex h-full flex-col gap-5 px-3 py-4">
      <OrgSwitcher
        current={current}
        planLabel={planLabel}
        organizations={organizations}
        invitations={invitations}
        user={user}
        onNavigate={onNavigate}
      />
      <div className="flex flex-col gap-0.5">
        {items.map(({ section, label }) => {
          const href = orgPath(current.slug, section);
          const active = pathname.startsWith(href);
          return (
            <Link
              key={section}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex min-h-9 items-center rounded-md px-2.5 text-[14px] focus-visible:outline-2",
                active
                  ? "bg-secondary font-medium text-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              {label}
            </Link>
          );
        })}
      </div>
      <Link
        href={orgPath(current.slug, "settings?tab=profile")}
        onClick={onNavigate}
        className="mt-auto flex min-w-0 flex-col border-t border-border p-2 pt-4"
      >
        <span className="truncate text-[13px] font-medium">{displayName(user)}</span>
        {user.name ? (
          <span className="truncate text-[12px] text-muted-foreground">{user.email}</span>
        ) : null}
      </Link>
    </nav>
  );
}

export interface ShellProps {
  current: MyOrganization;
  planLabel: string;
  organizations: MyOrganization[];
  invitations: MyInvitation[];
  user: { name: string | null; email: string };
}
