// Procedural eighth-note soundtrack; no external music files or requests.
const chords = [[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,69]];
const phrases = [[2,null,1,0,null,2,3,null],[2,1,null,0,1,null,2,null],
  [1,null,2,3,null,2,1,null],[0,1,null,2,3,null,2,1]];
const hz = note => 440 * 2 ** ((note-69)/12);

export class Groove {
  constructor(){this.muted=false;this.step=0;}
  unlock(){
    try {
      if(!this.ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        this.ctx=new Audio();this.master=this.ctx.createGain();
        this.master.connect(this.ctx.destination);this.volume();
      }
      this.ctx.resume().catch(()=>{});
    }catch{/* Audio is optional on devices without Web Audio. */}
  }
  volume(){if(this.master)this.master.gain.setTargetAtTime(this.muted?0:.46,this.ctx.currentTime,.015);}
  tone(note,type,duration,level,delay=0,bend=null){
    if(!this.ctx||this.muted||this.ctx.state!=='running')return;
    const start=this.ctx.currentTime+.008+delay,osc=this.ctx.createOscillator(),env=this.ctx.createGain();
    osc.type=type;osc.frequency.value=hz(note);
    if(bend!==null){osc.frequency.setValueAtTime(hz(note),start);osc.frequency.exponentialRampToValueAtTime(hz(bend),start+duration*.75);}
    env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(level,start+.009);
    env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(env);env.connect(this.master);osc.start(start);osc.stop(start+duration+.015);
    osc.onended=()=>{osc.disconnect();env.disconnect();};
  }
  beat(step,bpm,zone=0,multiplier=1){
    this.step=step;const bar=Math.floor(step/8)%4,i=step%8,c=chords[bar],quarter=60/bpm;
    if(i%4===0)this.tone(44,'sine',.13,.42,0,25);
    if(i%4===2){this.tone(51,'triangle',.085,.18,0,39);this.tone(91,'triangle',.05,.045);}
    if(i%2===1)this.tone(101,'triangle',.033,.045);
    if([0,3,4,7].includes(i))this.tone(c[i===7?2:0]-12,'triangle',quarter*.7,.23);
    if(i===1||i===5)c.slice(0,3).forEach(n=>this.tone(n,'sine',quarter*.8,.055));
    const degree=phrases[(bar+zone)%4][zone===1?7-i:i];
    if(multiplier>=2&&i%2)this.noise(.045,.055,'highpass',6800);
    if(multiplier>=3&&i%4===2)this.noise(.095,.12,'bandpass',2350);
    if(zone===2&&i%2===0)this.tone(c[(i/2+bar)%4]+19,'sine',quarter*1.5,.052);
    if(degree!==null){
      const note=c[degree]+12;this.tone(note,'triangle',quarter*.7,.15);
      this.tone(note,'sine',quarter*.48,.032,quarter*.75);
    }
  }
  noise(duration,level,filterType,frequency){
    if(!this.ctx||this.muted||this.ctx.state!=='running')return;
    const ctx=this.ctx,start=ctx.currentTime+.008,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
    source.buffer=buffer;filter.type=filterType;filter.frequency.value=frequency;
    env.gain.setValueAtTime(level,start);env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(filter);filter.connect(env);env.connect(this.master);source.start(start);
    source.onended=()=>{source.disconnect();filter.disconnect();env.disconnect();};
  }
  impact(id){
    switch(id){
      case 0: this.noise(.16,.33,'lowpass',1500);this.tone(49,'sine',.12,.23,0,35);break;
      case 1: this.noise(.08,.22,'highpass',2600);this.tone(75,'sine',.12,.19,0,89);break;
      case 2: this.tone(85,'triangle',.055,.18,0,74);this.tone(89,'sine',.09,.15,.047,79);break;
      case 4: this.tone(88,'square',.07,.11);this.tone(81,'square',.09,.11,.08);this.noise(.22,.27,'bandpass',2250);break;
      case 5: this.tone(49,'sine',.55,.75,0,22);this.noise(.65,.8,'lowpass',1350);this.noise(.18,.22,'highpass',3000);this.tone(32,'triangle',.38,.24,.07,20);break;
    }
  }
  hit(combo,reward){const c=chords[Math.floor(this.step/8)%4];this.tone(c[(combo-1)%4]+24,'sine',.12,.16);if(reward)this.tone(c[2]+24,'triangle',.23,.12,.075);}
}
