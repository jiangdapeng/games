import assert from 'node:assert/strict';
import {Runner,seeded} from '../dist/core.js';
import {Course,actionAt,unlocks} from '../dist/course.js';
import {ManualControls} from '../dist/manual.js';
import {crabLane} from '../dist/coast-obstacles.js';

const combos=new Set(),forks=new Set(),lanes=[-1,0,1];
for(let seed=0;seed<80;seed++){
  const course=new Course(seeded(seed));
  let previous=null,lastCombo=null;
  for(let n=0;n<320;n++){
    const meters=n*45;
    const o=course.next(n,meters);
    assert.notEqual(o.type,previous);
    previous=o.type;
    assert(Math.abs(o.lane-o.safeLane)<=1);
    assert.notEqual(actionAt(o,o.safeLane),'move');
    for(const [m,t] of unlocks){
      if(meters<m)assert.notEqual(o.type,t);
      if(meters>=m&&meters<m+45)assert.equal(o.type,t);
    }
    if(course.lastCombo!==lastCombo){
      lastCombo=course.lastCombo;
      assert(meters>=lastCombo[0]);
      combos.add(lastCombo.join());
    }
    if(o.type==='crab'){
      assert.equal(crabLane(o,28,1),o.from);
      assert.equal(crabLane(o,15,1),o.lane);
      assert.equal(crabLane(o,0,1.4641),o.lane);
      assert.equal(actionAt(o,o.lane),'move');
    }
    if(o.type==='fork'){
      assert.deepEqual(lanes.map(l=>actionAt(o,l)).sort(),['duck','hold','jump']);
      forks.add(o.cells.join());
    }
    if(o.type==='split')assert.deepEqual(new Set(o.cells),new Set(['drone','buoy']));
  }
}
assert.equal(combos.size,12);
assert.equal(forks.size,6);

function challenge(cells,lane,swipe){
  const g=new Runner(5),manual=new ManualControls(g);
  g.start();g.lane=g.lanePosition=lane;
  g.objects=[{s:12,type:'fork',lane:0,safeLane:0,cells}];
  assert.equal(g.jumpPrompt,cells[lane+1]==='buoy');
  if(swipe)manual.move(swipe);
  for(let f=0;f<120;f++){manual.tick();g.update(1/60)}
  assert.equal(g.passed+3-g.hearts,1);
  return g.passed;
}
const fork=['buoy','drone',null];
assert.equal(challenge(fork,-1,'up'),1);
assert.equal(challenge(fork,-1,'down'),0);
assert.equal(challenge(fork,0,'down'),1);
assert.equal(challenge(fork,0,'up'),0);
assert.equal(challenge(fork,1),1);
assert.equal(challenge(fork,0,'right'),1);
assert.equal(challenge(['cargo','cargo',null],0,'up'),0);
assert.equal(challenge([null,'crab',null],0,'left'),1);
assert.equal(challenge([null,'crab',null],0),0);
for(const rate of [1,1.5,2]){
  const g=new Runner(27);g.setRate(rate);g.start();g.protected=true;
  const first=new Map();
  while(g.travel<3500){
    const o=g.next;
    if(!o.air&&!first.has(o.type))first.set(o.type,g.travel+g.depth(o));
    g.update(.05);
  }
  for(const [m,t] of unlocks)assert(first.get(t)>=m&&first.get(t)<m+170,t+' at '+first.get(t));
  g.reset();assert.equal(g.course.unlocked,0);
}
console.log('PASS 12 combinations, 6 fork layouts, per-lane collisions, progressive unlocks and restart');
