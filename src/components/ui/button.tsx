import type { ButtonHTMLAttributes } from "react";

import { cx } from "@/lib/cx";

type Variant = "primary" | "outline" | "danger" | "ghost" | "brand";
type Size = "md" | "page" | "sm";

const variants: Record<Variant, string> = {
  primary: "rounded-md bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
  outline:
    "rounded-md border border-input bg-card font-semibold text-foreground hover:bg-secondary",
  danger:
    "rounded-md bg-destructive font-semibold text-destructive-foreground hover:bg-destructive/90",
  ghost: "rounded-md font-semibold text-foreground hover:bg-secondary",
  brand: "rounded-md bg-brand font-semibold text-brand-foreground hover:bg-brand-hover",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-4 text-[15px]",
  page: "h-10 px-4 text-[14px]",
  sm: "h-8 px-3 text-[13px]",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = size === "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}
