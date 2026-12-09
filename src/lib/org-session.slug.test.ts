import { beforeEach, describe, expect, it, vi } from "vitest";

// Analytics, hours and drives pages all gate on requireOrgBySlug(slug, "ADMIN").
const m = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  membership: null as null | { role: string; status: string },
  org: null as null | { id: string; name: string; slug: string },
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => m.user }));
vi.mock("@/lib/db", () => ({
  db: {
    organisation: { findUnique: async () => m.org },
    organisationMember: { findUnique: async () => m.membership },
  },
}));

import { requireOrgBySlug } from "./org-session";

beforeEach(() => {
  m.user = { id: "u1", role: "USER" };
  m.org = { id: "o1", name: "Org", slug: "org" };
  m.membership = { role: "ADMIN", status: "ACTIVE" };
});

describe("requireOrgBySlug(slug, ADMIN)", () => {
  it.each([["ADMIN"], ["OWNER"]])("allows %s", async (role) => {
    m.membership = { role, status: "ACTIVE" };
    await expect(requireOrgBySlug("org", "ADMIN")).resolves.toMatchObject({ org: { id: "o1" } });
  });

  it.each([["MODERATOR"], ["MEMBER"]])("hides from %s", async (role) => {
    m.membership = { role, status: "ACTIVE" };
    await expect(requireOrgBySlug("org", "ADMIN")).rejects.toThrow("REDIRECT:/");
  });

  it("hides from non-members, banned admins and platform admins", async () => {
    m.membership = null;
    await expect(requireOrgBySlug("org", "ADMIN")).rejects.toThrow("REDIRECT:/");
    m.membership = { role: "ADMIN", status: "BANNED" };
    await expect(requireOrgBySlug("org", "ADMIN")).rejects.toThrow("REDIRECT:/");
    m.user = { id: "a", role: "ADMIN" };
    m.membership = null;
    await expect(requireOrgBySlug("org", "ADMIN")).rejects.toThrow("REDIRECT:/");
  });

  it("sends logged-out users to login and 404s unknown slugs", async () => {
    m.user = null;
    await expect(requireOrgBySlug("org", "ADMIN")).rejects.toThrow("REDIRECT:/login");
    m.user = { id: "u1", role: "USER" };
    m.org = null;
    await expect(requireOrgBySlug("nope", "ADMIN")).rejects.toThrow("NOT_FOUND");
  });
});
