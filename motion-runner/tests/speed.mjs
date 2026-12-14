import assert from 'node:assert/strict';
import {Runner} from '../dist/core.js';

const runners=[1,1.5,2].map(rate=>{
  const g=new Runner(12);
  assert.equal(g.velocity,16.9);
  g.setRate(rate);g.start();g.protected=true;
  return g;
});
for(let f=0;f<7200;f++){
  for(const g of runners){
    const o=g.next;
    if(o.type==='jump'&&(o.s-g.distance)/g.speed<.55)g.jump();
    g.update(1/60,Number(f%600<300));
    const slow=runners[0];
    assert(Math.abs(g.travel-slow.travel*g.rate)<1e-7);
    assert.equal(g.velocity,slow.speed*g.rate);
    assert.equal(g.next.type,slow.next.type);
    assert.equal(g.jumpHeight,slow.jumpHeight);
    assert(Math.abs(g.depth(g.next)/g.velocity-slow.depth(slow.next)/slow.velocity)<1e-7);
    assert.equal(g.checkpoint,Math.floor(g.travel/250));
  }
}
const g=runners[2];
for(const rate of [1,1.5,2]){
  g.setRate(rate);
  for(let i=0;i<100;i++){
    const before=g.travel;
    g.update(1/60);
    assert(g.travel>before&&g.travel-before<=25.4/60+1e-8);
  }
  assert.equal(g.rate,rate);
}
console.log('PASS 1/1.5/2x world motion, stable gesture windows and live switch');
