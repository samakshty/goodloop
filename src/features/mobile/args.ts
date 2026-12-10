// OWNER: Saransh. Turns the app's JSON arguments into what the server actions expect.
// {"$form": {...}} becomes FormData (arrays repeat the key); everything else passes through.
export function decodeArgs(args: unknown[]): unknown[] {
  return args.map((arg) => {
    const form = (arg as { $form?: Record<string, unknown> } | null)?.$form;
    if (!form || typeof form !== "object") return arg;
    const data = new FormData();
    for (const [key, value] of Object.entries(form)) {
      for (const v of Array.isArray(value) ? value : [value]) if (v !== null && v !== undefined) data.append(key, String(v));
    }
    return data;
  });
}
