import { simulate } from './shared';
import type { ReplacementOptions, VictimContext } from './shared';
export const chooseOptimal = (context: VictimContext) => {
  const distances = context.nextUse.map(next => next === null ? Infinity : next);
  const victim = distances.indexOf(Math.max(...distances));
  return {
    victim,
    reason: context.nextUse[victim] === null
      ? 'OPT: this page is not referenced again.'
      : 'OPT: this page has the farthest next use.',
  };
};
export const optimal = (frames: number, references: number[], options: ReplacementOptions = {}) =>
  simulate('optimal', frames, references, chooseOptimal, options);
