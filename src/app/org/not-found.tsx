import Link from "next/link";

import { Logo } from "@/components/logo";
import { OrgBadge } from "@/components/badges";
import { ROLE_LABEL } from "@/lib/team";
import { NEW_ORG_PATH, orgPath } from "@/lib/routes";
import { getMyOrganizations } from "@/server/organizations";
import { requireUser } from "@/server/require-user";

export default async function OrganizationNotFound() {
  const { client, user } = await requireUser();
  const organizations = await getMyOrganizations(client, user.id);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-[60px] items-center justify-between gap-4 border-b border-border bg-card px-6">
        <Logo />
        <span className="truncate text-[14px] text-muted-foreground">{user.email}</span>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[480px] flex-col gap-6">
          <div className="flex flex-col gap-2.5">
            <h1 className="text-[26px] leading-tight font-semibold tracking-tight">
              This organization isn’t available to you
            </h1>
            <p className="text-[15px] leading-[1.55] text-muted-foreground">
              It doesn’t exist, or you aren’t a member. If someone shared this link, ask an owner or
              admin there to invite {user.email}.
            </p>
          </div>
          {organizations.length > 0 ? (
            <section className="overflow-hidden rounded-xl border border-border bg-card">
              <p className="px-[18px] py-3.5 text-[13px] text-muted-foreground">
                Open one of yours
              </p>
              {organizations.map((organization) => (
                <Link
                  key={organization.id}
                  href={orgPath(organization.slug)}
                  className="flex items-center gap-3 border-t border-border px-[18px] py-3 hover:bg-secondary"
                >
                  <OrgBadge name={organization.name} className="size-7 rounded-[7px] text-[12px]" />
                  <span className="flex-1 text-[14px] font-medium">{organization.name}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {ROLE_LABEL[organization.role]}
                  </span>
                </Link>
              ))}
            </section>
          ) : (
            <Link
              href={NEW_ORG_PATH}
              className="inline-flex h-[42px] w-fit items-center rounded-md bg-primary px-[18px] text-[14px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              Create an organization
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
