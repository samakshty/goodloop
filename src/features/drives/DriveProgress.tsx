// OWNER: Aditya. Public progress bar, used on the event page and the org profile. Server-renderable.
import { DRIVE_KIND_LABEL, isGoalReached, progressPercent, type DriveKind } from "./progress";

export function DriveProgress({
  drive,
}: {
  drive: { kind: DriveKind; goalLabel: string; goalAmount: number; collectedAmount: number };
}) {
  const pct = progressPercent(drive.collectedAmount, drive.goalAmount);
  const reached = isGoalReached(drive.collectedAmount, drive.goalAmount);
  return (
    <section aria-label="Drive progress" className="space-y-2 rounded-lg border p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">{DRIVE_KIND_LABEL[drive.kind]} drive</h2>
        <span className="text-sm text-muted-foreground">{reached ? "Goal reached" : `${pct}%`}</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={`${drive.collectedAmount} of ${drive.goalAmount} ${drive.goalLabel}`}
        className="h-3 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-sm">
        <span className="font-semibold">{drive.collectedAmount.toLocaleString("en")}</span> of{" "}
        {drive.goalAmount.toLocaleString("en")} {drive.goalLabel}
      </p>
    </section>
  );
}
