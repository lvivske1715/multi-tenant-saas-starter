"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

type Kind = "success" | "error" | "warning" | "info";
interface Toast {
  id: number;
  kind: Kind;
  title: string;
  body?: string | undefined;
}

type Notify = (title: string, kind?: Kind, body?: string) => void;

const ToastContext = createContext<Notify>(() => undefined);

export const useToast = () => useContext(ToastContext);

const DOT: Record<Kind, string> = {
  success: "bg-success",
  error: "bg-destructive",
  warning: "bg-brand",
  info: "bg-primary",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback<Notify>((title, kind = "success", body) => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, kind, title, body }]);
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4500);
  }, []);

  const value = useMemo(() => notify, [notify]);

  return (
    <ToastContext value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-3"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-[400px] max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl border border-border bg-popover py-3.5 pr-4 pl-4 shadow-[0_8px_24px_rgba(28,35,41,0.10)]"
          >
            <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", DOT[toast.kind])} />
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-[14px] font-medium">{toast.title}</span>
              {toast.body ? (
                <span className="text-[13px] leading-[1.45] text-muted-foreground">
                  {toast.body}
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
