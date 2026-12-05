import { simulate } from './shared';
import type { ReplacementOptions, VictimContext } from './shared';
export const chooseLru = (context: VictimContext) => ({
  victim: context.lastUsed.indexOf(Math.min(...context.lastUsed)),
  reason: 'LRU: evict the least recently used page.',
});
export const lru = (frames: number, references: number[], options: ReplacementOptions = {}) =>
  simulate('lru', frames, references, chooseLru, options);
