import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="border-t border-border px-5 py-6 first:border-t-0 sm:px-7">
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {description ? (
        <p className="mt-1 mb-2 text-[14px] text-muted-foreground">{description}</p>
      ) : null}
      {children}
    </div>
  );
}

export function SettingsRow({
  label,
  htmlFor,
  bordered = false,
  labelClassName,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  bordered?: boolean;
  labelClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(
        "flex flex-wrap items-center gap-x-6 gap-y-2 py-3",
        bordered && "border-t border-border",
      )}
    >
      <label htmlFor={htmlFor} className={cx("basis-[200px] text-[14px]", labelClassName)}>
        {label}
      </label>
      <div className="flex max-w-[420px] min-w-0 flex-1 basis-[300px] flex-col gap-1.5">
        {children}
      </div>
    </div>
  );
}

export const HINT = "text-[13px] text-muted-foreground";
