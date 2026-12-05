import type {ProcessInput,SchedulerConfig,Segment,Snapshot,SchedulingEvent} from './types';

const EPS=1e-8;

export function snapshotAt(time:number,processes:ProcessInput[],segments:Segment[],events:SchedulingEvent[]=[],config?:SchedulerConfig):Snapshot {
 const remaining:Record<string,number>={},queues:Record<string,number>={},vruntime:Record<string,number>={},order:Record<string,number>={};
 let running:string|undefined,seq=0;
 for(const p of processes){remaining[p.pid]=p.burst;queues[p.pid]=p.queue;vruntime[p.pid]=0;order[p.pid]=p.arrival*1000+seq++;}
 for(const s of segments){
  if(s.start>time)break;
  if(s.kind==='run'&&s.pid){
   const d=Math.max(0,Math.min(time,s.end)-s.start);
   remaining[s.pid]-=d;
   vruntime[s.pid]+=d*Math.pow(1.25,processes.find(p=>p.pid===s.pid)!.nice);
   if(s.queue!==undefined)queues[s.pid]=s.queue;
   if(time>=s.start&&time<s.end)running=s.pid;
  }
 }
 for(const e of events){
  if(e.time>time+EPS)break;
  if(e.pid&&(e.type==='arrival'||e.type==='quantum'))order[e.pid]=seq++;
  if(e.pid&&e.type==='demotion'){
   const match=e.message.match(/Q(\d+)\.$/);
   if(match)queues[e.pid]=Number(match[1])-1;
  }
  if(e.pid&&e.type==='promotion')queues[e.pid]=0;
  if(e.type==='boost')processes.filter(p=>p.arrival<=e.time&&remaining[p.pid]>0).forEach(p=>{queues[p.pid]=0;order[p.pid]=seq++});
 }
 // Floating-point completion must not occupy both CPU and Completed.
 if(running&&remaining[running]<=EPS)running=undefined;
 const ready=processes.filter(p=>p.arrival<=time&&remaining[p.pid]>EPS&&p.pid!==running);
 const policy=(p:ProcessInput)=>config?.algorithm==='mlq'?config.queues[queues[p.pid]]?.policy:config?.algorithm;
 const priority=(p:ProcessInput)=>{
  if(!config)return p.priority;
  const executed=p.burst-remaining[p.pid];
  const age=config.agingInterval>0?Math.floor(Math.max(0,time-p.arrival-executed)/config.agingInterval):0;
  return (config.lowerPriorityIsHigher?p.priority:-p.priority)-age;
 };
 ready.sort((a,b)=>{
  if(config?.algorithm==='mlq'||config?.algorithm==='mlfq'){
   const level=queues[a.pid]-queues[b.pid];
   if(level)return level;
  }
  const mode=policy(a);
  let rank=0;
  if(mode==='sjf')rank=a.burst-b.burst;
  else if(mode==='srtf')rank=remaining[a.pid]-remaining[b.pid];
  else if(mode==='priority')rank=priority(a)-priority(b);
  else if(mode==='cfs')rank=vruntime[a.pid]-vruntime[b.pid];
  else rank=order[a.pid]-order[b.pid];
  return rank||a.arrival-b.arrival||processes.indexOf(a)-processes.indexOf(b);
 });
 return {time,running,ready:ready.map(p=>p.pid),incoming:processes.filter(p=>p.arrival>time).map(p=>p.pid),completed:processes.filter(p=>p.arrival<=time&&remaining[p.pid]<=EPS).map(p=>p.pid),remaining,queues,vruntime};
}

export function buildSnapshots(processes:ProcessInput[],segments:Segment[],events:SchedulingEvent[],config?:SchedulerConfig):Snapshot[]{
 const times=[0,...new Set([...segments.flatMap(s=>[s.start,s.end]),...events.map(e=>e.time)])].sort((a,b)=>a-b);
 return times.map(time=>snapshotAt(time,processes,segments,events,config));
}
