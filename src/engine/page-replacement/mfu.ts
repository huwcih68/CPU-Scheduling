import { simulate } from './shared';
import type { ReplacementOptions, VictimContext } from './shared';
export const chooseMfu = (context: VictimContext) => {
  const counts = context.frames.map((page, i) => context.options.frequencyScope === 'cumulative'
    ? (context.cumulative.get(page!) ?? 0) : context.residentFrequency[i]);
  const target = Math.max(...counts);
  const tied = counts.map((_, i) => i).filter(i => counts[i] === target);
  const victim = tied.reduce((best, i) => {
    const rank = (frame: number) => context.options.tieBreak === 'lru'
      ? context.lastUsed[frame] : context.loadedAt[frame];
    return rank(i) < rank(best) ? i : best;
  }, tied[0]);
  return { victim, reason: 'MFU: frequency ' + target + '; ties are broken by ' +
    (context.options.tieBreak === 'lru' ? 'LRU' : 'FIFO') + '.' };
};
export const mfu = (frames: number, references: number[], options: ReplacementOptions = {}) =>
  simulate('mfu', frames, references, chooseMfu, options);
