import { FolderIcon } from "@/components/icons";

import { NewProjectButton } from "./new-project-button";

export function ProjectsEmpty({
  organizationId,
  organizationName,
  slug,
  planName,
  limit,
}: {
  organizationId: string;
  organizationName: string;
  slug: string;
  planName: string;
  limit: number | null;
}) {
  return (
    <section className="flex flex-col items-center gap-3.5 rounded-xl border border-dashed border-input bg-card px-8 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-track text-foreground">
        <FolderIcon />
      </span>
      <h2 className="text-[20px] font-semibold">No projects yet</h2>
      <p className="max-w-[400px] text-[15px] leading-normal text-muted-foreground">
        Create the first one. Everyone in the organization sees it right away.
        {limit === null ? "" : ` The ${planName} plan has room for ${String(limit)}.`}
      </p>
      <div className="mt-1">
        <NewProjectButton
          organizationId={organizationId}
          organizationName={organizationName}
          slug={slug}
          total={0}
          limit={limit}
        />
      </div>
    </section>
  );
}
