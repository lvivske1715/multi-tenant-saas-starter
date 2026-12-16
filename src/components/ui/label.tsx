import type { LabelHTMLAttributes } from "react";

import { cx } from "@/lib/cx";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cx("text-[13px] font-medium text-foreground", className)} {...props} />;
}
