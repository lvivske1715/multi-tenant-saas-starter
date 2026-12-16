"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  pendingLabel,
  danger = false,
  disabled = false,
  confirmText,
  width,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  danger?: boolean;
  disabled?: boolean;
  confirmText?: string;
  width?: string;
  onConfirm: () => Promise<string | null>;
  children?: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const blocked = disabled || (confirmText !== undefined && typed !== confirmText);

  function close() {
    setTyped("");
    onClose();
  }

  async function confirm() {
    setPending(true);
    setError(null);
    const failure = await onConfirm();
    setPending(false);
    if (failure) setError(failure);
    else close();
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      description={description}
      width={width}
      footer={
        <DialogActions>
          <Button variant="ghost" size="page" disabled={pending} onClick={close}>
            Cancel
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            size="page"
            disabled={pending || blocked}
            className={
              danger && blocked
                ? "bg-destructive-border text-[#7A1F17] opacity-100 hover:bg-destructive-border"
                : ""
            }
            onClick={() => void confirm()}
          >
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </DialogActions>
      }
    >
      {error ? <Alert>{error}</Alert> : null}
      {children}
      {confirmText === undefined ? null : (
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirm-text" className="text-[14px]">
            Type <strong className="font-semibold">{confirmText}</strong> to confirm
          </Label>
          <Input
            id="confirm-text"
            value={typed}
            autoComplete="off"
            onChange={(event) => {
              setTyped(event.target.value);
            }}
          />
        </div>
      )}
    </Dialog>
  );
}
