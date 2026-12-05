import {describe,it,expect} from 'vitest';
import {compareReplacement,runReplacement} from './index';
import type {ReplacementAlgorithm} from './types';
const sample=[7,0,1,2,0,3,0,4,2,3,0,3,2];
const algorithms:ReplacementAlgorithm[]=['fifo','lru','optimal','clock','lfu','mfu'];
describe('page replacement engine',()=>{
 it.each(algorithms)('%s returns a full state trace and consistent metrics',algorithm=>{
  const result=runReplacement(algorithm,3,sample);
  expect(result.steps).toHaveLength(sample.length);
  expect(result.metrics.faults+result.metrics.hits).toBe(sample.length);
  expect(result.metrics.replacements).toBe(result.steps.filter(s=>s.evicted!==null).length);
  expect(result.steps.every(s=>s.frames.length===3)).toBe(true);
 });
 it('loads free frames without counting replacements',()=>{
  const r=runReplacement('fifo',3,[4,4,4]);
  expect(r.steps[0].frames).toEqual([4,null,null]); expect(r.metrics).toMatchObject({faults:1,hits:2,replacements:0});
 });
 it('handles a single frame and repeated references',()=>{
  expect(runReplacement('lru',1,[2,2,3,3]).steps.map(s=>s.hit)).toEqual([false,true,false,true]);
 });
 it('supports more frames than distinct pages',()=>{
  expect(runReplacement('optimal',6,[1,2,1,2]).metrics.replacements).toBe(0);
 });
 it('wraps the clock pointer around the ring',()=>{
  const steps=runReplacement('clock',2,[1,2,1,3,4]).steps;
  expect(steps[3].frames).toEqual([3,2]); expect(steps[4].frames).toEqual([3,4]); expect(steps[4].pointer).toBe(0);
 });
 it('uses resident counts and FIFO on a frequency tie by default',()=>{
  const step=runReplacement('lfu',2,[1,2,1,2,3]).steps.at(-1)!;
  expect(step.evicted).toBe(1);
 });
 it('supports alternate LRU tie breaking and cumulative counts',()=>{
  const resident=runReplacement('lfu',2,[1,2,1,2,3],{tieBreak:'lru'}).steps.at(-1)!;
  expect(resident.evicted).toBe(1);
  expect(runReplacement('mfu',2,[1,2,1,2,3],{frequencyScope:'cumulative'}).steps.at(-1)!.evicted).toBe(1);
 });
 it('exhibits Belady anomaly with FIFO',()=>{
  const refs=[1,2,3,4,1,2,5,1,2,3,4,5];
  expect(runReplacement('fifo',3,refs).metrics.faults).toBe(9);
  expect(runReplacement('fifo',4,refs).metrics.faults).toBe(10);
 });
 it('compares all six algorithms with shared references',()=>expect(compareReplacement(3,sample)).toHaveLength(6));
 it('rejects invalid frames and page values',()=>{
  expect(()=>runReplacement('fifo',0,[1])).toThrow();
  expect(()=>runReplacement('lru',1,[-1])).toThrow();
 });
});
