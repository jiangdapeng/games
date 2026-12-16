import * as T from './vendor/three.module.js';
export {T};
const sphere=new T.SphereGeometry(1,20,14),block=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,20);
export const coat=0xff7014,ink=0x14204a,blue=0x1752ea,white=0xfff9e8,aqua=0x10ebff,gold=0xffcf14;
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g;
}
const paint=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x171525});
export function part(g,geo,c,x,y,z,w=1,h=1,d=1){
  const m=new T.Mesh(geo,paint);m.position.set(x,y,z);m.scale.set(w,h,d);m.userData.tint=c;g.add(m);return m;
}
export const oval=(g,c,...args)=>part(g,sphere,c,...args);
export const box=(g,c,...args)=>part(g,block,c,...args);
export const cylinder=(g,c,...args)=>part(g,tube,c,...args);
export function spike(g,c,x,y,z,w,h,d){return part(g,new T.ConeGeometry(1,1,14),c,x,y,z,w,h,d)}
export function star(g,c,x,y,z,r){
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,d=i%2?.48:1;
    s[i?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d);
  }
  s.closePath();
  return part(g,new T.ExtrudeGeometry(s,{depth:.12,bevelThickness:.055,bevelSize:.05,bevelSegments:2}),c,x,y,z,r,r,r);
}
// Merge rigid parts once, preserving indexed vertices, face normals and local pivots.
export function bake(g){
  const pos=[],normal=[],color=[],idx=[],v=new T.Vector3(),mat=new T.Matrix3(),rgb=new T.Color();
  g.updateWorldMatrix(true,true);
  const inv=g.matrixWorld.clone().invert();
  g.traverse(m=>{
    if(!m.isMesh)return;
    const geo=m.geometry,a=geo.attributes,base=pos.length/3;
    const transform=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld);
    mat.getNormalMatrix(transform);rgb.set(m.userData.tint);
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(transform);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,i).applyNormalMatrix(mat);normal.push(v.x,v.y,v.z);
      color.push(rgb.r,rgb.g,rgb.b);
    }
    if(geo.index)for(const i of geo.index.array)idx.push(base+i);
    else for(let i=0;i<a.position.count;i++)idx.push(base+i);
  });
  const geo=new T.BufferGeometry();
  for(const [name,data] of Object.entries({position:pos,normal,color}))geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
  geo.setIndex(idx);
  g.clear();g.add(new T.Mesh(geo,paint));return g;
}
function tail(parent){
  const root=group(parent,0,.03,.16);
  const rings=[[0,.075],[.14,.115],[.32,.17],[.53,.215],[.67,.218],[.82,.184],[1,.105],[1.17,.005]];
  const p=[],c=[],n=20;
  function point(i,j){
    const [z,r]=rings[i],a=j*Math.PI*2/n;
    const t=z+(i===5?.055*Math.sin(a*5):0);
    p.push(r*Math.cos(a),r*Math.sin(a)+.47*t*t,t);
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
    const rgb=new T.Color(i>=5?white:i<2?0xd94610:coat);
    for(const [k,l] of [[i,j],[i,j+1],[i+1,j],[i+1,j],[i,j+1],[i+1,j+1]]){
      point(k,l);c.push(rgb.r,rgb.g,rgb.b);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();root.add(new T.Mesh(geo,paint));return root;
}
export class Fox {
  constructor(scene){
    const root=this.root=group(scene),waist=this.waist=group(root,0,.72,0);
    const torso=this.torso=group(waist);
    oval(torso,ink,0,0,0,.265,.18,.2);
    oval(torso,blue,0,.265,0,.29,.365,.235);
    cylinder(torso,0x102f98,0,.052,0,.269,.099,.211);
    cylinder(torso,white,0,.09,0,.272,.032,.213);
    oval(torso,0x0f38bd,0,.46,.095,.33,.184,.245);
    oval(torso,blue,0,.487,.1,.338,.163,.26);
    star(torso,gold,0,.22,.24,.114);bake(torso);
    const head=this.head=group(torso,0,.88,0);
    oval(head,coat,0,0,0,.452,.401,.4);
    oval(head,white,0,-.144,-.13,.463,.212,.319);
    oval(head,ink,0,-.12,-.454,.069,.041,.031);
    oval(head,ink,0,.09,0,.483,.369,.123);
    oval(head,aqua,0,.108,0,.474,.36,.08);
    for(const k of [-1,1]){
      const ear=group(head,.288*k,.37,-.073);ear.rotation.z=-k*.29;
      spike(ear,0x782521,0,.056,0,.199,.49,.146);
      spike(ear,coat,0,.027,.013,.205,.425,.149);
      spike(ear,0xffab94,0,.036,-.064,.117,.329,.088);
      oval(head,ink,.196*k,-.018,-.348,.064,.09,.046);
      oval(head,white,.18*k,.012,-.391,.019,.022,.01);
      for(let i=0;i<2;i++)spike(head,white,k*(.4-i*.04),-.14-i*.064,-.017,.079,.253,.108).rotation.z=-k*(1.18+i*.25);
      for(const [x,r,c] of [[.413,.226,ink],[.478,.214,aqua],[.52,.173,0x14318b]]){
        cylinder(head,c,x*k,-.018,.018,r,.082,r).rotation.z=Math.PI/2;
      }
      star(head,gold,.56*k,-.018,.018,.112).rotation.y=k*Math.PI/2;
    }
    for(let i=0;i<3;i++)spike(head,coat,(i-1)*.08,.338,-.214,.091,.26,.135).rotation.z=-.7;
    bake(head);
    this.tail=tail(waist);this.limbs=[];
    for(const k of [-1,1]){
      const arm=group(torso,k*.279,.398,0);
      oval(arm,blue,k*.046,-.123,0,.129,.224,.133);
      cylinder(arm,white,k*.053,-.21,0,.122,.044,.126);
      cylinder(arm,ink,k*.053,-.266,0,.099,.055,.109);bake(arm);
      const hand=group(arm,k*.056,-.29,0);
      oval(hand,coat,0,-.079,0,.082,.145,.086);
      oval(hand,ink,0,-.216,0,.11,.14,.118);
      cylinder(hand,aqua,0,-.139,0,.107,.046,.111);
      oval(hand,coat,0,-.298,0,.103,.081,.106);bake(hand);
      const leg=group(waist,k*.14,0,0);
      oval(leg,ink,0,-.122,0,.127,.208,.142);
      cylinder(leg,0x263778,0,-.238,0,.117,.073,.13);
      oval(leg,coat,0,-.284,0,.089,.095,.09);bake(leg);
      const shin=group(leg,0,-.3,0);
      cylinder(shin,white,0,-.114,0,.09,.213,.095);
      cylinder(shin,aqua,0,-.066,0,.096,.039,.1);
      oval(shin,blue,0,-.242,-.044,.136,.135,.209);
      oval(shin,white,0,-.312,-.062,.15,.086,.249);
      oval(shin,coat,0,-.354,-.064,.141,.056,.237);
      box(shin,aqua,0,-.241,.154,.127,.043,.019);bake(shin);
      this.limbs.push({k,arm,hand,leg,shin});
    }
    this.phase=0;this.low=0;this.high=0;this.bank=0;
  }
  animate(g,dt){
    const jump=g.jumpHeight,air=Math.min(1,jump*2);
    // Let the stride length grow with speed instead of spinning the legs.
    this.phase+=(6.1+Math.min(g.speed,14.5)*.94+2.1*(g.rate-1))*dt;
    const t=this.phase,s=Math.sin(t),follow=1-Math.exp(-dt*21);
    this.low+=((g.crouch&&!air?1:0)-this.low)*follow;
    this.high+=((g.reachUntil>g.time?1:0)-this.high)*follow;
    this.bank+=((g.lane-g.lanePosition)-this.bank)*follow;
    const down=this.low,bank=this.bank;
    this.root.position.set(g.lanePosition*2.45,jump,0);
    this.waist.position.y=.695+.073*s*s-.357*down;
    this.waist.rotation.z=-bank*.21;
    this.torso.rotation.set(-.21-.88*down-.14*air,.135*s,-.06*s);
    this.head.rotation.set(.17+.27*down+.03*Math.cos(t*2),-.1*s-bank*.3,.066*s);
    this.tail.rotation.set(.22+.165*Math.sin(2*t)-.35*air,.56+.36*Math.sin(t-.7),0);
    for(const {k,arm,hand,leg,shin} of this.limbs){
      const reach=k===1?this.high:0;
      arm.rotation.set(-k*s*.94+.21+.59*down+reach*2.45,0,k*(.21+air*1.05+.25*down+.5*reach));
      hand.rotation.x=1.05-.89*reach-.75*air;
      leg.rotation.x=(k*s*.93+.24)*(1-down)*(1-air)+air*(.47+k*.63)+down*(1.26+k*.4);
      shin.rotation.x=-(.23+Math.max(0,k*Math.cos(t))*.99)*(1-down)-.7*air-down*(.65-k*.45);
    }
  }
}
