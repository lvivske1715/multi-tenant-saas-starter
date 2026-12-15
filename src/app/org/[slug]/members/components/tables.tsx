import { cx } from "@/lib/cx";
import { displayName, formatDate, daysLeft, expiresIn } from "@/lib/helpers";
import type { Role } from "@/lib/team";
import { ROLE_LABEL } from "@/lib/team";

import { RoleMenu } from "./role-menu";
import { PendingActions } from "./pending-actions";

interface Member {
  user_id: string;
  email: string;
  name: string | null;
  role: Role;
  joined_at: string;
}

export function MembersTable({
  members,
  organization,
  viewer,
}: {
  members: Member[];
  organization: { id: string; name: string };
  viewer: { id: string; role: Role };
}) {
  return (
    <table className="w-full text-[14px]">
      <thead>
        <tr>
          <th className={HEAD_CELL}>Name</th>
          <th className={cx(HEAD_CELL, "w-40")}>Role</th>
          <th className={cx(HEAD_CELL, "hidden w-36 sm:table-cell")}>Joined</th>
        </tr>
      </thead>
      <tbody>
        {members.map((member) => (
          <tr key={member.user_id} className="border-t border-border">
            <td className={BODY_CELL}>
              <div className="flex flex-col">
                <span className="font-medium">
                  {displayName(member)}
                  {member.user_id === viewer.id ? (
                    <span className="ml-2 text-[12px] font-normal text-muted-foreground">You</span>
                  ) : null}
                </span>
                {member.name ? (
                  <span className="text-[13px] text-muted-foreground">{member.email}</span>
                ) : null}
              </div>
            </td>
            <td className={BODY_CELL}>
              <RoleMenu
                organizationId={organization.id}
                organizationName={organization.name}
                viewer={viewer}
                member={{
                  userId: member.user_id,
                  label: displayName(member),
                  role: member.role,
                }}
              />
            </td>
            <td className={cx(BODY_CELL, "hidden text-muted-foreground sm:table-cell")}>
              {formatDate(member.joined_at)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface PendingInvitation {
  id: string;
  email: string;
  role: Role;
  invited_by: string | null;
  expires_at: string;
}

export function PendingTable({
  invitations,
  inviterName,
  now,
}: {
  invitations: PendingInvitation[];
  inviterName: (id: string | null) => string;
  now: number;
}) {
  if (invitations.length === 0) {
    return (
      <p className="px-6 py-10 text-center text-[14px] text-muted-foreground">
        No pending invitations.
      </p>
    );
  }

  return (
    <table className="w-full text-[14px]">
      <thead>
        <tr>
          <th className={HEAD_CELL}>Email</th>
          <th className={cx(HEAD_CELL, "hidden w-28 sm:table-cell")}>Role</th>
          <th className={cx(HEAD_CELL, "hidden w-40 md:table-cell")}>Invited by</th>
          <th className={cx(HEAD_CELL, "w-32")}>Expires</th>
          <th className={cx(HEAD_CELL, "w-44")}>
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {invitations.map((invitation) => {
          const expired = new Date(invitation.expires_at).getTime() <= now;
          const urgent = expired || daysLeft(invitation.expires_at, now) <= 1;
          return (
            <tr key={invitation.id} className="border-t border-border">
              <td className={cx(BODY_CELL, "py-4 font-medium")}>{invitation.email}</td>
              <td className={cx(BODY_CELL, "hidden py-4 sm:table-cell")}>
                {ROLE_LABEL[invitation.role]}
              </td>
              <td className={cx(BODY_CELL, "hidden py-4 text-muted-foreground md:table-cell")}>
                {inviterName(invitation.invited_by)}
              </td>
              <td
                className={cx(BODY_CELL, "py-4", urgent ? "text-brand" : "text-muted-foreground")}
              >
                {expiresIn(invitation.expires_at, now)}
              </td>
              <td className={cx(BODY_CELL, "text-right whitespace-nowrap")}>
                <PendingActions
                  invitationId={invitation.id}
                  email={invitation.email}
                  expired={expired}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const HEAD_CELL =
  "px-4 py-3 text-left text-[13px] font-medium text-muted-foreground first:pl-6 last:pr-6";
const BODY_CELL = "px-4 py-3 first:pl-6 last:pr-6";
