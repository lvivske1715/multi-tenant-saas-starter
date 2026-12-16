import type { ReactNode } from "react";

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex w-full max-w-[400px] flex-col gap-6 rounded-[14px] border border-border bg-card p-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[22px] leading-7 font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="text-[14px] leading-5 text-muted-foreground">{description}</p>
        ) : null}
      </header>
      {children}
    </section>
  );
}
