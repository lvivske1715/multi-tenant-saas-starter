"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { EmailChips } from "@/components/email-chips";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { cx } from "@/lib/cx";
import { pluralize, GENERIC_ERROR } from "@/lib/helpers";
import { callFunction, useSupabase } from "@/lib/supabase/browser";
import { INVITE_STATUS_MESSAGE } from "@/lib/team";
import type { InviteResult, InviteRole } from "@/lib/team";
import { PlusIcon } from "@/components/icons";

import { SeatStrip } from "../../components/seat-meter";

interface InviteDialogProps {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  knownEmails: string[];
  members: number;
  pending: number;
  limit: number | null;
  planName: string;
  viewerIsOwner: boolean;
  ownerName: string;
}

const ROLE_HELP: Record<InviteRole, string> = {
  member: "Works with projects and data. Cannot manage people, billing or the audit log.",
  admin: "Manages members and invitations and reads the audit log. Cannot change the owner.",
};

function InviteDialog({
  open,
  onClose,
  organizationId,
  knownEmails,
  members,
  pending,
  limit,
  planName,
  viewerIsOwner,
  ownerName,
}: InviteDialogProps) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<InviteRole>("member");
  const [view, setView] = useState<"form" | "limit">("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<InviteResult[]>([]);

  const used = members + pending;
  const seatsLeft = limit === null ? null : Math.max(0, limit - used);
  const seatEmails = emails.filter((email) => !knownEmails.includes(email));
  const overLimit = seatsLeft !== null && seatEmails.length > seatsLeft;
  const after = used + seatEmails.length;

  function close() {
    setEmails([]);
    setProblems([]);
    setError(null);
    setView("form");
    onClose();
  }

  async function submit() {
    if (emails.length === 0) return;
    if (overLimit) {
      setView("limit");
      return;
    }
    setBusy(true);
    setError(null);
    setProblems([]);
    const result = await callFunction<{ results: InviteResult[] }>(client, "send-invitation", {
      organizationId,
      emails,
      role,
    });
    setBusy(false);

    if (!result.ok) {
      setError(result.status === 403 ? "You are not allowed to invite people." : GENERIC_ERROR);
      return;
    }

    const failed = result.data.results.filter((item) => item.status !== "sent");
    const sent = result.data.results.length - failed.length;
    if (sent > 0) {
      notify(sent === 1 ? "Invitation sent" : `${String(sent)} invitations sent`);
      router.refresh();
    }
    if (failed.length === 0) {
      close();
      return;
    }
    setProblems(failed);
    setEmails(failed.map((item) => item.email));
  }

  if (view === "limit" && limit !== null) {
    const free = seatsLeft ?? 0;
    const extra = seatEmails.length - free;
    return (
      <Dialog
        open={open}
        onClose={close}
        width="max-w-[500px]"
        title={`${String(seatEmails.length)} ${pluralize(seatEmails.length, "invitation", "invitations")}, ${String(free)} free ${pluralize(free, "seat", "seats")}`}
        description={`The ${planName} plan has ${String(limit)} seats. ${String(members)} ${pluralize(members, "is", "are")} taken and ${String(pending)} ${pluralize(pending, "is", "are")} held by pending invitations. Remove ${String(extra)} ${pluralize(extra, "address", "addresses")}, or upgrade to add more seats.`}
        footer={
          <DialogActions>
            <Button
              variant="outline"
              size="page"
              className="font-medium"
              onClick={() => {
                setView("form");
              }}
            >
              Edit addresses
            </Button>
          </DialogActions>
        }
      >
        <SeatStrip members={members} pending={pending} limit={limit} />
        {viewerIsOwner ? null : (
          <p className="text-[13px] text-muted-foreground">
            Admins cannot upgrade. Ask {ownerName} to add seats.
          </p>
        )}
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      closable
      width="max-w-[520px]"
      title="Invite people"
      description="They get an email with a link to join."
      footer={
        <>
          <span className="text-[13px] text-muted-foreground">Links expire after 7 days.</span>
          <DialogActions>
            <Button variant="ghost" size="page" onClick={close}>
              Cancel
            </Button>
            <Button
              size="page"
              className="font-medium"
              disabled={busy || emails.length === 0}
              onClick={() => void submit()}
            >
              {busy
                ? "Sending..."
                : emails.length > 1
                  ? `Send ${String(emails.length)} invitations`
                  : "Send invitation"}
            </Button>
          </DialogActions>
        </>
      }
    >
      {error ? <Alert>{error}</Alert> : null}
      {problems.length > 0 ? (
        <Alert>
          <ul className="flex flex-col gap-1">
            {problems.map((problem) => (
              <li key={problem.email}>
                {problem.email}:{" "}
                {INVITE_STATUS_MESSAGE[problem.status as keyof typeof INVITE_STATUS_MESSAGE]}
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      <EmailChips emails={emails} onChange={setEmails} labelHint="Separate with a comma or Enter" />
      <div className="flex flex-col gap-2">
        <span id="role-label" className="text-[14px] font-medium">
          Role
        </span>
        <div
          role="radiogroup"
          aria-labelledby="role-label"
          className="grid grid-cols-2 gap-1 rounded-[10px] bg-muted p-1"
        >
          {(["member", "admin"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={role === value}
              onClick={() => {
                setRole(value);
              }}
              className={cx(
                "h-9 rounded-[7px] border text-[14px] focus-visible:outline-2",
                role === value
                  ? "border-border bg-card font-medium shadow-[0_1px_2px_rgba(28,35,41,0.06)]"
                  : "border-transparent text-muted-foreground",
              )}
            >
              {value === "member" ? "Member" : "Admin"}
            </button>
          ))}
        </div>
        <p className="text-[13px] text-muted-foreground">{ROLE_HELP[role]}</p>
      </div>
      {limit !== null ? (
        <div className="flex flex-col gap-2">
          <div className="flex justify-between gap-3 text-[13px]">
            <span className="text-muted-foreground">
              {emails.length > 0 ? "These invitations bring you to " : "You are using "}
              <strong className="font-semibold text-foreground">
                {String(after)} of {String(limit)} seats
              </strong>
            </span>
          </div>
          <SeatStrip
            members={members}
            pending={Math.min(limit - members, pending + seatEmails.length)}
            limit={limit}
          />
        </div>
      ) : null}
    </Dialog>
  );
}

export function InviteButton(props: Omit<InviteDialogProps, "open" | "onClose">) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="page"
        className="gap-2 font-medium"
        onClick={() => {
          setOpen(true);
        }}
      >
        <PlusIcon />
        Invite people
      </Button>
      <InviteDialog
        {...props}
        open={open}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
