import type {SchedulingEvent,EventType} from './types';
export function logEvent(events:SchedulingEvent[],time:number,type:EventType,message:string,pid?:string,line=0){events.push({time,type,message,pid,line});}
