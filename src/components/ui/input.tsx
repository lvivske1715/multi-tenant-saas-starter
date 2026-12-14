import type { InputHTMLAttributes } from "react";

import { cx } from "@/lib/cx";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "h-11 w-full rounded-md border border-input bg-card px-3 text-[15px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
