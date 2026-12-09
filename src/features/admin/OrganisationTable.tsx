import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setOrganisationStatus } from "./org-actions";
import type { getOrganisationsForAdmin } from "./queries";

type Org = Awaited<ReturnType<typeof getOrganisationsForAdmin>>[number];

const statusStyle: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  VERIFIED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  SUSPENDED: "bg-orange-100 text-orange-800",
};

function StatusForm({ org, status, label, needsReason, variant }: {
  org: Org; status: string; label: string; needsReason?: boolean; variant?: "outline" | "destructive";
}) {
  return (
    <form action={setOrganisationStatus} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="orgId" value={org.id} />
      <input type="hidden" name="status" value={status} />
      {needsReason && (
        <Input name="reason" required minLength={3} maxLength={500} placeholder="Reason" aria-label={`Reason to ${label.toLowerCase()} ${org.name}`} className="h-10 w-40 max-w-full" />
      )}
      <Button size="sm" variant={variant}>{label}</Button>
    </form>
  );
}

export function OrganisationTable({ orgs }: { orgs: Org[] }) {
  if (orgs.length === 0) return <p className="text-sm text-muted-foreground">No organisations yet.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th scope="col" className="p-3">Organisation</th>
            <th scope="col" className="p-3">Created by</th>
            <th scope="col" className="p-3">Status</th>
            <th scope="col" className="p-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orgs.map((o) => (
            <tr key={o.id} className="border-t align-top">
              <td className="p-3">
                <a href={`/orgs/${o.slug}`} className="font-medium hover:underline">{o.name}</a>
                <p className="text-xs text-muted-foreground">{o._count.members} member(s)</p>
              </td>
              <td className="p-3">{o.createdBy.name ?? o.createdBy.email}</td>
              <td className="p-3">
                <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusStyle[o.status]}`}>{o.status}</span>
                {o.statusReason && <p className="mt-1 text-xs text-muted-foreground">{o.statusReason}</p>}
              </td>
              <td className="p-3">
                <div className="flex flex-wrap justify-end gap-2">
                  {o.status === "PENDING" && (
                    <>
                      <StatusForm org={o} status="VERIFIED" label="Verify" />
                      <StatusForm org={o} status="REJECTED" label="Reject" needsReason variant="outline" />
                    </>
                  )}
                  {o.status === "VERIFIED" && <StatusForm org={o} status="SUSPENDED" label="Suspend" needsReason variant="destructive" />}
                  {o.status === "SUSPENDED" && <StatusForm org={o} status="VERIFIED" label="Reinstate" />}
                  {o.status === "REJECTED" && <StatusForm org={o} status="VERIFIED" label="Verify" />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
