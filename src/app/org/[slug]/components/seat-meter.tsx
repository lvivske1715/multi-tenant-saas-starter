import { cx } from "@/lib/cx";

export function SeatMeter({
  members,
  pending,
  limit,
  planName,
}: {
  members: number;
  pending: number;
  limit: number | null;
  planName: string;
}) {
  const used = members + pending;

  return (
    <section
      aria-label="Seats"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-4 sm:px-6 sm:py-5"
    >
      <p className="text-[14px]">
        <strong className="font-semibold">
          {limit === null ? `${String(used)} seats` : `${String(used)} of ${String(limit)} seats`}
        </strong>{" "}
        <span className="text-muted-foreground">
          used on the {planName} plan. Pending invitations hold a seat until they expire.
        </span>
      </p>
      {limit === null ? null : <SeatStrip members={members} pending={pending} limit={limit} />}
    </section>
  );
}

export function SeatStrip({
  members,
  pending,
  limit,
}: {
  members: number;
  pending: number;
  limit: number;
}) {
  return (
    <div
      aria-hidden
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${String(limit)}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: limit }, (_, index) => (
        <span
          key={index}
          className={cx(
            "h-1.5 rounded-[3px]",
            index < members
              ? "bg-primary"
              : index < members + pending
                ? "bg-brand-meter-pending"
                : "bg-track",
          )}
        />
      ))}
    </div>
  );
}
