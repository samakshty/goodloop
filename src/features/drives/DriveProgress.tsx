// OWNER: Aditya. Public progress bar, used on the event page and the org profile. Server-renderable.
import { PartyPopper } from "lucide-react";
import { DRIVE_KIND_LABEL, isGoalReached, progressPercent, type DriveKind } from "./progress";

export function DriveProgress({
  drive,
}: {
  drive: { kind: DriveKind; goalLabel: string; goalAmount: number; collectedAmount: number };
}) {
  const pct = progressPercent(drive.collectedAmount, drive.goalAmount);
  const reached = isGoalReached(drive.collectedAmount, drive.goalAmount);
  return (
    <section aria-label="Drive progress" className="space-y-3 rounded-2xl border border-accent bg-gradient-to-br from-accent/60 to-card p-5 shadow-soft">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-heading text-base font-semibold">{DRIVE_KIND_LABEL[drive.kind]} drive</h2>
        {reached ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2.5 py-0.5 text-xs font-semibold text-success">
            <PartyPopper className="h-3.5 w-3.5" aria-hidden /> Goal reached
          </span>
        ) : (
          <span className="text-sm font-semibold text-primary">{pct}%</span>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={`${drive.collectedAmount} of ${drive.goalAmount} ${drive.goalLabel}`}
        className="h-3.5 overflow-hidden rounded-full bg-card shadow-inner ring-1 ring-border"
      >
        <div
          className={`h-full rounded-full transition-all duration-700 motion-reduce:transition-none ${reached ? "bg-success" : "bg-gradient-saffron"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="font-heading text-xl font-semibold text-foreground">{drive.collectedAmount.toLocaleString("en-IN")}</span> of{" "}
        {drive.goalAmount.toLocaleString("en-IN")} {drive.goalLabel}
      </p>
    </section>
  );
}
