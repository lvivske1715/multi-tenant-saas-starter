import { Skeleton } from "@/components/ui/skeleton";

export default function AuditLoading() {
  return (
    <div aria-busy className="flex max-w-[1000px] flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
          Audit log
        </h1>
        <p className="text-[14px] text-muted-foreground lg:text-[15px]">
          Every change to members, roles, invitations, billing and settings.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 min-w-64 flex-1" />
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-36" />
      </div>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex h-12 items-center gap-6 border-b border-border px-6">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-6 border-t border-border px-6 py-4 first:border-t-0"
          >
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3.5 w-64 max-w-full flex-1" />
            <Skeleton className="h-6 w-20" />
          </div>
        ))}
      </section>
      <p role="status" className="text-[13px] text-muted-foreground">
        Loading the audit log…
      </p>
    </div>
  );
}
