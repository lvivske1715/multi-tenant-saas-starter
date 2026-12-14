import type { ButtonHTMLAttributes } from "react";

import { cx } from "@/lib/cx";

type Variant = "primary" | "outline";

const variants: Record<Variant, string> = {
  primary:
    "h-11 rounded-md bg-primary px-4 text-[15px] font-semibold text-primary-foreground hover:bg-primary/90",
  outline:
    "h-11 rounded-md border border-input bg-card px-4 text-[15px] font-semibold text-foreground hover:bg-secondary",
};

export function Button({
  variant = "primary",
  fullWidth = true,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; fullWidth?: boolean }) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}
