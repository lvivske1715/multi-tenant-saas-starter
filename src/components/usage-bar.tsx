import { cx } from "@/lib/cx";

export function UsageBar({
  used,
  limit,
  className,
}: {
  used: number;
  limit: number;
  className?: string;
}) {
  const ratio = limit > 0 ? Math.min(1, used / limit) : 1;

  return (
    <div aria-hidden className={cx("h-2 overflow-hidden rounded-[4px] bg-track", className)}>
      <div
        className={cx("h-full rounded-[4px]", ratio >= 0.8 ? "bg-brand-meter" : "bg-primary")}
        style={{ width: `${String(Math.round(ratio * 100))}%` }}
      />
    </div>
  );
}
