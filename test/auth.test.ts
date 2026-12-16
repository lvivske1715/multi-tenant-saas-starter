import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getSessionUser, signInWithPassword } from "@/server/auth";

import { anonClient, createConfirmedUser, deleteUser } from "./users";

describe("password sign-in", () => {
  let user: Awaited<ReturnType<typeof createConfirmedUser>>;

  beforeAll(async () => {
    user = await createConfirmedUser();
  });
  afterAll(() => deleteUser(user.id));

  it("starts a session with the right password", async () => {
    const client = anonClient();
    const result = await signInWithPassword(client, { email: user.email, password: user.password });

    expect(result).toEqual({ ok: true });
    expect((await getSessionUser(client))?.email).toBe(user.email);
  });

  it("rejects a wrong password without a session", async () => {
    const client = anonClient();
    const result = await signInWithPassword(client, {
      email: user.email,
      password: "wrong-password",
    });

    expect(result).toEqual({ ok: false, error: "invalid_credentials" });
    expect(await getSessionUser(client)).toBeNull();
  });
});
