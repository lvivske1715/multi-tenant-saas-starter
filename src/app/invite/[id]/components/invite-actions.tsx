"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getPgErrorMessage } from "@/lib/helpers";
import { orgPath } from "@/lib/routes";
import { useSupabase } from "@/lib/supabase/browser";

export function InviteActions({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const client = useSupabase();
  const [pending, setPending] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "accept" | "decline") {
    setPending(kind);
    setError(null);
    const { data, error: failure } =
      kind === "accept"
        ? await client.rpc("accept_invitation", { invitation_id: invitationId })
        : await client.rpc("decline_invitation", { invitation_id: invitationId });
    if (failure) {
      setPending(null);
      setError(getPgErrorMessage(failure));
      return;
    }
    router.push(kind === "accept" && data ? orgPath(data) : "/app");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex gap-2">
        <Button
          className="flex-1 font-medium"
          disabled={pending !== null}
          onClick={() => void run("accept")}
        >
          {pending === "accept" ? "Joining..." : "Join organization"}
        </Button>
        <Button
          variant="outline"
          fullWidth={false}
          className="px-[18px] font-medium"
          disabled={pending !== null}
          onClick={() => void run("decline")}
        >
          {pending === "decline" ? "Declining..." : "Decline"}
        </Button>
      </div>
    </div>
  );
}
