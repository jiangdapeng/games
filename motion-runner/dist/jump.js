// A single camera frame may contain the entire top of a small jump.
// All distances are fractions of the calibrated shoulder span, not pixels.
const height=(ref,a,key)=>ref[key]!=null&&a[key]!=null?(ref[key]-a[key])/ref.width:null;

export function takeoff(ref,a,history,time,nearBar){
  const left=height(ref,a,'left'),right=height(ref,a,'right');
  const face=height(ref,a,'face'),hip=height(ref,a,'hip');
  const support=[face,hip].filter(v=>v!==null);
  const center=(left+right)*.5;
  const shared=Math.min(left,right);
  // Accept a lower peak near a hurdle only with independent vertical evidence.
  // One raised arm, head nods and simply standing back up must not count.
  const assisted=nearBar&&support.some(v=>v>.052)&&support.every(v=>v>-.05);
  if(assisted){
    if(center<.073||shared<.028)return false;
  }else if(shared<.095||support.length&&!support.some(v=>v>.052))return false;

  return history.some(f=>{
    const elapsed=time-f.t;
    if(elapsed<15||elapsed>270)return false;
    const l=(f.left-a.left)/ref.width,r=(f.right-a.right)/ref.width;
    if(assisted){
      const follows=['face','hip'].some(k=>f[k]!=null&&a[k]!=null&&f[k]-a[k]>.045*ref.width);
      if(follows&&Math.min(l,r)>.022&&(l+r)*.5>Math.max(.061,.00048*elapsed))return true;
    }
    return Math.min(l,r)>Math.max(.08,.00058*elapsed);
  });
}
