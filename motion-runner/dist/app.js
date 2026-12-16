import {ManualControls,bindTouch} from './manual.js';
import {actionAt} from './course.js';
import {icon} from './icons.js';
import {Runner,JUMP_CUE,STAGE_METERS,STAGES,STAGE_GAIN} from './core.js';
import {World} from './scene.js';
import {BodyControls} from './controls.js';
import {CameraFeedback} from './camera-feedback.js';
import {Groove} from './groove.js';
import {Celebration} from './celebration.js';

const $=id=>document.getElementById(id);
const text=(id,s)=>{const el=$(id);if(el.textContent!==String(s))el.textContent=s};
const game=new Runner(),audio=new Groove(),fx=new Celebration($('effects'));
let world,mode='body',screen='menu',abort,paused=false,trackingPause=false,readySince=0;
let best=0,step=0,beat=0,prev=0,warning='',lastHud=0,action='',grace=0;
try{best=Number(localStorage.getItem('sunny-best'))||0;audio.muted=localStorage.getItem('coast-mute')==='yes'}catch{}
const controls=new BodyControls(game,message=>{if(screen==='loading')text('inputStatus',message)});
const cameraFeedback=new CameraFeedback(controls,game,()=>{
  controls.reset();game.setCrouch(false);if(screen==='run')pause(true);
});
const live=()=>screen==='run'&&!paused&&!trackingPause;
const manual=new ManualControls(game);
const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches;
const manualHelp=touch?'上滑跳跃 · 下滑下蹲 · 左右滑换道 · 点举手摘宝':'↑ 跳跃　按住 ↓ 下蹲　← → 换道　空格举手';
if(touch){
  text('manualLabel','触屏试玩');
  text('fallback','切换触屏试玩');
  const tips=['点击倍速','左右滑动','上滑','下滑','点举手'];
  document.querySelectorAll('.guide small').forEach((el,i)=>el.textContent=tips[i]);
}
bindTouch(manual,$('raise'),()=>live()&&mode==='keys');
controls.canPlay=live;
controls.onRetry=()=>{if(mode==='body'&&screen==='results')round()};
function show(next){
  screen=next;
  for(const id of ['menu','loading','results','pausePanel','help'])$(id).hidden=id!==next;
  $('hud').hidden=next!=='run';
  $('pace').hidden=$('home').hidden=$('pause').hidden=next!=='run';
  $('controls').hidden=next!=='run'||mode==='body'||!touch;
  $('world').hidden=next==='menu'||next==='help';
  $('effects').hidden=$('world').hidden;
  $('personalBest').textContent=best.toLocaleString('en-US');
  manual.reset();
}
function home(){
  abort?.abort();abort=null;controls.reset();cameraFeedback.update(performance.now(),false);
  game.reset();fx.clear();paused=trackingPause=false;show('menu');
}
function round(){
  controls.resetLaneInput();
  game.reset();fx.clear();step=beat=0;warning='';action='';readySince=0;
  paused=trackingPause=false;show('run');game.start();grace=performance.now()+350;
  $('toast').classList.remove('show');hud();
}
async function begin(body){
  home();mode=body?'body':'keys';audio.unlock();
  try{world??=new World($('world'))}catch(e){
    console.error(e);text('menuNote','无法启动 3D 画面，请在 Chrome 中开启硬件加速后重试');return;
  }
  if(!body){round();return}
  show('loading');readySince=0;
  text('loadTitle','连接摄像头');text('inputStatus','请允许访问摄像头，头肩入镜后站稳片刻');
  const controller=abort=new AbortController();
  function error(e){
    if(abort!==controller)return;
    abort=null;controller.abort();controls.reset();show('loading');
    text('loadTitle','摄像头未连接');
    text('inputStatus',e.name==='NotAllowedError'?'请在浏览器中允许摄像头访问，再返回首页重试。也可以直接用按键玩。':'请检查摄像头是否被占用，或改用按键试玩。');
  }
  try{await controls.start($('camera'),error,controller.signal);
    if(abort===controller)text('loadTitle','站稳，准备开跑');
  }catch(e){error(e)}
}
function pause(lost=false){
  if(!live())return;
  trackingPause=lost;paused=!lost;readySince=0;
  text('pauseTitle',lost?'回到镜头中':'休息一下');
  text('pauseNote',lost?'头肩入镜，站稳后自动继续':mode==='body'?'在当前位置站稳，继续后每次横移换一条道':manualHelp);
  $('resume').hidden=lost;show('pausePanel');
}
function resume(){
  if(screen!=='pausePanel')return;
  controls.resetLaneInput();
  paused=trackingPause=false;grace=performance.now()+600;show('run');
}
for(const id of ['cancel','exit','back','home','closeHelp'])$(id).onclick=home;
$('start').onclick=()=>begin(true);$('keyboard').onclick=$('fallback').onclick=()=>begin(false);
$('retry').onclick=round;$('how').onclick=()=>show('help');$('pause').onclick=()=>pause();$('resume').onclick=resume;
function muteIcon(){$('sound').innerHTML=icon(audio.muted?'mute':'sound');$('sound').setAttribute('aria-pressed',!audio.muted)}
muteIcon();
$('sound').onclick=()=>{
  audio.muted=!audio.muted;audio.unlock();audio.volume();muteIcon();
  if(!audio.muted)audio.hit(1,true);
  try{localStorage.setItem('coast-mute',audio.muted?'yes':'no')}catch{}
};
$('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{if(live())toast('请使用浏览器全屏')}
};
function cycleRate(){
  if(!live())return;
  game.setRate(game.targetRate===2?1:game.targetRate+.5);
  text('pace',game.targetRate+'×');
}
$('pace').onclick=cycleRate;
const playKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyA','KeyD','KeyS','KeyW','KeyE']);
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
  const key=e.code;
  if(key==='Escape'||key==='KeyP'){
    if(e.repeat)return;
    if(live())pause();else if(paused)resume();else if(screen==='help')home();
    return;
  }
  if(!live())return;
  if(key==='KeyV'){if(!e.repeat)cycleRate();return}
  if(mode!=='keys'||!playKeys.has(key))return;
  e.preventDefault();
  if(!e.repeat)manual.key(key,true);
});
window.addEventListener('keyup',e=>{
  if(live()&&mode==='keys'&&playKeys.has(e.code)){
    e.preventDefault();manual.key(e.code,false);
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>manual.reset());
function toast(msg){
  const el=$('toast');el.textContent=msg;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
}
const prizes={chest:'烟花宝箱',heart:'能量爱心',magnet:'吸金磁铁'};
const hints={jump:'看到橙色矮栏，轻轻向上跳',duck:'看到紫色横梁，蹲低到通过为止',gate:'跟着金币，提前移到畅通车道',bomb:'避开炸弹所在的车道'};
Object.assign(hints,{
  cargo:'沿着金币穿过货箱之间的空道',crab:'避开螃蟹落脚的红圈',
  buoy:'跳过橙色浮标，也能从空道绕行',drone:'蹲下穿过紫色无人机，也能走空道',
  split:'看脚下这条道，橙色跳、紫色蹲',fork:'空道直接通过，橙色跳、紫色蹲'
});
const listen=(name,fn)=>game.addEventListener(name,e=>fn(e.detail));
listen('jump',()=>audio.impact(1));
listen('collect',()=>{
  audio.hit(game.gems,game.gems%5===0);
  fx.burst(.5+game.lanePosition*.29*innerHeight/innerWidth,.68,9,.23);
});
listen('bonus',({value,object})=>{
  toast(prizes[object.type]+'  +'+value);
  [72,76,79,84,88].forEach((n,i)=>audio.tone(n,'triangle',.4,.22,.072*i));
  fx.festival=object.type==='chest'?1.45:.44;
});
listen('pass',({perfect,value,award})=>{
  audio.hit(game.streak,true);
  toast((award?'护盾就绪':perfect?'完美！':'通过')+'  +'+value);
  if(award)fx.festival=.87;
});
listen('hurt',({reason,blocked})=>{
  audio.impact(reason==='bomb'?5:4);fx.hit(reason==='bomb',blocked,.5+game.lanePosition*.29*innerHeight/innerWidth);
  toast(blocked?'护盾抵挡！':(reason==='bomb'?'撞到炸弹':'碰到障碍')+'  −1 ♥');
});
listen('checkpoint',({meters})=>{
  if(meters%STAGE_METERS===0&&meters<=STAGES*STAGE_METERS){
    toast(meters/1000+' 公里 · 提速 '+Math.round(STAGE_GAIN*100)+'%');
    [67,72,76,79].forEach((note,i)=>audio.tone(note,'triangle',.31,.19,i*.09));
  }else toast(meters+' 米 · '+['晴空海岸','落日海湾','极光之夜'][game.checkpoint%3]);
  fx.festival=1.1;
});
listen('over',({reason})=>{
  const record=game.points>best;best=Math.max(game.points,best);
  try{localStorage.setItem('sunny-best',best)}catch{}
  text('rank',record?'新纪录！':'本次成绩');text('final',game.points.toLocaleString('en-US')+' 分');
  text('far',Math.floor(game.travel)+' 米');text('combo',game.bestStreak+' 连击');text('perfect',game.perfect+' 次完美');
  text('lesson',hints[reason]+(mode==='body'?'。下蹲再站起，就能重开。':'。'));
  show('results');
});
function cue(){
  const o=game.next,t=(o.s-game.distance)/game.speed;
  const move=actionAt(o,game.lane);
  const windowSec=o.air?1.31:move==='jump'?JUMP_CUE:1.83;
  if(o===game.jumpTarget&&move==='jump'){
    $('cue').hidden=true;return;
  }
  let symbol,label,color;
  if(t>windowSec){$('cue').hidden=true;warning='';return}
  if(o.air){
    const diff=o.lane-game.lane;
    symbol=diff?(diff<0?'left':'right'):'hand';
    label=diff?(diff<0?'左道摘宝':'右道摘宝'):mode==='body'?'举手摘宝':touch?'点举手摘宝':'空格举手';
    if(mode==='body'&&Math.abs(diff)===2)label=diff<0?'左移两次':'右移两次';
    color='#dd7700';
  }
  else if(move==='jump'){symbol='up';label=mode==='keys'&&touch?'上滑跳跃':o.cells?'跳过浮标':'跳跃';color='#fa4816'}
  else if(move==='duck'){symbol='down';label=mode==='keys'&&touch?'下滑下蹲':o.cells?'蹲过无人机':'下蹲';color='#8536df'}
  else{
    const diff=o.safeLane-game.lane;
    const safe=move==='hold';
    symbol=safe?'shield':diff<0?'left':'right';
    if(safe)label='保持车道';
    else if(mode==='body'&&Math.abs(diff)===2)label=diff<0?'左移两次':'右移两次';
    else if(mode==='keys'&&touch)label=diff<0?'向左滑':'向右滑';
    else label=diff<0?'向左移':'向右移';
    color=safe?'#008e94':o.type==='bomb'?'#db1842':'#0571d2';
  }
  const el=$('cue');el.hidden=false;
  if(action!==label){
    el.children[0].innerHTML=icon(symbol);el.children[1].textContent=action=label;el.style.setProperty('--cue',color);
  }
  el.lastElementChild.style.transform='scaleX('+Math.max(.01,t/windowSec)+')';
  if(t<.78&&warning!==o){warning=o;audio.tone(move==='jump'?79:move==='duck'?60:67,'sine',.125,.18)}
}
function hud(){
  text('points',game.points.toLocaleString('en-US'));text('meters',Math.floor(game.travel));
  text('speed',game.velocity.toFixed(1)+' m/s');$('progress').style.transform='scaleX('+(game.travel%250)/250+')';
  const gain=Math.round((game.boost-1)*100);
  text('surge',gain?'↑ '+gain+'%':'');
  text('factor','×'+game.multiplier);text('streak',game.streak+' 连击');
  text('buff',game.magnet?'磁铁 '+Math.ceil(game.magnet)+' 秒':game.shield?'护盾已开启':'');
  Array.from($('energy').children).forEach((b,i)=>b.classList.toggle('on',i<game.streak%6));
  Array.from($('life').children).forEach((i,n)=>i.classList.toggle('empty',n<3?n>=game.hearts:!game.shield));
  text('coach',mode==='body'?(game.protected?'正在恢复识别 · 暂时免伤':game.time<6?'原地跑或摆臂加速':'横移一次换一道 · 停稳再移'):touch?'':manualHelp);
}
function frame(now){
  requestAnimationFrame(frame);
  const elapsed=now-prev,dt=Math.min(.066,Math.max(0,elapsed*.001));prev=now;
  if(!world||screen==='menu'||screen==='help')return;
  const body=mode==='body'&&!!abort;
  if(body&&(screen==='loading'||trackingPause)){
    if(controls.reliableNow(now)){
      readySince||=now;
      if(now-readySince>480){if(trackingPause)resume();else round()}
    }else readySince=0;
  }
  if(live()){
    if(body&&!controls.trackingReady(now)){pause(true);return}
    game.protected=now<grace||(body&&!controls.reliableNow(now));
    if(!body)manual.tick();
    game.update(dt,manual.keys.has('KeyW')?1:body?controls.tick(now):0);
    beat-=dt;if(beat<=0){const bpm=Math.min(160,124+(game.speed-8.45)*5);audio.beat(step++,bpm,game.checkpoint%3,game.multiplier);beat+=30/bpm}
    cue();if(now-lastHud>=60){hud();lastHud=now}
    world.tune(elapsed);
  }
  if(live()||screen==='loading'||fx.flash>0)world.update(game,live()?dt:0,fx.reduced?0:fx.flash*.24);
  fx.draw(dt,game);cameraFeedback.update(now,body);
}
show('menu');requestAnimationFrame(frame);
