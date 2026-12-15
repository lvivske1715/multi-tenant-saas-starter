"use client";

import Link from "next/link";

import { signOutAction } from "@/app/(auth)/actions";
import { CheckIcon, PlusIcon, SelectorIcon } from "@/components/icons";
import { OrgBadge } from "@/components/badges";
import { Menu } from "@/components/ui/menu";
import { ROLE_LABEL } from "@/lib/team";
import { invitePath, NEW_ORG_PATH, orgPath } from "@/lib/routes";

import type { ShellProps } from "./sidebar";

const itemClass =
  "flex w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[14px] hover:bg-secondary focus-visible:bg-secondary";

export function OrgSwitcher({
  current,
  planLabel,
  organizations,
  invitations,
  user,
  onNavigate,
}: Pick<ShellProps, "current" | "planLabel" | "organizations" | "invitations" | "user"> & {
  onNavigate?: (() => void) | undefined;
}) {
  return (
    <Menu
      label={`Switch organization, current: ${current.name}`}
      className="w-full"
      triggerClassName="flex w-full items-center gap-2.5 rounded-[10px] border border-border bg-card p-2 text-left hover:bg-secondary"
      trigger={
        <>
          <OrgBadge name={current.name} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[14px] font-semibold">{current.name}</span>
            <span className="text-[12px] text-muted-foreground">{planLabel}</span>
          </span>
          <span className="text-muted-foreground">
            <SelectorIcon />
          </span>
        </>
      }
    >
      {(close) => {
        const done = () => {
          close();
          onNavigate?.();
        };
        return (
          <>
            <p className="truncate px-2.5 pt-2 pb-1 text-[12px] text-muted-foreground">
              {user.email}
            </p>
            {organizations.map((organization) => {
              const active = organization.id === current.id;
              return (
                <Link
                  key={organization.id}
                  href={orgPath(organization.slug)}
                  onClick={done}
                  role="menuitemradio"
                  aria-checked={active}
                  className={`${itemClass} min-h-11`}
                >
                  <OrgBadge
                    name={organization.name}
                    className="size-[26px] rounded-[7px] bg-track text-[12px] text-foreground"
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[14px] font-medium">{organization.name}</span>
                    <span className="text-[12px] text-muted-foreground">
                      {ROLE_LABEL[organization.role]}
                    </span>
                  </span>
                  {active ? <CheckIcon /> : null}
                </Link>
              );
            })}
            {invitations.length > 0 ? (
              <>
                <p className="px-2.5 pt-2 pb-1 text-[12px] text-muted-foreground">Invitations</p>
                {invitations.map((invitation) => (
                  <Link
                    key={invitation.id}
                    href={invitePath(invitation.id)}
                    onClick={done}
                    role="menuitem"
                    className={`${itemClass} min-h-11`}
                  >
                    <span className="flex-1 truncate font-medium">
                      {invitation.organizationName}
                    </span>
                    <span className="text-[12px] text-muted-foreground">Review</span>
                  </Link>
                ))}
              </>
            ) : null}
            <div className="mx-1 my-1.5 h-px bg-border" />
            <Link
              href={NEW_ORG_PATH}
              onClick={done}
              role="menuitem"
              className={`${itemClass} min-h-10`}
            >
              <PlusIcon />
              Create organization
            </Link>
            <Link
              href={orgPath(current.slug, "settings?tab=profile")}
              onClick={done}
              role="menuitem"
              className={`${itemClass} min-h-10 pl-9`}
            >
              Your account
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                role="menuitem"
                className={`${itemClass} min-h-10 pl-9 text-muted-foreground`}
              >
                Sign out
              </button>
            </form>
          </>
        );
      }}
    </Menu>
  );
}
