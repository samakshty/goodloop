import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  buildDataExport,
  confirmationMatches,
  JOIN_DISCLOSURE,
  planAccountDeletion,
  USER_REFERENCES,
  visibleMembers,
} from "./rules";

describe("account deletion leaves no orphans", () => {
  // Every relation to User in the Prisma schema must be handled by deleteAccount (see delete.ts).
  const models = Prisma.dmmf.datamodel.models;
  const refs = models.flatMap((m) =>
    m.fields
      .filter((f) => f.kind === "object" && f.type === "User" && (f.relationFromFields?.length ?? 0) > 0)
      .map((f) => ({ key: `${m.name}.${f.name}`, onDelete: f.relationOnDelete ?? "NoAction" })),
  );

  it("finds the relations", () => expect(refs.length).toBeGreaterThan(8));

  it.each(refs)("$key ($onDelete) is declared", ({ key, onDelete }) => {
    const h = USER_REFERENCES[key];
    expect(h, `${key} is not in USER_REFERENCES: decide how account deletion handles it`).toBeDefined();
    if (onDelete === "Cascade") expect(["cascade", "reassign"]).toContain(h);
    if (onDelete === "SetNull") expect(h).toBe("setnull");
    // Restrict / NoAction would block deleting the user, so those rows must be moved first.
    if (onDelete === "Restrict" || onDelete === "NoAction") expect(h).toBe("reassign");
  });

  it("has no stale entries", () => {
    expect(Object.keys(USER_REFERENCES).sort()).toEqual(refs.map((r) => r.key).sort());
  });
});

describe("planAccountDeletion", () => {
  const m = (role: "OWNER" | "MEMBER", n: number, status: "ACTIVE" | "BANNED" = "ACTIVE") => ({ organisationId: "o" + n, role, status, activeOwnerCount: n });
  it("allows ordinary members and shared owners", () => {
    expect(planAccountDeletion({ role: "USER", memberships: [m("MEMBER", 1), m("OWNER", 2)] }).ok).toBe(true);
    expect(planAccountDeletion({ role: "USER", memberships: [] }).ok).toBe(true);
  });
  it("blocks the last owner", () => {
    const r = planAccountDeletion({ role: "USER", memberships: [m("OWNER", 1)] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.blockedOrgIds).toEqual(["o1"]);
  });
  it("ignores banned owner rows", () => {
    expect(planAccountDeletion({ role: "USER", memberships: [m("OWNER", 1, "BANNED")] }).ok).toBe(true);
  });
});

describe("member visibility", () => {
  const members = [
    { userId: "a", status: "ACTIVE", hiddenFromList: false },
    { userId: "b", status: "ACTIVE", hiddenFromList: true },
    { userId: "c", status: "PENDING", hiddenFromList: false },
    { userId: "d", status: "BANNED", hiddenFromList: false },
  ] as const;
  const ids = (x: readonly { userId: string }[]) => x.map((m) => m.userId);
  it("hides hidden, pending and banned from the public", () => {
    expect(ids(visibleMembers([...members], {}))).toEqual(["a"]);
  });
  it("shows hidden members to themselves and to org admins", () => {
    expect(ids(visibleMembers([...members], { viewerId: "b" }))).toEqual(["a", "b"]);
    expect(ids(visibleMembers([...members], { viewerCanSeeAll: true }))).toEqual(["a", "b"]);
  });
});

describe("export and confirmation", () => {
  it("never includes secrets", () => {
    const out = buildDataExport({
      user: { id: "u", name: "N", email: "e@x.com", role: "USER", createdAt: new Date(0), passwordHash: "SECRET" },
      registrations: [], memberships: [], messages: [{ createdAt: new Date(0), body: "hi", deletedAt: null, organisation: { name: "O" } }],
      reports: [], notifications: [],
    });
    expect(JSON.stringify(out)).not.toContain("SECRET");
    expect(out.chatMessages[0].body).toBe("hi");
  });
  it("confirms by email, case-insensitively", () => {
    expect(confirmationMatches("A@x.com", " a@X.com ")).toBe(true);
    expect(confirmationMatches("a@x.com", "b@x.com")).toBe(false);
  });
  it("disclosure mentions name and email", () => {
    expect(JOIN_DISCLOSURE).toMatch(/name and email/);
  });
});
