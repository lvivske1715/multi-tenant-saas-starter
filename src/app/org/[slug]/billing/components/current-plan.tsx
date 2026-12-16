"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { openPortal } from "@/lib/billing-actions";
import { useSupabase } from "@/lib/supabase/browser";

export function CurrentPlan({
  organizationId,
  planName,
  badge,
  text,
  canManage,
}: {
  organizationId: string;
  planName: string;
  badge: string | null;
  text: string;
  canManage: boolean;
}) {
  const client = useSupabase();
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  async function manage() {
    setBusy(true);
    const result = await openPortal(client, organizationId);
    if (!result.ok) {
      setBusy(false);
      notify("Couldn’t open the portal", "error", result.message);
    }
  }

  return (
    <div className="flex flex-col gap-3.5 p-6">
      <div className="flex items-center gap-2.5">
        <h2 className="text-[18px] font-semibold">{planName}</h2>
        {badge ? (
          <span className="inline-flex h-6 items-center rounded-md bg-brand-soft px-2 text-[12px] font-medium text-brand-soft-foreground">
            {badge}
          </span>
        ) : null}
      </div>
      <p className="text-[14px] leading-normal text-muted-foreground">{text}</p>
      {canManage ? (
        <div className="mt-auto flex flex-wrap gap-2">
          <Button
            size="page"
            className="font-medium!"
            disabled={busy}
            onClick={() => void manage()}
          >
            {busy ? "Opening..." : "Manage subscription"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
