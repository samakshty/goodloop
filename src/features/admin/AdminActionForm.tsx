"use client";

import { useState, useTransition } from "react";

/** Wraps a server-action form with pending tracking and inline error display instead of throwing to the error boundary. */
export function AdminActionForm({
  action,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  className?: string;
  children: (pending: boolean) => React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-1">
      <form
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          if (submitter?.name) {
            fd.set(submitter.name, submitter.value);
          }
          setError(null);
          start(async () => {
            try {
              await action(fd);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Action failed. Please try again.");
            }
          });
        }}
      >
        {children(pending)}
      </form>
      {error && (
        <p role="alert" className="text-right text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
