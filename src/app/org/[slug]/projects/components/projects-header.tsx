import type { ReactNode } from "react";

export function ProjectsHeader({
  organizationName,
  children,
}: {
  organizationName: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
          Projects
        </h1>
        <p className="text-[14px] text-muted-foreground lg:text-[15px]">
          Everyone in {organizationName} can create, rename and delete projects.
        </p>
      </div>
      {children}
    </div>
  );
}
