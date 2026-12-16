import {T,box,cylinder,part,ink,white,aqua,gold} from './model.js';

const orange=0xff4a09,purple=0x8520ed,coral=0xff343e;
const sphere=new T.SphereGeometry(1,12,8);
const bulb=(g,color,...args)=>part(g,sphere,color,...args);
const hoop=(g,color,x,y,z,r,tube)=>part(g,new T.TorusGeometry(r,tube,6,24),color,x,y,z);

export function coastModel(g,type,chevron){
  switch(type){
    case 'cargo':{
      // Ribbed harbour freight with reinforced corners and hazard placards.
      box(g,ink,0,1.14,0,2.19,2.28,1.42);
      box(g,0x008899,0,1.14,.69,2.08,2.08,.16);
      for(let j=-4;j<=4;j++)box(g,0x11c2c3,j*.214,1.14,.77,.117,1.88,.1);
      for(const k of [-1,1]){
        box(g,0x00a8ae,k*1.08,1.14,0,.12,1.99,1.38);
        box(g,0x9bfff9,k*1.02,1.14,.81,.09,2,.09);
        box(g,0xffa412,0,1.14+k*1.03,0,2.29,.21,1.66);
        for(const h of [-1,1]){
          box(g,ink,k*1.01,1.14+h*1.03,.82,.25,.23,.095);
          box(g,white,k*1.01,1.14+h*1.03,.874,.12,.07,.03);
        }
      }
      box(g,white,0,1.14,.86,1.19,1.19,.08).rotation.z=Math.PI/4;
      box(g,ink,0,1.14,.92,1.07,1.07,.08).rotation.z=Math.PI/4;
      for(const k of [-1,1])box(g,coral,0,1.14,.982,.92,.2,.06).rotation.z=k*Math.PI/4;
      break;
    }
    case 'buoy':{
      cylinder(g,orange,0,.45,0,.41,1.87,.41).rotation.z=Math.PI/2;
      for(const k of [-1,1]){
        bulb(g,orange,k*.93,.45,0,.23,.405,.405);
        cylinder(g,white,k*.8,.45,0,.419,.19,.419).rotation.z=Math.PI/2;
        cylinder(g,gold,k*.55,.45,0,.421,.07,.421).rotation.z=Math.PI/2;
        hoop(g,ink,k*.81,.46,0,.46,.04).rotation.y=Math.PI/2;
      }
      box(g,0xd92604,0,.48,.39,.95,.52,.08);
      chevron(g,0,.5,.45,1,white,1.16);
      break;
    }
    case 'drone':{
      for(const k of [-1,1]){
        box(g,ink,k*.62,2.15,0,.72,.14,.17);
        cylinder(g,purple,k*.79,2.28,0,.36,.18,.36);
        cylinder(g,0xff80ff,k*.79,2.22,0,.366,.045,.366);
        cylinder(g,white,k*.79,2.39,0,.082,.16,.082);
        bulb(g,aqua,k*.91,2.27,.351,.082,.047,.037);
      }
      bulb(g,purple,0,1.98,0,.74,.49,.51);
      bulb(g,ink,0,2.09,.27,.64,.275,.3);
      for(const k of [-1,1])bulb(g,aqua,k*.243,2.12,.555,.071,.104,.033);
      box(g,purple,0,1.69,.36,1.22,.45,.19);
      chevron(g,0,1.7,.5,-1,white,1.13);
      break;
    }
    case 'rotor':
      for(const a of [0,Math.PI/2])box(g,ink,0,0,0,.72,.045,.09).rotation.y=a;
      cylinder(g,gold,0,.035,0,.09,.07,.09);
      break;
    case 'target':
      cylinder(g,0xa41444,0,.024,0,1.05,.04,1.05);
      hoop(g,0xff3649,0,.055,0,.966,.069).rotation.x=Math.PI/2;
      for(const k of [-1,1])box(g,0xffc347,0,.057,0,1.42,.025,.21).rotation.y=k*.785;
      break;
    case 'crab':
      bulb(g,coral,0,.621,0,.72,.488,.51);
      bulb(g,0xffb454,0,.518,.166,.546,.316,.39);
      for(const k of [-1,1]){
        for(let j=0;j<3;j++){
          const z=j*.35-.34;
          box(g,0xf52638,k*.675,.36,z,.47,.14,.14).rotation.z=k*.43;
          box(g,orange,k*.936,.282,z,.14,.445,.14).rotation.z=k*.43;
        }
        cylinder(g,coral,k*.282,1.058,0,.082,.36,.082);
        bulb(g,white,k*.282,1.235,0,.195,.207,.195);
        bulb(g,ink,k*.282,1.23,.14,.119,.137,.082);
        bulb(g,white,k*.282-.033,1.274,.21,.041,.047,.017);
        box(g,0xf42337,k*.697,.776,0,.58,.18,.2).rotation.z=k*.84;
        bulb(g,coral,k*.93,1.068,0,.269,.229,.19);
        for(const h of [-1,1])bulb(g,coral,k*.93+h*.142,1.236,0,.124,.212,.141).rotation.z=-h*.39;
        bulb(g,white,k*.891,1.1,.17,.073,.036,.021);
      }
      bulb(g,ink,0,.63,.547,.127,.057,.025);
      break;
  }
}

// The destination is fixed when the row is generated. Settle before the
// last second of approach, even at maximum effort.
export function crabLane(row,gap,boost){
  const x=Math.max(0,Math.min(1,(gap/boost-15)/10));
  return row.lane+(row.from-row.lane)*x*x*(3-2*x);
}
