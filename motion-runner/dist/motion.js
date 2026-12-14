import {takeoff} from './jump.js';
import {trackingStream} from './flow.js';
import {inFrame} from './lateral.js';

class VerticalMotion {
  constructor(){this.reset()}
  reset(){
    this.phase='settling';this.reference=null;this.still=null;this.history=[];
    this.since=null;this.lastJump=-Infinity;this.lastSeen=-Infinity;
  }
  sample(p){
    if(![11,12].every(i=>inFrame(p?.[i])))return;
    const y=(p[11].y+p[12].y)*.5;
    const width=Math.max(.08,Math.abs(p[11].x-p[12].x));
    const face=inFrame(p[0])?p[0].y:null;
    const hip=[23,24].every(i=>inFrame(p[i]))?(p[23].y+p[24].y)/2:null;
    return {y,width,face,hip,left:p[11].y,right:p[12].y,scale:Math.max(width*1.1,hip!==null?hip-y:width*1.4)};
  }
  update(p,t,playing,nearBar){
    const a=this.sample(p);
    if(!a)return;
    if(t-this.lastSeen>1500)this.reset();
    this.lastSeen=t;
    if(!this.reference){
      if(!this.still||Math.abs(a.y-this.still.y)>.09*a.width)this.still={...a,t};
      if(t-this.still.t<320)return;
      this.reference={...a};this.phase='standing';
    }
    const r=this.reference,dy=(a.y-r.y)/r.width;
    const corroborates=(k,d)=>a[k]===null||r[k]===null||(a[k]-r[k])*d>.055*r.width;
    const low=dy>.29&&(corroborates('face',1)&&corroborates('hip',1));
    this.history=this.history.filter(f=>t-f.t<=270);
    // A player can dip low enough to enter 'down' before launching.
    // Check for the overshoot first, but never intercept the results-screen retry.
    const armed=this.phase==='standing'||(playing&&this.phase==='down');
    const jump=armed&&t-this.lastJump>500&&takeoff(r,a,this.history,t,nearBar);
    this.history.push({...a,t});
    if(jump){
      this.phase='airborne';this.since=null;this.lastJump=t;return 'jump';
    }
    if(this.phase==='down'||this.phase==='airborne'){
      if(Math.abs(dy)>.175)this.since=null;
      else{
        this.since??=t;
        if(t-this.since>=48){
          const down=this.phase==='down';
          this.phase='standing';this.since=null;this.history=[{...a,t}];
          if(down)return 'squatStand';
        }
      }
    }else if(low){
      this.since??=t;
      if(dy>.39||t-this.since>=30){this.phase='down';this.since=null}
    }else{
      this.since=null;
      if(Math.abs(dy)<.075)for(const k of ['y','left','right','face','hip']){
        if(r[k]!=null&&a[k]!=null)r[k]+=.025*(a[k]-r[k]);
      }
    }
  }
}
export class MotionEngine extends EventTarget{
  constructor(){super();this.epoch=0;this.vertical=new VerticalMotion()}
  reset(){this.epoch++;this.vertical.reset();this.anchor=null}
  frame(p,time){
    this.lastSample=time;
    // Do not erase the last good pair of shoulders on a single missing result.
    if(inFrame(p?.[11])&&inFrame(p?.[12])){this.anchor=p;this.anchorTime=time}
    const action=this.vertical.update(p,time,this.playing?.(),this.nearBar?.());
    if(action)this.dispatchEvent(new CustomEvent(action,{detail:{time}}));
  }
}
export async function startCamera(video,engine,onError,signal) {
  if (!navigator.mediaDevices?.getUserMedia) throw Error('请在 HTTPS 或 localhost 页面中启用摄像头');
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false});
  let model,worker,raf,videoCallback,serial=0,timer,cancelInit,ended=false,busy=false,last=-1,nextMainTime=0;
  const stop=()=>{
    if(ended)return;
    ended=true;tracker?.close();cancelAnimationFrame(raf);video.cancelVideoFrameCallback?.(videoCallback);clearTimeout(timer);cancelInit?.();
    worker?.terminate();model?.close();stream.getTracks().forEach(track=>track.stop());
    if(video.srcObject===stream)video.srcObject=null;
    signal?.removeEventListener('abort',stop);
  };
  function fail(error){if(!ended){stop();onError(error);}}
  async function useMainThread(){
    clearTimeout(timer);worker?.terminate();worker=null;busy=true;
    try{
      const {loadPoseModel}=await import('./pose-model.js');
      if(ended)return;
      const fallback=await loadPoseModel();
      if(ended){fallback.close();return;}
      model=fallback;engine.mode='main';busy=false;
    }catch(e){if(!ended)throw e;}
  }
  async function connectWorker(){
    worker=new Worker(new URL('./pose-worker.js?v=coast',import.meta.url));
    await new Promise((resolve,reject)=>{
      cancelInit=()=>reject(Error('摄像头启动已取消'));
      timer=setTimeout(()=>reject(Error('推理线程启动超时')),15000);
      worker.onerror=e=>reject(Error(e.message));
      worker.onmessage=({data})=>data.type==='ready'?resolve():reject(Error(data.message));
      worker.postMessage({type:'init'});
    }).finally(()=>{clearTimeout(timer);cancelInit=null;});
    engine.mode='worker';
    const active=worker;
    active.onerror=()=>{if(active===worker)workerFailed();};
    active.onmessage=({data})=>{
      if(ended||active!==worker)return;
      clearTimeout(timer);
      if(data.type!=='pose'){workerFailed();return;}
      busy=false;
      // Only one frame is in flight. Each completed pose goes straight to gesture recognition.
      engine.frame(data.points,data.time);pump();
    };
  }
  function workerFailed(){
    if(ended||!worker)return;
    engine.frame(null,performance.now());useMainThread().catch(fail);
  }
  async function sendFrame(time){
    const active=worker;
    busy=true;
    // Cover frame acquisition as well as inference: a stalled bitmap must release the slot.
    timer=setTimeout(workerFailed,3000);
    try{
      const bitmap=await createImageBitmap(video);
      if(ended||active!==worker){bitmap.close();return;}
      active.postMessage({bitmap,time},[bitmap]);
    }catch{if(active===worker)workerFailed();}
  }

  // Back pressure: take only the latest video frame. Never queue stale bitmaps.
  let tracker;

  function pump(){
    if(ended||video.readyState<2)return;
    const key=video.requestVideoFrameCallback ? serial : video.currentTime;
    const time=performance.now();
    if(key===last)return;
    if(worker){
      try{tracker?.sample(video,time)}catch{tracker?.close();tracker=null}
    }
    if(busy||(!worker&&time<nextMainTime))return;
    last=key;
    if(worker)sendFrame(time);
    else if(model){
      try{
        engine.frame(model.detectForVideo(video,time).landmarks[0],time);
        nextMainTime=performance.now()+Math.max(18,(performance.now()-time)*.8);
      }catch(e){fail(e);}
    }
  }
  function schedule(){
    if(ended)return;
    serial++;
    if(video.requestVideoFrameCallback)videoCallback=video.requestVideoFrameCallback(schedule);
    else raf=requestAnimationFrame(schedule);
    pump();
  }
  try{
    signal?.throwIfAborted();signal?.addEventListener('abort',stop,{once:true});
    video.srcObject=stream;await video.play();signal?.throwIfAborted();
    if(typeof Worker==='function' && typeof OffscreenCanvas==='function' && typeof createImageBitmap==='function'){
      try{await connectWorker();}catch(e){if(ended)throw e;await useMainThread();}
    }else await useMainThread();
    signal?.throwIfAborted();
    stream.getVideoTracks()[0].onended=()=>fail(Error('摄像头连接已断开'));
    if(worker)tracker=trackingStream(engine);
    schedule();return stop;
  }catch(e){stop();throw e;}
}
