"use client";

import "./globals.css";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-background px-6 font-sans text-foreground antialiased">
        <div className="flex w-full max-w-[460px] flex-col gap-5">
          <span className="text-[14px] text-muted-foreground">Error 500</span>
          <h1 className="text-[26px] leading-tight font-semibold tracking-tight">
            Something went wrong on our side
          </h1>
          <p className="text-[15px] leading-[1.55] text-muted-foreground">Reload in a moment.</p>
          <button
            type="button"
            onClick={reset}
            className="h-[42px] w-fit rounded-md bg-primary px-[18px] text-[14px] font-medium text-primary-foreground"
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
