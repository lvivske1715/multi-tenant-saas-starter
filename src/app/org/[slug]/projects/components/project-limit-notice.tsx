import Link from "next/link";
import type { Route } from "next";

import { UsageBar } from "@/components/usage-bar";
import { formatDate } from "@/lib/helpers";

export const LIMIT_NOTE_ID = "project-limit-note";

const NOTICE = "rounded-xl border border-brand-soft bg-brand-soft/40";
const LINK = "text-[14px] font-medium text-brand hover:text-brand-hover";

export function ProjectLimitNotice({
  total,
  limit,
  planName,
  organizationName,
  canceledAt,
  billingHref,
}: {
  total: number;
  limit: number;
  planName: string;
  organizationName: string;
  canceledAt: string | null;
  billingHref: Route;
}) {
  if (total < limit) {
    const left = limit - total;
    return (
      <div
        role="status"
        className={`${NOTICE} flex flex-wrap items-center justify-between gap-3 px-[18px] py-3.5 text-[14px]`}
      >
        <span>
          <strong className="font-semibold">
            {String(total)} of {String(limit)} projects used.
          </strong>{" "}
          <span className="text-muted-foreground">
            After {String(left)} more, new projects are blocked until you upgrade or delete some.
          </span>
        </span>
        <Link href={billingHref} className={LINK}>
          See plans
        </Link>
      </div>
    );
  }

  const over = total > limit;

  return (
    <div
      id={LIMIT_NOTE_ID}
      role="status"
      className={`${NOTICE} flex flex-col gap-3 px-5 py-[18px]`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <strong className="text-[15px] font-semibold">
          {over
            ? `${String(total)} projects, the ${planName} plan allows ${String(limit)}`
            : `All ${String(limit)} projects used on the ${planName} plan`}
        </strong>
        <Link href={billingHref} className={LINK}>
          See plans
        </Link>
      </div>
      <p className="max-w-[680px] text-[14px] leading-normal text-muted-foreground">
        {canceledAt
          ? `${organizationName} moved to the ${planName} plan on ${formatDate(canceledAt)}. Nothing was deleted, and every project still opens and can be renamed. `
          : "Every project still opens and can be renamed. "}
        New projects are blocked until there are fewer than {String(limit)}, or the owner picks a
        bigger plan.
      </p>
      <UsageBar used={total} limit={limit} />
    </div>
  );
}
