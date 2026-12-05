import {fifo} from './fifo';import {lru} from './lru';import {optimal} from './optimal';import {clock} from './clock';import {lfu} from './lfu';import {mfu} from './mfu';
import type {ReplacementAlgorithm,ReplacementOptions} from './types';export * from './types';
export const runReplacement=(algorithm:ReplacementAlgorithm,frames:number,references:number[],options:ReplacementOptions={})=>({fifo,lru,optimal,clock,lfu,mfu}[algorithm])(frames,references,options);
export const compareReplacement=(frames:number,references:number[],options:ReplacementOptions={})=>(['fifo','lru','optimal','clock','lfu','mfu'] as const).map(a=>runReplacement(a,frames,references,options));
