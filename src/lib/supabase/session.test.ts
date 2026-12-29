import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { readSession } from "./session";

const user = { id: "u", email: "synthetic@example.test" };

function setup(claims: unknown, answer?: unknown) {
  const getUser = vi.fn(async () => answer);
  const auth = { getClaims: async () => claims, getUser };
  return {
    getUser,
    read: () => readSession({ auth } as never),
  };
}

describe("readSession", () => {
  it("trusts a valid signature without asking Supabase", async () => {
    const { read, getUser } = setup({
      data: { claims: { sub: user.id, email: user.email } },
      error: null,
    });
    expect(await read()).toEqual({ user, error: null });
    expect(getUser).not.toHaveBeenCalled();
  });

  it("knows a signed-out user without asking Supabase", async () => {
    const { read, getUser } = setup({ data: null, error: null });
    expect(await read()).toEqual({ user: null, error: null });
    expect(getUser).not.toHaveBeenCalled();
  });

  it("asks Supabase about a session that it cannot check", async () => {
    const invalid = { data: null, error: { status: 400 } };
    expect(
      (await setup(invalid, { data: { user }, error: null }).read()).user,
    ).toEqual(user);
    expect(
      (
        await setup(invalid, {
          data: { user: null },
          error: { status: 403 },
        }).read()
      ).user,
    ).toBeNull();
  });

  it("gives the error when Supabase is down", async () => {
    const error = new AuthRetryableFetchError("down", 503);
    const { read, getUser } = setup({ data: null, error });
    expect(await read()).toEqual({ user: null, error });
    expect(getUser).not.toHaveBeenCalled();
  });
});
