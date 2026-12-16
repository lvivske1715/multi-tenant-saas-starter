"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { cx } from "@/lib/cx";

const REFRESH_DELAY_MS = 4000;

export function CheckoutNotice({ status }: { status: "success" | "canceled" }) {
  const router = useRouter();

  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => {
      router.refresh();
    }, REFRESH_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [status, router]);

  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-xl border border-border bg-card px-[18px] py-3.5 text-[14px]"
    >
      <span
        aria-hidden
        className={cx(
          "size-2 shrink-0 rounded-full",
          status === "success" ? "bg-success" : "bg-primary",
        )}
      />
      {status === "success"
        ? "Payment received. Your plan updates in a few seconds."
        : "Checkout canceled. Nothing was charged."}
    </div>
  );
}
