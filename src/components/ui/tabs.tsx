import Link from "next/link";
import type { Route } from "next";

import { cx } from "@/lib/cx";

export function Tabs({
  items,
  active,
  className,
}: {
  items: { id: string; label: string; href: Route; count?: number }[];
  active: string;
  className?: string;
}) {
  return (
    <nav
      aria-label="Sections"
      className={cx("flex flex-wrap gap-6 border-b border-border", className)}
    >
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          aria-current={item.id === active ? "page" : undefined}
          className={cx(
            "-mb-px flex h-11 items-center border-b-2 text-[14px] focus-visible:outline-2",
            item.id === active
              ? "border-primary font-medium text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
          {item.count === undefined ? null : (
            <span className="ml-1.5 font-normal text-muted-foreground">{item.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
