import { describe, expect, it, vi } from "vitest";

import { startPublish } from "./publish";

describe("startPublish", () => {
  it("starts only a content deploy from main", async () => {
    const send = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
    await startPublish("token\n", send);
    const [url, init] = send.mock.calls[0];
    expect(url).toBe(
      "https://api.github.com/repos/LukaKit/paler-web/actions/workflows/deploy.yml/dispatches",
    );
    expect(JSON.parse(String(init?.body))).toEqual({ ref: "main", inputs: { target: "content" } });
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer token");
  });

  it("fails when GitHub refuses, e.g. because the token expired", async () => {
    const send = async () => new Response("Bad credentials", { status: 401 });
    await expect(startPublish("old", send)).rejects.toThrow("GitHub 401: Bad credentials");
  });
});
