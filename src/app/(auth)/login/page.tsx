import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/AuthShell";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to find and manage volunteering opportunities.">
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
