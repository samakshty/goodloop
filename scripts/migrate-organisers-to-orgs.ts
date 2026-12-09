// OWNER: Saransh. #76: optional, idempotent data migration. NOT run automatically (not in package.json, CI or vercel-build).
//
// Decision: existing events stay independent (Event.organisationId = null) and keep working. Nothing is
// migrated unless this script is run on purpose with --apply. Without --apply it is a dry run.
//
// With --apply, each APPROVED organiser who has no organisation yet gets a personal organisation
// (VERIFIED, REQUEST policy, they are OWNER) and their events with a null organisationId are attached to it.
// Re-running changes nothing: organisers who already own an org they created are skipped, and only
// events with organisationId = null are touched. No event, registration or user is deleted.
//
// Platform role vs org roles: the platform ORGANISER role still gates who may create listings
// (requireApprovedOrganiser); organisation roles (OWNER/ADMIN/MODERATOR/MEMBER) only apply inside an organisation.
//
// Usage (against a Neon branch, never production):  pnpm tsx scripts/migrate-organisers-to-orgs.ts [--apply]
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const apply = process.argv.includes("--apply");

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "organiser";

async function uniqueSlug(base: string) {
  for (let i = 0; ; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    if (!(await db.organisation.findUnique({ where: { slug } }))) return slug;
  }
}

async function main() {
  console.log(apply ? "APPLY mode" : "Dry run (pass --apply to write)");
  const organisers = await db.user.findMany({ where: { role: "ORGANISER", organiserStatus: "APPROVED" } });
  for (const u of organisers) {
    const existing = await db.organisation.findFirst({ where: { createdById: u.id } });
    const pending = await db.event.count({ where: { organiserId: u.id, organisationId: null } });
    if (existing && pending === 0) continue;
    console.log(`${u.email}: ${existing ? "has org" : "needs personal org"}, ${pending} unattached event(s)`);
    if (!apply) continue;
    await db.$transaction(async (tx) => {
      const org =
        existing ??
        (await tx.organisation.create({
          data: {
            name: u.name ?? u.email.split("@")[0],
            slug: await uniqueSlug(slugify(u.name ?? u.email.split("@")[0])),
            status: "VERIFIED",
            createdById: u.id,
            members: { create: { userId: u.id, role: "OWNER", status: "ACTIVE" } },
          },
        }));
      await tx.event.updateMany({ where: { organiserId: u.id, organisationId: null }, data: { organisationId: org.id } });
    });
  }
}

main().finally(() => db.$disconnect());
