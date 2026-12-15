import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div aria-busy className="flex max-w-[920px] flex-col gap-5">
      <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
        Settings
      </h1>
      <div className="flex h-11 items-center gap-6 border-b border-border">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-36" />
      </div>
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card px-7 py-6">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-10 w-full max-w-[420px]" />
        <Skeleton className="h-10 w-full max-w-[420px]" />
      </section>
      <p role="status" className="text-[13px] text-muted-foreground">
        Loading settings…
      </p>
    </div>
  );
}
