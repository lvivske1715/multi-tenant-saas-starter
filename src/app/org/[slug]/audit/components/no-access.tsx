import Link from "next/link";
import type { Route } from "next";

import { LockIcon } from "@/components/icons";

export function NoAccess({
  organizationName,
  ownerName,
  projectsHref,
}: {
  organizationName: string;
  ownerName: string;
  projectsHref: Route;
}) {
  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <div className="flex max-w-[420px] flex-col items-start gap-4">
        <span className="flex size-12 items-center justify-center rounded-xl bg-track text-foreground">
          <LockIcon />
        </span>
        <h1 className="text-[24px] leading-tight font-semibold">
          Only owners and admins can see the audit log
        </h1>
        <p className="text-[15px] leading-normal text-muted-foreground">
          You are a member of {organizationName}. If you need a record of who changed what, ask{" "}
          {ownerName} or one of the admins.
        </p>
        <Link
          href={projectsHref}
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-[14px] font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Go to projects
        </Link>
      </div>
    </div>
  );
}
