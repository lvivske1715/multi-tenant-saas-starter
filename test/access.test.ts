import { describe, expect, it } from "vitest";

import { accessRedirect } from "@/server/auth/access";

describe("route access", () => {
  it("sends a signed-out visitor of the app to sign-in and back", () => {
    expect(accessRedirect({ pathname: "/app/settings", search: "?tab=1", signedIn: false })).toBe(
      "/sign-in?next=%2Fapp%2Fsettings%3Ftab%3D1",
    );
  });

  it("sends a signed-out visitor of an invitation link to sign-in and back", () => {
    expect(accessRedirect({ pathname: "/invite/abc", search: "", signedIn: false })).toBe(
      "/sign-in?next=%2Finvite%2Fabc",
    );
  });

  it("lets a signed-out visitor open sign-in", () => {
    expect(accessRedirect({ pathname: "/sign-in", search: "", signedIn: false })).toBeNull();
  });
});
