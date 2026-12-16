import type { Route } from "next";
import Link from "next/link";

const LINK =
  "inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-[13px] text-foreground hover:bg-secondary focus-visible:outline-2";
const OFF =
  "inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-[13px] text-muted-foreground opacity-70";

export function Pagination({
  shown,
  total,
  noun,
  newer,
  older,
}: {
  shown: number;
  total: number;
  noun?: string;
  newer: Route | null;
  older: Route | null;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-3.5 text-[13px] text-muted-foreground">
      <span>
        Showing {shown} of {total}
        {noun ? ` ${noun}` : ""}
      </span>
      {newer || older ? (
        <nav aria-label="Pages" className="flex gap-2">
          {newer ? (
            <Link href={newer} className={LINK}>
              Newer
            </Link>
          ) : (
            <span aria-disabled className={OFF}>
              Newer
            </span>
          )}
          {older ? (
            <Link href={older} className={LINK}>
              Older
            </Link>
          ) : (
            <span aria-disabled className={OFF}>
              Older
            </span>
          )}
        </nav>
      ) : null}
    </div>
  );
}
