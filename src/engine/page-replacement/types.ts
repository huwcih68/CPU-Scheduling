export type FrequencyScope = 'resident' | 'cumulative';
export type FrequencyTieBreak = 'fifo' | 'lru';
export type ReplacementAlgorithm = 'fifo' | 'lru' | 'optimal' | 'clock' | 'lfu' | 'mfu';
export type ReplacementOptions = { frequencyScope?: FrequencyScope; tieBreak?: FrequencyTieBreak };
export type ReplacementStep = { index:number; page:number; frames:(number|null)[]; hit:boolean; evicted:number|null; loadedFrame:number|null; reason:string; pointer:number; referenceBits:number[]; frequencies:Record<number,number>; recency:number[]; nextUse:(number|null)[]; fifoOrder:number[]; event:'hit'|'load'|'replace' };
export type ReplacementResult = { algorithm:ReplacementAlgorithm; frames:number; references:number[]; steps:ReplacementStep[]; metrics:{faults:number;hits:number;faultRate:number;hitRate:number;replacements:number;totalReferences:number} };
export const ALGORITHM_NAMES:Record<ReplacementAlgorithm,string> = {fifo:'FIFO',lru:'LRU',optimal:'OPT / Optimal',clock:'Clock',lfu:'LFU',mfu:'MFU'};
export function parseReferenceString(value:string):number[]|null {
 const parts=value.trim().split(/[\s,]+/).filter(Boolean); if(!parts.length)return null;
 const values=parts.map(Number); return values.every(n=>Number.isSafeInteger(n)&&n>=0)?values:null;
}
export function parseFrameCount(value:string):number|null { const n=Number(value); return Number.isSafeInteger(n)&&n>=1&&n<=64?n:null; }
