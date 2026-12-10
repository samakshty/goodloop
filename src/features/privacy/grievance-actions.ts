"use server";
// OWNER: Saransh. Public grievance form (DPDP s.13). Anyone may file; signed-in users are linked to their account.
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { clientKey, limiters } from "@/lib/rate-limit";
import { dueDate, grievanceSchema } from "./grievance";

export type GrievanceState = { error?: string; success?: { id: string; dueAt: string } } | undefined;

export async function submitGrievance(_prev: GrievanceState, formData: FormData): Promise<GrievanceState> {
  const limited = limiters.grievance.check(`grievance:${clientKey(await headers())}`);
  if (!limited.ok) return { error: "Too many submissions. Please try again later." };
  const p = grievanceSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { error: p.error.issues[0].message };
  const user = await getCurrentUser();
  const g = await db.grievance.create({
    data: { ...p.data, userId: user?.id ?? null, dueAt: dueDate(new Date()) },
    select: { id: true, dueAt: true },
  });
  return { success: { id: g.id, dueAt: g.dueAt.toISOString() } };
}
