import {schedule} from './scheduler';import type {ProcessInput,SchedulerConfig} from './types';export const fcfs=(p:ProcessInput[],c:SchedulerConfig)=>schedule(p,{...c,algorithm:'fcfs'});
