import { describe, expect, it } from "vitest";
import { runReplacement } from "./engine/page-replacement";
import { clockRotation } from "./memory-motion";
describe("Clock presentation derived from engine snapshots", () => {
  it("includes a complete second-chance tour before replacing a page", () => {
    const trace = runReplacement("clock", 2, [1, 2, 3]);
    expect(clockRotation(trace, 1)).toBe(0);
    expect(clockRotation(trace, 2)).toBe(540);
    expect((clockRotation(trace, 2) % 360) / 180).toBe(trace.steps[2].pointer);
  });
  it("restores the same angle when seeking backwards without mutating snapshots", () => {
    const trace = runReplacement(
      "clock",
      3,
      [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2],
    );
    const original = JSON.stringify(trace);
    const start = clockRotation(trace, 4);
    clockRotation(trace, 12);
    expect(clockRotation(trace, 4)).toBe(start);
    expect(JSON.stringify(trace)).toBe(original);
  });
  it("leaves the pointer unchanged on a page hit", () => {
    const trace = runReplacement("clock", 2, [1, 2, 3, 3]);
    expect(clockRotation(trace, 3)).toBe(clockRotation(trace, 2));
  });
});
