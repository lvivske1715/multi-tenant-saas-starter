import { areaOf, describeEntry } from "@/lib/audit";
import type { AuditArea, AuditEntry } from "@/lib/audit";
import { cx } from "@/lib/cx";
import { formatWhen } from "@/lib/helpers";

export interface AuditRow {
  id: number;
  createdAt: string;
  who: string;
  sentence: string;
  area: { id: AuditArea; label: string } | null;
}

const CHIP: Record<AuditArea, string> = {
  members: "bg-secondary text-foreground",
  invitations: "bg-info-soft text-info-soft-foreground",
  billing: "bg-brand-soft text-brand-soft-foreground",
  settings: "bg-muted text-muted-foreground",
};

const HEAD = "px-4 py-3 text-left text-[13px] font-medium text-muted-foreground";

export function toRow(entry: AuditEntry, who: string): AuditRow {
  const area = areaOf(entry.action);
  return {
    id: entry.id,
    createdAt: entry.createdAt,
    who,
    sentence: describeEntry(entry),
    area: area ? { id: area.id, label: area.label } : null,
  };
}
export function AuditTable({ rows, now }: { rows: AuditRow[]; now: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-[14px]">
        <thead>
          <tr>
            <th className={cx(HEAD, "w-40 pl-6")}>When (UTC)</th>
            <th className={cx(HEAD, "w-48")}>Who</th>
            <th className={HEAD}>What happened</th>
            <th className={cx(HEAD, "w-32 pr-6")}>Area</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-border align-top">
              <td className="py-3.5 pr-4 pl-6 whitespace-nowrap text-muted-foreground">
                <time dateTime={row.createdAt}>{formatWhen(row.createdAt, now)}</time>
              </td>
              <td className="px-4 py-3.5 font-medium break-words">{row.who}</td>
              <td className="px-4 py-3.5 leading-[1.45] break-words">{row.sentence}</td>
              <td className="py-3.5 pr-6 pl-4">
                {row.area ? (
                  <span
                    className={cx(
                      "inline-flex h-6 items-center rounded-md px-2 text-[12px] font-medium",
                      CHIP[row.area.id],
                    )}
                  >
                    {row.area.label}
                  </span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
