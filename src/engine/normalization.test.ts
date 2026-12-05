import {describe,expect,it} from 'vitest';
import {normalizeConfig,normalizeProcesses} from './normalization';
import {validateDetailed} from './validation';
import {defaultConfig} from './types';

describe('untrusted imported and stored input',()=>{
 it('falls back to a safe config shape without hiding invalid numbers',()=>{
  const config=normalizeConfig({algorithm:'rr',quantum:'0',queues:null});
  expect(config.queues).toHaveLength(defaultConfig.queues.length);
  expect(validateDetailed(normalizeProcesses([{pid:'P1',arrival:0,burst:1}]),config).some(issue=>issue.field==='quantum')).toBe(true);
 });
 it('normalizes optional process fields and flags malformed required fields',()=>{
  const processes=normalizeProcesses([{pid:'P1',arrival:'2',burst:'3'}, {pid:'P2',arrival:'bad',burst:2}]);
  expect(processes[0]).toMatchObject({pid:'P1',arrival:2,burst:3,nice:0,queue:0});
  expect(validateDetailed(processes,defaultConfig).some(issue=>issue.row===1&&issue.field==='arrival')).toBe(true);
 });
 it('rejects arbitrary non-array data as an empty dataset',()=>{
  expect(normalizeProcesses({processes:[]})).toEqual([]);
  expect(validateDetailed([],defaultConfig)[0].field).toBe('processes');
 });
});
