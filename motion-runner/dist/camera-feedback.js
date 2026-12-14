import {inFrame} from './lateral.js';
const $=id=>document.getElementById(id);
const bones=[[0,11],[0,12],[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26]];
export class CameraFeedback{
  constructor(controls,game,recenter){
    this.controls=controls;this.game=game;this.panel=$('cameraPanel');this.canvas=$('posePreview');this.pen=this.canvas.getContext('2d');
    this.folded=matchMedia('(max-width:700px)').matches;this.skeleton=false;this.lastPaint=-Infinity;this.active=null;
    try{this.skeleton=localStorage.getItem('sunny-preview-mode')==='skeleton';}catch{}
    $('cameraFold').onclick=()=>{this.folded=!this.folded;this.sync();};
    $('cameraMode').onclick=()=>{this.skeleton=!this.skeleton;this.sync();};
    $('recenter').onclick=recenter;this.sync();
  }
  sync(){
    this.panel.classList.toggle('collapsed',this.folded);this.panel.classList.toggle('skeleton',this.skeleton);
    $('cameraFold').textContent=this.folded?'展开':'收起';$('cameraFold').setAttribute('aria-expanded',String(!this.folded));
    $('cameraMode').textContent=this.skeleton?'显示真人':'仅看骨架';$('cameraMode').setAttribute('aria-pressed',String(this.skeleton));
    try{localStorage.setItem('sunny-preview-mode',this.skeleton?'skeleton':'camera');}catch{}
  }
  text(id,value){if($(id).textContent!==value)$(id).textContent=value;}
  update(now,active){
    if(active!==this.active){this.active=active;this.panel.hidden=!active;document.body.classList.toggle('camera-active',active);}
    if(!active||now-this.lastPaint<100)return;this.lastPaint=now;
    const c=this.controls,ready=c.trackingReady(now),fresh=now-(c.poseTime??-Infinity)<700&&!!c.points;
    this.text('cameraState',ready?(fresh?'动作已连接':'识别恢复中 · 继续游戏'):fresh&&c.visible?.shoulders?'站稳校准中':'请调整入镜');
    this.panel.classList.toggle('connected',ready);
    for(const [part,label] of [['head','头部'],['shoulders','双肩'],['hips','髋部'],['knees','膝部']]){
      const seen=!!c.visible?.[part]&&fresh,optional=part==='hips'||part==='knees';
      const badge=$('visible-'+part);badge.classList.toggle('seen',seen);badge.classList.toggle('missing',!seen&&!optional);
      this.text('visible-'+part,(seen?'✓ ':'')+label+(!seen?(optional?' 可选':' 未入镜'):''));
    }
    this.text('laneFeedback','站位 · '+['左道','中道','右道'][(c.lean.lane??0)+1]);
    this.text('leanFeedback',!ready?'头肩入镜，站稳片刻':this.game.time<=this.game.reachUntil?'已举手 · 可以摘取':'手举过肩，摘取空中奖励');
    this.text('cameraHint',!fresh?'后退一点，让头部和双肩入镜':!c.visible?.shoulders?'双肩未完整入镜，请稍微后退':!c.visible?.head?'头部未入镜，建议稍微后退':'不必拍到脚 · 画面镜像显示');
    if(this.folded)return;
    const video=$('camera');
    if(video.videoWidth&&video.videoHeight){
      $('cameraDetails').querySelector('.camera-frame').style.aspectRatio=video.videoWidth+'/'+video.videoHeight;
      const height=Math.round(320*video.videoHeight/video.videoWidth);if(this.canvas.height!==height)this.canvas.height=height;
    }
    const pen=this.pen,w=this.canvas.width,h=this.canvas.height;pen.clearRect(0,0,w,h);
    if(!fresh)return;
    const points=c.points||[],point=i=>inFrame(points[i])?{x:(1-points[i].x)*w,y:points[i].y*h}:null;
    pen.lineWidth=3;pen.lineCap='round';pen.strokeStyle='#6bffd5';pen.shadowColor='#143932';pen.shadowBlur=3;
    for(const [a,b] of bones){const p=point(a),q=point(b);if(p&&q){pen.beginPath();pen.moveTo(p.x,p.y);pen.lineTo(q.x,q.y);pen.stroke();}}
    for(const i of new Set(bones.flat())){const p=point(i);if(p){pen.beginPath();pen.arc(p.x,p.y,4,0,Math.PI*2);pen.fillStyle=i===0?'#ffda67':'#fff9ec';pen.fill();}}
    pen.shadowBlur=0;
  }
}
