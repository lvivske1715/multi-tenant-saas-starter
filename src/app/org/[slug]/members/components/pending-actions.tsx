"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { callFunction, useSupabase } from "@/lib/supabase/browser";
import { GENERIC_ERROR, getPgErrorMessage } from "@/lib/helpers";

export function PendingActions({
  invitationId,
  email,
  expired,
}: {
  invitationId: string;
  email: string;
  expired: boolean;
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    const result = await callFunction(client, "send-invitation", { invitationId });
    setBusy(false);
    if (result.ok) notify("Invitation sent again", "success", `A new email went to ${email}.`);
    else notify("Could not send the invitation", "error", GENERIC_ERROR);
  }

  async function revoke() {
    setBusy(true);
    const { error } = await client.from("invitations").delete().eq("id", invitationId);
    setBusy(false);
    if (error) {
      notify("Could not revoke the invitation", "error", getPgErrorMessage(error));
      return;
    }
    notify("Invitation revoked", "info", `The link sent to ${email} no longer works.`);
    router.refresh();
  }

  return (
    <>
      {expired ? null : (
        <Button variant="outline" size="sm" disabled={busy} onClick={() => void resend()}>
          Resend
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        className="ml-1.5 font-normal text-destructive"
        onClick={() => void revoke()}
      >
        Revoke
      </Button>
    </>
  );
}
