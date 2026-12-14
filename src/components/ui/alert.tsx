import type { ReactNode } from "react";

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-destructive-border bg-destructive-soft px-3 py-2.5 text-[13px] leading-5 text-destructive"
    >
      {children}
    </div>
  );
}
