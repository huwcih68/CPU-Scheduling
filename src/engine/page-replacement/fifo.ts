import { simulate } from './shared';
import type { ReplacementOptions, VictimContext } from './shared';
export const chooseFifo = (context: VictimContext) => ({
  victim: context.loadedAt.indexOf(Math.min(...context.loadedAt)),
  reason: 'FIFO: evict the page loaded earliest.',
});
export const fifo = (frames: number, references: number[], options: ReplacementOptions = {}) =>
  simulate('fifo', frames, references, chooseFifo, options);
