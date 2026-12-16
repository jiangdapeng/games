import {Course,actionAt,canJump} from './course.js';
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function seeded(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export const prizes={chest:150,heart:40,magnet:50};
export const JUMP_CUE=1.52, JUMP_GRACE=.34, EFFORT_BOOST=.85;
export const STAGE_METERS=2000, STAGES=4, STAGE_GAIN=.10, RAMP_METERS=120;
function ramp(d,start,end){
  const t=clamp((d-start)/(end-start),0,1);
  return t*t*(3-2*t);
}
// A short launch, then controlled surges with time at each new pace.
export function pace(d){
  return 8.45+.85*ramp(d,0,90)+.9*ramp(d,125,275)+
    .9*ramp(d,330,535)+.75*ramp(d,610,910);
}
// Milestones use the HUD odometer, including any manual rate changes.
export function speedFactor(meters){
  if(meters<STAGE_METERS)return 1;
  if(meters>=STAGES*STAGE_METERS+RAMP_METERS)return (1+STAGE_GAIN)**STAGES;
  const stage=Math.floor(meters/STAGE_METERS);
  return (1+STAGE_GAIN)**(stage-1)*(1+STAGE_GAIN*ramp(meters%STAGE_METERS,0,RAMP_METERS));
}
export class Runner extends EventTarget {
  constructor(seed){super();this.seed=seed;this.targetRate=2;this.reset()}
  // Keep cue timing in course coordinates. Travel and velocity are actual
  // world metres, independent of the camera and gesture clocks.
  setRate(rate){
    if(![1,1.5,2].includes(rate))return;
    this.targetRate=rate;
    if(this.status!=='playing')this.rate=rate;
  }
  get velocity(){return this.speed*this.rate}
  depth(o){return (o.s-this.distance)*this.rate}
  emit(type,detail={}){this.dispatchEvent(new CustomEvent(type,{detail}))}
  reset(){
    Object.assign(this,{status:'ready',time:0,rate:this.targetRate,travel:0,distance:0,speed:pace(0),boost:1,score:0,hearts:3,shield:false,
      streak:0,bestStreak:0,gems:0,perfect:0,bonusCount:0,passed:0,magnet:0,invincible:0,slow:0,
      jumpDuration:1.18,jumpTime:-10,jumpTarget:null,crouch:false,reachUntil:-10,lane:0,lanePosition:0,effort:0,protected:false,
      objects:[],row:0,lastRow:0,random:seeded(this.seed??Date.now()),checkpoint:0});
    this.course=new Course(this.random);
    this.extend();
  }
  start(){this.status='playing';this.emit('start')}
  // Design in beats. Insert an optional raised pickup only in a longer gap.
  extend(){
    while(this.lastRow<this.distance+105){
      const n=this.row++,prev=this.lastRow;
      const row=this.course.next(n,this.travel+(prev-this.distance)*this.rate);
      const {lane:old,safeLane}=row;
      const prize=n%3===1?['chest','magnet','heart','chest','magnet','chest'][(n-1)/3%6]:null;
      // Keep reaction time even when running flat out. Longer gaps around a
      // pickup and consecutive hurdles allow the player to reset their stance.
      const repeatJump=canJump(row)&&canJump(this.objects.at(-1));
      // Reserve enough room even if the player switches to 2× before this
      // row. At full effort the longest pickup row is under 50 course metres.
      const ahead=speedFactor(this.travel+2*(prev+50-this.distance));
      const difficulty=(ahead-1)/((1+STAGE_GAIN)**STAGES-1);
      const seconds=prize?2.53:repeatJump?2.08:1.58-.16*difficulty;
      const minGap=(pace(prev+36)+EFFORT_BOOST)*ahead*seconds;
      const gap=Math.max(prize?27:19.5,minGap)+this.random()*2;
      const s=this.lastRow=[20,46,67,89,116][n]??prev+gap;
      const lift=actionAt(row,safeLane)==='jump';
      const middle=(s+prev)/2;
      for(let i=prev+(n?3:4);i<s-1.8;i+=2.55*ahead){
        if(prize&&Math.abs(i-middle)<2*ahead)continue;
        const lane=i<s-Math.max(11,pace(s)*ahead*1.22)?old:safeLane;
        this.objects.push({type:'gem',lane,s:i,lift:lift?Math.max(0,1.45-(s-i)*.32):0});
      }
      if(prize)this.objects.push({type:prize,s:middle,lane:old,air:true});
      row.s=s;this.objects.push(row);
    }
    this.objects.sort((a,b)=>a.s-b.s);
  }
  get next(){return this.objects.find(o=>!o.done&&o.type!=='gem')??{type:'clear',s:Infinity}}
  get points(){return this.score+Math.floor(this.travel)}
  get multiplier(){return 1+Math.min(3,Math.floor(this.streak/3))}
  get jumpHeight(){
    const t=clamp((this.time-this.jumpTime)/this.jumpDuration,0,1);
    return 7.6*t*(1-t);
  }
  get jumpPrompt(){
    const o=this.next;
    return actionAt(o,this.lane)==='jump'&&o.s-this.distance<=this.speed*(JUMP_CUE+.12)&&o!==this.jumpTarget;
  }
  jump(){
    if(this.status!=='playing'||this.time-this.jumpTime<this.jumpDuration-.14||this.crouch)return false;
    const gap=(this.next.s-this.distance)/this.speed;
    this.jumpTarget=this.jumpPrompt?this.next:null;
    this.jumpDuration=this.jumpTarget?clamp(gap+.31,1.18,1.92):1.18;
    this.jumpTime=this.time;this.emit('jump');return true;
  }
  setCrouch(v){this.crouch=!!v}
  reach(){if(this.status==='playing')this.reachUntil=this.time+.48}
  steer(dir){this.lane=clamp(this.lane+dir,-1,1)}
  hurt(reason){
    if(this.invincible||this.protected)return;
    if(reason==='bomb')this.emit('blast');
    const blocked=this.shield;
    this.invincible=blocked?.85:1.65;
    if(blocked)this.shield=false;
    else{
      this.hearts--;this.streak=0;this.slow=1.15;this.magnet=0;
    }
    this.emit('hurt',{reason,blocked});
    if(!this.hearts){this.status='over';this.emit('over',{reason})}
  }
  pass(type,perfect){
    this.passed++;this.streak++;this.bestStreak=Math.max(this.streak,this.bestStreak);
    if(perfect)this.perfect++;
    let value=(perfect?50:30)*this.multiplier;
    const award=this.streak%6===0;
    if(award){if(this.shield)value+=100;this.shield=true}
    this.score+=value;this.emit('pass',{type,perfect,value,award});
  }
  update(dt,effort=0){
    if(this.status!=='playing')return;
    dt=clamp(dt,0,.1);this.time+=dt;this.effort=clamp(effort,0,1);
    for(const k of ['slow','invincible','magnet'])this[k]=Math.max(0,this[k]-dt);
    const cruise=pace(this.distance);
    this.boost=speedFactor(this.travel);
    const target=this.slow?cruise*.74:cruise+EFFORT_BOOST*this.effort;
    this.speed+=(target*this.boost-this.speed)*(1-Math.exp(-dt*5));
    // Ease live changes so the road never jumps back to a new origin.
    const old=this.velocity;
    this.rate+=clamp(this.targetRate-this.rate,-dt*.72,dt*.72);
    this.distance+=dt*this.speed;
    this.travel+=dt*(old+this.velocity)*.5;
    this.lanePosition+=clamp(this.lane-this.lanePosition,-dt*8.5,dt*8.5);
    if(this.lastRow<this.distance+80)this.extend();
    for(const o of this.objects){
      const gap=o.s-this.distance;
      if(gap>3*this.boost)break;
      if(o.done)continue;
      const aligned=Math.abs(this.lanePosition-o.lane)<.54;
      if(o.air){
        if(gap < -2.3*this.boost)o.done=true;
        else if(gap<2.4*this.boost&&aligned&&this.time<=this.reachUntil){
          o.done=true;this.bonusCount++;
          let value=prizes[o.type];
          if(o.type==='heart'){if(this.hearts===3)value+=60;else this.hearts++}
          if(o.type==='magnet')this.magnet=8;
          this.score+=value;this.emit('bonus',{object:o,value});
        }
      }else if(o.type==='gem'){
        if(gap>(this.magnet?2.4:.35))continue;
        o.done=true;
        if(this.magnet||aligned){
          const value=5*this.multiplier;this.gems++;this.score+=value;
          this.emit('collect',{object:o,value});
        }
      }else if(gap<=0){
        o.crossedAt??=this.time;
        const age=this.time-this.jumpTime;
        const action=actionAt(o,Math.round(this.lanePosition));
        const ok=action==='jump'?(o===this.jumpTarget||age<=1.48):action==='duck'?this.crouch&&this.jumpHeight<.55:
          action==='hold';
        // Accept late camera frames, including last-moment sidesteps away from bombs.
        if(!ok&&this.time-o.crossedAt<(action==='jump'?JUMP_GRACE:.24))continue;
        o.done=true;
        if(ok)this.pass(o.type,o.crossedAt===this.time&&(action==='jump'?age>.16&&age<.93:
          action==='duck'||Math.abs(this.lanePosition-o.safeLane)<.2));
        else this.hurt(o.type);
        if(this.status==='over')break;
      }
    }
    while(this.objects[0]?.done)this.objects.shift();
    if(this.travel>=(this.checkpoint+1)*250)this.emit('checkpoint',{meters:++this.checkpoint*250});
  }
}
