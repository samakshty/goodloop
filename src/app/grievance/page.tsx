import Link from "next/link";
import { grievanceOfficer, GRIEVANCE_RESPONSE_DAYS } from "@/config/privacy";
import { GrievanceForm } from "@/features/privacy/GrievanceForm";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Grievance Officer" };

export default async function GrievancePage() {
  const officer = grievanceOfficer();
  const user = await getCurrentUser();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Grievance Officer</h1>
        <p className="text-sm text-muted-foreground">
          Raise a concern about your personal data under the Digital Personal Data Protection Act, 2023. You do not need an account.
        </p>
      </div>
      <section className="space-y-1 rounded-lg border p-4 text-sm">
        <p className="font-medium">{officer.name}</p>
        <p>Email: {officer.email}</p>
        <p>{officer.address}</p>
        {officer.isPlaceholder && <p className="text-muted-foreground">Contact details are placeholders until the officer is appointed.</p>}
        <p className="pt-2">We will respond within <strong>{GRIEVANCE_RESPONSE_DAYS} days</strong> of receiving your grievance. Please contact us first: if you are not satisfied you may complain to the Data Protection Board of India.</p>
      </section>
      <GrievanceForm name={user?.name ?? ""} email={user?.email ?? ""} />
      <p className="text-sm text-muted-foreground">See also the <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
    </div>
  );
}
