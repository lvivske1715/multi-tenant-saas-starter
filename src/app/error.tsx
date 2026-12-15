"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ServerError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <div className="flex w-full max-w-[460px] flex-col gap-5">
        <span className="text-[14px] text-muted-foreground">Error 500</span>
        <h1 className="text-[26px] leading-tight font-semibold tracking-tight">
          Something went wrong on our side
        </h1>
        <p className="text-[15px] leading-[1.55] text-muted-foreground">Reload in a moment.</p>
        <div className="flex flex-wrap gap-2">
          <Button
            fullWidth={false}
            className="h-[42px] px-[18px] text-[14px] font-medium"
            onClick={reset}
          >
            Reload page
          </Button>
          <Link
            href="/app"
            className="inline-flex h-[42px] items-center rounded-md border border-input px-4 text-[14px] font-medium hover:bg-secondary"
          >
            Go to your organizations
          </Link>
        </div>
      </div>
    </main>
  );
}
