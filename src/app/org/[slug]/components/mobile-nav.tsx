"use client";

import { useState } from "react";

import { MenuIcon } from "@/components/icons";
import { OrgBadge } from "@/components/badges";
import { Dialog } from "@/components/ui/dialog";

import { Sidebar } from "./sidebar";
import type { ShellProps } from "./sidebar";

export function MobileNav(props: ShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-card px-2 lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        onClick={() => {
          setOpen(true);
        }}
        className="flex size-11 items-center justify-center rounded-md hover:bg-secondary"
      >
        <MenuIcon />
      </button>
      <OrgBadge name={props.current.name} className="size-[26px] rounded-[7px] text-[12px]" />
      <span className="truncate text-[15px] font-semibold">{props.current.name}</span>
      <Dialog
        open={open}
        side
        title="Menu"
        onClose={() => {
          setOpen(false);
        }}
      >
        <Sidebar
          {...props}
          onNavigate={() => {
            setOpen(false);
          }}
        />
      </Dialog>
    </header>
  );
}
