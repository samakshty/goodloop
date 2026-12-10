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

  await db.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: accountType, // organisers start PENDING until an admin approves
      organiserStatus: accountType === "ORGANISER" ? "PENDING" : "NONE",
      ageConfirmedAt: gate.kind === "adult" ? new Date() : null,
      dateOfBirth: gate.kind === "minor_guardian" ? gate.dateOfBirth : null, // adults' date of birth is never stored
      consents: { create: consents.map((purpose) => ({ purpose, version: NOTICE_VERSION })) },
    },
  });

  await signIn("credentials", { email, password, redirectTo: accountType === "ORGANISER" ? "/organiser" : "/events" });
}
