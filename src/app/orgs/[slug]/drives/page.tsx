// /orgs/[slug]/drives: org admins set goals and update collected amounts for the organisation's events.
import Link from "next/link";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { removeDrive, saveDriveGoal, updateCollected } from "@/features/drives/actions";
import { DriveProgress } from "@/features/drives/DriveProgress";
import { getOrgEventsWithDrive } from "@/features/drives/queries";
import { DRIVE_KINDS, DRIVE_KIND_LABEL } from "@/features/drives/progress";
import { requireOrgBySlug } from "@/lib/org-session";

export const metadata = { title: "Drives" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { org } = await requireOrgBySlug(slug, "ADMIN");
  const events = await getOrgEventsWithDrive(org.id);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/orgs/${org.slug}`} className="text-sm text-muted-foreground hover:underline">
          &larr; {org.name}
        </Link>
        <h1 className="font-heading text-2xl font-semibold">Drives and goals</h1>
        <p className="text-sm text-muted-foreground">
          Set a goal such as 200 units of blood or 500 meals, then update the collected amount. Progress is public.
        </p>
      </div>

      {events.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          This organisation has no events yet. Create an event under the organisation first.
        </p>
      ) : (
        <ul className="grid gap-4">
          {events.map((e) => (
            <li key={e.id}>
              <Card>
                <CardContent className="space-y-4 pt-6">
                  <div>
                    <Link href={`/events/${e.id}`} className="font-semibold hover:underline">
                      {e.title}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {format(e.startsAt, "d MMM yyyy")} · {e.status.toLowerCase()}
                    </p>
                  </div>
                  {e.drive && <DriveProgress drive={e.drive} />}

                  <form action={saveDriveGoal} className="grid gap-3 sm:grid-cols-4 sm:items-end">
                    <input type="hidden" name="eventId" value={e.id} />
                    <div className="space-y-1">
                      <Label htmlFor={`kind-${e.id}`}>Type</Label>
                      <select
                        id={`kind-${e.id}`}
                        name="kind"
                        defaultValue={e.drive?.kind ?? "BLOOD"}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {DRIVE_KINDS.map((k) => (
                          <option key={k} value={k}>
                            {DRIVE_KIND_LABEL[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`label-${e.id}`}>Goal label</Label>
                      <Input id={`label-${e.id}`} name="goalLabel" maxLength={60} required placeholder="units of blood" defaultValue={e.drive?.goalLabel} />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`goal-${e.id}`}>Goal amount</Label>
                      <Input id={`goal-${e.id}`} name="goalAmount" type="number" min={1} max={1000000} required defaultValue={e.drive?.goalAmount} />
                    </div>
                    <Button type="submit">{e.drive ? "Update goal" : "Set goal"}</Button>
                  </form>

                  {e.drive && (
                    <div className="flex flex-wrap items-end gap-3">
                      <form action={updateCollected} className="flex items-end gap-3">
                        <input type="hidden" name="eventId" value={e.id} />
                        <div className="space-y-1">
                          <Label htmlFor={`col-${e.id}`}>Collected so far</Label>
                          <Input id={`col-${e.id}`} name="collectedAmount" type="number" min={0} required defaultValue={e.drive.collectedAmount} className="w-36" />
                        </div>
                        <Button type="submit" variant="outline">
                          Save
                        </Button>
                      </form>
                      <form action={removeDrive}>
                        <input type="hidden" name="eventId" value={e.id} />
                        <Button type="submit" variant="ghost">
                          Remove goal
                        </Button>
                      </form>
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
