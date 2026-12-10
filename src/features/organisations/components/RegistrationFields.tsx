import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SECTORS, STATES } from "../registration";

const selectClass = "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm";

/** State, district, phone, Darpan ID and sector, plus what happens after submitting. */
export function RegistrationFields({ errors = {} }: { errors?: Record<string, string> }) {
  const err = (k: string) => errors[k] && <p role="alert" className="text-sm text-destructive">{errors[k]}</p>;
  const select = (name: "state" | "sector", label: string, options: readonly string[]) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <select id={name} name={name} required defaultValue="" className={selectClass}>
        <option value="" disabled>Choose…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {err(name)}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {select("state", "State", STATES)}
        <div className="space-y-2">
          <Label htmlFor="district">District</Label>
          <Input id="district" name="district" required minLength={2} maxLength={60} />
          {err("district")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" name="phone" type="tel" required maxLength={20} autoComplete="tel" />
          {err("phone")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="darpanId">Darpan ID</Label>
          <Input id="darpanId" name="darpanId" required maxLength={15} placeholder="DL/2017/0123456" pattern="[A-Za-z]{2}/\d{4}/\d{7}" title="Like DL/2017/0123456" />
          {err("darpanId")}
        </div>
      </div>
      {select("sector", "Sector", SECTORS)}
      <p role="note" className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
        A GoodLoop admin checks these details before approving your organisation. Please wait for approval: until then your organisation is not
        public.
      </p>
    </div>
  );
}
