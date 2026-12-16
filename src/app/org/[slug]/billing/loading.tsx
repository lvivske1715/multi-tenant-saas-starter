import { Skeleton } from "@/components/ui/skeleton";

export default function BillingLoading() {
  return (
    <div aria-busy className="flex max-w-[1000px] flex-col gap-7">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
          Billing
        </h1>
        <p className="text-[14px] text-muted-foreground lg:text-[15px]">
          Plan, usage and payment details.
        </p>
      </div>
      <section className="grid gap-6 rounded-xl border border-border bg-card p-6 sm:grid-cols-2">
        <div className="flex flex-col gap-3.5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3.5 w-full max-w-xs" />
          <Skeleton className="h-3.5 w-48" />
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-72 rounded-xl" />
        ))}
      </div>
      <p role="status" className="text-[13px] text-muted-foreground">
        Loading billing…
      </p>
    </div>
  );
}
