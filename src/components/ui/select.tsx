"use client";

import { ChevronIcon } from "@/components/icons";

export function Select({
  name,
  label,
  options,
  defaultValue,
}: {
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
  defaultValue: string;
}) {
  return (
    <label className="relative inline-flex h-10 items-center gap-2 rounded-md border border-input bg-card pr-8 pl-3 text-[14px] focus-within:outline-2 focus-within:outline-ring">
      <span className="text-muted-foreground">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        onChange={(event) => {
          event.currentTarget.form?.requestSubmit();
        }}
        className="h-full cursor-pointer appearance-none bg-transparent pr-1 text-foreground outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 text-muted-foreground">
        <ChevronIcon />
      </span>
    </label>
  );
}
