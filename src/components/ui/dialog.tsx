"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { CloseIcon } from "@/components/icons";
import { cx } from "@/lib/cx";

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="ml-auto flex gap-2">{children}</div>;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  width = "max-w-[460px]",
  closable = false,
  side = false,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  width?: string;
  closable?: boolean;
  side?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cx(
        "overflow-visible bg-popover p-0 text-popover-foreground backdrop:bg-foreground/45",
        side
          ? "m-0 h-dvh max-h-none w-[300px] max-w-[calc(100vw-72px)] shadow-[8px_0_24px_rgba(28,35,41,0.18)]"
          : cx(
              "m-auto w-[calc(100%-2rem)] rounded-[14px] border border-border shadow-[0_12px_32px_rgba(28,35,41,0.12)]",
              width,
            ),
      )}
    >
      {open && side ? (
        <>
          {children}
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="absolute top-3.5 left-[calc(100%+16px)] flex size-11 items-center justify-center rounded-full bg-card"
          >
            <CloseIcon size={18} />
          </button>
        </>
      ) : null}
      {open && !side ? (
        <>
          <header className="flex justify-between gap-4 px-6 pt-6">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[20px] leading-7 font-semibold">{title}</h2>
              {description ? (
                <p className="text-[14px] leading-[1.55] text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {closable ? (
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
              >
                <CloseIcon size={18} />
              </button>
            ) : null}
          </header>
          {children ? (
            <div className="flex flex-col gap-5 px-6 py-5">{children}</div>
          ) : (
            <div className="h-5" />
          )}
          {footer ? (
            <footer className="flex items-center gap-3 border-t border-border px-6 py-4">
              {footer}
            </footer>
          ) : null}
        </>
      ) : null}
    </dialog>
  );
}
