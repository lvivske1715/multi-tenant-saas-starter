import type { Metadata } from "next";
import Link from "next/link";

import { signOutAction } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";

import { getMyInvitations } from "@/server/organizations";
import { requireUser } from "@/server/require-user";
import { ROLE_LABEL } from "@/lib/team";
import { formatDate } from "@/lib/helpers";
import { invitePath } from "@/lib/routes";
import type { MyInvitation } from "@/server/organizations";

import { NewOrgForm } from "./components/new-org-form";

export const metadata: Metadata = { title: "Create organization" };

export default async function NewOrganizationPage() {
  const { client, user } = await requireUser();
  const invitations = await getMyInvitations(client, user.email);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-[60px] items-center justify-between gap-4 border-b border-border bg-card px-6">
        <Logo />
        <div className="flex min-w-0 items-center gap-4">
          <span className="truncate text-[14px] text-muted-foreground">{user.email}</span>
          <form action={signOutAction}>
            <button
              type="submit"
              className="text-[14px] font-medium whitespace-nowrap text-foreground hover:underline"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
        <NewOrgForm />
        <PendingInvitations invitations={invitations} />
      </main>
    </div>
  );
}

export function PendingInvitations({ invitations }: { invitations: MyInvitation[] }) {
  if (invitations.length === 0) return null;

  return (
    <section className="flex w-full max-w-[460px] flex-col gap-2">
      <h2 className="text-[14px] font-medium">You have been invited</h2>
      <ul className="flex flex-col gap-2">
        {invitations.map((invitation) => (
          <li key={invitation.id}>
            <Link
              href={invitePath(invitation.id)}
              className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-[14px] hover:bg-secondary"
            >
              <span className="font-medium">{invitation.organizationName}</span>
              <span className="text-muted-foreground">
                {ROLE_LABEL[invitation.role]} · until {formatDate(invitation.expiresAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
