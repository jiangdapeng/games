import assert from 'node:assert/strict';
import {Runner} from '../dist/core.js';
import {BodyControls} from '../dist/controls.js';

const g=new Runner(101),c=new BodyControls(g,()=>{});
let t=0,paused=false,hits=[];
const steer=g.steer.bind(g);
g.steer=step=>{assert.equal(Math.abs(step),1);hits.push(step);steer(step)};
c.canPlay=()=>!paused&&g.status==='playing';
function pose(x,dt=50,hips=true,tilt=0){
  const p=[];
  const point=(id,cx,y)=>p[id]={x:cx-x+(id<20?tilt:0),y,visibility:1};
  point(0,.5,.16);point(11,.4,.33);point(12,.6,.33);
  if(hips){point(23,.43,.65);point(24,.57,.65)}
  c.engine.frame(p,t+=dt);
}
function setup(lane,hips=true){
  c.reset();g.reset();g.start();g.lane=lane;
  for(let i=0;i<16;i++)pose(0,50,hips);
  assert.equal(g.lane,lane);hits=[];
}
for(const sign of [-1,1]){
  for(const hips of [true,false]){
    for(const dt of [16,33,55,85,120]){
      for(const duration of [1,180,450,940]){
        setup(-sign,hips);
        const steps=Math.ceil(duration/dt);
        for(let i=1;i<=steps;i++)pose(sign*.234*i/steps,dt,hips);
        for(let i=0;i<40;i++)pose(sign*.234+.004*Math.sin(i),dt,hips);
        assert.deepEqual(hits,[sign],'continuous travel and holding must never repeat');
        assert.equal(g.lane,0);
        for(let i=0;i<6;i++)pose(sign*.368,dt,hips);
        assert.equal(g.lane,sign);
        assert.deepEqual(hits,[sign,sign]);
      }
    }
  }
  setup(sign);
  pose(sign*.17);pose(sign*.25);
  assert.equal(g.lane,sign,'an outward step at the edge is consumed');
  pose(-sign*.065);
  assert.equal(g.lane,0,'one reversal returns to the middle');
  assert.deepEqual(hits,[sign,-sign]);

  setup(-sign);
  const predict=()=>c.engine.predict(c.engine.anchor,t+15,-sign*.057,0,true);
  pose(sign*.061);predict();predict();
  assert.equal(g.lane,0,'fast path reacts before the next pose');
  pose(sign*.13);pose(sign*.22);predict();
  assert.deepEqual(hits,[sign],'confirmed pose must not duplicate a fast step');
  pose(sign*.23,50,false);pose(sign*.35,50,false);
  assert.equal(g.lane,0,'changing body landmarks does not unlock the same step');
}
setup(0);
for(let i=0;i<40;i++)pose(.035*Math.sin(i),50,true,.14*Math.cos(i));
assert.deepEqual(hits,[],'jitter and lean');
pose(.22,460);assert.equal(g.lane,0,'lost tracking rebases in place');
paused=true;pose(-.15);paused=false;c.resetLaneInput();pose(-.15);
assert.equal(g.lane,0,'pause must not queue a step');
pose(-.29);assert.equal(g.lane,-1);
g.reset();g.start();c.resetLaneInput();pose(-.29);
assert.equal(g.lane,0,'restart keeps the new run in the middle');
console.log('PASS signed steps, large swipes, sustained motion, boundary, reversal, fast/pose deduplication and reset');
