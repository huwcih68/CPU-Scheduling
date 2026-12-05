import type { ReplacementResult } from "./engine/page-replacement";

/** Derive a continuous angle from immutable engine snapshots, including full
 * second-chance tours. Seeking to an earlier index returns the earlier angle. */
export function clockRotation(result: ReplacementResult, index: number) {
  let angle = 0;
  for (let i = 0; i <= Math.min(index, result.steps.length - 1); i++) {
    const step = result.steps[i],
      previous = result.steps[i - 1];
    if (step.event !== "replace" || !previous) continue;
    const bits = [...previous.referenceBits];
    let cursor = previous.pointer,
      scanned = 0;
    while (bits[cursor] === 1 && scanned < result.frames) {
      bits[cursor] = 0;
      cursor = (cursor + 1) % result.frames;
      scanned++;
    }
    const advances =
      (cursor + 1) % result.frames === step.pointer
        ? scanned + 1
        : (step.pointer - previous.pointer + result.frames) % result.frames ||
          result.frames;
    angle += (advances * 360) / result.frames;
  }
  return angle;
}
