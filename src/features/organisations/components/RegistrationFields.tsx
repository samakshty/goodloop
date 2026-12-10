import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SECTORS, STATES } from "../registration";

/** State, district, phone, Darpan ID and sector, plus what happens after submitting. */
export function RegistrationFields({ errors = {} }: { errors?: Record<string, string> }) {
  const err = (k: string) =>
    errors[k] && (
      <p id={`${k}-error`} role="alert" className="text-xs text-destructive">
        {errors[k]}
      </p>
    );
  const a11y = (k: string, extra?: string) => ({
    "aria-invalid": !!errors[k] || undefined,
    "aria-describedby": [errors[k] ? `${k}-error` : null, extra].filter(Boolean).join(" ") || undefined,
  });

  const select = (name: "state" | "sector", label: string, options: readonly string[]) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Select id={name} name={name} required defaultValue="" {...a11y(name)}>
        <option value="" disabled>Choose…</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </Select>
      {err(name)}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {select("state", "State", STATES)}
        <div className="space-y-2">
          <Label htmlFor="district">District</Label>
          <Input id="district" name="district" required minLength={2} maxLength={60} {...a11y("district")} />
          {err("district")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="10 digit number" {...a11y("phone")} />
          {err("phone")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="darpanId">Darpan ID</Label>
          <Input
            id="darpanId"
            name="darpanId"
            required
            maxLength={15}
            placeholder="DL/2017/0123456"
            pattern="[A-Za-z]{2}/\d{4}/\d{7}"
            {...a11y("darpanId", "darpanId-hint")}
          />
          <p id="darpanId-hint" className="text-xs text-muted-foreground">
            Format: 2 letters / 4-digit year / 7 digits (e.g. DL/2017/0123456).
          </p>
          {err("darpanId")}
        </div>
      </div>
      {select("sector", "Sector", SECTORS)}
      <p role="note" className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm">
        A GoodLoop admin checks these details before approving your organisation. Please wait for approval: until then your organisation is not
        public.
      </p>
    </div>
  );
}
