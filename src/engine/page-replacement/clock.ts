import { simulate } from './shared';
import type { ReplacementOptions, VictimContext } from './shared';
export const chooseClock = (context: VictimContext) => {
  const referenceBits = [...context.referenceBits];
  let pointer = context.pointer;
  while (referenceBits[pointer] === 1) {
    referenceBits[pointer] = 0;
    pointer = (pointer + 1) % referenceBits.length;
  }
  const victim = pointer;
  return {
    victim,
    pointer: (pointer + 1) % referenceBits.length,
    referenceBits,
    reason: 'Clock: frame ' + (victim + 1) + ' had reference bit 0 after second chances.',
  };
};
export const clock = (frames: number, references: number[], options: ReplacementOptions = {}) =>
  simulate('clock', frames, references, chooseClock, options);
