import { describe, expect, it } from "vitest";

import { loginErrorMessage } from "./login-errors";

describe("loginErrorMessage", () => {
  it("doesn't say whether the email or the password was wrong", () => {
    expect(loginErrorMessage("auth/user-not-found")).toBe(loginErrorMessage("auth/wrong-password"));
    expect(loginErrorMessage("auth/invalid-credential")).toBe("E-naslov ali geslo ni pravilno.");
  });

  it("has a fallback for unknown errors", () => {
    expect(loginErrorMessage(undefined)).toBe("Prijava ni uspela. Poskusite znova.");
  });
});
