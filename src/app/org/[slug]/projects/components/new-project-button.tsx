"use client";

import { useState } from "react";

import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

import { ProjectNameDialog } from "./project-name-dialog";

export function NewProjectButton({
  organizationId,
  organizationName,
  slug,
  total,
  limit,
  describedBy,
}: {
  organizationId: string;
  organizationName: string;
  slug: string;
  total: number;
  limit: number | null;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const blocked = limit !== null && total >= limit;

  return (
    <>
      <Button
        size="page"
        className="gap-2 font-medium"
        disabled={blocked}
        aria-describedby={blocked ? describedBy : undefined}
        onClick={() => {
          setOpen(true);
        }}
      >
        <PlusIcon />
        New project
      </Button>
      <ProjectNameDialog
        mode="create"
        open={open}
        onClose={() => {
          setOpen(false);
        }}
        organizationName={organizationName}
        organizationId={organizationId}
        slug={slug}
        total={total}
        limit={limit}
      />
    </>
  );
}
