import { describe, expect, it } from "vitest";

import { fitWithin } from "./photo";

describe("fitWithin", () => {
  it("shrinks the longest side and keeps the shape", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });
  it("never enlarges", () => {
    expect(fitWithin(640, 480)).toEqual({ width: 640, height: 480 });
  });
});
