// OWNER: Saransh. Proves to Android that the app and this site have the same owner (hides the browser bar and
// lets the app show notifications). Fingerprints are public values taken from the app's signing certificate.
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  return NextResponse.json(
    fingerprints.length
      ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: "app.goodloop.twa", sha256_cert_fingerprints: fingerprints } }]
      : [],
  );
}
