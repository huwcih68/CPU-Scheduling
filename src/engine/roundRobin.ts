import {schedule} from './scheduler';import type {ProcessInput,SchedulerConfig} from './types';export const roundRobin=(p:ProcessInput[],c:SchedulerConfig)=>schedule(p,{...c,algorithm:'rr'});
