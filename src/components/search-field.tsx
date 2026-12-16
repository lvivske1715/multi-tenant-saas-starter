import { SearchIcon } from "@/components/icons";

export function SearchField({
  name = "q",
  label,
  placeholder,
  defaultValue,
}: {
  name?: string;
  label: string;
  placeholder: string;
  defaultValue?: string | undefined;
}) {
  return (
    <div className="flex h-10 min-w-0 flex-1 basis-64 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:outline-2 focus-within:outline-ring">
      <span className="text-muted-foreground">
        <SearchIcon />
      </span>
      <label htmlFor={`${name}-search`} className="sr-only">
        {label}
      </label>
      <input
        id={`${name}-search`}
        type="search"
        name={name}
        placeholder={placeholder}
        defaultValue={defaultValue}
        maxLength={100}
        className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}
