import { describe, expect, it } from "vitest";
import { decodeArgs } from "./args";
import { redirectPath } from "./respond";

describe("mobile api", () => {
  it("builds FormData and passes other arguments through", () => {
    const [id, prev, form] = decodeArgs(["abc", null, { $form: { causes: ["HEALTH", "ANIMALS"], name: "x", skip: null } }]);
    expect(id).toBe("abc");
    expect(prev).toBeNull();
    expect((form as FormData).getAll("causes")).toEqual(["HEALTH", "ANIMALS"]);
    expect((form as FormData).has("skip")).toBe(false);
  });
  it("reads the target of a redirect error", () => {
    expect(redirectPath({ digest: "NEXT_REDIRECT;replace;/login?callbackUrl=/me;307;" })).toBe("/login?callbackUrl=/me");
    expect(redirectPath(new Error("x"))).toBeNull();
  });
});
