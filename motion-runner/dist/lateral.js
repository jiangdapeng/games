export const inFrame=p=>!!p&&(p.visibility??1)>.44&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;

// Divide by the calibrated shoulder span so the step is independent of framing.
const STEP=.46, STILL_RANGE=.06, SETTLE_MS=140, LOST_MS=300;

export class LateralMotion{
  constructor(){this.reset()}
  reset(){
    this.reference=null;
    this.last=null;
    this.source=null;
    this.position=0;
    this.origin=0;
    this.direction=0;
    this.still=null;
  }
  read(p){
    if(![11,12].every(i=>inFrame(p?.[i])))return;
    const shoulder=(p[11].x+p[12].x)/2,width=Math.max(.09,Math.abs(p[12].x-p[11].x));
    const hip=[23,24].every(i=>inFrame(p[i]))?(p[23].x+p[24].x)/2:null;
    const roll=(p[11].y-p[12].y)/width;
    return {shoulder,width,hip,roll};
  }
  // Return a single signed step. Even an outward step at the road edge
  // consumes the gesture. Only Runner.steer decides the resulting lane.
  commit(direction,x,t){
    this.direction=direction;
    this.peak=this.position;
    this.still=t===undefined?null:{min:x,max:x,since:t,count:1};
    return direction;
  }
  predict(dx,anchorTime){
    // The fast tracker can start a step but cannot re-arm it or move its
    // reference. A later pose confirming the same movement cannot double it.
    if(this.direction||this.source!=='hip'||anchorTime!==this.last)return 0;
    const delta=this.position-dx/this.reference.width-this.origin;
    if(Math.abs(delta)<STEP||delta*dx>=0)return 0;
    return this.commit(Math.sign(delta));
  }
  update(p,t){
    const a=this.read(p);
    if(!a)return 0;
    const r=this.reference??={width:a.width,roll:a.roll};
    const source=a.hip===null?'shoulder':'hip';
    if(source==='shoulder'&&Math.abs(a.roll-r.roll)>=.105)return 0;
    // Mirror the camera axis. Switching body landmarks, pausing, or losing
    // tracking must never count as a physical step.
    const x=-a[source]/r.width;
    const dt=t-this.last;
    if(this.source!==source||dt>LOST_MS){
      this.source=source;
      this.position=this.origin=x;
      // Rebase coordinates but keep a consumed gesture locked across an
      // occlusion. The ongoing move must not count again on reacquisition.
      this.peak=x;
      this.still=null;
      this.last=t;
      return 0;
    }
    if(dt<=0)return 0;
    this.last=t;
    const tau=Math.abs(x-this.position)>.21?18:54;
    this.position+=(x-this.position)*(1-Math.exp(-dt/tau));
    if(!this.direction){
      const delta=this.position-this.origin;
      return Math.abs(delta)>=STEP?this.commit(Math.sign(delta),x,t):0;
    }

    // Follow the furthest confirmed position through an uninterrupted stride.
    // A deliberate reversal can start immediately, without a timed lockout.
    if((this.position-this.peak)*this.direction>0)this.peak=this.position;
    if((this.peak-this.position)*this.direction>=STEP)return this.commit(-this.direction,x,t);

    // Time alone does not unlock the next step. Require a quiet window of
    // actual poses at the new location, never a predicted or missing frame.
    const s=this.still;
    if(!s||Math.max(s.max,x)-Math.min(s.min,x)>STILL_RANGE){
      this.still={min:x,max:x,since:t,count:1};
    }else{
      s.min=Math.min(s.min,x);s.max=Math.max(s.max,x);s.count++;
      if(s.count>=3&&t-s.since>=SETTLE_MS){
        this.origin=(s.min+s.max)/2;
        this.direction=0;
        this.still=null;
      }
    }
    return 0;
  }
}
