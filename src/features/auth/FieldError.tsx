/** Inline validation text; pair with aria-describedby={`${id}-error`} on the input. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <p id={`${id}-error`} className="text-sm text-destructive" aria-live="polite">
      {message}
    </p>
  );
}
