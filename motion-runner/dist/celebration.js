const colors=['#fff654','#ff5c7e','#63fcff','#fff','#a7ff65'];
const TAU=Math.PI*2;
export class Celebration{
  constructor(canvas){
    this.c=canvas;this.p=canvas.getContext('2d');this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.clear();this.size();window.addEventListener('resize',()=>this.size());
  }
  size(){this.c.width=innerWidth;this.c.height=innerHeight}
  clear(){this.sparks=[];this.flash=0;this.festival=0;this.dirty=true}
  burst(x,y,n,power,fire=false){
    if(this.reduced)n=Math.min(n,5);
    for(let i=0;i<n&&this.sparks.length<310;i++){
      const a=TAU*i/n,v=power*(.42+.6*Math.random()),life=.22+Math.random()*.35+.24*(n>20);
      this.sparks.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-.08,life,max:life,
        color:(fire?['#ff3915','#ffb900','#fff']:colors)[i%(fire?3:5)],w:2+Math.random()*4});
    }
  }
  hit(bomb,shield,x){
    this.center=x;
    this.flash=bomb?.62:.34;this.color=shield?'#25fff2':bomb?'#ff5011':'#ff1859';
    this.burst(x,.62,bomb?126:36,bomb?1.2:.58,!shield);
  }
  draw(dt,g){
    const w=this.c.width,h=this.c.height,p=this.p;
    const streaks=!this.reduced&&g.status==='playing'&&(g.effort>.48||g.magnet>0);
    if(!this.dirty&&!this.flash&&!this.festival&&!this.sparks.length&&!streaks)return;
    p.clearRect(0,0,w,h);this.dirty=false;
    if(this.festival>0){
      if(Math.ceil(this.festival*5)>Math.ceil((this.festival-dt)*5))this.burst(.13+Math.random()*.74,.1+Math.random()*.39,53,.39);
      this.festival=Math.max(0,this.festival-dt);
    }
    if(streaks){
      p.strokeStyle='#c9feff80';p.lineWidth=2;
      for(let i=0;i<28;i++){
        const a=i*2.4,t=(g.time*1.5+i*.216)%1,dx=Math.cos(a)*w,dy=Math.sin(a)*h;
        p.beginPath();p.moveTo(w*.5+dx*(.38+t*.31),h*.46+dy*(.38+t*.31));p.lineTo(w*.5+dx*(.42+t*.39),h*.46+dy*(.42+t*.39));p.stroke();
      }
      this.dirty=true;
    }
    if(this.flash){
      const f=this.flash;
      p.globalAlpha=Math.min(this.reduced?.08:.42,f);p.fillStyle=this.color;p.fillRect(0,0,w,h);
      p.globalAlpha=Math.min(1,f*2);p.lineWidth=10+f*24;p.strokeStyle=this.color;
      p.beginPath();p.arc(w*this.center,h*.64,h*(.7-f),0,TAU);p.stroke();
      this.flash=Math.max(0,f-dt);this.dirty=true;
    }
    p.lineCap='round';
    for(let i=this.sparks.length-1;i>=0;i--){
      const a=this.sparks[i];a.life-=dt;
      if(a.life<=0){this.sparks.splice(i,1);continue}
      this.dirty=true;p.globalAlpha=a.life/a.max;
      a.vy+=dt*.62;a.x+=a.vx*h/w*dt;a.y+=a.vy*dt;
      p.lineWidth=a.w;p.strokeStyle=a.color;
      p.beginPath();p.moveTo(w*a.x,h*a.y);p.lineTo(w*a.x-a.vx*h*.047,h*a.y-a.vy*h*.047);p.stroke();
    }
    p.globalAlpha=1;
  }
}
