"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn } from "@/lib/auth";
import { db } from "@/lib/db";
import { clientKey, limiters } from "@/lib/rate-limit";
import { evaluateAgeGate, parseDob } from "@/features/privacy/age";
import { isChecked, signupConsents } from "@/features/privacy/consent";
import { guardianFlowEnabled } from "@/features/privacy/guardian";
import { MINOR_BLOCKED, NOTICE_VERSION, parseLang } from "@/features/privacy/notice";
import { loginSchema, signupSchema } from "./schema";
import { orgSignupSchema } from "@/features/organisations/registration";
import { slugError, slugify } from "@/features/organisations/slug";

export type FormState = { error?: string } | undefined;

export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Brute-force protection: per IP and per account (in memory, see lib/rate-limit.ts).
  const ip = clientKey(await headers());
  if (!limiters.login.check(`ip:${ip}`).ok || !limiters.login.check(`email:${parsed.data.email.toLowerCase()}`).ok)
    return { error: "Too many attempts. Please wait a few minutes and try again." };

  try {
    await signIn("credentials", {
      ...parsed.data,
      email: parsed.data.email.toLowerCase(),
      redirectTo: (formData.get("callbackUrl") as string) || "/",
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Invalid email or password" };
    throw e; // redirects must propagate
  }
}

export async function signupAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!limiters.signup.check(`ip:${clientKey(await headers())}`).ok) return { error: "Too many sign-ups from this network. Please try again later." };

  const { name, password, accountType } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  let org: ReturnType<typeof orgSignupSchema.parse> | null = null;
  if (accountType === "ORGANISER") {
    const result = orgSignupSchema.safeParse(Object.fromEntries(formData));
    if (!result.success) return { error: result.error.issues[0].message };
    org = result.data;
  }

  // s.9: age gate before anything is stored.
  const dob = parseDob(parsed.data.dateOfBirth);
  if (!dob) return { error: "Enter a valid date of birth" };
  const gate = evaluateAgeGate(dob, guardianFlowEnabled());
  if (gate.kind === "blocked") return { error: MINOR_BLOCKED[parseLang(parsed.data.lang)] };
  const consents = signupConsents({
    acceptNotice: true,
    emailNotifications: isChecked(parsed.data.emailNotifications),
    memberVisibility: isChecked(parsed.data.memberVisibility),
  });

  if (await db.user.findUnique({ where: { email } })) return { error: "Email already registered" };

  // The organisation's web address comes from its name; add a suffix if that is unusable or taken.
  let slug = org ? slugify(org.orgName) : "";
  if (org && (slugError(slug) || (await db.organisation.findUnique({ where: { slug }, select: { id: true } }))))
    slug = `${slug.slice(0, 30) || "org"}-${crypto.randomUUID().slice(0, 6)}`;
  const passwordHash = await bcrypt.hash(password, 10);

  // One transaction, so an account is never left without its organisation.
  await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: accountType, // organisers start PENDING until an admin approves
        organiserStatus: accountType === "ORGANISER" ? "PENDING" : "NONE",
        ageConfirmedAt: gate.kind === "adult" ? new Date() : null,
        dateOfBirth: gate.kind === "minor_guardian" ? gate.dateOfBirth : null, // adults' date of birth is never stored
        consents: { create: consents.map((purpose) => ({ purpose, version: NOTICE_VERSION })) },
      },
    });
    if (!org) return;
    const { orgName, ...details } = org;
    await tx.organisation.create({
      data: {
        ...details,
        name: orgName,
        slug,
        address: `${org.district}, ${org.state}`,
        createdById: user.id, // status defaults to PENDING
        members: { create: { userId: user.id, role: "OWNER", status: "ACTIVE" } },
      },
    });
  });

  await signIn("credentials", { email, password, redirectTo: org ? `/orgs/${slug}?created=1` : "/events" });
}
