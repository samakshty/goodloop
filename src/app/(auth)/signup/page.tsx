import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/AuthShell";
import { parseLang } from "@/features/privacy/notice";
import { SignupForm } from "@/features/auth/SignupForm";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ as?: string; lang?: string }> }) {
  const { as, lang } = await searchParams;
  return (
    <AuthShell title="Create your account" subtitle="Join GoodLoop and start making a difference nearby.">
      <SignupForm defaultType={as === "organiser" ? "ORGANISER" : "USER"} lang={parseLang(lang)} />
    </AuthShell>
  );
}
