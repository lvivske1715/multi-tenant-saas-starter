import type { InputHTMLAttributes } from "react";

import { cx } from "@/lib/cx";

export function Input({
  className,
  compact = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { compact?: boolean }) {
  return (
    <input
      className={cx(
        "w-full rounded-md border border-input bg-card px-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 aria-invalid:border-destructive read-only:bg-background read-only:text-muted-foreground",
        compact ? "h-[42px] text-[14px]" : "h-11 text-[15px]",
        className,
      )}
      {...props}
    />
  );
}
