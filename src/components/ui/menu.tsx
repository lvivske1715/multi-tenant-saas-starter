"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export function Menu({
  label,
  trigger,
  align = "left",
  className,
  triggerClassName,
  openTriggerClassName,
  menuClassName = "min-w-56",
  children,
}: {
  label: string;
  trigger: ReactNode | ((open: boolean) => ReactNode);
  align?: "left" | "right";
  className?: string;
  triggerClassName?: string;
  openTriggerClassName?: string;
  menuClassName?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={cx("relative", className)}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
        }}
        className={cx(
          "focus-visible:outline-2 focus-visible:outline-offset-2",
          triggerClassName,
          open && openTriggerClassName,
        )}
      >
        {typeof trigger === "function" ? trigger(open) : trigger}
      </button>
      {open ? (
        <div
          role="menu"
          className={cx(
            "absolute z-30 mt-2 rounded-xl border border-border bg-popover p-1.5 shadow-[0_12px_32px_rgba(28,35,41,0.12)]",
            menuClassName,
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {children(() => {
            setOpen(false);
          })}
        </div>
      ) : null}
    </div>
  );
}

export function MenuItem({
  danger = false,
  description,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean; description?: string }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cx(
        "flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-[14px] hover:bg-secondary focus-visible:bg-secondary disabled:opacity-60",
        danger ? "text-destructive" : "text-foreground",
        className,
      )}
      {...props}
    >
      <span className="font-medium">{children}</span>
      {description ? (
        <span className="text-[12px] text-muted-foreground">{description}</span>
      ) : null}
    </button>
  );
}
