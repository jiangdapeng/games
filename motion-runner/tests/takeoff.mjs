import assert from 'node:assert/strict';
import {Runner,pace,EFFORT_BOOST,JUMP_CUE,speedFactor} from '../dist/core.js';
import {BodyControls} from '../dist/controls.js';
import {canJump} from '../dist/course.js';

function setup(near=true){
  const g=new Runner(10),c=new BodyControls(g,()=>{});
  g.start();
  let t=0,count=0;
  g.addEventListener('jump',()=>count++);
  const sample=(y=0,{face=y,hip=y,left=y,right=y,dt=55}={})=>{
    const p=[];
    for(const [id,x,offset,d] of [[0,.5,.16,face],[11,.4,.33,left],[12,.6,.33,right],[23,.44,.64,hip],[24,.56,.64,hip]]){
      if(d!==null)p[id]={x,y:offset+d,visibility:1};
    }
    c.engine.frame(p,t+=dt);
  };
  for(let i=0;i<14;i++)sample();
  if(near)g.distance=13;
  return {g,c,sample,count:()=>count};
}
for(const [name,sequence] of [
  ['dip before takeoff',[[.09],[.09],[.035],[-.04],[-.03]]],
  ['single small peak',[[-.016]]],
  ['cropped hips',[[-.016,{hip:null}]]],
  ['cropped face',[[-.016,{face:null}]]],
  ['asymmetric shoulders',[[-.021,{left:-.008,right:-.03}]]],
  ['slow inference after dip',[[.088],[-.022,{dt:180}]]],
  ['only shoulders',[[-.03,{face:null,hip:null}]]]
]){
  const {g,sample,count}=setup();
  for(const args of sequence)sample(...args);
  assert.equal(count(),1,name);
  assert(!g.crouch);
  for(let i=0;i<70;i++)g.update(1/60);
  assert.equal(g.passed,1,name);
  assert.equal(g.hearts,3,name);
}
for(const [name,sequence] of [
  ['squat and stand',[[.095],[.062],[.019],[0],[0],[0]]],
  ['head nod',[[0,{face:-.036}]]],
  ['one shoulder raised',[[0,{left:-.053}]]],
  ['shrug',[[-.038,{face:0,hip:0}]]],
  ['small running bounce',Array.from({length:60},(_,i)=>[.012*Math.sin(i)])],
  ['gradual height change',Array.from({length:32},(_,i)=>[-.001*i])]
]){
  const {sample,count}=setup();
  for(const args of sequence)sample(...args);
  assert.equal(count(),0,name);
}
{
  const {sample,count}=setup(false);sample(-.016);assert.equal(count(),0,'keep normal threshold on clear track');
}
{
  const {g,c,sample,count}=setup();sample(.09);
  c.engine.predict(c.engine.anchor,c.engine.anchorTime+35,0,-.12,true);
  sample(-.03);assert.equal(count(),1,'do not double trigger on worker confirmation');assert(!g.crouch);
}
for(const fps of [30,60,90]){
  for(const timing of [JUMP_CUE,.5,-.28,null]){
    const {g}=setup(false);
    let fired=false;
    while(g.distance<26){
      const eta=(20-g.distance)/g.speed;
      if(timing!==null&&!fired&&eta<=timing)fired=g.jump();
      g.update(1/fps,1);
    }
    assert.equal(g.passed,timing===null?0:1);
    assert.equal(g.hearts,timing===null?2:3);
  }
}
const g=new Runner(17);g.start();g.protected=true;
assert.equal(g.speed,8.45);
let lastBar=0,lastJump=false;
while(g.travel<10000){
  const row=g.next;
  if(row&&!row.air&&row.s>lastBar){
    if(lastBar){
      const seconds=(row.s-lastBar)/((pace(row.s)+EFFORT_BOOST)*speedFactor(row.s*2));
      assert(seconds>=(row.s*2<2000?1.58:1.42)-1e-6);
      if(lastJump&&canJump(row))assert(seconds>=2.08-1e-6);
    }
    lastBar=row.s;lastJump=canJump(row);
  }
  g.update(1/60,1);
}
assert(Math.abs(g.speed-12.7*1.1**4)<.001);
console.log('PASS takeoff, rejection of non-jumps, cue timing, no automatic clears, and spacing at full speed');
{
  const {g,c,count}=setup();
  const p=c.engine.anchor,t=c.engine.anchorTime;
  c.engine.frame(null,t+60);
  assert.equal(c.engine.anchor,p);
  assert.equal(c.engine.anchorTime,t);
  c.engine.predict(p,t+180,.15,-.04,true,true);
  assert.equal(count(),1);
  assert.equal(g.lane,0,'an older frame cannot cause a lane change');
  c.engine.predict(p,t+190,0,.1,true,true);
  assert(!g.crouch,'an older frame cannot start a squat');
  c.reset();
  assert.equal(c.engine.anchor,null);
}
console.log('PASS short tracking gap without affecting steering or squat');
