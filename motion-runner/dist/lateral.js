export const inFrame=p=>!!p&&(p.visibility??1)>.44&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
export class LateralMotion{
  constructor(){this.reset()}
  reset(){this.reference=null;this.position=0;this.last=null;this.lane=0}
  read(p){
    if(![11,12].every(i=>inFrame(p?.[i])))return;
    const shoulder=(p[11].x+p[12].x)/2,width=Math.max(.09,Math.abs(p[12].x-p[11].x));
    const hip=[23,24].every(i=>inFrame(p[i]))?(p[23].x+p[24].x)/2:null;
    const roll=(p[11].y-p[12].y)/width;
    return {shoulder,width,hip,roll};
  }
  choose(x){
    if(x>.46)return 1;
    if(x<-.46)return -1;
    return Math.abs(x)<.29?0:this.lane;
  }
  update(p,t){
    const a=this.read(p);if(!a)return {lane:this.lane};
    const r=this.reference??={...a};
    const upright=Math.abs(a.roll-r.roll)<.105;
    if(r.hip===null&&a.hip!==null&&upright)r.hip=r.shoulder+a.hip-a.shoulder;
    const anchored=a.hip!==null&&r.hip!==null;
    const raw=(anchored?r.hip-a.hip:r.shoulder-a.shoulder)/r.width;
    const dt=this.last===null?0:t-this.last;this.last=t;
    if(anchored||upright){
      const tau=Math.abs(raw-this.position)>.21?18:54;
      this.position+=(raw-this.position)*(1-Math.exp(-dt/tau));
      this.lane=this.choose(this.position);
    }
    return {lane:this.lane,value:this.position};
  }
}
