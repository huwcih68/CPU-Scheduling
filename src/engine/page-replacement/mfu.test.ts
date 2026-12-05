import { describe, expect, it } from 'vitest';
import { runReplacement } from './index';

describe('MFU page replacement', () => {
  it('evicts the most frequently used resident page', () => {
    const result = runReplacement('mfu', 2, [1, 2, 2, 3]);
    expect(result.steps.at(-1)).toMatchObject({ evicted: 2, frames: [1, 3] });
    expect(result.metrics).toMatchObject({ faults: 3, hits: 1, replacements: 1 });
  });

  it('breaks equal frequencies by FIFO by default', () => {
    expect(runReplacement('mfu', 2, [1, 2, 2, 1, 3]).steps.at(-1)!.evicted).toBe(1);
  });

  it('supports LRU tie breaking when it differs from FIFO', () => {
    expect(runReplacement('mfu', 2, [1, 2, 2, 1, 3], { tieBreak: 'lru' })
      .steps.at(-1)!.evicted).toBe(2);
  });

  it('resets resident frequency on reload and preserves cumulative history', () => {
    const references = [1, 1, 1, 2, 3, 1, 4];
    expect(runReplacement('mfu', 2, references).steps.at(-1)!.evicted).toBe(3);
    expect(runReplacement('mfu', 2, references, { frequencyScope: 'cumulative' })
      .steps.at(-1)!.evicted).toBe(1);
  });
});
