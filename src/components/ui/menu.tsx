"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export function Menu({
  label,
  trigger,
  align = "left",
  floating = false,
  className,
  triggerClassName,
  openTriggerClassName,
  menuClassName = "min-w-56",
  children,
}: {
  label: string;
  trigger: ReactNode | ((open: boolean) => ReactNode);
  align?: "left" | "right";
  floating?: boolean;
  className?: string;
  triggerClassName?: string;
  openTriggerClassName?: string;
  menuClassName?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties | undefined>();
  const root = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !floating || !triggerRef.current || !panel.current) return;
    const anchor = triggerRef.current.getBoundingClientRect();
    const height = panel.current.offsetHeight;
    const below = anchor.bottom + 8;
    const top = below + height > window.innerHeight ? Math.max(8, anchor.top - 8 - height) : below;
    setPosition(
      align === "right"
        ? { position: "fixed", top, right: window.innerWidth - anchor.right }
        : { position: "fixed", top, left: anchor.left },
    );
  }, [open, floating, align]);

  useEffect(() => {
    if (!open || !floating) return;
    const close = () => {
      setOpen(false);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, floating]);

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
        ref={triggerRef}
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
          ref={panel}
          role="menu"
          style={floating ? (position ?? { position: "fixed", visibility: "hidden" }) : undefined}
          className={cx(
            !floating && "absolute mt-2",
            "z-30 rounded-xl border border-border bg-popover p-1.5 shadow-[0_12px_32px_rgba(28,35,41,0.12)]",
            menuClassName,
            !floating && (align === "right" ? "right-0" : "left-0"),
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
