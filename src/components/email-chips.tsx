"use client";

import { useState } from "react";

import { CloseIcon } from "@/components/icons";
import { Label } from "@/components/ui/label";
import { isEmail } from "@/lib/helpers";
import { MAX_INVITE_EMAILS } from "@/lib/team";

export function EmailChips({
  emails,
  onChange,
  label = "Emails",
  labelHint,
  helper,
}: {
  emails: string[];
  onChange: (emails: string[]) => void;
  label?: string;
  labelHint?: string;
  helper?: string;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  function commit(value: string) {
    const pieces = value
      .split(/[\s,;]+/)
      .map((piece) => piece.trim().toLowerCase())
      .filter(Boolean);
    if (pieces.length === 0) return;

    const next = [...emails];
    for (const piece of pieces) {
      if (!isEmail(piece)) {
        setError(`${piece} is not a valid email.`);
        setDraft(piece);
        onChange(next);
        return;
      }
      if (!next.includes(piece)) next.push(piece);
    }
    if (next.length > MAX_INVITE_EMAILS) {
      setError(`Invite up to ${String(MAX_INVITE_EMAILS)} people at a time.`);
      return;
    }
    setError(null);
    setDraft("");
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor="invite-emails" className="text-[14px]">
          {label}
        </Label>
        {labelHint ? <span className="text-[13px] text-muted-foreground">{labelHint}</span> : null}
      </div>
      <div
        className={`flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border bg-card px-2 py-1.5 focus-within:border-primary focus-within:shadow-[0_0_0_3px_#E3E8EE] ${error ? "border-destructive" : "border-input"}`}
      >
        {emails.map((email) => (
          <span
            key={email}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-accent pr-1 pl-2.5 text-[13px]"
          >
            {email}
            <button
              type="button"
              aria-label={`Remove ${email}`}
              onClick={() => {
                onChange(emails.filter((value) => value !== email));
              }}
              className="flex size-[22px] items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <CloseIcon size={12} />
            </button>
          </span>
        ))}
        <input
          id="invite-emails"
          value={draft}
          type="text"
          inputMode="email"
          autoComplete="off"
          placeholder="name@company.com"
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            const value = event.target.value;
            if (/[,;\s]/.test(value) && value.trim()) commit(value);
            else setDraft(value);
          }}
          onKeyDown={(event) => {
            if (["Enter", ",", " ", ";"].includes(event.key) && draft.trim()) {
              event.preventDefault();
              commit(draft);
            } else if (event.key === "Backspace" && !draft && emails.length > 0) {
              onChange(emails.slice(0, -1));
            }
          }}
          onBlur={() => {
            if (draft.trim()) commit(draft);
          }}
          onPaste={(event) => {
            event.preventDefault();
            commit(event.clipboardData.getData("text"));
          }}
          className="h-7 min-w-36 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-muted-foreground"
        />
      </div>
      {error ? (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      ) : helper ? (
        <p className="text-[13px] text-muted-foreground">{helper}</p>
      ) : null}
    </div>
  );
}
