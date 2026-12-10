"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Inline two-step confirmation button that avoids native window.confirm().
 * When placed inside a `<form>`, step 2 renders a `type="submit"` button that respects `useFormStatus()`.
 * When `onConfirm` is provided instead, step 2 runs the callback directly.
 */
export function ConfirmActionButton({
  label,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  pendingLabel = "Working...",
  prompt,
  variant = "outline",
  confirmVariant = "destructive",
  size = "sm",
  className,
  disabled,
  name,
  value,
  onConfirm,
}: {
  label: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  prompt?: string;
  variant?: ButtonProps["variant"];
  confirmVariant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  onConfirm?: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();

  useEffect(() => {
    if (!armed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setArmed(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [armed]);

  useEffect(() => {
    if (!pending && armed && !onConfirm) {
      // keep clean after form finishes re-rendering
    }
  }, [pending, armed, onConfirm]);

  if (!armed) {
    return (
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled || pending}
        onClick={() => setArmed(true)}
        className={className}
      >
        {pending ? pendingLabel : label}
      </Button>
    );
  }

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)} role="group" aria-label={prompt ?? "Confirm action"}>
      {prompt && <span className="text-xs font-medium text-muted-foreground">{prompt}</span>}
      {onConfirm ? (
        <Button
          type="button"
          variant={confirmVariant}
          size={size}
          disabled={disabled || pending}
          onClick={() => {
            setArmed(false);
            onConfirm();
          }}
        >
          {pending ? pendingLabel : confirmLabel}
        </Button>
      ) : (
        <Button
          type="submit"
          name={name}
          value={value}
          variant={confirmVariant}
          size={size}
          disabled={disabled || pending}
        >
          {pending ? pendingLabel : confirmLabel}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size={size}
        disabled={pending}
        onClick={() => setArmed(false)}
      >
        {cancelLabel}
      </Button>
    </span>
  );
}
