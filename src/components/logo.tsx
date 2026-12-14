import { APP_NAME } from "@/lib/constants";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="relative block size-7 rounded-md bg-primary">
        <span className="absolute top-[7px] left-[7px] size-[7px] rounded-[2px] bg-primary-foreground" />
        <span className="absolute right-[7px] bottom-[7px] size-[7px] rounded-[2px] bg-primary-foreground/55" />
      </span>
      <span className="text-[17px] font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
