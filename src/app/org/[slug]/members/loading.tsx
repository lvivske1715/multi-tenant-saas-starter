import { Skeleton } from "@/components/ui/skeleton";

export default function MembersLoading() {
  return (
    <div aria-busy className="flex max-w-[1000px] flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
            Members
          </h1>
          <p className="text-[14px] text-muted-foreground lg:text-[15px]">
            People and what they can do here.
          </p>
        </div>
        <span className="inline-flex h-10 items-center rounded-md bg-[#C9CED3] px-4 text-[14px] font-medium text-white">
          Invite people
        </span>
      </div>
      <section className="flex flex-col gap-3.5 rounded-xl border border-border bg-card px-6 py-5">
        <Skeleton className="h-3.5 w-80 max-w-full" />
        <Skeleton className="h-1.5 w-full rounded-[3px]" />
      </section>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex h-12 items-center gap-6 border-b border-border px-6">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-36" />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-t border-border px-6 py-4 first:border-t-0"
          >
            <span className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </span>
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </section>
      <p role="status" className="text-[13px] text-muted-foreground">
        Loading members…
      </p>
    </div>
  );
}
