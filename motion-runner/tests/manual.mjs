import assert from 'node:assert/strict';
import {ManualControls,swipeDirection} from '../dist/manual.js';
import {Runner} from '../dist/core.js';

const g=new Runner(123),controls=new ManualControls(g);
function start(){
  controls.reset();g.reset();g.start();
}
function advance(frames){
  for(let i=0;i<frames;i++){controls.tick();g.update(1/60)}
}
start();
controls.key('Space',true);
assert.equal(g.jumpHeight,0);
assert(g.reachUntil>0&&g.jumpTime<0);
advance(45);
assert(g.reachUntil>g.time);
controls.key('Space',false);
controls.key('ArrowDown',true);assert(g.crouch);
controls.key('ArrowDown',false);assert(!g.crouch);
controls.key('ArrowUp',true);advance(3);assert(g.jumpHeight>0);
controls.key('ArrowLeft',true);assert.equal(g.lane,-1);
controls.key('ArrowRight',true);assert.equal(g.lane,0);
controls.key('ArrowRight',true);assert.equal(g.lane,0);

start();
assert.equal(swipeDirection(20,19,25),undefined);
assert.equal(swipeDirection(40,41,25),undefined);
controls.beginSwipe(1,150,130,390);
controls.swipe(1,105,126);assert.equal(g.lane,-1);
controls.release(1);
controls.beginSwipe(2,150,130,390);
controls.swipe(2,190,140);controls.swipe(2,255,132);assert.equal(g.lane,0);
controls.beginSwipe(3,150,130,390);
controls.release(3);controls.swipe(3,270,134);assert.equal(g.lane,0);
g.objects=[{type:'duck',s:g.speed*1.8}];
controls.beginSwipe(4,150,130,390);
controls.swipe(4,152,170);assert(g.crouch);
advance(130);assert.equal(g.passed,1);assert(!g.crouch);
controls.move('down');controls.move('up');advance(2);
assert(!g.crouch&&g.jumpHeight>0);
start();
g.objects=[{type:'chest',lane:0,air:true,s:g.speed*1.26}];
controls.raise();advance(90);assert.equal(g.bonusCount,1);
controls.hand=5;controls.move('down');controls.reset();
assert(!g.crouch&&controls.hand===null&&controls.keys.size===0);
console.log('PASS arrows, Space, swipe direction, cancellation, one lane per swipe, automatic duck and tap to collect');
