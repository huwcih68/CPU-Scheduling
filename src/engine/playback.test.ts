import { nextEventIndex } from "./playback";
import { describe, it, expect } from "vitest";
import { schedule } from "./scheduler";
import { snapshotAt } from "./simulation";
import { ALGORITHMS, defaultConfig } from "./types";
import type { ProcessInput } from "./types";
const input = (n: number): ProcessInput[] =>
  Array.from({ length: n }, (_, i) => ({
    pid: `P${i + 1}`,
    arrival: (i % 7) + 0.25 * (i % 3),
    burst: 1 + (i % 5),
    priority: i % 5,
    queue: i % 3,
    nice: (i % 12) - 6,
    color: "#a5b4fc",
  }));
describe("event timeline playback", () => {
  for (const algorithm of ALGORITHMS)
    for (const count of [5, 10, 20, 50])
      it(`${algorithm}: ${count} processes preserve snapshots during arbitrary seeks`, () => {
        const config = {
          ...defaultConfig,
          algorithm,
          quantum: 0.5,
          boostInterval: 12,
          agingInterval: 2,
          contextSwitch: 0.1,
        };
        const result = schedule(input(count), config);
        for (const t of [
          ...result.snapshots.map((s) => s.time),
          ...Array.from(
            { length: 15 },
            (_, i) => (result.metrics.elapsed * i) / 14,
          ),
        ].reverse()) {
          const actual = snapshotAt(
            t,
            result.processes,
            result.segments,
            result.events,
            config,
          );
          const checkpoint = result.snapshots.find((s) => s.time === t);
          if (checkpoint) expect(checkpoint).toEqual(actual);
          const pids = [
            ...actual.incoming,
            ...actual.ready,
            ...actual.completed,
            ...(actual.running ? [actual.running] : []),
          ];
          expect(pids.length).toBe(count);
          expect(new Set(pids).size).toBe(count);
          expect(actual.incoming).toEqual(
            result.processes.filter((p) => p.arrival > t).map((p) => p.pid),
          );
          for (const p of result.processes) {
            const consumed = result.segments
              .filter((s) => s.kind === "run" && s.pid === p.pid)
              .reduce(
                (sum, s) => sum + Math.max(0, Math.min(t, s.end) - s.start),
                0,
              );
            expect(actual.remaining[p.pid]).toBeCloseTo(p.burst - consumed, 6);
            expect(actual.vruntime[p.pid]).toBeCloseTo(
              consumed * Math.pow(1.25, p.nice),
              6,
            );
            expect(actual.completed.includes(p.pid)).toBe(
              p.arrival <= t && actual.remaining[p.pid] <= 1e-8,
            );
          }
        }
      });
});

describe("timeline event cursor", () => {
  it("restores the next event after forward, reverse and end seeks", () => {
    const times = [0, 0.25, 1, 1, 3, 8];
    expect(
      [0, 4, 0.5, 8, -1].map((time) => nextEventIndex(times, time)),
    ).toEqual([1, 5, 2, 6, 0]);
  });
  it("consumes all simultaneous events at high playback speed", () => {
    const times = [0, 0.1, 0.2, 0.2, 0.25, 1];
    expect(nextEventIndex(times, 0.5)).toBe(5);
    expect(nextEventIndex([], 1)).toBe(0);
  });
});
