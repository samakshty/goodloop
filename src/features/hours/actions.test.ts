import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  membership: null as null | { role: string; status: string },
  event: null as null | { id: string; title: string; startsAt: Date; organisationId: string | null; organisation: { slug: string } | null },
  upsert: vi.fn(),
  findReg: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => m.user }));
vi.mock("@/lib/db", () => ({
  db: {
    event: { findUnique: async () => m.event },
    organisationMember: { findUnique: async () => m.membership },
    registration: { findFirst: (...a: unknown[]) => m.findReg(...a) },
    attendance: { upsert: (...a: unknown[]) => m.upsert(...a) },
  },
}));

import { recordAttendance } from "./actions";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const good = { eventId: "e1", registrationId: "r1", attended: "on", hours: "1.5" };
const past = new Date(Date.now() - 3600_000);

beforeEach(() => {
  m.upsert.mockReset();
  m.findReg.mockReset().mockResolvedValue({ id: "r1" });
  m.user = { id: "u1", role: "USER" };
  m.membership = { role: "ADMIN", status: "ACTIVE" };
  m.event = { id: "e1", title: "T", startsAt: past, organisationId: "o1", organisation: { slug: "org" } };
});

describe("recordAttendance permissions", () => {
  it("allows an org ADMIN and stores minutes", async () => {
    await recordAttendance(form(good));
    expect(m.upsert).toHaveBeenCalledOnce();
    expect(m.upsert.mock.calls[0][0].create).toMatchObject({ registrationId: "r1", attended: true, minutes: 90, recordedById: "u1" });
  });

  it("allows an OWNER", async () => {
    m.membership = { role: "OWNER", status: "ACTIVE" };
    await recordAttendance(form(good));
    expect(m.upsert).toHaveBeenCalledOnce();
  });

  it.each([["MODERATOR"], ["MEMBER"]])("denies an org %s", async (role) => {
    m.membership = { role, status: "ACTIVE" };
    await expect(recordAttendance(form(good))).rejects.toThrow("REDIRECT:/");
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("denies pending and banned members", async () => {
    for (const status of ["PENDING", "BANNED"]) {
      m.membership = { role: "ADMIN", status };
      await expect(recordAttendance(form(good))).rejects.toThrow("REDIRECT:/");
    }
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("denies a platform admin who is not an org member", async () => {
    m.user = { id: "a", role: "ADMIN" };
    m.membership = null;
    await expect(recordAttendance(form(good))).rejects.toThrow("REDIRECT:/");
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("redirects logged-out users to login", async () => {
    m.user = null;
    await expect(recordAttendance(form(good))).rejects.toThrow("REDIRECT:/login");
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("denies events that belong to no organisation", async () => {
    m.event = { ...m.event!, organisationId: null, organisation: null };
    await expect(recordAttendance(form(good))).rejects.toThrow("REDIRECT:/");
    expect(m.upsert).not.toHaveBeenCalled();
  });
});

describe("recordAttendance validation", () => {
  it("ignores invalid hours and malformed input without touching the DB", async () => {
    await recordAttendance(form({ ...good, hours: "99" }));
    await recordAttendance(form({ ...good, hours: "abc" }));
    await recordAttendance(form({ eventId: "", registrationId: "r1", hours: "1" }));
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("refuses events that have not started", async () => {
    m.event = { ...m.event!, startsAt: new Date(Date.now() + 3600_000) };
    await recordAttendance(form(good));
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("refuses a registration from a different event", async () => {
    m.findReg.mockResolvedValue(null);
    await recordAttendance(form(good));
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("stores zero minutes when marked absent", async () => {
    await recordAttendance(form({ eventId: "e1", registrationId: "r1", hours: "3" }));
    expect(m.upsert.mock.calls[0][0].create).toMatchObject({ attended: false, minutes: 0 });
  });
});
