-- Additive: moderation, privacy and ban support.
ALTER TABLE "User" ADD COLUMN "bannedAt" TIMESTAMP(3);
ALTER TABLE "Organisation" ADD COLUMN "statusReason" TEXT;
ALTER TABLE "OrganisationMember" ADD COLUMN "hiddenFromList" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Report" ADD COLUMN "details" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Report" ADD COLUMN "resolution" TEXT;
CREATE UNIQUE INDEX "Report_reporterId_targetType_targetId_key" ON "Report"("reporterId", "targetType", "targetId");
