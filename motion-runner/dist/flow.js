// Track textured patches only between the last model sample and the current frame.
// No long-range extrapolation: each new pose provides fresh anchors.
const W=128,H=96;
export function match(a,b,x,y){
  x=Math.round(x*W);y=Math.round(y*H);
  if(x<14||x>=W-14||y<14||y>=H-14)return null;
  const center=y*W+x;
  let lo=255,hi=0;
  for(let v=-4;v<=4;v+=2)for(let u=-4;u<=4;u+=2){
    const c=a[center+v*W+u];lo=Math.min(lo,c);hi=Math.max(hi,c);
  }
  if(hi-lo<28)return null;
  let best=Infinity,dx=0,dy=0;
  function scan(i,j){
    let error=(Math.abs(i)+Math.abs(j))*3;
    const d=j*W+i;
    for(let v=-4;v<=4;v+=2){
      const row=center+v*W;
      for(let u=-4;u<=4;u+=2)error+=Math.abs(a[row+u]-b[row+u+d]);
      if(error>=best)return;
    }
    if(error<best){best=error;dx=i;dy=j}
  }
  scan(0,0);
  if(best>50)for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++)scan(i,j);
  return best<450?{dx,dy}:null;
}
export class FastTrack {
  constructor(c=document.createElement('canvas')){
    c.width=W;c.height=H;
    this.ctx=c.getContext('2d',{willReadFrequently:true});
    this.pool=Array.from({length:12},()=>({pixels:new Uint8Array(W*H)}));
    this.index=0;
  }
  sample(video,time,engine){
    const frame=this.pool[this.index++%this.pool.length],ctx=this.ctx;
    ctx.drawImage(video,0,0,W,H);
    const rgba=ctx.getImageData(0,0,W,H).data;
    for(let i=0;i<frame.pixels.length;i++)frame.pixels[i]=rgba[4*i+1];
    frame.time=time;
    const base=this.pool.find(f=>f.time===engine.anchorTime),p=engine.anchor;
    if(!base||!p||time-base.time>235||!engine.predict)return;
    // A delayed model update may bridge a short hop. The older anchor is
    // usable for upward motion only, never for steering or ducking.
    const older=time-base.time>145;
    const votes=[];
    for(const i of [0,11,12,23,24]){
      const pt=p[i];if(!pt||pt.visibility<.6)continue;
      const m=match(base.pixels,frame.pixels,pt.x,pt.y);
      if(m)votes.push({...m,i});
    }
    if(votes.length<2)return;
    // Require agreement, not just one moving wrist or a turning head.
    const cluster=votes.map(a=>votes.filter(b=>Math.abs(a.dx-b.dx)<=1&&Math.abs(a.dy-b.dy)<=1))
      .sort((a,b)=>b.length-a.length)[0];
    if(!cluster.some(a=>a.i===11||a.i===12))return;
    const pair=cluster.length===2;
    if(cluster.length<2||pair&&(!engine.nearBar?.()||!cluster.some(a=>a.i===0||a.i>=23)))return;
    const median=k=>cluster.map(a=>a[k]).sort((a,b)=>a-b)[cluster.length>>1];
    const dx=median('dx'),dy=median('dy');
    if(Math.max(Math.abs(dx),Math.abs(dy))<2)return;
    const jumpOnly=older||pair||engine.anchorTime!==engine.lastSample;
    if(jumpOnly&&(dy>-2||Math.abs(dx)>-dy))return;
    engine.predict(p,time,dx/W,dy/H,cluster.some(a=>a.i>=23),jumpOnly);
  }
}

// The cheap VideoFrame handle is transferable. No pixel readback on the UI
// thread. Keep only one active job and the newest waiting frame.
export function trackingStream(engine){
  let worker,active,waiting,timer,local,closed=false;
  function discard(){
    clearTimeout(timer);worker?.terminate();worker=null;
    waiting?.frame.close();waiting=active=null;
  }
  function fallback(){discard();if(!closed)local=new FastTrack()}
  function submit(job){
    active=job;
    const {frame,time,anchor,anchorTime,lastSample,nearBar}=job;
    timer=setTimeout(fallback,800);
    try{worker.postMessage({frame,time,anchor,anchorTime,lastSample,nearBar},[frame])}
    catch{frame.close();fallback()}
  }
  try{
    if(typeof VideoFrame==='undefined')fallback();
    else{
      worker=new Worker(new URL('./flow-worker.js',import.meta.url),{type:'module'});
      worker.onerror=e=>{e.preventDefault();fallback()};
      worker.onmessage=({data})=>{
        if(!active||closed)return;
        clearTimeout(timer);
        const {anchor,time,epoch}=active;
        active=null;
        if(waiting){const next=waiting;waiting=null;submit(next)}
        if(data.motion&&engine.epoch===epoch&&engine.lastSample<=time&&performance.now()-time<100)
          engine.predict?.(anchor,time,...data.motion);
      };
    }
  }catch{fallback()}
  return {
    sample(video,time){
      if(closed)return;
      if(local){local.sample(video,time,engine);return}
      let frame;
      try{frame=new VideoFrame(video)}catch{fallback();return}
      const job={frame,time,anchor:engine.anchor,anchorTime:engine.anchorTime,
        lastSample:engine.lastSample,nearBar:!!engine.nearBar?.(),epoch:engine.epoch};
      if(!active)submit(job);
      else{waiting?.frame.close();waiting=job}
    },
    close(){closed=true;discard()}
  };
}
