import { describe, expect, it } from "vitest";

import { loginErrorMessage, resetErrorMessage } from "./login-errors";

describe("loginErrorMessage", () => {
  it("doesn't say whether the email or the password was wrong", () => {
    expect(loginErrorMessage("auth/user-not-found")).toBe(loginErrorMessage("auth/wrong-password"));
    expect(loginErrorMessage("auth/invalid-credential")).toBe("E-naslov ali geslo ni pravilno.");
  });

  it("has a fallback for unknown errors", () => {
    expect(loginErrorMessage(undefined)).toBe("Prijava ni uspela. Poskusite znova.");
  });
});

describe("resetErrorMessage", () => {
  it("doesn't reveal that an account doesn't exist", () => {
    expect(resetErrorMessage("auth/user-not-found")).toBeNull();
  });

  it("reports what the user can fix", () => {
    expect(resetErrorMessage("auth/invalid-email")).toBe("E-naslov ni pravilen.");
    expect(resetErrorMessage("auth/too-many-requests")).toContain("Preveč poskusov");
    expect(resetErrorMessage(undefined)).toBe("Pošiljanje ni uspelo. Poskusite znova.");
  });
});
