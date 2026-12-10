"use client";

// Embed in the org manage page: <InviteLinksPanel organisationId invites={await listInvites(id)} origin={siteUrl()} />.
// The caller must already have checked requireOrgAction(orgId, "manage_join_requests"); the actions re-check anyway.
import { useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInvite, revokeInvite } from "../actions/invites";
import { inviteProblem } from "../rules";

type InviteRow = {
  id: string;
  token: string;
  role: "OWNER" | "ADMIN" | "MODERATOR" | "MEMBER";
  email: string | null;
  maxUses: number | null;
  uses: number;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

export function InviteLinksPanel({ organisationId, invites, origin }: { organisationId: string; invites: InviteRow[]; origin: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  return (
    <section className="space-y-4" aria-label="Invite links">
      <form
        className="card-soft grid gap-3 p-4 sm:grid-cols-2"
        action={(fd) =>
          start(async () => {
            const r = await createInvite({
              organisationId,
              role: fd.get("role"),
              maxUses: fd.get("maxUses"),
              expiresInDays: fd.get("expiresInDays"),
              email: fd.get("email"),
            });
            setMsg(r.ok ? (r.message ?? "Done") : r.error);
          })
        }
      >
        <div className="space-y-1">
          <Label htmlFor="inv-role">Role</Label>
          <select id="inv-role" name="role" className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20">
            <option value="MEMBER">Member</option>
            <option value="MODERATOR">Moderator</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="inv-max">Max uses (optional)</Label>
          <Input id="inv-max" name="maxUses" type="number" min={1} max={1000} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="inv-days">Expires in days (optional)</Label>
          <Input id="inv-days" name="expiresInDays" type="number" min={1} max={365} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="inv-email">Only for email (optional)</Label>
          <Input id="inv-email" name="email" type="email" />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="warm" disabled={pending}>{pending ? "Creating..." : "Create invite link"}</Button>
          <span role="status" aria-live="polite" className="ml-3 text-sm text-muted-foreground">{msg}</span>
        </div>
      </form>

      {invites.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">No invite links yet. Create one to bring neighbours and friends in.</p>
      ) : (
        <ul className="card-elevated divide-y overflow-hidden">
          {invites.map((i) => {
            const problem = inviteProblem(i);
            const url = `${origin}/invite/${i.token}`;
            return (
              <li key={i.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">
                    {i.role === "MODERATOR" ? "Moderator" : "Member"} invite
                    {problem ? ` (${problem.toLowerCase().replace("_", " ")})` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Used {i.uses}{i.maxUses !== null ? ` of ${i.maxUses}` : ""} times
                    {i.expiresAt ? `, expires ${i.expiresAt.toLocaleDateString()}` : ""}
                    {i.email ? `, for ${i.email}` : ""}
                  </p>
                </div>
                {!problem && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(url);
                          setCopied(i.id);
                        } catch {
                          setMsg("Could not copy. Select the link and copy it manually.");
                        }
                      }}
                    >
                      <Copy className="mr-1 h-4 w-4" aria-hidden /> {copied === i.id ? "Copied" : "Copy link"}
                      <span className="sr-only"> for {i.role.toLowerCase()} invite</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      onClick={() => start(async () => {
                        const r = await revokeInvite({ inviteId: i.id });
                        setMsg(r.ok ? (r.message ?? "Done") : r.error);
                      })}
                    >
                      Revoke<span className="sr-only"> {i.role.toLowerCase()} invite</span>
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
