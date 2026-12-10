import Link from "next/link";
import { PageHeader } from "@/components/dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { grievanceOfficer, GRIEVANCE_RESPONSE_DAYS } from "@/config/privacy";
import { GrievanceForm } from "@/features/privacy/GrievanceForm";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Grievance Officer" };

export default async function GrievancePage() {
  const officer = grievanceOfficer();
  const user = await getCurrentUser();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="DPDP Act 2023"
        title="Grievance Officer"
        description="Raise a concern about your personal data under the Digital Personal Data Protection Act, 2023. You do not need an account."
      />
      <Card variant="soft">
        <CardContent className="space-y-1 p-5 text-sm">
          <p className="font-semibold">{officer.name}</p>
          <p>Email: {officer.email}</p>
          <p className="text-muted-foreground">{officer.address}</p>
          {officer.isPlaceholder && (
            <p className="text-xs text-muted-foreground">Contact details are placeholders until the officer is appointed.</p>
          )}
          <p className="pt-2">
            We will respond within <strong>{GRIEVANCE_RESPONSE_DAYS} days</strong> of receiving your grievance. Please contact us first: if you are not satisfied you may complain to the Data Protection Board of India.
          </p>
        </CardContent>
      </Card>
      <GrievanceForm name={user?.name ?? ""} email={user?.email ?? ""} />
      <p className="text-sm text-muted-foreground">
        See also the <Link href="/privacy" className="text-primary underline">Privacy Policy</Link>.
      </p>
    </div>
  );
}
