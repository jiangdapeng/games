import {MotionEngine,startCamera} from './motion.js';
import {LateralMotion,inFrame} from './lateral.js';
export class BodyControls{
  constructor(game,onStatus){
    this.game=game;this.onStatus=onStatus;this.effort=0;this.lastStep=-Infinity;this.side=null;this.ready=false;this.lastTick=null;this.lastPose=-Infinity;this.lastSeen=-Infinity;this.recoverUntil=0;
    this.canPlay=()=>this.game.status==='playing';
    this.lateral=new LateralMotion();this.points=null;
    this.engine=new MotionEngine();
    this.engine.playing=()=>this.canPlay();
    this.engine.nearBar=()=>this.canPlay()&&this.game.jumpPrompt;
    this.engine.predict=(p,t,dx,dy,hips,jumpOnly=false)=>{
      if(!this.ready||!this.canPlay()||!this.reliableNow(t))return;
      const v=this.engine.vertical,r=v.reference,a=v.sample(p),l=this.lateral;
      if(!a||!l.reference)return;
      if(!jumpOnly&&hips&&p===this.engine.anchor&&Math.abs(dx)>.012){
        const step=l.predict(dx,this.engine.anchorTime);
        if(step)this.game.steer(step);
      }
      if(v.phase==='airborne')return;
      const assisted=this.game.jumpPrompt;
      const lift=(r.y-a.y-dy)/r.width;
      const minRise=assisted ? .066 : .085;
      const minLift=jumpOnly ? .125 : assisted ? .088 : .134;
      if(-dy/r.width>minRise&&lift>minLift&&t-v.lastJump>500){
        const wasLow=this.game.crouch;
        this.game.setCrouch(false);
        if(this.game.jump())this.predictions++;
        else this.game.setCrouch(wasLow);
      }else if(!jumpOnly&&v.phase==='standing'&&dy>.06*r.width&&a.y+dy>r.y+.37*r.width)this.game.setCrouch(true);
    };
    this.predictions=0;
    const frame=this.engine.frame.bind(this.engine);
    this.engine.frame=(points,time)=>{frame(points,time);this.analyze(points,time);};
    this.engine.addEventListener('jump',()=>{if(this.canPlay()){this.game.setCrouch(false);this.game.jump();}});
    this.engine.addEventListener('squatStand',()=>{if(this.game.status==='over')this.onRetry?.();});
  }
  analyze(p,time){
    this.points=p;this.poseTime=time;
    const valid=i=>inFrame(p?.[i]);
    this.visible={head:valid(0),shoulders:[11,12].every(valid),hips:[23,24].every(valid),knees:[25,26].every(valid)};
    if([0,11,12,23,24].filter(valid).length>=2)this.lastSeen=time;
    if(!this.visible.shoulders){
      if(time-this.lastPose>300)this.game.setCrouch(false);
      this.onStatus('短暂遮挡，继续活动，尽量让头肩入镜');return;
    }
    if(time-this.lastPose>300&&this.ready)this.recoverUntil=time+700;
    this.lastPose=time;
    this.ready=this.ready||Boolean(this.engine.vertical.reference);
    if(!this.ready){this.onStatus('站稳片刻，正在校准身高');return;}
    if(!this.canPlay()){this.resetLaneInput();return}
    const step=this.lateral.update(p,time);
    if(step)this.game.steer(step);
    const torso=this.engine.vertical.reference?.scale||.25;
    this.game.setCrouch(this.engine.vertical.phase==='down');
    const raised=[[15,11],[16,12]].some(([wrist,shoulder])=>
      valid(wrist)&&valid(shoulder)&&p[wrist].y<p[shoulder].y-.12*torso);
    if(raised)this.game.reach();
    let delta=0;
    if([23,24,25,26].every(valid))delta=((p[23].y-p[25].y)-(p[24].y-p[26].y))/torso;
    if([15,16].every(valid)){
      const arms=(p[15].y-p[16].y)/torso;
      if(Math.abs(arms)>Math.abs(delta))delta=arms;
    }
    const side=delta>.18?1:delta<-.18?-1:0;
    if(side && side!==this.side && time-this.lastStep>150){
      const gap=time-this.lastStep;this.lastStep=time;this.side=side;
      this.effort=Math.min(1,250/Math.max(180,gap));this.onStep?.();
    }
    this.onStatus('体感已连接 · 原地跑或摆臂加速');
  }
  tick(now){
    const dt=this.lastTick===null?0:Math.max(0,Math.min(.1,(now-this.lastTick)/1000));this.lastTick=now;

    if(now-this.lastStep>850)this.effort*=Math.exp(-dt*6);return this.effort;
  }
  resetLaneInput(){
    this.lateral.reset();
    if(this.ready&&this.points)this.lateral.update(this.points,this.poseTime);
  }
  reset(){
    this.engine.reset();this.lateral.reset();this.ready=false;this.effort=0;this.lastStep=-Infinity;this.lastTick=null;this.side=null;
    this.lastPose=-Infinity;this.lastSeen=-Infinity;this.recoverUntil=0;this.points=null;this.visible={};
  }
  trackingReady(now){return this.ready&&now-this.lastSeen<2600&&now-this.lastPose<5000;}
  reliableNow(now){return this.ready&&now-this.lastPose<300&&now>=this.recoverUntil&&!!this.engine.vertical.reference;}
  async start(video,onError,signal){return startCamera(video,this.engine,onError,signal);}
}
