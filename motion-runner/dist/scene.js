import {coastModel,crabLane} from './coast-obstacles.js';
import {T,Fox,group,bake,box,oval,cylinder,spike,star,part,ink,white,aqua,gold,blue} from './model.js';
const tau=Math.PI*2,red=0xff2545,violet=0x8025ed;
function texture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function deck(scene){
  const tex=texture(1024,2048,(p,w,h)=>{
    p.fillStyle='#10255d';p.fillRect(0,0,w,h);
    for(let j=0;j<3;j++){
      const x=44+312*j;
      const g=p.createLinearGradient(x,0,x+312,0);
      for(const [k,c] of [[0,'#2858ba'],[.08,'#3768c4'],[.38,'#345fc3'],[.7,'#315bc0'],[1,'#2446ad']])g.addColorStop(k,c);
      p.fillStyle=g;p.fillRect(x,0,312,h);
      for(let y=0;y<h;y+=512){
        p.fillStyle='#193b9a';p.fillRect(x,y,312,3);p.fillStyle='#598ae0';p.fillRect(x,y+3,312,2);
        for(let i=0;i<2;i++){
          p.fillStyle='#85d8ff32';p.beginPath();
          const yy=y+240+i*55;
          p.moveTo(x+66,yy);p.lineTo(x+156,yy-50);p.lineTo(x+246,yy);
          p.lineTo(x+246,yy+20);p.lineTo(x+156,yy-30);p.lineTo(x+66,yy+20);p.fill();
        }
        for(const u of [x+12,x+294]){
          p.fillStyle='#c3eaff66';p.fillRect(u,y+10,5,21);p.fillRect(u,y+39,5,10);
        }
      }
      if(j){
        p.fillStyle='#162f85';p.fillRect(x-5,0,10,h);
        p.fillStyle='#9bdcff';p.fillRect(x-2,0,4,h);
        for(let y=0;y<h;y+=256){p.fillStyle='white';p.fillRect(x-5,y+60,10,99)}
      }
    }
    for(let i=0;i<2;i++){
      p.save();if(i){p.translate(w,0);p.scale(-1,1)}
      p.fillStyle='#ffcd31';p.fillRect(0,0,26,h);p.fillStyle='white';p.fillRect(29,0,9,h);
      for(let y=0;y<h;y+=128){p.fillStyle='#fff6ed';p.fillRect(0,y,26,64)}
      p.restore();
    }
    for(let i=0;i<14000;i++){p.fillStyle=i%2?'#96ddff18':'#162f7b29';p.fillRect(Math.random()*w,Math.random()*h,1,Math.random()*12)}
  });
  tex.anisotropy=4;tex.wrapT=T.RepeatWrapping;tex.repeat.y=7;
  const floor=new T.Mesh(new T.PlaneGeometry(8.04,112),new T.MeshBasicMaterial({map:tex}));
  tex.floor=floor.material;floor.rotation.x=-Math.PI/2;floor.position.z=-48;scene.add(floor);
  const rail=group(scene);
  for(const k of [-1,1]){
    for(const [y,w,h,c] of [[.02,.44,.36,white],[.26,.21,.2,blue],[.45,.19,.23,aqua],[.61,.26,.094,white]])
      box(rail,c,k*4.19,y,-48,w,h,112);
  }
  bake(rail);return tex;
}
function scenery(style){
  const g=group();
  for(const k of [-1,1]){
    for(let z=0;z<16;z+=4){
      box(g,white,k*4.18,.36,-z,.36,.78,.26);
      box(g,blue,k*4.18,.66,-z,.38,.16,.29);
      box(g,0xffae19,k*4.18,.79,-z,.29,.09,.28);
    }
    if(style===0){
      const x=k*5.12;
      cylinder(g,white,x,1.44,-3,.065,5,.065);
      box(g,k<0?0xff345f:blue,x,2.52,-3,.08,2.48,1.05);
      for(let j=0;j<3;j++)box(g,white,x,2.25+j*.39,-3,.101,.16,1.1).rotation.x=.39;
      spike(g,gold,x,4.13,-3,.125,.38,.125);
    }else if(style===1){
      const x=k*6.95;
      const tree=group(g,x,-2,-4);tree.rotation.z=k*.11;
      cylinder(tree,0x874633,0,2.68,0,.17,5.38,.17);
      // Arch the canopy outwards. Use separate folded faces along each frond.
      for(let j=0;j<11;j++){
        const leaf=group(tree,0,5.34,0);leaf.rotation.y=j*2.4;
        const color=[0x18c672,0x8ce629,0x00ad78,0x60d448][j%4];
        const p=[],length=2.68-(j%3)*.34;
        function point(i,k){
          const t=i/8,width=Math.pow(Math.sin(t*Math.PI),.75)*.41;
          p.push(width*k,Math.sin(t*Math.PI)*.72+t*((j%3)*.72-.74)-Math.abs(k)*width*.46,t*length);
        }
        for(let i=0;i<8;i++)for(const k of [-1,1]){
          const a=[[i,0],[i,k],[i+1,k],[i,0],[i+1,k],[i+1,0]];
          for(const v of a)point(...v);
          for(const v of a.reverse())point(...v);
        }
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.computeVertexNormals();
        part(leaf,geo,color,0,0,0);
      }
      for(let i=0;i<3;i++)oval(tree,0xc77723,.19*Math.sin(i*2),5.09,.19*Math.cos(i*2),.18,.19,.18);
      oval(g,0x239988,x,-2.4,-4,2.96,1.34,3.6);
      oval(g,0x98df37,x,-1.7,-4,2.8,.81,3.2);
    }else if(style===2){
      const x=k*4.76;
      box(g,ink,x,2.45,0,.54,6.9,.62);
      box(g,white,x,2.3,0,.58,5,.68);
      box(g,aqua,x,2.5,.36,.28,4,.08);
      box(g,blue,x*.83,5.48,0,2.62,.52,.82).rotation.z=k*-.76;
      box(g,aqua,x*.83,5.48,.42,2.62,.14,.06).rotation.z=k*-.76;
    }else{
      const x=k*8.8;
      const buoy=group(g,x,1,-7);buoy.rotation.z=k*.2;
      oval(buoy,k>0?0xff396a:gold,0,1.72,0,1.09,1.34,1.09);
      cylinder(buoy,white,0,1.69,0,1.11,.32,1.11);
      cylinder(buoy,ink,0,-.062,0,.32,.42,.32);
      for(const i of [-1,1])cylinder(buoy,white,i*.24,.37,0,.018,.86,.018).rotation.z=-i*.28;
    }
  }
  if(style===2){
    box(g,ink,0,6.3,0,6.69,.63,.89);box(g,aqua,0,6.11,.46,6.69,.086,.058);
    for(let i=-6;i<=6;i++)box(g,white,i*.48,6.43,.457,.325,.22,.06).rotation.z=.48;
    star(g,gold,0,6.35,.55,.61);
  }
  return bake(g);
}
function chevron(g,x,y,z,up,c=white,r=1){
  for(const k of [-1,1])box(g,c,x+k*.17*r,y,z,.48*r,.147*r,.07).rotation.z=-k*.57*up;
}
function prefab(type){
  const g=group();
  if(type==='gem'){
    for(const [z,r,c] of [[0,.32,0xff8c00],[.025,.31,gold],[.08,.253,0xff9c0e]]){
      cylinder(g,c,0,0,z,r,.087,r).rotation.x=Math.PI/2;
    }
    star(g,0xfff567,0,0,.132,.2);
    oval(g,white,-.158,.232,.11,.063,.02,.022).rotation.z=.55;
  }else if(type==='bomb'){
    oval(g,0x131536,0,.67,0,.633,.633,.633);
    cylinder(g,ink,0,1.31,0,.245,.235,.245);
    cylinder(g,red,0,1.42,0,.249,.066,.249);
    cylinder(g,0xff8626,.07,1.55,0,.046,.34,.046).rotation.z=-.5;
    star(g,gold,.16,1.775,0,.207);
    cylinder(g,red,0,.68,0,.648,.139,.648);
    for(const k of [-1,1])oval(g,0xff3c23,k*.23,.807,.568,.181,.083,.086).rotation.z=k*.39;
    for(let j=0;j<3;j++)box(g,white,(j-1)*.11,.484,.581,.071,.156,.061);
    cylinder(g,red,0,.03,0,.84,.053,.84);
    cylinder(g,ink,0,.061,0,.76,.036,.76);
  }else if(type==='gate'){
    box(g,ink,0,1.21,0,2.29,2.42,1.08);
    box(g,0x008eae,0,1.24,.47,2.11,2.29,.28);
    box(g,ink,0,1.21,.586,1.79,1.88,.16);
    for(const k of [-1,1]){
      box(g,aqua,k*1.029,1.27,.633,.09,2.18,.16);
      box(g,0xff4858,0,1.23,.712,1.54,.248,.112).rotation.z=k*.785;
    }
    for(const y of [.157,2.36])box(g,white,0,y,0,2.37,.18,1.31);
  }else if(type==='jump'||type==='duck'){
    const up=type==='jump',y=up?.512:1.96,c=up?0xff4621:violet;
    for(const k of [-1,1]){
      box(g,ink,k*3.574,y*.5,0,.38,y+.91,.49);
      box(g,c,k*3.574,y*.5,.252,.31,y+.88,.029);
      box(g,white,k*3.574,y+.47,0,.4,.15,.53);
    }
    box(g,ink,0,y,0,7.1,.88,.439);
    box(g,c,0,y,.109,7.07,.752,.423);
    for(const k of [-1,1])box(g,up?gold:0xff8eff,0,y+k*.349,.327,7.05,.072,.03);
    for(let i=-3;i<=3;i++)chevron(g,i*1.01,y,.36,up?1:-1,white,1.05);
  }else if(['cargo','buoy','drone','rotor','crab','target'].includes(type)){
    coastModel(g,type,chevron);
  }else{
    part(g,new T.TorusGeometry(.695,.055,7,32),gold,0,0,0);
    if(type==='chest'){
      box(g,0xf15116,0,0,0,.91,.641,.61);
      cylinder(g,0xe53d22,0,.196,0,.308,.9,.32).rotation.z=Math.PI/2;
      for(const k of [-1,1]){
        box(g,gold,k*.347,.021,0,.101,.78,.65);
        box(g,gold,0,k*.19-.12,0,.939,.075,.679);
      }
      star(g,0xfff452,0,.04,.36,.216);
    }else if(type==='heart'){
      for(const k of [-1,1])oval(g,red,k*.153,0,0,.285,.459,.24).rotation.z=-k*.69;
      oval(g,white,-.211,.243,.19,.092,.035,.044);
    }else{
      part(g,new T.TorusGeometry(.322,.145,10,20,Math.PI),red,0,.05,0);
      for(const k of [-1,1]){
        box(g,red,k*.322,-.096,0,.287,.333,.26);
        box(g,aqua,k*.322,-.32,0,.297,.13,.27);
      }
    }
  }
  return bake(g).children[0].geometry;
}
export class World {
  constructor(canvas){
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.canvas=canvas;
    const scene=this.scene=new T.Scene();
    scene.background=new T.Color(0x50bfff);
    const sky=this.sky={day:{value:null},nextSky:{value:null},ratio:{value:0},crop:{value:new T.Vector4(1,1,0,0)}};
    const panorama=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:sky,depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 v;uniform vec4 crop;void main(){v=uv*crop.xy+crop.zw;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:`uniform sampler2D day,nextSky;uniform float ratio;varying vec2 v;
        void main(){
          vec4 light=texture2D(day,v);
          if(ratio>.001)light=mix(light,texture2D(nextSky,v),ratio);
          gl_FragColor=light;
          #include <colorspace_fragment>
        }`
    }));
    panorama.visible=false;panorama.frustumCulled=false;panorama.renderOrder=-5;scene.add(panorama);
    this.skies=[];
    const loader=new T.TextureLoader();
    ['coast','dusk','aurora'].forEach((name,i)=>loader.load('./'+name+'.png',tex=>{
      tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
      this.skies[i]=tex;renderer.initTexture(tex);
      if(i===0)panorama.visible=true;
    }));
    this.tones=[
      [0x8cdfff,0xfff6de,0xb7e8ff,0xffffff],
      [0xff9d82,0xffc295,0xff72ab,0xffc5fa],
      [0x392792,0xbfceff,0x4ffffe,0xb098fe]
    ].map(row=>row.map(c=>new T.Color(c)));
    this.camera=new T.PerspectiveCamera(52,1,.09,123);
    scene.fog=new T.Fog(0x8cdfff,24,78);
    scene.add(new T.HemisphereLight(0xfffaff,0xd1ceff,1.64));
    const sun=new T.DirectionalLight(0xfff6de,2.01);sun.position.set(-6,10,4);scene.add(sun);
    const rim=new T.DirectionalLight(0xb7e8ff,1.7);rim.position.set(3,5,-5);scene.add(rim);
    this.sun=sun;this.rim=rim;this.deck=deck(scene);
    const kit=[0,1,2,3].map(scenery);
    this.tiles=Array.from({length:8},(_,i)=>{const g=kit[[2,0,1,3,0,1,2,1][i]].clone();scene.add(g);return g});
    this.fox=new Fox(scene);
    const shade=texture(128,128,p=>{
      const g=p.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#050d46be');g.addColorStop(.72,'#10166f77');g.addColorStop(1,'#00166100');p.fillStyle=g;p.fillRect(0,0,128,128);
    });
    this.shadow=new T.Mesh(new T.PlaneGeometry(1.71,1.24),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
    this.shadow.rotation.x=-Math.PI/2;scene.add(this.shadow);
    this.shield=new T.Mesh(new T.SphereGeometry(1.32,24,16),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:'varying float f;void main(){vec4 v=modelViewMatrix*vec4(position,1.);f=1.-max(dot(normalize(normalMatrix*normal),normalize(-v.xyz)),0.);gl_Position=projectionMatrix*v;}',
      fragmentShader:'varying float f;void main(){gl_FragColor=vec4(.28,1.,1.,.025+.95*pow(f,2.8));}'
    }));scene.add(this.shield);
    this.batch={};this.matrix=new T.Object3D();
    const material=new T.MeshPhongMaterial({vertexColors:true,shininess:48,specular:0x383154});
    for(const key of ['jump','duck','gate','bomb','gem','chest','heart','magnet','cargo','buoy','drone','rotor','crab','target']){
      const batch=this.batch[key]=new T.InstancedMesh(prefab(key),material,40);
      batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch);
    }
    this.quality=1;this.resize();window.addEventListener('resize',()=>this.resize());
  }
  resize(){
    const w=innerWidth,h=innerHeight,a=w/h;
    const scale=Math.min(devicePixelRatio,1.5,Math.sqrt(2080000/(w*h)))*this.quality;
    this.renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
    this.camera.aspect=a;this.camera.fov=a<.9?61:52;this.camera.updateProjectionMatrix();
    if(this.sky){
      const x=Math.min(1,a/1.778),y=Math.min(1,1.778/a);
      this.sky.crop.value.set(x,y,(1-x)*.5,Math.min(1-y,.7-.58*y));
    }
  }
  tune(ms){
    if(ms>80)return;
    this.samples=(this.samples||0)+1;this.cost=(this.cost||0)+ms;
    if(this.samples<120)return;
    const mean=this.cost/this.samples;this.samples=this.cost=0;
    const q=mean>21?Math.max(.65,this.quality-.13):mean<17?Math.min(1,this.quality+.04):this.quality;
    if(q!==this.quality){this.quality=q;this.resize()}
  }
  place(type,x,y,z,yaw=0,roll=0){
    const b=this.batch[type],m=this.matrix;
    m.position.set(x,y,z);m.rotation.set(0,yaw,roll);m.updateMatrix();
    b.setMatrixAt(b.count++,m.matrix);
  }
  update(g,dt,shock=0){
    const s=g.travel,t=g.time;
    const i=Math.floor(s/250)%3,k=(i+1)%3,f=T.MathUtils.smoothstep(s%250,208,250);
    this.sky.day.value=this.skies[i]||this.skies[0];
    this.sky.nextSky.value=this.skies[k]||this.sky.day.value;
    this.sky.ratio.value=f;
    this.scene.fog.color.lerpColors(this.tones[i][0],this.tones[k][0],f);
    this.sun.color.lerpColors(this.tones[i][1],this.tones[k][1],f);
    this.rim.color.lerpColors(this.tones[i][2],this.tones[k][2],f);
    this.deck.floor.color.lerpColors(this.tones[i][3],this.tones[k][3],f);
    this.fox.animate(g,dt);
    const x=this.fox.root.position.x,j=g.jumpHeight;
    this.shadow.position.set(x+.095,.015,.035);this.shadow.scale.setScalar(1-j*.185);
    this.shield.position.set(x,1.09+j,0);this.shield.visible=g.shield;
    // During recovery pulse the contact shadow instead of hiding the runner.
    this.shadow.material.opacity=g.invincible ? .68+.29*Math.cos(g.invincible*12) : 1;
    this.deck.offset.y=(s%16)/16;
    this.tiles.forEach((tile,i)=>{
      tile.position.z=((s-i*16+1024+32)%128)-96;
      tile.visible=tile.position.z>-70&&tile.position.z<24;
    });
    const m=this.matrix;
    for(const b of Object.values(this.batch))b.count=0;
    for(const o of g.objects){
      const depth=g.depth(o);
      if(depth>72)break;
      if(o.done||depth<-.45)continue;
      const gap=o.s-g.distance;
      if(o.cells){
        for(let i=0;i<3;i++){
          const kind=o.cells[i],x=(i-1)*2.45;
          if(!kind)continue;
          if(kind==='drone'){
            const y=.06*Math.sin(t*5+i);
            this.place(kind,x,y,-depth);
            for(const k of [-1,1])this.place('rotor',x+.79*k,2.47+y,-depth,k*t*19);
          }else if(kind==='crab'){
            this.place('target',x,0,-depth);
            this.place(kind,2.45*crabLane(o,gap,g.boost),.052+.049*Math.sin(t*15),-depth,0,.055*Math.sin(t*12));
          }else this.place(kind,x,0,-depth);
        }
        continue;
      }
      const b=this.batch[o.type],coin=o.type==='gem';
      m.rotation.set(0,coin?.68*Math.sin(t*4+o.s*.36):o.air?.28*Math.sin(t*3):0,0);
      const y=coin?.69+.069*Math.sin(t*5+gap)+(o.lift||0):o.air?2.38+.132*Math.sin(t*3.5):0;
      const lanes=o.type==='gate'?o.blocked:[o.type==='jump'||o.type==='duck'?0:o.lane];
      for(const l of lanes){
        m.position.set(coin&&g.magnet&&gap<6?T.MathUtils.lerp(x,l*2.45,Math.max(0,(gap-2.4)/3.6)):l*2.45,y,-depth);
        m.updateMatrix();b.setMatrixAt(b.count++,m.matrix);
      }
    }
    for(const b of Object.values(this.batch))if(b.count)b.instanceMatrix.needsUpdate=true;
    const c=this.camera,portrait=c.aspect<.9;
    this.pan=(this.pan||0)+(x-(this.pan||0))*(1-Math.exp(-dt*6));
    const zoom=portrait?Math.max(0,3.8/c.aspect-4):0;
    c.position.set(this.pan*(portrait?.58:.27)+shock*Math.sin(t*79),3.27+j*.36+zoom*.52+shock*Math.sin(t*66),5.9+zoom);
    c.rotation.set(-.21-zoom*.019-j*.014,0,this.fox.bank*.023+shock*.15*Math.cos(t*71));
    this.renderer.render(this.scene,c);
  }
}
