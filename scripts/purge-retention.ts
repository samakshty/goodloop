// Retention purge (DPDP s.8(7)). NOT scheduled anywhere. Dry run by default.
// Usage: pnpm tsx scripts/purge-retention.ts            (counts only)
//        pnpm tsx scripts/purge-retention.ts --execute  (deletes)
// Reads DATABASE_URL from .env: run it against the database you mean to change. Policy: docs/DPDP_COMPLIANCE.md.
// tsx resolves the "@/..." alias from tsconfig.json. It does not send the 30-day inactivity notice; do that first.
import { purgeRetention } from "../src/features/privacy/purge";

const execute = process.argv.includes("--execute");
purgeRetention({ execute }).then(
  (report) => {
    console.log(execute ? "Deleted:" : "Would delete (dry run, pass --execute to apply):", report);
    process.exit(0);
  },
  (e) => {
    console.error(e instanceof Error ? e.message : "failed");
    process.exit(1);
  },
);
