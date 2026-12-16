"use client";

import { useSyncExternalStore } from "react";

import { AlertCircleIcon, WifiOffIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export default function OrganizationError({ reset }: { error: Error; reset: () => void }) {
  const offline = useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );

  return (
    <div className="flex max-w-[1000px] flex-col gap-7">
      <section
        role="alert"
        className="flex flex-col items-center gap-3.5 rounded-xl border border-border bg-card px-8 py-14 text-center"
      >
        <span className="flex size-12 items-center justify-center rounded-xl bg-destructive-soft text-destructive">
          <AlertCircleIcon />
        </span>
        <h2 className="text-[20px] font-semibold">This page didn’t load</h2>
        <p className="max-w-[420px] text-[15px] leading-normal text-muted-foreground">
          The server took too long to answer. Try again in a moment.
        </p>
        <Button size="page" className="mt-1 font-medium" onClick={reset}>
          Try again
        </Button>
      </section>
      {offline ? (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-[18px] py-3.5 text-[14px]"
        >
          <span className="text-muted-foreground">
            <WifiOffIcon />
          </span>
          <span className="min-w-60 flex-1">
            <strong className="font-semibold">You’re offline.</strong>{" "}
            <span className="text-muted-foreground">
              Changes can’t be saved until the connection is back.
            </span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
