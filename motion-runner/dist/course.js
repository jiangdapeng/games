const lanes=[-1,0,1];
const opening=['jump','duck','gate','bomb','jump','gate'];
export const unlocks=[
  [300,'cargo'],[600,'buoy'],[950,'drone'],[1400,'crab'],[1900,'split'],[2800,'fork']
];
const combos=[
  [2300,'crab','jump','gate'],[2300,'cargo','duck','bomb'],
  [2300,'drone','gate','buoy'],[2300,'buoy','cargo','drone'],
  [4000,'cargo','gate','cargo'],[4000,'split','crab','fork'],
  [4000,'gate','bomb','cargo'],[4000,'duck','buoy','crab'],
  [6000,'crab','split','gate','fork'],[6000,'cargo','jump','duck','gate'],
  [6000,'fork','bomb','drone','split'],[6000,'buoy','gate','crab','duck']
];

// The same cell drives the model, action prompt, assistance and collision.
export function actionAt(o,lane){
  if(o.air||o.type==='gem'||o.type==='clear')return null;
  if(o.cells){
    const cell=o.cells[lane+1];
    return cell==='buoy'?'jump':cell==='drone'?'duck':cell?'move':'hold';
  }
  if(o.type==='jump'||o.type==='duck')return o.type;
  return o.blocked.includes(lane)?'move':'hold';
}
export const canJump=o=>o?.type==='jump'||!!o?.cells?.includes('buoy');

export class Course {
  constructor(random){
    this.random=random;
    this.pool=['jump','duck','gate','bomb'];
    this.recent=[];this.bag=[];this.sequence=[];this.lastCombo=null;
    this.untilCombo=0;this.unlocked=0;this.route=0;
  }
  pick(list){return list[Math.floor(this.random()*list.length)]}
  draw(n,meters){
    if(opening[n])return opening[n];
    const unlock=unlocks[this.unlocked];
    if(unlock&&meters>=unlock[0]){
      this.unlocked++;this.pool.push(unlock[1]);
      return unlock[1];
    }
    if(this.sequence.length)return this.sequence.shift();
    // Mix short authored runs into the shuffled solo rows. Never repeat a
    // sequence back to back or place the same obstacle on adjacent rows.
    if(meters>=2300&&this.untilCombo--<=0){
      const combo=this.pick(combos.filter(c=>meters>=c[0]&&c!==this.lastCombo&&!this.recent.includes(c[1])));
      this.lastCombo=combo;this.sequence=combo.slice(2);
      this.untilCombo=(meters<4000?5:meters<6000?4:2)+Math.floor(this.random()*3);
      return combo[1];
    }
    if(!this.bag.length)this.bag=this.pool.slice();
    let choices=this.bag.filter(k=>!this.recent.includes(k));
    if(!choices.length)choices=this.bag.filter(k=>k!==this.recent.at(-1));
    if(!choices.length)return this.pick(this.pool.filter(k=>!this.recent.includes(k)));
    const type=this.pick(choices);
    this.bag.splice(this.bag.indexOf(type),1);
    return type;
  }
  next(n,meters){
    const type=this.draw(n,meters),old=this.route;
    this.recent.push(type);
    if(this.recent.length>2)this.recent.shift();
    const adjacent=()=>old===0?(n===2?-1:this.pick([-1,1])):0;
    const row={type,lane:old,blocked:[],safeLane:old};
    if(['gate','bomb','cargo','crab'].includes(type)){
      this.route=row.safeLane=adjacent();
      row.blocked=type==='gate'||type==='cargo'?lanes.filter(l=>l!==this.route):[old];
      if(type==='cargo'||type==='crab'){
        row.cells=lanes.map(l=>row.blocked.includes(l)?type:null);
        if(type==='crab')row.from=old===0?this.pick([-1,1]):0;
      }
    }else if(type==='buoy'||type==='drone'){
      const gap=adjacent();
      row.cells=lanes.map(l=>l===gap?null:type);
    }else if(type==='split'||type==='fork'){
      const first=this.pick(['buoy','drone']),other=first==='buoy'?'drone':'buoy';
      const odd=this.pick(lanes);
      row.cells=lanes.map(l=>l===odd?other:first);
      if(type==='fork')row.cells[this.pick(lanes.filter(l=>l!==odd))+1]=null;
    }
    return row;
  }
}
