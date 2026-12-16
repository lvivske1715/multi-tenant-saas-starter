import { formatDay } from "@/lib/helpers";

import { ProjectActions } from "./project-actions";

export interface ProjectRow {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
}

const HEAD = "px-4 py-3 text-left text-[13px] font-medium text-muted-foreground";

export function ProjectsTable({
  rows,
  organizationName,
  total,
  limit,
  now,
}: {
  rows: ProjectRow[];
  organizationName: string;
  total: number;
  limit: number | null;
  now: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[14px]">
        <thead>
          <tr>
            <th className={`${HEAD} pl-6`}>Project</th>
            <th className={`${HEAD} w-44`}>Created by</th>
            <th className={`${HEAD} w-40`}>Created</th>
            <th className={`${HEAD} sticky right-0 w-16 bg-card pr-6`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-border">
              <td className="py-4 pr-4 pl-6 font-medium">{row.name}</td>
              <td className="px-4 py-4 text-muted-foreground">{row.createdBy}</td>
              <td className="px-4 py-4 text-muted-foreground">{formatDay(row.createdAt, now)}</td>
              <td className="sticky right-0 bg-card py-2.5 pr-6 pl-4 text-right">
                <ProjectActions
                  project={{ id: row.id, name: row.name }}
                  organizationName={organizationName}
                  total={total}
                  limit={limit}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
