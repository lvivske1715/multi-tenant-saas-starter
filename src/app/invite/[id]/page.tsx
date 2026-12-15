import type { Metadata } from "next";
import Link from "next/link";

import { OrgBadge } from "@/components/badges";
import { formatDate } from "@/lib/helpers";
import { requireUser } from "@/server/require-user";
import { signOutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

import { InviteActions } from "./components/invite-actions";

export const metadata: Metadata = { title: "Invitation" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROLE_SENTENCE = {
  admin: "You will manage members and invitations and can read the audit log.",
  member: "You will see the organization’s projects and can work in them.",
};

export default async function InvitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client, user } = await requireUser();

  const { data: invitation } = UUID.test(id)
    ? await client
        .from("invitations")
        .select("id, role, expires_at, organizations!inner(name)")
        .eq("id", id)
        .eq("email", user.email.toLowerCase())
        .is("accepted_at", null)
        .is("declined_at", null)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle()
    : { data: null };

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      {invitation ? (
        <section className="flex w-full max-w-[420px] flex-col gap-[22px] rounded-[14px] border border-border bg-card px-7 pt-8 pb-7">
          <OrgBadge
            name={invitation.organizations.name}
            className="size-12 rounded-xl text-[20px]"
          />
          <div className="flex flex-col gap-2">
            <h1 className="text-[22px] leading-[1.3] font-semibold">
              Join {invitation.organizations.name}
            </h1>
            <p className="text-[15px] leading-normal text-muted-foreground">
              You were invited to join as {invitation.role === "admin" ? "an" : "a"}{" "}
              <strong className="font-semibold text-foreground">
                {invitation.role === "admin" ? "Admin" : "Member"}
              </strong>
              . {invitation.role === "admin" ? ROLE_SENTENCE.admin : ROLE_SENTENCE.member}
            </p>
          </div>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 rounded-[10px] bg-background p-4 text-[14px]">
            <dt className="text-muted-foreground">Signed in as</dt>
            <dd className="m-0 font-medium">{user.email}</dd>
            <dt className="text-muted-foreground">Expires</dt>
            <dd className="m-0 font-medium">{formatDate(invitation.expires_at)}</dd>
          </dl>
          <InviteActions invitationId={invitation.id} />
        </section>
      ) : (
        <InviteProblem email={user.email} next={`/invite/${id}`} />
      )}
    </main>
  );
}

export function InviteProblem({ email, next }: { email: string; next: string }) {
  return (
    <section className="flex w-full max-w-[420px] flex-col gap-5 rounded-[14px] border border-border bg-card px-7 pt-8 pb-7">
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] leading-[1.3] font-semibold">This invitation can’t be used</h1>
        <p className="text-[15px] leading-normal text-muted-foreground">
          It may have expired after 7 days, been withdrawn by an admin, or been sent to a different
          email than {email}. Sign in with the invited address, or ask the person who invited you
          for a new link.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <form action={signOutAction}>
          <input type="hidden" name="next" value={next} />
          <Button type="submit" fullWidth={false} className="px-[18px] font-medium">
            Switch account
          </Button>
        </form>
        <Link
          href="/app"
          className="inline-flex h-11 items-center justify-center rounded-md border border-input px-[18px] text-[15px] font-medium hover:bg-secondary"
        >
          Go to your account
        </Link>
      </div>
    </section>
  );
}
