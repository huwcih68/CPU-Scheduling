import { simulate } from './shared';
import type { ReplacementOptions, VictimContext } from './shared';
export const chooseLfu = (context: VictimContext) => {
  const counts = context.frames.map((page, i) => context.options.frequencyScope === 'cumulative'
    ? (context.cumulative.get(page!) ?? 0) : context.residentFrequency[i]);
  const target = Math.min(...counts);
  const tied = counts.map((_, i) => i).filter(i => counts[i] === target);
  const victim = tied.reduce((best, i) => {
    const rank = (frame: number) => context.options.tieBreak === 'lru'
      ? context.lastUsed[frame] : context.loadedAt[frame];
    return rank(i) < rank(best) ? i : best;
  }, tied[0]);
  return { victim, reason: 'LFU: frequency ' + target + '; ties are broken by ' +
    (context.options.tieBreak === 'lru' ? 'LRU' : 'FIFO') + '.' };
};
export const lfu = (frames: number, references: number[], options: ReplacementOptions = {}) =>
  simulate('lfu', frames, references, chooseLfu, options);
