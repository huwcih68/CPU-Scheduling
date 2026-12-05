import {schedule} from './scheduler';import type {ProcessInput,SchedulerConfig} from './types';export const multilevelQueue=(p:ProcessInput[],c:SchedulerConfig)=>schedule(p,{...c,algorithm:'mlq'});
