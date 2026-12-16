import { UsageBar } from "@/components/usage-bar";

function Row({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-[14px]">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {limit === null ? `${String(used)}, no limit` : `${String(used)} of ${String(limit)}`}
        </span>
      </div>
      {limit === null ? null : <UsageBar used={used} limit={limit} />}
    </div>
  );
}

export function Usage({
  seats,
  seatLimit,
  projects,
  projectLimit,
}: {
  seats: number;
  seatLimit: number | null;
  projects: number;
  projectLimit: number | null;
}) {
  return (
    <div className="flex flex-col gap-5 p-6">
      <Row label="Members" used={seats} limit={seatLimit} />
      <Row label="Projects" used={projects} limit={projectLimit} />
    </div>
  );
}
