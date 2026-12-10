// OWNER: Saransh. Consent persistence. Not a server-actions file: import from actions and server code only.
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isMinor } from "./age";
import { canUseChat } from "./guardian";
import { hasConsent, hasValidConsent } from "./consent";
import { NOTICE_VERSION, type ConsentPurposeKey } from "./notice";

type Client = Prisma.TransactionClient | typeof db;

/** Records consent unless an identical, current, un-withdrawn grant already exists. No IP or device data is stored. */
export async function grantConsent(userId: string, purpose: ConsentPurposeKey, client: Client = db) {
  const rows = await client.consentRecord.findMany({ where: { userId, purpose }, select: { purpose: true, version: true, grantedAt: true, withdrawnAt: true } });
  if (hasValidConsent(rows, purpose)) return;
  await client.consentRecord.updateMany({ where: { userId, purpose, withdrawnAt: null }, data: { withdrawnAt: new Date() } }); // supersede an older-version grant
  await client.consentRecord.create({ data: { userId, purpose, version: NOTICE_VERSION } });
}

/** Withdrawal: as easy as granting (one click in /me/privacy). Keeps the row as history; stops reliance immediately. */
export async function withdrawConsent(userId: string, purpose: ConsentPurposeKey, client: Client = db) {
  await client.consentRecord.updateMany({ where: { userId, purpose, withdrawnAt: null }, data: { withdrawnAt: new Date() } });
}

export const getConsentRows = (userId: string) =>
  db.consentRecord.findMany({ where: { userId }, select: { purpose: true, version: true, grantedAt: true, withdrawnAt: true }, orderBy: { grantedAt: "desc" } });

export async function userHasConsent(userId: string, purpose: ConsentPurposeKey) {
  return hasConsent(await db.consentRecord.findMany({ where: { userId, purpose }, select: { purpose: true, version: true, grantedAt: true, withdrawnAt: true } }), purpose);
}

/** Of these users, who currently has valid consent for the purpose. Used to filter email recipients. */
export async function usersWithConsent(userIds: readonly string[], purpose: ConsentPurposeKey): Promise<Set<string>> {
  if (userIds.length === 0) return new Set();
  const rows = await db.consentRecord.findMany({
    where: { userId: { in: [...userIds] }, purpose },
    select: { userId: true, purpose: true, version: true, grantedAt: true, withdrawnAt: true },
  });
  const byUser = new Map<string, typeof rows>();
  for (const r of rows) byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r]);
  return new Set([...byUser].filter(([, rs]) => hasValidConsent(rs, purpose)).map(([id]) => id));
}

/** New memberships start hidden from public member lists unless the person opted in to MEMBER_VISIBILITY. */
export async function hiddenByDefault(userId: string): Promise<boolean> {
  const rows = await db.consentRecord.findMany({ where: { userId, purpose: "MEMBER_VISIBILITY" }, select: { purpose: true, version: true, grantedAt: true, withdrawnAt: true } });
  return !hasValidConsent(rows, "MEMBER_VISIBILITY");
}

export const MINOR_CHAT_BLOCKED = "Chat is for adults, or for under-18s whose parent or guardian consent has been recorded.";

/** s.9: may this user use organisation chat? Adults always; minors only with GUARDIAN consent on record. */
export async function chatAllowed(user: { id: string; dateOfBirth: Date | null }): Promise<boolean> {
  const minor = isMinor(user.dateOfBirth);
  return canUseChat({ minor, guardianConsentGranted: minor ? await userHasConsent(user.id, "GUARDIAN") : false });
}
