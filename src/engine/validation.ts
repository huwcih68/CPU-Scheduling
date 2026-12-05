import type {ProcessInput,SchedulerConfig} from './types';

export interface ValidationIssue { row?:number; field:string; message:string; queue?:number }
const validPositive=(n:number)=>Number.isFinite(n)&&n>0;

export function validateDetailed(processes:ProcessInput[],config:SchedulerConfig):ValidationIssue[]{
 const issues:ValidationIssue[]=[];
 const add=(field:string,message:string,row?:number,queue?:number)=>issues.push({field,message,row,queue});
 if(!processes.length)add('processes','Cần ít nhất một tiến trình.');
 if(processes.length>100)add('processes','Tối đa 100 tiến trình.');
 const ids=new Set<string>();
 processes.forEach((p,row)=>{
  const pid=typeof p.pid==='string'?p.pid.trim():'';
  if(!pid)add('pid',`Dòng ${row+1}: PID không được trống.`,row);
  else if(ids.has(pid))add('pid',`Dòng ${row+1}: PID bị trùng.`,row);
  ids.add(pid);
  if(!Number.isFinite(p.arrival)||p.arrival<0||p.arrival>1_000_000)add('arrival',`${pid||`Dòng ${row+1}`}: AT phải từ 0 đến 1.000.000.`,row);
  if(!validPositive(p.burst)||p.burst>1_000_000)add('burst',`${pid||`Dòng ${row+1}`}: BT phải > 0 và ≤ 1.000.000.`,row);
  if((config.algorithm==='priority'||config.algorithm==='mlq')&&!Number.isFinite(p.priority))add('priority',`${pid}: Priority không hợp lệ.`,row);
  if(config.algorithm==='mlq'&&(!Number.isInteger(p.queue)||p.queue<0||p.queue>=config.queues.length))add('queue',`${pid}: Queue vượt giới hạn.`,row);
  if(config.algorithm==='cfs'&&(!Number.isInteger(p.nice)||p.nice< -20||p.nice>19))add('nice',`${pid}: Nice phải từ -20 đến 19.`,row);
 });
 if(config.algorithm==='rr'&&!validPositive(config.quantum))add('quantum','Time Quantum phải > 0.');
 if(!Number.isFinite(config.contextSwitch)||config.contextSwitch<0)add('contextSwitch','Context Switch Overhead phải ≥ 0.');
 if(!Array.isArray(config.queues)||config.queues.length<1||config.queues.length>8)add('queues','Cần 1–8 hàng đợi.');
 if(config.algorithm==='mlq'||config.algorithm==='mlfq')config.queues?.forEach((q,queue)=>{
  if(!validPositive(q.quantum))add('queueQuantum',`Q${queue+1}: Quantum phải > 0.`,undefined,queue);
  if(config.algorithm==='mlq'&&!validPositive(q.share))add('queueShare',`Q${queue+1}: Share phải > 0.`,undefined,queue);
 });
 if(config.algorithm==='cfs'){
  if(!validPositive(config.targetLatency))add('targetLatency','Target Latency phải > 0.');
  if(!validPositive(config.minGranularity))add('minGranularity','Minimum Granularity phải > 0.');
 }
 if(config.algorithm==='priority'&&(!Number.isFinite(config.agingInterval)||config.agingInterval<0))add('agingInterval','Aging phải ≥ 0.');
 if(config.algorithm==='mlfq'&&(!Number.isFinite(config.boostInterval)||config.boostInterval<0))add('boostInterval','Priority Boost phải ≥ 0.');
 return issues;
}

export function validate(processes:ProcessInput[],config:SchedulerConfig):string[]{return validateDetailed(processes,config).map(issue=>issue.message)}
