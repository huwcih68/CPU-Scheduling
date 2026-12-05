import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
registerHooks({resolve(specifier,context,nextResolve){return nextResolve(specifier.startsWith('./')&&!/\.[cm]?[jt]s$/.test(specifier)?`${specifier}.ts`:specifier,context)}});
const {schedule}=await import('../src/engine/scheduler.ts');
const {snapshotAt}=await import('../src/engine/simulation.ts');
const {defaultConfig,ALGORITHMS}=await import('../src/engine/types.ts');
const {scenarios}=await import('../src/data.ts');
const rows=(items)=>items.map(([pid,arrival,burst,priority=1,queue=0,nice=0],i)=>({pid,arrival,burst,priority,queue,nice,color:`#${(i+1).toString(16).padStart(6,'0')}`}));
const run=(algorithm,items,extra={})=>schedule(rows(items),{...defaultConfig,...extra,algorithm});
assert.deepEqual(run('sjf',[['P1',0,7],['P2',1,4],['P3',2,1]]).processes.map(p=>p.completion),[7,12,8]);
assert.deepEqual(run('srtf',[['P1',0,8],['P2',1,4],['P3',2,2]]).processes.map(p=>p.completion),[14,7,4]);
assert.deepEqual(run('rr',[['P1',0,4],['P2',2,2]],{quantum:2}).segments.filter(s=>s.kind==='run').map(s=>s.pid),['P1','P2','P1']);
assert.deepEqual(run('rr',[['P1',0,4],['P2',2,2]],{quantum:2,rrArrivalsFirst:false}).segments.filter(s=>s.kind==='run').map(s=>s.pid),['P1','P1','P2']);
assert.deepEqual(run('priority',[['P1',0,4,3],['P2',1,2,1],['P3',2,1,1]]).processes.map(p=>p.completion),[7,3,4]);
const mlq=rows([['P1',0,5,1,1],['P2',1,2,1,0]]);assert.deepEqual(schedule(mlq,{...defaultConfig,algorithm:'mlq'}).processes.map(p=>p.completion),[7,3]);
const overhead=run('rr',[['P1',0,2],['P2',0,2]],{quantum:1,contextSwitch:.5});assert.equal(overhead.metrics.busy,4);assert.equal(overhead.metrics.switchTime,1.5);assert.equal(overhead.metrics.elapsed,5.5);
const timeline=run('srtf',[['P1',0,5],['P2',1,1]]);const atTwo=snapshotAt(2,rows([['P1',0,5],['P2',1,1]]),timeline.segments,timeline.events);const atZero=snapshotAt(0,rows([['P1',0,5],['P2',1,1]]),timeline.segments,timeline.events);assert.equal(atTwo.completed[0],'P2');assert.equal(atZero.running,'P1');assert.equal(atZero.remaining.P1,5);
assert.equal(run('fcfs',[['P1',3,2],['P2',9,3]]).metrics.idle,7);
assert(run('mlfq',[['P1',0,8]],{boostInterval:5}).events.some(e=>e.type==='boost'));
assert.equal(run('mlfq',[['P1',100,2]],{boostInterval:1}).processes[0].completion,102);
for(const algorithm of ALGORITHMS){assert.equal(run(algorithm,[['P1',0,3]]).processes[0].completion,3)}
assert.throws(()=>run('fcfs',[['P1',0,0]]));
for(const algorithm of ALGORITHMS){const result=run(algorithm,[['P1',0,4],['P2',1,3],['P3',2,2]]);assert.equal(result.metrics.busy,9);assert(result.processes.every(p=>p.waiting>=0&&p.executed===p.burst));}
for(let seed=1;seed<=40;seed++){const items=Array.from({length:5},(_,i)=>[`P${i+1}`,Math.floor((seed*i*7)%9),1+((seed+i*3)%7),1+((seed+i)%4),i%3,(i%3-1)*5]);for(const algorithm of ALGORITHMS){const result=run(algorithm,items,{quantum:1+(seed%5),boostInterval:seed%3===0?6:0,agingInterval:seed%4===0?2:0,contextSwitch:seed%5===0?.5:0});const total=items.reduce((sum,row)=>sum+row[2],0);assert(Math.abs(result.metrics.busy-total)<1e-7);assert(result.processes.every(p=>p.remaining===undefined&&p.waiting>=-1e-7&&p.response>=0));}}
for(const s of scenarios){const r=schedule(s.processes,{...defaultConfig,...s.config,algorithm:s.algorithm});assert(Math.abs(r.metrics.busy-s.processes.reduce((sum,p)=>sum+p.burst,0))<1e-7,s.title)}
const large=Array.from({length:100},(_,i)=>[`P${i+1}`,i%11,1+i%5]);for(const algorithm of ALGORITHMS){assert.equal(run(algorithm,large).metrics.busy,300)}
console.log('Smoke tests passed: 8 algorithms, manual outcomes, overhead, idle, boost and invariants.');
