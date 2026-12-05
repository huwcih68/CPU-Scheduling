import type { ReplacementAlgorithm, ReplacementOptions, ReplacementResult, ReplacementStep } from './types';
export type { ReplacementOptions } from './types';

export type VictimContext = {
  frames: readonly (number | null)[];
  loadedAt: readonly number[];
  lastUsed: readonly number[];
  residentFrequency: readonly number[];
  cumulative: ReadonlyMap<number, number>;
  nextUse: readonly (number | null)[];
  referenceBits: readonly number[];
  pointer: number;
  options: ReplacementOptions;
};
export type VictimDecision = { victim: number; reason: string; pointer?: number; referenceBits?: number[] };
export type VictimPolicy = (context: VictimContext) => VictimDecision;

export function simulate(algorithm: ReplacementAlgorithm, frameCount: number, references: number[], policy: VictimPolicy, options: ReplacementOptions = {}): ReplacementResult {
  if (!Number.isSafeInteger(frameCount) || frameCount < 1) throw new RangeError('Frame count must be a positive integer.');
  if (!references.length || references.some(page => !Number.isSafeInteger(page) || page < 0)) throw new TypeError('References must be non-negative integers.');
  const frames: (number | null)[] = Array(frameCount).fill(null);
  const loadedAt = Array(frameCount).fill(-1) as number[];
  const lastUsed = Array(frameCount).fill(-1) as number[];
  const referenceBits = Array(frameCount).fill(0) as number[];
  const residentFrequency = Array(frameCount).fill(0) as number[];
  const cumulative = new Map<number, number>();
  const steps: ReplacementStep[] = [];
  let pointer = 0, faults = 0, hits = 0, replacements = 0;
  for (let index = 0; index < references.length; index++) {
    const page = references[index], prior = frames.indexOf(page), hit = prior >= 0;
    let evicted: number | null = null, loadedFrame: number | null = null, reason: string;
    const future = references.slice(index + 1);
    const nextUse = frames.map(value => value === null ? null : (future.indexOf(value) < 0 ? null : index + 1 + future.indexOf(value)));
    if (hit) {
      hits++; reason = 'Page is already resident in memory.';
      lastUsed[prior] = index; referenceBits[prior] = 1; residentFrequency[prior]++;
      cumulative.set(page, (cumulative.get(page) ?? 0) + 1);
    } else {
      faults++;
      const empty = frames.indexOf(null);
      if (empty >= 0) {
        loadedFrame = empty; frames[empty] = page; loadedAt[empty] = index; lastUsed[empty] = index;
        residentFrequency[empty] = 1; referenceBits[empty] = algorithm === 'clock' ? 1 : 0;
        cumulative.set(page, (cumulative.get(page) ?? 0) + 1);
        reason = 'Page fault: loaded into a free frame; no replacement occurred.';
      } else {
        const decision = policy({ frames, loadedAt, lastUsed, residentFrequency, cumulative, nextUse, referenceBits, pointer, options });
        const victim = decision.victim; reason = decision.reason; pointer = decision.pointer ?? pointer;
        decision.referenceBits?.forEach((bit, i) => { referenceBits[i] = bit; });
        evicted = frames[victim]; loadedFrame = victim; frames[victim] = page;
        loadedAt[victim] = index; lastUsed[victim] = index; residentFrequency[victim] = 1;
        referenceBits[victim] = algorithm === 'clock' ? 1 : 0;
        cumulative.set(page, (cumulative.get(page) ?? 0) + 1); replacements++;
        reason += ' Page ' + evicted + ' is replaced by ' + page + '.';
      }
    }
    const recency = frames.map((_, i) => i).filter(i => frames[i] !== null)
      .sort((a, b) => lastUsed[b] - lastUsed[a]).map(i => frames[i]!);
    const frequencies: Record<number, number> = {};
    frames.forEach((value, i) => {
      if (value !== null) frequencies[value] = options.frequencyScope === 'cumulative' ? (cumulative.get(value) ?? 0) : residentFrequency[i];
    });
    const fifoOrder = frames.map((value, i) => ({ value, loaded: loadedAt[i] }))
      .filter((item): item is { value: number; loaded: number } => item.value !== null)
      .sort((a, b) => a.loaded - b.loaded).map(item => item.value);
    steps.push({ index, page, frames: [...frames], hit, evicted, loadedFrame, reason, pointer,
      referenceBits: [...referenceBits], frequencies, recency, nextUse,
      event: hit ? 'hit' : evicted === null ? 'load' : 'replace', fifoOrder });
  }
  return { algorithm, frames: frameCount, references: [...references], steps,
    metrics: { faults, hits, faultRate: faults / references.length * 100, hitRate: hits / references.length * 100, replacements, totalReferences: references.length } };
}
