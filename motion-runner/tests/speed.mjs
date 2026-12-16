import assert from 'node:assert/strict';
import {Runner,speedFactor} from '../dist/core.js';

const runners=[1,1.5,2].map(rate=>{
  const g=new Runner(12);
  assert.equal(g.velocity,16.9);
  g.setRate(rate);g.start();g.protected=true;
  return g;
});
// Identical motion clocks until the first runner reaches a milestone.
while(runners[2].travel<1999){
  for(const g of runners){
    const o=g.next;
    if(o.type==='jump'&&(o.s-g.distance)/g.speed<.55)g.jump();
    g.update(1/60,Number(Math.floor(g.time/5)%2===0));
    const slow=runners[0];
    assert(Math.abs(g.travel-slow.travel*g.rate)<1e-7);
    assert.equal(g.velocity,slow.speed*g.rate);
    // Identical opening, then different obstacles unlock by actual mileage.
    if(slow.distance<120){
      assert.equal(g.next.type,slow.next.type);
      assert.equal(g.jumpHeight,slow.jumpHeight);
      assert(Math.abs(g.depth(g.next)/g.velocity-slow.depth(slow.next)/slow.velocity)<1e-7);
    }
    const marker={s:slow.distance+15};
    assert(Math.abs(g.depth(marker)/g.velocity-15/slow.speed)<1e-7);
    assert.equal(g.checkpoint,Math.floor(g.travel/250));
  }
}
const g=runners[2];
for(const rate of [1,1.5,2]){
  g.setRate(rate);
  for(let i=0;i<100;i++){
    const before=g.travel;
    g.update(1/60);
    assert(g.travel>before&&g.travel-before<=25.4*g.boost/60+1e-8);
  }
  assert.equal(g.rate,rate);
}
const close=(a,b)=>assert(Math.abs(a-b)<.001,a+' vs '+b);
for(const rate of [1,1.5,2]){
  const run=new Runner(12);
  run.setRate(rate);run.start();run.protected=true;
  const advance=meters=>{
    while(run.travel<meters){
      const v=run.velocity;
      run.update(1/60);
      assert(run.velocity>=v-1e-8&&run.velocity-v<.06);
      assert.equal(run.checkpoint,Math.floor(run.travel/250));
    }
  };
  for(let i=1;i<=4;i++){
    const start=i*2000;
    advance(start);
    const v=run.velocity;
    close(v,11.85*rate*1.1**(i-1));
    advance(start+60);
    assert(run.velocity>v*1.025&&run.velocity<v*1.055);
    advance(start+200);
    close(run.velocity,v*1.1);
  }
  advance(12000);
  close(run.velocity,11.85*rate*1.1**4);
  run.reset();assert.equal(run.boost,1);assert.equal(run.velocity,8.45*rate);
}
assert.equal(speedFactor(1999),1);
close(speedFactor(1000000),1.1**4);
while(g.travel<2200)g.update(1/60);
close(g.boost,1.1);
for(const rate of [1,1.5,2]){
  g.setRate(rate);
  for(let i=0;i<100;i++)g.update(1/60);
  close(g.velocity,11.85*rate*1.1);
}
console.log('PASS 1/1.5/2×, live switching, four smooth 10% increases every 2 km, cap and restart');
