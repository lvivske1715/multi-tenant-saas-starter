import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectsLoading() {
  return (
    <div aria-busy className="flex max-w-[1000px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
            Projects
          </h1>
          <p className="text-[14px] text-muted-foreground lg:text-[15px]">
            Everyone in the organization can create, rename and delete projects.
          </p>
        </div>
        <span className="inline-flex h-10 items-center rounded-md bg-primary px-4 opacity-60 text-[14px] font-medium text-white">
          New project
        </span>
      </div>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex h-12 items-center gap-6 border-b border-border px-6">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-28" />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-6 border-t border-border px-6 py-4 first:border-t-0"
          >
            <Skeleton className="h-3.5 w-48 max-w-full flex-1" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </section>
      <p role="status" className="text-[13px] text-muted-foreground">
        Loading projects…
      </p>
    </div>
  );
}
