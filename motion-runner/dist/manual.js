import {actionAt} from './course.js';
// Manual controls use game time, so a pause or a new run cannot leave a
// delayed action behind. A swipe commits once, as soon as its axis is clear.
export function swipeDirection(dx,dy,threshold){
  const x=Math.abs(dx),y=Math.abs(dy);
  if(Math.max(x,y)<threshold)return;
  if(x>1.2*y)return dx<0?'left':'right';
  if(y>1.2*x)return dy<0?'up':'down';
}

export class ManualControls {
  constructor(game){
    this.game=game;
    this.keys=new Set();
    this.reset();
  }
  reset(){
    this.keys.clear();
    this.finger=null;
    this.hand=null;
    this.duckUntil=this.reachUntil=-1;
    this.game.setCrouch(false);
  }
  raise(){
    const g=this.game,o=g.next,eta=(o.s-g.distance)/g.speed;
    g.reach();
    // A tap at the first appearance of the prompt covers this pickup.
    if(o.air&&eta<=1.35)this.reachUntil=g.time+Math.max(0,eta);
  }
  move(action){
    const g=this.game;
    if(action==='left'||action==='right')g.steer(action==='left'?-1:1);
    if(action==='up'){
      this.duckUntil=-1;
      g.setCrouch(false);
      g.jump();
    }
    if(action==='down'){
      const o=g.next,eta=(o.s-g.distance)/g.speed;
      const hold=eta<=1.9&&actionAt(o,g.lane)==='duck'?Math.max(.65,eta+.2):.9;
      this.duckUntil=g.time+hold;
      g.setCrouch(true);
    }
  }
  key(key,down){
    if(!down){this.keys.delete(key);this.tick();return}
    if(this.keys.has(key))return;
    this.keys.add(key);
    if(key==='ArrowUp')this.move('up');
    if(key==='ArrowDown'||key==='KeyS')this.game.setCrouch(true);
    if(key==='ArrowLeft'||key==='KeyA')this.move('left');
    if(key==='ArrowRight'||key==='KeyD')this.move('right');
    if(key==='Space'||key==='KeyE')this.raise();
  }
  tick(){
    const g=this.game;
    g.setCrouch(this.keys.has('ArrowDown')||this.keys.has('KeyS')||g.time<this.duckUntil);
    if(this.hand!==null||this.keys.has('Space')||this.keys.has('KeyE')||g.time<this.reachUntil)g.reach();
  }
  beginSwipe(id,x,y,size){
    if(!this.finger)this.finger={id,x,y,threshold:Math.min(38,Math.max(22,size*.06))};
  }
  swipe(id,x,y){
    const f=this.finger;
    if(f?.id!==id)return;
    const action=swipeDirection(x-f.x,y-f.y,f.threshold);
    if(action){this.finger=null;this.move(action)}
  }
  release(id){
    if(id===this.finger?.id)this.finger=null;
    if(id===this.hand)this.hand=null;
  }
}

export function bindTouch(controls,button,active){
  button.addEventListener('pointerdown',e=>{
    if(!active()||controls.hand!==null)return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    controls.hand=e.pointerId;
    controls.raise();
  });
  button.addEventListener('click',e=>{
    if(active()&&e.detail===0)controls.raise();
  });
  window.addEventListener('pointerdown',e=>{
    if(!active()||e.pointerType==='mouse'||e.target.closest('button,nav,.overlay,aside'))return;
    controls.beginSwipe(e.pointerId,e.clientX,e.clientY,Math.min(innerWidth,innerHeight));
  });
  const move=e=>{
    if(active()&&controls.finger)controls.swipe(e.pointerId,e.clientX,e.clientY);
  };
  window.addEventListener('pointermove',move);
  window.addEventListener('pointerup',e=>{move(e);controls.release(e.pointerId)});
  for(const event of ['pointercancel','lostpointercapture'])
    window.addEventListener(event,e=>controls.release(e.pointerId));
}
