import {schedule} from './scheduler';import type {ProcessInput,SchedulerConfig} from './types';export const priority=(p:ProcessInput[],c:SchedulerConfig)=>schedule(p,{...c,algorithm:'priority'});
