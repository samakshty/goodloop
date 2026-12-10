// /me/profile: edit your name and change your password.
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NameForm, PasswordForm } from "@/features/auth/ProfileForms";
import { getCurrentUser } from "@/lib/session";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/me/profile");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader back={{ href: "/me", label: "My registrations" }} title="Profile" description="Your name and sign-in details." />
      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Your details</CardTitle>
        </CardHeader>
        <CardContent>
          <NameForm name={user.name ?? ""} email={user.email} />
        </CardContent>
      </Card>
      <Card variant="elevated">
        <CardHeader>
          <CardTitle as="h2" className="text-lg">Change password</CardTitle>
          <CardDescription>Use at least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
