import type {Segment} from './types';
export function assertTimeline(segments:Segment[],totalBurst:number){let cursor=0,busy=0;for(const s of segments){if(Math.abs(s.start-cursor)>1e-7||s.end<=s.start)throw Error('Timeline không liên tục hoặc chồng lấn.');cursor=s.end;if(s.kind==='run')busy+=s.end-s.start;}if(Math.abs(busy-totalBurst)>1e-6)throw Error('CPU burst không được bảo toàn.');}
