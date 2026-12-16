"use client";

import { useState } from "react";

import { MoreIcon } from "@/components/icons";
import { Menu } from "@/components/ui/menu";

import { DeleteProjectDialog } from "./delete-project-dialog";
import { ProjectNameDialog } from "./project-name-dialog";

export function ProjectActions({
  project,
  organizationName,
  total,
  limit,
}: {
  project: { id: string; name: string };
  organizationName: string;
  total: number;
  limit: number | null;
}) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);

  return (
    <>
      <Menu
        label={`Actions for ${project.name}`}
        align="right"
        floating
        menuClassName="w-48"
        triggerClassName="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
        openTriggerClassName="bg-secondary text-foreground"
        trigger={<MoreIcon />}
      >
        {(close) => (
          <>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                setDialog("rename");
              }}
              className="flex min-h-10 w-full items-center rounded-md px-3 text-left text-[14px] hover:bg-secondary"
            >
              Rename
            </button>
            <div className="mx-1 my-1 h-px bg-border" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                setDialog("delete");
              }}
              className="flex min-h-10 w-full items-center rounded-md px-3 text-left text-[14px] font-medium text-destructive hover:bg-secondary"
            >
              Delete
            </button>
          </>
        )}
      </Menu>
      <ProjectNameDialog
        mode="rename"
        open={dialog === "rename"}
        onClose={() => {
          setDialog(null);
        }}
        organizationName={organizationName}
        project={project}
      />
      <DeleteProjectDialog
        open={dialog === "delete"}
        onClose={() => {
          setDialog(null);
        }}
        project={project}
        organizationName={organizationName}
        total={total}
        limit={limit}
      />
    </>
  );
}
