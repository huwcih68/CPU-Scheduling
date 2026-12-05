import {schedule} from './scheduler';import type {ProcessInput,SchedulerConfig} from './types';export const sjf=(p:ProcessInput[],c:SchedulerConfig)=>schedule(p,{...c,algorithm:'sjf'});
