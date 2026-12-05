import {schedule} from './scheduler';import type {ProcessInput,SchedulerConfig} from './types';export const cfs=(p:ProcessInput[],c:SchedulerConfig)=>schedule(p,{...c,algorithm:'cfs'});
