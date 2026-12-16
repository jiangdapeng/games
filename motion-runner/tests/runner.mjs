import assert from 'node:assert/strict';
import {Runner,pace,EFFORT_BOOST} from '../dist/core.js';
import {BodyControls} from '../dist/controls.js';
import {actionAt} from '../dist/course.js';
import {match} from '../dist/flow.js';

const game=new Runner(37);
const controls=new BodyControls(game,()=>{});
let t=0,retries=0;
controls.onRetry=()=>retries++;
function pose(x=0,y=0,lean=0,hip=true,hand=false){
  const p=Array(33).fill(null);
  const set=(id,a,b)=>p[id]={x:a+x,y:b+y,visibility:1};
  set(0,.5+lean,.16);set(11,.4+lean,.33);set(12,.6+lean,.33);
  if(hip){set(23,.44,.64);set(24,.56,.64)}
  if(hand)set(15,.35,.14);
  controls.engine.frame(p,t+=50);
}
game.start();
for(let i=0;i<14;i++)pose();
assert(controls.ready);
pose(0,0,.13);assert.equal(game.lane,0);
pose(.13);assert.equal(game.lane,-1);
pose();assert.equal(game.lane,0);
pose(-.13);assert.equal(game.lane,0,'one continuous move ends in the middle');
for(let i=0;i<5;i++)pose(-.13);
pose(-.26);assert.equal(game.lane,1,'a new move after settling goes one more lane');
pose();pose(0,-.04,0,false);
assert.equal(game.jumpTime,0);
pose();pose();pose();pose(0,.1,0,false);
assert(game.crouch);pose();pose();pose();assert(!game.crouch);
pose(0,0,0,true,true);assert(game.reachUntil>0);
game.status='over';pose(0,.12);pose();pose();pose();assert.equal(retries,1);
controls.reset();game.reset();game.start();
for(let i=0;i<14;i++)pose(0,0,0,false);
pose(.14,0,0,false);assert.equal(game.lane,-1);
const a=Uint8Array.from({length:128*96},(_,i)=>(Math.sin(i*121.6)*71237)&255);
const b=new Uint8Array(a.length);b.set(a.subarray(128*4-3));
assert.deepEqual(match(a,b,.5,.5),{dx:3,dy:-4});
assert.equal(match(new Uint8Array(a.length),b,.5,.5),null);
console.log('Pose, lane separation, feet-free jump/duck, retry and patch tracking passed');

const counts={};let maxObjects=0;
for(let seed=0;seed<12;seed++){
  const g=new Runner(seed);g.start();
  let damage;
  g.addEventListener('hurt',e=>{damage=e.detail.reason});
  g.addEventListener('bonus',e=>{const k=e.detail.object.type;counts[k]=(counts[k]||0)+1});
  g.addEventListener('pass',e=>{const k=e.detail.type;counts[k]=(counts[k]||0)+1});
  let speed=g.speed;
  while(g.travel<10000){
    const o=g.next,eta=(o.s-g.distance)/g.speed;
    if(o.air){g.lane=o.lane;if(eta<.27)g.reach()}
    if(!o.air&&o.safeLane!==g.lane&&eta<.7)g.steer(Math.sign(o.safeLane-g.lane));
    const action=actionAt(o,g.lane);
    g.setCrouch(action==='duck'&&eta<.52);
    if(action==='jump'&&eta<.55&&g.time-g.jumpTime>1.3)g.jump();
    g.update(1/[30,60,90][seed%3],seed%2);
    assert.equal(damage,undefined,'unexpected hit at '+g.travel+' on '+damage);
    assert(g.speed>=speed&&g.speed<=(pace(910)+EFFORT_BOOST)*g.boost);speed=g.speed;
    maxObjects=Math.max(maxObjects,g.objects.length);
  }
  assert(g.shield&&g.multiplier===4&&g.checkpoint===40);
}
assert.equal(Object.keys(counts).length,13);assert(maxObjects<80);
console.log('120 km at double speed, variable frame rates, max objects',maxObjects,counts);
const g=new Runner(2);g.start();
for(let i=0;i<6;i++)g.pass('jump',true);
assert.equal(g.multiplier,3);assert(g.shield);
g.hurt('gate');assert(!g.shield&&g.hearts===3&&g.streak===6);
g.invincible=0;g.hurt('bomb');assert(g.hearts===2&&g.streak===0&&g.multiplier===1);
g.hurt('jump');assert.equal(g.hearts,2);
g.invincible=0;g.protected=true;g.hurt('jump');assert.equal(g.hearts,2);
g.protected=false;g.hurt('duck');g.invincible=0;g.hurt('gate');assert.equal(g.status,'over');
g.reset();g.start();g.objects=[{type:'bomb',s:.1,lane:0,blocked:[0],safeLane:-1}];
g.update(.04);g.steer(-1);g.update(.08);assert.equal(g.hearts,3);assert.equal(g.passed,1);
g.reset();g.start();while(g.status==='playing'&&g.distance<400)g.update(.02);
assert.equal(g.status,'over');console.log('Damage, shield, grace, loss and reset passed');
