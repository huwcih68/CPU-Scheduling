import {ALGORITHMS,defaultConfig} from './types';
import type {ProcessInput,QueueConfig,SchedulerConfig} from './types';

const number=(value:unknown)=>value===undefined||value===null||value===''?NaN:Number(value);
const record=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const queuePolicies=['fcfs','sjf','rr','priority'] as const;

export function normalizeProcesses(value:unknown):ProcessInput[]{
 if(!Array.isArray(value))return [];
 return value.map((entry,index)=>{const p=record(entry);return {
  pid:String(p.pid??''),arrival:number(p.arrival),burst:number(p.burst),
  priority:p.priority===undefined?index+1:number(p.priority),
  queue:p.queue===undefined?0:number(p.queue),nice:p.nice===undefined?0:number(p.nice),
  color:typeof p.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(p.color)?p.color:'#818cf8'
 }});
}

export function normalizeConfig(value:unknown):SchedulerConfig{
 const raw=record(value),fallback=defaultConfig;
 const queues=Array.isArray(raw.queues)&&raw.queues.length>0?raw.queues.map((entry,index)=>{
  const q=record(entry),base=fallback.queues[index]??{name:`Queue ${index+1}`,policy:'rr',quantum:2,share:1};
  return {name:typeof q.name==='string'?q.name:base.name,
   policy:queuePolicies.includes(q.policy as QueueConfig['policy'])?q.policy as QueueConfig['policy']:base.policy,
   quantum:q.quantum===undefined?base.quantum:number(q.quantum),share:q.share===undefined?base.share:number(q.share)};
 }):fallback.queues.map(q=>({...q}));
 return {algorithm:ALGORITHMS.includes(raw.algorithm as SchedulerConfig['algorithm'])?raw.algorithm as SchedulerConfig['algorithm']:fallback.algorithm,
  quantum:raw.quantum===undefined?fallback.quantum:number(raw.quantum),
  rrArrivalsFirst:typeof raw.rrArrivalsFirst==='boolean'?raw.rrArrivalsFirst:fallback.rrArrivalsFirst,
  preferCurrentOnTie:typeof raw.preferCurrentOnTie==='boolean'?raw.preferCurrentOnTie:fallback.preferCurrentOnTie,
  priorityPreemptive:typeof raw.priorityPreemptive==='boolean'?raw.priorityPreemptive:fallback.priorityPreemptive,
  lowerPriorityIsHigher:typeof raw.lowerPriorityIsHigher==='boolean'?raw.lowerPriorityIsHigher:fallback.lowerPriorityIsHigher,
  agingInterval:raw.agingInterval===undefined?fallback.agingInterval:number(raw.agingInterval),queues,
  mlqMode:raw.mlqMode==='sharing'?'sharing':'fixed',
  boostInterval:raw.boostInterval===undefined?fallback.boostInterval:number(raw.boostInterval),
  targetLatency:raw.targetLatency===undefined?fallback.targetLatency:number(raw.targetLatency),
  minGranularity:raw.minGranularity===undefined?fallback.minGranularity:number(raw.minGranularity),
  contextSwitch:raw.contextSwitch===undefined?fallback.contextSwitch:number(raw.contextSwitch)};
}
