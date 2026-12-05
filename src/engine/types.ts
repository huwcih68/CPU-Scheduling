export type Algorithm = 'fcfs'|'sjf'|'srtf'|'rr'|'priority'|'mlq'|'mlfq'|'cfs';
export type QueuePolicy = 'fcfs'|'sjf'|'rr'|'priority';
export interface ProcessInput { pid:string; arrival:number; burst:number; priority:number; queue:number; nice:number; color:string }
export interface QueueConfig { name:string; policy:QueuePolicy; quantum:number; share:number }
export interface SchedulerConfig { algorithm:Algorithm; quantum:number; rrArrivalsFirst:boolean; preferCurrentOnTie:boolean; priorityPreemptive:boolean; lowerPriorityIsHigher:boolean; agingInterval:number; queues:QueueConfig[]; mlqMode:'fixed'|'sharing'; boostInterval:number; targetLatency:number; minGranularity:number; contextSwitch:number }
export type SegmentKind='run'|'idle'|'switch';
export interface Segment { kind:SegmentKind; pid?:string; start:number; end:number; queue?:number; remainingAfter?:number; decision?:string; endReason?:string }
export type EventType='arrival'|'dispatch'|'execution'|'preemption'|'quantum'|'demotion'|'promotion'|'boost'|'completion'|'idle'|'switch';
export interface SchedulingEvent { time:number; type:EventType; pid?:string; message:string; line:number }
export interface ProcessResult extends ProcessInput { firstStart:number; completion:number; turnaround:number; waiting:number; response:number; executed:number; vruntime:number; weight:number }
export interface Metrics { awt:number; atat:number; art:number; utilization:number; throughput:number; elapsed:number; busy:number; idle:number; switchTime:number; switches:number; maxWaiting:number; maxResponse:number }
export interface Snapshot { time:number; running?:string; ready:string[]; incoming:string[]; completed:string[]; remaining:Record<string,number>; queues:Record<string,number>; vruntime:Record<string,number> }
export interface SimulationResult { algorithm:Algorithm; processes:ProcessResult[]; segments:Segment[]; events:SchedulingEvent[]; snapshots:Snapshot[]; metrics:Metrics }
export const ALGORITHMS:Algorithm[]=['fcfs','sjf','srtf','rr','priority','mlq','mlfq','cfs'];
export const LABELS:Record<Algorithm,string>={fcfs:'FCFS',sjf:'SJF',srtf:'SRTF',rr:'Round Robin',priority:'Priority',mlq:'Multilevel Queue',mlfq:'Feedback Queue',cfs:'CFS'};
export const defaultConfig:SchedulerConfig={algorithm:'srtf',quantum:3,rrArrivalsFirst:true,preferCurrentOnTie:true,priorityPreemptive:true,lowerPriorityIsHigher:true,agingInterval:0,queues:[{name:'System',policy:'rr',quantum:2,share:2},{name:'Interactive',policy:'rr',quantum:4,share:2},{name:'Batch',policy:'fcfs',quantum:8,share:1}],mlqMode:'fixed',boostInterval:0,targetLatency:12,minGranularity:1,contextSwitch:0};
