import { describe, expect, it, vi } from "vitest";

import { patient } from "./patient";

const stuck = () => new Promise<string>(() => {});

describe("patient", () => {
  it("reads once when the answer comes", async () => {
    const read = vi.fn(async () => "ok");
    expect(await patient(read, 20)).toBe("ok");
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("tries again when a read gets stuck or the connection fails", async () => {
    const afterStuck = vi.fn(stuck).mockImplementationOnce(stuck).mockResolvedValueOnce("ok");
    expect(await patient(afterStuck, 20)).toBe("ok");
    const afterFailure = vi.fn(async () => "ok").mockRejectedValueOnce(new Error("offline"));
    expect(await patient(afterFailure, 20)).toBe("ok");
  });

  it("gives up with an error instead of waiting forever", async () => {
    await expect(patient(stuck, 20)).rejects.toThrow("No answer");
  });

  it("doesn't repeat a refused read", async () => {
    const read = vi.fn(() => Promise.reject({ code: "permission-denied" }));
    await expect(patient(read, 20)).rejects.toEqual({ code: "permission-denied" });
    expect(read).toHaveBeenCalledTimes(1);
  });
});
