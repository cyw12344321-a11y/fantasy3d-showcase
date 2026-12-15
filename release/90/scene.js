/* Sculpted coastal evergreens. Each sprig is grown at the end of a woody
   branch. The same leaf atlas and the same trees are used at all qualities. */
(function(){
 'use strict';
 const {sin,cos,min,max,hypot,PI}=Math;
 function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
 function atlas(T,bark){
  const n=bark?128:256,bytes=new Uint8Array(n*n*4),random=rng(43626);
  if(bark){
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n*2*PI,v=j/n*2*PI,k=(j*n+i)*4;
    const x=u+.032*sin(v+2*u)+.017*cos(v*3-u*5)+.011*sin(6*v+7*u);
    const split=max(0,cos(17*x+sin(u*8)+.41*cos(v*2+u*2)))**8;
    const l=.96+.067*sin(x*7)+.09*sin(31*x+v)+.18*(random()-.5)-.33*split;
    bytes[k]=147*l;bytes[k+1]=110*l;bytes[k+2]=81*l;bytes[k+3]=255;
   }
  }else{
   // Lancets with a lighter midrib and a darker half blade. Fill transparent
   // texels with leaf colour too so distant mips never develop black fringes.
   for(let k=0;k<bytes.length;k+=4){bytes[k]=119;bytes[k+1]=160;bytes[k+2]=82;}
   function mark(x,y,a,r,w,l,twig=false){
    const c=cos(a),s=sin(a),u=r*2;
    const extentX=Math.ceil(Math.abs(r*c)+Math.abs(w*s)),extentY=Math.ceil(Math.abs(r*s)+Math.abs(w*c));
    for(let j=max(1,Math.floor(y-extentY));j<min(255,y+extentY);j++)for(let i=max(1,Math.floor(x-extentX));i<min(255,x+extentX);i++){
     const t=((i-x)*c+(j-y)*s)/u+.5;
     if(t<0||t>1)continue;
     const side=((j-y)*c-(i-x)*s)/w;
     if(Math.abs(side)>(twig?1:4*t*(1-t)*(1.13-.27*t)))continue;
     const k=(j*n+i)*4,light=l*(twig?1:.81+t*.25+(side<0?.07:-.065)+(Math.abs(side)<.09?.13:0));
     bytes[k]=(twig?105:124)*light;bytes[k+1]=(twig?100:163)*light;bytes[k+2]=(twig?63:78)*light;bytes[k+3]=255;
    }
   }
   for(let b=0;b<26;b++){
    const angle=2.4*b+.23*random(),x=128+cos(angle)*(65+random()*41),y=125+sin(angle)*(57+random()*46);
    const dx=x-128,dy=y-99,a=Math.atan2(dy,dx);
    mark((128+x)*.5,(99+y)*.5,a,hypot(dx,dy)*.51,1.7,.9,true);
    for(let j=0;j<19;j++){
     const t=.16+random()*.89,theta=a+(j%2?1:-1)*(.3+random()*1.5),d=6+random()*15;
     const py=99+t*dy+sin(theta)*d;
     mark(128+t*dx+cos(theta)*d,py,theta,7+random()*7,3+random()*3.2,.56+.31*t+.0012*py+.25*random());
    }
   }
  }
  const t=new T.DataTexture(bytes,n,n);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  if(bark)t.wrapS=t.wrapT=T.RepeatWrapping;
  t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.needsUpdate=true;return t;
 }
 function form(T,variant,near,lower=false){
  const rnd=rng(2798+variant*7073),V=(x,y,z)=>new T.Vector3(x,y,z);
  const make=()=>({p:[],c:[],uv:[],i:[],n:[]}),wood=make(),leaves=make();
  function pack(a){
   const g=new T.BufferGeometry();g.setIndex(a.i);
   for(const [k,key,d]of[['position','p',3],['color','c',3],['uv','uv',2],['normal','n',3]])
    g.setAttribute(k,new T.Float32BufferAttribute(a[key],d));
   g.computeBoundingSphere();return g;
  }
  function stem(points,radii,n){
   let side=V(.9,0,.435),length=0;
   for(let j=0;j<points.length;j++){
    const a=points[j],prev=points[max(j-1,0)],next=points[min(points.length-1,j+1)];
    const dir=next.clone().sub(prev).normalize(),across=V().crossVectors(dir,side).normalize();
    side=V().crossVectors(across,dir).normalize();
    length+=a.distanceTo(prev);
    for(let i=0;i<=n;i++){
     const ang=2*PI*i/n,d=side.clone().multiplyScalar(cos(ang)).addScaledVector(across,sin(ang));
     const k=wood.p.length/3,r=radii[j]*(1+.044*sin(ang*3+.5*j));
     const tone=.66+.11*cos(ang)+.086*sin(ang*4)+.15*min(1,a.y*.8);
     wood.p.push(a.x+r*d.x,a.y+r*d.y,a.z+r*d.z);wood.n.push(d.x,d.y,d.z);
     wood.uv.push(i/n,length*.43);wood.c.push(tone,tone,tone);
     if(j&&i<n)wood.i.push(k-n-1,k-n,k,k-n,k+1,k);
    }
   }
  }
  // The two crown resolutions share all tips and silhouette-defining sprays.
  function spray(center,angle,w,h,tilt,tone){
   const k=leaves.p.length/3;
   for(const [dx,dy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){
    const a=dx*w,b=dy*h*sin(tilt),x=center.x+a*cos(angle)-b*sin(angle),z=center.z+a*sin(angle)+b*cos(angle);
    const y=center.y+dy*h*cos(tilt),light=tone*(1+dy*.17);
    leaves.p.push(x,y,z);leaves.c.push(light*(.94+dy*.065),light,light*(1.12-dy*.09));
    leaves.uv.push((dx+1)*.5,(dy+1)*.5);
    const normal=V(.31*x+(x-center.x)*.51,.91+.35*dy,.31*z+(z-center.z)*.51).normalize();
    leaves.n.push(normal.x,normal.y,normal.z);
   }
   leaves.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  const spine=[V(0,-.70,0),V(.02,.095,.012),V(-.048,1.52,.015),V(0,2.8,0),V(.19,3.75,-.03),V(-.1,5,.13),V(-.28,6.48,.21),V(.11,7.68,.09),V(.19,8.82,0)];
  if(lower){
   stem([...spine.slice(0,4),V(.074,3.16,-.012)],[.395,.34,.266,.225,.08],near?9:5);
   if(near)for(let i=0;i<6;i++){
   const a=i*2.4;
   stem([V(.13*cos(a),.41,.13*sin(a)),V(.25*cos(a),.085,.25*sin(a)),V(.59*cos(a+.17),-.11,.59*sin(a+.17)),V(.91*cos(a+.28),-.43,.91*sin(a+.28))],[.132,.147,.092,.018],5);
  }
   return pack(wood);
  }
  stem([V(0,2.55,0),...spine.slice(3)],[.068,.19,.21,.17,.12,.081,.02],near?10:5);
  const count=variant?12:15;
  for(let i=0;i<count;i++){
   const t=i/(count-1),ang=i*2.4+variant*.63+.43*rnd(),j=3+Math.floor(t*4.9);
   const base=spine[j].clone().lerp(spine[j+1],t*4.9%1);
   const radius=(1.36+rnd()*.45)*Math.sqrt(1-t*t),lift=4.24+4.6*t+.55*rnd();
   const tip=V(cos(ang)*radius,lift,sin(ang)*radius);
   const mid=base.clone().lerp(tip,.48);mid.y-=.20;
   mid.x+=cos(ang+1.35)*.21;mid.z+=sin(ang+1.35)*.21;
   const fork=tip.clone().add(V(cos(ang+1.7)*.73,.38,sin(ang+1.7)*.73));
   const join=mid.clone().lerp(fork,.58);join.y+=.21;
   const size=(.95+.28*rnd())*(1-.15*t),core=tip.clone().lerp(base,.13);
   const hue=.44+.37*t+.13*rnd();
   stem(near?[base,mid,tip]:[base,tip],near?[.115-.047*t,.067,.012]:[.12-.05*t,.014],near?5:3);
   if(near)stem([mid,join,fork],[.065,.032,.009],4);
   for(let q=0;q<3;q++){
    const a=ang+q*1.13;
    spray(core,a,1.16*size,(variant?.90:1.07)*size,q===2?1.35:(q%2?-.64:.5),hue);
   }
   spray(fork,ang+.5,.78*size,.67*size,.74,hue*1.16);
   if(near){
    for(let q=0;q<7;q++){
     const theta=2.4*q+ang,dy=sin(q*1.77+ang);
     const offset=V(cos(theta)*.67*size,.52*dy*size,sin(theta)*.67*size);
     spray(core.clone().add(offset),theta+1.1,.59*size,.54*size,1.05+dy*.32,hue*(1.03+.21*dy));
    }
    spray(fork,ang+1.95,.67*size,.77*size,-.51,hue*1.15);
   }
  }
  return {wood:pack(wood),leaves:pack(leaves)};
 }
 function create(T,world,parent,N,options={}){
  const root=new T.Group();root.name='Coastal woodland';parent.add(root);
  const clock={value:0},branches=new T.MeshStandardMaterial({map:atlas(T,true),roughness:1,vertexColors:true});
  const leafMap=atlas(T,false),depths=new Map();
  function wind(m,lit){
   m.customProgramCacheKey=()=> 'coastal-canopy-3-'+lit;
   m.onBeforeCompile=s=>{
    s.uniforms.qtTreeTime=clock;
    s.vertexShader='uniform float qtTreeTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec2 origin=instanceMatrix[3].xz;
     float wind=qtTreeTime*.95+dot(origin,vec2(.123,.252));
     float swing=sin(wind)+.44*sin(wind*1.7+position.z);
     float breeze=sin(wind*3.4+position.x*2.5+position.y);
     transformed.x+=position.y*.006*swing;
     transformed.y+=.022*uv.y*breeze;`);
    if(lit)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     normal*=faceDirection;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     #if NUM_HEMI_LIGHTS > 0
      totalEmissiveRadiance+=diffuseColor.rgb*.13*hemisphereLights[0].skyColor.g;
     #endif`);
   };
  }
  function foliage(alphaTest){
   const o={map:leafMap,alphaTest,side:T.DoubleSide};
   const m=new T.MeshStandardMaterial({...o,roughness:.94,vertexColors:true});
   const d=new T.MeshDepthMaterial({...o,depthPacking:T.RGBADepthPacking});wind(d,false);depths.set(m,d);
   wind(m,true);options.coatSnow?.(m);return m;
  }
  options.coatSnow?.(branches);
  const nearMat=foliage(.36),farMat=foliage(.24);
  const trees=options.trees||N.islandTrees,meshes=[],records=[],pose=new T.Object3D(),tint=new T.Color();
  function batch(g,m,label,near){
   const obj=new T.InstancedMesh(g,m,max(1,trees.length));
   obj.name=label;obj.layers.set(1);obj.receiveShadow=true;obj.castShadow=near;obj.count=0;
   if(depths.has(m))obj.customDepthMaterial=depths.get(m);
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
   meshes.push(obj);root.add(obj);return obj;
  }
  const bases=[false,true].map(near=>batch(form(T,0,near,true),branches,near?'Root flare and trunk bases':'Distant trunk bases',near));
  const templates=[0,1].map(i=>[false,true].map(near=>{
   const tree=form(T,i,near),suffix=(near?' near ':' distant ')+i;
   return {wood:batch(tree.wood,branches,'Forked evergreen trunks'+suffix,near),leaves:batch(tree.leaves,near?nearMat:farMat,'Wind-swept evergreen canopy'+suffix,near)};
  }));
  world.cameraObstacles||=[];
  for(const [i,t] of trees.entries()){
   const y=N.islandHeight(t.x,t.z),seed=t.seed||0;
   if(!Number.isFinite(y))continue;
   // Separate the lower trunk from the crown. A tall specimen with a
   // slender collider should keep its crown, not inherit a thick base.
   const join=max(2.46,.28*t.height),sy=(t.height-join)/7.2;
   const spread=(t.canopyRadius||min(3.58,t.height*.46))/3.27,base=t.radius/.37;
   pose.position.set(t.x,y-.02,t.z);pose.rotation.y=seed*PI*2;
   pose.scale.set(base,join/2.8,base);pose.updateMatrix();
   const lower=pose.matrix.clone();
   pose.position.y+=join-2.8*sy;
   pose.scale.set(spread,sy,spread);pose.updateMatrix();
   const matrix=pose.matrix.clone();
   tint.setRGB(.82+seed*.35,.92+sin(seed*5)*.08,.84+cos(seed*5)*.32);
   records.push({x:t.x,z:t.z,y,near:false,variant:i%2,matrix,lower,tint:tint.clone(),tree:t});
   world.cameraObstacles.push({x:t.x,z:t.z,y:y+t.height*.33,hx:t.radius,hz:t.radius,hy:t.height*.33,label:'Evergreen trunk'});
  }
  let quality=options.quality||'normal',last=null,force=true,select=null;
  const state={style:'coastal-evergreen-3',trees:records.length,nearTrees:0,farTrees:0,triangles:0,drawCalls:meshes.length,quality};
  function updateView(camera){
   if(!camera)return;
   if(!force&&last&&hypot(last.x-camera.x,last.z-camera.z)<2.4)return;
   last={x:camera.x,z:camera.z};force=false;
   const reach=quality==='eco'?33:quality==='hd'?78:54;
   for(const m of meshes)m.count=0;
   state.nearTrees=state.farTrees=0;
   for(const r of records){
    if(select&&!select(r.tree))continue;
    r.near=hypot(camera.x-r.x,camera.z-r.z)<reach+(r.near?5:0);
    const {wood,leaves}=templates[r.variant][Number(r.near)];
    const trunks=bases[Number(r.near)];trunks.setMatrixAt(trunks.count++,r.lower);
    wood.setMatrixAt(wood.count++,r.matrix);leaves.setMatrixAt(leaves.count,r.matrix);leaves.setColorAt(leaves.count++,r.tint);
    if(r.near)state.nearTrees++;else state.farTrees++;
   }
   state.triangles=0;state.activeDrawCalls=0;
   for(const m of meshes){
    m.visible=m.count>0;if(!m.visible)continue;
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();
    state.triangles+=m.count*m.geometry.index.count/3;state.activeDrawCalls++;
   }
  }
  function setQuality(mode){quality=state.quality=mode;force=true;updateView(last);}
  function filter(fn){select=fn;force=true;updateView(last);}
  function dispose(){
   root.removeFromParent();
   for(const m of meshes){m.geometry.dispose();m.dispose();}
   for(const m of [...depths.values(),branches,nearMat,farMat])m.dispose();
   leafMap.dispose();branches.map.dispose();
  }
  updateView({x:0,z:38});
  return {root,meshes,state,updateView,setQuality,filter,dispose,update(time){clock.value=time;}};
 }
 window.TempleGrove={create};
})();
;
/* Original, offline forest meshes. No marketplace package or external request. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const random = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);

  // Rasterise small branch sprites once into typed arrays. They remain available
  // in headless geometry checks and do not require a DOM canvas or a download.
  function raster(size) {
    const data = new Uint8Array(size * size * 4);
    function pixel(x, y, rgb, opacity) {
      if (x < 0 || x >= size || y < 0 || y >= size || opacity <= 0) return;
      const i = (y * size + x) * 4, a = Math.min(1, opacity), old = data[i + 3] / 255, out = a + old * (1 - a);
      if (!out) return;
      for (let c = 0; c < 3; c++) data[i + c] = Math.round((rgb[c] * a + data[i + c] * old * (1 - a)) / out);
      data[i + 3] = Math.round(out * 255);
    }
    function line(ax, ay, bx, by, width, color) {
      const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy, pad = width / 2 + .8;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - pad)), x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - pad)), y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by) + pad));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = length ? clamp(((x + .5 - ax) * dx + (y + .5 - ay) * dy) / length, 0, 1) : 0;
        const distance = Math.hypot(x + .5 - ax - t * dx, y + .5 - ay - t * dy);
        pixel(x, y, color, 1 - smooth(width * .32, pad, distance));
      }
    }
    function leaf(cx, cy, length, width, angle, color) {
      const s = Math.sin(angle), c = Math.cos(angle), radius = Math.max(length, width) + 1;
      const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(size - 1, Math.ceil(cx + radius));
      const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(size - 1, Math.ceil(cy + radius));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x + .5 - cx, dy = y + .5 - cy, u = (dx * c + dy * s) / width, v = (-dx * s + dy * c) / length;
        const edge = Math.abs(u) / Math.max(.001, 1 - v * v), opacity = (1 - smooth(.82, 1.08, edge)) * (1 - smooth(.9, 1.05, Math.abs(v)));
        if (opacity > 0) pixel(x, y, color.map((q, i) => q * (1 - .17 * u + .06 * v) + (i === 1 ? 3 : 0)), opacity);
      }
    }
    return {data, size, line, leaf};
  }

  function texture(T, data, size, tile = false) {
    const t = new T.DataTexture(data, size, size, T.RGBAFormat);
    t.colorSpace = T.SRGBColorSpace;
    t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
    if (tile) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  function shrubTexture(T) {
    const r = raster(256), rnd = random(81325);
    r.line(129, 6, 121, 239, 2.5, [91, 87, 47]);
    for (let row = 0; row < 8; row++) for (const side of [-1, 1]) {
      const y = 25 + row * 26, extent = 65 * (1 - row * .065), x = 126 + side * extent;
      r.line(126, y, x, y + 23, 1.6, [87, 89, 44]);
      for (let n = 0; n < 3; n++) {
        const t = .35 + n * .30, lx = 126 + (x - 126) * t, ly = y + 23 * t;
        const g = 85 + rnd() * 45;
        r.leaf(lx, ly + 12, 19 - n * 2, 7 + rnd() * 2.5, -side * .55, [g * .60, g, g * .39]);
        if (n < 2) r.leaf(lx + side * 7, ly - 6, 14, 6.3, side * 1.5, [g * .53, g * .91, g * .34]);
      }
    }
    r.leaf(122, 237, 14, 6.8, .06, [96, 137, 66]);
    return texture(T, r.data, r.size);
  }

  function fernTexture(T) {
    const r = raster(256), rnd = random(88961);
    r.line(128, 3, 128, 248, 2.2, [115, 137, 58]);
    for (let row = 0; row < 18; row++) {
      const t = row / 18, y = 19 + row * 12.3, length = 82 * Math.sin(Math.PI * (t * .81 + .12));
      for (const side of [-1, 1]) {
        const bx = 128 + side * length, by = y + 18;
        r.line(128, y, bx, by, 1.4, [104, 130, 50]);
        for (let n = 1; n < 10; n++) {
          const f = n / 10, x = 128 + (bx - 128) * f, yy = y + 18 * f, g = 102 + rnd() * 26;
          const w = 3.4 * (1 - f * .42), h = (7.7 - f * 3) * (1 - t * .22);
          r.leaf(x, yy + h * .66, h, w, -side * .55, [g * .63, g, g * .34]);
          r.leaf(x, yy - h * .52, h * .82, w, side * 1.9, [g * .56, g * .92, g * .31]);
        }
      }
    }
    return texture(T, r.data, r.size);
  }

  function surfaceTexture(T, kind) {
    const size = 128, bytes = new Uint8Array(size * size * 4), rnd = random(kind === 'bark' ? 711 : 835);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (kind === 'bark') {
        const ridge = Math.sin(x * .66 + Math.sin(y * .051) * .52) * .55 + Math.sin(x * 1.73 + y * .013) * .25;
        const crack = Math.pow(Math.max(0, Math.sin(x * .91 + Math.sin(y * .067) * .72)), 8);
        const speck = (rnd() - .5) * 17, tone = 105 + ridge * 22 - crack * 31 + speck;
        bytes.set([tone * 1.04, tone * .89, tone * .73, 255], i);
      } else {
        const grain = (rnd() - .5) * 29, vein = Math.sin(x * .14 + Math.sin(y * .19) * 1.7) * 12 + Math.sin(x * .47 + y * .33) * 5;
        const tone = 206 + grain + vein;
        bytes.set([tone, tone * .99, tone * .94, 255], i);
      }
    }
    return texture(T, bytes, size, true);
  }

  function meshBuilder(T) {
    const p = [], uv = [], colors = [], idx = [];
    function vertex(v, u, w, shade = 1) { const i = p.length / 3; p.push(...v); uv.push(u, w); colors.push(shade, shade, shade); return i; }
    function quad(a, b, c, d, shade = 1) {
      const i = p.length / 3;
      vertex(a, 0, 0, shade * .84); vertex(b, 1, 0, shade * .84); vertex(c, 1, 1, shade); vertex(d, 0, 1, shade);
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    function tube(a, b, radius, tipRadius, sides = 5) {
      const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
      const east = new T.Vector3().crossVectors(axis, Math.abs(axis.y) < .9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize();
      const north = new T.Vector3().crossVectors(east, axis).normalize(), base = p.length / 3;
      for (let row = 0; row < 2; row++) for (let n = 0; n <= sides; n++) {
        const angle = TAU * n / sides, r = row ? tipRadius : radius, center = row ? b : a;
        vertex([center[0] + (east.x * Math.cos(angle) + north.x * Math.sin(angle)) * r, center[1] + (east.y * Math.cos(angle) + north.y * Math.sin(angle)) * r, center[2] + (east.z * Math.cos(angle) + north.z * Math.sin(angle)) * r], n / sides, row, .92);
      }
      for (let n = 0; n < sides; n++) { const k = base + n, j = k + sides + 1; idx.push(k, j, j + 1, k, j + 1, k + 1); }
    }
    function finish() {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
      return g;
    }
    return {quad, tube, finish};
  }

  function shrubTemplate(T, fern) {
    const b = meshBuilder(T), rnd = random(fern ? 451 : 919), count = fern ? 11 : 19;
    for (let i = 0; i < count; i++) {
      const a = i * 2.399, dx = Math.cos(a), dz = Math.sin(a), w = fern ? .30 : .30 + rnd() * .15;
      const start = fern ? .03 : -.035, height = fern ? .66 + rnd() * .30 : .60 + rnd() * .39;
      const radius = fern ? .64 + rnd() * .29 : .34 + rnd() * .42;
      const x = dx * radius, z = dz * radius, sx = -dz * w, sz = dx * w;
      b.quad([-sx * .16, start, -sz * .16], [sx * .16, start, sz * .16], [x + sx, height, z + sz], [x - sx, height, z - sz], .80 + rnd() * .25);
    }
    // Short basal shoots bridge the upright stems to the soil. The taller fan
    // alone reads as a detached, upside-down crown when seen across a slope.
    if (!fern) for (let i=0;i<5;i++) {
      const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),sx=-dz*.29,sz=dx*.29;
      const cx=dx*.16,cz=dz*.16,ex=dx*.65,ez=dz*.65,ey=.28+rnd()*.16;
      b.quad([cx-sx,-.045,cz-sz],[cx+sx,-.045,cz+sz],[ex+sx,ey,ez+sz],[ex-sx,ey,ez-sz],.82+rnd()*.12);
    }
    return b.finish();
  }

  function rockTemplate(T) {
    const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, colors = [];
    const stone = new T.Color(0x8c8b7c), moss = new T.Color(0x52692d), c = new T.Color();
    let maxXZ = 0, low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), fac = .92 + Math.sin(x * 6.1 + z * 4.8) * .06 + Math.sin(y * 7.7 - z * 3.8) * .045;
      p.setXYZ(i, x * fac, y * fac * .65, z * fac * .89); maxXZ = Math.max(maxXZ, Math.hypot(p.getX(i), p.getZ(i))); low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i));
    }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / maxXZ, y = (p.getY(i) - low) / (high - low), z = p.getZ(i) / maxXZ;
      p.setXYZ(i, x, y, z);
      const growth = smooth(.34, .84, y + Math.sin(x * 6 + z * 5) * .12) * (.65 + .35 * Math.sin(x * 9 - z * 7) ** 2);
      c.copy(stone).lerp(moss, growth).multiplyScalar(.83 + y * .23); colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }

  window.TempleIslandForest = {
    create(T, world, parent, N, options = {}) {
      const compact = !!options.compact, layout = N.islandForest || {rocks: [], shrubs: [], ferns: []}, trees = N.islandTrees || [];
      const root = new T.Group(); root.name = 'Coastal evergreen forest and moss understory'; root.layers.set(1); parent.add(root);
      const clock = {value: 0}, meshes = [], dynamic = [], dummy = new T.Object3D(), color = new T.Color();
      // The browser loads three small bundled atlases; geometry-only tooling
      // keeps the deterministic raw texture path for independent scene export.
      const useFiles = !options.syncTextures && typeof window.TempleAssets?.texture === 'function', textureJobs = [];
      function sourceTexture(name, build, tile = false) {
        if (!useFiles) return build();
        const target = new T.Texture();
        textureJobs.push(window.TempleAssets.texture(T, 'assets/forest-' + name + '.png').then(loaded => {
          if (!loaded?.image) throw new Error('Forest texture is empty: ' + name);
          target.copy(loaded); target.colorSpace = T.SRGBColorSpace;
          target.minFilter = T.LinearMipmapLinearFilter; target.magFilter = T.LinearFilter;
          target.generateMipmaps = true; target.anisotropy = 2;
          if (tile) target.wrapS = target.wrapT = T.RepeatWrapping;
          target.needsUpdate = true;
        }).catch(()=>{
          target.copy(build());target.isDataTexture=true;target.needsUpdate=true;
        }));
        return target;
      }
      const shrubMap = sourceTexture('understory',()=>shrubTexture(T)), fernMap = sourceTexture('fern',()=>fernTexture(T));
      const rockMap = sourceTexture('stone',()=>surfaceTexture(T,'rock'),true);
      function addWind(material, lit) {
        material.customProgramCacheKey = () => 'island-forest-wind-2-' + (lit ? 'lit' : 'depth');
        material.onBeforeCompile = shader => {
          shader.uniforms.forestTime = clock; shader.vertexShader = 'uniform float forestTime;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
              vec3 forestBase=instanceMatrix[3].xyz;
              float forestBend=pow(clamp(position.y,0.,1.1),2.);
              transformed.x+=forestBend*(.004+.006*sin(forestTime*.81+forestBase.x*.19+forestBase.z*.13));
              transformed.z+=forestBend*.004*sin(forestTime*.63+forestBase.z*.17);
            #endif`);
          if (lit) shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            #if NUM_HEMI_LIGHTS > 0
              totalEmissiveRadiance+=diffuseColor.rgb*.10*hemisphereLights[0].skyColor.g;
            #endif`);
        };
      }
      function leafMaterial(map, alphaTest = .30) {
        const m = new T.MeshStandardMaterial({map, color:0xffffff, vertexColors:true, side:T.DoubleSide, alphaTest, roughness:.95});
        addWind(m, true); options.coatSnow?.(m); return m;
      }
      const shrubMat = leafMaterial(shrubMap), fernMat = leafMaterial(fernMap);
      const stoneMat = new T.MeshStandardMaterial({map:rockMap, bumpMap:rockMap, bumpScale:.065, vertexColors:true, roughness:1});
      options.coatSnow?.(stoneMat);
      const depth = new Map();
      function batch(geometry, material, count, name, shadows = true) {
        const mesh = new T.InstancedMesh(geometry, material, Math.max(1, count)); mesh.name = name; mesh.layers.set(1); mesh.count = 0;
        mesh.castShadow = shadows; mesh.receiveShadow = true; mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        if (material.alphaTest) {
          if (!depth.has(material)) { const d = new T.MeshDepthMaterial({map:material.map, alphaTest:material.alphaTest, depthPacking:T.RGBADepthPacking, side:T.DoubleSide}); addWind(d, false); depth.set(material, d); }
          mesh.customDepthMaterial = depth.get(material);
        }
        meshes.push(mesh); root.add(mesh); return mesh;
      }
      const grove=window.TempleGrove.create(T,world,root,N,options);
      meshes.push(...grove.meshes);
      const rocks = batch(rockTemplate(T), stoneMat, layout.rocks.length, 'Irregular moss covered forest rocks');
      for (const item of layout.rocks) {
        const y = N.islandHeight(item.x,item.z); if(!Number.isFinite(y))continue;
        dummy.position.set(item.x,y-.08,item.z); dummy.rotation.set(0,item.seed*TAU,0); dummy.scale.set(item.radius,item.height,item.radius);dummy.updateMatrix();rocks.setMatrixAt(rocks.count++,dummy.matrix);
        if(item.height>.65)world.cameraObstacles.push({x:item.x,y:y+item.height*.45,z:item.z,hx:item.radius*.86,hy:item.height*.5,hz:item.radius*.86,label:'Forest moss rock'});
      }
      rocks.instanceMatrix.needsUpdate = true;
      for(const [kind,items,geometry,material] of [['shrubs',layout.shrubs,shrubTemplate(T,false),shrubMat],['ferns',layout.ferns,shrubTemplate(T,true),fernMat]]) {
        const mesh=batch(geometry,material,items.length,kind==='shrubs'?'Layered woodland shrubs':'Spreading woodland ferns',!compact),itemsReady=[];
        for(const item of items){const y=N.islandHeight(item.x,item.z);if(!Number.isFinite(y))continue;
          dummy.position.set(item.x,y-.025,item.z);dummy.rotation.set(0,item.seed*TAU,0);dummy.scale.set(item.radius,item.height,item.radius);dummy.updateMatrix();itemsReady.push({x:item.x,z:item.z,matrix:dummy.matrix.clone(),seed:item.seed});}
        dynamic.push({mesh,items:itemsReady,kind});
      }
      const state = {ready:!useFiles,error:null,version:layout.version||'forest-1',source:'original-offline-web-meshes',trees:grove.state.trees, canopy:grove.state,rocks:rocks.count,shrubs:layout.shrubs.length,ferns:layout.ferns.length,drawCalls:meshes.length,triangles:0,nearTrees:0,farTrees:0,compact,textureBytes:917504,textureFiles:useFiles?3:0,externalRequests:0,weather:'day'};
      // Existing foliage is already renderable, even while slow devices wait
      // for secondary fern, stone and shrub textures over the network.
      state.ready=true;
      const ready=Promise.all(textureJobs).then(()=>state).catch(error=>{
        state.error=String(error.message||error);return state;
      });
      let lastX=NaN,lastZ=NaN;
      function updateView(camera) {
        if(!camera)return;
        if(Number.isFinite(lastX)&&Math.hypot(camera.x-lastX,camera.z-lastZ)<3.5)return;
        lastX=camera.x;lastZ=camera.z;state.nearTrees=state.farTrees=0;
        grove.updateView(camera);
        state.nearTrees=grove.state.nearTrees;state.farTrees=grove.state.farTrees;
        for(const {mesh,items,kind}of dynamic){mesh.count=0;const max=grove.state.quality==='eco'?(kind==='ferns'?47:75):(kind==='ferns'?83:125);
          for(const r of items){if(Math.hypot(camera.x-r.x,camera.z-r.z)>max)continue;mesh.setMatrixAt(mesh.count,r.matrix);mesh.setColorAt(mesh.count,color.setHSL(.24+r.seed*.035,.12,.80+r.seed*.1));mesh.count++;}
          mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        }
        state.triangles=meshes.reduce((sum,m)=>sum+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
        state.activeDrawCalls=meshes.filter(m=>m.count>0).length;
        state.visibleShrubs=dynamic[0].mesh.count;state.visibleFerns=dynamic[1].mesh.count;
      }
      updateView({x:0,z:38});
      function setQuality(mode){
        state.compact=mode==='eco';
        for(const {mesh} of dynamic)mesh.castShadow=!state.compact;
        grove.setQuality(mode);
        const x=lastX,z=lastZ;lastX=NaN;updateView({x,z});
      }
      return {root,state,ready,filter:grove.filter,update(time){clock.value=time;grove.update(time);},updateView,setQuality,setWeather(mode){state.weather=mode;}};
    }
  };
})();
;
/* MIT three-mesh-bvh accelerates the existing camera rays, with the same clipping predicate. */
(function(){
 'use strict';
 function buildTree(geometry){
  return new MeshBVHLib.MeshBVH(geometry,{indirect:true,strategy:MeshBVHLib.CENTER,targetLeafSize:12});
 }

 // This same script also runs as a dedicated Worker. The offline Three wrapper
 // exports on window, but none of its geometry routines needs a DOM.
 if(typeof window==='undefined'){
  self.window=self;
  importScripts('vendor/three.offline.js','vendor/three-mesh-bvh.js');
  self.onmessage=({data})=>{
   const results=data.map(({position,index,groups,drawRange})=>{
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
    if(index)geometry.setIndex(new THREE.BufferAttribute(index,1));
    geometry.groups=groups;geometry.drawRange=drawRange;
    const result=MeshBVHLib.MeshBVH.serialize(buildTree(geometry),{cloneBuffers:false});
    // The main thread already owns the original index, including the no-index case.
    result.index=null;
    return result;
   });
   self.postMessage(results,results.flatMap(result=>[...result.roots,result.indirectBuffer.buffer]));
  };
  return;
 }

 async function buildTrees(geometries){
  if(typeof Worker==='function'){
   let worker,timer;
   try{
    worker=new Worker(new URL('camera-query.js',document.baseURI));
    const results=await new Promise((resolve,reject)=>{
     worker.onmessage=event=>resolve(event.data);
     worker.onerror=()=>reject(new Error('Camera index worker unavailable'));
     worker.onmessageerror=()=>reject(new Error('Camera index response unreadable'));
     timer=setTimeout(()=>reject(new Error('Camera index worker timed out')),8000);
     // Structured clone keeps the live GPU buffers in the render thread.
     worker.postMessage(geometries.map(g=>({position:g.attributes.position.array,
      index:g.index?.array,groups:g.groups,drawRange:g.drawRange})));
    });
    return {mode:'worker',trees:results.map((data,i)=>
     MeshBVHLib.MeshBVH.deserialize(data,geometries[i],{setIndex:false}))};
   }catch(_){
    // file:// pages and restrictive worker policies still get exact collision.
   }finally{
    if(timer!==undefined)clearTimeout(timer);
    worker?.terminate();
   }
  }
  const trees=[];
  for(const geometry of geometries){
   if((geometry.index?.count??geometry.attributes.position.count)>12000)await TempleAssets.yieldFrame();
   trees.push(buildTree(geometry));
  }
  return {mode:'main',trees};
 }

 window.TempleCameraQuery={async create(T,meshes,sharedGeometry=new Map()){
  const entries=[],ray=new T.Ray(),localRay=new T.Ray(),direction=new T.Vector3(),hit=new T.Vector3();
  const geometries=meshes.map(mesh=>sharedGeometry.get(mesh.geometry)??mesh.geometry);
  const unique=[...new Set(geometries)],{mode,trees}=await buildTrees(unique);
  const indexed=new Map(unique.map((g,i)=>[g,trees[i]]));
  for(let i=0;i<meshes.length;i++){
   const mesh=meshes[i];mesh.updateMatrixWorld(true);
   entries.push({mesh,tree:indexed.get(geometries[i]),inverse:mesh.matrixWorld.clone().invert(),
    bounds:new T.Box3().setFromObject(mesh),scale:mesh.matrixWorld.getMaxScaleOnAxis()});
  }
  function clearDistance(from,to,padding=.22){
   direction.subVectors(to,from);const length=direction.length();if(length<.001)return length;
   direction.divideScalar(length);ray.set(from,direction);let distance=length;
   for(const {mesh,tree,inverse,bounds,scale} of entries){
    if(!ray.intersectsBox(bounds))continue;
    localRay.copy(ray).applyMatrix4(inverse);
    for(const intersection of tree.raycast(localRay,T.DoubleSide,.06/scale,distance/scale)){
     hit.copy(intersection.point).applyMatrix4(mesh.matrixWorld);
     if(mesh.userData.templeInteriorClip?.contains(hit.x,hit.y,hit.z))continue;
     const d=from.distanceTo(hit);if(d>.06&&d<distance)distance=d;
    }
   }
   return distance<length?Math.max(.12,distance-padding):length;
  }
  return{clearDistance,meshes:entries.length,trees:unique.length,buildThread:mode};
 }};
})();
;
/* Independent solid interior. No triangles are copied from the uploaded temple. */
(function(){
 'use strict';
 const spec={version:1,id:'continuous-r3-inner-shell',innerBounds:{minX:-20,maxX:20,minZ:-15.55,maxZ:14.4},wallThickness:.24,roofThickness:.14,finishFloorY:-.012,wainscotY:1.25,corniceHeight:.28,portal:{id:'main-entry',centreX:0,width:9.6,height:8,fromZ:14.4,toZ:15.2},clip:{bounds:{minX:-20.12,maxX:20.12,minZ:-15.67,maxZ:14.52,minY:-.13},xProfile:[[-20.24,15.2702],[0,22],[20.24,15.2702]],zProfile:[[-15.79,15.30],[-15.67,15.35],[-13,16.65],[-12.7,16.65],[-11.5,22],[9.8,22],[11.3,16.5],[12.6,16.5],[14.64,15.35]],roofOffset:.07}};
 const copy=x=>JSON.parse(JSON.stringify(x));
 function interpolate(profile,t){for(let i=1;i<profile.length;i++)if(t<=profile[i][0]){const a=profile[i-1],b=profile[i];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);}const a=profile[profile.length-2],b=profile[profile.length-1];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);}
 const roofAt=(x,z)=>Math.min(interpolate(spec.clip.xProfile,x),interpolate(spec.clip.zProfile,z));
 function containsClipPoint(x,y,z){const b=spec.clip.bounds;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&y>=b.minY&&y<=roofAt(x,z)+spec.clip.roofOffset;}
 function adornSideWalls(T,root,bounds){
  const positions=[],colours=[],indices=[],turn=2*Math.PI;
  const ochre=new T.Color(0xa08966),paleGold=new T.Color(0xb19b75);
  function arc(x,y,r,width,from=0,to=turn,colour=ochre){
   const first=positions.length/3,steps=Math.max(6,Math.ceil((to-from)*Math.max(4,r*8)));
   for(let i=0;i<=steps;i++){
    const a=from+(to-from)*i/steps,c=Math.cos(a),s=Math.sin(a);
    for(const radius of [Math.max(0,r-width/2),r+width/2]){
     positions.push(x+radius*c,y+radius*s,0);
     colours.push(colour.r,colour.g,colour.b);
    }
    if(i<steps){const k=first+i*2;indices.push(k,k+1,k+3,k,k+3,k+2);}
   }
  }
  // The overlapping circles form six lenses like a lotus carved with a compass.
  arc(0,0,2.38,.055);
  arc(0,0,2.28,.024,0,turn,paleGold);
  arc(0,0,1.63,.044);
  for(let i=0;i<6;i++){
   const a=i*turn/6,c=Math.cos(a),s=Math.sin(a);
   arc(.795*c,.795*s,.795,.036);
   arc(1.96*c,1.96*s,.148,.048);
   arc(0,0,2.57,.052,a+.10,a+turn/6-.10,paleGold);
  }
  arc(0,0,.135,.10,0,turn,paleGold);
  // Progressively smaller satellites leave the wall around the medallion open.
  for(const side of [-1,1]){
   arc(side*3.46,0,.60,.048);
   arc(side*3.46,0,.44,.031,0,turn,paleGold);
   arc(side*4.52,0,.15,.068);
   arc(side*5.02,0,.05,.1,0,turn,paleGold);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.95});
  material.name='Matte ochre and pale gold inlay';
  for(const [label,x,angle] of [['West',bounds.minX+.016,Math.PI/2],['East',bounds.maxX-.016,-Math.PI/2]]){
   const wall=root.getObjectByName(label+' continuous plaster'),inlay=new T.Mesh(geometry,material);
   inlay.name=label+' ceremonial wall inlay';inlay.userData.interiorDecoration=true;
   inlay.position.set(x,7.8,-3.4);inlay.rotation.y=angle;inlay.receiveShadow=true;
   wall.add(inlay);
  }
 }
 function liningMaterial(T,roof){
  const lining=roof.clone();
  lining.name='Quiet temple cedar soffit';
  lining.onBeforeCompile=(shader,renderer)=>{
   roof.onBeforeCompile.call(roof,shader,renderer);
   shader.uniforms.soffitCedar={value:new T.Color(0xbc9673)};
   shader.vertexShader='varying vec3 vSoffit;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvSoffit=vec3(position.xz,-normal.y);');
   shader.fragmentShader='varying vec3 vSoffit; uniform vec3 soffitCedar;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vSoffit.z>0.01){
     vec2 board=vec2(vSoffit.x/0.74,vSoffit.y/4.85);
     board.y+=mod(floor(board.x),3.0)/3.0;
     vec2 edge=min(fract(board),1.0-fract(board));
     vec2 aa=max(fwidth(board),vec2(.0008));
     vec2 joint=1.0-smoothstep(vec2(.004),vec2(.004)+aa,edge);
     float tone=0.978+0.022*cos(floor(board.x)*2.31+floor(board.y)*.89);
     float endGrain=mix(0.44,1.0,smoothstep(0.26,0.82,vSoffit.z));
     diffuseColor.rgb=soffitCedar*endGrain*tone*(1.0-0.22*max(joint.x,joint.y));
    }`);
  };
  lining.customProgramCacheKey=()=>roof.customProgramCacheKey()+'-cedar-soffit-v1';
  return lining;
 }
 function addCedarRafters(T,root,bounds){
  const positions=[],colours=[];
  const edge=new T.Color(0x936a49),face=new T.Color(0xa57c55),step=new T.Color(0xb9936a);
  function quad(a,b,c,d,col){
   for(const pt of [a,b,d,b,c,d]){positions.push(...pt);colours.push(col.r,col.g,col.b);}
  }
  function band(x0,z0,x1,z1,width,top,depth){
   const length=Math.hypot(x1-x0,z1-z0),dx=(z1-z0)*width/(2*length),dz=(x0-x1)*width/(2*length);
   const corners=[[x0-dx,z0-dz],[x0+dx,z0+dz],[x1+dx,z1+dz],[x1-dx,z1-dz]];
   const points=drop=>corners.map(([x,z])=>[x,roofAt(x,z)-drop,z]);
   const a=points(top),b=points(top+depth);
   quad(b[0],b[1],b[2],b[3],face);
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i],top===0?step:edge);}
  }
  // Seven paired rafters lie against the long pitched faces below the ridge.
  for(const z of [-10.2,-7.05,-3.9,-.75,2.4,5.55,8.7]){
   for(const x of [bounds.minX,bounds.maxX]){
    band(0,z,x,z,.28,0,.055);
    band(0,z,x,z,.16,.055,.135);
   }
  }
  band(0,-11.45,0,9.75,.38,.17,.09);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide}));
  m.name='Main hall paired cedar rafters and ridge';m.receiveShadow=true;m.userData.interiorDecoration=true;root.add(m);
 }
 function create(T,{parent,materials={},cameraBox,obstacle}={}){
  if(!parent)throw Error('Independent interior shell requires an authoring parent');
  const root=new T.Group();root.name='Continuous independent temple interior';parent.add(root);
  const material=(name,color)=>materials[name]||new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide});
  const plaster=material('plaster',0xc9bfae),wood=material('wood',0x443027),roof=liningMaterial(T,materials.roof||wood),redwood=material('redwood',0x623b30),meshes=[],prisms=[];
  function add(geometry,mat,name,role,record){geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,mat);mesh.name=name;mesh.userData.interiorShell=true;mesh.userData.role=role;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);meshes.push(mesh);if(record)prisms.push({...record,name,role});return mesh;}
  function wallProfile(axis,fixed,a,b){const profile=axis==='z'?spec.clip.xProfile:spec.clip.zProfile,constant=axis==='z'?interpolate(spec.clip.zProfile,fixed):interpolate(spec.clip.xProfile,fixed),samples=[a,b,...profile.map(p=>p[0]).filter(t=>t>a&&t<b)];
   for(let i=1;i<profile.length;i++){const p=profile[i-1],q=profile[i];if((p[1]-constant)*(q[1]-constant)<0){const t=p[0]+(q[0]-p[0])*(constant-p[1])/(q[1]-p[1]);if(t>a&&t<b)samples.push(t);}}
   return [...new Set(samples)].sort((a,b)=>a-b).map(t=>[t,axis==='z'?roofAt(t,fixed):roofAt(fixed,t)]);
  }
  function slab(axis,fixed,a,b,side,role,lower,upper,mat,name,portalEdge){const points=wallProfile(axis,fixed,a,b),bottom=points.map(([u,h])=>[u,typeof lower==='function'?lower(h):lower]),top=points.map(([u,h])=>[u,typeof upper==='function'?upper(h):upper]);if(top.some((p,i)=>p[1]-bottom[i][1]<.00001))throw Error('Invalid interior wall band '+name);
   const shape=new T.Shape();shape.moveTo(bottom[0][0],bottom[0][1]);for(const p of bottom.slice(1))shape.lineTo(...p);for(const p of top.slice().reverse())shape.lineTo(...p);shape.closePath();const geometry=new T.ExtrudeGeometry(shape,{depth:spec.wallThickness,bevelEnabled:false,steps:1,curveSegments:1}),p=geometry.attributes.position;
   for(let i=0;i<p.count;i++){const u=p.getX(i),y=p.getY(i),depth=p.getZ(i);if(axis==='z')p.setXYZ(i,u,y,fixed+side*depth);else p.setXYZ(i,fixed+side*depth,y,u);}
   // Mirroring the wall reverses its winding. Move the texture coordinates
   // with the corners so both triangles agree along every shared diagonal.
   if((axis==='z'&&side<0)||(axis==='x'&&side>0)){
    for(const {array,itemSize} of [p,geometry.attributes.uv]){
     for(let i=0;i<p.count;i+=3)for(let k=0;k<itemSize;k++){
      const a=(i+1)*itemSize+k,b=a+itemSize,t=array[a];
      array[a]=array[b];array[b]=t;
     }
    }
   }
   const materials=portalEdge===undefined?mat:[mat,redwood];
   if(portalEdge!==undefined){
    geometry.clearGroups();
    let start=0,finish=0;
    for(let i=0;i<p.count;i+=3){
     const timber=[i,i+1,i+2].every(vertex=>Math.abs(p.getX(vertex)-portalEdge)<.0001)?1:0;
     if(timber===finish)continue;
     if(i>start)geometry.addGroup(start,i-start,finish);
     start=i;finish=timber;
    }
    geometry.addGroup(start,p.count-start,finish);
   }
   const mesh=add(geometry,materials,name,role,{axis,fixed,a,b,side,thickness:spec.wallThickness,profile:points,bottom,top});
   const minY=Math.min(...bottom.map(p=>p[1])),maxY=Math.max(...top.map(p=>p[1]));if(cameraBox){const centre=(a+b)/2;cameraBox(axis==='x'?spec.wallThickness:b-a,maxY-minY,axis==='x'?b-a:spec.wallThickness,axis==='x'?fixed+side*spec.wallThickness/2:centre,(minY+maxY)/2,axis==='x'?centre:fixed+side*spec.wallThickness/2,'Independent perimeter wall');}
   return mesh;
  }
  function wall(axis,fixed,a,b,side,prefix,bottom=spec.finishFloorY,portalEdge){
   if(bottom<spec.wainscotY){slab(axis,fixed,a,b,side,'wall',bottom,spec.wainscotY,wood,prefix+' timber wainscot',portalEdge);bottom=spec.wainscotY;}
   slab(axis,fixed,a,b,side,'wall',bottom,h=>h-spec.corniceHeight,plaster,prefix+' continuous plaster',portalEdge);slab(axis,fixed,a,b,side,'trim',h=>h-spec.corniceHeight,h=>h,wood,prefix+' joined roof cornice');
  }
  const b=spec.innerBounds,t=spec.wallThickness,half=spec.portal.width/2;
  // The exterior foot mouldings cross the two plaster planes at their
  // intersection. End the interior with a continuous lacquered return.
  const corners=new T.Group();corners.name='四角内侧朱漆收边';corners.userData.interiorDecoration=true;root.add(corners);
  const finish=new T.MeshStandardMaterial({color:0x912f1c,roughness:.52});
  const band=new T.MeshStandardMaterial({color:0xd9a34e,metalness:.35,roughness:.4});
  for(const [lo,hi,r,mat] of [[-.015,1.22,.39,finish],[1.22,1.28,.395,band],[1.28,14.95,.38,finish],[14.95,15.03,.395,band],[15.03,15.4,.39,finish]]){
   const parts=new T.InstancedMesh(new T.CylinderGeometry(r,r,hi-lo,48),mat,4);
   let i=0;
   for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])
    parts.setMatrixAt(i++,new T.Matrix4().makeTranslation(x,(lo+hi)/2,z));
   parts.receiveShadow=true;corners.add(parts);
  }
  wall('x',b.minX,b.minZ,b.maxZ,-1,'West');wall('x',b.maxX,b.minZ,b.maxZ,1,'East');wall('z',b.minZ,b.minX-t,b.maxX+t,-1,'Rear');
  wall('z',b.maxZ,b.minX-t,-half,1,'Front west',spec.finishFloorY,-half);wall('z',b.maxZ,half,b.maxX+t,1,'Front east',spec.finishFloorY,half);wall('z',b.maxZ,-half,half,1,'Front over-portal',spec.portal.height+.54);
  slab('z',b.maxZ,-half,half,1,'wall',spec.portal.height,spec.portal.height+.54,wood,'Front portal continuous timber head');
  function box(w,h,d,mat,x,y,z,name,role='trim',collision=false){const geometry=new T.BoxGeometry(w,h,d);geometry.translate(x,y,z);const mesh=add(geometry,mat,name,role,{kind:'box',size:[w,h,d],position:[x,y,z]});if(cameraBox)cameraBox(w,h,d,x,y,z,'Independent '+role);if(collision&&obstacle)obstacle(x,z,w/2,d/2,'内墙实体');return mesh;}
  // Rear skirting returns across the original 120mm floor-to-wall strip; no open foot gap.
  box(40,.20,.22,wood,0,.088,-15.44,'Rear continuous floor-to-wall skirting');
  // Deep, unbroken jamb and head returns bridge the inner wall to the existing door frame.
  // The wall extrusion already owns the first 240mm of the aperture reveal.
  // Start the timber returns at its outer face instead of laying a second
  // coplanar side/bottom face over the plaster end caps.
  const returnStart=spec.portal.fromZ+t,depth=spec.portal.toZ-returnStart,returnCentre=(returnStart+spec.portal.toZ)/2;
  const partBounds=name=>{const part=parent.getObjectByName(name);return part?new T.Box3().setFromObject(part):null;};
  const shoe=partBounds('Entry frame stone shoe -1'),collar=partBounds('Entry frame lower collar -1'),lintel=partBounds('Entry frame through lintel');
  const shoeTop=shoe?.max.y??.18,shoeBack=shoe?.min.z??spec.portal.toZ-.52,collarTop=collar?.max.y??.28,collarBack=collar?.min.z??spec.portal.toZ-.505,headBack=lintel?.min.z??spec.portal.toZ-.52;
  for(const side of[-1,1]){
   box(.04,8-collarTop,depth,redwood,side*(half+.02),(8+collarTop)/2,returnCentre,'Main portal full-depth jamb return '+side,'portalReturn');
   box(.04,collarTop-shoeTop,collarBack-returnStart,redwood,side*(half+.02),(collarTop+shoeTop)/2,(returnStart+collarBack)/2,'Main portal collar return '+side,'portalReturn');
   box(.04,shoeTop,shoeBack-returnStart,redwood,side*(half+.02),shoeTop/2,(returnStart+shoeBack)/2,'Main portal base return '+side,'portalReturn');
  }
  box(spec.portal.width,.10,headBack-returnStart,wood,0,8.05,(returnStart+headBack)/2,'Main portal full-depth head return','portalReturn');
  // Each convex roof patch is a solid closed prism. X/Z profile intersections are
  // explicitly split, so adjacent planar boards meet at exactly the same crease.
  function clip(poly,fn,positive){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=fn(a),fb=fn(b),ina=positive?fa>=-1e-8:fa<=1e-8,inb=positive?fb>=-1e-8:fb<=1e-8;if(ina)out.push(a);if(ina!==inb){const ratio=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*ratio,a[1]+(b[1]-a[1])*ratio]);}}return out.filter((p,i)=>!i||Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>1e-7);}
  const xp=spec.clip.xProfile,zp=spec.clip.zProfile,roofPatches=[];
  function roofPatch(poly){if(poly.length>1&&Math.hypot(poly[0][0]-poly[poly.length-1][0],poly[0][1]-poly[poly.length-1][1])<1e-7)poly.pop();let changed=true;while(changed&&poly.length>3){changed=false;for(let i=0;i<poly.length;i++){const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];if(Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))<1e-8){poly.splice(i,1);changed=true;break;}}}if(poly.length<3)return;let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1];}if(Math.abs(area)<1e-8)return;
   const bottom=poly.map(([x,z])=>[x,roofAt(x,z),z]),top=bottom.map(([x,y,z])=>[x,y+spec.roofThickness,z]),positions=[];
   const tri=(a,b,c)=>positions.push(...a,...b,...c);for(let i=1;i<poly.length-1;i++){tri(bottom[0],bottom[i],bottom[i+1]);tri(top[0],top[i+1],top[i]);}for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;tri(bottom[i],top[j],bottom[j]);tri(bottom[i],top[i],top[j]);}
   const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(positions.flatMap((_,i)=>i%3===0?[positions[i]/3,positions[i+2]/3]:[]),2));const id=roofPatches.length;add(geometry,roof,'Independent planar roof board '+id,'roof',{kind:'roofPrism',polygon:poly,thickness:spec.roofThickness});roofPatches.push(poly);
  }
  for(let xi=1;xi<xp.length;xi++)for(let zi=1;zi<zp.length;zi++){const rect=[[xp[xi-1][0],zp[zi-1][0]],[xp[xi][0],zp[zi-1][0]],[xp[xi][0],zp[zi][0]],[xp[xi-1][0],zp[zi][0]]],fn=p=>interpolate(xp,p[0])-interpolate(zp,p[1]),values=rect.map(fn);if(values.every(v=>Math.abs(v)<1e-8))roofPatch(rect);else{roofPatch(clip(rect,fn,false));roofPatch(clip(rect,fn,true));}}
  if(obstacle){obstacle(-20.12,(b.minZ+b.maxZ)/2,.12,(b.maxZ-b.minZ)/2,'西侧完整内墙');obstacle(20.12,(b.minZ+b.maxZ)/2,.12,(b.maxZ-b.minZ)/2,'东侧完整内墙');obstacle(0,-15.67,20.24,.12,'后侧完整内墙');for(const side of[-1,1]){const a=side<0?-20.24:half,c=side<0?-half:20.24;obstacle((a+c)/2,14.52,(c-a)/2,.12,'前侧完整内墙');}}
  adornSideWalls(T,root,b);
  addCedarRafters(T,root,b);
  root.updateMatrixWorld(true);
  const state={ready:true,independentGeometry:true,sourceTrianglesCopied:0,wallCount:6,roofPatches:roofPatches.length,meshCount:meshes.length,clearWidth:spec.portal.width,clearHeight:spec.portal.height,wallThickness:spec.wallThickness,roofThickness:spec.roofThickness};
  return {root,meshes,prisms,spec:copy(spec),envelope:getClipEnvelope(),roofAt,containsClipPoint,roofPatches:roofPatches.length,wallCount:6,portal:copy(spec.portal),state,report:state,scope:'New independent closed prisms, not a copy of the source interior triangles'};
 }
 const getClipEnvelope=()=>copy(spec.clip);
 window.TempleInteriorShell={spec:copy(spec),getClipEnvelope,roofAt,containsClipPoint,create};
})();
;
/* Clean, source-independent interior finishes. Geometry and original atlas stay intact. */
(function(){
 'use strict';
 const PALETTE={plaster:0xc9bfae,wood:0x443027,redwood:0x623b30,roof:0x433027};
 function create(T){
  function finish(role,colour,wooden=false,banded=false){
   const material=new T.MeshStandardMaterial({color:colour,roughness:wooden?.88:.98,metalness:0,side:T.DoubleSide});
   material.name='Quiet temple clean '+role;
   material.userData.templeFinish={version:1,palette:'warm-plaster-dark-timber',role,procedural:true,sourceAtlas:false};
   material.onBeforeCompile=shader=>{
    shader.uniforms.templeWoodColour={value:new T.Color(PALETTE.wood)};
    shader.uniforms.templeRoofColour={value:new T.Color(PALETTE.roof)};
    shader.vertexShader='varying vec3 vTempleFinishPosition;\nvarying vec3 vTempleFinishNormal;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 templeFinishPoint=vec4(transformed,1.0);
      vec3 templeFinishNormal=objectNormal;
      #ifdef USE_INSTANCING
       templeFinishPoint=instanceMatrix*templeFinishPoint;
       templeFinishNormal=mat3(instanceMatrix)*templeFinishNormal;
      #endif
      vTempleFinishPosition=(modelMatrix*templeFinishPoint).xyz;
      vTempleFinishNormal=normalize(mat3(modelMatrix)*templeFinishNormal);`);
    shader.fragmentShader='varying vec3 vTempleFinishPosition;\nvarying vec3 vTempleFinishNormal;\nuniform vec3 templeWoodColour;\nuniform vec3 templeRoofColour;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 templeP=vTempleFinishPosition;
      vec3 templeN=abs(normalize(vTempleFinishNormal));
      // Blend the three grain samples, never the positions. Round posts
      // turn continuously and flat faces keep their original projection.
      vec3 templeWeights=templeN*templeN;
      vec3 templeAcross=templeP.zxx;
      vec3 templeAlong=templeP.yzy;
      float templeTimber=${wooden?'1.0':'0.0'};
      ${banded?`if(templeP.y<1.25){diffuseColor.rgb=templeWoodColour;templeTimber=1.0;}
      else if(templeP.y>14.1){diffuseColor.rgb=templeRoofColour;templeTimber=1.0;}`:''}
      float templeFine=dot(templeWeights,sin(templeAcross*42.0+sin(templeAlong*1.7)*.7));
      float templeBroad=dot(templeWeights,sin(templeAcross*7.0+sin(templeAlong*.43)*.6));
      float templePlaster=sin(templeP.x*4.7+sin(templeP.y*3.1))*sin(templeP.z*4.1+templeP.y*2.9);
      diffuseColor.rgb*=mix(1.0+templePlaster*.009,1.0+templeFine*.018+templeBroad*.022,templeTimber);`);
   };
   material.customProgramCacheKey=()=>`temple-clean-finish-v2-${role}-${wooden?1:0}-${banded?1:0}`;
   return material;
  }
  // The attached source walls include carved relief. Treat the entire relief as
  // timber rather than painting its irregular fragments white. Warm plaster is
  // reserved for the new, planar room walls authored in world.js.
  const plaster=finish('plaster',PALETTE.plaster),wood=finish('wood',PALETTE.wood,true),redwood=finish('redwood',PALETTE.redwood,true),roof=finish('roof',PALETTE.roof,true),wall=finish('wall',PALETTE.redwood,true,true);
  function applyLining(geometry,kind){
   geometry.userData.templeInteriorFinish={kind,sourceGeometryRetained:true};
   return kind==='roof'?roof:wall;
  }
  function applySourceShell(geometry,sourceMaterial,options={}){
   const shell=window.TempleInteriorShell,envelope=options.envelope??shell?.getClipEnvelope?.(),index=geometry.index;
   if(!index)throw Error('Temple source shell must retain its original indexed topology');
   if(!envelope)throw Error('The rebuilt interior shell must provide its static clip envelope');
   const bounds=envelope.bounds??envelope.clipBounds,xProfile=envelope.xProfile,zProfile=envelope.zProfile,roofOffset=envelope.roofOffset??.07;
   const finite=Number.isFinite;
   if(!bounds||!['minX','maxX','minZ','maxZ','minY'].every(k=>finite(bounds[k]))||!(bounds.maxX>bounds.minX&&bounds.maxZ>bounds.minZ))throw Error('Invalid interior clip bounds');
   for(const profile of[xProfile,zProfile])if(!Array.isArray(profile)||profile.length<2||profile.some((p,i)=>!Array.isArray(p)||p.length!==2||!p.every(finite)||(i>0&&p[0]<=profile[i-1][0])))throw Error('Invalid interior clip roof profile');
   if(!finite(roofOffset))throw Error('Invalid interior clip roof offset');
   const floorCutoff=options.floorCutoff??null;
   if(floorCutoff!==null&&!finite(floorCutoff))throw Error('Invalid source foundation cutoff');
   const cutouts=options.cutouts??[];
   if(cutouts.some(b=>b.length!==6||!b.every(finite)||b[1]<=b[0]||b[3]<=b[2]||b[5]<=b[4]))throw Error('Invalid source replacement cutout');
   const spec={bounds:{...bounds},xProfile:xProfile.map(p=>[...p]),zProfile:zProfile.map(p=>[...p]),roofOffset,...(floorCutoff===null?{}:{floorCutoff}),...(cutouts.length?{cutouts}:{} )};
   const profileAt=(profile,v)=>{if(v<=profile[0][0])return profile[0][1];for(let i=1;i<profile.length;i++)if(v<=profile[i][0]){const a=profile[i-1],b=profile[i],t=(v-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}return profile[profile.length-1][1];};
   const roofAt=(x,z)=>Math.min(profileAt(spec.xProfile,x),profileAt(spec.zProfile,z));
   const containsByProfile=(x,y,z)=>(floorCutoff!==null&&y<floorCutoff)||(x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ&&y>=bounds.minY&&y<=roofAt(x,z)+roofOffset);
   // Production rays use the geometry owner's predicate. Profile parity is
   // independently checked so this CPU query and all three shaders agree.
   const baseContains=options.containsPoint??(!options.envelope&&shell?.containsClipPoint?(x,y,z)=>shell.containsClipPoint(x,y,z):containsByProfile);
   const contains=(x,y,z)=>(floorCutoff!==null&&y<floorCutoff)||cutouts.some(b=>x>=b[0]&&x<=b[1]&&y>=b[2]&&y<=b[3]&&z>=b[4]&&z<=b[5])||baseContains(x,y,z);
   const number=n=>Number(n).toFixed(9),profileCode=(name,profile)=>{
    let code=`float ${name}(float v){\n if(v<=${number(profile[0][0])})return ${number(profile[0][1])};\n`;
    for(let i=1;i<profile.length;i++){const a=profile[i-1],b=profile[i];code+=` if(v<=${number(b[0])})return mix(${number(a[1])},${number(b[1])},clamp((v-(${number(a[0])}))/${number(b[0]-a[0])},0.0,1.0));\n`;}
    return code+` return ${number(profile[profile.length-1][1])};\n}\n`;
   };
   const glsl=profileCode('templeSourceRoofX',spec.xProfile)+profileCode('templeSourceRoofZ',spec.zProfile)+`bool templeSourceIsRetired(vec3 p){
    ${floorCutoff!==null?`if(p.y<${number(floorCutoff)})return true;`:''}
    ${cutouts.map(b=>`if(p.x>=${number(b[0])}&&p.x<=${number(b[1])}&&p.y>=${number(b[2])}&&p.y<=${number(b[3])}&&p.z>=${number(b[4])}&&p.z<=${number(b[5])})return true;`).join('\n')}
    if(p.x<${number(bounds.minX)}||p.x>${number(bounds.maxX)}||p.z<${number(bounds.minZ)}||p.z>${number(bounds.maxZ)}||p.y<${number(bounds.minY)})return false;
    return p.y<=min(templeSourceRoofX(p.x),templeSourceRoofZ(p.z))+${number(roofOffset)};
   }\n`;
   const report={version:3,mode:'static-world-envelope',triangleCount:index.count/3,envelope:spec,positionAndNormalsRetained:true,sourceUVRetained:true,sourceIndexRetained:true,sourceAtlasMaterialIndex:0,sourceAtlasSide:'DoubleSide',classification:'Only fragments of the old temple inside the new sealed shell are discarded; outside atlas, island and all other assets stay unchanged; no camera-dependent hiding',shadowParity:'The same world-space predicate is injected into standard, depth and distance shaders'};
   const inject=material=>{
    material.userData.templeSourceClip={mode:report.mode,envelope:spec,glsl};
    material.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 vTempleSourceClipPosition;\n'+shader.vertexShader;
     if(!shader.vertexShader.includes('#include <project_vertex>'))throw Error('Source clip vertex injection point missing');
     shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 templeSourceClipPoint=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
       templeSourceClipPoint=instanceMatrix*templeSourceClipPoint;
      #endif
      vTempleSourceClipPosition=(modelMatrix*templeSourceClipPoint).xyz;`);
     shader.fragmentShader='varying vec3 vTempleSourceClipPosition;\n'+glsl+shader.fragmentShader;
     if(!/void main\s*\(\s*\)\s*\{/.test(shader.fragmentShader))throw Error('Source clip fragment injection point missing');
     shader.fragmentShader=shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,match=>match+'\n if(templeSourceIsRetired(vTempleSourceClipPosition))discard;\n');
    };
    material.customProgramCacheKey=()=>`temple-retired-source-v3-${JSON.stringify(spec)}`;
    material.needsUpdate=true;return material;
   };
   sourceMaterial.side=T.DoubleSide;inject(sourceMaterial);
   const depthMaterial=inject(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})),distanceMaterial=inject(new T.MeshDistanceMaterial({side:T.DoubleSide}));
   geometry.clearGroups();geometry.addGroup(0,index.count,0);geometry.userData.templeInteriorFinish=report;
   return {geometry,materials:[sourceMaterial],report,depthMaterial,distanceMaterial,clip:{spec,contains,containsByProfile,roofAt,glsl}};
  }
  return {palette:{...PALETTE},plaster,wood,redwood,roof,wall,applyLining,applySourceShell};
 }
 window.TempleInteriorFinish={create,palette:{...PALETTE}};
})();
;
/* Measured, open timber door lining. Original portal and uploaded mesh are retained. */
(function(){
 'use strict';
 // Bounds for the new head and its two outside reveals. The same dimensions
 // drive the rendered wood and the retired fragments of the scanned facade.
 function replacements(opening){
  const half=opening.clearWidth/2,y=opening.clearHeight,z=opening.centre[2],width=opening.clearWidth;
  const revealWidth=3.6,revealX=half+.59+revealWidth/2;
  return [
   {name:'solid upper frieze',size:[width+1.16,1,1.82],centre:[0,y+1.04,z+.045],finish:'wood'},
   {name:'frieze cap',size:[width+1.28,.09,1.91],centre:[0,y+1.585,z+.045],finish:'edge'},
   ...[-1,1].map(side=>({name:'outer jamb casing '+side,size:[.18,y+.552,1.26],
    centre:[side*(half+.52),(y+.528)/2,z+.025],finish:'wood'})),
   ...[-1,1].flatMap(side=>[
    {name:'stone reveal plinth '+side,size:[revealWidth,.48,.96],centre:[side*revealX,.228,z-.19],finish:'stone'},
    {name:'solid timber reveal '+side,size:[revealWidth,y-.48,.90],centre:[side*revealX,(y+.456)/2,z-.19],finish:'wood'}
   ])
  ];
 }
 function sourceCutouts(opening){
  return replacements(opening).map(p=>{
   const [x,y,z]=p.centre,[w,h,d]=p.size,margin=.0015;
   return [x-w/2-margin,x+w/2+margin,y-h/2-margin,y+h/2+margin,z-d/2-margin,z+d/2+margin];
  });
 }
 window.TempleEntryFrame={sourceCutouts,create(T,{parent,opening,materials={},cameraBox,obstacle}={}){
  if(!parent)throw Error('Main entry frame requires an interior parent');
  const portal=opening||window.TempleNavigation.templeSceneLayout.openings.find(o=>o.id==='main-entry');
  const half=portal.clearWidth/2,top=portal.clearHeight,entryZ=portal.centre[2],z=entryZ;
  const root=new T.Group();root.name='Measured open main-entry timber frame';root.userData.openingId=portal.id;parent.add(root);
  const material=(key,color,roughness=.82,metalness=0)=>materials[key]||new T.MeshStandardMaterial({color,roughness,metalness});
  const timber=material('redwood',0x633b2e),edge=material('darkwood',0x32251d),gold=material('bronze',0x9c8050,.64,.35),stone=material('entryStone',0x938b78,.96);
  const solids=[],unit=new T.BoxGeometry(1,1,1);
  function part(name,w,h,d,mat,x,y,pz,collision=false){
   const o=new T.Mesh(unit,mat);o.name='Entry frame '+name;o.scale.set(w,h,d);o.position.set(x,y,pz);o.castShadow=o.receiveShadow=true;o.userData.entryFrame=true;root.add(o);
   const record={name:o.name,size:[w,h,d],position:[x,y,pz],collision};solids.push(record);
   if(cameraBox&&y+h/2>0)cameraBox(w,h,d,x,y,pz,'Main entry frame');
   if(collision&&obstacle)obstacle(x,pz,w/2,d/2,'正门木作门柱');
   return o;
  }
  // Narrow structural jambs occupy the measured clear gap before the retained
  // source carving (source starts at |x| ~5.376m). Their trim stops at |x|5.32m.
  for(const side of[-1,1]){
   const x=side*(half+.26);
   part('stone shoe '+side,.52,.192,1.04,stone,x,.084,z,true);
   part('jamb '+side,.44,top-.18,.94,timber,x,(top+.18)/2,z,true);
   part('lower collar '+side,.52,.10,1.01,edge,x,.23,z);
   part('capital '+side,.52,.20,1.04,edge,x,top+.10,z);
   for(const face of[-1,1]){
    const faceZ=z+face*.487;
    part('jamb face '+side+' '+face,.28,top-.68,.04,timber,x,top/2+.12,faceZ);
    // Recess-like dark margins give the face a readable raised timber centre;
    // the warm metal is limited to the two base/capital lines.
    for(const s of[-1,1])part('jamb quirk '+side+' '+face+' '+s,.018,top-.73,.046,edge,x+s*.155,top/2+.12,faceZ);
    part('shoe bead '+side+' '+face,.39,.022,.025,gold,x,.29,faceZ+.025*face);
    part('capital bead '+side+' '+face,.43,.022,.025,gold,x,top-.055,faceZ+.025*face);
   }
  }
  // All lintel volumes begin at or above the contracted 8m clear head height.
  // Through lintel + two returns gives a real deep reveal, not a sign over a wall.
  part('through lintel',portal.clearWidth+1.04,.42,1.04,edge,0,top+.21,z);
  for(const face of[-1,1]){
   const faceZ=z+face*.555;
   part('lintel fascia '+face,portal.clearWidth+1.04,.28,.07,timber,0,top+.22,faceZ);
   part('lintel lower quirk '+face,portal.clearWidth+.92,.035,.08,edge,0,top+.052,faceZ);
   part('lintel gold bead '+face,portal.clearWidth+.84,.018,.018,gold,0,top+.36,faceZ+.045*face);
  }
  part('crown rail',portal.clearWidth+1.04,.12,1.12,timber,0,top+.48,z);
  // Rebuilt timber and stone finish the heads and sides of the original portal.
  for(const p of replacements(portal)){
   part(p.name,...p.size,p.finish==='edge'?edge:p.finish==='stone'?stone:timber,...p.centre);
  }
  // Seat the room-side casing on the wall face and carry its inner bead
  // continuously around both jambs and the underside of the frieze.
  const roomFace=window.TempleInteriorShell?.spec.portal.fromZ??z-.8;
  const casingWidth=.58,casingDepth=.008,baseY=-.012,headY=top+.54;
  const roomZ=roomFace-casingDepth/2,trimZ=roomFace-casingDepth-.0009;
  const beadInset=.074,beadSize=.027,beadY=top+.076,footTop=.27;
  for(const side of[-1,1]){
   const x=side*(half+casingWidth/2);
   part('hall casing foot '+side,casingWidth,footTop-baseY,casingDepth,edge,x,(baseY+footTop)/2,roomZ,true);
   part('hall casing jamb '+side,casingWidth,headY-footTop,casingDepth,timber,x,(footTop+headY)/2,roomZ);
   part('hall casing outer moulding '+side,.048,headY-footTop,.0018,edge,side*(half+casingWidth-.035),(footTop+headY)/2,trimZ);
   part('hall casing inner bead '+side,beadSize,beadY-beadSize/2-footTop,.0018,gold,side*(half+beadInset),
     (beadY-beadSize/2+footTop)/2,trimZ);
  }
  part('hall casing head',portal.clearWidth,.54,casingDepth,timber,0,top+.27,roomZ);
  part('hall casing head bead',portal.clearWidth+beadInset*2+beadSize,beadSize,.0018,gold,0,beadY,trimZ);
  // Flush threshold. Its top is the existing -12mm finished floor; it adds no step.
  part('flush stone sill',portal.clearWidth,.012,.80,stone,0,-.018,entryZ-.40);
  // The sill is one solid finish; coplanar edge strips caused moving stripes.
  root.userData.clearWidth=portal.clearWidth;root.userData.clearHeight=top;root.userData.thresholdY=portal.thresholdY;
  root.userData.sourceRelation='Freestanding door lining inside the retained source portal; no new door leaf';
  root.updateMatrixWorld(true);
  return{
   root,solids,clearWidth:portal.clearWidth,clearHeight:top,thresholdY:portal.thresholdY,openingId:portal.id,
   roomSideOuterHalfWidth:half+casingWidth,roomSideFaceZ:roomFace-casingDepth
  };
 }};
})();
;
(function () {
  'use strict';
  const sources = {
    timber:'assets/finish-nanmu.webp',
    lacquer:'assets/finish-jade-lacquer.webp',
    stone:'assets/finish-bluestone.webp',
    plaster:'assets/finish-limewash.webp',
    dragons:'assets/finish-dragon-caisson.webp',
    relief:'assets/finish-dragon-relief.webp',
    altar:'assets/altar-buddha-panels.webp',
    wealth:'assets/altar-wealth-panel.webp',
    couplets:'assets/main-hall-couplets.webp'
  };
  const requests = new Map();
  const device=window.navigator||{};
  const compact=!!window.TempleGate?.eco || (!window.TempleGate?.hd && (device.connection?.saveData ||
    (device.deviceMemory>0&&device.deviceMemory<=4)||(device.hardwareConcurrency>0&&device.hardwareConcurrency<=4)));
  function source(T,finish,small){
    if(!['timber','stone','brocade','meadow'].includes(finish))
      return window.TempleAssets.texture(T,sources[finish]);
    const path='assets/surface-'+finish;
    return window.TempleAssets.texture(T,path+(small?'-small':'')+'.webp').catch(error=>{
      if(sources[finish])return window.TempleAssets.texture(T,sources[finish]);
      // Keep a transient fallback out of the full-resolution cache.
      if(!small&&finish==='meadow') {
        requests.delete('meadow:full');
        return load(T,finish,true);
      }
      if(!small)return window.TempleAssets.texture(T,path+'-small.webp');
      throw error;
    });
  }

  function load(T, finish, small=compact) {
    const key=finish+(small?':small':':full');
    if (!requests.has(key)) {
      requests.set(key, source(T,finish,small).then(texture => {
        texture.colorSpace = finish === 'relief' ? T.NoColorSpace : T.SRGBColorSpace;
        texture.anisotropy = small ? 2 : finish==='meadow' ? 4 : 8;
        if(finish==='meadow')texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
        return texture;
      }).catch(error => {
        requests.delete(key);
        throw error;
      }));
    }
    return requests.get(key);
  }

  function apply(T, material, finish, {repeat=1, tint=0xffffff, bump=.018, roughness=material.roughness}={}) {
    return load(T, finish).then(base => {
      const texture = base.clone();
      texture.wrapS=texture.wrapT=['timber','stone'].includes(finish)?T.MirroredRepeatWrapping:T.RepeatWrapping;
      texture.repeat.set(repeat,finish==='timber'?repeat*2:repeat);
      texture.needsUpdate = true;
      material.color.set(tint);
      material.map = texture;
      material.bumpMap = texture;
      material.bumpScale = bump;
      material.roughness = roughness;
      material.needsUpdate = true;
      return true;
    }).catch(() => false);
  }

  function floor(T, material, canvas) {
    return load(T, 'timber').then(timber => {
      const context = canvas.getContext('2d');
      context.save();
      context.globalCompositeOperation = 'soft-light';
      context.globalAlpha = .56;
      context.drawImage(timber.image, 0, 0, canvas.width, canvas.height);
      context.restore();
      material.map.needsUpdate = true;
      material.bumpMap = material.map;
      material.bumpScale = .018;
      // An independent fine grain gives the eye detail between plank seams.
      const pores=timber.clone();pores.wrapS=pores.wrapT=T.MirroredRepeatWrapping;
      pores.repeat.set(21,11);pores.needsUpdate=true;
      material.bumpMap=pores;
      material.map.anisotropy=compact?2:8;
      material.roughness = .47;
      material.needsUpdate = true;
      return true;
    }).catch(() => false);
  }

  function caissonPlaque(T, material) {
    return Promise.all([load(T,'dragons'),load(T,'relief')]).then(([color, height]) => {
      material.color.set(0xffffff);
      material.map = color;
      material.bumpMap = height;
      material.bumpScale = .072;
      material.metalnessMap = height;
      material.metalness = .32;
      material.needsUpdate = true;
      return height;
    }).catch(() => null);
  }

  function altarPanel(T, material, finish) {
    return load(T,finish).then(texture=>{
      material.color.set(0xf5ead6);
      material.map=material.bumpMap=material.emissiveMap=texture;
      material.bumpScale=finish==='wealth'?.023:.035;
      material.emissive.set(0xc69858);
      material.emissiveIntensity=.16;
      material.needsUpdate=true;
      return true;
    }).catch(()=>false);
  }
  window.TempleFinishes = {apply,floor,caissonPlaque,altarPanel,load};
})();
;
(function () {
  'use strict';
  const centerZ = .20;
  const bayHalf = 5.86;
  const tiers = [
    {outer:5.04, inner:4.44, low:15.12, high:15.88},
    {outer:4.44, inner:3.78, low:15.88, high:16.70},
    {outer:3.78, inner:3.14, low:16.70, high:17.58},
    {outer:3.14, inner:2.59, low:17.58, high:18.38}
  ];
  const points = Array.from({length:8}, (_, index) => {
    const angle = Math.PI/8 + index*Math.PI/4;
    return [Math.cos(angle),Math.sin(angle)];
  });

  const pavilionPalette={
    tea:{
      coffer:0xd4ad66,timber:0xad8046,accent:0xe0bf81,gold:0xf0cc80,plaque:0x856033,
      frieze:['#ad7840','#f0d69d','#6e4e2f','#f7d88f','#ffe6af'],
      panel:['#f1d498','#b6884c','#765134','#c39252','#f4d899','#e7ca94','#b3834e','#d6ad71']
    },
    wenchang:{
      coffer:0x486060,timber:0x66352a,accent:0xa44228,gold:0xe4af56,plaque:0x183e39,
      frieze:['#826239','#f5d389','#304b49','#d77e42','#fcdfa0'],
      panel:['#83ada2','#ab6437','#5e4133','#b08c4c','#d9bc72','#873624','#a26731','#365651']
    },
    scripture:{
      coffer:0xc9ad83,timber:0x9a7853,accent:0xe0caab,gold:0xc29d64,plaque:0x596657,
      frieze:['#b39775','#ead5b1','#6c7766','#f3deb3','#e3cca3'],
      panel:['#e4d6b9','#b99d79','#82674f','#b29673','#e9d2a5','#b3ad92','#b59670','#77816b']
    }
  };

  function fretwork(T, [ground,edge,cloud,line,bead]=['#633b32','#9b6944','#283d34','#c49b5b','#c19353']) {
    const canvas = document.createElement('canvas');
    canvas.width=640; canvas.height=96;
    const context=canvas.getContext('2d');
    context.fillStyle=ground;
    context.fillRect(0,0,640,96);
    context.fillStyle=edge;
    context.fillRect(0,4,640,3);
    context.fillRect(0,89,640,3);
    for(let x=40;x<640;x+=80){
      context.beginPath();
      context.moveTo(x-31,68);
      context.bezierCurveTo(x-16,67,x-19,40,x,23);
      context.bezierCurveTo(x+19,40,x+16,67,x+31,68);
      context.bezierCurveTo(x+22,55,x+11,68,x+6,76);
      context.lineTo(x-6,76);
      context.bezierCurveTo(x-11,68,x-22,55,x-31,68);
      context.fillStyle=cloud;
      context.fill();
      context.strokeStyle=line;
      context.lineWidth=2;
      context.stroke();
      context.fillStyle=bead;
      context.beginPath();
      context.ellipse(x,52,3,7,0,0,Math.PI*2);
      context.fill();
    }
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=T.RepeatWrapping;
    texture.anisotropy=4;
    return texture;
  }

  function paintedPanels(T, [center,edge,outer,rim,gold,line,petal,leaf]=['#3b574c','#1a302d','#332321','#875143','#b39560','#6e8876','#916052','#617d6a']) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const context=canvas.getContext('2d');
    const dye=context.createRadialGradient(256,256,40,256,256,360);
    dye.addColorStop(0,center);
    dye.addColorStop(1,edge);
    context.fillStyle=dye;
    context.fillRect(0,0,512,512);
    context.strokeStyle='#0e211f26';
    context.lineWidth=1;
    for(let x=3;x<512;x+=5){
      context.beginPath();context.moveTo(x,0);
      context.bezierCurveTo(x+8,110,x-10,350,x+2,512);context.stroke();
    }
    for(const [inset,color,width] of [[7,outer,14],[16,rim,8],[26,gold,2],[36,line,2]]){
      context.strokeStyle=color;context.lineWidth=width;
      context.strokeRect(inset,inset,512-2*inset,512-2*inset);
    }
    context.translate(256,256);
    context.strokeStyle='#ad8b54';
    context.lineWidth=2;
    for(const radius of [48,133,147]){
      context.beginPath();context.arc(0,0,radius,0,2*Math.PI);context.stroke();
    }
    for(let i=0;i<8;i++){
      context.save();
      context.rotate(i*Math.PI/4);
      context.beginPath();context.moveTo(0,-17);
      context.bezierCurveTo(-45,-49,-27,-89,0,-125);
      context.bezierCurveTo(27,-89,45,-49,0,-17);
      context.fillStyle=i%2?petal:leaf;
      context.fill();context.stroke();
      context.beginPath();context.moveTo(0,-32);context.quadraticCurveTo(-12,-71,0,-110);
      context.stroke();
      context.restore();
    }
    context.fillStyle='#ad8855';context.beginPath();context.arc(0,0,11,0,2*Math.PI);context.fill();
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  }

  function bracketProfile(T) {
    // Irregular lipped arms catch the light at the same edges as carved wood.
    const shape=new T.Shape();
    shape.moveTo(-.5,.39);shape.lineTo(.5,.39);shape.lineTo(.5,.25);
    shape.bezierCurveTo(.27,.24,.24,.03,.10,0);
    shape.lineTo(-.10,0);
    shape.bezierCurveTo(-.24,.03,-.27,.24,-.5,.25);
    shape.closePath();
    const geometry=new T.ExtrudeGeometry(shape,{
      depth:1, curveSegments:4, bevelEnabled:true, bevelSize:.024, bevelThickness:.024, bevelSegments:1
    });
    geometry.translate(0,-.19,-.5);
    return geometry;
  }

  function plaqueGeometry(T, radius) {
    const along=8, segments=8*along, rings=40;
    const positions=[0,0,0],uv=[.5,.5],index=[];
    for(let ring=1;ring<=rings;ring++){
      for(let sample=0;sample<segments;sample++){
        const side=Math.floor(sample/along), fraction=(sample%along)/along;
        const a=points[side],b=points[(side+1)%8];
        const x=(a[0]+(b[0]-a[0])*fraction)*ring/rings;
        const y=(a[1]+(b[1]-a[1])*fraction)*ring/rings;
        positions.push(x*radius,y*radius,0);
        uv.push(x/2+.5,y/2+.5);
        const next=(sample+1)%segments, start=1+(ring-1)*segments;
        if(ring===1)index.push(0,start+sample,start+next);
        else index.push(start-segments+sample,start+sample,start+next,start-segments+sample,start+next,start-segments+next);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setIndex(index);
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    return geometry;
  }

  function sculptRelief(panel, heightTexture) {
    const canvas=document.createElement('canvas');
    const size=256;
    canvas.width=canvas.height=size;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    context.drawImage(heightTexture.image,0,0,size,size);
    const pixels=context.getImageData(0,0,size,size).data;
    const {position,uv}=panel.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const x=Math.round(uv.getX(i)*(size-1)),y=Math.round((1-uv.getY(i))*(size-1));
      position.setZ(i,.145*pixels[(y*size+x)*4]/255);
    }
    position.needsUpdate=true;
    panel.geometry.computeVertexNormals();
    panel.geometry.computeBoundingSphere();
  }

  function create(T, world, pavilion=null) {
    const root = new T.Group();
    root.name=pavilion?(pavilion.id==='scripture'?'Scripture library':pavilion.id==='wenchang'?'Wenchang hall':'Wealth pavilion')+' octagonal dragon ceiling':'Main hall octagonal dragon caisson';
    const first=tiers[0],planScale=.96,heightScale=.80;
    let halfX=0,halfZ=0;
    if(pavilion){
      const [a,b,c,d]=pavilion.bounds;
      halfX=((b-a)/2-.11)/planScale;
      halfZ=((d-c)/2-.11)/planScale;
      root.scale.set(planScale,heightScale,planScale);
      root.position.set(pavilion.x,(pavilion.y??0)+pavilion.ceilingY-first.low*heightScale,(c+d)/2);
    }else root.position.z=centerZ;
    world.interiorRoot.add(root);
    const finish = window.TempleFinishes;
    const palette=pavilionPalette[pavilion?.id];
    const physical=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
    const jade=physical(palette?.coffer??0x294238,.59,.10);
    const timber=physical(palette?.timber??0x402a22,.61,.05);
    const red=physical(palette?.accent??0x6d3530,.63,.04);
    const gold=physical(palette?.gold??0xa77b44,.46,.47);
    const plaque=physical(palette?.plaque??0x213e34,.66,.18);
    const frieze=physical(0xf1d4ac,.72,.09);
    const painted=physical(0xe3d7ba,.73,.06);
    frieze.map=fretwork(T,palette?.frieze);
    painted.map=paintedPanels(T,palette?.panel);
    const state={tiers:tiers.length,brackets:0,triangleCount:0,drawCalls:0,plaqueLoaded:false};
    const strips=new Map();
    const section=(radius,height,index)=>[points[index][0]*radius,height,points[index][1]*radius];
    function face(material, corners, uv) {
      let data=strips.get(material);
      if(!data)strips.set(material,data={positions:[],uv:[]});
      for(let i=1;i<corners.length-1;i++){
        for(const index of [0,i,i+1]){
          data.positions.push(...corners[index]);data.uv.push(...uv[index]);
        }
      }
    }
    function strip(material, r0,y0,r1,y1, repeats=1) {
      for(let side=0;side<8;side++){
        const next=(side+1)%8;
        face(material,[section(r0,y0,side),section(r0,y0,next),section(r1,y1,next),section(r1,y1,side)],
          [[0,0],[repeats,0],[repeats,1],[0,1]]);
      }
    }
    strip(timber,first.outer+.16,first.low+.21,first.outer+.16,first.low-.08);
    strip(timber,first.outer+.16,first.low-.08,first.outer-.18,first.low-.08);
    strip(gold,first.outer-.19,first.low-.083,first.outer-.23,first.low-.082);
    for(const {outer,inner,low,high} of tiers) {
      strip(jade,outer-.02,low,inner,high-.08,3);
      strip(red,outer+.025,low-.12,outer+.025,low+.085);
      strip(frieze,outer-.035,low+.066,outer-.25,low+.30);
      strip(gold,inner+.085,high-.17,inner+.049,high-.14);
      strip(timber,inner+.049,high-.14,inner,high);
    }
    const plateRadius=tiers.at(-1).inner;
    const plateHeight=tiers.at(-1).high;
    strip(gold,plateRadius+.045,plateHeight-.035,plateRadius-.09,plateHeight-.022);
    // Four painted spandrels close the space between the octagon and its square beam bay.
    const soffitY=first.low-.079;
    for(let side=0;side<8;side++){
      const next=(side+1)%8;
      const a=section(first.outer+.155,soffitY,side),b=section(first.outer+.155,soffitY,next);
      const out=([x,y,z])=>{
        const scale=bayHalf/Math.max(Math.abs(x),Math.abs(z));
        return [x*scale,y,z*scale];
      };
      const corners=[a,b,out(b)];
      if(Math.sign(a[0])===Math.sign(b[0])&&Math.sign(a[2])===Math.sign(b[2])){
        corners.push([Math.sign(a[0])*bayHalf,soffitY,Math.sign(a[2])*bayHalf]);
      }
      corners.push(out(a));
      face(painted,corners,corners.map(([x,,z])=>[(bayHalf-Math.abs(x))/2.8,(bayHalf-Math.abs(z))/2.8]));
    }
    const baySpan=bayHalf*2/3,wingEdge=10.4,boardsY=soffitY+.05;
    const panelUV=[[0,0],[1,0],[1,1],[0,1]];
    function coffer(x,z,endX,endZ){
      face(painted,[[x,boardsY,z],[endX,boardsY,z],[endX,boardsY,endZ],[x,boardsY,endZ]],panelUV);
    }
    const xCuts=[-halfX,-bayHalf,-bayHalf/3,bayHalf/3,bayHalf,halfX];
    const zCuts=[-halfZ,-bayHalf,-bayHalf/3,bayHalf/3,bayHalf,halfZ];
    if(pavilion){
      for(let row=0;row<5;row++)for(let column=0;column<5;column++){
        if(row!==0&&row!==4&&column!==0&&column!==4)continue;
        coffer(xCuts[column],zCuts[row],xCuts[column+1],zCuts[row+1]);
      }
      state.coverage='wall-to-wall';state.perimeterCoffers=16;
      state.edgeHeight=(pavilion.y??0)+pavilion.ceilingY;
      state.centreHeight=root.position.y+plateHeight*heightScale;
    }else for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const z=-bayHalf+i*baySpan;
        coffer(side*bayHalf,z,side*wingEdge,z+baySpan);
      }
    }
    for(const [material,{positions,uv}] of strips){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      material.side=T.DoubleSide;
      const mesh=new T.Mesh(geometry,material);
      if(material===painted)mesh.name='Painted caisson spandrels and side coffers';
      mesh.receiveShadow=true;
      root.add(mesh);
    }

    const panel=new T.Mesh(plaqueGeometry(T,plateRadius),plaque);
    panel.name='Double-dragon ceiling plaque';
    panel.rotation.x=Math.PI/2;panel.position.y=plateHeight+.005;
    root.add(panel);
    const block=new T.BoxGeometry(1,1,1),arm=bracketProfile(T);
    const batches=new Map(), transform=new T.Object3D();
    function stamp(geometry,material,x,y,z,w,h,d,angle=0) {
      let byMaterial=batches.get(geometry);
      if(!byMaterial)batches.set(geometry,byMaterial=new Map());
      let instances=byMaterial.get(material);
      if(!instances)byMaterial.set(material,instances=[]);
      transform.position.set(x,y,z);transform.rotation.set(0,angle,0);transform.scale.set(w,h,d);
      transform.updateMatrix();
      instances.push(transform.matrix.clone());
    }
    for(const [index,{outer,inner,low,high}] of tiers.entries()){
      for(let side=0;side<8;side++){
        const [ax,az]=points[side], [bx,bz]=points[(side+1)%8];
        const angle=-Math.atan2(bz-az,bx-ax);
        const spacing=index<2?[.15,.38,.62,.85]:[.23,.5,.77];
        for(const step of spacing){
          const x=ax+(bx-ax)*step,z=az+(bz-az)*step;
          for(let level=0;level<3;level++){
            const fraction=(level+.8)/4.1,radius=outer+(inner-outer)*fraction;
            const y=low+(high-low)*fraction-.11;
            const width=.32+level*.14;
            stamp(arm,level===1?red:jade,x*radius,y,z*radius,width,.44,.29+level*.028,angle);
            stamp(block,gold,x*(radius-.11),y+.115,z*(radius-.11),width*.88,.033,.067,angle);
          }
          state.brackets++;
        }
      }
    }
    // Support the peripheral coffers on complete transverse and longitudinal beams.
    if(pavilion){
      const railBeadY=soffitY-.12,railBeadHeight=.027;
      state.perimeterTrimBottom=root.position.y+(railBeadY-railBeadHeight/2)*heightScale;
      function rail(x0,z0,x1,z1,wide){
        const span=Math.hypot(x1-x0,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;
        const angle=-Math.atan2(z1-z0,x1-x0),width=wide?.31:.16;
        stamp(block,timber,x,soffitY+.06,z,span,.35,width,angle);
        stamp(block,gold,x,railBeadY,z,span,railBeadHeight,width*.35,angle);
      }
      for(const x of xCuts){
        if(Math.abs(x)>=bayHalf)rail(x,-halfZ,x,halfZ,true);
        else{rail(x,-halfZ,x,-bayHalf,false);rail(x,bayHalf,x,halfZ,false);}
      }
      for(const z of zCuts){
        if(Math.abs(z)>=bayHalf)rail(-halfX,z,halfX,z,true);
        else{rail(-halfX,z,-bayHalf,z,false);rail(bayHalf,z,halfX,z,false);}
      }
      for(const z of [-halfZ+.38,halfZ-.38]){
        for(const x of [-halfX+.47,-bayHalf,bayHalf,halfX-.47]){
          stamp(arm,red,x,soffitY-.20,z,.55,.52,.30);
          stamp(block,gold,x,soffitY-.19,z,.24,.055,.33);
        }
      }
    }else for(const side of [-1,1]){
      const x=side*bayHalf;
      stamp(block,timber,x,15.16,0,.29,.59,2*bayHalf);
      stamp(block,gold,x,14.858,0,.065,.027,2*bayHalf);
      stamp(block,timber,side*wingEdge,15.18,0,.24,.47,2*bayHalf);
      for(let i=0;i<=3;i++){
        const z=-bayHalf+i*baySpan;
        stamp(block,timber,side*(wingEdge+bayHalf)/2,15.09,z,wingEdge-bayHalf,.35,.20);
      }
      stamp(block,timber,0,15.19,x,2*wingEdge,.64,.37);
      stamp(block,gold,0,14.865,x,2*wingEdge,.026,.13);
      // The caisson replaces the full crossbeam. Seat each column inside
      // this bay on its own short beam, clear of the painted centre.
      for(const column of world.architecture.columns){
        const z=column.z-centerZ;
        if(Math.sign(column.x)!==side||Math.abs(z)>bayHalf)continue;
        const cx=column.x,bottom=column.height-.22,top=column.height+.18;
        stamp(block,timber,cx,(bottom+top)/2,z,1.16,top-bottom,1.36);
        stamp(block,gold,cx,top+.02,z,1.08,.04,1.28);
        const seat=top+.04;
        const roof=world.architecture.shell.roofAt(cx,column.z)+world.architecture.shell.spec.roofThickness/2;
        if(roof>seat)stamp(block,timber,cx,(seat+roof)/2,z,.26,roof-seat,.28);
      }
      for(const localZ of [-bayHalf,bayHalf]){
        const roof=world.architecture.shell.roofAt(x,localZ+centerZ);
        const bottom=15.39;
        if(roof>bottom)stamp(block,timber,x,(roof+bottom)/2,localZ,.28,roof-bottom,.30);
      }
    }
    // A small moulded outer cornice echoes the gilded lantern brackets in the reference.
    for(let index=0;index<8;index+=2){
      const [a,b]=[points[index],points[(index+1)%8]];
      const x=(a[0]+b[0])*2.47,z=(a[1]+b[1])*2.47,angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      stamp(arm,gold,x,15.19,z,1.12,.53,.44,angle);
      stamp(arm,jade,x*.99,15.40,z*.99,.72,.48,.46,angle);
    }
    for(const [geometry,byMaterial] of batches){
      for(const [material,instances] of byMaterial){
        const mesh=new T.InstancedMesh(geometry,material,instances.length);
        mesh.receiveShadow=true;
        instances.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
        mesh.instanceMatrix.needsUpdate=true;
        mesh.computeBoundingSphere();
        root.add(mesh);
      }
    }
    const power=pavilion?370:630;
    const bounce=new T.SpotLight(0xffd9a5,power,0,pavilion?.81:.59,.75,2);
    bounce.name='Caisson warm reflected light';
    bounce.position.set(-1.9,pavilion?first.low-5.8:7.9,pavilion?2.6:3.8);
    bounce.target.position.set(0,plateHeight,0);
    root.add(bounce,bounce.target);
    for(const child of root.children){
      if(!child.isMesh)continue;
      state.drawCalls++;
      const count=child.geometry.index?.count??child.geometry.attributes.position.count;
      state.triangleCount+=count/3*(child.isInstancedMesh?child.count:1);
    }
    const ready=finish ? Promise.all([
      ...(!palette?[
        finish.apply(T,jade,'lacquer',{tint:0xc2d8c8,bump:.018}),
        finish.apply(T,timber,'timber',{tint:0xcdb3a0,bump:.023})
      ]:[]),
      finish.caissonPlaque(T,plaque).then(height=>{
        state.plaqueLoaded=!!height;
        if(height)sculptRelief(panel,height);
        return !!height;
      })
    ]) : Promise.resolve([]);
    const target=root.localToWorld(new T.Vector3(0,plateHeight,0));
    return {
      root,state,ready,
      aimCamera(camera){
        if(pavilion){
          const elevation=.90,span=Math.max(halfZ*planScale,halfX*planScale/camera.aspect),height=pavilion.ceilingY-elevation;
          const fov=T.MathUtils.clamp(T.MathUtils.radToDeg(2*Math.atan(span*1.10/height)),74,124);
          camera.position.set(root.position.x,(pavilion.y??0)+elevation,root.position.z+.085);
          if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
          camera.lookAt(target);camera.updateMatrixWorld();return;
        }
        const desktop=T.MathUtils.smoothstep(camera.aspect,.55,1.45);
        const elevation=T.MathUtils.lerp(1.75,5.25,desktop);
        camera.position.set(0,elevation,centerZ+T.MathUtils.lerp(.65,2.60,desktop));
        const halfHeight=soffitY-elevation-.35;
        const fov=T.MathUtils.clamp(T.MathUtils.radToDeg(2*Math.atan(6.35/(halfHeight*camera.aspect))),65,103);
        if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
        camera.lookAt(target);
        camera.updateMatrixWorld();
      },
      setLight(time,weather){
        bounce.intensity=power*(time==='night'?490/630:time==='sunset'?760/630:1)*(weather==='clear'?1:.84);
      }
    };
  }
  window.TempleCeiling={
    create,
    beamBay:{minZ:centerZ-bayHalf,maxZ:centerZ+bayHalf}
  };
})();
;
(function () {
  'use strict';

  function instances(T, parent, layer) {
    const batches = new Map(), pose = new T.Object3D();
    function add(geometry, material, position, size, yaw=0) {
      let materials = batches.get(geometry);
      if(!materials)batches.set(geometry,materials=new Map());
      let list = materials.get(material);
      if(!list)materials.set(material,list=[]);
      pose.position.set(...position);pose.scale.set(...size);pose.rotation.set(0,yaw,0);
      pose.updateMatrix();list.push(pose.matrix.clone());
    }
    function finish(castShadow=false) {
      for(const [geometry,materials] of batches)for(const [material,list] of materials){
        const mesh=new T.InstancedMesh(geometry,material,list.length);
        mesh.layers.set(layer);
        mesh.castShadow=castShadow;
        mesh.receiveShadow=true;
        list.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
        mesh.instanceMatrix.needsUpdate=true;
        mesh.computeBoundingSphere();
        parent.add(mesh);
      }
    }
    return {add,finish};
  }

  function lightFalloff(T) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const context=canvas.getContext('2d'),radial=context.createRadialGradient(32,32,2,32,32,31);
    radial.addColorStop(0,'rgba(32,21,16,.40)');
    radial.addColorStop(.49,'rgba(32,21,16,.25)');
    radial.addColorStop(1,'rgba(32,21,16,0)');
    context.fillStyle=radial;context.fillRect(0,0,64,64);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    return texture;
  }

  function windowLight(T, parent) {
    const strength={value:.2};
    const material=(fragment,blending=T.AdditiveBlending)=>new T.ShaderMaterial({
      uniforms:{strength},transparent:true,depthWrite:false,side:T.DoubleSide,blending,
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:fragment
    });
    const shaft=material(`varying vec2 vUv;uniform float strength;
      void main(){
        float edge=1.-smoothstep(.12,.5,abs(vUv.x-.5));
        float fade=smoothstep(0.,.16,vUv.y)*(1.-smoothstep(.58,1.,vUv.y));
        gl_FragColor=vec4(1.,.70,.40,strength*.25*edge*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    const veil=new T.Group();veil.name='Afternoon light through the main portal';parent.add(veil);
    for(const y of [0,1]){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(y===0?
        [-1.55,7.12,14.24,1.45,7.12,14.24,-5.1,.23,-1.7,.65,.23,-1.7]:
        [-.05,5.6,14.25,-.05,7.84,14.25,-4.20,.06,-.9,-4.20,1.45,-.9],3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));
      geometry.setIndex([0,1,2,1,3,2]);
      const mesh=new T.Mesh(geometry,shaft);
      mesh.renderOrder=3;veil.add(mesh);
    }
    const bounce=material(`varying vec2 vUv;uniform float strength;
      void main(){
        vec2 p=vUv*2.-1.;
        float edge=1.-smoothstep(.03,1.,length(p));
        float mullion=.87+.13*cos(p.x*30.+p.y*7.);
        gl_FragColor=vec4(.98,.61,.29,edge*edge*mullion*strength*.39);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    const wash=new T.Mesh(new T.PlaneGeometry(8.15,15.6),bounce);
    wash.name='Soft portal light on oiled floor';wash.rotation.x=-Math.PI/2;
    wash.rotation.z=-.17;wash.position.set(-1.65,-.007,6.48);
    veil.add(wash);
    return {root:veil,strength};
  }

  function interior(T, world) {
    const root=new T.Group();root.name='Finished hall millwork and lamps';world.interiorRoot.add(root);
    const batch=instances(T,root,0);
    const cube=new T.BoxGeometry(1,1,1),hex=new T.CylinderGeometry(.5,.5,1,8);
    const cap=new T.CylinderGeometry(.19,.58,.16,8);
    const brass=new T.MeshStandardMaterial({color:0xa27642,roughness:.56,metalness:.44});
    const lacquer=new T.MeshStandardMaterial({color:0x382622,roughness:.56});
    const paper=new T.MeshStandardMaterial({color:0xe7bd7d,emissive:0xef9a48,emissiveIntensity:.49,roughness:.80});
    const contact=new T.PlaneGeometry(2,2);
    contact.rotateX(-Math.PI/2);
    const contactMat=new T.MeshBasicMaterial({map:lightFalloff(T),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    for(const mat of world.mats){
      if(!mat.room)batch.add(contact,contactMat,[mat.x,-.009,mat.z],[.91,1,1.03]);
    }
    const knot=new T.SphereGeometry(.5,10,7),fringe=new T.CylinderGeometry(.26,.48,1,10);
    const vermilion=new T.MeshStandardMaterial({color:0x943920,roughness:.76});
    for(const {x,z} of world.architecture.columns) {
      const side=Math.sign(x),lampX=x-side*.64;
      batch.add(contact,contactMat,[x,-.008,z],[1.04,1,1.04]);
      for(const [y,width] of [[.29,.87],[4.67,.84],[15.55,.78]])batch.add(hex,brass,[x,y,z],[width,.057,width],Math.PI/8);
      batch.add(cube,lacquer,[x-side*.39,4.86,z],[.84,.14,.18]);
      batch.add(hex,paper,[lampX,4.34,z],[.47,.68,.47],Math.PI/8);
      batch.add(cap,brass,[lampX,4.775,z],[.72,.90,.72],Math.PI/8);
      batch.add(hex,brass,[lampX,3.974,z],[.58,.09,.58],Math.PI/8);
      batch.add(hex,vermilion,[lampX,3.871,z],[.028,.135,.028]);
      batch.add(knot,brass,[lampX,3.811,z],[.084,.092,.084]);
      batch.add(fringe,vermilion,[lampX,3.624,z],[.113,.306,.113]);
      batch.add(hex,brass,[lampX,3.743,z],[.075,.032,.075]);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4+Math.PI/8;
        const dx=Math.cos(angle)*.224,dz=Math.sin(angle)*.224;
        batch.add(cube,lacquer,[lampX+dx,4.34,z+dz],[.029,.72,.029],angle);
      }
    }
    // Fine rails and recessed timber panels are mounted directly to the sealed walls.
    for(const side of [-1,1]) {
      const x=side*19.955;
      batch.add(cube,lacquer,[x,.13,-.58],[.074,.19,29.7]);
      batch.add(cube,brass,[x,1.265,-.58],[.068,.027,29.7]);
      batch.add(cube,lacquer,[x,1.32,-.58],[.064,.07,29.7]);
      for(let z=-14.87;z<14;z+=1.64)batch.add(cube,lacquer,[x,.69,z],[.047,1.09,.069]);
    }
    batch.finish();
    const falloff=windowLight(T,world.interiorRoot);
    // Dust follows the slanted shaft. One batched point cloud, no extra lights.
    const motePositions=[],motePhases=[];
    let dustSeed=915;
    const unit=()=>((dustSeed=Math.imul(dustSeed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<112;i++){
      const t=unit();
      motePositions.push(-2.8+2.8*t+(unit()-.5)*4,.48+t*5.6+unit()*.95,.5+13*t+(unit()-.5)*1.25);
      motePhases.push(unit()*6.28);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(motePositions,3));
    geo.setAttribute('qtPhase',new T.Float32BufferAttribute(motePhases,1));
    const seconds={value:0};
    const dustMat=new T.ShaderMaterial({
      uniforms:{seconds,amount:falloff.strength},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute float qtPhase;uniform float seconds;varying float shimmer;
        void main(){
         float a=seconds*.29+qtPhase;
         vec3 p=position+vec3(.25*sin(a),.38*cos(a*.68+qtPhase),.18*cos(a));
         vec4 q=modelViewMatrix*vec4(p,1.);
         gl_Position=projectionMatrix*q;
         gl_PointSize=clamp((13.+5.*cos(qtPhase))/max(.5,-q.z),1.,3.8);
         shimmer=(.61+.32*sin(a*2.7))*smoothstep(.32,1.55,-q.z)*(1.-smoothstep(11.,24.,-q.z));
        }`,
      fragmentShader:`varying float shimmer;uniform float amount;
        void main(){
         vec2 d=gl_PointCoord-.5;
         float glow=1.-smoothstep(0.,.25,dot(d,d));
         gl_FragColor=vec4(1.,.82,.47,glow*shimmer*amount*1.55);
        }`
    });
    const dust=new T.Points(geo,dustMat);dust.name='Sunlit motes inside main portal';
    dust.renderOrder=4;falloff.root.add(dust);
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    function updateMotes(t,camera,effects){
      dust.visible=!reduced&&effects>.5&&!!camera&&Math.abs(camera.x)<23&&Math.abs(camera.z-7)<23;
      if(dust.visible)seconds.value=t;
    }
    return {
      root,updateMotes,
      setAtmosphere(time,weather){
        const overcast=weather==='clear'?1:.34;
        falloff.strength.value=(time==='night'?0:time==='sunset'?.49:.21)*overcast;
        falloff.root.visible=falloff.strength.value>0;
        paper.emissiveIntensity=time==='night'?.83:time==='sunset'?.66:.43;
      }
    };
  }

  function entranceDrums(T, batch, specifications, stone, rim, tile) {
    const profile=[
      [0,-.248],[.396,-.248],[.442,-.236],[.475,-.205],[.51,-.16],
      [.536,-.075],[.543,0],[.535,.095],[.512,.156],[.478,.204],[.443,.238],[.399,.247],[0,.247]
    ];
    const barrel=new T.LatheGeometry(profile.map(([radius,depth])=>new T.Vector2(radius,depth)),40);
    barrel.rotateX(Math.PI/2);
    const ridge=new T.TorusGeometry(.416,.021,7,40);
    const medallion=new T.TorusGeometry(.272,.014,6,36);
    const shape=new T.Shape();
    shape.moveTo(-.50,.145);shape.lineTo(.50,.145);shape.lineTo(.50,.27);
    shape.bezierCurveTo(.46,.39,.37,.49,.301,.43);
    shape.bezierCurveTo(.24,.32,.11,.312,0,.312);
    shape.bezierCurveTo(-.11,.312,-.24,.32,-.301,.43);
    shape.bezierCurveTo(-.37,.49,-.46,.39,-.50,.27);
    shape.closePath();
    const saddle=new T.ExtrudeGeometry(shape,{depth:.57,bevelEnabled:true,bevelSize:.019,bevelThickness:.018,bevelSegments:2,curveSegments:6});
    saddle.translate(0,0,-.285);
    const rosette=new T.Shape();
    for(let i=0;i<72;i++){
      const angle=i*Math.PI/36,radius=.167+.033*Math.cos(angle*8);
      const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
      if(i===0)rosette.moveTo(x,y);else rosette.lineTo(x,y);
    }
    rosette.closePath();
    const flower=new T.ExtrudeGeometry(rosette,{depth:.018,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:1,steps:1});
    const boss=new T.SphereGeometry(1,12,8);
    for(const specification of specifications){
      const {sites,bottom,width,depth,scale}=specification;
      const [,heightScale,depthScale]=scale;
      for(const [x,z] of sites){
        // Both drum faces are upright; the carved faces look into the approach.
        const direction=-Math.sign(x-(specification.centreX??0));
        const yaw=direction*Math.PI/2;
        const add=(geometry,material,y,offset,size=[1,1,1])=>{
          batch.add(geometry,material,[x+direction*offset*depthScale,bottom+y*heightScale,z],size.map((length,axis)=>length*scale[axis]),yaw);
        };
        add(tile,rim,.081,0,[width,.162,depth]);
        add(tile,stone,.172,0,[width-.046,.074,depth-.042]);
        add(saddle,stone,0,0);
        add(barrel,stone,.836,0);
        add(ridge,rim,.836,.241);
        add(ridge,rim,.836,-.241);
        add(medallion,rim,.836,.244);
        add(flower,stone,.836,.245);
        add(boss,rim,.836,.264,[.058,.058,.025]);
      }
    }
  }

  function forecourt(T, world) {
    const root=new T.Group();root.name='Stone lanterns and entrance drums';world.scene.add(root);
    const batch=instances(T,root,1);
    const base=new T.CylinderGeometry(.46,.54,.14,8);
    const post=new T.CylinderGeometry(.16,.23,.69,8);
    const shelf=new T.CylinderGeometry(.32,.27,.13,8);
    const roof=new T.CylinderGeometry(.16,.48,.21,8);
    const tile=new T.BoxGeometry(1,1,1);
    const footRing=new T.TorusGeometry(.405,.018,6,24);
    footRing.rotateX(Math.PI/2);
    const finialStem=new T.CylinderGeometry(.026,.038,.12,8);
    const finial=new T.SphereGeometry(.075,10,8);
    const stone=new T.MeshStandardMaterial({color:0x737d77,roughness:.94});
    const rim=new T.MeshStandardMaterial({color:0x545f57,roughness:.83});
    const warm=new T.MeshStandardMaterial({color:0xc2a376,emissive:0xe3a356,emissiveIntensity:.33,roughness:.94});
    const windows=new T.CylinderGeometry(.29,.29,.32,8);
    for(const [x,z,y] of world.architecture.forecourtLanterns){
      batch.add(base,stone,[x,y+.07,z],[1,1,1]);
      batch.add(footRing,rim,[x,y+.145,z],[1,1,1]);
      batch.add(post,stone,[x,y+.45,z],[1,1,1]);
      batch.add(shelf,rim,[x,y+.84,z],[1,1,1]);
      batch.add(windows,warm,[x,y+1.065,z],[1,1,1]);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        batch.add(tile,rim,[x+Math.cos(a)*.28,y+1.065,z+Math.sin(a)*.28],[.061,.36,.060],a);
      }
      batch.add(roof,stone,[x,y+1.405,z],[1,1,1]);
      batch.add(shelf,rim,[x,y+1.548,z],[.38,.7,.38]);
      batch.add(finialStem,rim,[x,y+1.655,z],[1,1,1]);
      batch.add(finial,stone,[x,y+1.755,z],[1,1,1]);
    }
    batch.finish();
    const drums=instances(T,root,1);
    entranceDrums(T,drums,[world.architecture.entryDrums,world.architecture.wenchangEntryDrums,world.architecture.scriptureEntryDrums,world.architecture.wealthEntryDrums],stone,rim,tile);
    drums.finish(true);
    window.TempleFinishes?.apply(T,stone,'stone',{tint:0xb5c2be,bump:.032,roughness:.92});
    return {
      root,
      setAtmosphere(time,weather){warm.emissiveIntensity=time==='night'?1.35:weather==='rain'?1.12:time==='sunset'?.82:.28;}
    };
  }
  window.TempleEnvironment={interior,forecourt};
})();
;
/* Small optional assets: shared geometry, lazy requests, no shadow casting. */
(function(){
 'use strict';
 const sources={cap:'assets/monk-cap-game.glb',gourd:'assets/gourd-game.glb',bracket:'assets/temple-bracket-game.glb'};
 const pending=new Map();
 function load(id){
  if(!pending.has(id))pending.set(id,window.TempleGLB.load(sources[id]).then(gltf=>{
   gltf.scene.updateMatrixWorld(true);
   const parts=[];
   gltf.scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);parts.push({geometry,material:o.material});});
   if(!parts.length)throw Error('Empty decorative asset: '+id);
   return parts;
  }).catch(error=>{pending.delete(id);throw error;}));
  return pending.get(id);
 }
 function model(T,id){
  const group=new T.Group();group.name='Game accessory '+id;group.userData.asset=id;
  let loading=false;
  group.userData.retry=()=>{
   if(loading||group.userData.loaded||group.userData.disposed)return group.userData.ready||Promise.resolve();
   loading=true;group.userData.error=null;
   // An actor retains its accessory group between wardrobe choices. Reusing a
   // failed group must be able to recover after the connection comes back.
   group.userData.ready=Promise.resolve().then(()=>load(id)).then(parts=>{
    if(group.userData.disposed)return;
    for(const part of parts){const material=Array.isArray(part.material)?part.material.map(m=>m.clone()):part.material.clone();const child=new T.Mesh(part.geometry,material);child.userData.sharedDecorGeometry=true;child.castShadow=false;child.receiveShadow=false;group.add(child);}
    group.userData.loaded=true;
   }).catch(error=>{if(!group.userData.disposed)group.userData.error=String(error.message||error);}).finally(()=>{loading=false;});
   return group.userData.ready;
  };
  group.userData.retry();
  return group;
 }
 function createGear(T,slot,id){
  if(slot==='head'&&id==='cap')return model(T,id);
  if(slot==='waist'&&id==='gourd'){
   const group=model(T,id);
   // Tie the uploaded bottle's red loop to the belt; a rigid bottle alone floated.
   const start=new T.Vector3(.030,.090,0),end=new T.Vector3(0,.220,-.015),direction=end.clone().sub(start);
   const tie=new T.Mesh(new T.CylinderGeometry(.003,.003,direction.length(),6),new T.MeshStandardMaterial({color:0x913d31,roughness:.94}));
   tie.name='Gourd belt tie';tie.position.copy(start).add(end).multiplyScalar(.5);tie.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());group.add(tie);
   return group;
  }
  if(slot==='aura'&&id==='halo'){
   const material=new T.MeshBasicMaterial({color:0xeac574,transparent:true,opacity:.62,depthWrite:false});
   const halo=new T.Mesh(new T.TorusGeometry(.40,.009,5,64),material);
   halo.name='Quiet golden halo';halo.rotation.x=Math.PI/2;return halo;
  }
  if(slot==='waist'&&id==='muyu'){
   const group=new T.Group();group.name='Wooden fish belt charm';
   const wood=new T.MeshStandardMaterial({color:0x986134,roughness:.67}),cord=new T.MeshStandardMaterial({color:0x8b372b,roughness:.9});
   const fish=new T.Mesh(new T.SphereGeometry(1,16,10),wood);fish.scale.set(.065,.043,.049);group.add(fish);
   const slit=new T.Mesh(new T.BoxGeometry(.003,.014,.070),new T.MeshStandardMaterial({color:0x3b281d,roughness:1}));slit.position.set(0,.035,.004);group.add(slit);
   const loop=new T.Mesh(new T.TorusGeometry(.022,.003,5,20),cord);loop.position.y=.064;group.add(loop);
   return group;
  }
  return null;
 }
 function architecture(T,world){
  const root=new T.Group();root.name='Shared carved dougong accents';world.interiorRoot.add(root);
  const state={ready:false,loading:false,attempts:0,disposed:false,instances:0,drawCalls:0,optional:true,error:null};
  const inactive=Promise.resolve(false);let attempt=null;
  const eligible=context=>context?.coreReady===true&&context.entered===true&&context.near===true;
  function request(context){
   // The owner supplies real core/entry/proximity signals. No clock or render
   // loop may start optional downloads while the player is still entering.
   if(state.disposed||!eligible(context))return inactive;
   if(state.ready||state.loading||state.error)return attempt||inactive;
   state.loading=true;state.attempts++;
   attempt=Promise.resolve().then(()=>state.disposed?null:load('bracket')).then(parts=>{
    if(state.disposed||!parts)return false;
    const stations=world.architecture.decorStations||[];
    const transform=new T.Object3D(),local=new T.Matrix4();
    for(const part of parts){
     const batch=new T.InstancedMesh(part.geometry,part.material,stations.length);
     batch.name='Instanced red and gold bracket';batch.castShadow=false;batch.receiveShadow=false;
     stations.forEach((s,i)=>{transform.position.set(s.x,s.y,s.z);transform.rotation.y=s.rotation||0;transform.scale.setScalar(s.scale||1);transform.updateMatrix();local.copy(transform.matrix);batch.setMatrixAt(i,local);});
     batch.computeBoundingSphere();root.add(batch);
    }
    state.ready=true;state.instances=stations.length;state.drawCalls=parts.length;return true;
   }).catch(error=>{if(!state.disposed)state.error=String(error.message||error);return false;}).finally(()=>{state.loading=false;});
   return attempt;
  }
  function retry(context){
   // A reconnect while away may arm a later retry; it still cannot download
   // until all three gates are true again.
   if(!state.disposed&&!state.loading)state.error=null;
   return request(context);
  }
  function dispose(){
   if(state.disposed)return;state.disposed=true;
   // Geometry and materials belong to the shared parsed-asset cache.
   for(const batch of root.children)batch.dispose();root.clear();root.removeFromParent();
  }
  world.architecture.state.carvedBrackets=state;
  return{root,state,request,retry,dispose,get ready(){return attempt||inactive;}};
 }
 window.TempleDecor={createGear,architecture,load,sources};
})();
;
/* Compass-drawn inlays on the inward faces of the wealth pavilion. */
(function(){
  'use strict';
  function add(T,parent,hall){
    const [left,right,back,front]=hall.bounds;
    const xy=[],rgb=[],index=[],tau=2*Math.PI;
    const ink=new T.Color(0x8b602e),champagne=new T.Color(0xc5984e),moss=new T.Color(0xaa8559);
    const inlay=new T.MeshStandardMaterial({color:0xd7a75c,metalness:.42,roughness:.46});
    const wood=new T.MeshStandardMaterial({color:0x936342,roughness:.68});
    const panelFace=new T.MeshStandardMaterial({color:0xe3c999,roughness:.81});
    const reliefs=new Map(),matrix=new T.Matrix4();
    const root=new T.Group();root.name='Wealth hall gilded wall panels and aisle';parent.add(root);
    let wall,centre,unit;
    function bar(material,along,y,w,h,depth,projection){
      const x=wall.x+wall.dx*along-wall.dz*projection,z=wall.z+wall.dz*along+wall.dx*projection;
      matrix.makeRotationY(Math.atan2(-wall.dz,wall.dx)).scale(new T.Vector3(w,h,depth)).setPosition(x,y,z);
      if(!reliefs.has(material))reliefs.set(material,[]);
      reliefs.get(material).push(matrix.clone());
    }
    function stroke(points,width,tint=ink){
      const first=xy.length/3;
      for(let i=0;i<points.length;i++){
        const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];
        const dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
        for(const side of [-1,1]){
          const along=centre+unit*(points[i][0]-side*dy/len*width*.5);
          const y=3.78+unit*(points[i][1]+side*dx/len*width*.5);
          xy.push(wall.x+wall.dx*along,y,wall.z+wall.dz*along);
          rgb.push(tint.r,tint.g,tint.b);
        }
        if(i){const k=first+i*2;index.push(k-2,k-1,k,k,k-1,k+1);}
      }
    }
    function ring(x,y,r,w=.04,tint=ink,start=0,end=tau){
      const count=Math.max(10,Math.ceil((end-start)*Math.sqrt(r)*7));
      const points=[];
      for(let i=0;i<=count;i++){const a=start+(end-start)*i/count;points.push([x+r*Math.cos(a),y+r*Math.sin(a)]);}
      stroke(points,w,tint);
    }
    function orbit(count,d,r,tint=ink,phase=0){
      for(let i=0;i<count;i++){const a=tau*i/count+phase;ring(d*Math.cos(a),d*Math.sin(a),r,.044,tint);}
    }
    function medallion(kind){
      ring(0,0,1.25,.049,champagne);ring(0,0,1.15,.023,ink);
      switch(kind){
        case 0: orbit(6,.5,.5);ring(0,0,.13,.052,champagne);break;
        case 1: {
          for(let j=0;j<3;j++){const points=[];for(let i=0;i<=74;i++){const t=i/74,r=.08+.91*t,a=t*4.3+j*tau/3;points.push([r*Math.cos(a),r*Math.sin(a)]);}stroke(points,.065);}
          break;
        }
        case 2: {
          for(const [x,r] of [[0,.44],[-.70,.22],[.70,.22],[-1,.075],[1,.075]]){ring(x,0,r,.054);ring(x,0,r*.62,.028,champagne);}
          ring(0,0,.76,.028,moss,.24*Math.PI,.76*Math.PI);ring(0,0,.76,.028,moss,1.24*Math.PI,1.76*Math.PI);break;
        }
        case 3: ring(0,0,.88,.10);ring(0,0,.73,.025,champagne);stroke([[-.31,-.31],[.31,-.31],[.31,.31],[-.31,.31],[-.31,-.31]],.069);break;
        case 4: orbit(3,.47,.49,moss,Math.PI/2);orbit(3,.85,.11,champagne,-Math.PI/2);break;
        case 5: {
          for(let j=0;j<5;j++){const a=tau*j/5,b=a+.58;ring(.34*Math.cos(a),.34*Math.sin(a),.61,.047,ink,b,b+Math.PI*1.48);}
          ring(0,0,.12,.055,champagne);break;
        }
        case 6: ring(0,0,.56,.042,moss);orbit(8,.79,.15);orbit(8,.38,.055,champagne,Math.PI/8);break;
        case 7: for(let i=0;i<5;i++)ring(-.32+i*.08,0,.19+i*.16,.04,i%2?moss:ink);break;
      }
    }
    function panel(x,z,dx,dz,length,kinds,framed=false){
      wall={x,z,dx,dz};
      const span=length/kinds.length;
      kinds.forEach((kind,i)=>{
        centre=span*(i+.5);unit=Math.min(1.16,span/3.17);
        medallion(kind);
        for(const sign of [-1,1]){
          const a=sign*1.38;ring(a,0,.052,.043,champagne);
          stroke([[a-.25,1.59],[a,1.71],[a+.25,1.59]],.027,moss);
          stroke([[a-.25,-1.59],[a,-1.71],[a+.25,-1.59]],.027,moss);
        }
        if(framed){
          const w=span-.37,half=w/2,tall=4.23,y=3.79;
          // The warm backing sits behind the inlay and the paired metal lines
          // project from the bead, away from the adjacent plaster.
          bar(panelFace,centre,y,w,tall,.014,-.011);
          for(const side of [-1,1]){
            bar(wood,centre+side*half,y,.117,tall+.14,.089,.04);
            bar(inlay,centre+side*(half-.063),y,.026,tall-.08,.031,.087);
            bar(wood,centre,y+side*tall/2,w,.118,.085,.04);
            bar(inlay,centre,y+side*(tall/2-.066),w-.106,.028,.033,.087);
          }
        }
      });
      centre=0;unit=1;
      if(framed){
        for(const [y,h,material] of [[1.32,.13,wood],[1.394,.026,inlay],[6.22,.037,inlay],[6.33,.172,wood],[6.455,.028,inlay]]){
          bar(material,length/2,y,length-.29,h,.095,.04);
        }
      }else for(const y of [-2.02,-1.94,1.95,2.03])stroke([[.13,y],[length-.13,y]],.027,champagne);
    }
    const edge=.133,wings=(right-left-hall.door.width)/2-.26;
    panel(left+edge,front,0,-1,front-back,[2,0,5],true);
    panel(right-edge,back,0,1,front-back,[4,7,1],true);
    panel(left,back+edge,1,0,right-left,[6,3,0,3,6],true);
    panel(left,front-edge,1,0,wings,[7,4]);
    panel(right,front-edge,-1,0,wings,[5,2]);
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(xy,3));geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geom.setIndex(index);geom.computeBoundingSphere();
    const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.71,metalness:.12}));
    mesh.name='Wealth hall compass wallpaper';mesh.userData.motifCount=8;
    mesh.receiveShadow=true;root.add(mesh);
    const strip=new T.BoxGeometry(1,1,1);
    for(const [material,matrices] of reliefs){
      const batch=new T.InstancedMesh(strip,material,matrices.length);
      batch.name='Wealth hall relief panel trim';batch.receiveShadow=true;
      matrices.forEach((transform,i)=>batch.setMatrixAt(i,transform));
      batch.computeBoundingSphere();root.add(batch);
    }
    const cloth=document.createElement('canvas');cloth.width=384;cloth.height=640;
    const ctx=cloth.getContext('2d'),shade=ctx.createLinearGradient(0,0,384,0);
    shade.addColorStop(0,'#5b2c23');shade.addColorStop(.49,'#874438');shade.addColorStop(1,'#5b2c23');
    ctx.fillStyle=shade;ctx.fillRect(0,0,384,640);
    ctx.strokeStyle='#cba05b';ctx.lineWidth=3;ctx.strokeRect(15,15,354,610);
    ctx.strokeStyle='#9e6d43';ctx.lineWidth=2;ctx.strokeRect(27,27,330,586);
    for(let y=60;y<=580;y+=52){
      for(const x of [43,341]){
        ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+7,y);ctx.lineTo(x,y+12);ctx.lineTo(x-7,y);ctx.closePath();ctx.stroke();
      }
    }
    for(const y of [138,320,502]){
      ctx.strokeStyle='#c49b59';
      for(const radius of [39,54]){
        ctx.beginPath();ctx.ellipse(192,y,radius,radius*.82,0,0,tau);ctx.stroke();
      }
      ctx.beginPath();
      for(let i=0;i<=80;i++){
        const a=tau*i/80,r=24+8*Math.cos(8*a),x=192+r*Math.cos(a),v=y+r*.82*Math.sin(a);
        if(i===0)ctx.moveTo(x,v);else ctx.lineTo(x,v);
      }
      ctx.stroke();
    }
    const woven=new T.CanvasTexture(cloth);woven.colorSpace=T.SRGBColorSpace;woven.anisotropy=4;
    const runner=new T.Mesh(new T.PlaneGeometry(2.35,4.52),new T.MeshStandardMaterial({map:woven,bumpMap:woven,bumpScale:.009,roughness:.98}));
    runner.name='Wealth hall woven burgundy aisle runner';runner.rotation.x=-Math.PI/2;
    runner.position.set(hall.x,-.007,front-2.86);runner.receiveShadow=true;root.add(runner);
  }
  window.TempleWealthWallpaper={add};
})();
;
/* Printed silk panels. Each room uses one mesh; the player can move while its print loads. */
(function () {
  'use strict';

  function install(T, parent, room) {
    const {bounds, panelHeight, bottom, inset, doorHalf, motif} = room;
    const [left, right, back, front] = bounds;
    const positions = [], uvs = [], indices = [];
    function panel(x0, z0, x1, z1) {
      const base = positions.length / 3;
      const repeats = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / (2 * panelHeight)));
      positions.push(x0,bottom,z0, x1,bottom,z1, x1,bottom+panelHeight,z1, x0,bottom+panelHeight,z0);
      uvs.push(0,0, repeats,0, repeats,1, 0,1);
      indices.push(base,base+1,base+2, base,base+2,base+3);
    }
    const centre = (left + right) / 2;
    // All panels face inward. The front wings end at the outer faces of the jambs.
    panel(left+inset, front-inset, left+inset, back+inset);
    panel(right-inset, back+inset, right-inset, front-inset);
    if (room.backPanel) panel(left+inset, back+inset, right-inset, back+inset);
    panel(centre-doorHalf, front-inset, left+inset, front-inset);
    panel(right-inset, front-inset, centre+doorHalf, front-inset);

    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material = new T.MeshStandardMaterial({color:0xffffff, roughness:.98});
    const mesh = new T.Mesh(geometry, material);
    mesh.name = 'Printed silk wall panels - ' + motif;
    mesh.receiveShadow = true;
    mesh.visible = false;
    parent.add(mesh);

    let pending = false, retryAt = 0;
    return function approach(point, now) {
      if (mesh.visible || pending || now < retryAt) return;
      if (point.x < left-10 || point.x > right+10 || point.z < back-10 || point.z > front+10) return;
      pending = true;
      window.TempleAssets.texture(T, 'assets/interior-' + motif + '-silk.webp').then(texture => {
        texture.wrapS = T.RepeatWrapping;
        texture.colorSpace = T.SRGBColorSpace;
        texture.anisotropy = 4;
        material.map = texture;
        material.needsUpdate = true;
        mesh.visible = true;
      }).catch(() => { retryAt = performance.now() + 60000; }).finally(() => { pending = false; });
    };
  }

  window.TempleWallPrints = {create(T, parent, shell, halls, roomSideOuterHalfWidth = shell.portal.width/2) {
    const b = shell.innerBounds;
    const load = [install(T, parent, {
      bounds:[b.minX,b.maxX,b.minZ,b.maxZ], bottom:shell.wainscotY+.035, panelHeight:3.85,
      // The paper sits between the wall and the front face of the timber casing.
      inset:.004, doorHalf:roomSideOuterHalfWidth+.012, motif:'lotus', backPanel:false
    })];
    for (const hall of halls) {
      load.push(install(T, parent, {
        bounds:hall.bounds, bottom:(hall.y??0)+1.29, panelHeight:3.68, inset:.127,
        doorHalf:hall.door.width/2+.28, motif:hall.id==='tea' ? 'ruyi' : 'bamboo', backPanel:true
      }));
    }
    let nextCheck = 0;
    return point => {
      const now = performance.now();
      if (!point || now < nextCheck) return;
      nextCheck = now + 400;
      for (const approach of load) approach(point, now);
    };
  }};
})();
;
/* Approved user-sketch R3 interior. Dimensions and activity anchors come from the shared contract. */
(function(){
 'use strict';
 window.TempleWorld={create(T){
  const L=window.TempleNavigation.templeSceneLayout,D=L.design,floorY=L.floorY;
  const scene=new T.Scene();scene.background=new T.Color(0x3e3730);scene.fog=new T.FogExp2(0x71604b,.006);
  const interiorRoot=new T.Group();interiorRoot.name='Approved '+D.revision+' temple interior';interiorRoot.position.y=floorY;scene.add(interiorRoot);
  // Floor plans use absolute x/z and local heights. Parent the whole reading
  // room to its terrace so the original doors, books, seats and cups stay aligned.
  const libraryRoot=new T.Group();
  libraryRoot.name='藏经阁';libraryRoot.position.y=L.library.y-floorY;interiorRoot.add(libraryRoot);
  let fixtureRoot=interiorRoot;
  const pavilions=[...L.sideHalls.map(h=>h.id==='scripture'?{...h,id:'wenchang'}:h),L.library];
  const mats=[],obstacles=[],cameraObstacles=[],interactables=[],flames=[],smoke=[],lights=[],sideRooms=[],floorCoverage=[],columns=[],openings=[],bookBoxes=[],seatProps={};
  const architecture={state:{ready:false,error:null,revision:D.revision,roofReady:false,roofTriangles:0,mainLowRoofRemoved:true,area:1283.4},columns,openings,pavilionCeilings:{},pavilionDoors:[]};
  let seed=67159;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const finish=window.TempleInteriorFinish?.create(T);
  const wood=finish?.wood??mat(0x73513b),darkwood=mat(0x30251f),redwood=finish?.redwood??mat(0x704337),plaster=finish?.plaster??mat(0xb6a285,.98),bronze=mat(0x997c4a,.58,.42),gold=mat(0xb69b63,.55,.48),linen=mat(0xc8baa0,.98),celadon=mat(0x819c8c,.45,.05),paper=mat(0xe2d3b5,.95),ink=mat(0x4d5348,.95),burgundy=mat(0x78483f,.95);
  const paleOak=mat(0xc29a6d,.73),oakEdge=mat(0xa57951,.65),warmIvory=mat(0xe8d7b8,.92),libraryLinen=mat(0xe7e3d1,.96),warmGold=mat(0xe7be6e,.38,.54);
  const unitBox=new T.BoxGeometry(1,1,1),batchBoxes=[];
  const mesh=(geometry,material,x=0,y=0,z=0,parent=fixtureRoot)=>{const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
  const box=(w,h,d,material,x,y,z,parent=fixtureRoot,batch=true)=>{const o=mesh(unitBox,material,x,y,z,parent);o.scale.set(w,h,d);if(batch)batchBoxes.push(o);return o;};
  const sphere=(rx,ry,rz,material,x,y,z,parent=fixtureRoot,seg=16)=>{const o=mesh(new T.SphereGeometry(1,seg,12),material,x,y,z,parent);o.scale.set(rx,ry,rz);return o;};
  const cylinder=(rt,rb,h,material,x,y,z,parent=fixtureRoot,seg=20)=>mesh(new T.CylinderGeometry(rt,rb,h,seg),material,x,y,z,parent);
  function timberColumn(rt,rb,h,x,y,z,parent){
   const post=cylinder(rt,rb,h,redwood,x,y,z,parent,20);
   const {uv,normal}=post.geometry.attributes;
   // Reverse the timber once on the far side. Both rims of the UV cut
   // sample the same texel even when the small wood map is in use.
   for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))<.5)
    uv.setX(i,1-Math.abs(2*uv.getX(i)-1));
   return post;
  }
  const torus=(r,t,material,x,y,z,parent=fixtureRoot)=>mesh(new T.TorusGeometry(r,t,6,32),material,x,y,z,parent);
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const texture=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  function obstacle(x,z,hx,hz,label,extra={}){obstacles.push({x,z,hx,hz,label,...extra});}
  function cameraBox(w,h,d,x,y,z,label){cameraObstacles.push({x,y:floorY+y+(fixtureRoot===libraryRoot?libraryRoot.position.y:0),z,hx:w/2,hy:h/2,hz:d/2,label});}
  function solid(w,h,d,material,x,y,z,label,extra={}){const o=box(w,h,d,material,x,y,z,fixtureRoot,false);o.name=label;obstacle(x,z,w/2,d/2,label,extra);cameraBox(w,h,d,x,y,z,label);return o;}
  function labelledPlane(text,width,height,material,x,y,z,rotationY=0,english=''){
   const cw=Math.round(256*width/height),c=canvas(cw,256),ctx=c.getContext('2d');ctx.fillStyle='#30251f';ctx.fillRect(0,0,cw,256);ctx.strokeStyle='#ae9567';ctx.lineWidth=7;ctx.strokeRect(10,10,cw-20,236);ctx.fillStyle='#e1cd9d';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(width>8?'128':'84')+'px Microsoft YaHei, SimHei, sans-serif';ctx.fillText(text,cw/2,english?94:128);if(english){ctx.font='38px Georgia, serif';ctx.fillText(english,cw/2,201);}
   const o=mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:texture(c),roughness:.9}),x,y,z);o.rotation.y=rotationY;o.name='Door sign '+text;return o;
  }
  // One continuous, thick floor is the authoritative substrate for all five zones.
  const grain=canvas(1024,1024),ctx=grain.getContext('2d');ctx.fillStyle='#614533';ctx.fillRect(0,0,1024,1024);
  for(let x=0;x<1024;x+=64){let y=-rnd()*270;while(y<1024){const len=210+rnd()*260;ctx.fillStyle=`hsl(${24+rnd()*5},${25+rnd()*8}%,${28+rnd()*8}%)`;ctx.fillRect(x+1,y+1,62,len-2);ctx.strokeStyle='rgba(27,20,15,.55)';ctx.lineWidth=2;ctx.strokeRect(x,y,64,len);for(let k=0;k<11;k++){ctx.strokeStyle='rgba(205,175,130,.065)';const gx=x+5+rnd()*53;ctx.beginPath();ctx.moveTo(gx,y);ctx.bezierCurveTo(gx+8,y+len*.3,gx-7,y+len*.7,gx+1,y+len);ctx.stroke();}y+=len;}}
  const ft=texture(grain);ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(41.4/8,31/8);
  const floorMat=new T.MeshStandardMaterial({map:ft,roughness:.59,color:0xd3bfa5});
  // Stagger the end joints and carry any board crossing the tile edge through
  // to the opposite side. Close to the floor, long fibers curl around knots.
  const tileSize=1024,plankWidth=64;
  const pavilionGrain=canvas(tileSize,tileSize),plankInk=pavilionGrain.getContext('2d');
  let boardSeed=19481;
  const boardRandom=()=>((boardSeed=(Math.imul(boardSeed,1664525)+1013904223)>>>0)/4294967296);
  const boardTones=[['#956b48','#825736','#6f472e'],['#8c6144','#784e34','#65402a'],['#a07852','#875b3c','#754c30'],['#926548','#7e5237','#6b432e']];
  plankInk.fillStyle='#543722';plankInk.fillRect(0,0,tileSize,tileSize);
  for(let column=0;column<tileSize/plankWidth;column++){
   const x=column*plankWidth;
   const first=270+boardRandom()*95,second=300+boardRandom()*85;
   let start=52+boardRandom()*380;
   for(const length of [first,second,tileSize-first-second]){
    const tone=boardTones[Math.floor(boardRandom()*boardTones.length)];
    const knot=boardRandom()<.48?{x:x+18+boardRandom()*28,y:length*(.23+boardRandom()*.55)}:null;
    const fibers=Array.from({length:34},(_,i)=>({
     x:x+3+boardRandom()*(plankWidth-6),start:boardRandom()*.28,span:.44+boardRandom()*.27,
     bend:(boardRandom()-.5)*12,width:.65+boardRandom()*1.6,light:i%3===0,
     opacity:.08+boardRandom()*.21
    }));
    for(const y of [start,start-tileSize]){
     if(y>=tileSize||y+length<=0)continue;
     const boardWash=plankInk.createLinearGradient(x,0,x+plankWidth,0);
     boardWash.addColorStop(0,tone[2]);boardWash.addColorStop(.16,tone[1]);boardWash.addColorStop(.58,tone[0]);boardWash.addColorStop(1,tone[1]);
     plankInk.fillStyle=boardWash;plankInk.fillRect(x+1,y+1,plankWidth-2,length-2);
     plankInk.save();plankInk.beginPath();plankInk.rect(x+1,y+1,plankWidth-2,length-2);plankInk.clip();
     for(const fiber of fibers){
      const from=y+fiber.start*length,to=from+fiber.span*length;
      const curl=knot?Math.sign(fiber.x-knot.x)*12*Math.exp(-Math.abs(fiber.x-knot.x)/11):0;
      plankInk.strokeStyle=fiber.light?`rgba(226,177,119,${fiber.opacity})`:`rgba(48,24,13,${fiber.opacity})`;
      plankInk.lineWidth=fiber.width;
      plankInk.beginPath();plankInk.moveTo(fiber.x,from);
      plankInk.bezierCurveTo(fiber.x+fiber.bend+curl,from+(to-from)*.34,fiber.x-fiber.bend+curl,to-(to-from)*.34,fiber.x+fiber.bend*.26,to);
      plankInk.stroke();
     }
     if(knot){
      plankInk.strokeStyle='rgba(62,33,20,.42)';plankInk.lineWidth=1.2;
      for(const radius of [2,4,7]){
       plankInk.beginPath();plankInk.ellipse(knot.x,y+knot.y,radius,radius*3.2,.12,0,Math.PI*2);plankInk.stroke();
      }
     }
     plankInk.restore();
     plankInk.fillStyle='rgba(216,168,111,.22)';
     plankInk.fillRect(x+1,y+1,1,length-2);plankInk.fillRect(x+1,y+1,plankWidth-2,1);
    }
    start+=length;
   }
  }
  // Low-angle pools under the four lanterns on the existing columns. Work in
  // metres so each plank receives the same spill across UV seams.
  const floorGlow={value:.38},floorEdge={value:0};
  floorMat.customProgramCacheKey=()=> 'hall-oil-finish-2';
  floorMat.onBeforeCompile=shader=>{
   shader.uniforms.qtLampStrength=floorGlow;
   shader.uniforms.qtDusk=floorEdge;
   shader.vertexShader='varying vec2 qtFloor;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n qtFloor=transformed.xz;');
   shader.fragmentShader='varying vec2 qtFloor;uniform float qtLampStrength;uniform float qtDusk;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 lanternDist=vec2(abs(qtFloor.x)-9.76,min(abs(qtFloor.y-12.6),abs(qtFloor.y-3.)));
    float lamplight=1./(1.+dot(lanternDist,lanternDist)*.4);
    float wallD=min(20.12-abs(qtFloor.x),min(qtFloor.y+4.74,14.42-qtFloor.y+max(0.,4.85-abs(qtFloor.x))));
    diffuseColor.rgb*=mix(.64,1.,smoothstep(0.,1.65,wallD));
    diffuseColor.rgb*=vec3(1.)+vec3(.67,.32,.09)*lamplight*qtLampStrength;
    `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(.08,.032,.006)*lamplight*lamplight*qtLampStrength;
    float aisle=1.-smoothstep(0.,2.4,abs(qtFloor.x+.4));
    totalEmissiveRadiance+=vec3(.019,.007,.0014)*aisle*qtDusk*smoothstep(-1.,11.,qtFloor.y);
    `);
  };
  const pavilionTimber=texture(pavilionGrain);
  pavilionTimber.wrapS=pavilionTimber.wrapT=T.RepeatWrapping;pavilionTimber.repeat.set(3,2);
  const pavilionFloor=new T.MeshStandardMaterial({map:pavilionTimber,bumpMap:pavilionTimber,bumpScale:.012,roughness:.71,color:0xf2decb});
  const finishedFloor={minX:-20.12,maxX:20.12,minZ:-15.55,maxZ:14.4},entry=L.openings.find(o=>o.id==='main-entry'),entryHalf=entry.clearWidth/2,entryEnd=entry.centre[2];
  // Timber ends at the sill. The stone threshold owns the next 0.8m, so two
  // upward faces never share the finished floor plane at the main entrance.
  const fs=new T.Shape();fs.moveTo(finishedFloor.minX,finishedFloor.minZ);fs.lineTo(finishedFloor.maxX,finishedFloor.minZ);fs.lineTo(finishedFloor.maxX,finishedFloor.maxZ);fs.lineTo(finishedFloor.minX,finishedFloor.maxZ);fs.closePath();
  const fg=new T.ShapeGeometry(fs);fg.rotateX(Math.PI/2);const fp=fg.attributes.position;for(let i=0;i<fp.count;i++)fp.setY(i,-L.character.groundInset);const fi=fg.index;for(let i=0;i<fi.count;i+=3){const b=fi.getX(i+1);fi.setX(i+1,fi.getX(i+2));fi.setX(i+2,b);}fg.computeVertexNormals();
  const fu=fg.attributes.uv;for(let i=0;i<fp.count;i++)fu.setXY(i,(fp.getX(i)-finishedFloor.minX)/(finishedFloor.maxX-finishedFloor.minX),(fp.getZ(i)-finishedFloor.minZ)/(entryEnd-finishedFloor.minZ));
  const floor=mesh(fg,floorMat);floor.castShadow=false;floor.name='Continuous inset finished timber floor';
  box(finishedFloor.maxX-finishedFloor.minX,.24,finishedFloor.maxZ-finishedFloor.minZ,darkwood,0,-.144,(finishedFloor.minZ+finishedFloor.maxZ)/2);box(entry.clearWidth,.24,entryEnd-finishedFloor.maxZ,darkwood,0,-.144,(entryEnd+finishedFloor.maxZ)/2);
  floorCoverage.push({name:'inset-temple-finish',meshName:floor.name,...finishedFloor,y:floorY-L.character.groundInset},{name:'central-entry-stone-sill',meshName:'Entry frame flush stone sill',minX:-entryHalf,maxX:entryHalf,minZ:finishedFloor.maxZ,maxZ:entryEnd,y:floorY-L.character.groundInset});
  architecture.state.finishedFloorArea=(finishedFloor.maxX-finishedFloor.minX)*(finishedFloor.maxZ-finishedFloor.minZ)+entry.clearWidth*(entryEnd-finishedFloor.maxZ);architecture.finishedFloor=finishedFloor;
  if(window.TempleEntryFrame)architecture.entryFrame=window.TempleEntryFrame.create(T,{parent:interiorRoot,opening:entry,materials:{redwood,darkwood,bronze},cameraBox,obstacle});
  // A single framed bilingual plaque stands just forward of the repaired head.
  box(12.2,2.20,.20,darkwood,0,9.67,16.30,interiorRoot,false).name='Main hall auspicious bilingual plaque';
  for(const x of[-3.8,3.8])box(.2,.35,.05,darkwood,x,9.18,16.175);
  labelledPlane('吉祥',12.04,2.07,darkwood,0,9.67,16.405,0,'GOOD FORTUNE');
  cameraBox(12.2,2.20,.25,0,9.67,16.275,'Main bilingual plaque');
  const coupletInk=mat(0x612e26,.67,.06);
  const coupletWidth=.96,coupletHeight=6.14,coupletDepth=.16;
  const coupletY=1.86+coupletHeight/2,coupletZ=entryEnd+.66;
  const verses=[
   {side:-1,text:'雷音光耀護蒼生'},
   {side:1,text:'明燭恆輝昭聖德'}
  ];
  for(const [index,{side,text}] of verses.entries()){
   const x=side*(entryHalf+1.25);
   const board=box(coupletWidth,coupletHeight,coupletDepth,darkwood,x,coupletY,coupletZ,interiorRoot,false);
   board.name='Main hall couplet board '+side;
   board.layers.set(1);
   const backingZ=entryEnd+.255,mountDepth=coupletZ-coupletDepth/2+.012-backingZ;
   for(const y of [coupletY-2.27,coupletY+2.27]){
    const cleat=box(.32,.19,mountDepth,darkwood,x,y,backingZ+mountDepth/2,interiorRoot,false);
    cleat.name='Main hall couplet cleat '+side;
    cleat.layers.set(1);
   }
   const geometry=new T.PlaneGeometry(coupletWidth-.025,coupletHeight-.028),uv=geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setX(i,(index+.008+uv.getX(i)*.984)/2);
   const inscription=mesh(geometry,coupletInk,x,coupletY,coupletZ+coupletDepth/2+.003);
   inscription.name=text;
   inscription.userData.coupletSide=side;
   inscription.layers.set(1);
   inscription.castShadow=false;
   obstacle(x,coupletZ,coupletWidth/2,coupletDepth/2,'大殿门联');
   cameraBox(coupletWidth,coupletHeight,coupletDepth+.008,x,coupletY,coupletZ,'Main hall couplet');
  }
  architecture.entryDrums=L.entryDrums;
  architecture.wenchangEntryDrums=L.scriptureEntryDrums;
  const libraryDrums={...L.scriptureEntryDrums,centreX:L.library.x,
   sites:[-1,1].map(side=>[L.library.x+side*3.66,(L.library.entryPad.backZ+L.library.entryPad.frontZ)/2]),
   bottom:L.library.y+L.library.entryPad.top-L.character.groundInset};
  architecture.scriptureEntryDrums=libraryDrums;
  architecture.wealthEntryDrums=L.wealthEntryDrums;
  for(const [drums,label] of [[L.entryDrums,'大殿石鼓'],[L.scriptureEntryDrums,'文昌殿石鼓'],[libraryDrums,'藏经阁石鼓'],[L.wealthEntryDrums,'财神殿石鼓']]){
   const {bottom,width,depth,height,scale:[sx,sy,sz]}=drums;
   for(const [x,z] of drums.sites){
    obstacle(x,z,depth*sz/2,width*sx/2,label);
    cameraBox(depth*sz,height*sy,width*sx,x,bottom-floorY+height*sy/2,z,label);
   }
  }
  // Each wall is constructed as an exact solid rectangle subtraction: jamb segments
  // plus the overhead lintel volume. No decorative door is placed over a solid wall.
  function wallSegment(axis,fixed,a,b,h=6.6,surface=plaster){if(b-a<.001)return;const centre=(a+b)/2,w=axis==='x'?.24:b-a,d=axis==='x'?b-a:.24,x=axis==='x'?fixed:centre,z=axis==='x'?centre:fixed;
   box(w,h,d,surface,x,h/2,z);cameraBox(w,h,d,x,h/2,z,'Room wall');obstacle(x,z,w/2,d/2,'小殿墙体');
   // Continuous timber wainscot and plaster; every return follows a cut wall segment.
   box(axis==='x'?.29:w,1.20,axis==='x'?d:.29,paleOak,x,.60,z);
   box(axis==='x'?.34:w,.10,axis==='x'?d:.34,oakEdge,x,.07,z);
   box(axis==='x'?.34:w,.10,axis==='x'?d:.34,oakEdge,x,1.22,z);
   box(axis==='x'?.32:w,.18,axis==='x'?d:.32,paleOak,x,h-.09,z);
   const bays=Math.max(1,Math.ceil((b-a)/1.65));
   for(let i=0;i<=bays;i++){const along=a+(b-a)*i/bays,stile=box(axis==='x'?.325:.07,1.12,axis==='x'?.07:.325,oakEdge,axis==='x'?fixed:along,.61,axis==='x'?along:fixed);stile.name='Joined lower wall panel stile';}
  }
  const pavilionFrame={jambWidth:.24,depth:1.37,offsetZ:.565,headThickness:.27};
  const ceilingReturnTimber=[redwood,redwood,paleOak,paleOak,redwood,paleOak];
  const pillarStone=mat(0xb1a797,.92);
  function wallWithOpening(axis,fixed,a,b,opening,top){
   // The masonry aperture encloses the timber assembly. Its end caps meet the
   // OUTER post faces instead of sharing the visible inner door reveal.
   const centre=axis==='x'?opening.centre[2]:opening.centre[0],half=opening.clearWidth/2+pavilionFrame.jambWidth,height=opening.clearHeight+pavilionFrame.headThickness,roughWidth=half*2;
   wallSegment(axis,fixed,a,centre-half,top);wallSegment(axis,fixed,centre+half,b,top);
   const x=axis==='x'?fixed:centre,z=axis==='x'?centre:fixed;
   box(axis==='x'?.24:roughWidth,top-height,axis==='x'?roughWidth:.24,plaster,x,(top+height)/2,z);cameraBox(axis==='x'?.24:roughWidth,top-height,axis==='x'?roughWidth:.24,x,(top+height)/2,z,'Door overhead wall');
   box(axis==='x'?.32:roughWidth,.18,axis==='x'?roughWidth:.32,wood,x,top-.09,z);
   // One frame is built below. The old inner posts, lintel and floor strip
   // duplicated that frame and are deliberately absent from this wall builder.
   openings.push({id:opening.id,axis,fixed,centre,width:opening.clearWidth,height:opening.clearHeight,roughWidth,roughHeight:height,thresholdY:floorY,wallThickness:.24,open:true});
  }
  const libraryFloor=pavilionFloor.clone();libraryFloor.color.set(0xbb9b80);
  const wealthFloor=pavilionFloor.clone();wealthFloor.color.set(0x987b69);wealthFloor.roughness=.54;
  const wealthLacquer=redwood.clone();wealthLacquer.color.set(0x803c2d);
  wealthLacquer.side=T.FrontSide;wealthLacquer.onBeforeCompile=redwood.onBeforeCompile;wealthLacquer.customProgramCacheKey=redwood.customProgramCacheKey;
  const blindReed=mat(0xb79b67,.94);
  function pavilionDoors(cx,insideFace,clearHalf,label){
   const pivot=clearHalf-.012,width=pivot-.003,z=insideFace-.18;
   const bottom=-L.character.groundInset+.004,top=3.985,height=top-bottom,mid=(top+bottom)/2;
   const leaves=[],studShape=new T.SphereGeometry(1,10,6),radius=L.character.radius;
   for(const side of [-1,1]){
    const hingeX=cx+side*pivot,centre=-side*width/2,group=new T.Group();
    group.name=label+' lacquered door '+side;group.position.set(hingeX,0,z);fixtureRoot.add(group);
    box(width,height,.16,wealthLacquer,centre,mid,0,group,false).name=label+' door leaf';
    if(side===-1)box(.051,height-.010,.030,redwood,width-.004,mid,.094,group,false).name=label+' door meeting stile';
    const studs=new T.InstancedMesh(studShape,warmGold,84),m=new T.Matrix4();
    for(const [index,face] of [-1,1].entries()){
     for(const dx of [-1.10,1.10])box(.12,height,.045,redwood,centre+dx,mid,face*.093,group,false);
     for(const y of [.13,.52,3.73,3.9])box(2.22,.105,.047,redwood,centre,y,face*.094,group,false);
     for(let i=0;i<42;i++)studs.setMatrixAt(index*42+i,m.makeScale(.047,.047,.029).setPosition(centre+(i%6-2.5)*.345,.81+Math.floor(i/6)*.43,face*.102));
     for(const dx of [-1.061,1.061])box(.024,3.34,.018,warmGold,centre+dx,2.17,face*.112,group,false);
     for(const y of [.50,3.84])box(2.146,.026,.017,warmGold,centre,y,face*.112,group,false);
     const pullPlate=sphere(.174,.181,.025,bronze,centre-side*.89,1.66,face*.09,group,14);
     pullPlate.name=label+' gilt handle backplate';
     torus(.10,.020,warmGold,centre-side*.89,1.66,face*.126,group).name=label+' door pull';
    }
    studs.castShadow=studs.receiveShadow=true;group.add(studs);
    for(const y of [.47,1.98,3.57]){
     cylinder(.034,.034,.24,bronze,hingeX,y,z,fixtureRoot,12).name=label+' bronze hinge';
     box(.32,.105,.038,bronze,-side*.16,y,-.083,group,false);
     box(.10,.12,.20,bronze,hingeX+side*.04,y,insideFace-.084);
    }
    leaves.push({group,side,hingeX,reach:width+(side===-1?.022:0)});
   }

   let progress=0,angle=0,hold=0;
   const sweepRadius=width+.16+radius;
   function approaches(p){
    if(!p)return false;
    const dx=Math.abs(p.x-cx),dz=Math.abs(p.z-z);
    return dx<=clearHalf+.75&&dz<=6.3 ||
     p.z<=z+radius&&Math.hypot(dx-pivot,dz)<=sweepRadius;
   }
   function hits(x,zNext,a,clearance){
    if(Math.abs(zNext-z)>sweepRadius||Math.abs(x-cx)>pivot+sweepRadius)return false;
    const ca=Math.cos(a),sa=Math.sin(a),dz=zNext-z;
    return leaves.some(({side,hingeX,reach})=>{
     const dx=x-hingeX,along=-side*dx*ca-dz*sa,across=-side*dx*sa+dz*ca;
     return Math.hypot(Math.max(0,-along,along-reach),Math.max(0,Math.abs(across)-.146))<clearance;
    });
   }
   return {
    get progress(){return progress;},
    blocksStep(x,zNext){return hits(x,zNext,angle,radius);},
    update(dt,position,peers=[]){
     const nearby=approaches(position)?[position]:[];
     for(const peer of peers){
      if(!peer)continue;
      // Remote roster entries expose target + anchor/detail, not actor.root.
      // During asset loading either representation may be absent; door motion
      // must remain safe while a visitor joins, leaves or streams in.
      const target=peer.target||peer.anchor?.position||peer.actor?.root?.position;
      const visible=peer.anchor?.position||peer.detail?.root?.position||peer.actor?.root?.position;
      if(target&&approaches(target))nearby.push(target);
      if(visible&&visible!==target&&approaches(visible))nearby.push(visible);
     }
     hold=nearby.length?2.1:Math.max(0,hold-dt);
     const next=T.MathUtils.clamp(progress+(hold>0?dt/.72:-dt/1.12),0,1);
     if(next===progress)return;
     const nextAngle=Math.PI*T.MathUtils.smoothstep(next,0,1);
     if(nearby.some(p=>hits(p.x,p.z,nextAngle,radius)&&!hits(p.x,p.z,angle,radius)))return;
     progress=next;angle=nextAngle;
     for(const {group,side} of leaves)group.rotation.y=-side*angle;
    }
   };
  }
  function loadPavilionArt(pictures,source){
   if(!window.TempleAssets)return Promise.resolve(false);
   return window.TempleAssets.texture(T,source).then(map=>{
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    for(const picture of pictures){
     picture.material.map=map;
     picture.material.color.set(0xffffff);picture.material.needsUpdate=true;
    }
    return true;
   }).catch(error=>{
    console.warn('Pavilion artwork texture unavailable:',source,error);
    return false;
   });
  }
  function calligraphyMaterial(column){
   const material=new T.MeshLambertMaterial({color:0xf1e6cf});
   material.onBeforeCompile=shader=>{
    shader.uniforms.coupletColumn={value:column};
    shader.fragmentShader='uniform float coupletColumn;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #ifdef USE_MAP
      vec2 panel=vMapUv;
      vec2 artwork=(panel-vec2(.235,.045))/vec2(.53,.91);
      vec2 original=vec2((coupletColumn+clamp(artwork.x,0.0,1.0)*92.0)/568.0,
        1.0-mix(990.0,68.0,clamp(artwork.y,0.0,1.0))/1062.0);
      vec3 rubbed=texture2D(map,original).rgb;
      float ink=smoothstep(.085,.255,dot(rubbed,vec3(.2126,.7152,.0722)));
      ink*=step(0.0,artwork.x)*step(artwork.x,1.0)*step(0.0,artwork.y)*step(artwork.y,1.0);
      vec2 margin=min(panel,vec2(1.0)-panel);
      float border=step(.043,margin.x)*step(.008,margin.y)-step(.057,margin.x)*step(.0105,margin.y);
      float fibre=sin(panel.x*183.0+sin(panel.y*488.0)*1.4)*sin(panel.y*713.0+panel.x*97.0);
      vec3 paper=vec3(.893,.800,.623)*(1.0+.017*fibre);
      paper=mix(paper,vec3(.48,.321,.172),border*.74);
      diffuseColor.rgb*=mix(paper,vec3(.005,.004,.003),ink);
     #endif
    `);
   };
   material.customProgramCacheKey=()=> 'library-couplet-xuan-paper';
   return material;
  }
  function libraryArt(cx,eastWall,rearWall,wallMidZ){
   const thangkaHeight=4.67,thangkaWidth=thangkaHeight*947/1660,thangkaY=3.47;
   const thangka=mesh(new T.PlaneGeometry(thangkaWidth,thangkaHeight),mat(0x513623,.94),cx,thangkaY,rearWall+.014);
   thangka.name='Scripture centre thangka';thangka.castShadow=false;
   for(const side of [-1,1]){
    const rod=cylinder(.037,.037,thangkaWidth+.15,oakEdge,cx,thangkaY+side*thangkaHeight/2,rearWall+.04,fixtureRoot,10);
    rod.rotation.z=Math.PI/2;
   }

   const width=7.2,height=width*750/1600,x=eastWall-.181,z=wallMidZ,y=1.55+height/2;
   box(.085,height,width,darkwood,x,y,z,fixtureRoot,false).name='Scripture landscape frame backing';
   const landscape=mesh(new T.PlaneGeometry(width,height),mat(0x857863,.95),x-.044,y,z);
   landscape.rotation.y=-Math.PI/2;
   landscape.name='Scripture framed landscape on opposite wall';landscape.castShadow=false;
   const couplets=[];
   const verses=[
    {side:1,key:'upper',text:'發上等願，結中等緣，享下等福',column:293},
    {side:-1,key:'lower',text:'擇高處立，尋平處住，向寬處行',column:203}
   ];
   const scrollHeight=4.38,scrollWidth=scrollHeight*216/1160,scrollWood=mat(0x956949,.88);
   for(const {side,key,text,column} of verses){
    const x=cx+side*1.94;
    const panel=mesh(new T.PlaneGeometry(scrollWidth,scrollHeight),calligraphyMaterial(column),x,thangkaY,rearWall+.014);
    panel.name='Scripture thangka verse '+key;
    panel.userData.inscription=text;panel.castShadow=false;
    for(const end of [-1,1]){
     const rod=cylinder(.032,.032,scrollWidth+.10,scrollWood,x,thangkaY+end*scrollHeight/2,rearWall+.034,fixtureRoot,10);
     rod.rotation.z=Math.PI/2;
    }
    couplets.push(panel);
   }
   return ()=>Promise.all([
    loadPavilionArt([thangka],'assets/library-thangka.webp'),
    loadPavilionArt([landscape],'assets/library-ink-landscape.webp'),
    loadPavilionArt(couplets,'assets/library-couplet-calligraphy.webp')
   ]);
  }
  for(const h of pavilions){
   const library=h===L.library,base=h.y??floorY;
   fixtureRoot=library?libraryRoot:interiorRoot;
   const [a,b,c,d]=h.bounds,cx=h.x,cz=(c+d)/2,width=b-a,depth=d-c,ceilingY=h.ceilingY,frontDoor=D.openings.find(o=>o.id===(library?'library-door':h.side<0?'west-foyer-link':'east-foyer-link'));
   const wealthHall=h.id==='tea';
   const wallTone=wealthHall?warmIvory:libraryLinen;
   wallSegment('x',a,c,d,ceilingY,wallTone);wallSegment('x',b,c,d,ceilingY,wallTone);wallSegment('z',c,a,b,ceilingY,wallTone);
   // One thick facade owns the lower wings and upper frieze. Its inner face
   // is plaster; the exterior is red timber. No old thin wall sits inside it.
   const facadeWidth=width+.6,roughHalf=frontDoor.clearWidth/2+pavilionFrame.jambWidth;
   const facadeTop=6.8;
   const facadeMaterials=[redwood,redwood,redwood,redwood,redwood,wallTone];
   for(const side of[-1,1]){
    const x=cx+side*facadeWidth/2,z=d+1.25;
    const postHeight=facadeTop-1.22,postCentre=1.22+postHeight/2;
    timberColumn(.22,.22,postHeight,x,postCentre,z,fixtureRoot).name=h.id+' connected facade column '+side;
    cylinder(.28,.30,.12,bronze,x,1.16,z,fixtureRoot,20);
    obstacle(x,z,.22,.22,'小殿外柱');cameraBox(.44,postHeight+.12,.44,x,postCentre-.06,z,'Pavilion facade column');
    // Both pavilions use the same original-platform section under the post.
    const foot=wealthHall?'Wealth':library?'Scripture':'Wenchang';
    solid(.58,.44,.58,pillarStone,x,.85,z,foot+' stone column foot '+side);
    box(.62,.052,.62,pillarStone,x,1.076,z,fixtureRoot,false).name=foot+' stone column foot cap '+side;
    cameraBox(.62,.052,.62,x,1.076,z,foot+' stone column foot cap');
   }
   for(const side of[-1,1]){
    const wingWidth=facadeWidth/2-roughHalf,x=cx+side*(roughHalf+wingWidth/2);
    solid(wingWidth,4.27,pavilionFrame.depth,facadeMaterials,x,2.135,d+pavilionFrame.offsetZ,h.id+' joined facade wing '+side);
    const faceZ=d+1.25,wy=2.65;
    const disk=cylinder(1.03,1.03,.065,paper,x,wy,faceZ+.043,fixtureRoot,48);disk.rotation.x=Math.PI/2;disk.name=h.id+' round window backing '+side;
    torus(1.10,.065,bronze,x,wy,faceZ+.09);torus(1.02,.035,darkwood,x,wy,faceZ+.10);
    box(.075,2.02,.065,darkwood,x,wy,faceZ+.115);box(2.02,.075,.065,darkwood,x,wy,faceZ+.115);
    box(.45,.45,.06,paper,x,wy,faceZ+.16);for(const dy of[-.26,.26])box(.59,.065,.06,bronze,x,wy+dy,faceZ+.21);for(const dx of[-.26,.26])box(.065,.46,.06,bronze,x+dx,wy,faceZ+.21);
   }
   openings.push({id:frontDoor.id,axis:'z',fixed:d,centre:cx,width:frontDoor.clearWidth,height:frontDoor.clearHeight,roughWidth:roughHalf*2,roughHeight:4.27,thresholdY:base,wallThickness:pavilionFrame.depth,open:true});
   const wingFloor=box(width,.24,depth,wealthHall?wealthFloor:libraryFloor,cx,-.132,cz,fixtureRoot,false);wingFloor.name=h.id+' pavilion continuous timber floor';
   box(width,4.76,depth,mat(0xaaa394,.96),cx,-2.632,cz,fixtureRoot,false).name=h.id+' foundation below timber substrate';
   floorCoverage.push({name:h.id+'-floor',minX:a,maxX:b,minZ:c,maxZ:d,y:base-.012});
   if(library){
    // The terrace is level with the threshold. Cap only the perimeter and
    // keep a full-width opening in front of the moving lacquered leaves.
    // Stop behind the outer edge of the jamb to avoid a second exposed
    // coplanar surface on the inside edge of each post.
    const cap=h.entryPad.top-L.character.groundInset,wall=.94,half=roughHalf;
    const plinth=(w,d,x,z)=>solid(w,cap+.05,d,pillarStone,x,(cap-.05)/2,z,'藏经阁台基');
    plinth(width+2*wall,wall,cx,c-wall/2);
    for(const side of [-1,1]){
     plinth(wall,depth,cx+side*(width+wall)/2,cz);
     const run=width/2+wall-half;
     plinth(run,2.54,cx+side*(half+run/2),d+1.27);
    }
    box(half*2,.24,2.54,pillarStone,cx,-.12-L.character.groundInset,d+1.27,fixtureRoot,false).name='Library flush stone threshold';
   }
   // A deep, solid fascia replaces the ragged imported doorway relief.
   // The fascia sits ON the dark beam; it no longer duplicates the beam's
   // downward-facing underside at 4.27m.
   const fasciaHeight=facadeTop-4.45,fasciaCentre=4.45+fasciaHeight/2;
   box(facadeWidth,fasciaHeight,pavilionFrame.depth,facadeMaterials,cx,fasciaCentre,d+pavilionFrame.offsetZ,fixtureRoot,false).name=h.id+' continuous exterior fascia';
   cameraBox(facadeWidth,fasciaHeight,pavilionFrame.depth,cx,fasciaCentre,d+pavilionFrame.offsetZ,'Pavilion upper facade');
   // Join the raised interior to the fascia using a timber-faced return
   // behind the lower eave. The two faces match the outside and the coffers.
   const upperWallTop=ceilingY+.13,upperWallHeight=upperWallTop-facadeTop;
   const upperWallCentre=facadeTop+upperWallHeight/2;
   box(width+.24,upperWallHeight,.24,ceilingReturnTimber,cx,upperWallCentre,d,fixtureRoot,false).name=h.id+' timber ceiling wall return';
   cameraBox(width+.24,upperWallHeight,.24,cx,upperWallCentre,d,'Pavilion timber ceiling wall return');
   box(facadeWidth+.16,.18,1.42,darkwood,cx,4.36,d+.62,fixtureRoot,false).name=h.id+' pavilion fascia lower beam';box(facadeWidth+.2,.055,1.46,bronze,cx,4.485,d+.62);
   const signY=5.38,signEnglish=wealthHall?'GET RICH':library?'SUTRA LIBRARY':'WENCHANG HALL';
   box(3.55,1.08,.12,darkwood,cx,signY,d+1.32);
   const sign=labelledPlane(h.label,3.4,.98,darkwood,cx,signY,d+1.385,0,signEnglish);
   if(wealthHall){
    architecture.wealthPlaqueReady=loadPavilionArt([sign],'assets/wealth-plaque.webp');
    for(const side of [-1,1]){
     box(3.96,.068,.10,warmGold,cx,signY+side*.64,d+1.40);
     box(.072,1.22,.10,bronze,cx+side*1.94,signY,d+1.40);
     box(4.64,.086,.065,bronze,cx+side*5.55,4.74,d+1.30);
    }
   }
   const frameZ=d+pavilionFrame.offsetZ,frameWidth=frontDoor.clearWidth+2*pavilionFrame.jambWidth;
   for(const side of[-1,1]){const x=cx+side*(frontDoor.clearWidth/2+pavilionFrame.jambWidth/2),jamb=box(pavilionFrame.jambWidth,frontDoor.clearHeight,pavilionFrame.depth,redwood,x,frontDoor.clearHeight/2,frameZ,fixtureRoot,false);jamb.name=h.label+' solid entrance jamb';obstacle(x,frameZ,pavilionFrame.jambWidth/2,pavilionFrame.depth/2,'小殿门框');cameraBox(pavilionFrame.jambWidth,frontDoor.clearHeight,pavilionFrame.depth,x,frontDoor.clearHeight/2,frameZ,'Pavilion jamb');}
   box(frameWidth,pavilionFrame.headThickness,pavilionFrame.depth,darkwood,cx,frontDoor.clearHeight+pavilionFrame.headThickness/2,frameZ,fixtureRoot,false).name=h.id+' single entrance lintel';
   cameraBox(frameWidth,pavilionFrame.headThickness,pavilionFrame.depth,cx,frontDoor.clearHeight+pavilionFrame.headThickness/2,frameZ,'Pavilion lintel');
   for(const face of[-1,1])box(frameWidth,.04,.03,bronze,cx,frontDoor.clearHeight+.205,frameZ+face*(pavilionFrame.depth/2+.015));
   const doors=pavilionDoors(cx,frameZ-pavilionFrame.depth/2,frontDoor.clearWidth/2,wealthHall?'Wealth':library?'Scripture':'Wenchang');
   architecture.pavilionDoors.push(doors);
   if(wealthHall)architecture.wealthDoors=doors;
   else if(!library){
    architecture.wenchangDoors=doors;
    const guide=L.props.fortuneGuide;
    obstacle(guide.x,guide.z,.37,.37,'求签小和尚');
    obstacle(cx,10.075,3.5,3.425,'文昌帝君像与供案');
    cameraBox(7,7,6.85,cx,3.5,10.075,'文昌帝君像与供案');
   }else{
    architecture.scriptureDoors=doors;
    const wallWash=new T.SpotLight(0xffebd3,44,10,.59,.9,2);
    wallWash.position.set(cx-.36,5.23,c+5.25);
    wallWash.target.position.set(cx,3.28,c+.2);
    fixtureRoot.add(wallWash,wallWash.target);
    lights.push(wallWash);
   }
   if(window.TempleCeiling){
    const ceiling=window.TempleCeiling.create(T,{interiorRoot},h);
    architecture.pavilionCeilings[h.id]=ceiling;
    architecture.state[wealthHall?'wealthCeiling':h.id+'Ceiling']=ceiling.state;
   }else{
    const ceiling=box(width+.24,.22,depth+.24,plaster,cx,ceilingY+.11,cz,fixtureRoot,false);
    ceiling.name='Inset '+h.id+' sealed coffered ceiling';
    for(let z=c+.2;z<=d;z+=3.6)box(width,.4,.25,darkwood,cx,ceilingY-.20,z);
   }
   cameraBox(width+.24,.22,depth+.24,cx,ceilingY+.11,cz,'Pavilion ceiling');
   const cornerPostHeight=ceilingY-.20;
   for(const x of[a+.18,b-.18]){box(.28,.4,depth,oakEdge,x,ceilingY-.20,cz);for(const z of[c+.18,d-.18]){box(.28,cornerPostHeight,.28,paleOak,x,cornerPostHeight/2,z);box(.4,.12,.4,warmGold,x,.06,z);}}
   if(wealthHall)window.TempleWealthWallpaper?.add(T,fixtureRoot,h);
   sideRooms.push({id:h.id,label:h.label,bounds:{min:[a,base,c],max:[b,base+ceilingY,d]},grossBounds:h.bounds,door:h.door,frontDoor:h.door,area:width*depth,finishedArea:width*depth,usable:{x:cx,z:cz,hx:width/2-.35,hz:depth/2-.35}});
   if(library){
    const loadLibraryArtwork=libraryArt(cx,b,c+.178,cz);
    const desk=D.furniture.find(f=>f.id==='reading-table');
    const artWidth=2.44,artHeight=artWidth*(982/1552),frame=.12;
    const tabletopY=desk.position[1]+desk.size[1]+.018;
    const art=new T.Group();art.name='Scripture original calligraphy in wood frame';
    art.position.set(a+.18,tabletopY+.95+artHeight/2+frame,desk.position[2]);
    art.rotation.y=-Math.PI/2;fixtureRoot.add(art);
    box(artWidth+frame*2,artHeight+frame*2,.10,darkwood,0,0,0,art,false).name='Scripture artwork backing';
    for(const side of[-1,1]){box(artWidth+frame*2,frame,.14,wood,0,side*(artHeight+frame)/2,-.035,art,false).name='Scripture artwork wood horizontal frame';box(frame,artHeight,.14,wood,side*(artWidth+frame)/2,0,-.035,art,false).name='Scripture artwork wood vertical frame';}
    const artCanvas=canvas(1280,Math.round(1280*982/1552)),artContext=artCanvas.getContext('2d');artContext.fillStyle='#c4ae76';artContext.fillRect(0,0,artCanvas.width,artCanvas.height);
    const artTexture=texture(artCanvas),artPlane=mesh(new T.PlaneGeometry(artWidth,artHeight),new T.MeshBasicMaterial({map:artTexture,toneMapped:false}),0,0,-.056,art);artPlane.rotation.y=Math.PI;artPlane.castShadow=artPlane.receiveShadow=false;artPlane.name='Scripture preserved handwritten calligraphy';
    const artState={ready:false,source:'assets/scripture-calligraphy-original.jpg',rotationDegrees:-90,crop:[7,333,982,1552],width:artWidth,height:artHeight,wall:'west inside wall',error:null};architecture.state.scriptureArtwork=artState;
    architecture.loadScriptureArtwork=()=>{
     if(architecture.libraryArtworkReady)return;
     architecture.libraryArtworkReady=loadLibraryArtwork();
     const sourcePromise=window.TempleAssets?.texture?window.TempleAssets.texture(T,artState.source):typeof Image!=='undefined'?new T.TextureLoader().loadAsync(artState.source):null;
     architecture.artworkReady=sourcePromise?sourcePromise.then(source=>{const image=source.image,sx=image.width/1008,sy=image.height/2048;artContext.clearRect(0,0,artCanvas.width,artCanvas.height);artContext.save();artContext.translate(0,artCanvas.height);artContext.rotate(-Math.PI/2);artContext.drawImage(image,7*sx,333*sy,982*sx,1552*sy,0,0,artCanvas.height,artCanvas.width);artContext.restore();artTexture.needsUpdate=true;source.dispose();artState.ready=true;return art;} ).catch(error=>{artState.error=String(error?.message||error);console.warn('Calligraphy texture unavailable',error);return null;}):Promise.resolve(null);
    };
   }
  }
  fixtureRoot=interiorRoot;
  // The user removed the low front gallery: the shared stone forecourt stays
  // open, without its roof, beams, posts or invisible post collisions.
  architecture.state.frontGalleryRemoved=true;
  // A complete, measured interior shell replaces the fractured source skins.
  // Its solid walls and roof share the same envelope with the exterior cutaway.
  architecture.shell=window.TempleInteriorShell.create(T,{parent:interiorRoot,materials:{plaster,wood,redwood,darkwood,bronze,roof:finish?.roof??wood},cameraBox,obstacle});
  // The fitted leaves fold back along the room-side frontage, clear of the sill.
  const leafWidth=entryHalf-.042,leafDepth=.15;
  const leafBottom=entry.thresholdY-L.character.groundInset+.039,leafTop=entry.clearHeight-.033;
  const leafHeight=leafTop-leafBottom,leafCentreY=(leafBottom+leafTop)/2;
  const frame=architecture.entryFrame,jambEdge=frame?.roomSideOuterHalfWidth??entryHalf+.58;
  const casingZ=frame?.roomSideFaceZ??architecture.shell.spec.portal.fromZ;
  const leafZ=casingZ-.005-leafDepth/2,faceZ=leafZ-leafDepth/2;
  const pivotX=jambEdge+.019,pivotZ=faceZ-.061,nearEdge=pivotX+.051;
  const leafLacquer=mat(0x79362b,.55),leafInset=mat(0x5e2b26,.58);
  const hingeBronze=mat(0x84633d,.46,.62);
  const hingeProfile=[
   [0,-.199],[.039,-.199],[.049,-.182],[.040,-.163],
   [.057,-.160],[.062,-.150],[.062,-.062],[.055,-.051],[.041,-.050],
   [.041,-.041],[.058,-.040],[.064,-.028],[.064,.028],[.058,.040],[.041,.041],
   [.041,.050],[.055,.051],[.062,.062],[.062,.150],[.057,.160],
   [.040,.163],[.049,.182],[.039,.199],[0,.199]
  ];
  const hingeBarrel=new T.LatheGeometry(hingeProfile.map(point=>new T.Vector2(...point)),16);
  const hingeRivet=new T.SphereGeometry(1,8,6),casingOffset=casingZ-pivotZ;
  function installHinge(side,y,index){
   const hinge=new T.Group();
   hinge.name='Main hall door hinge '+side+' '+index;
   hinge.position.set(side*pivotX,y,pivotZ);hinge.scale.x=side;interiorRoot.add(hinge);
   mesh(hingeBarrel,hingeBronze,0,0,0,hinge).name='Vertical hinge pin and knuckles';
   box(.31,.227,.084,hingeBronze,.173,0,.021,hinge,false).name='Door leaf hinge strap';
   box(.29,.244,.032,hingeBronze,-.191,0,casingOffset-.016,hinge,false).name='Jamb hinge strap';
   box(.117,.180,casingOffset-.012,hingeBronze,-.093,0,casingOffset/2-.006,hinge);
   box(.144,.168,.038,hingeBronze,-.060,0,.005,hinge);
   for(const [x,z] of [[.251,-.020],[-.263,casingOffset-.035]])for(const height of [-.061,.061]){
    const rivet=mesh(hingeRivet,warmGold,x,height,z,hinge);
    rivet.scale.set(.023,.023,.014);
   }
   const frontZ=pivotZ-.066;
   cameraBox(.68,.40,casingZ-frontZ,side*(pivotX-.005),y,(frontZ+casingZ)/2,'Main hall door hinge');
  }
  const studs=new T.InstancedMesh(new T.SphereGeometry(1,12,8),warmGold,2*8*9);
  studs.name='Raised gilded studs on both main hall doors';studs.castShadow=studs.receiveShadow=true;
  const studPose=new T.Object3D();let studIndex=0;
  for(const side of [-1,1]){
   const x=side*(nearEdge+leafWidth/2);
   solid(leafWidth,leafHeight,leafDepth,leafLacquer,x,leafCentreY,leafZ,'Main hall open door leaf '+side);
   const insetBottom=leafBottom+1.13,insetTop=leafTop-.23;
   box(leafWidth-.34,insetTop-insetBottom,.04,leafInset,x,(insetTop+insetBottom)/2,faceZ-.023);
   for(const t of [-1,1]){
    box(.084,leafHeight-.29,.04,warmGold,x+t*(leafWidth/2-.135),leafCentreY,faceZ-.052);
    box(leafWidth-.27,.075,.04,warmGold,x,t<0?leafBottom+.21:leafTop-.18,faceZ-.052);
   }
   box(leafWidth-.39,.053,.06,warmGold,x,leafBottom+1.20,faceZ-.07);
   const ringX=x+side*(leafWidth/2-.55);
   sphere(.155,.177,.046,bronze,ringX,1.64,faceZ-.072);
   torus(.123,.025,warmGold,ringX,1.51,faceZ-.115);
   for(const [index,fraction] of [.18,.50,.82].entries())installHinge(side,leafBottom+leafHeight*fraction,index);
   for(let row=0;row<9;row++)for(let column=0;column<8;column++){
    const studY=T.MathUtils.lerp(leafBottom+2.13,leafTop-.48,row/8);
    studPose.position.set(x+(column-3.5)*(leafWidth-.99)/7,studY,faceZ-.058);
    studPose.scale.set(.104,.104,.065);studPose.updateMatrix();studs.setMatrixAt(studIndex++,studPose.matrix);
   }
  }
  studs.instanceMatrix.needsUpdate=true;studs.computeBoundingSphere();interiorRoot.add(studs);
  // Tall visible timber frame, in front of the image reserves. The loaded outer
  // roof and attached lining define the real roof profile; no 7m central cap remains.
  const frameStations=[D.regions.find(r=>r.id==='sanctuary').bounds[3]+.9,D.regions.find(r=>r.id==='prayer-hall').bounds[3]-.2,D.regions.find(r=>r.id==='central-aisle').bounds[3]-.6];
  const statueFrontStation=frameStations[0];
  architecture.decorStations=[];
  for(const side of[-1,1])for(const z of frameStations){
   // The open altar sightline omits the nearest pair of columns.
   if(Math.abs(z-statueFrontStation)<.001)continue;
   const x=side*10.4,h=16.0;const p=timberColumn(.34,.39,h,x,h/2,z,interiorRoot);p.name='Main hall full-height timber column';columns.push({x,z,height:h});obstacle(x,z,.40,.40,'正殿木柱');cameraBox(.8,h,.8,x,h/2,z,'Main hall column');
   cylinder(.48,.5,.18,bronze,x,.09,z);cylinder(.46,.38,.22,darkwood,x,15.89,z);
  }
  const caissonBay=window.TempleCeiling?.beamBay;
  const beamStations=frameStations.filter(z=>!caissonBay||z<caissonBay.minZ||z>caissonBay.maxZ);
  for(const z of beamStations){
   box(21.1,.62,.60,darkwood,0,16.09,z).name='Main hall transverse beam';
   box(20.7,.16,.70,redwood,0,15.73,z).name='Main hall transverse moulding';
  }
  for(const z of frameStations){
   if(z!==statueFrontStation)for(const side of[-1,1])architecture.decorStations.push({x:side*10.4,y:15.0,z,rotation:side<0?0:Math.PI,scale:1.10});
  }
  const buddhaScreen=mat(0x314239,.76,.06),wealthScreen=mat(0xe5bd86,.76,.06);
  wealthScreen.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.59,.39),.42);`);
  };
  const altarLamps=[],screenCapHeight=.158;
  function framedScreen(label,x,width,height,bottom,back,screenMaterial,atlasIndex,power,lightTrim=false){
   const frame=new T.Group();
   frame.name=label;
   frame.position.set(x,bottom,back);
   interiorRoot.add(frame);
   const timber=lightTrim?paleOak:redwood,edgeGold=lightTrim?warmGold:bronze;
   const backing=box(width+.36,height,.27,lightTrim?oakEdge:darkwood,0,height/2,.135,frame);
   backing.name=label+' continuous backing';
   const panelGeometry=new T.PlaneGeometry(width,height);
   if(atlasIndex!==null){
    const uv=panelGeometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(atlasIndex+.008+uv.getX(i)*.984)/3);
   }
   const panel=mesh(panelGeometry,screenMaterial,0,height/2,.274,frame);
   panel.name=label+' painted lacquer';
   panel.castShadow=false;
   for(const side of[-1,1]){
    const edgeX=side*(width/2+.117);
    box(.234,height,.32,timber,edgeX,height/2,.16,frame);
    box(.028,height,.05,edgeGold,side*(width/2+.019),height/2,.322,frame);
   }
   for(const y of[.074,height-.074]){
    box(width+.45,.148,.375,timber,0,y,.188,frame);
    box(width+.32,.024,.048,edgeGold,0,y,.381,frame);
   }
   box(width+.63,.13,.42,lightTrim?oakEdge:darkwood,0,height+.065,.197,frame);
   box(width+.55,.048,.45,edgeGold,0,height+screenCapHeight-.024,.197,frame,!lightTrim).name=label+' upper gold cap';
   cameraBox(width+.63,height+.16,.45,x,bottom+(height+.16)/2,back+.20,label);
   obstacle(x,back+.20,(width+.63)/2,.225,label);
   if(power){
    const lamp=new T.SpotLight(0xffcf91,power,height*1.6,.69,.85,2);
    lamp.name=label+' warm picture light';
    lamp.position.set(-width*.135,height*.88,height*.37);
    lamp.target.position.set(0,height*.69,.28);
    frame.add(lamp,lamp.target);
    altarLamps.push({lamp,power});
   }
  }
  const altar=D.altar.platform;
  const icons=D.altar.statues;
  for(const [i,label] of ['Crowned Buddha ruyi screen','Central Buddha lotus screen','Guanyin lotus screen'].entries()){
   framedScreen(label,icons[i].position[0],i===1?12.7:10.62,13.74,altar.topY,-15.566,buddhaScreen,i,i===1?74:0);
  }
  architecture.loadSurfaces=()=>{
   const finish=window.TempleFinishes;
   if(!finish)return Promise.resolve([]);
   return Promise.all([
    finish.floor(T,floorMat,grain),
    finish.load(T,'brocade').then(map=>{
     cushionMat.map=map;cushionMat.bumpMap=map;cushionMat.bumpScale=.009;
     cushionMat.color.set(0xf4e3cd);cushionMat.roughness=.81;cushionMat.needsUpdate=true;
     cushionTexture.dispose();return true;
    }).catch(()=>false),
    finish.apply(T,wood,'timber',{tint:0xbfa78f,bump:.023,roughness:.61}),
    finish.apply(T,redwood,'timber',{tint:0xe9a394,bump:.022,roughness:.57}),
    finish.apply(T,plaster,'plaster',{tint:0xe7e1d4,bump:.026,roughness:.95}),
    finish.altarPanel(T,buddhaScreen,'altar'),
    finish.altarPanel(T,wealthScreen,'wealth'),
    finish.apply(T,coupletInk,'couplets',{tint:0xffffff,bump:.013,roughness:.67}).then(loaded=>{
     if(loaded){
      coupletInk.emissiveMap=coupletInk.map;
      coupletInk.emissive.set(0xd6b77a);
      coupletInk.emissiveIntensity=.18;
      coupletInk.needsUpdate=true;
     }
     return loaded;
    })
   ]);
  };
  // Altar plinth is not circulation. Stair-like front mouldings are joined solids.
  const [pa,pb,pc,pd]=altar.boundsXZ;
  const plinthCap=.10,plinthTop=altar.topY;
  solid(pb-pa,plinthTop-plinthCap,pd-pc,wood,(pa+pb)/2,(plinthTop-plinthCap)/2,(pc+pd)/2,'Altar timber plinth body');
  box(pb-pa+.10,plinthCap,pd-pc+.04,bronze,(pa+pb)/2,plinthTop-plinthCap/2,(pc+pd)/2,interiorRoot,false).name='Altar bronze plinth cap';
  for(let i=0;i<3;i++)box(pb-pa+.35,.18,.28,darkwood,0,.09+i*.18,pd+.12+i*.16,interiorRoot,false).name='Altar front moulding '+i;
  const statue=new T.Group();statue.name='Central Buddha anchor';statue.position.set(0,1.2,-10.7);interiorRoot.add(statue);
  const table=D.altar.frontOfferingTable,[tx,ty,tz]=table.position,[tw,th,td]=table.size;
  box(tw,.14,td,wood,tx,th-.07,tz,interiorRoot,false).name='Offering table timber top';box(tw+.12,.045,td+.1,bronze,tx,th+.0225,tz,interiorRoot,false).name='Offering table bronze cap';
  const altarLacquer=mat(0x642d25,.58),fuelGold=mat(0xe8b756,.37,.66);
  const apron=canvas(768,160),apronInk=apron.getContext('2d');
  apronInk.fillStyle='#522723';apronInk.fillRect(0,0,768,160);apronInk.strokeStyle='#e5b969';apronInk.lineWidth=4;apronInk.strokeRect(5,5,758,150);apronInk.lineWidth=1.5;apronInk.strokeRect(12,12,744,136);
  for(let i=0;i<12;i++){
   const x=(i+.5)*64;apronInk.beginPath();apronInk.arc(x,79,20,0,Math.PI*2);apronInk.stroke();
   for(let j=0;j<8;j++){const a=j*Math.PI/4;apronInk.beginPath();apronInk.ellipse(x+8*Math.cos(a),79+8*Math.sin(a),8,3,a,0,Math.PI*2);apronInk.stroke();}
   apronInk.beginPath();apronInk.moveTo(x-27,114);apronInk.bezierCurveTo(x-19,101,x-8,132,x,118);apronInk.bezierCurveTo(x+8,132,x+19,101,x+27,114);apronInk.stroke();
  }
  const apronMat=new T.MeshStandardMaterial({map:texture(apron),roughness:.49,metalness:.19});
  for(const side of [-1,1]){
   const face=tz+side*(td/2-.046);
   box(tw-.17,.39,.078,altarLacquer,tx,th-.26,face);
   const carving=mesh(new T.PlaneGeometry(tw-.35,.355),apronMat,tx,th-.26,face+side*.04);carving.rotation.y=side<0?Math.PI:0;carving.name='Gilded lotus apron on the main offering table';
   for(const y of [th-.455,th-.074])box(tw-.14,.044,.043,fuelGold,tx,y,face+side*.031);
  }
  for(const xx of[tx-tw/2+.31,tx-tw/6,tx+tw/6,tx+tw/2-.31])for(const zz of[tz-td/2+.16,tz+td/2-.16]){
   cylinder(.099,.081,th-.19,altarLacquer,xx,(th-.19)/2+.029,zz,interiorRoot,10);
   box(.30,.064,.25,darkwood,xx,.033,zz);
   box(.24,.042,.24,fuelGold,xx,.095,zz);
   box(.27,.09,.26,fuelGold,xx,th-.46,zz);
  }
  obstacle(tx,tz,tw/2+.06,td/2+.05,'供桌');cameraBox(tw,th,td,tx,th/2,tz,'Offering table');
  // Seven water offerings rest on the existing cap; the open bowl profile owns
  // its inner wall, so the inset water never shares a face with a closed lid.
  const offeringBowls=new T.Group();offeringBowls.name='Seven golden water offering bowls';offeringBowls.position.set(tx,th+.045,tz);interiorRoot.add(offeringBowls);
  const bowlProfile=[[0,0],[.10,0],[.12,.025],[.12,.055],[.19,.09],[.275,.18],[.31,.245],[.306,.257],[.29,.26],[.285,.242],[.25,.178],[.17,.108],[.09,.075],[0,.075]].map(([r,y])=>new T.Vector2(r,y));
  const bowlGeometry=new T.LatheGeometry(bowlProfile,32),bowlGold=mat(0xd9ac45,.23,.78),waterGeometry=new T.CircleGeometry(.269,32),waterMaterial=mat(0xb8dced,.18,.04);waterGeometry.rotateX(-Math.PI/2);
  const bowlBatch=new T.InstancedMesh(bowlGeometry,bowlGold,7),waterBatch=new T.InstancedMesh(waterGeometry,waterMaterial,7),bowlPlacement=new T.Matrix4();
  bowlBatch.name='Seven open gold offering bowls';bowlBatch.castShadow=bowlBatch.receiveShadow=true;waterBatch.name='Seven pale blue offering water surfaces';waterBatch.receiveShadow=true;
  for(let i=0;i<7;i++){const x=(i-3)*.92;bowlBatch.setMatrixAt(i,bowlPlacement.makeTranslation(x,0,0));waterBatch.setMatrixAt(i,bowlPlacement.makeTranslation(x,.216,0));}
  for(const batch of[bowlBatch,waterBatch]){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();offeringBowls.add(batch);}
  offeringBowls.userData={count:7,spacing:.92,waterHeight:.216,waterRadius:.269,waterColor:0xb8dced,tableTop:th+.045};
  const propAnchors={oilLamps:[]};
  const wickFlame=new T.MeshBasicMaterial({color:0xffe2a0});
  function addOilLamp(position,height,label){
   const fallback=new T.Group();fallback.name=label+' fallback';fallback.position.set(...position);
   fallback.scale.setScalar(height/L.props.oilLamps.height);interiorRoot.add(fallback);
   cylinder(.22,.30,.13,bronze,0,.065,0,fallback);
   cylinder(.11,.14,.72,gold,0,.465,0,fallback);
   cylinder(.19,.095,.115,bronze,0,.85,0,fallback);
   const flame=sphere(.055,.15,.055,wickFlame,0,.985,0,fallback);
   flames.push(flame);propAnchors.oilLamps.push({fallback,position,height,label});
  }
  for(const [index,x] of [-6.1,6.1].entries())addOilLamp([x,th+.045,tz],L.props.oilLamps.height,'佛前油灯'+(index+1));
  // Incense burner stays at human scale, independent of the larger statues.
  const burner=new T.Group();burner.name='Human scale incense burner';const burn=L.rituals.incense.burner;burner.position.set(burn.x,0,burn.z);interiorRoot.add(burner);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;cylinder(.065,.09,.48,bronze,Math.sin(a)*.235,.28,Math.cos(a)*.235,burner,12);sphere(.09,.055,.09,bronze,Math.sin(a)*.27,.07,Math.cos(a)*.27,burner);}
  sphere(.405,.265,.405,bronze,0,.685,0,burner,28);cylinder(.415,.335,.25,bronze,0,.845,0,burner,32);
  torus(.397,.035,gold,0,.972,0,burner).rotation.x=Math.PI/2;const fallbackAsh=cylinder(.362,.362,.023,mat(0xb5afa0,1),0,.978,0,burner,32);fallbackAsh.name='Fallback incense ash';
  for(const side of[-1,1])torus(.12,.029,bronze,side*.426,.83,0,burner).rotation.y=Math.PI/2;
  propAnchors.burner={fallback:burner,ash:fallbackAsh,position:[burn.x,0,burn.z]};
  obstacle(burn.x,burn.z,.50,.49,'香炉');cameraBox(1,1.24,.98,burn.x,.62,burn.z,'Incense burner');
  const wb=L.props.wealthBurner,wealthBurner=burner.clone(true);wealthBurner.name='Wealth incense burner fallback';wealthBurner.position.set(...wb.position);wealthBurner.scale.setScalar(wb.height/L.props.burner.height);interiorRoot.add(wealthBurner);propAnchors.wealthBurner={fallback:wealthBurner,ash:wealthBurner.getObjectByName('Fallback incense ash'),position:[...wb.position]};
  const [burnerX,burnerBase,burnerZ]=wb.position;
  solid(wb.baseWidth,burnerBase,wb.baseWidth,darkwood,burnerX,burnerBase/2,burnerZ,'财神殿独立香炉座');
  for(const y of [.038,burnerBase-.032]){
   box(wb.baseWidth+.025,.038,wb.baseWidth+.025,y>.1?warmGold:bronze,burnerX,y,burnerZ);
  }
  cameraBox(wb.baseWidth,wb.height,wb.baseWidth,burnerX,burnerBase+wb.height/2,burnerZ,'Wealth incense burner');
  const wealth=L.props.caishen,plinth=wealth.plinth;
  solid(plinth.size[0],plinth.size[1]-.04,plinth.size[2],altarLacquer,plinth.position[0],(plinth.size[1]-.04)/2,plinth.position[2],'财神供台');
  box(plinth.size[0]+.04,.04,plinth.size[2]+.04,warmGold,plinth.position[0],plinth.size[1]-.02,plinth.position[2],interiorRoot,false).name='Wealth altar contact cap';
  box(plinth.size[0]+.076,.065,plinth.size[2]+.074,darkwood,plinth.position[0],.041,plinth.position[2]);
  box(plinth.size[0]+.026,.024,plinth.size[2]+.027,bronze,plinth.position[0],.090,plinth.position[2]);
  const teaRoom=L.sideHalls.find(room=>room.id==='tea');
  const wealthScreenBase=.33,wealthBeam=architecture.pavilionCeilings.tea?.state.perimeterTrimBottom??teaRoom.ceilingY;
  const wealthScreenHeight=wealthBeam-wealthScreenBase-screenCapHeight-.008;
  framedScreen('Caishen red lacquer screen',wealth.position[0],6.72,wealthScreenHeight,wealthScreenBase,teaRoom.bounds[2]+.109,wealthScreen,null,40,true);
  const treasures=addWealthTreasure(T,interiorRoot,teaRoom,wealth,wealthBeam,obstacle,cameraBox);
  for(const {x,z} of treasures.lights){
   const wash=new T.PointLight(0xffc269,20,5.8,2);
   wash.position.set(x,2.25,z);interiorRoot.add(wash);lights.push(wash);
   altarLamps.push({lamp:wash,power:20});
  }
  architecture.state.wealthTreasure=treasures.state;
  cameraBox(plinth.size[0],wealth.height,plinth.size[2],wealth.position[0],wealth.position[1]+wealth.height/2,wealth.position[2],'财神像');
  const {position:[wealthX,,wealthZ],size:[offeringWidth,offeringHeight,offeringDepth]}=L.props.wealthOfferingTable;
  const gifts=new T.Group();gifts.name='Wealth offering table with fruit and lamps';gifts.position.set(wealthX,0,wealthZ);interiorRoot.add(gifts);
  box(offeringWidth,.13,offeringDepth,darkwood,0,offeringHeight-.093,0,gifts,false);
  box(offeringWidth-.088,.028,offeringDepth-.066,paleOak,0,offeringHeight-.014,0,gifts,false);
  box(offeringWidth+.018,.026,offeringDepth+.018,warmGold,0,offeringHeight-.092,0,gifts,false);
  for(const side of [-1,1]){
   const x=side*(offeringWidth/2-.28);
   for(const z of [-.43,.43]){
    box(.22,offeringHeight-.13,.21,wealthLacquer,x,(offeringHeight-.13)/2,z,gifts,false);
    box(.32,.102,.30,darkwood,x,.051,z,gifts,false);
    for(const y of [.14,offeringHeight-.41])box(.251,.038,.238,bronze,x,y,z,gifts,false);
   }
   box(.13,.28,offeringDepth-.26,wealthLacquer,x,offeringHeight-.263,0,gifts,false);
  }
  for(const z of [-.48,.48])box(offeringWidth-.40,.30,.13,wealthLacquer,0,offeringHeight-.293,z,gifts,false);
  const apronZ=.553,apronY=offeringHeight-.291;
  for(const dy of [-.12,.12])box(offeringWidth-.52,.022,.023,bronze,0,apronY+dy,apronZ,gifts,false);
  function ruyiContour(path,s){
   path.moveTo(-.185*s,-.031*s);
   path.bezierCurveTo(-.252*s,.056*s,-.145*s,.091*s,-.091*s,.045*s);
   path.bezierCurveTo(-.049*s,.147*s,.049*s,.147*s,.091*s,.045*s);
   path.bezierCurveTo(.145*s,.091*s,.252*s,.056*s,.185*s,-.031*s);
   path.bezierCurveTo(.103*s,-.102*s,.050*s,-.055*s,0,-.077*s);
   path.bezierCurveTo(-.050*s,-.055*s,-.103*s,-.102*s,-.185*s,-.031*s);
   return path;
  }
  const emblem=ruyiContour(new T.Shape(),1.08);
  emblem.holes.push(ruyiContour(new T.Path(),.78));
  const medallionShape=new T.ExtrudeGeometry(emblem,{depth:.014,curveSegments:5,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1});
  const medallions=new T.InstancedMesh(medallionShape,warmGold,9),medallionMatrix=new T.Matrix4();
  medallions.name='Wealth offering table gilded apron relief';
  for(let i=0;i<medallions.count;i++){
   medallions.setMatrixAt(i,medallionMatrix.makeTranslation((i-4)*.491,apronY,apronZ+.004));
  }
  medallions.castShadow=medallions.receiveShadow=true;medallions.instanceMatrix.needsUpdate=true;medallions.computeBoundingSphere();gifts.add(medallions);
  obstacle(wealthX,wealthZ,offeringWidth/2+.01,offeringDepth/2+.01,'财神殿供桌');
  cameraBox(offeringWidth,offeringHeight,offeringDepth,wealthX,offeringHeight/2,wealthZ,'Wealth offering table');
  const mandarin=mat(0xe79435,.47),peach=mat(0xea9a76,.54),cake=mat(0xeecda8,.56),fruitLeaf=mat(0x526331,.67);
  const fruitGeometry=new T.SphereGeometry(1,16,10),presentations=new Map();
  function gift(material,x,y,z,rx,ry,rz){
   let entries=presentations.get(material);
   if(!entries)presentations.set(material,entries=[]);
   entries.push(new T.Matrix4().makeScale(rx,ry,rz).setPosition(x,y,z));
  }
  function tray(x,radius,material,offering){
   const dish=cylinder(radius,radius*.83,.075,material,x,offeringHeight+.038,0,gifts,30);
   dish.name='Wealth offering '+offering;dish.userData.offering=offering;
   const rim=torus(radius-.017,.019,bronze,x,offeringHeight+.082,0);
   rim.rotation.x=Math.PI/2;gifts.add(rim);
  }
  for(const [x,fruit,plate,offering] of [[-1.46,mandarin,celadon,'柑橘'],[0,peach,burgundy,'寿桃']]){
   tray(x,.51,plate,offering);
   for(let i=0;i<6;i++){
    const angle=i*Math.PI/3+.2,dx=Math.cos(angle)*.245,dz=Math.sin(angle)*.245;
    gift(fruit,x+dx,offeringHeight+.205,dz,.133,.127,.135);
    gift(fruitLeaf,x+dx+.04,offeringHeight+.323,dz,.062,.014,.029);
   }
   for(const z of [-.104,.104])gift(fruit,x,offeringHeight+.376,z,.134,.127,.134);
   gift(fruitLeaf,x+.066,offeringHeight+.491,.104,.071,.018,.032);
  }
  tray(1.46,.51,celadon,'糕点');
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3;
   gift(cake,1.46+Math.cos(angle)*.278,offeringHeight+.128,Math.sin(angle)*.278,.109,.046,.109);
  }
  gift(cake,1.46,offeringHeight+.143,0,.14,.062,.14);
  for(const side of [-1,1])addOilLamp([wealthX+side*2.40,offeringHeight,wealthZ-.12],.76,'财神前油灯'+(side<0?1:2));
  for(const [material,matrices] of presentations){
   const batch=new T.InstancedMesh(fruitGeometry,material,matrices.length);
   batch.name='Tabletop offerings';batch.castShadow=batch.receiveShadow=true;
   matrices.forEach((matrix,index)=>batch.setMatrixAt(index,matrix));
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();gifts.add(batch);
  }
  architecture.state.wealthOfferings={types:['柑橘','寿桃','糕点'],oilLamps:2,tableHeight:offeringHeight};
  // Exterior wooden columns stand on the replaced stone, and keep real
  // collision even while the player walks up its surrounding treads.
  for(const h of L.foundations)for(const side of[-1,1])for(const px of[9.2,20.6]){
   const x=h.x+side*px*h.scale,z=h.z+15.45*h.scale;
   obstacle(x,z,.58*h.scale,.58*h.scale,'殿外木柱');cameraBox(1.16*h.scale,13*h.scale,1.16*h.scale,x,h.top+6.5*h.scale,z,'Exterior column');
  }
  architecture.forecourtLanterns=L.forecourtLanterns;
  for(const [x,z,y] of architecture.forecourtLanterns){
   obstacle(x,z,.49,.49,'庭院石灯');
   cameraBox(1.08,1.64,1.08,x,y-floorY+.82,z,'Forecourt stone lantern');
  }
  const fishAnchor=L.anchors.woodfish,[fx,fz]=fishAnchor;box(.95,.045,.86,burgundy,fx,.44,fz);for(const x of[-.31,.31])for(const z of[-.26,.26])box(.09,.42,.09,darkwood,fx+x,.21,fz+z);
  const woodfish=new T.Group();woodfish.name='Woodfish instrument';woodfish.position.set(fx,.48,fz);interiorRoot.add(woodfish);
  sphere(.405,.285,.35,mat(0x92603d,.65),0,.255,0,woodfish,28);sphere(.29,.025,.035,darkwood,0,.235,.32,woodfish,24);
  for(const side of[-1,1]){sphere(.09,.09,.11,gold,side*.30,.31,.19,woodfish);sphere(.022,.024,.018,darkwood,side*.32,.33,.278,woodfish);}
  torus(.075,.025,darkwood,0,.48,-.1,woodfish).rotation.x=-.4;obstacle(fx,fz,.475,.43,'木鱼');cameraBox(.95,1.08,.86,fx,.54,fz,'Woodfish stand');
  const wealthApproach=L.props.wealthBurner.approach;
  const rituals={incense:{...L.rituals.incense,burner:{...L.rituals.incense.burner,y:L.rituals.incense.burner.y+floorY}},wealthIncense:{x:wealthApproach[0],z:wealthApproach[1],burner:{x:wb.position[0],y:wb.position[1]+.972*wb.height/L.props.burner.height+floorY,z:wb.position[2]}},woodfish:{...L.rituals.woodfish,target:{...L.rituals.woodfish.target,y:L.rituals.woodfish.target.y+floorY},mesh:woodfish}};
  Object.assign(rituals.incense.burner,{ashY:.9895+floorY,ashRadius:.362});
  Object.assign(rituals.wealthIncense.burner,{ashY:wb.position[1]+.9895*wealthBurner.scale.y+floorY,ashRadius:.362*wealthBurner.scale.x});
  // Unified mat silhouettes and warm cloth. All seat and NPC assignments are shared.
  const cloth=canvas(256,256),cp=cloth.getContext('2d');cp.fillStyle='#814e45';cp.fillRect(0,0,256,256);cp.strokeStyle='#bda576';cp.lineWidth=3;cp.setLineDash([4,5]);cp.strokeRect(12,12,232,232);cp.setLineDash([]);
  cp.strokeStyle='rgba(214,181,126,.47)';cp.lineWidth=1.8;cp.strokeRect(23,23,210,210);
  for(let y=3;y<256;y+=3){cp.fillStyle=y%2?'rgba(245,208,159,.07)':'rgba(44,24,21,.08)';cp.fillRect(0,y,256,1);}
  for(const x of [26,230])for(const y of [26,230]){
   cp.save();cp.translate(x,y);cp.rotate(Math.PI/4);
   cp.strokeStyle='#c2a16b';cp.lineWidth=2;cp.strokeRect(-12,-12,24,24);cp.strokeRect(-6,-6,12,12);cp.restore();
  }
  const cushionTexture=texture(cloth);
  const cushionMat=new T.MeshStandardMaterial({map:cushionTexture,bumpMap:cushionTexture,bumpScale:.024,roughness:.92,color:0xd9c7b2});
  const shape=new T.Shape(),w=.64,h=.69,r=.08;shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
  const cushionGeo=new T.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,steps:1,curveSegments:3});cushionGeo.rotateX(-Math.PI/2);
  const uv=cushionGeo.attributes.uv,ps=cushionGeo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(ps.getX(i)+.7)/1.4,(ps.getZ(i)+.75)/1.5);
  const cushionBase=.045;
  cushionGeo.computeBoundingBox();
  const cushionTop=cushionBase+cushionGeo.boundingBox.max.y;
  for(const q of L.mats){const c=mesh(cushionGeo,cushionMat,q.x,cushionBase,q.z);c.name='Prayer cushion '+q.id;c.castShadow=false;mats.push({...q,mesh:c});}
  function prayerMatLift(x,z){
   // Let the leading foot step up before the actor's centre crosses the rounded edge.
   const stepReach=.18;
   for(const m of mats){
    const dx=Math.abs(x-m.x),dz=Math.abs(z-m.z);
    if(dx>=w+stepReach||dz>=h+stepReach)continue;
    const edge=Math.hypot(Math.max(0,dx-w+r),Math.max(0,dz-h+r))-r;
    return cushionTop*(1-T.MathUtils.smoothstep(edge,0,stepReach));
   }
   return 0;
  }
  const bookMats=[mat(0x657064),mat(0x77594b),mat(0x7c7258),mat(0x50616a)];
  function book(x,y,z,width=.20,height=.4,depth=.28,parent=fixtureRoot,orientation=0){const o=box(width,height,depth,bookMats[Math.floor(rnd()*bookMats.length)],x,y+height/2,z,parent,false);o.rotation.y=orientation;o.name='Readable scripture volume';o.userData.bookReadable=true;bookBoxes.push(o);return o;}
  function openBook(x,y,z,parent=fixtureRoot){
   const g=new T.Group();g.position.set(x,y,z);parent.add(g);g.name='Open scripture on reading table';
   box(.76,.035,.48,bookMats[1],0,.0175,0,g,false);const left=box(.35,.018,.44,paper,-.18,.05,0,g,false),right=box(.35,.018,.44,paper,.18,.05,0,g,false);left.rotation.z=-.06;right.rotation.z=.06;
   for(const page of[left,right]){page.userData.bookReadable=true;interactables.push(page);}for(let j=0;j<5;j++)box(.22,.003,.006,ink,-.18,.066,-.15+j*.065,g);
   return g;
  }
  function teaSet(x,y,z,scale=1,parent=fixtureRoot,withDisplayCups=true){
   const g=new T.Group();g.name='Celadon tea service';g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
   box(.80,.035,.50,darkwood,0,.0175,0,g);sphere(.135,.105,.12,celadon,-.13,.145,0,g);cylinder(.055,.08,.04,celadon,-.13,.25,0,g);torus(.09,.018,celadon,.02,.15,0,g).rotation.y=Math.PI/2;
   if(withDisplayCups)for(const xx of[-.25,.23]){cylinder(.065,.05,.085,celadon,xx,.078,.16,g,16);cylinder(.066,.066,.012,paper,xx,.126,.16,g,16);}
   return g;
  }
  const jarProfile=[[0,0],[.13,0],[.17,.035],[.15,.095],[.22,.17],[.238,.28],[.20,.38],[.117,.45],[.091,.51],[.096,.59],[.111,.61],[.111,.64],[.083,.64],[.083,.60],[.071,.58],[.070,.52],[.099,.46],[.16,.40],[.17,.35],[0,.32]];
  const vaseGeo=new T.LatheGeometry(jarProfile.map(point=>new T.Vector2(...point)),24);
  const ivoryCeramic=mat(0xeae0c6,.36,.02),mistCeramic=mat(0x9db8ae,.38,.02),blueCeramic=mat(0x718e9d,.43,.03);
  function shelfVase(parent,x,y,z,size,tone){
   const vase=mesh(vaseGeo,tone,x,y,z,parent);vase.name='Antique display ceramic vase';vase.scale.setScalar(size);
   const border=torus(.106*size,.012*size,warmGold,x,y+.61*size,z,parent);border.rotation.x=Math.PI/2;
   return vase;
  }
  function stitchedBook(x,base,z,washed,depth,parent){
   const width=washed?.48:.14,height=washed?.087:.35;
   book(x,base,z,width,height,depth,parent);
   const pageZ=z+depth/2+.002;
   box(washed?width*.86:.035,washed?height*.48:.20,.007,paper,x,base+height*.56,pageZ,parent);
   if(!washed)for(const y of [.05,.15,.25])box(width*.92,.009,.010,linen,x,base+y,pageZ+.006,parent);
  }
  // Stain the two end faces of one tabletop. Separate rim solids shared its top plane.
  const lowTableTop=new T.BoxGeometry(1,1,1);
  const endFaceStart=lowTableTop.groups[4].start;
  lowTableTop.clearGroups();
  lowTableTop.addGroup(0,endFaceStart,0);
  lowTableTop.addGroup(endFaceStart,lowTableTop.index.count-endFaceStart,1);
  const lowTableFinish=[wood,paleOak];
  const furniture=[];
  for(const f of D.furniture){
   if(f.id==='incense'||f.id==='woodfish')continue;
   fixtureRoot=f.room==='scripture'?libraryRoot:interiorRoot;
   const [x,,z]=f.position,[fw,fh,fd]=f.size;
   if(f.type.includes('table')){
    if(f.type.endsWith('-low')){
     const top=mesh(lowTableTop,lowTableFinish,x,fh-.0225,z);
     top.scale.set(fw+.025,.081,fd+.025);
     top.name='Low table top '+f.id;
     const support=new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0,.044,0),new T.Vector3(-.17,.26,0),new T.Vector3(0,fh-.063,0)),9,.027,6,false);
     for(const edge of [-1,1]){
      const xx=x+edge*(fw/2-.10);
      box(.118,.055,fd-.11,oakEdge,xx,.029,z);
      box(.14,.065,fd-.09,wood,xx,fh-.063,z);
      for(let n=-3;n<=3;n++){
       const leg=mesh(support,wood,xx,0,z+n*(fd-.25)/7);leg.scale.x=edge;
      }
     }
    }else{
    box(fw,.07,fd,paleOak,x,fh-.035,z);box(fw+.035,.018,fd+.035,paleOak,x,fh+.009,z);
    for(const side of [-1,1]){
     box(fw-.12,.135,.087,oakEdge,x,fh-.135,z+side*(fd/2-.06));
     box(fw-.20,.019,.045,warmGold,x,fh-.162,z+side*(fd/2-.011));
     box(.065,.135,fd-.13,oakEdge,x+side*(fw/2-.055),fh-.135,z);
     for(const dz of[-fd/2+.12,fd/2-.12]){
      const xx=x+side*(fw/2-.12),zz=z+dz;
      cylinder(.077,.051,fh-.06,oakEdge,xx,(fh-.06)/2,zz,fixtureRoot,10);box(.15,.042,.15,paleOak,xx,.022,zz);
     }
    }
    }
    obstacle(x,z,fw/2,fd/2,f.id);cameraBox(fw,fh,fd,x,fh/2,z,f.id);
    if(f.type.includes('reading')){openBook(x,fh+.02,z);if(!f.type.endsWith('-low')){shelfVase(fixtureRoot,x+.19,fh+.02,z-.94,.49,blueCeramic);box(.27,.024,.20,ink,x+.15,fh+.032,z+.54);}}
    else{const service=teaSet(x,fh+.02,z,.78,fixtureRoot,!L.seats.some(s=>s.action==='tea'&&s.tableId===f.id));service.userData.tableId=f.id;}
   }else if(f.type==='scripture-display-console'){
    box(fw,.085,fd,wood,x,fh-.043,z);
    box(fw-.10,.115,fd-.09,oakEdge,x,fh-.140,z);
    for(const dx of [-fw/2+.15,fw/2-.15])for(const dz of [-fd/2+.12,fd/2-.12])box(.084,fh-.075,.087,wood,x+dx,(fh-.075)/2,z+dz);
    shelfVase(fixtureRoot,x-1.55,fh,z,.90,blueCeramic);shelfVase(fixtureRoot,x+1.50,fh,z,.78,mistCeramic);
    for(let i=0;i<3;i++)stitchedBook(x+.71,fh+i*.088,z+.02,true,.43,fixtureRoot);
    obstacle(x,z,fw/2,fd/2,f.id);cameraBox(fw,fh,fd,x,fh/2,z,f.id);
   }else if(f.type==='scripture-bookcase'){
    const alongX=fw>fd,span=alongX?fw:fd,depth=alongX?fd:fw;
    const group=new T.Group();group.name='Bogugu antiquarian shelves '+f.id;group.position.set(x,0,z);group.rotation.y=f.front==='-X'?-Math.PI/2:alongX?0:Math.PI/2;fixtureRoot.add(group);
    const bays=Math.ceil(span/2.35),bay=span/bays;
    const bookcase=f.style==='books',cabinet=f.style==='cabinet';
    box(span,fh,.075,warmIvory,0,fh/2,-depth/2+.039,group);
    const plinth=cabinet?.13:.28;
    box(span,plinth,depth,paleOak,0,plinth/2,0,group);
    for(let i=0;i<=bays;i++)box(.095,fh,depth,oakEdge,-span/2+i*bay,fh/2,0,group);
    for(let i=0;i<bays;i++){
     const mid=-span/2+(i+.5)*bay,split=mid+(i%2?.30:-.30);
     const heights=cabinet?[.17,.56]:bookcase?[.31,1.11,1.91,2.71,3.39]:i%2?[.31,1.06,2.13,3.10]:[.31,1.32,2.45,3.19];
     for(const [row,y] of heights.entries()){
      box(bay,.065,depth,paleOak,mid,y,0,group);
      box(bay-.08,.023,.037,warmGold,mid,y-.008,depth/2+.009,group);
      const smallCell=!bookcase&&!cabinet&&(i+row)%3!==1;
      if(smallCell){
       const partition=heights[row+1]??fh-.08;
       box(.076,partition-y-.06,depth*.86,oakEdge,split,(partition+y)/2,.02,group);
       const displayX=mid+(i%2?.68:-.68);
       shelfVase(group,displayX,y+.034,.06,.81+(row%2)*.22,[mistCeramic,ivoryCeramic,blueCeramic][(row+i)%3]);
       for(let k=0;k<3;k++)stitchedBook(mid+(i%2?-.27:.27)+k*.036,y+.037+k*.088,.02,true,.51,group);
      }else{
       if(!bookcase&&row<heights.length-1)shelfVase(group,mid+bay*.30,y+.034,0,cabinet?.44:.60,[mistCeramic,ivoryCeramic,blueCeramic][(row+i)%3]);
       const count=Math.floor((bay-(bookcase?.25:.75))/.184);
       for(let k=0;k<count;k++)stitchedBook(mid-bay/2+.18+k*.184,y+.035,depth*.085,false,depth*.73,group);
      }
     }
    }
    box(span+.05,.135,depth+.025,oakEdge,0,fh-.065,0,group);
    if(cabinet){shelfVase(group,-span*.31,fh,0,.64,mistCeramic);shelfVase(group,span*.25,fh,0,.54,blueCeramic);}
    obstacle(x,z,fw/2,fd/2,f.id);cameraBox(fw,fh,fd,x,fh/2,z,f.id);
   }else if(f.type==='tea-ceramic-cabinet'){
    solid(fw,fh,fd,wood,x,fh/2,z,f.id);for(let i=0;i<6;i++){const xx=x-fw/2+(i+.5)*fw/6;box(fw/6-.06,fh-.15,.035,redwood,xx,fh/2,z+fd/2+.015);sphere(.024,.024,.018,bronze,xx+.16,fh/2,z+fd/2+.045);}
    teaSet(x,fh+.03,z,1.4);sphere(.13,.22,.13,celadon,x+fw*.36,fh+.22,z);sphere(.4,.5,.25,mat(0x5b7253),x+fw*.36,fh+.66,z);
   }
   furniture.push({...f});
  }
  // A fixed low footrest follows every chair's facing. It is part of the same
  // reservable seat collider, so controlled seating can ignore it safely.
  const reedCushion=new T.LatheGeometry([[0,0],[.35,0],[.406,.023],[.427,.057],[.423,.122],[.395,.151],[.33,.16],[0,.16]].map(([r,y])=>new T.Vector2(r,y)),32);
  for(const seat of L.seats.filter(s=>s.room!=='garden')){
   fixtureRoot=seat.room==='scripture'?libraryRoot:interiorRoot;
   const [x,y,z]=seat.position,g=new T.Group();g.name='Activity seat '+seat.id;g.position.set(x,0,z);g.rotation.y=seat.yaw;fixtureRoot.add(g);
   let target;
   if(seat.seatHeight>.25){
    target=box(.72,.055,.65,libraryLinen,0,seat.seatHeight-.0275,0,g,false);
    box(.74,.095,.66,paleOak,0,seat.seatHeight-.101,0,g);
    for(const dx of[-.29,.29]){
     for(const dz of[-.24,.24])box(.077,seat.seatHeight-.07,.077,oakEdge,dx,(seat.seatHeight-.07)/2,dz,g);
     box(.063,.68,.071,oakEdge,dx,.68,-.356,g);
     box(.056,.043,.57,paleOak,dx,.696,-.075,g);
     box(.052,.23,.054,oakEdge,dx,.576,.172,g);
    }
    box(.648,.083,.096,paleOak,0,1.013,-.356,g);
    box(.55,.095,.033,libraryLinen,0,.84,-.357,g);
    for(const dx of [-.21,-.105,0,.105,.21])box(.025,.19,.028,oakEdge,dx,.828,-.37,g);
    box(.62,.055,.28,paleOak,0,.1525,.36,g);for(const dx of[-.25,.25])box(.075,.125,.075,oakEdge,dx,.0625,.36,g);
    // Footrest top=.18, dimensioned to the original short-legged character.
   }else if(seat.room==='scripture'){
    target=mesh(reedCushion,blindReed,0,0,0,g);
    for(const [r,y] of [[.401,.040],[.421,.073],[.416,.111],[.389,.142],[.341,.157],[.275,.161],[.194,.161],[.117,.161]])torus(r,.006,linen,0,y,0,g).rotation.x=Math.PI/2;
   }else{target=mesh(cushionGeo,cushionMat,0,.035,0,g);target.scale.set(.78,.9,.78);target.castShadow=false;}
   target.name='Clickable seat '+seat.id;target.userData.seatId=seat.id;target.userData.seatHeight=seat.seatHeight;interactables.push(target);
   obstacle(x,z,seat.seatHeight>.25?.37:.50,seat.seatHeight>.25?.33:.54,'Seat '+seat.id,{seatId:seat.id});
   cameraBox(seat.seatHeight>.25?.74:1.0,seat.seatHeight,seat.seatHeight>.25?.66:1.08,x,seat.seatHeight/2,z,'Seat '+seat.id);
   if(seat.action==='tea'){
    const table=D.furniture.find(f=>f.id===seat.tableId),c=Math.cos(seat.yaw),s=Math.sin(seat.yaw);
    const cup=new T.Group();cup.name=seat.id+' resting cup';cup.userData.cupForSeat=seat.id;cup.rotation.y=seat.yaw;fixtureRoot.add(cup);
    // The short floor chair uses a higher table than the old animation's
    // seatHeight+.28 rest pose. Keep the real cup on the actual finished top;
    // export that same target for the hand animation to reach and return it.
    const halfX=Math.abs(c)*.116+Math.abs(s)*.065,halfZ=Math.abs(s)*.116+Math.abs(c)*.065;
    const tx=table.position[0],tz=table.position[2],top=table.size[1]+.018;
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    cup.position.set(clamp(x+c*.185+s*.375,tx-table.size[0]/2+halfX+.012,tx+table.size[0]/2-halfX-.012),top,clamp(z-s*.185+c*.375,tz-table.size[2]/2+halfZ+.012,tz+table.size[2]/2-halfZ-.012));
    mesh(new T.CylinderGeometry(.065,.047,.105,20,1,true),celadon,0,.0525,0,cup);
    cylinder(.048,.048,.008,celadon,0,.006,0,cup,20);
    cylinder(.058,.058,.003,mat(0x896d3f),0,.094,0,cup,20);
    torus(.064,.006,celadon,0,.105,0,cup).rotation.x=Math.PI/2;
    torus(.032,.009,celadon,.075,.055,0,cup);
    const dx=cup.position.x-x,dz=cup.position.z-z;
    seatProps[seat.id]={cup,tableId:table.id,cupTarget:{x:c*dx-s*dz,y:top-(seat.actorRootY??0),z:s*dx+c*dz},tableTopY:(seat.room==='scripture'?L.library.y:floorY)+top};
   }
  }
  fixtureRoot=interiorRoot;
  // Soft local lighting retains gold separation; the large hall is not flooded
  // with dozens of per-object point lights.
  const ambient=new T.AmbientLight(0xf5dfbf,.59);scene.add(ambient);lights.push(ambient);
  const hemi=new T.HemisphereLight(0xe6e9df,0x856044,.75);scene.add(hemi);lights.push(hemi);
  const key=new T.DirectionalLight(0xffdfac,2.23);key.position.set(-7,13,14);key.target.position.set(0,6,-9);key.castShadow=true;key.userData.hallShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.5,far:65});key.shadow.normalBias=.025;interiorRoot.add(key,key.target);lights.push(key);
  const rim=new T.DirectionalLight(0xbfd5d0,.57);rim.position.set(15,17,-9);rim.target.position.set(0,7,-8);interiorRoot.add(rim,rim.target);lights.push(rim);
  architecture.setLight=(time,weather)=>{
   const night=time==='night', dusk=time==='sunset';
   floorGlow.value=night?1.22:dusk?.84:.38;
   floorEdge.value=dusk&&weather==='clear'?1:0;
   const rainy=weather==='rain';
   ambient.intensity=rainy?.29:night?.48:.5;
   hemi.intensity=rainy?.41:.66;
   hemi.color.set(night?0xc3cae7:rainy?0x9cbbce:dusk?0xeabca2:0xe6e9df);
   key.color.set(night?0xffcb83:dusk?0xffb36e:0xffdfac);
   key.intensity=(night?1.68:dusk?2.37:2.23)*(rainy?.39:weather==='clear'?.89:.77);
   rim.intensity=night?.34:rainy?.32:.57;
   for(const {lamp,power} of altarLamps)lamp.intensity=power*(night?1.2:dusk?1.08:1);
  };
  architecture.state.mainHallPendantsRemoved=true;
  architecture.state.sideRoomLanternsRemoved=true;
  architecture.state.centralDoorLanternRemoved=true;
  // Burning incense owns its smoke. An empty or extinguished burner is quiet.
  // Instance repeated architectural boxes by material after all interactive objects
  // are recorded. Book spines, seats and ritual props deliberately retain their tags.
  interiorRoot.updateMatrixWorld(true);
  const grouped=new Map();for(const o of batchBoxes){if(!grouped.has(o.material))grouped.set(o.material,[]);grouped.get(o.material).push(o);}
  const inverseRoot=interiorRoot.matrixWorld.clone().invert();
  for(const[material,objects]of grouped){if(objects.length<4)continue;const instanced=new T.InstancedMesh(unitBox,material,objects.length);instanced.name='Approved architectural details';instanced.castShadow=instanced.receiveShadow=true;for(let i=0;i<objects.length;i++){instanced.setMatrixAt(i,objects[i].matrixWorld.clone().premultiply(inverseRoot));objects[i].removeFromParent();}instanced.instanceMatrix.needsUpdate=true;interiorRoot.add(instanced);}
  // A click on any book instance opens the curated random reading collection.
  // Four cover batches keep hundreds of readable book spines inexpensive.
  const bookGroups=new Map();for(const o of bookBoxes){if(!bookGroups.has(o.material))bookGroups.set(o.material,[]);bookGroups.get(o.material).push(o);}
  for(const[material,objects]of bookGroups){const instanced=new T.InstancedMesh(unitBox,material,objects.length);instanced.name='Readable scripture volumes';instanced.userData.bookReadable=true;instanced.userData.volumeCount=objects.length;instanced.castShadow=instanced.receiveShadow=true;for(let i=0;i<objects.length;i++){instanced.setMatrixAt(i,objects[i].matrixWorld.clone().premultiply(inverseRoot));objects[i].removeFromParent();}instanced.instanceMatrix.needsUpdate=true;instanced.computeBoundingSphere();interiorRoot.add(instanced);interactables.push(instanced);}
  architecture.state.readableVolumes=bookBoxes.length;
  // Fixtures attach to the new continuous roof, never the retired source triangles.
  for(const z of beamStations)for(const x of[-10.4,0,10.4]){
   const supportY=architecture.shell.roofAt(x,z),beamTopY=16.4,h=supportY-beamTopY;
   if(h>0){const post=box(.26,h,.28,wood,x,(supportY+beamTopY)/2,z,interiorRoot,false);post.name='Measured roof-contact timber strut';post.userData.roofContact={x,z,supportY,beamTopY};}
  }
  // Keep three spatial batches so a side hall can still be culled separately.
  // Only fixed architectural boxes are combined; gameplay props stay separate.
  interiorRoot.updateMatrixWorld(true);
  const fixedGroups=new Map();
  for(const o of interiorRoot.children){
   if(!o.isMesh||o.isInstancedMesh||o.geometry!==unitBox||Array.isArray(o.material)||!/wall|ceiling|timber|jamb|lintel|fascia|substrate|stile|floor/i.test(o.name))continue;
   const region=o.position.x<-25?'scripture':o.position.x>25?'wealth':'hall',key=[region,o.material.uuid,o.castShadow,o.receiveShadow,o.layers.mask].join(':');
   if(!fixedGroups.has(key))fixedGroups.set(key,[]);fixedGroups.get(key).push(o);
  }
  let mergedParts=0,buildingBatches=0;
  for(const objects of fixedGroups.values()){
   if(objects.length<2)continue;const first=objects[0],batch=new T.InstancedMesh(unitBox,first.material,objects.length);
   batch.name='Static building batch '+buildingBatches++;batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.layers.mask=first.layers.mask;batch.userData.sourceNames=objects.map(o=>o.name);
   objects.forEach((o,i)=>{batch.setMatrixAt(i,o.matrixWorld.clone().premultiply(inverseRoot));o.layers.mask=0;o.userData.batchedSource=true;});
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();interiorRoot.add(batch);mergedParts+=objects.length;
  }
  architecture.state.staticBatching={mergedParts,batches:buildingBatches,regions:3,collision:'unchanged'};
  const trianglesFor=role=>architecture.shell.meshes.filter(m=>m.userData.role===role).reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
  Object.assign(architecture.state,{shellReady:true,shellVersion:architecture.shell.spec.id,wallReady:true,wallTriangles:trianglesFor('wall'),roofReady:true,roofTriangles:trianglesFor('roof'),perimeterReady:true,perimeterSolidParts:architecture.shell.prisms.length,retiredSourceSkins:true,ready:true});
  const roofReady=Promise.resolve(architecture.shell);
  architecture.decor=window.TempleDecor?.architecture(T,{interiorRoot,architecture});
  const updatePrints=window.TempleWallPrints?.create(T,interiorRoot,architecture.shell.spec,pavilions,architecture.entryFrame?.roomSideOuterHalfWidth);
  function update(time,dt,playerPosition,viewPosition=playerPosition,effects=1){
   architecture.millwork?.updateMotes?.(time,viewPosition,effects);
   updatePrints?.(playerPosition);treasures.update(time,viewPosition,effects);
   for(let i=0;i<flames.length;i++)flames[i].scale.y=1+Math.sin(time*4.7+i)*.09;
  }
  return {scene,interiorRoot,floorY,mats,prayerMatLift,obstacles,cameraObstacles,flames,smoke,lights,sideRooms,floorCoverage,statue,rituals,propAnchors,interactables,seats:L.seats,seatProps,furniture,architecture,roofReady,update};
 }};
 function addWealthTreasure(T,parent,room,wealth,beamBottom,obstacle,cameraBox){
  const root=new T.Group();
  root.name='Caishen treasure from screen pillars to throne';
  parent.add(root);
  let seed=68351;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const metal=(color,emissive,strength)=>new T.MeshStandardMaterial({
   color,metalness:.65,roughness:.30,emissive,emissiveIntensity:strength
  });
  const gold=metal(0xffbf42,0xff9418,.24),silver=metal(0xecedf2,0xc0c6eb,.15);
  const bronze=metal(0xc48938,0xce6b10,.14);
  const jade=new T.MeshStandardMaterial({color:0x37b887,metalness:.20,roughness:.28,emissive:0x1dcc8a,emissiveIntensity:.19});
  const pearl=new T.MeshStandardMaterial({color:0xffefcb,metalness:.24,roughness:.24,emissive:0xffdbb3,emissiveIntensity:.12});
  const gemColors=[0xff385e,0x53a9ff,0xaa66ff,0x36efad];
  const gems=gemColors.map(color=>new T.MeshStandardMaterial({
   color,roughness:.21,metalness:.30,emissive:color,emissiveIntensity:.27,flatShading:true
  }));
  const lacquer=new T.MeshStandardMaterial({color:0x64221c,roughness:.46});
  const silk=new T.MeshStandardMaterial({color:0x991b36,roughness:.82});
  const cube=new T.BoxGeometry(1,1,1);
  const bead=new T.SphereGeometry(1,10,7),gem=new T.IcosahedronGeometry(1,0);
  const bar=new T.CylinderGeometry(.78,1,1,4).rotateY(Math.PI/4);
  bar.translate(0,.5,0);
  const ingot=new T.LatheGeometry([
   [0,0],[.64,0],[.87,.12],[1,.42],[.96,.49],[.8,.36],[.48,.31],[0,.34]
  ].map(([r,y])=>new T.Vector2(r,y)),24);
  const ip=ingot.attributes.position;
  for(let i=0;i<ip.count;i++){
   const x=ip.getX(i),y=ip.getY(i);
   ip.setY(i,y+.38*x*x*Math.min(1,y/.37));
  }
  ingot.computeVertexNormals();
  const cashShape=new T.Shape();
  cashShape.absarc(0,0,1,0,Math.PI*2,false);
  const square=new T.Path();
  square.moveTo(-.28,-.28);square.lineTo(-.28,.28);square.lineTo(.28,.28);square.lineTo(.28,-.28);square.closePath();
  cashShape.holes.push(square);
  const cash=new T.ExtrudeGeometry(cashShape,{depth:.14,curveSegments:6,bevelEnabled:false}).rotateX(-Math.PI/2);
  const bracelet=new T.TorusGeometry(1,.16,6,24).rotateX(-Math.PI/2);
  const pendantShape=new T.Shape();
  pendantShape.moveTo(0,1);pendantShape.bezierCurveTo(.96,1,1.15,.16,.63,-.52);
  pendantShape.quadraticCurveTo(0,-1.14,-.63,-.52);pendantShape.bezierCurveTo(-1.15,.16,-.96,1,0,1);
  const eye=new T.Path();
  eye.absarc(0,.42,.18,0,Math.PI*2,true);pendantShape.holes.push(eye);
  const pendant=new T.ExtrudeGeometry(pendantShape,{depth:.12,curveSegments:7,bevelThickness:.045,bevelSize:.04,bevelSegments:1}).rotateX(-Math.PI/2);
  const ruyiPath=new T.CatmullRomCurve3([[0,0,-.90],[.14,0,-.48],[.19,0,.10],[-.03,0,.56],[-.20,0,.66]].map(v=>new T.Vector3(...v)));
  const ruyi=new T.TubeGeometry(ruyiPath,12,.12,7,false);
  const batches=new Map(),pose=new T.Object3D(),sparkles=[];
  function piece(name,geometry,material,x,y,z,sx,sy,sz,yaw=0,tilt=0,placement){
   const key=name+' '+material.id;
   if(!batches.has(key))batches.set(key,{name,geometry,material,matrices:[]});
   pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);pose.rotation.set(tilt,yaw,0);pose.updateMatrix();
   const matrix=pose.matrix.clone();
   if(placement)matrix.premultiply(placement);
   batches.get(key).matrices.push(matrix);
  }
  function shine(x,y,z,color,size){sparkles.push({x,y,z,color,size,phase:random()*Math.PI*2});}
  function treasure(kind,x,y,z,size,yaw,variant=0){
   items+=kind===3?4:1;
   switch(kind){
    case 0: case 1: {
     const finish=kind===0?gold:silver;
     piece(kind===0?'Gold sycee':'Silver sycee',ingot,finish,x,y,z,size,size,size*.56,yaw);
     piece('Sycee rounded centre',bead,finish,x,y+size*.37,z,size*.37,size*.19,size*.27,yaw);
     if(size>.27)shine(x,y+size*.71,z,kind===0?0xffc348:0xffebcb,size*.65);
     return size*.46;
    }
    case 2:
     piece('Stamped bullion',bar,variant%3===0?silver:gold,x,y,z,size,size*.41,size*.64,yaw);
     return size*.41;
    case 3:
     for(let i=0;i<4;i++)piece('Square-holed cash',cash,i===3?gold:bronze,x+i*.006,y+i*size*.15,z,size*.68,size,size*.68,yaw+i*.3);
     return size*.58;
    case 4:
     piece('Carved jade pendant',pendant,jade,x,y+.03,z,size*.62,size,size,yaw);
     piece('Pendant gold eyelet',bracelet,gold,x+Math.sin(yaw)*size*.42,y+.06,z+Math.cos(yaw)*size*.42,size*.13,size*.13,size*.13);
     shine(x,y+.18,z,0x62ffca,size*.78);
     return size*.20;
    case 5:
     piece('Jade bangle',bracelet,jade,x,y+size*.16,z,size,size,size,yaw);
     return size*.32;
    case 6:
     for(let i=0;i<15;i++){
      const angle=yaw+i*Math.PI*2/15,r=size*.72;
      piece('Pearl necklace',bead,pearl,x+Math.cos(angle)*r,y+size*.20,z+Math.sin(angle)*r*.69,size*.18,size*.18,size*.18);
     }
     shine(x,y+size*.3,z,0xffecd3,size*.62);
     return size*.33;
    default:
     piece('Faceted ruby sapphire amethyst emerald',gem,gems[variant%4],x,y+size*.58,z,size*.71,size*.66,size*.70,yaw);
     shine(x,y+size*1.06,z,gemColors[variant%4],size*1.13);
     return size*1.1;
   }
  }
  function casket(x,y,z,yaw){
   items++;
   const lidTilt=-.91;
   piece('Lacquer jewel chest',cube,lacquer,x,y+.19,z,.86,.38,.57,yaw);
   piece('Silk-lined chest',cube,silk,x,y+.383,z,.77,.029,.49,yaw);
   const lidX=x-Math.sin(yaw)*.43,lidZ=z-Math.cos(yaw)*.43;
   piece('Open gilt chest lid',cube,bronze,lidX,y+.59,lidZ,.89,.072,.54,yaw,lidTilt);
   piece('Chest jade clasp',bead,jade,x+Math.sin(yaw)*.30,y+.27,z+Math.cos(yaw)*.30,.105,.08,.045,yaw);
   for(let i=0;i<5;i++)treasure(i%2===0?7:6,x+(i-2)*.125,y+.40,z,.13,yaw,i);
  }
  const lights=[],counts={};
  const rear=room.bounds[2],centre=wealth.position[0],floor=-.012;
  const profiles=[
   {x:4.78,z:2.80,rx:1.94,rz:2.53,peak:4.24},
   {x:6.13,z:3.58,rx:2.50,rz:2.67,peak:3.88},
   {x:5.10,z:4.83,rx:2.25,rz:2.28,peak:3.28},
   {x:6.06,z:6.51,rx:2.10,rz:1.61,peak:1.43}
  ];
  const bounds={left:2.84,right:8.64,back:.22,front:8.15};
  function height(u,v,side){
   let y=0;
   for(const {x,z,rx,rz,peak} of profiles){
    const r=Math.hypot((u-x)/rx,(v-z)/rz);
    y=Math.max(y,peak*Math.pow(Math.max(0,1-r*r),1.58));
   }
   const roughness=.067*Math.sin(9*u+3*v+side)*Math.sin(11*v-2*u)+.037*Math.cos(17*u-14*v);
   return floor+y+roughness*Math.min(1,y*3);
  }
  const bulkMetal=metal(0xffffff,0xff8a19,.15);
  const earth=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,emissive:0xb96110,emissiveIntensity:.12,roughness:.75,metalness:.33});
  const bulkCoin=new T.CircleGeometry(1,7).rotateX(-Math.PI/2);
  const bulkNote=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const bulkGem=new T.OctahedronGeometry(1,0);
  const bulkBatches=[
   {name:'Loose gold and silver coins',geometry:bulkCoin,entries:[]},
   {name:'Small gold bars',geometry:bar,entries:[]},
   {name:'Loose gold foil notes',geometry:bulkNote,entries:[]},
   {name:'Small coloured jewels',geometry:bulkGem,entries:[]}
  ];
  const goldTints=[0xb27424,0xd8972d,0xeab142,0xffca55,0xffe299];
  const surfaceTints=[0x996024,0xb47b27,0xb88b34,0xd59c39,0xc98b2c];
  function mound(side){
   const surface=new T.PlaneGeometry(bounds.right-bounds.left,bounds.front-bounds.back,45,56).rotateX(-Math.PI/2);
   const vertices=surface.attributes.position,colors=[],tint=new T.Color();
   for(let i=0;i<vertices.count;i++){
    const u=vertices.getX(i)+(bounds.left+bounds.right)/2,v=vertices.getZ(i)+(bounds.back+bounds.front)/2;
    vertices.setXYZ(i,centre+side*u,height(u,v,side)-.009,rear+v);
    tint.set(surfaceTints[Math.floor(random()*surfaceTints.length)]);
    colors.push(tint.r,tint.g,tint.b);
   }
   if(side<0){
    const index=surface.index;
    for(let i=0;i<index.count;i+=3){const second=index.getX(i+1);index.setX(i+1,index.getX(i+2));index.setX(i+2,second);}
   }
   surface.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   surface.computeVertexNormals();
   const hill=new T.Mesh(surface,earth);
   hill.name='Supported gold mound '+side;hill.receiveShadow=true;root.add(hill);
   // Trace the mound's footprint in short strips so the side walkway follows its outline.
   const dz=.52;
   for(let v=bounds.back+dz/2;v<bounds.front;v+=dz){
    let left=Infinity,right=-Infinity,y=0;
    for(let u=bounds.left;u<=bounds.right;u+=.12){
     const h=Math.max(...[-dz/2,0,dz/2].map(d=>height(u,v+d,side)));
     if(h<.10)continue;
     left=Math.min(left,u);right=Math.max(right,u);y=Math.max(y,h);
    }
    if(right<=left)continue;
    const x=centre+side*(left+right)/2,z=rear+v,rx=(right-left)/2+.09;
    obstacle(x,z,rx,dz/2,'财神殿财宝堆');
    cameraBox(rx*2,y+.23,dz,x,(y+.23)/2,z,'Wealth treasure pile');
   }
  }
  function propTexture(width,height,draw){
   const canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   draw(canvas.getContext('2d'),width,height);
   const texture=new T.CanvasTexture(canvas);
   texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
   return texture;
  }
  function noteFace(foil){
   return new T.MeshStandardMaterial({
    roughness:foil?.38:.89,metalness:foil?.42:.02,
    map:propTexture(256,112,(ink,w,h)=>{
     ink.fillStyle=foil?'#eab345':'#b8c4a3';ink.fillRect(0,0,w,h);
     ink.strokeStyle=foil?'#91621d':'#536e4a';ink.lineWidth=3;ink.strokeRect(8,8,w-16,h-16);
     ink.lineWidth=1;ink.strokeRect(14,14,w-28,h-28);
     ink.fillStyle=foil?'#795117':'#304a36';ink.textAlign='center';
     ink.font='bold 22px Georgia';ink.fillText('100',40,42);ink.fillText('100',216,92);
     ink.font='bold 38px Georgia';ink.fillText('$',128,69);
     ink.font='bold 13px sans-serif';ink.fillText('USD',128,91);
     ink.strokeStyle=foil?'#ab7421':'#758d68';ink.beginPath();ink.ellipse(128,54,32,34,0,0,Math.PI*2);ink.stroke();
    })
   });
  }
  const usd=noteFace(false),foil=noteFace(true);
  const paperEdge=new T.MeshStandardMaterial({color:0xb9c6a6,roughness:.8});
  const band=new T.MeshStandardMaterial({color:0xecdbc9,roughness:.75});
  function bills(x,y,z,width,yaw,gilded,bundled){
   const thick=bundled?.092:.009,depth=width*.44;
   const type=gilded?'Gold foil US dollar notes':'US dollar bundles';
   piece(type,cube,gilded?gold:paperEdge,x,y+thick/2,z,width,thick,depth,yaw);
   piece(type+' face',bulkNote,gilded?foil:usd,x,y+thick+.001,z,width,1,depth,yaw);
   if(bundled)piece('US dollar bundle paper strap',cube,band,x,y+thick*.49,z,width*.17,thick+.007,depth+.008,yaw);
   if(gilded)shine(x,y+thick+.07,z,0xffd86b,.16);
   items++;
  }
  function bottleGeometry(profile){return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16);}
  const redWine=bottleGeometry([[0,0],[.10,0],[.119,.038],[.119,.43],[.108,.49],[.048,.59],[.044,.78],[.053,.80],[0,.80]]);
  const maotai=bottleGeometry([[0,0],[.108,0],[.129,.041],[.132,.39],[.127,.46],[.094,.52],[.059,.57],[.057,.68],[0,.68]]);
  const greenGlass=new T.MeshStandardMaterial({color:0x282319,roughness:.25,metalness:.28});
  const porcelain=new T.MeshStandardMaterial({color:0xfff0d6,roughness:.32});
  const redSeal=new T.MeshStandardMaterial({color:0x9b1526,roughness:.34});
  const labelPlane=new T.PlaneGeometry(1,1);
  const wineLabelShape=new T.CylinderGeometry(.121,.121,.244,12,1,true,-.99,1.98);
  const moutaiLabelShape=new T.CylinderGeometry(.134,.134,.232,12,1,true,-.91,1.82);
  const bottleCap=new T.CylinderGeometry(.94,1,1,12).translate(0,.5,0);
  function bottleLabel(chinese){
   return new T.MeshStandardMaterial({roughness:.76,side:T.DoubleSide,map:propTexture(128,144,(ink,w,h)=>{
    ink.fillStyle='#f3e7c8';ink.fillRect(0,0,w,h);ink.strokeStyle=chinese?'#ae2427':'#623c37';
    ink.lineWidth=4;ink.strokeRect(4,4,w-8,h-8);
    ink.fillStyle=chinese?'#a21b21':'#6b2431';ink.textAlign='center';
    if(chinese){
     ink.fillRect(12,13,104,20);
     ink.font='bold 24px sans-serif';ink.fillText('贵州茅台',64,71);
     ink.font='bold 17px Georgia';ink.fillText('MOUTAI',64,104);
    }else{
     ink.font='bold 28px Georgia';ink.fillText('RED',64,58);ink.fillText('WINE',64,89);
     ink.font='14px sans-serif';ink.fillText('红葡萄酒',64,116);
    }
   })});
  }
  const wineLabel=bottleLabel(false),moutaiLabel=bottleLabel(true);
  function bottle(x,y,z,scale,yaw,tilt,chinese){
   const placement=new T.Matrix4().compose(new T.Vector3(x,y,z),
    new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ')),new T.Vector3(scale,scale,scale));
   const type=chinese?'Moutai display bottles':'Red wine display bottles';
   piece(type,chinese?maotai:redWine,chinese?porcelain:greenGlass,0,0,0,1,1,1,0,0,placement);
   const capWidth=chinese?.075:.062;
   piece(type+' cap',bottleCap,redSeal,0,chinese?.64:.73,0,capWidth,.096,capWidth,0,0,placement);
   piece(type+' label',chinese?moutaiLabelShape:wineLabelShape,chinese?moutaiLabel:wineLabel,0,.29,0,1,1,1,0,0,placement);
   if(chinese)piece('Moutai red ribbon',labelPlane,redSeal,.047,.56,.075,.059,.17,1,0,.15,placement);
   items++;
  }
  let items=0;
  for(const side of [-1,1]){
   mound(side);
   // Larger, recognisable objects sit across the crests and on the approach face.
   const tops=[0,2,0,4,0,7,3,0,2,5,0,1,2,6,0,8];
   for(let row=0;row<14;row++)for(let col=0;col<9;col++){
    const u=3.08+col*.65+random()*.35,v=.57+row*.50+random()*.28;
    const level=height(u,v,side);
    if(level<.10)continue;
    const x=centre+side*u,z=rear+v,y=level-.032;
    const size=.22+random()*.30,yaw=random()*Math.PI*2;
    treasure(tops[(row*7+col*3)%tops.length],x,y,z,size,yaw,Math.floor(random()*16));
    if((row+col)%4===0)bills(x+side*.19,y+.06,z+.13,.31+random()*.15,yaw,true,false);
   }
   const chestX=centre+side*4.44,chestZ=rear+6.86;
   const chestY=Math.max(floor,height(4.44,6.86,side)-.095);
   casket(chestX,chestY,chestZ,side*.22);
   obstacle(chestX,chestZ,.53,.73,'财神殿珠宝匣');
   cameraBox(1.06,chestY+.87,1.46,chestX,(chestY+.87)/2,chestZ,'Wealth jewel chest');
   const dx=centre+side*4.59,dz=rear+7.75,yaw=side*.65;
   const ruyiY=Math.max(floor,height(4.59,7.75,side));
   piece('Jade ruyi',ruyi,jade,dx,ruyiY+.052,dz,.63,.50,.63,yaw);
   piece('Gilt ruyi head',bead,gold,dx+(Math.sin(yaw)*.59-Math.cos(yaw)*.19)*.63,ruyiY+.063,dz+(Math.cos(yaw)*.59+Math.sin(yaw)*.19)*.63,.19,.081,.14,yaw);
   items++;
   // Spill bottle clusters and bundles down the lower slope with their faces visible from the aisle.
   const bottleOffsets=[[5.85,7.03,.96,-.13,.23],[6.15,7.39,1.07,.10,-.44],
    [6.46,7.62,.91,-.29,.19],[7.22,7.44,1.22,.40,-.72],[7.51,7.00,1.10,-.18,.31]];
   for(const [i,[u,v,scale,yaw,tilt]] of bottleOffsets.entries()){
    const x=centre+side*u,z=rear+v,y=Math.max(floor,height(u,v,side)-.07);
    bottle(x,y,z,scale,yaw*side,tilt,i%2===0);
    const reach=.13+Math.abs(Math.sin(tilt))*.69*scale,top=y+.83*scale;
    obstacle(x,z,.15,reach,'财神殿财宝堆中的酒');
    cameraBox(.30,top,reach*2,x,top/2,z,'Bottle among treasure');
   }
   const noteOffsets=[[5.22,7.19],[5.52,7.51],[5.98,7.75],[6.45,7.93],[6.90,7.81],
    [7.08,7.53],[7.55,7.40],[7.59,6.73],[6.82,6.94],[5.46,6.85]];
   for(const [i,[u,v]] of noteOffsets.entries()){
    const x=centre+side*u,z=rear+v,y=Math.max(floor,height(u,v,side)-.012);
    const yaw=side*((random()-.5)*1.9);
    bills(x,y,z,.29+random()*.13,yaw,i%3===0,true);
    if(i%2===0)bills(x+side*.023,y+.092,z+.021,.30,yaw+side*.39,i%3!==0,true);
   }
   lights.push({x:centre+side*5.28,z:rear+6.0});
  }
  // Count one complete ingot, necklace, note bundle or bottle as one object.
  // Version 82 contained 688 such objects, including each individual cash coin.
  const target=688*50,detailCount=items;
  for(const side of [-1,1]){
   const count=(target-detailCount)>>1;
   const end=items+count+(side===1?(target-detailCount)%2:0);
   while(items<end){
    const u=bounds.left+random()*(bounds.right-bounds.left),v=bounds.back+random()*(bounds.front-bounds.back);
    const y=height(u,v,side);
    if(y<floor+.025)continue;
    const kindRoll=random(),kind=kindRoll<.72?0:kindRoll<.86?1:kindRoll<.955?2:3;
    const size=.048+random()*.057,yaw=random()*Math.PI*2;
    const baseY=Math.max(floor+.002,y-.006),hx=centre+side*u,z=rear+v;
    const slant=Math.atan2(height(u,v+.045,side)-height(u,v-.045,side),.09);
    const tilt=(random()-.5)*.65-slant;
    const scale=[[size,1,size],[size*1.18,size*.51,size*.67],[size*2.26,1,size],[size*.62,size*.53,size*.54]][kind];
    pose.position.set(hx,baseY+([.009,0,.021,size*.38][kind])+random()*.019,z);
    pose.scale.set(...scale);pose.rotation.set(tilt,yaw,(random()-.5)*.40,'YXZ');pose.updateMatrix();
    const value=kind===3?gemColors[Math.floor(random()*4)]:kind===0&&random()<.043?0xb9b5a0:goldTints[Math.floor(random()*goldTints.length)];
    bulkBatches[kind].entries.push([pose.matrix.clone(),value]);
    items++;
    if(items%161===0)shine(hx,baseY+.082,z,kind===3?value:0xffcf62,.10+random()*.13);
   }
  }
  pose.rotation.order='XYZ';
  for(const {name,geometry,entries} of bulkBatches){
   const batch=new T.InstancedMesh(geometry,bulkMetal,entries.length),color=new T.Color();
   batch.name=name;batch.receiveShadow=true;
   entries.forEach(([matrix,tint],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color.set(tint));});
   batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;batch.computeBoundingSphere();
   counts[name]=entries.length;root.add(batch);
  }
  let pieces=items-detailCount;
  for(const {name,geometry,material,matrices} of batches.values()){
   const batch=new T.InstancedMesh(geometry,material,matrices.length);
   batch.name=name;batch.receiveShadow=true;
   matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
   root.add(batch);
   pieces+=matrices.length;counts[name]=(counts[name]??0)+matrices.length;
  }

  // One depth-tested billboard batch puts color and glints on the treasure itself.
  const geometry=new T.PlaneGeometry(2,2);
  const clock={value:0};
  const glintMat=new T.ShaderMaterial({
   uniforms:{time:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
   vertexShader:`
    attribute vec3 hue; attribute float phase; attribute float size;
    varying vec2 point; varying vec3 tint; varying float flicker;
    uniform float time;
    void main(){
     point=position.xy; tint=hue;
     flicker=pow(0.5+0.5*sin(time*1.9+phase),9.0);
     vec4 center=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);
     center.xy+=position.xy*size*(0.78+0.22*flicker);
     gl_Position=projectionMatrix*center;
    }`,
   fragmentShader:`
    varying vec2 point; varying vec3 tint; varying float flicker;
    void main(){
     vec2 p=abs(point);
     float halo=exp(-dot(p,p)*12.0)*0.28;
     float ray=max(exp(-p.x*95.0-p.y*4.4),exp(-p.y*95.0-p.x*4.4));
     float edge=1.0-smoothstep(0.55,1.0,max(p.x,p.y));
     vec3 light=mix(tint,vec3(1.0,0.95,0.82),ray*0.6);
     gl_FragColor=vec4(light,edge*(halo*(0.20+0.70*flicker)+ray*0.72*flicker));
    }`
  });
  const shimmer=new T.InstancedMesh(geometry,glintMat,sparkles.length);
  shimmer.name='Warm gold and jewel-coloured glints';
  shimmer.renderOrder=3;
  const colors=[],phases=[],sizes=[],color=new T.Color(),matrix=new T.Matrix4();
  sparkles.forEach(({x,y,z,color:hue,size,phase},i)=>{
   shimmer.setMatrixAt(i,matrix.makeTranslation(x,y,z));
   color.set(hue);colors.push(color.r,color.g,color.b);phases.push(phase);sizes.push(size);
  });
  geometry.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(colors),3));
  geometry.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(phases),1));
  geometry.setAttribute('size',new T.InstancedBufferAttribute(new Float32Array(sizes),1));
  shimmer.instanceMatrix.needsUpdate=true;shimmer.computeBoundingSphere();root.add(shimmer);
  const rain=addTreasureRain(T,root,{centre,rear,beamBottom,height,ingot,cash,bulkNote,gold,foil,usd});
  return {lights,state:{items,pieces,counts,glints:sparkles.length,drawCalls:batches.size+bulkBatches.length+3,rain:rain.state},
   update(time,viewer,effects){clock.value=time;rain.update(time,viewer,effects);}};
 }

 function addTreasureRain(T,root,{centre,rear,beamBottom,height,ingot,cash,bulkNote,gold,foil,usd}){
  const {lerp,smoothstep}=T.MathUtils;
  const top=beamBottom-.42;
  const pose=new T.Object3D(),tint=new T.Color();
  let seed=97181;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const goldMetal=gold.clone();
  goldMetal.emissiveIntensity=.42;
  const goldPaper=foil.clone(),greenPaper=usd.clone();
  for(const material of [goldPaper,greenPaper]){
   material.side=T.DoubleSide;
   material.emissive.copy(material.color).multiplyScalar(.37);
   material.emissiveMap=material.map;
  }
  const styles=[
   {name:'Gold sycees',mesh:ingot,material:goldMetal,count:30,size:.12,variation:.10,shape:[1,1,.59]},
   {name:'Gold cash coins',mesh:cash,material:goldMetal,count:56,size:.07,variation:.08,shape:[1,1,1]},
   {name:'Gold notes',mesh:bulkNote,material:goldPaper,count:30,size:.24,variation:.15,shape:[1,1,.45],paper:true},
   {name:'Paper bills',mesh:bulkNote,material:greenPaper,count:18,size:.23,variation:.15,shape:[1,1,.45],paper:true}
  ];
  const holder=new T.Group();
  holder.name='Continuous treasure rain';
  holder.visible=false;
  root.add(holder);
  const batches=styles.map(style=>{
   const batch=new T.InstancedMesh(style.mesh,style.material,style.count);
   batch.name='Falling '+style.name;
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
   // The whole effect is already culled by distance. Instance centres move.
   batch.frustumCulled=false;
   holder.add(batch);
   const paths=Array.from({length:style.count},(_,i)=>{
    const side=i%2===0?-1:1;
    const u=4.62+random()*1.52,v=3.35+random()*.65;
    const endU=lerp(u,6.45+random()*.88,.72),endV=v+1.53+random()*1.50;
    const startU=u+(random()-.5)*.82,startV=v+(random()-.5)*.70;
    const fall=(style.paper?1.37:.70)+random()*(style.paper?1.0:.51);
    const slide=(style.paper?1.47:1.07)+random()*.95;
    const period=fall+slide+.10+random()*.40;
    const size=style.size+random()*style.variation;
    const yaw=random()*Math.PI*2,spin=(random()-.5)*7.2;
    const offset=period*((i*.61803398875+random()*.056)%1);
    const y=height(u,v,side)+.16+size*.2,spawnY=top-.05-random()*.37;
    if(!style.paper)batch.setColorAt(i,tint.set([0xffc04a,0xffd478,0xffe2a1][i%3]));
    return {side,u,v,endU,endV,startU,startV,fall,slide,period,size,y,yaw,spin,offset,spawnY};
   });
   return {style,batch,paths};
  });
  const state={active:0,maxInstances:styles.reduce((sum,style)=>sum+style.count,0),drawCalls:styles.length};
  function update(time,viewer,effects){
   holder.visible=!!viewer&&Math.hypot(viewer.x-centre,viewer.z-(rear+4.2))<27;
   state.active=0;
   if(!holder.visible)return;
   const quality=T.MathUtils.clamp(effects,.45,1);
   for(const {style,batch,paths} of batches){
    batch.count=2*Math.max(1,Math.floor(paths.length*quality/2));
    state.active+=batch.count;
    for(let i=0;i<batch.count;i++){
     const p=paths[i],age=(time+p.offset)%p.period;
     const descent=Math.min(1,age/p.fall),flow=T.MathUtils.clamp((age-p.fall)/p.slide,0,1);
     const flutter=Math.sin(Math.PI*descent)*(style.paper?.38:.08);
     const drift=Math.sin(age*7+p.yaw)*flutter;
     const run=flow*(1.32-.32*flow);
     const u=lerp(p.startU,p.u,descent)+drift+(p.endU-p.u)*run;
     const v=lerp(p.startV,p.v,descent)+drift*.53+(p.endV-p.v)*run;
     const fallProgress=style.paper?descent*(.87+.13*descent):descent*(.22+.78*descent);
     const bounce=Math.abs(Math.sin(flow*Math.PI*3))*Math.pow(1-flow,4)*(style.paper?.12:.31);
     const y=age<p.fall?lerp(p.spawnY,p.y,fallProgress):
      height(u,v,p.side)+.16+p.size*.2+bounce;
     const scale=Math.max(.0001,p.size*smoothstep(age,0,.17)*(1-smoothstep(flow,.81,1)));
     const tilt=(1-flow)*(style.paper?Math.sin(age*6.1+p.yaw)*.95:Math.sin(descent*5.4+p.yaw)*1.05);
     pose.position.set(centre+p.side*u,y,rear+v);
     pose.rotation.set(tilt,p.yaw+age*p.spin,Math.sin(age*5.3+p.yaw)*(1-flow)*.8,'YXZ');
     pose.scale.set(scale*style.shape[0],scale*style.shape[1],scale*style.shape[2]);
     pose.updateMatrix();batch.setMatrixAt(i,pose.matrix);
    }
    batch.instanceMatrix.needsUpdate=true;
   }
  }
  return {state,update};
 }
})();
;
(function(){'use strict';
  // Authored 3D plants, rooted in the existing terrain. No extra ground sheets.
  // The library is the west pavilion at (-44,14.4); its rear faces negative Z.
  const layout={version:'sunflower-library-rear-2',anchor:'scripture',centre:[-51,-22],radii:[20,22],spacing:.8,rearLimitZ:-1.4,pathHalfWidth:2.65};
  const pathX=z=>-46+3.3*Math.sin((z+1.4)*.085);
  const pathContains=(x,z)=>z>=-46&&z<=2&&Math.abs(x-pathX(z))<layout.pathHalfWidth;
  const hash=(x,z,k)=>{const v=Math.sin(x*127.1+z*311.7+k*73.9)*43758.5453;return v-Math.floor(v);};
  function placements(N){
    const plants=[];
    for(let row=0;row<58;row++)for(let column=0;column<53;column++){
      const x=-72+(column+(row%2)*.5)*layout.spacing+(hash(column,row,1)-.5)*.56,z=-45+row*layout.spacing+(hash(column,row,2)-.5)*.56;
      if(N.islandPathBlend?.(x,z)>.01)continue;
      const edge=Math.hypot((x-layout.centre[0])/layout.radii[0],(z-layout.centre[1])/layout.radii[1]);
      const outline=1+.035*Math.sin(x*.31)+.025*Math.sin(z*.39);
      if(edge>outline||z>layout.rearLimitZ||x> -30.5||Math.abs(x-pathX(z))<layout.pathHalfWidth)continue;
      if(edge>.91&&hash(column,row,7)<(edge-.91)*2.2)continue;
      const y=N.islandHeight(x,z);if(!Number.isFinite(y)||!N.templeCanStand(x,z))continue;
      if(N.islandTrees.some(t=>Math.hypot(x-t.x,z-t.z)<2.6))continue;
      // A low border opens the view; taller blooms form the middle of the field.
      const border=Math.min(1,Math.max(0,(outline-edge)*5));
      const scale=.65+hash(column,row,3)*.27+border*.18;
      plants.push({x,y:y-.003,z,scale,yaw:Math.PI+.24+(hash(column,row,4)-.5)*1.2,tone:hash(column,row,5)});
    }
    return plants;
  }
  function create(T,N,parent){
    const root=new T.Group();root.name='Golden sunflower clearing';parent.add(root);
    const time={value:0},plants=placements(N),dummy=new T.Object3D();
    function buildParts(distant){
    const make=()=>({p:[],c:[],uv:[]}),green=make(),gold=make(),seeds=make();
    const colour=hex=>new T.Color(hex),leafDark=colour(0x304e24),leafLight=colour(0x5e7c30),petalDark=colour(0xd58a09),petalLight=colour(0xffc52d),heart=colour(0x68401b);
    const triangle=(b,a,c,d,ca,cb=ca,cc=ca,uvs)=>{b.p.push(...a,...c,...d);for(const k of[ca,cb,cc])b.c.push(k.r,k.g,k.b);b.uv.push(...(uvs||[0,0,1,0,.5,1]));};
    function tube(points,radius){
      const sides=distant?3:6;
      for(let j=0;j<points.length-1;j++)for(let k=0;k<sides;k++){
        const a=k*Math.PI*2/sides,b=(k+1)*Math.PI*2/sides,r0=radius*(1-j*.12),r1=radius*(1-(j+1)*.12);
        const q=(p,r,t)=>[p[0]+Math.cos(t)*r,p[1],p[2]+Math.sin(t)*r];
        const p0=q(points[j],r0,a),p1=q(points[j],r0,b),p2=q(points[j+1],r1,b),p3=q(points[j+1],r1,a);
        triangle(green,p0,p1,p2,leafDark,leafLight,leafLight);triangle(green,p0,p2,p3,leafDark,leafLight,leafDark);
      }
    }
    tube([[0,0,0],[.012,.48,-.018],[.024,1.03,.006],[0,1.51,.035]],.026);
    // Folded, pointed leaves with a raised central vein and separate petioles.
    for(let leaf=0;leaf<4;leaf++){
      const angle=leaf*2.4+.4,h=.32+leaf*.24,len=.57-(leaf%2)*.065;
      const start=[.012,h,0],neck=[Math.sin(angle)*.12,h+.045,Math.cos(angle)*.12];tube([start,neck],.012);
      const point=(t,w)=>{const breadth=Math.pow(Math.sin(Math.PI*t),.8)*.21*w;return[neck[0]+Math.sin(angle)*len*t+Math.cos(angle)*breadth,neck[1]+.19*Math.sin(t*2.3)-.13*t+Math.abs(w)*-.045*Math.sin(Math.PI*t),neck[2]+Math.cos(angle)*len*t-Math.sin(angle)*breadth];};
      const steps=distant?2:4,across=distant?1:2;
      for(let s=0;s<steps;s++)for(let side=0;side<across;side++){
        const t0=s/steps,t1=(s+1)/steps,w0=side*2/across-1,w1=(side+1)*2/across-1;
        const a=point(t0,w0),b=point(t0,w1),c=point(t1,w1),d=point(t1,w0);
        triangle(green,a,b,c,leafDark,leafLight,leafLight);triangle(green,a,c,d,leafDark,leafLight,leafDark);
      }
    }
    const headY=1.52,headZ=.045;
    // Two staggered whorls. Curved 3D petal ribbons have no overlapping flat faces.
    for(let layer=0;layer<(distant?1:2);layer++)for(let petal=0;petal<18;petal++){
      const angle=(petal+layer*.5)*Math.PI/9,reach=.29+Math.sin(petal*4.7)*.022-layer*.04;
      const petalPoint=(t,w)=>{const r=.155+reach*t,width=Math.pow(Math.sin(Math.PI*t),.75)*(.061-layer*.006)*w;return[Math.cos(angle)*r-Math.sin(angle)*width,headY+Math.sin(angle)*r,headZ-layer*.032+.065*Math.sin(t*Math.PI)-.073*t*t-Math.abs(w)*.025*Math.sin(Math.PI*t)];};
      const steps=distant?2:3,across=distant?1:2;
      for(let s=0;s<steps;s++)for(let side=0;side<across;side++){
        const t0=s/steps,t1=(s+1)/steps,w0=side*2/across-1,w1=(side+1)*2/across-1;
        const a=petalPoint(t0,w0),b=petalPoint(t0,w1),c=petalPoint(t1,w1),d=petalPoint(t1,w0);
        const warm=petalDark.clone().lerp(petalLight,.36+.6*t1);
        triangle(gold,a,c,b,warm,petalLight,warm);triangle(gold,a,d,c,warm,warm,petalLight);
      }
    }
    // Domed seed head and a green rear calyx: readable from both sides of the path.
    const diskSides=distant?10:28;
    for(let i=0;i<diskSides;i++){
      const a=i*Math.PI*2/diskSides,b=(i+1)*Math.PI*2/diskSides;
      const front=(r,t)=>[Math.cos(t)*r,headY+Math.sin(t)*r,headZ+.027+.055*(1-(r/.202)**2)];
      const uv=p=>[p[0]/.404+.5,(p[1]-headY)/.404+.5];
      const p0=front(0,0),p1=front(.102,a),p2=front(.102,b),p3=front(.202,a),p4=front(.202,b);
      for(const tri of[[p0,p1,p2],[p1,p3,p4],[p1,p4,p2]])triangle(seeds,...tri,heart,heart,heart,tri.flatMap(uv));
      triangle(green,[0,headY,headZ-.06],[Math.cos(b)*.205,headY+Math.sin(b)*.205,headZ-.018],[Math.cos(a)*.205,headY+Math.sin(a)*.205,headZ-.018],leafDark);
    }
    function geometry(b){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.computeVertexNormals();
      // Share surface normals across ribbon triangles while retaining vertex colour.
      const p=g.attributes.position,n=g.attributes.normal,sums=new Map(),keys=[];
      for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',');keys.push(key);if(!sums.has(key))sums.set(key,new T.Vector3());sums.get(key).add(new T.Vector3().fromBufferAttribute(n,i));}
      for(const normal of sums.values())normal.normalize();for(let i=0;i<n.count;i++){const v=sums.get(keys[i]);n.setXYZ(i,v.x,v.y,v.z);}
      g.computeBoundingSphere();return g;
    }
    return [geometry(green),geometry(gold),geometry(seeds)];
    }
    const nearParts=buildParts(false),farParts=buildParts(true),lodBatches=[];
    const windCode='vec3 flowerBase=instanceMatrix[3].xyz;float flowerBend=position.y*position.y;transformed.x+=sin(sunflowerTime*.85+flowerBase.x*.17+flowerBase.z*.11)*flowerBend*.035;transformed.z+=cos(sunflowerTime*.67+flowerBase.z*.19)*flowerBend*.018;';
    function wind(material,seedDetail=false){
      material.onBeforeCompile=s=>{s.uniforms.sunflowerTime=time;s.vertexShader='uniform float sunflowerTime;\n'+(seedDetail?'varying vec2 sunflowerUV;\n':'')+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+windCode+(seedDetail?'\nsunflowerUV=uv;':''));
        if(seedDetail){s.fragmentShader='varying vec2 sunflowerUV;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 cell=sunflowerUV*39.;cell.x+=mod(floor(cell.y),2.)*.5;float seedSpot=1.-smoothstep(.15,.49,length(fract(cell)-.5));float fleck=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb*=.68+seedSpot*(.65+fleck*.6);');}};
      material.customProgramCacheKey=()=>seedDetail?'sunflower-seeds-1':'sunflower-wind-1';return material;
    }
    const parts=[{name:'leaves and stems',geometry:nearParts[0],far:farParts[0],material:wind(new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}))},{name:'golden petals',geometry:nearParts[1],far:farParts[1],material:wind(new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide}))},{name:'seed heads',geometry:nearParts[2],far:farParts[2],material:wind(new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),true)}];
    const depth=wind(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}));
    let drawCalls=0;
    for(let band=0;band<4;band++){
      const bandPlants=plants.filter(p=>Math.min(3,Math.max(0,Math.floor((p.x+72)/10.5)))===band);if(!bandPlants.length)continue;
      for(const part of parts){
        const mesh=new T.InstancedMesh(part.geometry,part.material,bandPlants.length);mesh.name='Sunflowers '+part.name+' '+band;mesh.layers.set(1);mesh.castShadow=part.name!=='leaves and stems';mesh.receiveShadow=true;mesh.customDepthMaterial=depth;mesh.userData.sunflowerBand=band;root.add(mesh);lodBatches.push({mesh,near:part.geometry,far:part.far});drawCalls++;
        bandPlants.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);const tint=new T.Color().setRGB(1,.93+p.tone*.07,.78+p.tone*.18);mesh.setColorAt(i,tint);});
        mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.boundingBox.expandByScalar(.16);mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.16;
      }
    }
    const trianglesPerPlant=parts.reduce((n,p)=>n+p.geometry.attributes.position.count/3,0);
    const state={ready:true,version:layout.version,plants:plants.length,drawCalls,triangles:trianglesPerPlant*plants.length,region:'scripture-pavilion-rear',pathClearWidth:3.1,groundInset:.003,wind:true,geometry:'curved-3d-petals-domed-seeds-and-folded-leaves'};
    root.userData.sunflowerState=state;
    return{root,plants,state,lodBatches,update:t=>{time.value=t;}};
  }
  window.TempleSunflowers={create,placements,layout,pathX,pathContains};
})();
;
(function(){'use strict';
 const layout={centre:[48,-21],radii:[25,20],spacing:.82,treeClearance:6.2,pathClearance:2.2,path:[[58,1],[58,-12],[44,-12]]};
 const hash=(x,z,k)=>{const v=Math.sin(x*127.1+z*311.7+k*73.9)*43758.5453;return v-Math.floor(v);};
 function pathDistance(x,z){let best=Infinity;for(let i=1;i<layout.path.length;i++){const a=layout.path[i-1],b=layout.path[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return best;}
 function placements(N){const plants=[],tree=N.templeSceneLayout.props.wishingTree.position;
  for(let row=0;row<49;row++)for(let col=0;col<62;col++){
   const x=23+col*layout.spacing+(hash(col,row,1)-.5)*.45,z=-41+row*layout.spacing+(hash(col,row,2)-.5)*.45;
   if(N.islandPathBlend?.(x,z)>.01)continue;
   const edge=Math.hypot((x-48)/25,(z+21)/20);
   if(edge>1+.025*Math.sin(z*.6)||z> -2||Math.hypot(x-tree[0],z-tree[2])<layout.treeClearance||pathDistance(x,z)<layout.pathClearance)continue;
   // Leave a low grassy clearing along each dog's full out-and-back route.
   if(Math.hypot(x-35.8,z+11)<2.42||Math.hypot(x-52.30,z+14.95)<2.23)continue;
   if(!N.templeCanStand(x,z)||N.islandTrees.some(t=>Math.hypot(x-t.x,z-t.z)<2.8))continue;
   const y=N.islandHeight(x,z);if(!Number.isFinite(y))continue;
   const kind=hash(col,row,3)<.58?'lavender':'tulip';
   plants.push({x,y:y-.006,z,kind,tone:hash(col,row,4),scale:.72+hash(col,row,5)*.3,yaw:hash(col,row,6)*Math.PI*2});
  }return plants;
 }
 function create(T,N,parent){const root=new T.Group();root.name='Wishing tree lavender and tulip meadow';parent.add(root);const plants=placements(N),time={value:0},dummy=new T.Object3D();
  const green=new T.Color(0x3c6841),leaf=new T.Color(0x6c8e57),purple=new T.Color(0x7951a8),lightPurple=new T.Color(0xb390d1);
  function shape(kind,distant){const p=[],c=[];const tri=(a,b,d,tint)=>{p.push(...a,...b,...d);for(let i=0;i<3;i++)c.push(tint.r,tint.g,tint.b);};
   const tube=(x,z,h,r)=>{const sides=distant?3:6;for(let i=0;i<sides;i++){const a=i*Math.PI*2/sides,b=(i+1)*Math.PI*2/sides,A=[x+Math.cos(a)*r,0,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,0,z+Math.sin(b)*r],C=[B[0],h,B[2]],D=[A[0],h,A[2]];tri(A,B,C,green);tri(A,C,D,green);}};
   const leaves=(x,z,h,angle,len,width)=>{const point=(t,w)=>[x+Math.sin(angle)*len*t+Math.cos(angle)*Math.sin(t*Math.PI)*width*w,h+.35*Math.sin(t*2.3)-.16*t,z+Math.cos(angle)*len*t-Math.sin(angle)*Math.sin(t*Math.PI)*width*w];const steps=distant?2:4,across=distant?1:2;for(let j=0;j<steps;j++)for(let s=0;s<across;s++){const t0=j/steps,t1=(j+1)/steps,w0=s*2/across-1,w1=(s+1)*2/across-1,a=point(t0,w0),b=point(t0,w1),cc=point(t1,w1),d=point(t1,w0);tri(a,b,cc,leaf);tri(a,cc,d,green);}};
   if(kind==='lavender')for(let stem=0;stem<5;stem++){
    const angle=stem*2.4,x=Math.sin(angle)*.15,z=Math.cos(angle)*.15,h=.60+(stem%3)*.10;tube(x,z,h,.012);leaves(x,z,.18,angle,.25,.025);
    const rings=distant?3:7,sides=distant?4:6;
    for(let ring=0;ring<rings;ring++)for(let side=0;side<sides;side++){
     const point=(r,k)=>{const radius=(.055+.012*(r%2))*Math.sin((r+1)/9*Math.PI),a=k*Math.PI*2/sides;return[x+Math.cos(a)*radius,h-.03+r*.036,z+Math.sin(a)*radius];};
     const lower=Math.round(ring*7/rings),upper=Math.round((ring+1)*7/rings);
     const a=point(lower,side),b=point(lower,side+1),cc=point(upper,side+1),d=point(upper,side),tint=purple.clone().lerp(lightPurple,(lower%2)*.45+lower*.04);tri(a,b,cc,tint);tri(a,cc,d,tint);
    }
   }else{
    tube(0,0,.82,.018);leaves(0,0,.12,.3,.4,.085);leaves(0,0,.3,3.1,.34,.07);
    for(let petal=0;petal<6;petal++){
     const angle=petal*Math.PI/3;
     const point=(u,v)=>{const a=angle+v*.58,r=.025+.15*Math.sin(u*1.7),y=.79+u*.34-.055*v*v*Math.pow(u,3);return[Math.cos(a)*r,y,Math.sin(a)*r];};
     const steps=distant?2:4,across=distant?1:3;
     for(let j=0;j<steps;j++)for(let k=0;k<across;k++){const u=j/steps,v=-1+k*2/across,a=point(u,v),b=point(u,v+2/across),cc=point(u+1/steps,v+2/across),d=point(u+1/steps,v),tint=new T.Color().setRGB(.95,.43+u*.44,.52+u*.40);tri(a,b,cc,tint);tri(a,cc,d,tint);}
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  function wind(m){m.onBeforeCompile=s=>{s.uniforms.meadowTime=time;s.vertexShader='uniform float meadowTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 base=instanceMatrix[3].xyz;transformed.x+=sin(meadowTime*.9+base.x*.23+base.z*.19)*position.y*position.y*.035;');};m.customProgramCacheKey=()=> 'wishing-meadow-wind-1';return m;}
  const lodBatches=[];let triangles=0;
  for(const kind of['lavender','tulip']){
   const rows=plants.filter(p=>p.kind===kind),geometry=shape(kind,false),material=wind(new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})),m=new T.InstancedMesh(geometry,material,rows.length);m.name='Wishing meadow '+kind;m.layers.set(1);m.receiveShadow=true;m.castShadow=false;
   rows.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,kind==='tulip'?new T.Color().setRGB(1,.72+p.tone*.28,.63+p.tone*.37):new T.Color().setRGB(.89+p.tone*.11,.91+p.tone*.09,1));});m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.boundingBox.expandByScalar(.07);m.computeBoundingSphere();m.boundingSphere.radius+=.07;root.add(m);lodBatches.push({mesh:m,near:geometry,far:shape(kind,true)});triangles+=geometry.attributes.position.count/3*rows.length;
  }
  const counts=Object.fromEntries(['lavender','tulip'].map(k=>[k,plants.filter(p=>p.kind===k).length]));const state={ready:true,region:'wealth-pavilion-rear',...counts,plants:plants.length,drawCalls:2,triangles,pathClearWidth:3.4,treeClearance:layout.treeClearance};return{root,state,plants,lodBatches,update:t=>{time.value=t;}};
 }
 window.TempleWishingFlowers={create,placements,layout,pathDistance};
})();
;
/* Meadow for both editions. The same cutouts and near blade shapes are used
   at all resolutions. A rolling grid updates in small batches as we walk. */
(function(){
 'use strict';
 const {min,max,sin,cos,hypot,imul,PI}=Math,TAU=2*PI,clamp=x=>min(1,max(0,x));
 const ramp=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k);};
 function hash(x,z,k){
  let a=imul(x,0x1f1f1f1f)^imul(z,0x77665543)^imul(k,0x344b2301);
  a=imul(a^(a>>>16),0x7feb352d);a=imul(a^(a>>>15),0x846ca68b);
  return ((a^(a>>>16))>>>0)/4294967296;
 }
 // Strands are drawn from the root upward. The lighter edge of each curl
 // catches light. Colour in transparent texels keeps the mips from going black.
 function fan(T){
  const w=256,h=128,pixels=new Uint8Array(w*h*4);
  for(let i=0;i<pixels.length;i+=4)pixels[i]=pixels[i+1]=pixels[i+2]=210;
  for(let i=0;i<53;i++){
   const r=k=>hash(71,i,k);
   const root=.04+.92*r(1),drift=(r(2)-.5)*.32,twist=(r(3)-.5)*.42;
   const rich=i%7===0,length=.26+r(4)*.64+.07*sin(root*PI),width=1.0+r(5)*(rich?2.1:1.25);
   const hue=.79+.21*r(6);
   for(let y=0;y<h*length;y++){
    const t=y/(h*length),x=w*(root+drift*t+twist*t*t),size=width*(1-t*t)*(.74+.26*sin(PI*t));
    for(let j=Math.max(0,Math.floor(x-size));j<=Math.min(w-1,Math.ceil(x+size));j++){
     const k=(j+y*w)*4,a=clamp(size+.52-Math.abs(x-j))*ramp(0,.036,min(j/w,1-j/w));
     if(a===0)continue;
     const value=(230+16*t+(j>x?-13:7))*hue;
     pixels[k]=min(255,value*(rich?1.14:1));pixels[k+1]=value;pixels[k+2]=value*(rich?.87:1);pixels[k+3]=max(pixels[k+3],a*255);
    }
   }
  }
  const tex=new T.DataTexture(pixels,w,h);tex.name='Wind combed rye';
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
  return tex;
 }
 function patchGeometry(T,kind){
  const p=[],n=[],col=[],uv=[],idx=[],C=h=>new T.Color(h);
  function vertex(x,y,z,color,u=0,v=0,dx=0,dz=0){
   const inv=1/hypot(dx,1,dz);n.push(dx*inv,inv,dz*inv);
   p.push(x,y,z);col.push(color.r,color.g,color.b);uv.push(u,v);return p.length/3-1;
  }
  function stem(x,z,y,h,theta,lean,w,root,mid,tip,card=false){
   const dx=cos(theta),dz=sin(theta);
   const pair=(t,b,c)=>{
    const a=x+lean*dx*t*t,d=z+lean*dz*t*t;
    for(const side of [-1,1])vertex(a-side*b*dz,y+h*t,d+side*b*dx,c,(side+1)/2,t,dx*.31,dz*.31);
   };
   const b=p.length/3;
   if(card){
    for(const t of [0,1])for(let i=0;i<=3;i++){
     const offset=(i/3-.5)*2,side=offset*w;
     const bend=(.36-offset*offset)*.135+lean*t*(1.1+offset*.4);
     vertex(x+dx*bend-dz*side,y+t*h*(1-.32*offset*offset),z+dz*bend+dx*side,t?tip:root,i/3,t,dx*.23,dz*.23);
     if(i>0&&t===1)idx.push(b+i-1,b+i,b+i+3,b+i,b+i+4,b+i+3);
    }
    return;
   }
   pair(0,w,root);pair(.53,w*.75,mid);
   idx.push(b,b+1,b+2,b+1,b+3,b+2);
   {vertex(x+dx*lean,y+h,z+dz*lean,tip,0,1,dx*.35,dz*.35);idx.push(b+2,b+3,b+4);}
  }
  if(kind===0){
   // Offset the two fans so even at an oblique angle the roots don't line up.
   stem(-.17,.015,0,.315,.38,.271,.415,C(0x6d8249),null,C(0xb0c964),true);
   stem(.081,-.080,0,.285,1.88,.259,.395,C(0x627942),null,C(0xabbe6a),true);
  }else if(kind===1){
   for(let i=0;i<10;i++){
    const a=i*2.399,d=.08+.24*hash(i,1,1);
    stem(d*cos(a),d*sin(a),0,.165+.205*hash(i,1,2),a+.81,.062+.088*hash(i,1,3),
     .008+.007*hash(i,1,4),C(0x4f633b),C(i%3?0x688842:0x567646),C(i===3?0xccba78:i%2?0xabbc69:0x96ad5f));
   }
  }else{
   function petal(x,y,z,t,length,width,fall,base,end){
    const u=cos(t)*length,v=sin(t)*length,dx=sin(t)*width,dz=-cos(t)*width;
    const b=vertex(x,y,z,base);vertex(x+u*.65+dx,y+fall*.5,z+v*.65+dz,end);
    vertex(x+u,y+fall,z+v,end);vertex(x+u*.65-dx,y+fall*.5,z+v*.65-dz,end);
    idx.push(b,b+1,b+2,b,b+2,b+3);
   }
   for(let k=0;k<3;k++){
    const x=.12*sin(2.1*k),z=.12*cos(2.1*k),y=.115+k*.023;
    stem(x,z,0,y,0,.021,.006,C(0x37492b),C(0x485c30),C(0x789855));
    for(let i=0;i<3;i++)petal(x+.021,y,z,i*TAU/3+k,.066,.029,.022,C(0x456836),C(0x85a856));
   }
   if(kind===3)for(let k=0;k<2;k++){
    const x=k?.115:-.12,z=k?.13:.09,y=k?.32:.265;
    stem(x,z,0,y,0,.052,.007,C(0x384827),C(0x637e39),C(0x859343));
    const gold=C(0xe9ac40),white=C(k?0xfff6ce:0xffeaa2);
    for(let i=0;i<7;i++)petal(x+.052,y,z,i*TAU/7,.041,.012,-.005+.009*sin(i*6),gold,white);
    const b=vertex(x+.052,y+.011,z,gold);
    for(let i=0;i<5;i++){vertex(x+.052+.014*cos(i*TAU/5),y,z+.014*sin(i*TAU/5),gold);idx.push(b,b+1+i,b+1+(i+1)%5);}
   }
  }
  const g=new T.BufferGeometry();
  for(const [key,data] of Object.entries({position:p,normal:n,color:col,uv}))g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3));
  g.setIndex(idx);return g;
 }
 const profiles={eco:[17,24,6,9],normal:[23,32,8,12],hd:[30,41,11,16]};
 function create(T,N,root,{sunflowers,meadowPatch,shade,quality='normal'}={}){
  const pitch=.56,half=80,side=half*2+1,grassCapacity=side*side;
  const grassWork={lastMs:0,maxMs:0,builds:0};
  const wind={value:0},view={value:new T.Vector3()},fade={value:new T.Vector4()};
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function batch(kind,capacity,name){
   const g=patchGeometry(T,kind);
   const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   if(kind===0){m.map=fan(T);m.alphaTest=.29;}
   m.customProgramCacheKey=()=> 'island-wind-grass-4-'+kind;
   m.onBeforeCompile=s=>{
    s.uniforms.grassTime=wind;s.uniforms.grassCamera=view;s.uniforms.falloffRange=fade;
    s.vertexShader='uniform float grassTime;uniform vec3 grassCamera;uniform vec4 falloffRange;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec2 origin=instanceMatrix[3].xz;
     float r=distance(grassCamera.xz,origin);
     vec2 ring=falloffRange.${kind===0?'xy':'zw'};
     float profile=1.-smoothstep(ring.x,ring.y,r);
     float gust=sin(grassTime*.83-origin.x*.39-origin.y*.17);
     float sway=.64*gust+.36*sin(grassTime*1.69-origin.x*.71-origin.y*.55+.45*sin(origin.y*.9));
     vec2 along=normalize(vec2(instanceMatrix[0].x,instanceMatrix[2].x));
     transformed.y*=profile;
     transformed.xz*=smoothstep(.0,.16,profile);
     transformed.xz+=along*(position.y*transformed.y)*(.17+.37*sway)*instanceMatrix[1].y;
     #ifdef USE_INSTANCING_COLOR
       float tip=smoothstep(.02,.30,position.y);
       vColor.rgb*=mix(vec3(.71,.81,.87),vec3(1.09,1.04,.96),tip);
       vColor.rgb*=1.+.055*tip*gust;
     #endif
    `);
    // Illuminate both faces through the same upward-facing leaf normal.
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;');
   };
   const mesh=new T.InstancedMesh(g,m,capacity);mesh.name=name;mesh.layers.set(1);
   mesh.receiveShadow=true;mesh.count=0;mesh.frustumCulled=false;root.add(mesh);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage);
   return {mesh,capacity,matrices:new Float32Array(capacity*16),colors:new Float32Array(capacity*3)};
  }
  const batches=[
   batch(0,grassCapacity,'Wind brushed meadow grass'),
   batch(1,4400,'Curved meadow blades'),batch(2,1200,'Clover rosettes'),batch(3,580,'Cream wildflowers')
  ];
  const grassAssetState={ready:true,error:null,source:'island-wind-grass-4',nearTriangles:batches[1].mesh.geometry.index.count/3,
   farTriangles:batches[0].mesh.geometry.index.count/3,nearInstances:0,farInstances:0,understoryInstances:0};
  const gxCache=new Int32Array(grassCapacity),gzCache=new Int32Array(grassCapacity),kindCache=new Uint8Array(grassCapacity);
  const matrices=new Float32Array(grassCapacity*16),tints=new Float32Array(grassCapacity*3);
  const patches=meadowPatch||((x,z)=>.5+.30*sin(x*.084+sin(z*.11))+.20*cos(z*.137-x*.065));
  // Sparse beach pockets only around the base of each coconut. Cache
  // nearby sites by cell so a grass tile never scans the entire grove.
  const duneCells=new Map();
  for(const p of N.islandForest?.palms||[]){
   const u=Math.floor(p.x/6),v=Math.floor(p.z/6);
   for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
    const key=i+256*j;if(!duneCells.has(key))duneCells.set(key,[]);
    duneCells.get(key).push(p);
   }
  }
  function plant(gx,gz,id){
   const h=k=>hash(gx,gz,k),x=(gx+.9*(h(1)-.5))*pitch,z=(gz+.9*(h(2)-.5))*pitch;
   const region=patches(x,z),salt=.5+.28*sin(.71*x+.42*sin(z))+.22*cos(z*.81+x*.21);
   if(z<-54&&z>-81&&Math.abs(x)<37&&Math.abs(x)>3)return 1;
   // The former temple-wide exclusion also masked the lawns in front
   // of the paving. Retain the paved links, entry ramp and clear walking lane.
   const ax=Math.abs(x);
   if(ax<65&&z>-32&&(z<26.54||z<37&&ax<7.7-(z-26.54)*.35))return 1;
   const dune=N.islandRadius(x,z)>.791+(region-.5)*.034;
   if(dune){
    const nearby=duneCells.get(Math.floor(x/6)+256*Math.floor(z/6));
    if(!nearby||!nearby.some(p=>(x-p.x)**2+(z-p.z)**2<(1.05+salt*2.1)**2))return 1;
   }
   // Query a wider verge in the same segment pass as the path. Only the
   // centre of a trail is bare. Cut grass gives way to tall drifts at its edge.
   const verge=N.islandPathBlend?N.islandPathBlend(x,z,2.1):0;
   if(N.islandPathBlend?verge>.748:Math.abs(x)<2.1&&z>64&&z<255)return 1;
   if(sunflowers&&window.TempleSunflowers?.pathContains(x,z))return 1;
   let apron=6;
   for(const p of N.templeGardenLayout.pads)apron=min(apron,max(Math.abs(x-p.x),Math.abs(z-p.z)));
   if(apron<3.3)return 1;
   const y=N.islandHeight(x,z);if(!Number.isFinite(y)||dune&&y<N.islandLandscape.seaY+1.35)return 1;
   // Fit the base to the actual terrain slope. Each blade grows vertically.
   const dx=(N.islandHeight(x+.34,z)-N.islandHeight(x-.34,z))/.68;
   const dz=(N.islandHeight(x,z+.34)-N.islandHeight(x,z-.34))/.68;
   const grade=hypot(dx,dz);if(!(grade<.79))return 1;
   const width=.85+.4*h(3),theta=TAU*h(4),u=width*cos(theta),v=width*sin(theta);
   const nearPaving=ax<=64&&z>26&&z<39?ramp(26.5,29.3,z):1;
   const longGrass=(1-ramp(.025,.75,verge))*ramp(3.3,5.25,apron)*nearPaving;
   const wave=.5+.5*sin(.21*x-.15*z+2.6*region);
   const height=(.75+.48*h(5))*(.77+.47*salt)*(1.08-.21*region);
   const growth=min(2.07,height*(.76+longGrass*(.89+.31*wave)))*(1-.72*ramp(.35,.81,grade));
   const k=id*16;
   matrices[k]=u;matrices[k+1]=dx*u-dz*v;matrices[k+2]=-v;
   matrices[k+5]=growth;
   matrices[k+8]=v;matrices[k+9]=dx*v+dz*u;matrices[k+10]=u;
   matrices[k+12]=x;matrices[k+13]=y-.016;matrices[k+14]=z;matrices[k+15]=1;
   const gain=(.76+.28*h(6)+.14*region)*(shade?shade(x,z):1),amber=.53*region+.47*h(7);
   tints[3*id]=gain*(.70+.58*amber);tints[3*id+1]=gain;tints[3*id+2]=gain*(1.22-.42*amber);
   const meadow=salt-.2*sin(x*.94+z*.73),sprout=h(8);
   return meadow>.66&&sprout<.26?4:sprout<.23?3:2;
  }
  let centerX=NaN,centerZ=NaN,job=null,radius,span,near;
  function setQuality(mode){
   const key=Object.hasOwn(profiles,mode)?mode:'normal';
   if(grassAssetState.quality===key)return;
   grassAssetState.quality=key;
   fade.value.fromArray(profiles[key]);radius=fade.value.y+3.1;near=fade.value.w+3.1;
   span=Math.ceil(radius/pitch);
   centerX=centerZ=NaN;job=null;
  }
  setQuality(quality);
  function place(i,id){
   const b=batches[i],k=b.count;if(k>=b.capacity)return;
   for(let j=0;j<16;j++)b.matrices[k*16+j]=matrices[id*16+j];
   for(let j=0;j<3;j++)b.colors[k*3+j]=tints[id*3+j];
   b.count++;
  }
  function commit(){
   for(const {mesh,count,matrices,colors} of batches){
    mesh.count=count;
    for(const [attribute,src,size] of [[mesh.instanceMatrix,matrices,16],[mesh.instanceColor,colors,3]]){
     attribute.array.set(src.subarray(0,size*count));attribute.clearUpdateRanges();
     if(count){attribute.addUpdateRange(0,size*count);attribute.needsUpdate=true;}
    }
   }
   grassAssetState.farInstances=batches[0].count;grassAssetState.nearInstances=batches[1].count;
   grassAssetState.understoryInstances=batches[2].count+batches[3].count;
   centerX=job.x;centerZ=job.z;job=null;grassWork.builds++;
  }
  function updateView(camera){
   view.value.copy(camera);
   if(!batches[0].mesh.visible)return;
   const x=Math.round(camera.x/(pitch*4))*4,z=Math.round(camera.z/(pitch*4))*4;
   if(job&&(Math.abs(x-job.x)>span||Math.abs(z-job.z)>span))job=null;
   if(!job){
    if(x===centerX&&z===centerZ)return;
    job={x,z,index:0};
    for(const b of batches)b.count=0;
   }
   const start=performance.now(),s=span*2+1,cx=job.x*pitch,cz=job.z*pitch;
   while(job.index<s*s){
    const i=job.index++,a=Math.floor(i/s)-span,b=i%s-span;
    if((a*a+b*b)*pitch*pitch<(radius+.5)**2){
     const gx=job.x+a,gz=job.z+b,id=((gx%side+side)%side)*side+(gz%side+side)%side;
     if(!kindCache[id]||gxCache[id]!==gx||gzCache[id]!==gz){
      gxCache[id]=gx;gzCache[id]=gz;kindCache[id]=plant(gx,gz,id);
     }
     if(kindCache[id]>1){
      const dist=(matrices[id*16+12]-cx)**2+(matrices[id*16+14]-cz)**2;
      place(0,id);
      if(dist<near*near){place(1,id);if(kindCache[id]>2)place(kindCache[id]-1,id);}
     }
    }
    if(job.index%32===0&&performance.now()-start>=1.65)break;
   }
   if(job.index===s*s)commit();
   grassWork.lastMs=performance.now()-start;grassWork.maxMs=max(grassWork.maxMs,grassWork.lastMs);
  }
  return {grassCapacity,grassAssetState,grassWork,updateView,setQuality,
   setWeather(mode){for(const b of batches)b.mesh.visible=mode!=='snow';},
   update(time){wind.value=reduced?0:time;}};
 }
 window.TempleGrass={create};
})();
;
(function(){'use strict';
 // Each field repeats a small authored mesh thousands of times. Reuse complete
 // vertices on adjacent triangles, including distinct normals, UVs and colours.
 function indexFlowerGeometry(field){
  if(!field)return;
  const geometries=new Set(field.lodBatches.flatMap(batch=>[batch.near,batch.far]));
  for(const geometry of geometries){
   if(geometry.index)continue;
   const attributes=Object.values(geometry.attributes),count=geometry.attributes.position.count;
   const firstVertex=new Map(),indices=[];
   for(let i=0;i<count;i++){
    const key=attributes.map(a=>a.array.subarray(i*a.itemSize,(i+1)*a.itemSize).join(',')).join('/');
    let first=firstVertex.get(key);
    if(first===undefined){first=i;firstVertex.set(key,i);}
    indices.push(first);
   }
   geometry.setIndex(indices);
  }
 }

 function snowTracks(T,N,root,compact){
  const capacity=compact?144:240,life=40,spacing=.89;
  const pixels=new Uint8Array(96*64*4);
  const oval=(x,y,cx,cy,rx,ry)=>Math.hypot((x-cx)/rx,(y-cy)/ry);
  for(let form=0;form<3;form++)for(let y=0;y<64;y++)for(let x=0;x<32;x++){
   const u=(x+.5)/16-1,v=(y+.5)/64;
   const forefoot=Math.hypot((u-.045)/.80,(v-.33)/.245);
   const heel=Math.hypot((u+.04)/.63,(v-.69)/.245);
   let shape=Math.min(forefoot,heel);
   if(form===1){
    shape=oval(u,v,0,.64,.53,.23);
    for(const [toeX,toeY] of [[-.56,.35],[-.19,.25],[.20,.25],[.56,.35]])shape=Math.min(shape,oval(u,v,toeX,toeY,.182,.115));
   }else if(form===2)shape=Math.min(oval(u,v,-.32,.51,.28,.34),oval(u,v,.32,.51,.28,.34));
   const edge=1-T.MathUtils.smoothstep(shape,.91,1.07);
   const rim=T.MathUtils.smoothstep(shape,.76,1.02);
   const tread=.5+.5*Math.sin(v*138-Math.abs(u)*2.7);
   const shade=43*rim+15*tread*(1-rim);
   pixels.set([103+shade,125+shade,147+shade,Math.round(edge*(174-69*rim))],(y*96+form*32+x)*4);
  }
  const texture=new T.DataTexture(pixels,96,64);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const geometry=new T.PlaneGeometry(.265,.475);
  geometry.rotateX(-Math.PI/2);
  const birth=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  const forms=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('printBirth',birth);
  geometry.setAttribute('printForm',forms);
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const ageClock={value:0};
  material.onBeforeCompile=shader=>{
   shader.uniforms.printClock=ageClock;
   shader.vertexShader='uniform float printClock;attribute float printBirth,printForm;varying float printAge;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.x=(vMapUv.x*31.+.5+32.*printForm)/96.;\n#endif');
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nprintAge=printClock-printBirth;');
   shader.fragmentShader='varying float printAge;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\ndiffuseColor.a*=1.-smoothstep(18.,${life.toFixed(1)},printAge);`);
  };
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name='Left and right footprints in snow';mesh.layers.set(1);mesh.count=0;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
  const state={active:false,stamps:0,animalStamps:0,capacity},matrix=new T.Matrix4();
  const up=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),footScale=new T.Vector3();
  const gait={cat:[.29,.13,.19,.47,1],dog:[.39,.16,.24,.59,1],alpaca:[.56,.23,.43,.72,2]};
  let animals=new WeakMap();
  let slot=0,stride=.42,side=1,lastStamp=-Infinity;
  function surface(x,z){
   const land=N.islandHeight(x,z);
   if(!(land>N.islandLandscape.seaY+.62)||N.templeIndoorArea(x,z))return NaN;
   const ground=N.templeGroundHeight(x,z);
   return Math.abs(ground-land-.025)<.008?land:ground-N.templeSceneLayout.character.groundInset;
  }
  function stamp(x,z,dx,dz,time,form=0,scale=1){
   const y=surface(x,z),south=surface(x,z+.20),north=surface(x,z-.20),east=surface(x+.14,z),west=surface(x-.14,z);
   if(!Number.isFinite(y+south+north+east+west)||Math.max(south,north,east,west,y)-Math.min(south,north,east,west,y)>.36)return;
   const sx=(east-west)/.28,sz=(south-north)/.40;
   up.set(-sx,1,-sz).normalize();forward.set(dx,sx*dx+sz*dz,dz).normalize();right.crossVectors(up,forward);
   matrix.makeBasis(right,up,forward).scale(footScale.setScalar(scale)).setPosition(x,y+.013,z);
   mesh.setMatrixAt(slot,matrix);birth.setX(slot,time);forms.setX(slot,form);
   mesh.instanceMatrix.needsUpdate=true;birth.needsUpdate=true;forms.needsUpdate=true;
   mesh.count=Math.min(mesh.count+1,capacity);slot=(slot+1)%capacity;lastStamp=time;state.stamps++;if(form)state.animalStamps++;
  }
  function animal(actor,kind,ax,az,bx,bz){
   const profile=gait[kind];if(!state.active||!profile)return;
   const [step,spread,length,scale,form]=profile,distance=Math.hypot(bx-ax,bz-az);
   if(distance<1e-6||distance>step)return;
   let trail=animals.get(actor);
   if(!trail){trail={stride:step*.60,side:1};animals.set(actor,trail);}
   if(trail.stride+distance>=step){
    const dx=(bx-ax)/distance,dz=(bz-az)/distance,offset=step-trail.stride,x=ax+dx*offset,z=az+dz*offset;
    for(const end of [-1,1]){
     const lateral=end*trail.side*spread;
     stamp(x+dx*end*length+dz*lateral,z+dz*end*length-dx*lateral,dx,dz,ageClock.value,form,scale);
    }
    trail.side=-trail.side;
   }
   trail.stride=(trail.stride+distance)%step;
  }
  function walk(ax,az,bx,bz,time){
   if(!state.active)return;
   const distance=Math.hypot(bx-ax,bz-az);
   if(distance<1e-6||distance>spacing)return;
   if(stride+distance>=spacing){
    const dx=(bx-ax)/distance,dz=(bz-az)/distance,step=spacing-stride;
    stamp(ax+dx*step+dz*side*.132,az+dz*step-dx*side*.132,dx,dz,time);
    side=-side;
   }
   stride=(stride+distance)%spacing;
  }
  function clear(){mesh.count=0;slot=0;lastStamp=-Infinity;}
  function setActive(active){
   if(state.active===active)return;
   state.active=active;stride=.42;side=1;state.stamps=0;state.animalStamps=0;animals=new WeakMap();clear();
  }
  return {state,walk,animal,setActive,update(time){ageClock.value=time;if(mesh.count&&time-lastStamp>=life)clear();}};
 }

 // A single mesh for the trunk, fruit, ribs and leaflets in each LOD.
 // Local +X is the lean. The first 2 m stay over the collision footprint.
 function coconutMesh(T,close){
  const pos=[],rgb=[],idx=[],flex=[];
  const {sin,cos,PI}=Math,tau=PI*2,pigments=new Map();
  function point(x,y,z,colour,gain=1,bend=0){
   if(!pigments.has(colour))pigments.set(colour,new T.Color(colour));
   const c=pigments.get(colour);rgb.push(c.r*gain,c.g*gain,c.b*gain);
   pos.push(x,y,z);flex.push(bend);return flex.length-1;
  }
  function quad(a,b,c,d){idx.push(a,b,c,c,b,d);}
  const lean=t=>1.72*t*t*(2.45-1.45*t);
  function ring(x,y,z,r,n,col,gain,join){
   const b=flex.length;
   for(let j=0;j<n;j++){
    const a=j*tau/n,rad=r*(1+.045*cos(3*a+y*.5));
    point(x+rad*cos(a),y+.017*cos(2*a+y),z+rad*sin(a),col,gain*(.92+.1*sin(3*a+1)));
    if(join){const k=b+j,l=b+(j+1)%n;quad(k-n,k,l-n,l);}
   }
  }
  const rings=close?29:12;
  for(let i=0;i<=rings;i++){
   const t=(i+(i&&i<rings?.125*sin(2.15*i):0))/rings;
   const y=-.72+10.72*t,r=.19+.19*Math.exp(-t*14)+.07*(1-t)+.115*t**14;
   const x=lean(Math.max(0,(y-1.1)/8.9));
   if(close&&i>0)ring(x,y-.043,0,r*.99,9,0x88715b,.94,true);
   ring(x,y,0,r,close?9:5,0xa68b69,.94+.15*sin(2.2*i),i>0);
   if(close)ring(x,y+.029,0,r*1.034,9,0xb79a77,.95,true);
  }
  if(close)for(let k=0;k<8;k++){
   const a=k*2.4,r=.31+.076*(k%2),x=1.72+cos(a)*r,z=sin(a)*r,y=9.68-(k%3)*.17;
   for(let i=0;i<=5;i++){
    const b=(i/5-.5)*PI;
    ring(x,y+.265*sin(b),z,.016+.182*cos(b),7,k%3===0?0xc1aa4f:0x86953b,.46+.125*i,i>0);
   }
  }
  for(let f=0;f<16;f++){
   const a=2.39996*f,u=cos(a),v=sin(a),level=f/15;
   const span=3.35+1.11*sin(level*PI)-1.9*level**5+.25*sin(8*a);
   const rise=2.9+level*2.42,fall=5.28-2.31*level;
   const colour=f<3?0x527340:f<10?0x38734a:0x729f3e;
   function frond(t,offset,drop,gain){
    const d=span*t,bow=.33*sin(t*PI)*sin(a*4)+offset;
    return point(1.72+d*u-v*bow,9.86+rise*t-fall*t*t-drop,d*v+u*bow,
     colour,gain*(.64+.48*t+.14*cos(a*3)),t*t+.14*Math.abs(offset));
   }
   const n=close?15:5;
   for(let i=0;i<=n;i++){
    const t=i/n,w=close?.078*(1-.78*t):.033+.18*Math.sin(PI*t)**.72;
    const b=frond(t,-w,0,1.3);frond(t,w,0,1);
    if(i)quad(b-2,b-1,b,b+1);
   }
   // Keep the serrated silhouette at a distance. Each side of the
   // central rib carries eleven swept, drooping triangles.
   if(!close){
    for(let j=0;j<11;j++)for(const side of [-1,1]){
     const t=.069+j*.078+side*.009;
     const w=side*(.21+.675*Math.pow(sin(PI*t),.63))*(.96+.12*sin(j*4.4+a));
     const drop=Math.abs(w)*(.42+.51*t+.18*cos(j*2.1+a));
     const b=frond(t,0,0,.98);
     frond(t+.102,0,0,1.22);frond(t+.11+.021*sin(j*3),w,drop,.81);
     idx.push(b,b+1,b+2);
    }
    continue;
   }
   for(let j=0;j<20;j++)for(const side of [-1,1]){
    const t=.094+j*.043+side*.007;
    const w=side*(.21+.675*Math.pow(sin(PI*t),.63))*(.96+.12*sin(j*4.4+a));
    const drop=Math.abs(w)*(.42+.51*t+.18*cos(j*2.1+a));
    const sweep=.05+.058*t+.016*sin(j*.7);
    const value=1.12+.17*sin(a+j*4+side);
    const b=frond(t,0,.005,value);frond(t+.043,0,.005,value*.91);
    frond(t+sweep*.47,w*.54,drop*.29,value*1.2);frond(t+.038+sweep*.47,w*.54,drop*.33,value);
    frond(t+sweep,w,drop,value*.78);
    quad(b,b+1,b+2,b+3);idx.push(b+2,b+3,b+4);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('palmFlex',new T.Float32BufferAttribute(flex,1));
  g.setIndex(idx);g.computeVertexNormals();return g;
 }
 function coconutGroves(T,N,root,world,coatSnow,paintShade){
  const sites=N.islandForest?.palms||[];if(!sites.length)return null;
  const wind={value:0},calm=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=> 'coconut-fronds-2';
  mat.onBeforeCompile=s=>{
   s.uniforms.palmTime=wind;
   // Same growth scars in both levels. Attenuate at subpixel scale.
   s.fragmentShader='varying float coconutBark;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     if(coconutBark<9.3){
      float scar=coconutBark*2.77+.08*sin(coconutBark*5.61);
      float rings=smoothstep(.15,.43,abs(fract(scar)-.5));
      diffuseColor.rgb*=1.+(.53-rings)*.43*(1.-smoothstep(54.,128.,length(vViewPosition)));
     }`);
   s.vertexShader='varying float coconutBark; attribute float palmFlex; uniform float palmTime;\n'+s.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
     coconutBark=palmFlex>.0?10.:position.y+position.z*.17;
     float breeze=sin(palmTime*1.31-instanceMatrix[3].x*.37-instanceMatrix[3].z*.18+position.z*.48);
     transformed.y+=palmFlex*.097*breeze;
     transformed.xz+=palmFlex*.135*breeze*vec2(instanceMatrix[0].x,instanceMatrix[2].x);`);
  };
  coatSnow(mat);
  function mesh(close){
   const m=new T.InstancedMesh(coconutMesh(T,close),mat,sites.length);
   m.name=close?'Coconut grove • pinnate fronds':'Coconut grove • distant crowns';
   m.layers.set(1);m.receiveShadow=true;m.count=0;m.frustumCulled=false;root.add(m);return m;
  }
  const near=mesh(true),far=mesh(false),dummy=new T.Object3D();
  const trees=sites.map(t=>{
   const {x,z,scale,height,angle,seed}=t,y=N.islandHeight(x,z);
   dummy.position.set(x,y,z);dummy.scale.set(scale,height*.1,scale);
   dummy.rotation.y=-angle;dummy.updateMatrix();
   const matrix=dummy.matrix.clone(),tint=new T.Color().setRGB(.83+.32*seed,.94+.15*seed,1.13-.36*seed);
   paintShade(x,z,1.46,.63);
   const cx=x+1.72*scale*Math.cos(angle)+height*.118,cz=z+1.72*scale*Math.sin(angle)-height*.12;
   paintShade(cx,cz,4.4*scale,.44);
   for(let k=0;k<12;k++)paintShade(cx+2.6*scale*Math.cos(k*2.4),cz+2.6*scale*Math.sin(k*2.4),1.85*scale,.34);
   world.cameraObstacles.push({x,y:y+height*.31,z,hx:t.radius,hz:t.radius,hy:height*.34,label:'Coconut trunk'});
   return {x,z,y,matrix,tint,close:false};
  });
  let px=Infinity,py=Infinity,pz=Infinity,level='';
  function updateView(cam,quality){
   if(level===quality&&(cam.x-px)**2+(cam.z-pz)**2+(cam.y-py)**2<4)return;
   level=quality;px=cam.x;py=cam.y;pz=cam.z;
   const limit=quality==='eco'?23:quality==='hd'?48:34;
   near.count=far.count=0;
   for(const t of trees){
    const distance=(t.x-px)**2+(t.z-pz)**2+(t.y+6-py)**2;
    t.close=distance<(limit+(t.close?4:0))**2;
    const m=t.close?near:far,i=m.count++;
    m.setMatrixAt(i,t.matrix);m.setColorAt(i,t.tint);
   }
   for(const m of [near,far])if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
  }
  updateView({x:0,y:0,z:0},'normal');
  return {updateView,update(time){wind.value=calm?0:time;},count:sites.length};
 }
 function authoredRainforestTrees(T,N,root,compact,coatSnow,fallback){
  const path='assets/nature/tree-small-02-game.glb',clock={value:0},batches=[],lods=new Uint8Array(N.islandTrees.length),pose=new T.Object3D();
  const state={ready:false,source:'Poly Haven Tree Small 02 / CC0',trees:N.islandTrees.length,nearTrees:0,farTrees:0,nearTriangles:0,farTriangles:0,error:null};
  let lastView=null,referenceHeight=1,baseY=0,trunkRadius=.2,spread=0,quality='normal';
  const rainforest=N.islandTrees.some(t=>t.id.startsWith('rainforest-tree-'));
  const usePhoto=t=>t.seed<.31&&(rainforest?t.id.startsWith('rainforest-tree-'):t.id.startsWith('coastal-tree-'));
  const wind=material=>{material.customProgramCacheKey=()=> 'rainforest-photo-leaf-wind-1';material.onBeforeCompile=shader=>{
   shader.uniforms.forestTime=clock;shader.vertexShader='uniform float forestTime;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 treeOrigin=instanceMatrix[3].xyz;
    float sway=sin(forestTime*.68+treeOrigin.x*.13+treeOrigin.z*.11);
    transformed.x+=sway*.045*smoothstep(.5,4.,position.y);
    transformed.z+=sin(forestTime*.83+treeOrigin.x*.17)*.022*smoothstep(.8,4.,position.y);`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#if NUM_HEMI_LIGHTS > 0\n totalEmissiveRadiance+=diffuseColor.rgb*.10*hemisphereLights[0].skyColor.g;\n#endif');
  };};
  function updateView(view){
   fallback.updateView(view);
   if(!state.ready){lastView={x:view.x,z:view.z};return;}
   if(lastView&&Math.hypot(view.x-lastView.x,view.z-lastView.z)<1)return;
   lastView={x:view.x,z:view.z};const nearDistance=quality==='eco'?25:quality==='hd'?60:42;
   for(const batch of batches)batch.mesh.count=0;
   state.nearTrees=state.farTrees=0;
   for(let i=0;i<N.islandTrees.length;i++){
    const tree=N.islandTrees[i],distance=Math.hypot(tree.x-view.x,tree.z-view.z);
    if(!usePhoto(tree))continue;
    const level=distance<(lods[i]===1?nearDistance+4:nearDistance)?1:2;lods[i]=level;
    if(level===1)state.nearTrees++;else state.farTrees++;
    const sy=tree.height/referenceHeight,sxz=Math.min(sy,(tree.radius-.02)/trunkRadius,(tree.canopyRadius||Math.min(3.6,tree.height*.36))/spread);
    pose.position.set(tree.x,N.islandHeight(tree.x,tree.z)-.28-baseY*sy,tree.z);pose.rotation.set(0,tree.seed*Math.PI*2,0);pose.scale.set(sxz,sy,sxz);pose.updateMatrix();
    for(const batch of batches)if(batch.level===level)batch.mesh.setMatrixAt(batch.mesh.count++,pose.matrix);
   }
   for(const batch of batches){batch.mesh.instanceMatrix.needsUpdate=true;batch.mesh.computeBoundingSphere();}
  }
  const ready=window.TempleGLB?.load?Promise.resolve().then(()=>window.TempleGLB.load(path)).then(gltf=>{
   gltf.scene.updateMatrixWorld(true);const near=gltf.scene.getObjectByName('TreeNear'),far=gltf.scene.getObjectByName('TreeFar');
   if(!near||!far)throw Error('Rainforest tree detail groups missing');
   const bounds=new T.Box3().setFromObject(near);referenceHeight=bounds.max.y-bounds.min.y;baseY=bounds.min.y;
   if(!(referenceHeight>1&&referenceHeight<25))throw Error('Invalid rainforest tree scale');
   const prepared=new Set();trunkRadius=.05;
   for(const [group,level]of[[near,1],[far,2]])group.traverse(object=>{
    if(!object.isMesh)return;
    const geometry=object.geometry.clone().applyMatrix4(object.matrixWorld),materials=Array.isArray(object.material)?object.material:[object.material];
    const leafy=materials.some(m=>/leav|leaf|foliage/i.test(m.name)||m.alphaTest>0);
    for(const material of materials)if(!prepared.has(material)){
     prepared.add(material);material.roughness=Math.max(.84,material.roughness||0);material.metalness=0;
     if(leafy){material.side=T.DoubleSide;material.transparent=false;material.alphaTest=Math.max(.35,material.alphaTest||0);wind(material);}
     for(const map of[material.map,material.normalMap,material.roughnessMap])if(map)map.anisotropy=4;
     coatSnow(material);material.needsUpdate=true;
    }
    const mesh=new T.InstancedMesh(geometry,object.material,N.islandTrees.length);mesh.name='Rainforest '+(level===1?'near ':'far ')+object.name;mesh.layers.set(1);mesh.count=0;mesh.castShadow=level===1;mesh.receiveShadow=true;
    if(leafy&&materials.length===1){const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:materials[0].map,alphaMap:materials[0].alphaMap,alphaTest:materials[0].alphaTest,side:T.DoubleSide});wind(depth);mesh.customDepthMaterial=depth;}
    root.add(mesh);batches.push({mesh,level});const triangles=(geometry.index?.count||geometry.attributes.position.count)/3;
    if(level===1)state.nearTriangles+=triangles;else state.farTriangles+=triangles;
    const points=geometry.attributes.position;
    for(let i=0;i<points.count;i++)spread=Math.max(spread,Math.hypot(points.getX(i),points.getZ(i)));
    if(level===1&&!leafy){const p=geometry.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)-baseY;if(y>=0&&y<.8)trunkRadius=Math.max(trunkRadius,Math.hypot(p.getX(i),p.getZ(i)));}}
   });
   if(!batches.length)throw Error('Rainforest tree geometry empty');
   if(!(spread>0&&Number.isFinite(spread)))throw Error('Invalid crown radius');
   fallback.filter(t=>!usePhoto(t));
   state.ready=true;state.trees=N.islandTrees.filter(usePhoto).length;state.height=referenceHeight;state.trunkRadius=trunkRadius;
   const camera=lastView||{x:0,z:120};lastView=null;updateView(camera);
  }).catch(error=>{state.error=String(error?.message||error);for(const batch of batches){root.remove(batch.mesh);batch.mesh.geometry.dispose();}batches.length=0;fallback.filter(null);}):Promise.resolve();
  function setQuality(mode){
   quality=mode;fallback.setQuality(mode);
   const view=lastView;lastView=null;if(view)updateView(view);
  }
  return {state,ready,updateView,setQuality,update:time=>{clock.value=time;}};
 }

 window.TempleIslandLandscape={create(T,world,parent){
  const N=window.TempleNavigation,G=N.islandLandscape,root=new T.Group();root.position.y=-N.templeSceneLayout.assetOffsetY;root.name='Continuous coastal meadow';parent.add(root);
  const snowCover={value:0};
  const coastSnowY=(G.seaY+.28).toFixed(2),fullSnowY=(G.seaY+1.04).toFixed(2);
  let quality=window.TempleGate?.eco?'eco':window.TempleGate?.hd?'hd':'normal';
  const compactMeadow=quality==='eco';
  const tracks=snowTracks(T,N,root,compactMeadow);
  const sheltered=N.templeSceneLayout.zones.map(({bounds:[a,b,c,d]})=>
   `(p.x>=${a.toFixed(2)}&&p.x<=${b.toFixed(2)}&&p.z>=${c.toFixed(2)}&&p.z<=${d.toFixed(2)})`).join('||');
  function coatSnow(material,exposure='1.',roof=false){
   const prepare=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>cacheKey+'-coastal-snow-'+exposure+'-'+roof;
   material.onBeforeCompile=function(shader,renderer){
    prepare.call(this,shader,renderer);
    shader.uniforms.snowCover=snowCover;
    shader.vertexShader='varying vec3 snowPoint;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     vec4 snowWorld=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     snowWorld=instanceMatrix*snowWorld;
     #endif
     snowPoint=(modelMatrix*snowWorld).xyz;`);
    shader.fragmentShader='varying vec3 snowPoint;uniform float snowCover;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     if(snowCover>0.){
      vec3 p=snowPoint;
      float facing=dot(nonPerturbedNormal,viewMatrix[1].xyz);
      float drift=.5+.5*sin(p.x*1.9+p.z*.87)*sin(p.x*.62-p.z*1.48);
      float cap=${roof?'smoothstep(.14,.49,facing+drift*.10)*smoothstep(.02,.14,facing)':'smoothstep(.24,.72,facing+drift*.16)'};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,1.)*(.91+drift*.09),snowCover*cap*(${exposure}));
     }`);
   };
  }
  const openStone=`(p.y<4.5&&(${sheltered})?0.:.98)`;
  // A single-channel, mipmapped light mask keeps the trees connected to
  // the ground when hardware shadows are unavailable. Sample the same mask
  // at grass roots so the blades follow dappled shade into the grove.
  const size=1024,shadePixels=new Uint8Array(size*size);
  const sx=size/(G.step*(G.columns-1)),sz=size/(G.step*(G.rows-1));
  function paintShade(x,z,r,amount){
   const u=(x-G.x0)*sx-.5,v=(z-G.z0)*sz-.5,rx=r*sx,rz=r*sz;
   for(let j=Math.max(0,Math.floor(v-rz));j<=Math.min(size-1,v+rz);j++){
    const dz=1-((v-j)/rz)**2;
    for(let i=Math.max(0,Math.floor(u-rx));i<=Math.min(size-1,u+rx);i++){
     const k=i+j*size,f=dz-((u-i)/rx)**2;
     if(f>0)shadePixels[k]+=Math.round((255-shadePixels[k])*amount*f*f);
    }
   }
  }
  for(const tree of N.islandTrees){
   const {x,z,height,seed}=tree,r=tree.canopyRadius||height*.26;
   paintShade(x,z,1.1+tree.radius,.53);
   paintShade(x,z,r*1.31,.30);
   for(let i=0;i<5;i++){
    const a=seed*6.28+i*2.4,d=r*(.28+i*.10);
    paintShade(x+.128*height+Math.cos(a)*d,z-.14*height+Math.sin(a)*d,r*(.73+i*.052),.23);
   }
  }
  for(const item of [...(N.templeGardenLayout?.treeObstacles||[]),...(N.islandForest?.rocks||[])])
   paintShade(item.x,item.z,.64+item.radius*1.25,.46);
  const palms=coconutGroves(T,N,root,world,coatSnow,paintShade);
  const shade=(x,z)=>1-.00213*(shadePixels[Math.floor((z-G.z0)*sz)*size+Math.floor((x-G.x0)*sx)]||0);
  const canopy=new T.DataTexture(shadePixels,size,size,T.RedFormat);
  canopy.name='Canopy shelter';canopy.generateMipmaps=true;canopy.magFilter=T.LinearFilter;
  canopy.minFilter=T.LinearMipmapLinearFilter;canopy.needsUpdate=true;
  const groundCover=[];
  const p=[],col=[],indices=[],sand=new T.Color(0xd8c7a7),grass=new T.Color(0x698148),sage=new T.Color(0x345635),
   hay=new T.Color(0x9b9b58),rock=new T.Color(0x90958a),wetSand=new T.Color(0x8c8f80),trailSoil=new T.Color(0x998662),c=new T.Color();
  const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const meadowPatch=(x,z)=>.5+.25*Math.sin(x*.084+Math.sin(z*.11))+.17*Math.cos(z*.137-x*.065)+.08*Math.sin(z*.38+Math.sin(x*.42));
  for(let j=0;j<G.rows;j++)for(let i=0;i<G.columns;i++){
   const x=G.x0+i*G.step,z=G.z0+j*G.step,y=N.islandVertexHeight(x,z),r=N.islandRadius(x,z),slope=Math.hypot(N.islandVertexHeight(x+1,z)-N.islandVertexHeight(x-1,z),N.islandVertexHeight(x,z+1)-N.islandVertexHeight(x,z-1))/2;
   const patch=meadowPatch(x,z);
   p.push(x,y,z);
   c.copy(sage).lerp(grass,smooth(.045,.65,patch)).lerp(hay,smooth(.56,1.,patch)*.53);
   c.lerp(sand,smooth(.769,.852,r+(patch-.5)*.025));
   if(r<.79)c.lerp(rock,smooth(.35,.8,slope)*.45);
   if(r>.85)c.lerp(wetSand,1-smooth(G.seaY+.05,G.seaY+1.45,y));
   const pathMix=N.islandPathBlend?.(x,z)??(smooth(60,72,z)*(1-smooth(248,260,z))*(1-smooth(1.5,3.1,Math.abs(x))));
   if(pathMix)c.lerp(trailSoil,pathMix*.94);
   groundCover.push((1-smooth(.755,.835,r))*(1-smooth(.46,.94,slope))*(1-pathMix));
   c.multiplyScalar(.974+.035*Math.sin(x*.17+Math.sin(z*.13))+.03*Math.cos(z*.23));
   col.push(c.r,c.g,c.b);
   if(i<G.columns-1&&j<G.rows-1){const a=j*G.columns+i,b=a+1,d=a+G.columns,cc=d+1;indices.push(a,d,cc,a,cc,b);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.setAttribute('qtCover',new T.Float32BufferAttribute(groundCover,1));
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  const meadow={value:null},finishes=window.TempleFinishes;
  const textureState={ready:false,small:false};
  let requestId=0;
  function requestMeadow(){
   if(!finishes?.load)return;
   const id=++requestId;
   const small=quality==='eco'||(quality!=='hd'&&!!window.navigator?.connection?.saveData);
   finishes.load(T,'meadow',small).then(map=>{
    if(id!==requestId)return;
    const prev=meadow.value;meadow.value=map;
    textureState.ready=true;textureState.small=(map.image?.width??(small?512:1024))<=512;
    if(!prev)material.needsUpdate=true;
   }).catch(()=>{ /* Weather, soil grain and modeled blades also work offline. */ });
  }
  requestMeadow();
  material.customProgramCacheKey=()=> 'coastal-grassland-4-'+Number(!!meadow.value);
  material.onBeforeCompile=s=>{
   s.uniforms.snowCover=snowCover;s.uniforms.qtShelter={value:canopy};
   if(meadow.value)s.uniforms.qtMeadow=meadow;
   s.vertexShader='attribute float qtCover;varying float landCoverage;varying vec3 landPoint;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nlandPoint=(modelMatrix*vec4(transformed,1.)).xyz;landCoverage=qtCover;');
   s.fragmentShader=`varying float landCoverage;varying vec3 landPoint;uniform float snowCover;
    uniform sampler2D qtShelter;
    ${meadow.value?'uniform sampler2D qtMeadow;':''}
    float turfHash(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    float turfGrain(vec2 q){
     vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
     return mix(mix(turfHash(i),turfHash(i+vec2(1.,0.)),f.x),mix(turfHash(i+vec2(0.,1.)),turfHash(i+vec2(1.)),f.x),f.y);
    }
   `+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 fieldPoint=landPoint.xz;
    vec2 shadeUV=(fieldPoint-vec2(${G.x0.toFixed(1)},${G.z0.toFixed(1)}))*vec2(${(sx/size).toFixed(9)},${(sz/size).toFixed(9)});
    float shelter=texture2D(qtShelter,shadeUV).r;
    float viewRange=length(vViewPosition);
    float fieldTone=turfGrain(fieldPoint*.57)-.5;
    float wild=turfGrain(fieldPoint*2.38)-.5;
    float gravel=(turfGrain(fieldPoint*21.)-.5)*(1.-smoothstep(5.,23.,viewRange));
    float fieldMix=clamp(landCoverage+.28*wild*landCoverage*(1.-landCoverage),0.,1.);
    diffuseColor.rgb*=1.+.29*fieldTone+.20*wild+.21*gravel;
    diffuseColor.rgb*=vec3(1.)+vec3(.19,.04,-.17)*fieldTone*fieldMix;
    ${meadow.value?`
    vec2 warp=vec2(fieldTone,wild)*vec2(.11,.018);
    vec3 fineGrass=texture2D(qtMeadow,fieldPoint*.312+warp).rgb;
    vec3 openGrass=texture2D(qtMeadow,mat2(.104,.075,-.075,.104)*fieldPoint+warp.yx).rgb;
    float closeMix=1.-smoothstep(18.,65.,viewRange);
    vec3 detailGrass=mix(openGrass,fineGrass,closeMix*.74);
    float relief=clamp(dot(detailGrass,vec3(.24,.64,.12))*5.5+.49,.51,1.64);
    float visibleTurf=fieldMix*(1.-smoothstep(43.,130.,viewRange));
    diffuseColor.rgb*=mix(1.,relief,visibleTurf*.86);
    diffuseColor.rgb=mix(diffuseColor.rgb,detailGrass*vec3(1.11,1.53,1.36),visibleTurf*(.15+.09*closeMix));
    `:''}
    if(snowCover>0.){
     float drift=.5+.5*sin(landPoint.x*.37+sin(landPoint.z*.21))*cos(landPoint.z*.43);
     float settled=smoothstep(${coastSnowY},${fullSnowY},landPoint.y+drift*.24);
     vec3 blanket=mix(vec3(.70,.80,.90),vec3(.91,.96,1.),drift);
     diffuseColor.rgb=mix(diffuseColor.rgb,blanket,settled*snowCover);
    }
    diffuseColor.rgb*=1.-vec3(.64,.55,.39)*shelter*(1.+wild*.31);
   `);
  };
  const terrain=new T.Mesh(geometry,material);terrain.name='Continuous coastal island terrain';terrain.layers.set(1);terrain.receiveShadow=true;root.add(terrain);
  const sunflowers=window.TempleSunflowers?.create(T,N,root)||null;
  const wishingFlowers=window.TempleWishingFlowers?.create(T,N,root)||null;
  const flowerFields=[sunflowers,wishingFlowers].filter(Boolean);
  for(const field of flowerFields)indexFlowerGeometry(field);
   const dummy=new T.Object3D();
   const forest=window.TempleIslandForest.create(T,world,root,N,{coatSnow,compact:compactMeadow,quality,syncTextures:true});
   const rainforestTrees=authoredRainforestTrees(T,N,root,compactMeadow,coatSnow,forest);
   rainforestTrees.setQuality(quality);
  let seed=74113;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grassLayer=window.TempleGrass.create(T,N,root,{sunflowers,meadowPatch,shade,quality});
  const {grassCapacity,grassWork,grassAssetState}=grassLayer;

  function setQuality(next){
   if(quality===next){
    if(next==='hd'&&(!textureState.ready||textureState.small))requestMeadow();
    return;
   }
   quality=next;
   grassLayer.setQuality(quality);
   rainforestTrees.setQuality(quality);
   requestMeadow();
  }
  function updateView(camera){
    rainforestTrees.updateView(camera);palms?.updateView(camera,quality);
   if(snowCover.value)return;
   // Use each batch's full authored bounds. Close flowers always regain their
   // original geometry. The gap prevents toggling at the edge of a field.
   for(const field of flowerFields){
    let triangles=0;
    for(const {mesh,near,far} of field.lodBatches){
     const distance=mesh.boundingBox.distanceToPoint(camera);
     if(distance>28)mesh.geometry=far;
     else if(distance<22)mesh.geometry=near;
     triangles+=mesh.count*mesh.geometry.index.count/3;
    }
    field.state.selectedTriangles=triangles;
   }
   grassLayer.updateView(camera);
  }
  const pebbleMat=new T.MeshStandardMaterial({color:0x8f9585,roughness:1}),stones=[];
  coatSnow(pebbleMat,'smoothstep('+coastSnowY+','+fullSnowY+',p.y)');
  for(let i=0;i<60;i++){const a=rand()*Math.PI*2,r=.85+rand()*.08,x=Math.cos(a)*180*r,z=125+Math.sin(a)*210*r,y=N.islandHeight(x,z);if(y<G.seaY+.6||(z<-45&&Math.abs(x)<42))continue;dummy.position.set(x,y+.1,z);dummy.rotation.set(rand(),rand()*6.28,rand());dummy.scale.set(.25+rand()*.9,.16+rand()*.4,.35+rand()*.75);dummy.updateMatrix();if(x>-127||z<130||z>170)stones.push(dummy.matrix.clone());}
  const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),pebbleMat,stones.length);pebbles.name='Scattered beach stones';pebbles.layers.set(1);pebbles.castShadow=pebbles.receiveShadow=true;stones.forEach((m,i)=>pebbles.setMatrixAt(i,m));root.add(pebbles);
  function setWeather(mode){
   const snowing=mode==='snow';snowCover.value=Number(snowing);tracks.setActive(snowing);
    forest?.setWeather(mode);
   grassLayer.setWeather(mode);
   for(const field of flowerFields)field.root.visible=!snowing;
  }
   return {terrain,root,forest,treesReady:rainforestTrees.ready,ready:forest?.ready||Promise.resolve(),state:{ready:true,version:G.version,triangles:indices.length/3,trees:N.islandTrees.length,palms:palms?.count||0,forest:forest?.state??null,paths:N.islandForest?.paths.length??0,grassAssets:grassAssetState,textures:textureState,grassCapacity,get compactMeadow(){return quality==='eco';},grassMode:'meadow-blades-and-clover',vegetation:forest.state.canopy,rainforest:rainforestTrees.state,get grassTrianglesPerClump(){return grassAssetState.farTriangles;},grassWork,oldIslandRetired:true,oldWalkwayRetired:true,sunflowers:sunflowers?.state??null,wishingFlowers:wishingFlowers?.state??null,snow:tracks.state},
   coatSnow,coatRoofSnow:(material,minimumY)=>coatSnow(material,`smoothstep(${minimumY.toFixed(2)},${(minimumY+.55).toFixed(2)},p.y)`,true),coatOpenStone:material=>coatSnow(material,openStone),setWeather,setQuality,trackWalk:tracks.walk,trackAnimal:tracks.animal,updateView,
    update:(dt,time)=>{grassLayer.update(time);palms?.update(time);tracks.update(time);forest.update(time);rainforestTrees.update(time);sunflowers?.update(time);wishingFlowers?.update(time);}};
 }};
})();
;
(function(){
 'use strict';
 // Share scanned geometry across all pavilions. The old west shell keeps
 // the same source foundation while its new name, glazing and position are independent.
 const pavilions=layout=>[...layout.sideHalls.map(h=>h.id==='scripture'?{...h,id:'wenchang'}:h),layout.library];
 // Glaze, cinnabar lacquer and worn gilding.
 // Classify the atlas in linear light. All detail follows object space so that
 // a half-scale pavilion gets the same number of courses as the main hall.
 function porcelain(T,material,hall,grain,lampLight){
  const glaze={main:0x306973,scripture:0x46678f,wenchang:0x2a5956,tea:0x437f70}[hall];
  const before=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-celadon-v1';
  material.userData.porcelain=hall;
  material.onBeforeCompile=function(s,renderer){
   before.call(this,s,renderer);
   s.uniforms.qiGlaze={value:new T.Color(glaze)};
   s.uniforms.qtGrain=grain;
   s.uniforms.qtLantern=lampLight;
   s.vertexShader='varying vec3 qtHouse;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n qtHouse=position+vec3(0.,3.191,0.);');
   s.fragmentShader='uniform float qtLantern; varying vec3 qtHouse; uniform vec3 qiGlaze; uniform sampler2D qtGrain;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 qc=diffuseColor.rgb;
    vec3 qp=qtHouse;
    vec2 qa=abs(qp.xz-vec2(.09,-2.18));
    float qy=qp.y;
    float qlum=dot(qc,vec3(.25,.60,.15));
    float qblue=(qc.b-qc.r)/(qc.b+qc.r+.018);
    float qtRoof=smoothstep(13.7,14.75,qy)*smoothstep(-.12,.29,qblue);
    float qgold=smoothstep(.26,.56,qc.g/(qc.r+.008))*smoothstep(.14,.52,(qc.g-qc.b)/(qc.g+.01))*smoothstep(.054,.43,qc.r);
    float qwhite=smoothstep(.26,.7,qc.b/(qc.r+.018))*smoothstep(.20,.58,qlum);
    float qred=smoothstep(.16,.7,-qblue)*smoothstep(.01,.08,qc.r)*(1.-qgold)*(1.-qwhite);
    // Wood pores run up posts and turn along the grain of lintels.
    float qface=qa.x-qa.y>5.2?qp.z:qp.x;
    vec2 quv=vec2(qface,qp.y);
    vec2 qwoodUV=(qy>10.1||qy<2.9)?quv.yx:quv;
    vec3 qgrain=texture2D(qtGrain,qwoodUV*vec2(.33,.092)).rgb;
    float qpore=clamp(dot(qgrain,vec3(.8,.58,.28))-.35,-.35,.45);
    vec3 qwood=vec3(.435,.053,.027)*(.24+clamp(qc.r*1.43,0.,1.55))*(1.+qpore*.65);
    vec3 qplaster=vec3(1.,.906,.716)*(.26+qlum*.82+qpore*.10);
    vec3 qbrass=vec3(1.,.575,.166)*(.16+qc.r*.94);
    qc=mix(qc,qwood,.76*qred);
    qc=mix(qc,qplaster,.72*qwhite*(1.-qtRoof));
    qc=mix(qc,qbrass,qgold*.85);
    // Continuous ceramic joints across UV seams. Analytic antialiasing
    // fades the overlap relief before a course projects below two pixels.
    float pitch=qa.y;
    if(qy<21.35) pitch=qp.z>15.6&&qa.x<9.3?qa.x:max(qa.x-5.,qa.y);
    float course=pitch*1.26-qy*.69;
    float band=fract(course), radius=max(fwidth(course),.002);
    float joint=(1.-smoothstep(.014,.045+radius,min(band,1.-band)))*(1.-smoothstep(.16,.62,radius));
    float lip=(1.-smoothstep(.025,.055+radius,abs(band-.10)))*(1.-smoothstep(.11,.54,radius));
    float qtileLight=.22+clamp(6.2*qlum,0.,2.1);
    vec3 qtile=qiGlaze*qtileLight*(1.-joint*.34+lip*.18+qpore*.24);
    qc=mix(qc,qtile,.94*qtRoof);
    // Warm centre of the paired silk lanterns on the main scan, fading
    // before the bronze collars and the tassels.
    float falloff=length((vec3(qa.x,qy,qp.z)-vec3(7.68,9.43,19.73))*vec3(.93,.65,.99));
    float silk=1.-smoothstep(.65,1.34,falloff);
    totalEmissiveRadiance+=silk*qtLantern*vec3(1.,.276,.065)*(.28+1.66*qlum);
    diffuseColor.rgb=qc;
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.51,qred);
    roughnessFactor=mix(roughnessFactor,.34,qgold);
    roughnessFactor=mix(roughnessFactor,.31+.18*joint,qtRoof);
   `).replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    metalnessFactor=mix(metalnessFactor,.35,qgold);
   `);
  };
 }
 // New joinery uses the dimensions of the uploaded scan at floor level.
 // Batch the surrounds and painted panels independently. Local +Z is outward
 // on each wall. Nothing here contributes a collider or narrows an opening.
 function joinery(T,group,layout,state,lampLight){
  const compact=!!window.TempleGate?.eco||(!window.TempleGate?.hd&&(
   window.navigator?.connection?.saveData||window.navigator?.deviceMemory<=4||window.navigator?.hardwareConcurrency<=4));
  const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,side:T.DoubleSide});
  trim.name='Polished hardwood, warm paper and gilt window tracery';
  trim.customProgramCacheKey=()=>'qt-silk-window-v1';
  trim.onBeforeCompile=s=>{
   s.uniforms.qtLantern=lampLight;
   s.fragmentShader='uniform float qtLantern;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float qiPaper=step(.79,vColor.r)*step(.56,vColor.g);
    float qiGilt=step(.56,vColor.r)*(1.-qiPaper);
    float qiTint=clamp(abs(normalize(vNormal).z),0.,1.);
    totalEmissiveRadiance+=qiPaper*(vec3(.119,.041,.009)+qtLantern*vec3(.57,.154,.032))*(.62+.38*qiTint);
   `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.36,qiGilt);')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=.3*qiGilt;');
  };
  const paint=new T.MeshStandardMaterial({color:0x18504b,metalness:.09,roughness:.52});
  paint.name='Mineral pigment friezes';
  const painted=state.joinery={halls:[],compact,painted:false};
  const load=small=>TempleAssets.texture(T,'assets/beam-danqing'+(small?'-small':'')+'.webp');
  load(compact).catch(()=>load(!compact)).then(tex=>{
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=compact?2:8;
   paint.map=tex;paint.color.set(0xf6ebd9);paint.emissiveMap=tex;
   paint.emissive.set(0xffd3a4);paint.emissiveIntensity=.12;
   if(!compact){paint.bumpMap=tex;paint.bumpScale=.018;}
   paint.needsUpdate=true;painted.painted=true;
  }).catch(()=>{painted.fallback=true;});

  const dark=0x451e18,cinnabar=0x8e3020,jade=0x134347,gold=0xe4ad58,paper=0xf9d694,edge=0xa5632e;
  const palette=new Map();
  const solid=()=>({p:[],c:[],idx:[],uv:[]});
  let wall=0,parts,art,windows;
  function quad(target,a,b,c,d,color,uv){
   const j=target.p.length/3;
   for(const v of [a,b,c,d]){
    const [x,y,z]=v;
    if(wall===0)target.p.push(x,y,z);
    if(wall===1)target.p.push(z,y,-x);
    if(wall===2)target.p.push(-x,y,-z);
    if(wall===3)target.p.push(-z,y,x);
   }
   if(uv)target.uv.push(...uv);
   else{
    if(!palette.has(color))palette.set(color,new T.Color(color).toArray());
    const rgb=palette.get(color);
    for(let k=0;k<4;k++)target.c.push(...rgb);
   }
   target.idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  // Solid frame sections bridge the irregular scan. Each tracery strip
  // has two glancing bevels instead of coplanar lines on a flat window.
  function box(x,y,z,w,h,depth,color){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+depth/2,k=z-depth/2;
   const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f],E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k];
   for(const q of [[A,B,C,D],[B,F,G,C],[F,E,H,G],[E,A,D,H],[D,C,G,H],[E,F,B,A]])quad(parts,...q,color);
  }
  function fillet(x,y,u,v,z,w,col){
   const l=Math.hypot(u-x,v-y),dx=(y-v)*w/(2*l),dy=(u-x)*w/(2*l);
   const A=[x-dx,y-dy,z],B=[u-dx,v-dy,z],C=[u+dx,v+dy,z],D=[x+dx,y+dy,z];
   if(compact){quad(parts,A,B,C,D,col);return;}
   const E=[x,y,z+w*.38],F=[u,v,z+w*.38];
   quad(parts,A,B,F,E,col);quad(parts,E,F,C,D,col);
  }
  function bloom(x,y,z,radius){
   const at=(i,r)=>[x+r*radius*Math.cos(i*Math.PI/16),y+r*radius*Math.sin(i*Math.PI/16)];
   const arc=(a,b,c,d,w,col)=>fillet(...at(a,b),...at(c,d),z,w*radius,col);
   for(let i=0;i<32;i++){
    arc(i,1,i+1,1,.115,dark);
    if(!compact)arc(i,.863,i+1,.863,.049,gold);
    if(i%4===0){
     arc(i,.80,i+1,.67,.070,dark);arc(i+1,.67,i+2,.37,.070,dark);
     arc(i+2,.37,i+3,.67,.070,dark);arc(i+3,.67,i+4,.80,.070,dark);
     arc(i,.28,i+4,.28,.10,gold);
    }
   }
  }
  function windowBay(x,z,w=4.66){
   const y=7.3,h=6.65;
   windows++;
   // Deep reveal, bevelled lacquer frame, gilt beading, rice paper and lattice.
   box(x,y,z-.38,w+.24,h+.20,.7,dark);
   box(x,y,z-.039,w-.31,h-.34,.064,paper);
   for(const a of [-1,1]){
    box(x+a*w*.5,y,z,.24,h+.22,.32,cinnabar);
    box(x,y+a*h*.5,z,w-.24,.235,.32,cinnabar);
    box(x+a*(w*.5-.17),y,z+.07,.072,h-.25,.12,gold);
    box(x,y+a*(h*.5-.17),z+.07,w-.24,.072,.12,gold);
    box(x,y+a*(h*.5+.18),z-.06,w+.64,.16,.54,dark);
    box(x,y+a*(h*.5+.18),z+.223,w+.46,.056,.04,edge);
   }
   const half=w*.5-.19,r=Math.min(half*.85,1.61);
   const line=(a,b,c,d,width=.092,color=dark)=>fillet(x+a,y+b,x+c,y+d,z+.016,width,color);
   for(const sign of [-1,1]){
    const t=2.02*sign;
    line(-half,t,half,t,.15);
    for(const m of [-1,1]){
     const q=m*(half-.25);
     line(q,-3.13,q,3.13,.105);
     const p=m*(r+.02);
     line(p,-2,p,2,.092);
     line(p,.86*sign,m*r*.85,.86*sign);
     line(m*r*.56,sign*2.02,m*r*.56,sign*r*.79,.105);
     const corner=m*(half-.43);
     line(corner,sign*1.8,corner,sign*1.45,.09,edge);
     line(corner,sign*1.8,corner-m*.38,sign*1.8,.09,edge);
    }
    const step=half/3;
    for(let i=-3;i<3;i++){
     const a=i*step,b=(i+.5)*step,c=(i+1)*step;
     line(a,2.55*sign,b,3.1*sign);line(b,3.1*sign,c,2.55*sign);
     line(a,2.55*sign,b,2.08*sign);line(b,2.08*sign,c,2.55*sign);
    }
   }
   bloom(x,y,z+.067,r);
  }
  function frieze(x,y,z,w,h,row,depth=.56){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
   box(x,y,z-depth/2-.02,w+.16,h+.16,depth,dark);
   const [v1,v2]=[[.687,.996],[.324,.669],[.006,.303]][row];
   quad(art,[l,b,z],[r,b,z],[r,t,z],[l,t,z],null,[.003,v1,.997,v1,.997,v2,.003,v2]);
   for(const a of [-1,1]){
    box(x,y+a*(h/2+.04),z+.016,w+.18,.09,.105,edge);
    box(x,y+a*(h/2+.135),z-.065,w+.28,.11,.28,jade);
    box(x+a*(w/2+.045),y,z+.009,.086,h,.09,gold);
   }
  }
  function lineRoof(){
   // Dark boarding just under the measured upper roof profile, covering
   // scan pinholes while leaving the upturned silhouettes untouched.
   wall=0;
   const rows=[[0,30.45],[1.4,29.1],[3.5,27.13],[5.7,25.65],[8.4,24.51],[10.4,23.89],[12,23.43],[13.5,23.08]];
   for(const sign of [-1,1]){
    for(let j=1;j<rows.length;j++){
     const [d0,y0]=rows[j-1],[d1,y1]=rows[j];
     const z0=-2.17+sign*d0,z1=-2.17+sign*d1;
     quad(parts,[-14.18,y0,z0],[-14.18,y1,z1],[14.18,y1,z1],[14.18,y0,z0],0x142e31);
    }
   }
   // Four separate returns stay outside the roof envelope above the nave.
   for(const sign of [-1,1]){
    box(.08,20.57,sign<0?-13.38:11.96,31.82,3.61,.45,0x3c1d17);
    box(.08+sign*15.78,20.57,-.71,.38,3.61,24.90,0x3c1d17);
   }
  }
  function createBatch(data,mat,name,parent){
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
   if(data.uv.length)geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
   else geometry.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
   geometry.setIndex(data.idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
   const mesh=new T.Mesh(geometry,mat);mesh.name=name;mesh.layers.set(1);mesh.receiveShadow=true;
   parent.add(mesh);
   return data.idx.length/3;
  }
  for(const hall of [{id:'main',scale:1,x:0,z:0},...pavilions(layout)]){
   const {x,z,id,scale}=hall,main=id==='main';
   const root=new T.Group();root.name='Painted joinery';root.layers.set(1);
   root.position.set(x,(hall.y??0)-layout.assetOffsetY,z);root.scale.setScalar(scale);group.add(root);
   parts=solid();art=solid();windows=0;
   lineRoof();
   for(wall=0;wall<4;wall++){
    const side=wall%2===1,front=wall===0;
    const plane=side?21.26:front?15.91:16.94;
    // Three small framed fields beneath the upper brackets. Their
    // ends coincide with the pillars, leaving the capitals exposed.
    const s=side?1.93:0;
    const u=side?8.06:8.95;
    const base=wall===0?12.69:wall===2?14.17:16.83;
    const shift=wall===3?-s:s;
    for(let k=-1;k<=1;k++)frieze(shift+k*u,19.47,base,u-.44,.89,2,.80);
    if(front&&!main){
     // Raised side-hall front walls sit ahead of the half-scale scans.
     for(const sign of [-1,1]){
      const x=sign*12.94;
      bloom(x,5.30,17.21,1.77);
      frieze(x,10.98,17.18,12.9,2.38,id==='scripture'?0:1,.28);
      for(const q of [-1,1]){
       box(x+q*4.38,4.88,16.942,.14,7.28,.075,edge);
       box(x+q*4.61,4.88,16.962,.21,7.28,.111,dark);
      }
      frieze(x,1.60,17.01,8.36,1.10,2,.17);
     }
     continue;
    }
    if(front&&main){
     // The old sill was fused to the foot of the fractured entrance post.
     // Tuck its replacement behind the lattice and into the new lacquer.
     for(const sign of [-1,1]){
      const bay=sign*14.9;
      box(bay,6.35,15.64,10.43,9.95,.25,0xe3c7a1);
      box(bay,2.50,15.766,10.42,2.28,.136,0x762d20);
      for(const y of [1.50,3.54]){
       box(bay,y,15.82,10.45,.205,.168,dark);
       box(bay,y+.011,15.908,10.43,.046,.023,edge);
      }
      for(const shift of [-3.35,0,3.35]){
       box(bay+shift,2.52,15.84,3.18,1.66,.044,0x4b231c);
       box(bay+shift,2.52,15.867,3.03,1.51,.036,0x833927);
      }
     }
    }
    const centers=side?[-6.43,7.54]:[-14.44,14.44];
    for(const a of centers){
     const bx=wall===3?-a:a;
     windowBay(bx,plane,side?5.76:4.69);
     frieze(bx,12.23,plane+.39,side?11.15:8.49,1.75,side?2:0);
    }
    if(!side){
     if(!front)windowBay(0,plane,7.7);
     frieze(0,12.16,plane+.40,11.54,2.05,1);
    }
   }
   const triangles=createBatch(parts,trim,'Gilt lattice and roof lining',root)+createBatch(art,paint,'Lotus and phoenix friezes',root);
   state.triangles+=triangles;
   painted.halls.push({id,triangles,windows,paintings:art.idx.length/6});
  }
 }
 // The existing snow finish supplies world coordinates on outdoor stone.
 // Reuse the sky's mipmapped noise for the broken water film. No capture
 // camera, screen copy, extra light or transparent overlay is needed.
 function rainOnStone(T,landscape,layout){
  const rain={value:0},sky={value:new T.Color()},grain={value:null};
  const lamps=layout.forecourtLanterns.filter(([x])=>x>0).map(([x,z,y])=>new T.Vector3(x,y+1.065,z));
  landscape.setWetStone=(weather,time,horizon,map)=>{
   rain.value=weather==='rain'?(time==='night'?1:time==='sunset'?.78:.54):0;
   sky.value.copy(horizon);
   grain.value=map;
  };
  landscape.coatWetStone=(material,terrace=false)=>{
   const prepare=material.onBeforeCompile,key=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>key+'-wet-stone-'+terrace;
   material.onBeforeCompile=function(s,renderer){
    prepare.call(this,s,renderer);
    Object.assign(s.uniforms,{qtRainLamp:rain,qtWetSky:sky,qtFilmMap:grain});
    if(terrace){
     s.vertexShader='attribute vec3 stoneLamp; varying vec3 qtLamp;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nqtLamp=stoneLamp;');
    }else s.uniforms.qtCourt={value:lamps};
    s.fragmentShader=`
     uniform float qtRainLamp;
     uniform vec3 qtWetSky;
     uniform sampler2D qtFilmMap;
     ${terrace?'varying vec3 qtLamp;':'uniform vec3 qtCourt[2];'}
    `+s.fragmentShader.replace('#include <lights_physical_fragment>',`
     if(qtRainLamp>0.){
      vec3 qs=snowPoint;
      float topStone=smoothstep(.48,.84,dot(nonPerturbedNormal,viewMatrix[1].xyz));
      float pool=texture2D(qtFilmMap,qs.xz*.137).r;
      float ripple=texture2D(qtFilmMap,vec2(qs.x*.75+qs.z*.41,qs.z*1.67)).r;
      float uneven=smoothstep(.29,.69,pool*.69+ripple*.31);
      float seams=smoothstep(.045,.19,diffuseColor.g);
      float film=(.13+.87*uneven)*seams*topStone;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.61,.64)-.18*film,topStone);
      roughnessFactor=mix(roughnessFactor,.24,film);
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 v=normalize(cameraPosition-qs);
      vec3 ray=reflect(-v,n);
      float edge=1.-clamp(dot(n,v),0.,1.);
      float fresnel=.027+.54*edge*edge*edge*edge*edge;
      // The soft light streak moves toward the camera as it approaches a lamp.
      ${terrace?'vec3 lamp=qtLamp;':`
       vec3 lamp=abs(qs.x)<.5*(qtCourt[0].x+qtCourt[1].x)?qtCourt[0]:qtCourt[1];
       if(qs.x<0.)lamp.x=-lamp.x;`}
      vec3 dl=lamp-qs;
      float rr=max(dot(dl,dl),.01);
      float streak=smoothstep(.89,.998,dot(ray,dl*inversesqrt(rr)));
      float gold=(.042+.41*streak)*qtRainLamp*(1.-smoothstep(8.,38.,rr))/(1.+.14*rr);
      totalEmissiveRadiance+=film*(qtWetSky*fresnel+vec3(1.,.392,.103)*gold);
     }
     #include <lights_physical_fragment>`);
   };
  };
 }
 window.TempleExterior={create(T,world){
  const nav=window.TempleNavigation,layout=nav.templeSceneLayout;
  const group=new T.Group();group.name='Temple exterior on stone platform';group.position.y=layout.assetOffsetY;world.scene.add(group);
  const sharedCameraGeometry=new Map();
  let cameraQuery=null;
  async function indexVisibility(){
   await TempleAssets.yieldFrame();
   group.updateMatrixWorld(true);
   const start=performance.now();
   cameraQuery=await TempleCameraQuery.create(T,[...group.children.filter(o=>o.isMesh),...(landscape?[landscape.terrain]:[])],sharedCameraGeometry);
   state.cameraQuery={mode:'bvh',meshes:cameraQuery.meshes,trees:cameraQuery.trees,buildThread:cameraQuery.buildThread,buildMs:performance.now()-start};
  }
  function clearDistance(from,to,padding=.22){return cameraQuery?cameraQuery.clearDistance(from,to,padding):from.distanceTo(to);}
  const state={ready:false,error:null,triangles:0,templeTriangles:0,islandTriangles:0,platformTop:layout.floorY,railingsRemoved:false,roomReservesReady:false};
  const stone=new T.MeshStandardMaterial({color:0xbdb6a7,roughness:.96,metalness:0});
  const paving=new T.MeshStandardMaterial({color:0xaba79d,roughness:.91,metalness:0});
  const entryStone=new T.MeshStandardMaterial({color:0x918c85,roughness:.86,metalness:.03});
  const pathReady=TempleAssets.texture(T,'assets/entrance-step-paving.jpg').then(texture=>{
   texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;
   paving.color.set(0xffffff);paving.map=texture;paving.bumpMap=texture;paving.bumpScale=.035;paving.needsUpdate=true;
  }).catch(error=>{state.pavingError=String(error.message||error);});
  const landscape=window.TempleIslandLandscape.create(T,world,group);world.landscape=landscape;state.landscape=landscape.state;
  const roofs=world.architecture?.shell?.meshes.filter(mesh=>mesh.userData.role==='roof')??[];
  for(const material of new Set(roofs.map(mesh=>mesh.material)))landscape.coatRoofSnow(material,5.8);
  landscape.coatOpenStone(stone);landscape.coatOpenStone(paving);landscape.coatOpenStone(entryStone);
  rainOnStone(T,landscape,layout);
  landscape.coatWetStone(paving);
  function slab(w,h,d,x,y,z,mat=stone){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.layers.set(1);m.receiveShadow=true;group.add(m);return m;}
  const platformMaterial=stone;
  function worldStoneUV(mesh,repeat=9){const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,uv=[];for(let i=0;i<p.count;i++){const x=p.getX(i)+mesh.position.x,y=p.getY(i)+mesh.position.y,z=p.getZ(i)+mesh.position.z;uv.push((Math.abs(n.getX(i))>.6?z:x)/repeat,(Math.abs(n.getY(i))>.5?z:y)/repeat);}mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return mesh;}
  function entryStoneUV(mesh){
   // UV swatches measured on the original plinth cap and front riser.
   const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[];
   g.computeBoundingBox();
   const {min,max}=g.boundingBox;
   for(let i=0;i<p.count;i++){
    const top=Math.abs(n.getY(i))>.5,side=Math.abs(n.getX(i))>.5;
    const x=(p.getX(i)-min.x)/(max.x-min.x),y=(p.getY(i)-min.y)/(max.y-min.y),z=(p.getZ(i)-min.z)/(max.z-min.z);
    if(top)uv.push(.112+x*.033,.681+z*.005);
    else uv.push(.475+(side?z:x)*.006,.2465+y*.005);
   }
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }
  const mainSill=world.architecture?.entryFrame?.root?.getObjectByName('Entry frame flush stone sill');
  if(mainSill){
   mainSill.geometry=mainSill.geometry.clone();
   mainSill.material=entryStone;
   entryStoneUV(mainSill);
  }
  // Keep the hidden foundation below the lowered timber floor, not above it.
  // No broad legacy slab: its uncovered edges stood above the new grass.
  // Extend the original facade's white stone footings down to the lowered floor.
  // The L-shaped returns stay outside the doorway and its wider outdoor path.
  const footingStone=new T.MeshStandardMaterial({color:0xaaa394,roughness:.96});
  landscape.coatOpenStone(footingStone);
  const stoneFinish=window.TempleFinishes;
  const grain={value:null},lampLight={value:.1};
  function setLanternLight(value){lampLight.value=value;}
  if(stoneFinish?.load)void stoneFinish.load(T,'timber').then(base=>{
   const map=base.clone();
   map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.needsUpdate=true;
   grain.value=map;
  }).catch(()=>{});
  if(stoneFinish){
   void stoneFinish.apply(T,stone,'stone',{tint:0xbec8c2,bump:.048,roughness:.89});
   void stoneFinish.apply(T,footingStone,'stone',{tint:0xb7beb6,bump:.028,roughness:.94});
   pathReady.then(()=>stoneFinish.load(T,'stone')).then(aggregate=>{
    const bump=aggregate.clone();bump.wrapS=bump.wrapT=T.MirroredRepeatWrapping;bump.repeat.set(2.8,2.8);bump.needsUpdate=true;
    paving.bumpMap=bump;paving.bumpScale=.025;paving.roughness=.78;paving.needsUpdate=true;
    entryStone.bumpMap=bump;entryStone.bumpScale=.019;entryStone.needsUpdate=true;
   }).catch(()=>{});
  }
  // All three perimeter bases are generated below from shared foundation
  // surfaces. The former front-only solid boxes had no matching navigation.
  state.foundations=layout.foundations.map(h=>({id:h.id,top:h.top,sourceCutoff:h.cutoff,sharedCollision:true}));
  // Visual structure is generated from the same world-space faces used by navigation.
  // Convert world Y once because the retained user assets are under a translated root.
  const surfaceInset=layout.character.groundInset,structureThickness=.6;
  const names={ramp:'Three stone stair flights with two rest landings',connector:'Connected stone walkway'};
  for(const surface of nav.templeGetStructure()){
   const top=surface.vertices.map(([x,y,z])=>{
    // Close the exposed recess edges up to the measured stone cap.
    const edge=surface.recesses?.some(([x0,x1,z0,z1])=>x>=x0-1e-6&&x<=x1+1e-6&&z>=z0-1e-6&&z<=z1+1e-6);
    const height=surface.originalStone&&!edge?Math.min(y-.22,surface.backingHeight):y;
    return [x,height-layout.assetOffsetY-surfaceInset,z];
   });
   const bottom=top.map(([x,y,z])=>[x,y-(surface.thickness??structureThickness),z]);
   const positions=[...top,...bottom].flat(),indices=[...surface.indices],count=top.length,edges=new Map();
   for(let i=0;i<surface.indices.length;i+=3){
    const [a,b,c]=surface.indices.slice(i,i+3);indices.push(c+count,b+count,a+count);
    for(const [from,to] of [[a,b],[b,c],[c,a]]){
     const key=Math.min(from,to)+','+Math.max(from,to);
     if(edges.has(key))edges.delete(key);else edges.set(key,[from,to]);
    }
   }
   // Only boundary edges receive sides: adjacent top triangles share no internal wall.
   for(const [a,b] of edges.values())indices.push(a,b+count,b,a,a+count,b+count);
   let geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);if(surface.originalStone)geometry.setAttribute('uv',new T.Float32BufferAttribute([...surface.uv,...surface.uv],2));geometry=geometry.toNonIndexed();geometry.computeVertexNormals();
   const paved=!surface.originalStone && (surface.id.startsWith('entry-')||surface.id.startsWith('court-'));
   const mesh=new T.Mesh(geometry,surface.stoneAtlas?entryStone:paved?paving:stone);
   mesh.name=names[surface.id]||'Level stone entrance apron '+surface.id;
   mesh.userData.structureId=surface.id;mesh.layers.set(1);mesh.receiveShadow=true;
   if(surface.originalStone){mesh.userData.originalStoneRepair=true;mesh.name=surface.id;}
   else if(surface.stoneAtlas)entryStoneUV(mesh);
   else worldStoneUV(mesh,paved?4.8:9);
   group.add(mesh);
  }
  const hemi=new T.HemisphereLight(0xe9d7b4,0x514638,2);hemi.layers.set(1);world.scene.add(hemi);
  const key=new T.DirectionalLight(0xffe3b5,2.1);key.position.set(-22,45,22);key.layers.set(1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:.1,far:120});key.shadow.camera.layers.set(1);key.shadow.normalBias=.025;world.scene.add(key,key.target);
  function focusShadows(point){const coastal=Math.abs(point.x)>70||point.z>65||point.z<-35,x=coastal?point.x:0,z=coastal?point.z:0,y=coastal?(nav.islandHeight(x,z)||0):0;key.target.position.set(x,y,z);key.position.set(x-22,y+45,z+22);key.target.updateMatrixWorld();}

  // Share immutable vertex arrays. Each building owns its clipping, groups and index selection.
  function shellView(geometry){
   const g=new T.BufferGeometry();
   for(const [name,attribute] of Object.entries(geometry.attributes))g.setAttribute(name,attribute);
   g.setIndex(geometry.index);
   return g;
  }
  function restoreOriginalStone(source,options,cutoff){
   source.updateWorldMatrix(true,false);const g=shellView(source.geometry),p=g.attributes.position,idx=g.index,kept=[],v=new T.Vector3();
   for(let i=0;i<idx.count;i+=3){let low=false;for(let j=0;j<3;j++){v.fromBufferAttribute(p,idx.getX(i+j)).applyMatrix4(source.matrixWorld);if(v.y<cutoff)low=true;}if(low)kept.push(idx.getX(i),idx.getX(i+1),idx.getX(i+2));}
   g.setIndex(kept);const sourceMaterial=Array.isArray(source.material)?source.material[0]:source.material;
   const material=new T.MeshStandardMaterial({map:sourceMaterial.map,roughness:.86,metalness:.03,side:T.DoubleSide});
   const f=window.TempleInteriorFinish.create(T).applySourceShell(g,material,{...options,floorCutoff:null,cutouts:[...(options.cutouts||[]),[-1000,1000,cutoff,1000,-1000,1000]]});
   landscape.coatOpenStone(material);
   const skin=new T.Mesh(g,f.materials);skin.name=source.name+' original stone skin';skin.position.copy(source.position);skin.scale.copy(source.scale);skin.layers.set(1);skin.receiveShadow=true;skin.castShadow=false;skin.userData.templeInteriorClip=f.clip;group.add(skin);
  }
  function extractScanSection(source,bounds,scale,offset){
   const [xmin,xmax,ymin,ymax,zmin,zmax]=bounds;
   const {position,normal,uv}=source.attributes,idx=source.index;
   const remap=new Map(),vertices=[],normals=[],coords=[],indices=[];
   for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
    const x=(position.getX(a)+position.getX(b)+position.getX(c))*scale/3;
    const y=(position.getY(a)+position.getY(b)+position.getY(c))*scale/3+offset;
    const z=(position.getZ(a)+position.getZ(b)+position.getZ(c))*scale/3;
    if(x<xmin||x>xmax||y<ymin||y>ymax||z<zmin||z>zmax)continue;
    for(const vertex of [a,b,c]){
     if(!remap.has(vertex)){
      remap.set(vertex,vertices.length/3);
      vertices.push(position.getX(vertex),position.getY(vertex),position.getZ(vertex));
      normals.push(normal.getX(vertex),normal.getY(vertex),normal.getZ(vertex));
      coords.push(uv.getX(vertex),uv.getY(vertex));
     }
     indices.push(remap.get(vertex));
    }
   }
   if(!indices.length)return null;
   const section=new T.BufferGeometry();
   section.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   section.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
   section.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
   section.setIndex(indices);section.computeBoundingSphere();
   return section;
  }
  // Rebuild fractured shafts in the coordinate system of the original scan.
  // A single continuous, capped profile spans the stone foot, the bronze
  // collars and the lacquer. Keep the inner edge behind the room lining.
  function sealColumns(h,envelope){
   const main=h.id==='main',p=[],c=[],idx=[],tint=new T.Color(),count=32;
   let shafts=0;
   function pillar(x,z){
    const first=p.length/3;
    const stone=0x93806a,dark=0x4a2016,brass=0xc08a49,edge=0xf0c47b,red=0x9c3420;
    const profile=[
     [1.32,1.3,stone,.68],[1.68,1.30,stone,1.0],[1.73,1.33,stone,1.18],
     [1.84,1.33,stone,.97],[1.91,1.24,stone,.76],[1.98,1.225,dark,.72],
     [2.04,1.265,brass,.86],[2.12,1.265,edge,1],[2.19,1.225,brass,.82],
     [2.25,1.276,dark,.8],[2.64,1.275,red,.82],[2.68,1.29,brass,.91],
     [2.73,1.29,brass,1],[2.77,1.247,red,.93],[3.32,1.121,red,1.02],
     [9.44,1.094,red,.97],[10.61,1.102,red,.68],[10.67,1.14,brass,.83],
     [10.735,1.14,brass,1.15],[10.79,1.12,dark,.81],[11.28,1.16,red,.73],
     [11.36,1.23,dark,.7],[11.50,1.23,brass,.79],[11.6,1.17,dark,.8],[12.32,1.14,dark,.57]
    ];
    // Keep every ring concentric at the original radius, including the wall side.
    for(const [j,[height,radius,colour,lum]] of profile.entries()){
     for(let k=0;k<count;k++){
      const a=k*Math.PI*2/count,dx=radius*Math.sin(a),dz=radius*Math.cos(a);
      const u=x+dx,v=z+dz;
      const shade=lum*(1+.038*Math.cos(9*a+.08*height)+.026*Math.sin(13*a-.22*height));
      p.push(u,height,v);tint.setHex(colour).multiplyScalar(shade);
      c.push(tint.r,tint.g,tint.b);
      if(j){
       const lo=first+(j-1)*count+k,hi=first+(j-1)*count+(k+1)%count;
       idx.push(lo,hi,hi+count,lo,hi+count,lo+count);
      }
     }
    }
    for(const j of [0,profile.length-1]){
     const mid=p.length/3;
     p.push(x,profile[j][0],z);tint.setHex(profile[j][2]).multiplyScalar(.62);
     c.push(tint.r,tint.g,tint.b);
     for(let k=0;k<count;k++){
      const a=first+j*count+k,b=first+j*count+(k+1)%count;
      if(j)idx.push(mid,a,b);else idx.push(mid,b,a);
     }
    }
    shafts++;
   }
   for(const x of [-20.53,-9.12,9.23,20.66]){
    const corner=Math.abs(x)>19;
    // The raised front of a pavilion has its own new solid posts.
    if(main||corner)pillar(x,15.405);
    pillar(x,-16.46);
   }
   pillar(-20.54,-1.96);pillar(20.68,-1.96);
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
   geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
   const lacquer=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.09});
   const posts=new T.Mesh(geometry,lacquer);
   // These round replacement posts share the scan's room boundary, but
   // retain their own stone feet below the scan's foundation cutoff.
   const finish=window.TempleInteriorFinish.create(T).applySourceShell(geometry,lacquer,{envelope});
   posts.customDepthMaterial=finish.depthMaterial;
   posts.customDistanceMaterial=finish.distanceMaterial;
   posts.userData.templeInteriorClip=finish.clip;
   posts.name=h.id+' · 封合檐柱';posts.layers.set(1);
   posts.position.set(h.x,(h.y??0)-layout.assetOffsetY,h.z);posts.scale.setScalar(h.scale);
   posts.receiveShadow=posts.castShadow=true;posts.userData.shafts=shafts;
   group.add(posts);
   state.sealedColumns=(state.sealedColumns||0)+shafts;state.triangles+=idx.length/3;
  }
  // Scan-space sockets, in full-size metres measured from the walking plane.
  // The left entrance fixture is mirrored for the pavilions, but their four
  // side fixtures still use the original (slightly asymmetric) eave positions.
  let silkGeometry,silkFinish;
  function restoreSilkTassels(h){
   const {x,z,scale}=h,base=h.y??0;
   const sockets=[[-7.68,19.74],[h.id==='main'?7.77:7.68,19.74],
    [-23.43,15.58],[23.56,15.58],[-23.45,-1.98],[23.58,-1.98]];
   if(!silkGeometry){
    const positions=[],indices=[],colours=[],colour=new T.Color();
    // A stitched, closed profile including the socket, red cord knot, gold
    // collar and alternating pleats. Shared seam vertices all the way around.
    function turned(rings,n,fringe=false){
     const first=positions.length/3,vertex=(x,y,z,tint,k=1)=>{
      positions.push(x,y,z);colour.setHex(tint).multiplyScalar(k);
      colours.push(colour.r,colour.g,colour.b);
     };
     for(const [j,[height,radius,tint]] of rings.entries()){
      for(let i=0;i<n;i++){
       const a=2*Math.PI*i/n,fold=fringe&&i%2;
       const r=radius*(fold?.905:1),y=height+(fringe&&!j?.014*Math.sin(7*a):0);
       vertex(Math.sin(a)*r,y,Math.cos(a)*r,tint,fold?.46:1);
       if(j){
        const u=first+(j-1)*n+i,v=first+(j-1)*n+(i+1)%n;
        indices.push(u,v,v+n,u,v+n,u+n);
       }
      }
     }
     for(const j of [0,rings.length-1]){
      const mid=positions.length/3;
      vertex(0,rings[j][0],0,rings[j][2],.72);
      for(let i=0;i<n;i++){
       const u=first+j*n+i,v=first+j*n+(i+1)%n;
       if(j)indices.push(mid,u,v);else indices.push(mid,v,u);
      }
     }
    }
    turned([[6.73,.201,0x743011],[6.79,.234,0xe09b32],[6.86,.24,0xffd26b],
     [6.91,.191,0xb36a24],[6.96,.171,0x70231d],[7.04,.205,0xcd231a],
     [7.15,.22,0xde3721],[7.26,.134,0xa31710],[7.29,.092,0x921512],
     [7.43,.087,0xc72d1b],[7.46,.182,0x9e5216],[7.52,.244,0xf5c969],
     [7.59,.257,0xa86420],[7.67,.393,0xd78b30],[7.78,.482,0xf4c26c],
     [7.95,.275,0x784118]],12);
    turned([[5.21,.363,0x9c1313],[5.29,.365,0xda2817],[6.33,.259,0xce2416],
     [6.71,.224,0x9e1611],[6.82,.191,0x5c0d0e]],32,true);
    silkGeometry=new T.BufferGeometry();
    silkGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    silkGeometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    silkGeometry.setIndex(indices);silkGeometry.computeVertexNormals();silkGeometry.computeBoundingSphere();
    silkFinish=new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.55,emissive:0x240600});
   }
   const tassels=new T.InstancedMesh(silkGeometry,silkFinish,sockets.length);
   tassels.name=h.id+' · 檐灯盘扣与流苏';tassels.layers.set(1);
   tassels.position.set(x,base-layout.assetOffsetY,z);tassels.scale.setScalar(scale);
   const cutouts=[],matrix=new T.Matrix4();
   sockets.forEach(([u,v],i)=>{
    tassels.setMatrixAt(i,matrix.makeTranslation(u,0,v));
    // The hem begins at 5.17 and the original bottom fittings start at 7.54.
    // Only the four side lamps need a second mask on the half-size buildings.
    if(i>1||h.id==='main')cutouts.push([x+(u-.57)*scale,x+(u+.57)*scale,
      base+4.99*scale,base+7.47*scale,z+(v-.57)*scale,z+(v+.57)*scale]);
   });
   tassels.computeBoundingSphere();tassels.receiveShadow=true;
   // These pendants sit above head height. Keep the instances out of the
   // static single-transform BVH used to avoid walls with the camera.
   const fittings=new T.Group();fittings.name=h.id+' · 檐下灯饰';fittings.add(tassels);group.add(fittings);
   state.triangles+=silkGeometry.index.count/3*sockets.length;
   state.lanternTassels=(state.lanternTassels||0)+sockets.length;
   return cutouts;
  }
  function pavilionLanternPair(source,material,h){
   // The left scan includes its entire tassel. Take only the two fixtures
   // below the eave attachment and reuse that complete fixture on both sides.
   const xmin=3.04,xmax=4.74,ymin=2.45,ymax=6.14,zmin=8.64,zmax=10.69;
   const scale=h.scale,offset=layout.assetOffsetY*scale-.0045;
   const lamp=extractScanSection(source,[-xmax,-xmin,3.735,ymax,zmin,zmax],scale,offset);
   if(!lamp)return [];
   const finish=material.clone();
   finish.customProgramCacheKey=()=>'qt-pavilion-lantern-v2';
   finish.onBeforeCompile=s=>{
    s.uniforms.qtLantern=lampLight;
    s.vertexShader='varying float qtLitSilk;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      qtLitSilk=smoothstep(7.74,8.52,position.y+3.19)*(1.-smoothstep(10.49,11.38,position.y+3.19));
    `);
    s.fragmentShader='uniform float qtLantern; varying float qtLitSilk;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      totalEmissiveRadiance+=qtLantern*qtLitSilk*vec3(1.,.275,.065)*(.15+diffuseColor.r*1.72);
    `);
   };
   const cutouts=[];
   for(const side of [-1,1]){
    const fixture=new T.Mesh(lamp,finish);
    fixture.name=(h.id==='scripture'?'Scripture':h.id==='wenchang'?'Wenchang':'Wealth')+' matched entrance lantern '+side;
    fixture.position.set(h.x,(h.y??0)+offset-layout.assetOffsetY,h.z);
    fixture.scale.set(-side*scale,scale,scale);
    fixture.layers.set(1);fixture.castShadow=fixture.receiveShadow=true;group.add(fixture);
    const [a,b]=side<0?[-xmax,-xmin]:[xmin,xmax];
    cutouts.push([h.x+a,h.x+b,(h.y??0)+ymin,(h.y??0)+ymax,h.z+zmin,h.z+zmax]);
   }
   state.triangles+=lamp.index.count*2/3;
   return cutouts;
  }
  async function loadAsset(file,label){
   const response=await TempleAssets.fetch('assets/'+file);if(!response.ok)throw Error('Exterior manifest unavailable');const manifest=await response.json();
   const data=await TempleAssets.fetch('assets/'+manifest.file);if(!data.ok)throw Error('Exterior mesh unavailable');const bytes=await data.arrayBuffer();if(bytes.byteLength!==manifest.byteLength)throw Error('Exterior mesh length mismatch');
   const geometry=new T.BufferGeometry();
   for(const name of ['position','uv']){const a=manifest.attributes[name],size=name==='uv'?2:3,packed=new Uint16Array(bytes,a.byteOffset,a.length),values=new Float32Array(a.length);for(let i=0;i<values.length;i++)values[i]=a.min[i%size]+packed[i]/65535*a.scale[i%size];geometry.setAttribute(name,new T.BufferAttribute(values,size));}
   const n=manifest.attributes.normal;geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes,n.byteOffset,n.length),3,true));
   const a=manifest.attributes.index;geometry.setIndex(new T.BufferAttribute(new Uint32Array(bytes,a.byteOffset,a.length),1));geometry.computeBoundingBox();geometry.computeBoundingSphere();
   if(file==='temple-shell-lowered.json')state.roomReservesReady=true;
   const texture=await TempleAssets.texture(T,'assets/'+manifest.texture);texture.colorSpace=T.SRGBColorSpace;texture.flipY=true;texture.anisotropy=4;
   if(file==='temple-shell-lowered.json'){entryStone.map=texture;entryStone.color.set(0xffffff);entryStone.needsUpdate=true;}
   for(const repair of group.children.filter(o=>o.userData.originalStoneRepair))repair.material=footingStone;
   const material=new T.MeshStandardMaterial({map:texture,roughness:.86,metalness:.03,side:T.DoubleSide});
   let renderedMaterial=material,finished=null;
   const opening=layout.openings.find(item=>item.id==='main-entry');
   const doorCutouts=world.architecture?.entryFrame&&window.TempleEntryFrame?window.TempleEntryFrame.sourceCutouts(opening):[[-5.38,5.38,7.99,9.55,14.35,16.15]];
   const mainFoundation=layout.foundations[0];
   // The original broken riser extends slightly ahead of the new cap.
   const drumRecesses=mainFoundation.recesses.map(bounds=>{
    const [x0,x1,z0,z1]=bounds;
    // The inner return terminates below the original red door surround.
    const cutoff=mainFoundation.entryReturns.includes(bounds)?1.69:mainFoundation.cutoff;
    return [x0,x1,layout.floorY-.6,cutoff,z0,z1+.24];
   });
   const cutouts=[...doorCutouts,...drumRecesses];
   if(file==='temple-shell-lowered.json'){
    const main={id:'main',x:0,z:0,y:0,scale:1};
    sealColumns(main);cutouts.push(...restoreSilkTassels(main));
   }
   if(file==='temple-shell-lowered.json'&&window.TempleInteriorFinish){const finish=window.TempleInteriorFinish.create(T);finished=finish.applySourceShell(geometry,material,{assetOffsetY:layout.assetOffsetY-.009,floorCutoff:layout.foundations[0].cutoff,cutouts});renderedMaterial=finished.materials;state.interiorFinish=finished.report;}
   porcelain(T,material,'main',grain,lampLight);
   landscape.coatRoofSnow(material,5.8);
   const mesh=new T.Mesh(geometry,renderedMaterial);mesh.name=label;if(file==='temple-shell-lowered.json')mesh.position.y=-.009;if(finished){mesh.customDepthMaterial=finished.depthMaterial;mesh.customDistanceMaterial=finished.distanceMaterial;mesh.userData.templeInteriorClip=finished.clip;}mesh.layers.set(1);mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
   if(file==='temple-shell-lowered.json'){
    restoreOriginalStone(mesh,{cutouts},layout.foundations[0].cutoff);
    const halls=pavilions(layout);
    for(const h of halls){
     const g=shellView(geometry),m=material.clone();
     // Only the world transform and clipping predicate differ between these shells.
     sharedCameraGeometry.set(g,geometry);m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'';
     const [a,b,c,d]=h.bounds,base=h.y??0,edge=base+h.ceilingY+.13,ridge=base+h.ceilingY+2.78;
     // Clear the raised frame and its centre bay, keeping the original eaves.
     const envelope={bounds:{minX:a-.13,maxX:b+.13,minZ:c-.13,maxZ:d+1.2,minY:base-.14},
      xProfile:[[a-.13,edge],[a+1.45,edge],[a+4.25,ridge],[b-4.25,ridge],[b-1.45,edge],[b+.13,edge]],
      zProfile:[[c-.13,edge],[c+.75,edge],[c+3.25,ridge],[d-3.25,ridge],[d-.85,edge],[d+.13,edge],[d+1.2,base+6.83]],roofOffset:0};
     const pavilionCutouts=pavilionLanternPair(geometry,material,h);
     sealColumns(h,envelope);pavilionCutouts.push(...restoreSilkTassels(h));
     const foundation=layout.foundations.find(f=>f.id===(h.id==='wenchang'?'scripture':h.id));
     const floorCutoff=base+foundation.cutoff;
     const f=window.TempleInteriorFinish.create(T).applySourceShell(g,m,{envelope,cutouts:pavilionCutouts,floorCutoff});
     porcelain(T,m,h.id,grain,lampLight);
     landscape.coatRoofSnow(m,base+6.5);
     const pavilion=new T.Mesh(g,f.materials);pavilion.name='User '+h.label+' matching exterior';pavilion.position.set(h.x,base+layout.assetOffsetY*h.scale-layout.assetOffsetY-.0045,h.z);pavilion.scale.setScalar(h.scale);pavilion.customDepthMaterial=f.depthMaterial;pavilion.customDistanceMaterial=f.distanceMaterial;pavilion.userData.templeInteriorClip=f.clip;pavilion.userData.sideHallId=h.id;pavilion.layers.set(1);pavilion.castShadow=pavilion.receiveShadow=true;group.add(pavilion);
     // The new flat terrace has a measured perimeter plinth in TempleWorld.
     // Reusing the old stair scan there would block its level entrance.
     if(h!==layout.library){
      const stoneCutouts=(h.entryPad?.bounds??[]).map(([x0,x1,z0,z1])=>[x0,x1,-.3,floorCutoff,z0,z1+.04]);
      restoreOriginalStone(pavilion,{envelope,cutouts:stoneCutouts},floorCutoff);
     }
    }
    if(world.architecture)joinery(T,group,layout,state,lampLight);
    state.sideHalls=halls.map(h=>({id:h.id,x:h.x,y:h.y??0,z:h.z,scale:h.scale,door:h.door}));
   }
   state.triangles+=manifest.triangleCount*(file==='temple-shell-lowered.json'?1+state.sideHalls.length:1);return manifest.triangleCount;
  }
  const ready=Promise.all([loadAsset('temple-shell-lowered.json','User temple - door removed'),pathReady,landscape.ready]).then(async([temple])=>{state.templeTriangles=temple;state.islandTriangles=landscape.state.triangles;state.railingsRemoved=true;await indexVisibility();state.ready=true;}).catch(error=>{state.error=String(error.message||error);console.error('Temple exterior:',error);});return{state,ready,group,clearDistance,focusShadows,setLanternLight};
 }};
})();
;
/* Camera-local precipitation: one draw call per active mode, GPU animation. */
(function(){
 'use strict';
 window.TempleWeather={create(T,world){
  const navigation=window.TempleNavigation,layout=navigation.templeSceneLayout;
  const group=new T.Group();group.name='Optional outdoor rain and snow';world.scene.add(group);
  const coarse=window.matchMedia?.('(pointer: coarse)').matches||false;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  const count=coarse?720:1400,snowCount=coarse?400:760;
  const state={mode:'clear',rainParticles:count,snowParticles:snowCount,gpuAnimated:true,drawCalls:0};
  const uniforms={time:{value:0},center:{value:new T.Vector3()},ground:{value:0},pointScale:{value:420},maxFlake:{value:32},
   roof0:{value:new T.Vector4(-22,22,-17,17)},roof1:{value:new T.Vector4()},roof2:{value:new T.Vector4()},roof3:{value:new T.Vector4()},roof4:{value:new T.Vector4()},floorY:{value:world.floorY??0},
   density:{value:reduced?.45:1}};
  const roofs=[...layout.sideHalls,layout.library,navigation.villaLayout];
  roofs.forEach((hall,i)=>{
   if(!hall?.bounds)return;
   const [l,r,b,f]=hall.bounds;
   uniforms['roof'+(i+1)].value.set(l-1.2,r+1.2,b-1.2,f+1.2);
  });
  const common=`uniform float time,ground,floorY;uniform vec3 center;uniform vec4 roof0,roof1,roof2,roof3,roof4;varying vec3 weatherPoint;
   bool covered(vec3 p,vec4 r,float height){return p.x>r.x&&p.x<r.y&&p.z>r.z&&p.z<r.w&&p.y<floorY+height;}
   bool underRoof(vec3 p){return covered(p,roof0,23.)||covered(p,roof1,13.)||covered(p,roof2,13.)||covered(p,roof3,19.)||covered(p,roof4,21.);}`;
  let seed=16341;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rainPositions=new Float32Array(count*6),rainPhase=new Float32Array(count*2),rainTips=new Float32Array(count*2);
  for(let i=0;i<count;i++){const x=rand()*64-32,y=rand()*34,z=rand()*64-32,phase=rand();for(let k=0;k<2;k++){const at=i*6+k*3;rainPositions[at]=x;rainPositions[at+1]=y;rainPositions[at+2]=z;rainPhase[i*2+k]=phase;rainTips[i*2+k]=k;}}
  const rainGeometry=new T.BufferGeometry();rainGeometry.setAttribute('position',new T.BufferAttribute(rainPositions,3));rainGeometry.setAttribute('phase',new T.BufferAttribute(rainPhase,1));rainGeometry.setAttribute('tip',new T.BufferAttribute(rainTips,1));
  const rainMaterial=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:common+`attribute float phase,tip;void main(){vec3 p=position;p.x=mod(p.x+time*1.8+32.,64.)-32.+center.x+tip*.09;p.z+=center.z+tip*.025;
    float drop=mod(position.y-time*(19.+phase*6.),34.);p.y=center.y+drop-5.+tip*.75;weatherPoint=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:common+`uniform float density;void main(){if(underRoof(weatherPoint)||weatherPoint.y<ground)discard;float edge=1.-smoothstep(20.,32.,distance(weatherPoint.xz,center.xz));gl_FragColor=vec4(.69,.82,.91,.48*edge*density);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const rain=new T.LineSegments(rainGeometry,rainMaterial);rain.name='GPU rain streaks';rain.frustumCulled=false;group.add(rain);
  const snowPositions=new Float32Array(snowCount*3),snowPhase=new Float32Array(snowCount);
  for(let i=0;i<snowCount;i++){snowPositions.set([rand()*54-27,rand()*23,rand()*54-27],i*3);snowPhase[i]=rand();}
  const snowGeometry=new T.BufferGeometry();snowGeometry.setAttribute('position',new T.BufferAttribute(snowPositions,3));snowGeometry.setAttribute('phase',new T.BufferAttribute(snowPhase,1));
  const snowMaterial=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:common+`attribute float phase;uniform float pointScale,maxFlake;varying float flutter,depth;
    void main(){vec3 p=position;flutter=time*(.40+phase*.40)+phase*31.;
    p.x=mod(p.x+time*.72+27.,54.)-27.+center.x+sin(flutter)*.67;
    p.z+=center.z+cos(flutter*.73)*.62;
    p.y=center.y+mod(position.y-time*(.78+phase*.92),23.)-6.;
    weatherPoint=p;vec4 mv=viewMatrix*vec4(p,1.);depth=-mv.z;gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(pointScale*mix(.095,.32,phase*phase)/max(2.2,depth),2.,maxFlake);}`,
   fragmentShader:common+`uniform float density;varying float flutter,depth;
    void main(){if(underRoof(weatherPoint)||weatherPoint.y<ground)discard;
    vec2 p=gl_PointCoord*2.-1.;float c=cos(flutter),s=sin(flutter);p=mat2(c,-s,s,c)*p;
    float core=1.-smoothstep(.29,.85,length(p*vec2(.92,1.34)));
    float tuft=1.-smoothstep(.17,.49,length(p-vec2(.37,.15)));
    float feather=1.-smoothstep(.11,.41,length(p+vec2(.31,.25)));
    float alpha=max(core,max(tuft*.73,feather*.74));
    float edge=1.-smoothstep(19.,28.,distance(weatherPoint.xz,center.xz));
    gl_FragColor=vec4(.95,.98,1.,alpha*.92*edge*density*smoothstep(.7,2.6,depth));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const snow=new T.Points(snowGeometry,snowMaterial);snow.name='GPU drifting snow';snow.frustumCulled=false;group.add(snow);
  snow.onBeforeRender=(renderer,scene,camera)=>{
   uniforms.pointScale.value=renderer.domElement.height*.5*camera.projectionMatrix.elements[5];
   uniforms.maxFlake.value=(coarse?27:33)*renderer.getPixelRatio();
  };
  const flash=new T.DirectionalLight(0xc7deff,0);flash.position.set(-90,100,45);flash.layers.set(1);flash.name='Distant storm lightning light';flash.userData.weatherManaged=true;world.scene.add(flash);
  const boltGeometry=new T.BufferGeometry(),boltVertices=[];
  const branch=[[0,0],[2,-5],[-1,-10],[3,-15],[1,-21],[4,-28],[2,-36]];
  for(let i=1;i<branch.length;i++)boltVertices.push(branch[i-1][0],branch[i-1][1],0,branch[i][0],branch[i][1],0);
  boltVertices.push(-1,-10,0,-7,-15,1,-7,-15,1,-9,-21,2);
  boltGeometry.setAttribute('position',new T.Float32BufferAttribute(boltVertices,3));
  const bolt=new T.LineSegments(boltGeometry,new T.LineBasicMaterial({color:0xe3efff,transparent:true,opacity:0,depthWrite:false}));bolt.name='Distant branched lightning';bolt.frustumCulled=false;group.add(bolt);
  let lastTime=0,nextLightning=Infinity,lightningAt=-Infinity,thunderAt=Infinity,strength=0;
  state.lightningCount=0;
  function setMode(mode){if(!['clear','rain','snow'].includes(mode))mode='clear';state.mode=mode;rain.visible=mode==='rain';snow.visible=mode==='snow';group.visible=mode!=='clear';state.drawCalls=group.visible?1:0;nextLightning=mode==='rain'?lastTime+8:Infinity;thunderAt=Infinity;lightningAt=-Infinity;flash.intensity=0;bolt.material.opacity=0;bolt.visible=false;return mode;}
  function triggerLightning(time=lastTime){if(state.mode!=='rain')return;strength=.65+rand()*.35;lightningAt=time;thunderAt=time+1.4+rand()*1.7;nextLightning=time+19+rand()*19;state.lightningCount++;}
  function update(dt,time,player,cameraPosition){if(time<lastTime){nextLightning=state.mode==='rain'?time+8:Infinity;thunderAt=Infinity;lightningAt=-Infinity;}lastTime=time;if(!group.visible)return;uniforms.time.value=reduced?time*.4:time;const x=player?.x??0,z=player?.z??7.5,y=player?.y??0;
   // Overlook and aerial views can be far from the player. Centre snow on the
   // view while retaining the player-relative rain and lightning contract.
   if(state.mode==='snow'&&cameraPosition)uniforms.center.value.copy(cameraPosition);
   else uniforms.center.value.set(x,y,z);
   const seaY=navigation.islandLandscape.seaY;
   uniforms.ground.value=state.mode==='snow'?seaY:Math.min(navigation.islandHeight(x,z),seaY);
   if(state.mode==='rain'&&time>=nextLightning){triggerLightning(time);bolt.position.set(x-90,92,z-130);}
   const age=time-lightningAt,pulse=age>=0&&age<.20?Math.max(0,1-age/.20)*strength:0;
   const indoors=!!navigation.templeIndoorArea(x,z);flash.intensity=reduced||indoors?0:pulse*.85;bolt.material.opacity=reduced?0:pulse;bolt.visible=!reduced&&state.mode==='rain'&&pulse>0;state.drawCalls=1+(bolt.visible?1:0);
   if(time>=thunderAt){thunderAt=Infinity;return{thunder:strength};}
  }
  function setQuality(value=1){const fraction=Math.max(.2,Math.min(1,Number.isFinite(value)?value:1));
   state.quality=fraction;state.rainParticles=Math.round(count*fraction);state.snowParticles=Math.round(snowCount*fraction);
   rainGeometry.setDrawRange(0,state.rainParticles*2);snowGeometry.setDrawRange(0,state.snowParticles);
  }
  setMode('clear');setQuality(1);
  return{state,group,setMode,setQuality,update,triggerLightning,dispose(){group.removeFromParent();flash.removeFromParent();rainGeometry.dispose();snowGeometry.dispose();rainMaterial.dispose();snowMaterial.dispose();boltGeometry.dispose();bolt.material.dispose();}};
 }};
})();
;
/* Local, procedural sea / sky / seasons. No remote textures or services. */
(function () {
  'use strict';
  window.TempleAmbience = { create(T, world, exterior) {
    const seaY = window.TempleNavigation.islandLandscape.seaY, scene = world.scene, group = new T.Group();
    group.name = 'Sea sky and four seasons'; scene.add(group);
    const state = { ready: true, time: 'day', season: 'spring', weather:'clear', seaLevel: seaY, shorelineReady: false, shorelineSamples: 0, flowers: 540 };
    const weather=window.TempleWeather?.create(T,world)||null;
    try { const saved=JSON.parse(localStorage.getItem('quiet-temple-ambience')||'null'); if(saved && ['day','sunset','night'].includes(saved.time))state.time=saved.time;if(saved&&['spring','summer','autumn','winter'].includes(saved.season))state.season=saved.season;if(saved&&['clear','rain','snow'].includes(saved.weather))state.weather=saved.weather; } catch (_) {}
    weather?.setMode(state.weather);world.landscape?.setWeather(state.weather);
    state.precipitation=weather?.state??null;
    const palettes={
      day:{top:0x397da9,horizon:0xc4dfeb,sea:0x69c9bb,deep:0x174f67,fog:0xc3dadc,night:0,key:1.94,hemi:.94},
      sunset:{top:0x574d80,horizon:0xf6ac80,sea:0x689d9c,deep:0x354d6a,fog:0xe9b496,night:0,key:1.58,hemi:.79},
      night:{top:0x0f1936,horizon:0x526b8a,sea:0x2c5665,deep:0x10253d,fog:0x354a64,night:1,key:.28,hemi:.35}
    };
    // One tileable, mipmapped density field for the clouds and sea. Its four
    // octaves are baked once, replacing per-pixel hash noise on the sky dome.
    function makeDensity(){
      const side=128,field=new Float32Array(side*side);
      let seed=41339;
      for(let grid=8;grid<=64;grid*=2){
        const lattice=new Float32Array(grid*grid),mask=grid-1,weight=Math.pow(8/grid,.75);
        for(let k=0;k<lattice.length;k++){
          seed=(Math.imul(1664525,seed)+1013904223)>>>0;
          lattice[k]=(seed/4294967296-.5)*weight;
        }
        for(let y=0;y<side;y++){
          const v=y*grid/side,row=Math.floor(v),a=row*grid,b=((row+1)&mask)*grid;
          let fy=v-row;fy*=fy*(3-2*fy);
          for(let x=0;x<side;x++){
            const u=x*grid/side,i=Math.floor(u),j=(i+1)&mask;
            let fx=u-i;fx*=fx*(3-2*fx);
            const lo=lattice[a+i]*(1-fx)+lattice[a+j]*fx;
            const hi=lattice[b+i]*(1-fx)+lattice[b+j]*fx;
            field[y*side+x]+=lo+(hi-lo)*fy;
          }
        }
      }
      const pixels=new Uint8Array(side*side);
      for(let i=0;i<pixels.length;i++)pixels[i]=Math.max(0,Math.min(255,128+field[i]*170));
      const map=new T.DataTexture(pixels,side,side,T.RedFormat);
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
      map.generateMipmaps=true;map.needsUpdate=true;
      return map;
    }
    const U={cloudMap:{value:makeDensity()},detailLevel:{value:1},time:{value:0},night:{value:0},overcast:{value:0},sunHeight:{value:.42},top:{value:new T.Color()},horizon:{value:new T.Color()},sea:{value:new T.Color()},deep:{value:new T.Color()}};
    // Match the sky, shallow-water reflections and the western coastal lookout.
    const air=`
      uniform sampler2D cloudMap;
      uniform float time,night,sunHeight,overcast,detailLevel;
      uniform vec3 top,horizon;
      vec3 sunDirection(){return normalize(vec3(-.65,sunHeight,.72));}
      const vec3 moonDirection=vec3(-.444,.443,.779);
      float sunsetAmount(){return (1.-smoothstep(.06,.35,sunHeight))*(1.-overcast);}
      vec3 atmosphere(float h,float sun){
        float dusk=sunsetAmount();
        vec3 tint=mix(horizon,top,smoothstep(0.,.82,sqrt(max(h,0.))));
        float golden=1.-smoothstep(.0,.47,h);
        tint+=vec3(.34,.11,.022)*golden*sun*sun*dusk;
        tint+=vec3(.11,.026,.065)*smoothstep(.0,.15,h)*(1.-smoothstep(.15,.55,h))*dusk;
        return tint;
      }
      vec2 cloudUV(vec3 d){
        vec2 q=d.xz/(max(d.y,0.)+.095);
        return q*vec2(.15,.235)+vec2(.0014,-.00046)*time;
      }
    `;
    const sky = new T.Mesh(new T.SphereGeometry(950,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
      vertexShader:'varying vec3 vDirection;void main(){vDirection=normalize(position);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader:`varying vec3 vDirection;
        ${air}
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        void main(){
          vec3 d=normalize(vDirection);
          float h=max(d.y,0.),dusk=sunsetAmount();
          vec3 sunDir=sunDirection(),moonDir=normalize(moonDirection);
          float sd=max(dot(d,sunDir),0.),md=max(dot(d,moonDir),0.);
          vec3 col=atmosphere(h,sd);
          float sunlight=(1.-night)*(1.-overcast);
          vec3 rays=mix(vec3(1.,.88,.62),vec3(1.,.52,.17),dusk);
          col+=rays*sunlight*(.19*pow(sd,12.)+.56*pow(sd,165.));
          col=mix(col,vec3(3.,2.45,1.38),smoothstep(.99947,.99968,sd)*sunlight);
          if(night>.5){
            vec2 uv=d.xz/(1.+h)*194.;
            float star=hash(floor(uv));
            float point=1.-smoothstep(.025,.14,length(fract(uv)-.5));
            col+=point*step(.984,star)*smoothstep(.06,.35,h)*(.38+.09*sin(time*.4+star*100.));
            col+=vec3(.31,.48,.85)*(.22*pow(md,65.)+.32*pow(md,750.));
            col=mix(col,vec3(.87,.93,1.),smoothstep(.99935,.99960,md));
          }
          vec2 uv=cloudUV(d);
          float base=texture2D(cloudMap,uv).r;
          float feather=texture2D(cloudMap,uv*3.71+vec2(0.,time*.0017)).r;
          float density=base*.73+feather*.27;
          float side=texture2D(cloudMap,uv+vec2(-.009,.013)).r;
          float edge=smoothstep(-.01,.18,base-side);
          if(detailLevel>.55){
            float wisp=texture2D(cloudMap,uv*vec2(4.1,9.4)+time*.0008).r;
            density+=(wisp-.5)*.115;
          }
          float veil=smoothstep(.465-overcast*.34,.635-overcast*.26,density)*smoothstep(.012,.128,h);
          float depth=smoothstep(.46,.84,density);
          vec3 cloudTint=mix(vec3(.95,.98,1.),vec3(.33,.46,.62),depth);
          cloudTint=mix(cloudTint,mix(vec3(1.1,.58,.30),vec3(.28,.19,.34),depth),dusk);
          cloudTint=mix(cloudTint,vec3(.032,.052,.104)*(1.+.94*md-depth*.55),night);
          cloudTint=mix(cloudTint,mix(horizon,top,.21+.63*depth),overcast*.92);
          cloudTint+=rays*(.22+1.2*pow(sd,6.))*edge*sunlight;
          col=mix(col,cloudTint,veil*(.86+.13*overcast));
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    sky.position.set(0,0,135);sky.name='Continuous horizon sky';sky.frustumCulled=false;sky.renderOrder=1000;group.add(sky);
    // Sample the same triangulated surface used under the player's feet. More
    // rings near the waterline let the swell lift and settle on the wet sand.
    const nav = window.TempleNavigation;
    const sectors = 360, centreZ = 135;
    const offsets = [-12,-7,-4,-2,0,2,4,7,11,17,26,42,70,120,220,440,900,5200];
    const vertices = [], coast = [], triangles = [], coastPoints=[];
    for (let n=0; n<sectors; n++) {
      const angle = n*Math.PI*2/sectors, dx = Math.cos(angle), dz = Math.sin(angle);
      let lo = 0, hi = Math.max(300,centreZ-nav.islandLandscape.z0);
      for (let j=0; j<13; j++) {
        const radius = (lo+hi)*.5, h = nav.islandHeight(dx*radius, centreZ+dz*radius);
        if (Number.isFinite(h) && h>seaY) lo=radius; else hi=radius;
      }
      const shoreline = (lo+hi)*.5;
      coastPoints.push(new T.Vector3(dx*shoreline,seaY,centreZ+dz*shoreline));
      for (let j=0; j<offsets.length; j++) {
        const r=shoreline+offsets[j], x=dx*r, z=centreZ+dz*r;
        const ground=nav.islandHeight(x,z);
        vertices.push(x,seaY,z);
        coast.push(offsets[j],Number.isFinite(ground)?seaY-ground:8);
        if (j+1===offsets.length) continue;
        const a=n*offsets.length+j, b=((n+1)%sectors)*offsets.length+j;
        triangles.push(a,b,a+1,b,b+1,a+1);
      }
    }
    const seaGeometry = new T.BufferGeometry();
    seaGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    seaGeometry.setAttribute('coast',new T.Float32BufferAttribute(coast,2));
    seaGeometry.setIndex(triangles);
    const breakerPhase=`float breakerPhase(float coastDistance,vec2 point,float seconds){
      return coastDistance*.69+seconds*1.04+.76*sin(dot(point,vec2(.037,.019)))+.30*sin(dot(point,vec2(-.021,.048))-.17*seconds);
    }`;
    const sea = new T.Mesh(seaGeometry,new T.ShaderMaterial({
      uniforms:U,transparent:true,depthWrite:false,fog:false,
      vertexShader:`attribute vec2 coast;
        uniform float time;
        varying vec3 vWorld;
        varying vec2 vCoast;
        ${breakerPhase}
        void main() {
          vec4 p=modelMatrix*vec4(position,1.);
          float shallow=1.-smoothstep(4.,45.,coast.x);
          float shoreSwell=sin(breakerPhase(coast.x,p.xz,time));
          float offshore=sin(dot(p.xz,vec2(.21,.14))-time*.72);
          float level=.038*sin(time*.24)+mix(.065*offshore,.082*shoreSwell,shallow);
          p.y+=level; vWorld=p.xyz; vCoast=coast+vec2(0.,level);
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`varying vec3 vWorld;
        varying vec2 vCoast;
        ${air}
        uniform vec3 sea,deep;
        ${breakerPhase}
        void main() {
          vec2 p=vWorld.xz;
          vec3 eye=normalize(cameraPosition-vWorld);
          float depth=max(vCoast.y,0.), dist=length(cameraPosition.xz-p);
          float phaseA=dot(p,vec2(.29,.19))-.85*time+.87*sin(p.y*.063+p.x*.033);
          float phaseB=dot(p,vec2(-.21,.47))+.98*time+1.17*sin(p.x*.087-p.y*.048);
          float phaseC=dot(p,vec2(1.57,.91))+1.3*time+.7*sin(phaseB)+.52*sin(phaseA);
          float detail=1.-smoothstep(.2,1.9,fwidth(phaseC));
          vec2 slope=vec2(.045,.029)*cos(phaseA)*(1.-smoothstep(.4,2.,fwidth(phaseA)));
          slope+=vec2(-.027,.061)*cos(phaseB)*(1.-smoothstep(.4,2.,fwidth(phaseB)));
          slope+=vec2(.044,.025)*cos(phaseC)*detail;
          // Short wind ripples fade before their period becomes smaller than a pixel.
          float ripple=dot(p,vec2(7.1,-5.3))+time*2.1+.78*sin(phaseC);
          float rippleB=dot(p,vec2(4.2,8.7))-time*2.6+.86*sin(phaseB);
          float rippleDetail=1.-smoothstep(.32,1.85,max(fwidth(ripple),fwidth(rippleB)));
          slope+=(vec2(.037,-.031)*cos(ripple)+vec2(.018,.039)*cos(rippleB))*rippleDetail;
          slope*=1.-.65*smoothstep(55.,300.,dist);
          slope*=1.+.24*overcast;
          vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
          float facing=max(dot(eye,normal),0.);
          float fresnel=.035+.74*pow(1.-facing,4.);
          vec3 reflected=reflect(-eye,normal);
          float sun=max(0.,dot(sunDirection(),reflected)),moon=max(0.,dot(normalize(moonDirection),reflected));
          vec3 sky=atmosphere(reflected.y,sun);
          if(detailLevel>.55){
            float cloud=texture2D(cloudMap,cloudUV(reflected)).r;
            sky=mix(sky,horizon,smoothstep(.49,.74,cloud)*.48);
          }
          float absorption=1.-exp(-depth*.82);
          vec3 water=mix(sea,deep,absorption);
          float sandTransmission=exp(-depth*1.16)*smoothstep(-4.,2.,vCoast.x);
          water=mix(water,vec3(.45,.51,.31),sandTransmission*.22*(1.-night));
          vec3 col=mix(water,sky,fresnel);
          // Average the narrow glints over a pixel footprint at grazing angles.
          float footprint=length(fwidth(p));
          float sharpness=mix(340.,75.,smoothstep(.18,2.6,footprint));
          float direct=(1.-overcast)*(1.-overcast);
          vec3 glow=mix(vec3(1.,.85,.64),vec3(1.,.53,.18),sunsetAmount());
          col+=glow*(pow(sun,48.)*.13+pow(sun,sharpness)*(1.38*sharpness/340.))*(1.-night)*direct;
          col+=vec3(.55,.73,1.)*pow(moon,190.)*.64*night*direct;
          // Two soft, broken edges of the incoming wash run along the beach.
          float nearShore=1.-smoothstep(1.,7.,vCoast.x);
          float arriving=breakerPhase(vCoast.x,p,time);
          float wave=sin(arriving);
          float crest=smoothstep(.64,.98,wave);
          float swash=smoothstep(-.25,.9,cos(arriving-.4))*(1.-smoothstep(.4,2.7,depth));
          // Clear shallow wash reveals the wet sand, then leaves a thin broken edge as it recedes.
          float bottomLight=direct*(1.-night)*(1.-smoothstep(.28,2.2,depth))*detail*smoothstep(.01,.20,depth);
          col+=vec3(.060,.072,.043)*bottomLight*smoothstep(.74,.96,sin(phaseA+sin(phaseB))*sin(phaseC*.78));
          float crosswash=sin(dot(p,vec2(.37,-.14))+.21*time)+.75*sin(phaseC)*detail;
          float fragments=smoothstep(-.67,.88,crosswash);
          float grain=.65+.35*sin(dot(p,vec2(2.6,-2.4))+.75*sin(phaseC))*detail;
          float lacing=.61+.39*smoothstep(-.53,.66,sin(ripple+rippleB*.36)+.46*sin(rippleB));
          float lace=nearShore*crest*fragments*grain*(.5+.5*detail)*mix(1.,lacing,rippleDetail);
          col=mix(col,mix(vec3(.83,.93,.90),vec3(.30,.43,.49),night),lace*mix(.40,.68,swash));
          // Sea mist closes the horizon in bad weather without adding geometry.
          float haze=smoothstep(mix(115.,40.,overcast),mix(990.,305.,overcast),dist);
          col=mix(col,atmosphere(0.,max(dot(-eye,sunDirection()),0.)),haze);
          float opacity=mix(.17+.055*swash,1.,smoothstep(0.,2.85,depth));
          opacity=mix(opacity,1.,max(fresnel,lace*.8));
          gl_FragColor=vec4(col,opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    sea.name='Unbroken ocean horizon';sea.frustumCulled=false;sea.renderOrder=-1;group.add(sea);
    state.shorelineReady=true;state.shorelineSamples=sectors;state.waterlineSegments=sectors;
    let exteriorLights=[];
    const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
    function flowerTexture(season){
      const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.translate(64,64);
      const specs={spring:['#f5c2cb','#fff0e6',5,20,32],summer:['#f2d4c8','#fff0db',8,14,35],autumn:['#e9b657','#ffe5a0',4,20,23],winter:['#d68caa','#f8d8e3',5,19,26]},[outer,inner,n,w,l]=specs[season];
      for(let i=0;i<n;i++){ctx.save();ctx.rotate(i*Math.PI*2/n);const g=ctx.createLinearGradient(0,0,0,-l-15);g.addColorStop(0,outer);g.addColorStop(1,inner);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,3);ctx.bezierCurveTo(-w,-8,-w,-l,0,-l-12);ctx.bezierCurveTo(w,-l,w,-8,0,3);ctx.fill();ctx.restore();}
      ctx.fillStyle='#d5ac62';ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
    }
    const textures=Object.fromEntries(['spring','summer','autumn','winter'].map(s=>[s,flowerTexture(s)]));
    const flowerMat=new T.MeshBasicMaterial({map:textures[state.season],transparent:true,alphaTest:.035,depthWrite:false,side:T.DoubleSide,fog:true,color:0xffffff});
    const flowers=new T.InstancedMesh(new T.PlaneGeometry(1,1),flowerMat,state.flowers);flowers.name='Seasonal drifting blossoms';flowers.frustumCulled=false;group.add(flowers);
    const dummy=new T.Object3D(),petals=[];let seed=31273;const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
    for(let i=0;i<state.flowers;i++)petals.push({x:rand()*86-43,z:rand()*86-43,y:rand()*24,phase:rand()*Math.PI*2,speed:.28+rand()*.35,size:.10+rand()*.17,spin:.2+rand()*.5});
    let activePalette=palettes[state.time],lightingTime='';
    function applyTime(){
      const base=palettes[state.time],wet=state.weather!=='clear',dark=state.time==='night';
      const overcast=state.weather==='rain'?.91:state.weather==='snow'?.61:0;
      const grey=(color,day,night,factor)=>new T.Color(color).lerp(new T.Color(dark?night:day),factor*overcast).getHex();
      activePalette=wet?{...base,
        top:grey(base.top,0x536776,0x1c263b,.89),horizon:grey(base.horizon,0x9aaeba,0x425774,.88),
        fog:grey(base.fog,0x85999c,0x384963,.98),sea:grey(base.sea,0x527678,0x304658,.75),
        deep:grey(base.deep,0x314e5e,0x1c3147,.77),key:base.key*(1.-overcast*.73),hemi:base.hemi*(1.-overcast*.16)
      }:base;
      U.overcast.value=overcast;
      for(const channel of ['top','horizon','sea','deep'])U[channel].value.set(activePalette[channel]);
      U.night.value=activePalette.night;
      U.sunHeight.value=state.time==='sunset'?.065:.42;
      scene.background=new T.Color(activePalette.horizon);
      state.haze=state.weather==='rain'?.016:state.weather==='snow'?.01:state.time==='sunset'?.0061:dark?.004:.0039;
      if(scene.fog){scene.fog.color.set(activePalette.fog);scene.fog.density=state.haze;}
      exteriorLights=scene.children.filter(o=>(o.isDirectionalLight||o.isHemisphereLight)&&o.layers.mask===2&&!o.userData.weatherManaged);
      const rain=state.weather==='rain',dusk=state.time==='sunset';
      for(const light of exteriorLights){
        light.intensity=light.isDirectionalLight?activePalette.key:activePalette.hemi;
        if(light.isDirectionalLight)light.color.set(dark?0xb6c9ff:rain?0xc2d5dd:dusk?0xffb77e:0xffebce);
        else{
          light.color.set(dark?0x657fa9:rain?0xa2bac9:dusk?0xcbbbd5:0xbad8ed);
          light.groundColor.set(rain?0x374649:0x53613c);
        }
      }
      exterior?.setLanternLight?.(dark?1.12:rain?.92:dusk?.69:.1);
      world.architecture?.setLight?.(state.time,state.weather);
      world.architecture?.caisson?.setLight(state.time,state.weather);
      for(const ceiling of Object.values(world.architecture?.pavilionCeilings??{}))ceiling.setLight(state.time,state.weather);
      world.architecture?.millwork?.setAtmosphere(state.time,state.weather);
      world.architecture?.forecourt?.setAtmosphere(state.time,state.weather);
      world.landscape?.setWetStone?.(state.weather,state.time,U.horizon.value,U.cloudMap.value);
      flowerMat.color.set(state.time==='night'?0xa8b7dc:0xffffff);flowers.visible=state.weather==='clear';lightingTime=state.time+':'+state.weather;
    }
    const labels={
      'zh-CN':{toggle:'天时',title:'海天 · 四时',time:'天色',day:'白天',sunset:'黄昏',night:'夜晚',season:'花季',spring:'春 · 樱花',summer:'夏 · 莲花',autumn:'秋 · 桂花',winter:'冬 · 梅花',close:'收起天时设置'},
      'zh-TW':{toggle:'天時',title:'海天 · 四時',time:'天色',day:'白天',sunset:'黃昏',night:'夜晚',season:'花季',spring:'春 · 櫻花',summer:'夏 · 蓮花',autumn:'秋 · 桂花',winter:'冬 · 梅花',close:'收起天時設定'},
      en:{toggle:'Sky',title:'Sea & seasons',time:'Light',day:'Day',sunset:'Dusk',night:'Night',season:'Blossoms',spring:'Spring · Cherry',summer:'Summer · Lotus',autumn:'Autumn · Osmanthus',winter:'Winter · Plum',close:'Close sky settings'}
    };
    Object.assign(labels,window.TempleLocaleBundles?.sky);
    const weatherLabels={'zh-CN':{weather:'天气',clear:'晴天',rain:'雨 · 雷声',snow:'下雪'},'zh-TW':{weather:'天氣',clear:'晴天',rain:'雨 · 雷聲',snow:'下雪'},en:{weather:'Weather',clear:'Clear',rain:'Rain & thunder',snow:'Snow'},ja:{weather:'天気',clear:'晴れ',rain:'雨・雷',snow:'雪'},ko:{weather:'날씨',clear:'맑음',rain:'비 · 천둥',snow:'눈'}};
    for(const locale of Object.keys(labels))Object.assign(labels[locale],weatherLabels[locale]||weatherLabels.en);
    function element(tag,parent,attrs={},text=''){const e=document.createElement(tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;parent?.appendChild(e);return e;}
    const ui=element('div',null,{class:'ambience-controls'});
    const toggle=element('button',ui,{id:'ambience-toggle',type:'button','aria-expanded':'false','aria-controls':'ambience-panel'},'☼ ');element('span',toggle,{'data-sky-label':'toggle'});
    const panel=element('section',ui,{id:'ambience-panel','aria-label':'Sea and seasons'});panel.hidden=true;
    const header=element('header',panel);element('strong',header,{'data-sky-label':'title'});element('button',header,{id:'ambience-close',type:'button','aria-label':'Close'},'×');
    element('div',panel,{class:'ambience-label','data-sky-label':'time'});element('div',panel,{class:'ambience-times'});element('div',panel,{class:'ambience-label','data-sky-label':'season'});element('div',panel,{class:'ambience-seasons'});
    element('div',panel,{class:'ambience-label','data-sky-label':'weather'});element('div',panel,{class:'ambience-weather'});
    (document.querySelector('main')||document.body).appendChild(ui);
    function setOpen(open){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){document.exitPointerLock?.();document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'weather'}));}else if(panel.contains(document.activeElement))toggle.focus();}
    toggle.addEventListener('click',()=>setOpen(panel.hidden));ui.querySelector('#ambience-close').addEventListener('click',()=>setOpen(false));
    document.addEventListener('temple-hud-hidden',()=>setOpen(false));
    document.addEventListener('temple-ui-open',event=>{if(event.detail==='pets')setOpen(false);});
    const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
    ui.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!panel.hidden){setOpen(false);e.preventDefault();e.stopPropagation();return;}
      if(e.key!=='Escape'&&!movementKeys.has(e.code))e.stopPropagation();
    });
    ui.addEventListener('pointerdown',e=>e.stopPropagation());
    document.addEventListener('pointerdown',e=>{if(!ui.contains(e.target)&&!panel.hidden)setOpen(false);});
    const buttons=[];
    function save(){try{localStorage.setItem('quiet-temple-ambience',JSON.stringify({time:state.time,season:state.season,weather:state.weather}));}catch(_){}}
    function setWeather(value){if(!['clear','rain','snow'].includes(value))return;state.weather=value;weather?.setMode(value);world.landscape?.setWeather(value);applyTime();save();refresh();}
    for(const [kind,values] of [['time',['day','sunset','night']],['season',['spring','summer','autumn','winter']],['weather',['clear','rain','snow']]])for(const value of values){const b=document.createElement('button');b.type='button';b.dataset.skyLabel=value;b.dataset[kind]=value;b.addEventListener('click',()=>{if(kind==='weather'){setOpen(false);setWeather(value);return;}state[kind]=value;if(kind==='time')applyTime();else{flowerMat.map=textures[value];flowerMat.needsUpdate=true;}save();refresh();});ui.querySelector(kind==='time'?'.ambience-times':kind==='season'?'.ambience-seasons':'.ambience-weather').appendChild(b);buttons.push({b,kind,value});}
    function refresh(){const l=labels[window.TempleI18n?.locale]||labels['zh-CN'];for(const e of ui.querySelectorAll('[data-sky-label]'))e.textContent=l[e.dataset.skyLabel];panel.setAttribute('aria-label',l.title);toggle.querySelector('span').textContent=l.weather;toggle.setAttribute('aria-label',l.weather);ui.querySelector('#ambience-close').setAttribute('aria-label',l.close);for(const {b,kind,value}of buttons)b.setAttribute('aria-pressed',String(state[kind]===value));}
    window.TempleI18n?.onChange(refresh);refresh();applyTime();
    function update(dt,clock,player,cameraPosition){
      world.landscape?.update(dt,clock);
      const time=reducedMotion?0:clock;U.time.value=time;
      if(scene.fog)scene.fog.color.set(activePalette.fog);
      if(lightingTime!==state.time+':'+state.weather||exteriorLights.length===0)applyTime();
      const stormEvent=weather?.update(dt,clock,player,cameraPosition);
      const px=player?.x??0,pz=player?.z??7.5,py=player?.y??0;
      if(flowers.visible)for(let i=0;i<flowers.count;i++){const p=petals[i],x=px+((p.x+time*.28+43)%86)-43,z=pz+((p.z+Math.sin(time*.09+p.phase)*2+43)%86)-43,y=py+((p.y-time*p.speed)%24+24)%24+1.8;
        const insideTemple=Math.abs(x)<31&&z<29&&z>-29;
        dummy.position.set(x+Math.sin(time*.35+p.phase)*.7,y,z);dummy.rotation.set(Math.sin(time*.3+p.phase)*.7,p.phase+time*p.spin,p.phase+Math.sin(time*.7+p.phase)*.4);dummy.scale.setScalar(insideTemple?0:p.size*(state.season==='autumn'?.7:1));dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);}
      if(flowers.visible)flowers.instanceMatrix.needsUpdate=true;return stormEvent;
    }
    const point=coastPoints[199];
    const lookX=point.x*.854, lookZ=centreZ+(point.z-centreZ)*.854;
    const coastalLookout={
      position:new T.Vector3(lookX,nav.islandHeight(lookX,lookZ)+1.5,lookZ),
      target:new T.Vector3(-232,seaY,198)
    };
    function setQuality(value=1){const fraction=Math.max(.2,Math.min(1,Number.isFinite(value)?value:1));state.quality=fraction;
      U.detailLevel.value=fraction;flowers.count=Math.round(petals.length*fraction);state.flowers=flowers.count;weather?.setQuality(fraction);
    }
    return { state,update,group,coastalLookout,setWeather,setQuality,closePanel:()=>setOpen(false) };
  }};
})();
;
/* The two walks from the forecourt to the bluff follow the triangulated island.
   The pavers are a finish, never a separate set of steps or a collision proxy. */
(function(){
 'use strict';
 window.TempleTerrace={create(T,world,nav){
  const root=new T.Group();root.name='后山 · 双径观海';root.layers.set(1);
  world.scene.add(root);
  const ground=nav.islandHeight;
  function add(o,name){
   o.name=name;o.layers.set(1);o.receiveShadow=true;root.add(o);return o;
  }
  const vertices=[],colours=[],faces=[],tone=new T.Color();
  function flag(a,b,c,d,colour){
   const i=vertices.length/3;tone.setHex(colour);
   for(const [x,z] of [a,b,c,d]){
    vertices.push(x,ground(x,z)+.021,z);colours.push(tone.r,tone.g,tone.b);
   }
   faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  let course=0;
  // Rows break at the terrain grid lines so even the steepest section sits
  // just above the soil. The centre stones alternate their running bond.
  function pave(point,from,to,step){
   const n=Math.ceil(Math.abs((to-from)/step)),sign=Math.sign(to-from);
   for(let row=0;row<n;row++){
    const a=from+row*step+sign*.009,b=(row===n-1?to:from+(row+1)*step)-sign*.009;
    const cuts=course%2?[-1.62,-1.4,-.58,.58,1.4,1.62]:[-1.62,-1.4,-.94,0,.94,1.4,1.62];
    for(let k=1;k<cuts.length;k++){
     const l=cuts[k-1]+.009,r=cuts[k]-.009;
     const border=k===1||k===cuts.length-1;
     const hex=border?(course%4===0?0xb59965:0x766f60):[0xb0aba0,0xb3ae9f,0xa6a79a,0xa9a599,0xbeb7a7][(course*3+k*7)%5];
     flag(point(l,a),point(r,a),point(r,b),point(l,b),hex);
    }
    course++;
   }
  }
  const routes=nav.islandForest.paths.filter(p=>p.id.startsWith('terrace-'));
  for(const path of routes){
   if(path.id==='terrace-promenade')continue;
   for(let i=1;i<path.points.length;i++){
    const [x,z]=path.points[i-1],[u,v]=path.points[i];
    const at=(offset,depth)=>[x+offset+(u-x)*(depth-z)/(v-z),depth];
    if(i===1)pave(at,21.9,21,-.9);
    pave(at,i===1?21:z,v,-1);
   }
  }
  pave((offset,x)=>[x,-52+offset],-18.38,18.38,1);
  const slabs=new T.BufferGeometry();
  slabs.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  slabs.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  slabs.setIndex(faces);slabs.computeVertexNormals();
  const flagstone=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
  if(world.landscape?.coatWetStone){
   // Each slab has four unshared vertices. Bind its nearest real lantern
   // once, so the rain shader never loops over all the lights on the hill.
   const lamps=nav.islandLandscape.terrace.markers.filter(m=>m.kind==='lamp');
   const centers=new Float32Array(vertices.length);
   for(let i=0;i<vertices.length;i+=12){
    const x=(vertices[i]+vertices[i+6])*.5,z=(vertices[i+2]+vertices[i+8])*.5;
    let best=Infinity,light;
    for(const m of lamps){
     const d=(m.x-x)**2+(m.z-z)**2;
     if(d<best){best=d;light=m;}
    }
    const y=ground(light.x,light.z)+.984;
    for(let k=i;k<i+12;k+=3){centers[k]=light.x;centers[k+1]=y;centers[k+2]=light.z;}
   }
   slabs.setAttribute('stoneLamp',new T.BufferAttribute(centers,3));
   world.landscape.coatOpenStone(flagstone);
   world.landscape.coatWetStone(flagstone,true);
  }
  add(new T.Mesh(slabs,flagstone),'松烟青石 · 登高径');

  const stone=0x908c7b,granite=0x64695e,slate=0x294440,gold=0xd4ad61,wood=0x64382c;
  const box=new T.BoxGeometry(1,1,1),base=new T.CylinderGeometry(1,1,1,8);
  const taper=new T.CylinderGeometry(.46,1,1,8),groups=new Map(),dummy=new T.Object3D();
  const satin=new T.MeshStandardMaterial({roughness:.78,metalness:.13});
  const glow=new T.MeshBasicMaterial({color:0xffdd91,toneMapped:false});
  function piece(shape,colour,x,y,z,w,h,d,material=satin,yaw=0){
   const key=shape.uuid+material.uuid;
   if(!groups.has(key))groups.set(key,{shape,material,parts:[]});
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=yaw;dummy.updateMatrix();
   groups.get(key).parts.push([dummy.matrix.clone(),new T.Color(colour)]);
  }
  function lantern(x,y,z){
   // A dark plinth buried through the slope, dressed shaft and open lantern.
   const ring=(shape,c,r,h,dy)=>piece(shape,c,x,y+dy,z,r,h,r,satin,Math.PI/8);
   ring(base,granite,.38,.32,-.06);ring(taper,stone,.38,.16,.18);
   ring(base,stone,.146,.43,.47);ring(base,gold,.162,.048,.60);
   ring(base,granite,.302,.104,.73);ring(base,gold,.258,.025,.79);
   piece(base,0xffefd0,x,y+.984,z,.215,.37,.215,glow,Math.PI/8);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4+Math.PI/8;
    piece(box,slate,x+.225*Math.cos(a),y+.984,z+.225*Math.sin(a),.029,.37,.029);
   }
   ring(base,gold,.34,.03,1.18);ring(base,slate,.38,.06,1.22);
   ring(taper,slate,.376,.136,1.313);ring(base,gold,.114,.031,1.39);
   ring(taper,gold,.072,.122,1.465);
  }
  function tablet(x,y,z,side){
   const at=(c,w,h,d,dy,dx=0)=>piece(box,c,x+dx,y+dy,z,w,h,d);
   at(granite,1.54,.26,.59,.04);at(stone,1.41,.13,.53,.224);
   for(const s of [-1,1]){
    at(wood,.126,2.04,.28,1.31,.605*s);
    at(gold,.155,.095,.29,.46,.605*s);
   }
   at(wood,1.39,1.48,.188,1.53);
   at(gold,1.43,.065,.28,2.26);at(slate,1.59,.137,.616,2.36);
   at(slate,1.28,.11,.38,2.48);at(gold,1.06,.062,.15,2.555);
   for(const direction of [1,-1]){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#193b38';ctx.fillRect(0,0,512,640);
    ctx.strokeStyle='#dab77e';ctx.lineWidth=7;ctx.strokeRect(12,12,488,616);
    ctx.lineWidth=2;ctx.strokeRect(25,25,462,590);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#deb77d';
    ctx.font='bold 57px "Kaiti SC", KaiTi, serif';
    ctx.fillText(direction===1?'后  山':'前  庭',256,112);
    ctx.fillStyle='#fff1c9';ctx.font='bold 92px "Kaiti SC", KaiTi, serif';
    ctx.fillText(direction===1?(side<0?'藏经阁':'山海行馆'):(side<0?'文昌帝君殿':'财神殿'),256,274,440);
    ctx.fillStyle='#ebd5aa';ctx.font='32px Georgia,serif';
    ctx.fillText(direction===1?(side<0?'SUTRA LIBRARY':'HILL VILLA'):(side<0?'WENCHANG':'WEALTH HALL'),256,387,426);
    ctx.lineWidth=13;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(256,561);ctx.lineTo(256,460);ctx.moveTo(196,514);ctx.lineTo(256,454);ctx.lineTo(316,514);ctx.stroke();
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const label=add(new T.Mesh(new T.PlaneGeometry(1.09,1.36),new T.MeshBasicMaterial({map:texture,toneMapped:false})),'后山双面指路牌');
    label.position.set(x,y+1.53,z+direction*.098);label.rotation.y=direction===1?0:Math.PI;
   }
  }
  for(const m of nav.islandLandscape.terrace.markers){
   const {x,z,side,hx,hz,height,label}=m,y=ground(x,z);
   if(m.kind==='sign')tablet(x,y,z,side);else lantern(x,y,z);
   world.cameraObstacles.push({x,z,hx,hz,label,y:y+height/2,hy:height/2});
  }
  for(const {shape,material,parts} of groups.values()){
   const batch=new T.InstancedMesh(shape,material,parts.length);
   parts.forEach(([matrix,colour],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,colour);});
   batch.castShadow=material!==glow;
   add(batch,material===glow?'松径灯芯':'后山路灯及牌坊');
  }
  return {root};
 }};
})();
;
/* Wenchang, the six stars of the Study and the Four Treasures of the Desk.
   The sculpture, mounts, brocade borders and offerings share three draw calls. */
(function () {
  'use strict';

  function create(T, world, nav, options = {}) {
    const root = new T.Group();
    root.name = '文昌帝君殿 · 星垣书香';
    root.position.set(-44, 0, 8.75);
    (world.interiorRoot || world.scene).add(root);

    const {sin,cos,PI} = Math;
    const gold=0xf5b449, bronze=0xb36a24, pale=0xffdf8f, lacquer=0x672326, timber=0x3c1719,
      jade=0x207f76, ink=0x142841, silk=0xa72723, red=0xbf3220, shadow=0x6a1723, ivory=0xf2dab0,
      clay=0xe5a472, cheek=0xbe704a, hair=0x2d2322, grey=0x5b4339, azure=0x112f4a, light=0xffe595;

    // Transform and pack each piece in shrine space. Keep indexed vertices
    // and normals, including the hard edges of the lacquer mouldings.
    const batches = new Map(), point=new T.Vector3(), v=new T.Vector3(), m=new T.Matrix4(), n=new T.Matrix3(),
      col=new T.Color(), pose=new T.Object3D();
    // Pigment and recess shading are baked into the existing vertex streams.
    // The falloff is in model space so the painted recesses stay put in flight.
    const spot=(x,y)=>Math.exp(-x*x-y*y);
    function paint(out,base,point,normal,shade){
      const {x:px,y,z}=point;
      const x=Math.abs(px), up=normal.y, front=normal.z;
      let r=col.r,g=col.g,b=col.b;
      if(base===clay){
        if(y>4.66){
          const brow=spot((x-.244)/.187,(y-5.339)/.092);
          const blush=spot((x-.331)/.172,(y-5.149)/.117);
          const wing=spot((x-.111)/.073,(y-5.102)/.062);
          const rim=spot((y-5.744)/.106,0);
          shade*=.99-.43*brow-.46*rim-.29*wing-.39*spot((y-4.87)/.134,x/.39);
          shade*=1-.24*spot((x-.093)/.06,(y-5.22)/.165)
            -.16*spot((x-.376)/.162,(y-5.012)/.099);
          shade*=.967+.058*up+.047*front;
          shade*=1-.24*spot((x-.504)/.079,(y-5.188)/.382);
          g*=1-.31*blush-.14*brow-.1*wing;
          b*=1-.23*blush-.13*brow;
        }else{
          shade*=.807+.14*front+.18*up;
          if(px>0)shade*=1-.27*spot((x-.365)/.11,(z-1.742)/.099);
          else shade*=1-.19*spot((x-.259)/.11,(z-1.102)/.093);
          g*=.94;b*=.92;
        }
      }else if(base===gold||base===pale||base===bronze){
        // Warm ochre in creases, a broken champagne edge on gilt mouldings.
        const edge=Math.max(0,front*.82+up*.57);
        const sheen=.11*sin(12*y+5*x+3*z)+.045*sin(31*x-12*y);
        shade*=.83+.24*up+.44*edge**8+sheen;
        g*=.91+.14*edge;
        b*=.78+.38*edge;
      }else if(base===ink||base===jade||base===azure){
        const stone=Math.max(0,.52*up+.79*front-.22*normal.x);
        shade*=.72+.22*up+.4*stone**3+.08*sin(17*x+12*y+2*z);
        if(base===ink&&y>5.65){
          b*=1.27;
          shade*=.99-.35*spot((y-5.89)/.096,x/.49)-.22*spot((y-6.38)/.086,x/.55);
        }
        if(base===jade&&z>0){
          shade*=.9+.38*up+.19*front;
          b*=1.13;
        }
        if(base===jade&&y>3.1&&z<-.6)shade*=.58;
      }else if(base===red||base===silk){
        // Shoulder roll, the shadow underneath both cuffs, and the lap.
        shade*=.93+.18*up+.055*sin(13*x+5*y-z);
        if(base===red){
          shade*=1-.48*spot((x-.71)/.29,(y-3.72)/.344)
            -.22*spot((x-1.42)/.55,(y-2.488)/.21);
          shade*=1-.36*spot((x-.562)/.294,(y-4.413)/.37);
        }else{
          shade*=1-.53*spot((x-.82)/.45,(y-2.39)/.497)
            -.29*spot(x/.56,(y-3.41)/.646);
        }
      }else if(base===hair||base===grey){
        shade*=.74+.23*front+.18*up+.13*sin(y*8+x*12);
        if(y<4.9)shade*=1-.26*spot((y-4.861)/.113,x/.315)
          -.32*spot((y-4.161)/.111,(px+.228)/.14);
        if(y>4.9&&x<.3)shade*=.9;
      }else if(base!==light)shade*=.92+.135*up;
      out.push(r*shade,g*shade,b*shade);
    }
    // Retain ranges only, not copies of the sculpture's vertex buffers.
    const fragments=[];
    let section='';
    function add(g, color, x=0, y=0, z=0, w=1, h=1, d=1, ax=0, ay=0, az=0) {
      const key = color===light?'灯火与星辉':[gold,bronze,pale].includes(color)?'鎏金雕花':'彩塑与髹漆';
      if (!batches.has(key)) batches.set(key,{p:[],n:[],c:[],i:[]});
      const b=batches.get(key), start=b.p.length/3;
      if(section){
        const ranges=b.ranges??=[], prev=ranges[ranges.length-1];
        const part=prev?.section===section&&prev.end===start?prev:{section,start,first:b.i.length};
        if(part!==prev)ranges.push(part);
        part.end=start+g.attributes.position.count;
        part.last=b.i.length+(g.index?.count??g.attributes.position.count);
      }
      pose.position.set(x,y,z);
      pose.rotation.set(ax,ay,az);
      pose.scale.set(w,h,d);
      pose.updateMatrix();
      m.copy(pose.matrix);
      n.getNormalMatrix(m);
      col.setHex(color);
      const {position,normal}=g.attributes;
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(m);
        b.p.push(point.x,point.y,point.z);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(n);
        b.n.push(v.x,v.y,v.z);
        const value=g.attributes.shade?.getX(i)??1;
        paint(b.c,color,point,v,value);
      }
      if(g.index) for(const k of g.index.array)b.i.push(start+k);
      else for(let k=0;k<position.count;k++)b.i.push(start+k);
    }
    const unit=new T.BoxGeometry(1,1,1), oval=new T.SphereGeometry(1,12,8),
      spark=new T.OctahedronGeometry(1), bead=new T.SphereGeometry(1,8,5),pin=new T.SphereGeometry(1,6,4), barrel=new T.CylinderGeometry(1,1,1,12);
    function box(c,x,y,z,w,h,d,ax=0,ay=0,az=0){add(unit,c,x,y,z,w,h,d,ax,ay,az);}
    function egg(c,x,y,z,w,h,d,ax=0,ay=0,az=0){
      const size=Math.max(w,h,d);add(c===light ? spark : size<.083 ? pin : size<.18 ? bead : oval,c,x,y,z,w,h,d,ax,ay,az);
    }
    // Spend the fine tessellation on the hands and face. Small fittings,
    // hem cords and the narrow halo are seen at only a few pixels across.
    const narrow=new T.CylinderGeometry(1,1,1,8);
    function cyl(c,x,y,z,r,h,ax=0,az=0){add(r<.13?narrow:barrel,c,x,y,z,r,h,r,ax,0,az);}
    function ring(c,x,y,z,r,t,ax=0){
      add(new T.TorusGeometry(r,t,c===light?3:4,r>1 ? 72 : 18),c,x,y,z,1,1,1,ax);
    }
    function thread(c,r,points,steps=9,taper){
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      path.arcLengthDivisions=steps*2;
      // Taper brush strokes along the curve without creating more batches.
      const sides=r<=.019 ? 3 : r<.03 ? 4 : 6;
      const geom=new T.TubeGeometry(path,steps,r,sides,false);
      if(taper){
        const {position,normal}=geom.attributes;
        for(let i=0;i<position.count;i++){
          const delta=r*(taper(Math.floor(i/(sides+1))/steps)-1);
          position.setXYZ(i,position.getX(i)+delta*normal.getX(i),
            position.getY(i)+delta*normal.getY(i),position.getZ(i)+delta*normal.getZ(i));
        }
      }
      add(geom,c);
    }
    // Closed horizontal contours [elevation, half-width, half-depth, depth,
    // lateral offset]. The lower cloak has radial pleats, the face is smooth.
    function form(c,profile,count=24,pleats=0,relief){
      const p=[],idx=[],shade=[];
      for(const [y,rx,rz,z=0,x=0] of profile){
        const base=p.length/3;
        for(let i=0;i<count;i++){
          const a=i*2*PI/count, f=1+pleats*cos(10*a);
          const u=x+sin(a)*rx*f;
          const depth=relief&&cos(a)>0 ? relief(u,y) : 0;
          p.push(u,y,z+cos(a)*rz*f+depth);
          if(pleats)shade.push(.82+.18*cos(10*a));
          if(base){
            const u=base+i,b=base+(i+1)%count;
            idx.push(u-count,b-count,b, u-count,b,u);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      if(pleats)g.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
      g.setIndex(idx);g.computeVertexNormals();
      add(g,c);
      // A lookup into the actual triangles keeps the embroidery on the fabric
      // even as the sleeve swells beyond the shoulder or folds into the lap.
      return (angle,y,lift=.015)=>{
        const layer=profile.findIndex(row=>row[0]>=y);
        const t=(y-profile[layer-1][0])/(profile[layer][0]-profile[layer-1][0]);
        const arc=(angle/(2*PI)+1)*count,i=Math.floor(arc),u=arc-i;
        const a=((layer-1)*count+i%count)*3,b=((layer-1)*count+(i+1)%count)*3;
        const above=count*3;
        const sample=k=>u>=t?(1-u)*p[a+k]+(u-t)*p[b+k]+t*p[b+above+k]:
          (1-t)*p[a+k]+(t-u)*p[a+above+k]+u*p[b+above+k];
        return [sample(0)+lift*sin(angle),y,sample(2)+lift*cos(angle)];
      };
    }
    const sides=[-1,1];
    function cloud(x,y,z,s,f=1,tilt=0){
      thread(gold,.023*f,[[0,0],[.23,.02],[.32,.14],[.22,.24],[.1,.17],[.15,.11],[.2,.13]]
        .map(([u,v])=>[x+s*u*f,y+v*f,z+tilt*u*f]),11);
    }

    // Lacquer screen, celestial circle and six inlaid stars. The two outer
    // vertical inscriptions are flat hangings within the rear wall lining.
    box(ink,0,3.56,-1.905,6.84,7.12,.096);
    // Indigo lacquer darkens near the frame. The warm reflected rim of
    // the aureole is baked into this panel, without another lamp or pass.
    const enamel=new T.PlaneGeometry(6.44,6.02,18,16);
    const enamelP=enamel.attributes.position, enamelShade=[];
    for(let i=0;i<enamelP.count;i++){
      const x=enamelP.getX(i), y=enamelP.getY(i);
      const r=Math.hypot(x,y-1.28);
      const edge=Math.min(1,(3.22-Math.abs(x))/.65,(3.01-Math.abs(y))/.44);
      enamelShade.push((.35+.65*edge)*(.58+1.48*spot((r-1.65)/.59,0)
        +.55*spot(x/2.5,(y-1.45)/1.92)));
    }
    enamel.setAttribute('shade',new T.Float32BufferAttribute(enamelShade,1));
    add(enamel,0x123850,0,3.88,-1.818);
    for(const s of sides){
      for(const x of [2.97,3.14,3.34])box(x===3.14?lacquer:gold,s*x,3.56,-1.76,x===3.14?.25:.048,6.86,.12);
      box(timber,s*2.888,3.96,-1.775,.104,5.83,.112);
      box(bronze,s*2.832,3.96,-1.748,.019,5.83,.042);
      for(const y of [1.02,6.91]){
        box(bronze,s*1.61,y,-1.705,3.21,.075,.09);
        for(let j=0;j<3;j++)box(gold,s*(2.94-j*.13),y+(y>3?-1:1)*(.13+j*.07),-1.675,.13,.13,.035,0,0,PI/4);
      }
      // Alternating bands of swept clouds, finer than the robe embroidery.
      for(let j=0;j<3;j++){
        const y=2.79+j*1.04, h=j===1?-.82:1;
        thread(bronze,.016,[[1.65,-.29],[2.12,-.20],[2.42,-.055],
          [2.63,-.044],[2.74,.083],[2.68,.22],[2.53,.237],[2.45,.138],[2.54,.087],[2.6,.137]]
          .map(([u,v])=>[s*u,y+h*v,-1.749]),18,a=>.3+.7*sin(PI*a));
        thread(gold,.013,[[2.04,-.085],[2.22,.018],[2.27,.14],[2.18,.207],[2.11,.14],[2.17,.109]]
          .map(([u,v])=>[s*u,y+h*v,-1.746]),11,a=>1-.51*a);
      }
    }
    box(timber,0,7.055,-1.69,6.96,.19,.33);
    box(gold,0,6.974,-1.508,6.85,.032,.033);
    for(const [r,t,c] of [[1.69,.05,bronze],[1.63,.02,light],[1.48,.016,gold],[1.27,.036,pale]]){
      add(new T.TorusGeometry(r,t,c===light?3:4,48),c,0,5.16,-1.405);
    }
    for(let i=0;i<48;i++){
      const a=i*PI/24,x=sin(a),y=cos(a);
      box(i%4?gold:pale,x*1.55,5.16+y*1.55,-1.38,.028,i%4?.074:.151,.058,0,0,-a);
      if(!(i%4))egg(light,x*1.69,5.16+y*1.69,-1.34,.07,.07,.065);
    }
    const stars=[[-2.52,5.44],[-2.11,5.93],[-1.96,6.52],[-1.26,6.72],[-.9,6.47],[-.68,6.75]];
    for(const s of sides){
      const pts=stars.map(([x,y])=>[s*x,y,-1.47]);
      thread(bronze,.012,pts,15);
      for(const [x,y,z] of pts){
        egg(light,x,y,z,.056,.056,.036);
        box(pale,x,y,z,.018,.245,.017);
        box(pale,x,y,z,.179,.018,.018);
      }
    }

    // Lotus dais, footrest and carved chair with paired cloud terminals.
    for(const [y,w,h,d,z,c] of [
      [.13,6.88,.26,4.18,.48,timber],[.295,6.92,.07,4.23,.48,bronze],
      [.445,6.54,.26,3.85,.44,lacquer],[.60,6.66,.08,4.02,.44,gold],
      [.685,6.78,.09,4.12,.44,ink],[.82,3.06,.18,1.30,1.69,timber],
      [.94,3.18,.06,1.4,1.69,gold],[1.39,3.55,1.32,2.25,.05,timber],
      [2.05,3.86,.12,2.48,.07,gold],[2.16,3.80,.16,2.41,.04,shadow],
      [3.15,3.58,3.86,.22,-1.09,lacquer],[3.31,3.27,3.36,.16,-.93,jade]
    ])box(c,0,y,z,w,h,d);
    // Recessed, clipped-corner panels carved into either side of the seat.
    // Each profile starts at the outer rail and returns to a shaded field.
    function thronePanel(s,y,h){
      const pts=[],indices=[],values=[];
      for(const [inset,rise,shade] of [[0,.003,.48],[.022,.025,1.17],
        [.054,.025,1.35],[.072,.043,2.15],[.088,.043,1.82],
        [.117,.010,.37],[.182,.011,.75],[.274,.013,1.02]]){
        const a=h-inset,b=1.006-inset,d=.147-inset*.37,k=pts.length/3;
        const corners=[[-b,-a+d],[-b+d,-a],[b-d,-a],[b,-a+d],
          [b,a-d],[b-d,a],[-b+d,a],[-b,a-d]];
        for(const [u,v] of corners){
          pts.push(s*(1.9+rise),y+v,.18-s*u);
          values.push(shade*(.91+.14*v/h));
        }
        if(k)for(let j=0;j<8;j++){
          const i=k+j,q=k+(j+1)%8;
          indices.push(i-8,q-8,q, i-8,q,i);
        }
      }
      const k=pts.length/3;
      pts.push(1.917*s,y,.18);values.push(1.19);
      for(let j=0;j<8;j++)indices.push(k-8+j,k-8+(j+1)%8,k);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      g.setAttribute('shade',new T.Float32BufferAttribute(values,1));
      g.setIndex(indices);g.computeVertexNormals();
      add(g,0x823329);
    }
    for(const s of sides){
      const x=s*1.78;
      box(lacquer,x,2.26,.18,.24,2.85,2.21);
      thronePanel(s,1.45,.526);
      thronePanel(s,2.912,.645);
      for(const z of [-.898,1.257])box(bronze,s*1.905,2.26,z,.023,2.75,.024);
      for(const a of sides)box(timber,x+.092*a,2.26,1.292,.038,2.77,.04);
      box(bronze,x,3.7,.24,.39,.145,2.51);
      box(timber,x,3.816,.24,.39,.102,2.55);
      add(barrel,0x86372a,x,3.857,.24,.222,2.55,.088,PI/2);
      box(gold,x,3.775,.24,.414,.022,2.533);
      cyl(gold,x,4.51,-.99,.135,1.5);
      egg(pale,x,5.29,-.99,.19,.23,.19);
      for(const y of [1.15,1.75,2.38,2.93,3.48]){
        box(bronze,x,y,1.305,.148,.148,.048,0,0,PI/4);
        add(spark,gold,x,y,1.326,.092,.092,.047);
      }
      ring(bronze,x,3.73,1.52,.219,.059);
      egg(jade,x,3.73,1.52,.156,.156,.118);
      thread(gold,.082,[[x,4.97,-.98],[s*1.34,5.16,-1.03],[s*.75,5.04,-.99],[0,5.28,-1.02]]);
      egg(ink,s*.73,1.14,1.78,.36,.20,.55);
      box(bronze,s*.73,1.019,1.75,.71,.078,1.01);
      egg(gold,s*.73,1.20,2.191,.128,.105,.148);
    }

    // Seated scholar in vermilion court robes. Keep the folds of the robe
    // clear of the ruyi and drape the sleeves over the knees.
    section='robe';
    const skirt=form(silk,[[1.24,1.30,.53,1.25],[1.33,1.38,.64,1.25],[1.51,1.37,.63,1.25],
      [2.19,1.37,.69,1.17],[2.55,1.48,.92,.92],[2.79,1.44,1.02,.73],
      [2.94,1.26,.99,.60],[3.1,1.03,.73,.32],[3.50,.99,.68,.16],
      [4.01,1.10,.65,.12],[4.39,1.24,.58,.02],[4.54,1.19,.55,.02],
      [4.68,.72,.43,0],[4.71,.34,.37,0]],48,.039);
    for(const [y,c,h] of [[1.27,gold,.099],[1.41,jade,.15],[1.513,pale,.035],[1.58,bronze,.028]]){
      form(c,[[y-h/2,1.408,.67,1.25],[y+h/2,1.408,.67,1.25]],48,.04);
    }
    for(const s of sides){
      for(const y of [1.87,2.28,2.65]){
        const spiral=[[0,0],[.23,.02],[.32,.14],[.22,.24],[.1,.17],[.15,.11],[.2,.13]];
        thread(gold,.018,spiral.map(([u,v])=>skirt(s*(.055+u*.536),y+v*.72)),14);
      }
      for(let i=0;i<3;i++){
        const row=4.68-i*.091;
        thread([ivory,jade,gold][i],[.085,.072,.033][i],[[s*(.39+i*.095),row,.25],[s*(.34+i*.08),4.53-i*.046,.50],
          [s*(.18+i*.08),4.34-i*.04,.666],[0,4.11-i*.085,.79]]);
      }
      section=s>0?'left':'';
      const sleeve=form(red,[[2.32,.05,.04,1.33,1.19*s],[2.46,.56,.37,1.31,1.16*s],
        [2.73,.70,.45,1.25,1.11*s],[3.13,.68,.53,1.17,1.03*s],
        [3.61,.64,.74,.85,1.03*s],[3.94,.71,.76,.58,.99*s],
        [4.31,.64,.66,.31,1.03*s],[4.51,.49,.5,.122,1.01*s],[4.598,.297,.344,.048,.946*s],[4.632,0,0,0,.865*s]],32,.031);
      // Each side of the open cuff arcs outwards over the elbow, never
      // cutting across the air gap under the raised hand.
      for(const [color,r,d] of [[gold,.028,-.092],[jade,.064,0],[pale,.021,.107],[bronze,.013,.191]]){
        const edge=[[-.722,3.884],[-.519,3.616],[-.461,3.44],[-.39,3.13],[-.326,2.93],
          [-.247,2.752],[-.143,2.629],[.046,2.527],[.345,2.492],[.648,2.519],[.893,2.599],[1.235,2.711]];
        thread(color,r,edge.map(([a,y],j)=>sleeve(s*(a+d*Math.max(0,1-j/8)),y+d*.57*Math.min(j/8,1))),20);
      }
      // Ruyi collar and a twin plume, with a second thread picking out
      // the edge of the yoke. The index lines follow each arm independently.
      const braid=(color,r,path,steps=14)=>thread(color,r,
        path.map(([a,y])=>sleeve(s*a,y)),steps,t=>.19+.81*Math.min(1,10*t,10*(1-t)));
      for(const [u,y,k] of [[.06,2.852,.93],[.023,3.215,1.18],[-.012,2.824,-.44]]){
        const spiral=[[0,0],[.23,.02],[.32,.14],[.22,.24],[.1,.17],[.15,.11],[.2,.13]];
        braid(gold,.02,spiral.map(([x,h])=>[u+k*x*1.52,y+h*Math.abs(k)]));
      }
      for(const [color,r,d] of [[gold,.028,0],[jade,.048,-.068],[pale,.014,-.129]]){
        braid(color,r,[[-1.137,4.327],[-.831,4.235],[-.39,4.14],[-.16,4.019],[.09,3.98],[.31,4.01],
          [.5,4.081],[.72,4.15],[.93,4.13],[1.19,4.075],[1.42,4.03]].map(([u,y])=>[u,y+d]));
      }
      braid(gold,.021,[[-.454,4.222],[-.39,4.208],[-.178,4.279],[.015,4.232],[.178,4.167],
        [.36,4.187],[.522,4.29],[.424,4.388],[.236,4.395],[.147,4.332],[.231,4.295],[.323,4.311]],21);
      braid(pale,.012,[[.529,4.304],[.69,4.4],[.906,4.393],[1.04,4.313],
        [.938,4.269],[.806,4.304],[.807,4.363]]);
      braid(bronze,.019,[[.075,3.778],[.299,3.711],[.559,3.767],[.652,3.86],[.549,3.906],[.41,3.844],[.472,3.811]]);
      for(let j=0;j<4;j++){
        const a=.789+j*.18;
        egg(gold,...sleeve(s*a,3.936-.058*j,.025),.029,.033,.029);
      }
      section='robe';
      // A narrow wave border rises from the hem, framing the front panel.
      for(const [u,y] of [[.444,1.66],[.82,1.777],[.634,2.095],[.494,2.42]]){
        const motif=[[-.125,-.069],[-.015,-.029],[.079,.089],[.154,.114],[.21,.062],
          [.163,.019],[.124,.043]];
        thread(gold,.016,motif.map(([a,h])=>skirt(s*(a+u),y+h)),13);
        thread(bronze,.013,[[.02,-.038],[.117,-.061],[.211,-.019],[.289,-.015]]
          .map(([a,h])=>skirt(s*(a+u),y+h)),8);
      }
      for(let k=0;k<3;k++){
        const a=.283+k*.033;
        thread([bronze,jade,pale][k],[.018,.032,.011][k],
          [1.525,1.69,2.19,2.55,2.71,2.79,2.94,3.1,3.334].map(y=>skirt(s*a,y)),16);
      }
      for(let j=0;j<3;j++){
        const a=j*.27;
        box(j===0?pale:gold,s*(.435+a),1.4,1.904-.174*a,.095,.095,.035,0,s*.175,PI/4);
      }
    }

    // Jade plaques on the golden girdle sit between the two cuffs.
    for(const [y,c,h] of [[3.317,gold,.045],[3.423,ink,.168],[3.528,gold,.045]]){
      form(c,[[y-h/2,1.088,.747,.222],[y+h/2,1.084,.748,.224]],32);
    }
    for(let i=-2;i<3;i++){
      const a=.205*i;
      box(gold,1.1*sin(a),3.431,.223+.753*cos(a),.186,.145,.05,0,a);
      box(jade,1.125*sin(a),3.431,.223+.782*cos(a),.146,.117,.034,0,a);
    }

    // His left hand cradles a jade ruyi. His right hand comes out of the
    // folded cuff to stroke the beard. NMTH Collection 2017.001.0353.
    function cuff(start,end){
      const a=new T.Vector3(...start),b=new T.Vector3(...end);
      const axis=b.clone().sub(a).normalize();
      const rot=new T.Euler().setFromQuaternion(new T.Quaternion()
        .setFromUnitVectors(new T.Vector3(0,1,0),axis));
      for(const [dist,thick,r0,r1,color] of [[-.24,.665,.357,.296,red],[.085,.102,.283,.281,gold],
        [.32,.56,.236,.249,ivory],[.59,.055,.254,.254,bronze],
        [.75,.293,.255,.226,ivory],[.889,.077,.238,.238,gold],[.961,.074,.226,.218,ivory]]){
        const h=a.distanceTo(b)*thick;
        add(new T.CylinderGeometry(r1,r0,h,14,1,dist>0&&dist<.95),color,...a.clone().lerp(b,dist).toArray(),1,1,1,rot.x,rot.y,rot.z);
      }
    }
    section='left';
    cuff([.799,3.593,1.21],[.468,3.718,1.54]);
    egg(clay,.399,3.711,1.606,.237,.198,.142,0,0,.24);
    const celadon=0x70c4a4;
    const wand=[[.26,3.104,1.832],[.395,3.36,1.722],[.38,3.73,1.713],
      [.516,4.027,1.58],[.792,4.239,1.4],[.921,4.493,1.279]];
    thread(gold,.083,wand,18,t=>1-.26*sin(PI*t));
    thread(celadon,.045,wand.map(([x,y,z])=>[x,y,z+.055]),18);
    egg(gold,.26,3.108,1.829,.112,.129,.087,0,0,-.52);
    egg(jade,.26,3.109,1.901,.072,.088,.026,0,0,-.52);
    for(const [x,y,z,w,h] of [[.962,4.595,1.269,.224,.248],[.772,4.49,1.296,.151,.152],[1.128,4.465,1.245,.149,.158]]){
      egg(gold,x,y,z,w,h,.111,0,0,-.24);
      egg(jade,x,y,z+.047,w*.87,h*.87,.098,0,0,-.24);
    }
    for(const s of sides)thread(celadon,.018,[[.943,4.418,1.413],[.951+s*.094,4.509,1.42],
      [.953+s*.106,4.63,1.412],[.969+s*.063,4.707,1.405],[.971,4.665,1.412]],10);
    egg(pale,.961,4.594,1.423,.04,.063,.029);
    egg(clay,.226,3.8,1.694,.082,.176,.085,0,0,.184);
    for(let i=0;i<4;i++){
      const y=3.56+.097*i;
      thread(clay,.055,[[.556,y+.056,1.602],[.536,y-.024,1.779],
        [.418,y-.041,1.863-.015*i],[.29-.024*i,y+.01,1.815],[.277-.025*i,y+.035,1.75]],8,
        t=>1-Math.pow(t,6)*.86);
    }
    section='';
    cuff([-.752,3.642,1.378],[-.487,3.982,1.224]);
    egg(clay,-.379,4.043,1.166,.177,.297,.148,-.48,0,-.634);
    egg(clay,-.355,4.26,.981,.085,.173,.092,-.54,0,-.18);
    for(let j=0;j<4;j++){
      const u=j*.069,y=4.041+.069*j;
      thread(clay,.052,[
        [-.409-u*.3,y-.125,1.264-u*.29],[-.256-u*.49,y-.01,1.206-u*.5],
        [-.124-u*.52,y+.072,1.107-u*.47],[-.05-u*.545,y+.109,.955-u*.36]
      ],8,t=>1-.81*Math.pow(t,6));
    }

    section='head';
    // Gently taper the jaw, cheeks, and forehead. Facial brushwork follows
    // the actual contour to hold its shape from the doorway and side aisles.
    cyl(clay,0,4.78,.04,.355,.42);
    const face=[[4.67,.19,.22,.15],[4.73,.31,.365,.12],[4.88,.46,.46,.09],
      [4.996,.529,.517,.059],[5.074,.566,.536,.052],[5.164,.588,.558,.034],
      [5.218,.591,.565,.024],[5.261,.591,.569,.021],[5.326,.581,.569,.021],
      [5.381,.577,.564,.015],[5.439,.573,.557,.012],[5.53,.561,.554,.01],
      [5.623,.552,.545,.007],[5.704,.548,.536,.005],[5.87,.511,.487],
      [6.06,.326,.381],[6.14,0,0]];
    function relief(px,y){
      const x=Math.abs(px);
      return .04*spot((x-.327)/.146,(y-5.161)/.094)
        +.032*spot((x-.241)/.197,(y-5.43)/.062)
        -.036*spot((x-.246)/.162,(y-5.33)/.077)
        -.018*spot((x-.12)/.071,(y-5.061)/.076)
        +.019*spot(x/.17,(y-4.949)/.077);
    }
    form(clay,face,42,0,relief);
    function skin(x,y){
      const i=face.findIndex(r=>r[0]>=y), [a,w,d,z=0]=face[i-1], [b,w1,d1,z1=0]=face[i];
      const t=(y-a)/(b-a);
      return relief(x,y)+z+(z1-z)*t+(d+(d1-d)*t)*Math.sqrt(Math.max(0,1-(x/(w+(w1-w)*t))**2));
    }
    for(const s of sides){
      const line=(color,r,pts,thickness)=>thread(color,r,
        pts.map(([x,y,h=.006])=>[s*x,y,skin(x,y)+h]),9,thickness);
      egg(clay,s*.566,5.226,-.014,.12,.245,.131,0,0,-s*.14);
      egg(cheek,s*.602,5.237,.061,.067,.158,.072);
      egg(gold,s*.588,5.018,.065,.06,.065,.055);
      // A low, curved arch and a narrow iris under the upper
      // eyelid give the scholar a downcast gaze from the hall's ground floor.
      const flick=t=>.06+.94*Math.sqrt(sin(PI*t));
      line(cheek,.009,[[.117,5.318],[.197,5.372],[.304,5.368],[.408,5.344]],flick);
      line(0xe2be91,.021,[[.128,5.297],[.212,5.31],[.303,5.314],[.402,5.329]],flick);
      line(0x9d543f,.008,[[.128,5.295],[.211,5.283],[.297,5.286],[.405,5.329]],flick);
      const iris=skin(.251,5.306);
      add(bead,0x49271a,s*.251,5.31,iris+.025,.042,.026,.015,0,s*.419);
      egg(0x181516,s*.251,5.312,iris+.034,.031,.023,.011,0,s*.419);
      egg(ivory,s*.251-.012,5.317,iris+.046,.008,.007,.005);
      line(hair,.013,[[.122,5.292],[.189,5.326,.028],[.269,5.333,.038],
        [.346,5.333,.023],[.407,5.333],[.444,5.351]],flick);
      line(hair,.028,[[.095,5.468],[.176,5.482],[.306,5.503],[.405,5.51],[.487,5.468]],
        t=>Math.pow(Math.max(0,sin(PI*Math.pow(t,.69))),.69));
      line(grey,.008,[[.126,5.486],[.241,5.515],[.379,5.526],[.486,5.475]],flick);
      line(0xca845a,.006,[[.161,5.255],[.247,5.239],[.344,5.247],[.434,5.29]],flick);
    }
    form(clay,[[5.046,.058,.056,.602],[5.068,.094,.084,.608],[5.102,.106,.101,.609],[5.136,.097,.097,.608],[5.175,.081,.087,.594],
      [5.287,.058,.061,.574],[5.377,.054,.039,.56],[5.43,.05,.036,.527]],18);
    for(const s of sides){
      add(bead,0xd7996c,s*.094,5.084,.609,.056,.041,.054);
      egg(grey,s*.078,5.059,.645,.041,.012,.018);
    }
    thread(0xbf6549,.016,[[-.143,4.948,.555],[-.061,4.921,.579],[0,4.919,.585],
      [.061,4.921,.579],[.143,4.948,.555]],9,t=>sin(PI*t)**.72);
    thread(lacquer,.01,[[-.153,4.949,.555],[-.07,4.935,.587],[0,4.934,.596],
      [.07,4.935,.587],[.153,4.949,.555]],10,t=>sin(PI*t)**.52);
    // The beard follows the stroking hand. Broad locks carry broken traces of
    // grey pigment, with staggered ends rather than a single conical point.
    const locks=form(hair,[[3.62,.001,.001,1.175,.041],[3.731,.094,.048,1.128,.01],
      [3.854,.166,.076,1.086,-.041],[3.986,.182,.098,1.018,-.073],
      [4.158,.23,.123,.901,-.051],[4.35,.327,.134,.753,-.005],
      [4.526,.359,.147,.632,.02],[4.689,.409,.166,.514,.006],
      [4.785,.396,.145,.461],[4.844,.302,.113,.453],
      [4.887,.151,.078,.494],[4.9,.05,.024,.522]],36,.084);
    for(const s of sides){
      thread(hair,.048,[[-.008*s,5.009,.61],[s*.128,5.011,.593],[s*.214,4.973,.564],
        [s*.294,4.846,.561],[s*.364,4.702,.595],[s*.398,4.641,.614]],
        15,t=>(1-.97*t**3)*(.47+.57*sin(PI*t)));
      thread(grey,.008,[[s*.019,5.019,.632],[s*.122,5.022,.628],[s*.22,4.988,.602],
        [s*.305,4.84,.591],[s*.372,4.707,.616]],10,t=>sin(PI*t));
      thread(hair,.057,[[s*.507,5.738,.215],[s*.535,5.328,.206],[s*.487,5.028,.27],
        [s*.409,4.82,.398],[s*.323,4.645,.545],[s*.218,4.48,.692]],14,
        t=>.69+.38*sin(PI*t));
      for(let j=0;j<5;j++){
        const a=.08+.203*j;
        const path=[4.863-.018*j,4.745,4.612,4.449,4.323,4.197,4.02,3.892,3.753]
          .map(y=>locks(s*a+.068*sin(9*y+j),y,.006));
        const end=3.514+j*.06+.021*s;
        path.push([s*(.038+j*.031)+.008,end,1.201-.023*j]);
        thread([grey,0x453533,0x745a4a,0x503d35,0x392b2c][j],.01,
          path,16,t=>sin(PI*t)**.54);
        if(j<4){
          const inner=path.map(([x,y,z],i)=>[x+s*(.026+.009*sin(2*i+j)),y,z-.005]);
          thread(0x1e1b1b,.009,inner,13,t=>sin(PI*t)**.63);
        }
      }
    }

    // Winged court cap, engraved gold combs, jade boss and vermilion ties.
    const crown=form(ink,[[5.72,.59,.599],[5.891,.63,.605],[6.063,.592,.57],[6.201,.491,.519,-.04],
      [6.40,.438,.398,-.11],[6.475,.32,.281,-.109],[6.50,0,0,-.109]],32);
    for(const [y,w,d,z] of [[5.771,.62,.621,0],[5.928,.642,.626,0],[6.38,.465,.434,-.101]]){
      form(gold,[[y-.026,w,d,z],[y+.026,w,d,z]],32);
    }
    for(const s of sides){
      // The wings fall to either shoulder, ending in paired ruyi clouds.
      const wing=[[.504,6.026,.008],[.85,6.017,-.066],[1.108,5.928,-.141],
        [1.206,5.732,-.19],[1.134,5.539,-.164],[1.031,5.4,-.084],[1.008,5.216,.001]];
      const points=(d,z)=>wing.map(([x,y,v],j)=>[s*(x+d*sin(j*.47)),y+d*cos(j*.47),v+z]);
      thread(ink,.121,points(0,0),20,t=>1.15-.32*t);
      for(const d of [-.085,.085])thread(gold,.019,points(d,.098),18);
      thread(jade,.028,points(0,.126),18);
      egg(gold,s*.563,6.021,.151,.039,.127,.039,0,0,s*.175);
      egg(ink,s*.568,6.025,.185,.029,.076,.023,0,0,s*.175);
      for(const [x,y,r] of [[1.016,5.149,.169],[.867,5.094,.109],[1.16,5.093,.126]]){
        egg(gold,x*s,y,.049,r,r,.083);
        egg(ink,x*s,y,.08,r*.87,r*.86,.081);
      }
      egg(jade,s*1.017,5.144,.158,.078,.091,.052);
      egg(pale,s*1.017,5.144,.204,.027,.039,.015);
      thread(silk,.047,[[s*.531,5.789,-.142],[s*.676,5.201,-.266],[s*.729,4.899,-.18],[s*.932,4.621,-.19]]);
      // Pair the layered brow band with a continuous scroll at each temple.
      for(let j=0;j<3;j++){
        const a=.227+j*.258;
        const cord=[5.926,6.063,6.201,6.375].map(y=>crown(s*a,y,.009));
        thread(j===0?pale:gold,.014,cord,8);
      }
      for(let i=1;i<=5;i++){
        const a=.191*i+.156;
        box(i%2?pale:jade,s*.646*sin(a),5.849,.619*cos(a),.064,.064,.038,0,s*a,PI/4);
      }
      thread(gold,.012,[[.039,6.018],[.078,6.121],[.194,6.169],[.337,6.165],
        [.418,6.099],[.357,6.065],[.283,6.092],[.321,6.115]]
        .map(([a,y])=>crown(a*s,y,.014)),17);
      thread(bronze,.012,[[.038,6.039],[.137,6.187],[.263,6.246],[.519,6.307],
        [.736,6.349],[1.012,6.283]].map(([a,y])=>crown(a*s,y,.011)),12);
    }
    add(oval,gold,0,5.891,.619,.151,.171,.074);
    add(oval,jade,0,5.895,.666,.102,.12,.062);
    egg(pale,-.028,5.938,.72,.014,.026,.009,0,0,-.47);
    egg(gold,0,6.491,-.107,.174,.069,.169);
    egg(jade,0,6.602,-.10,.104,.105,.104);

    section='';
    // A scroll, writing brushes, ink, inkstone and bound books are laid
    // beside the censer. All candles and incense are anchored in their cups.
    // The upper slab carries the contact shadows of the stationary objects.
    // Sample the timber along its grain in the same vertex batch as the legs.
    const altarTop=new T.PlaneGeometry(6.52,1.47,26,7);
    const topShade=[];
    for(let i=0;i<altarTop.attributes.position.count;i++){
      const x=altarTop.attributes.position.getX(i),z=3.846-altarTop.attributes.position.getY(i);
      topShade.push(.99+.068*sin(28*z+sin(2*x))-.70*spot(x/.376,(z-4.143)/.34)
        -.71*spot((Math.abs(x)-2.44)/.28,(z-3.804)/.30)-.74*spot((x-2.051)/.205,(z-3.885)/.225)
        -.64*spot((x+1.62)/.54,(z-3.95)/.43)-.68*spot((x-1.27)/.54,(z-3.88)/.48)
        -.46*spot((x+.86)/.21,(z-3.91)/.31));
    }
    altarTop.setAttribute('shade',new T.Float32BufferAttribute(topShade,1));
    add(altarTop,lacquer,0,1.421,3.846,1,1,1,-PI/2);
    box(0x441d18,0,1.178,3.846,6.35,.17,1.30);
    box(timber,0,1.313,3.846,6.63,.10,1.55);
    box(gold,0,1.365,3.846,6.64,.018,1.56);
    box(lacquer,0,1.396,3.846,6.52,.048,1.47);
    box(0x9d5032,0,1.291,3.846,6.65,.018,1.562);
    box(0x56251c,0,1.096,3.846,6.44,.05,1.32);
    // A continuous swept apron turns down into the front posts. Thin facets
    // catch the light above and below the recessed field, with no centre sign.
    const edge=[[0,.925],[.86,.923],[1.54,.9],[1.76,.895],[1.9,.84],[1.99,.836],
      [2.11,.868],[2.25,.871],[2.36,.846],[2.46,.773],[2.55,.65],[2.63,.591],[2.82,.581]];
    const contour=[...edge.slice(1).reverse().map(([x,y])=>[-x,y]),...edge];
    function moulding(c,shape){
      const ps=[],is=[],shade=[];
      for(const [x,base] of contour){
        const id=ps.length/3,m=shape.length;
        shape.forEach(([h,z,tint],k)=>{
          ps.push(x,h===null?1.103:base+h,z);
          shade.push(tint*(1+.07*sin(3*x+k*.8)));
          if(id&&k)is.push(id+k-m-1,id+k-1,id+k,id+k-m-1,id+k,id+k-m);
        });
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));
      geo.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
      geo.setIndex(is);geo.computeVertexNormals();add(geo,c);
    }
    moulding(0x5d231b,[[.008,4.307,.46],[0,4.447,.63],[.018,4.475,1.27],[.052,4.475,.86],[.069,4.46,1.17],[null,4.46,.44]]);
    moulding(bronze,[[.025,4.477,.85],[.043,4.477,1.28]]);
    // Low-relief grain follows the long rail, tapering at its ends.
    for(let k=0;k<6;k++){
      const pts=[];
      for(let j=0;j<=9;j++){
        const x=-3.03+j*.643+.19*sin(7*k);
        pts.push([x,1.122+.022*k+.009*sin(2*x+2*k)+.005*cos(x*5+.6*k),4.497]);
      }
      thread(k%2?0x652921:0x321613,.0045,pts,10,t=>sin(PI*t));
    }
    const ferrule=new T.CylinderGeometry(1,1,1,10,1,true);
    for(const s of sides){
      for(const z of [3.40,4.34]){
        cyl(timber,2.90*s,.576,z,.142,1.15);
        for(const y of [.068,.199,.924])add(ferrule,bronze,2.9*s,y,z,.144,y>.9?.082:.046,.144);
        cyl(0x54231c,2.9*s,.125,z,.158,.09);
      }
      box(lacquer,s*2.90,.37,3.875,.128,.144,.94);
      cloud(2.747*s,.86,4.49,-s,.70);
      const x=s*2.44;
      for(const [y,r,h,c] of [[1.479,.239,.116,bronze],[1.688,.068,.328,gold],
        [1.826,.167,.079,bronze],[1.889,.265,.052,gold],[2.103,.084,.406,red],
        [2.342,.015,.078,timber]])cyl(c,x,y,3.804,r,h);
      egg(gold,x,1.66,3.804,.102,.114,.102);
      // Side chests at the base carry rolls of cloth and academic petitions.
      const cx=s*2.595;
      box(timber,cx,1.024,.13,.91,.588,.95);
      box(0x7d3023,cx,.983,.13,.918,.382,.958);
      box(0x49211c,cx,.759,.13,.951,.058,.984);
      box(lacquer,cx,1.261,.13,.952,.129,.99);
      box(gold,cx,1.337,.13,.961,.023,.998);
      box(0x983f2c,cx,1.354,.13,.902,.012,.941);
      for(const sign of sides){
        box(bronze,cx+sign*.451,.984,.587,.037,.39,.066);
        for(const y of [.845,1.116,1.257])
          box(0xc09557,cx+sign*.418,y,.614,.094,.048,.034);
      }
      box(bronze,cx,1.178,.636,.146,.146,.022,0,0,PI/4);
      box(timber,cx,1.17,.65,.073,.11,.015);
      box(gold,cx,1.135,.671,.044,.127,.035);
      box(gold,cx,1.17,.68,.092,.032,.036);
      for(let i=0;i<3;i++){
        const sx=s*(2.43+i*.169),sz=.116+.022*sin(4*i);
        cyl(ivory,sx,1.445,sz,.084,.907,PI/2);
        cyl(silk,sx,1.445,sz,.092,.147,PI/2);
        for(const [rad,colour] of [[.055,0xc09863],[.039,ivory],[.018,timber]])
          add(new T.CircleGeometry(rad,8),colour,sx,1.445,sz+.458-rad*.065);
      }
    }
    for(let i=0;i<3;i++){
      const y=1.473+i*.107, x=-1.646+i*.035, z=3.95-i*.018, angle=.094*i;
      box(ivory,x,y,z,.832,.085,.593,0,angle);
      for(const f of sides){
        box(i===1?jade:azure,x,y+f*.047,z,.864,.012,.613,0,angle);
        box(0xcda77a,x,y+f*.014,z,.831,.005,.596,0,angle);
      }
      // Four stitches around the long spine, with a folded silk bookmark.
      for(const u of [-.337,-.118,.118,.337])
        box(0xae8052,x+u*cos(angle)+.307*sin(angle),y,z+.307*cos(angle)-u*sin(angle),.015,.113,.025,0,angle);
    }
    box(silk,-1.778,1.531,4.247,.054,.009,.197,0,.094);
    box(0xf1d598,-1.444,1.742,3.871,.295,.006,.087,0,.188);
    box(ink,-.864,1.457,3.914,.311,.071,.488);
    box(hair,-.877,1.536,3.89,.148,.09,.278,0,.29);
    box(ivory,1.268,1.44,3.878,.882,.036,.79);
    for(const s of sides)cyl(0xdbad63,1.268+s*.442,1.495,3.878,.074,.904,PI/2);
    for(const s of sides){
      const tip=1.268+s*.442;
      cyl(0xffe2a2,tip,1.495,4.331,.054,.011,PI/2);
      cyl(timber,tip,1.495,4.35,.031,.042,PI/2);
      box(0xbd844e,1.268,1.46,3.878+s*.337,.792,.004,.014);
    }
    box(silk,1.494,1.461,4.106,.084,.004,.084);
    cyl(jade,2.051,1.61,3.885,.141,.38);
    cyl(timber,2.051,1.45,3.885,.157,.058);
    for(const y of [1.489,1.728])add(ferrule,bronze,2.051,y,3.885,.144,.014,.144);
    cyl(ink,2.051,1.808,3.885,.119,.007);
    box(0xe4bc73,2.051,1.608,4.024,.092,.092,.008,0,0,PI/4);
    box(jade,2.051,1.608,4.03,.054,.054,.008,0,0,PI/4);
    cyl(gold,2.051,1.79,3.885,.149,.034);
    for(let i=-1;i<=1;i++){
      const angle=i*.25;
      cyl(bronze,2.051-.203*sin(angle),1.89,3.885,.024,.662,0,angle);
      egg(hair,2.051-.57*sin(angle),1.66+.57*cos(angle),3.885,.041,.097,.041,0,0,angle);
    }
    const incenseZ=4.143;
    cyl(bronze,0,1.49,incenseZ,.266,.131);
    egg(gold,0,1.644,incenseZ,.418,.214,.418);
    cyl(bronze,0,1.798,incenseZ,.368,.12);
    cyl(ink,0,1.866,incenseZ,.34,.019);
    for(const s of sides)ring(gold,s*.439,1.785,incenseZ,.135,.035);
    for(let i=-1;i<=1;i++){
      cyl(silk,.107*i,2.111,incenseZ,.012,.485);
      egg(light,.107*i,2.36,incenseZ,.018,.028,.018);
    }

    // Keep the calligraphy on the two wall scrolls only.
    const inscriptions=[['满庭星斗照书窗',-4.49,3.958,-1.798,1.13,5.45],
      ['一卷清风开慧眼',4.49,3.958,-1.798,1.13,5.45]];
    for(const [,x,y,z,w,h] of inscriptions){
      box(timber,x,y,z-.051,w+.092,h+.092,.087);
      for(const s of sides){
        box(gold,x+s*(w+.01)/2,y,z,.032,h+.08,.026);
        box(gold,x,y+s*(h+.01)/2,z,w+.07,.023,.026);
        cyl(bronze,x,y+s*(h+.092)/2,z,.047,w+.235,0,PI/2);
      }
    }
    function calligraphy(){
      if(typeof document==='undefined')return;
      const canvas=document.createElement('canvas');
      canvas.width=512;canvas.height=1024;
      const ctx=canvas.getContext?.('2d');
      if(!ctx)return;
      const p=[],uv=[],idx=[];
      const rects=[[0,0,256,838],[256,0,256,838]];
      ctx.textAlign='center';ctx.textBaseline='middle';
      inscriptions.forEach(([title,x,y,z,w,h],i)=>{
        const [l,t,width,height]=rects[i];
        ctx.fillStyle='#571d23';ctx.fillRect(l,t,width,height);
        ctx.strokeStyle='#b88743';ctx.lineWidth=3;
        ctx.strokeRect(l+14,t+13,width-28,height-26);
        ctx.strokeRect(l+20,t+19,width-40,height-38);
        ctx.fillStyle='#ffe098';
        ctx.font='bold 87px STKaiti,KaiTi,"Noto Serif CJK SC",serif';
        [...title].forEach((ch,j)=>{
          const f=(j+.5)/title.length-.5;
          ctx.fillText(ch,l+width*.5,t+height*(.5+f*.91));
        });
        const base=p.length/3;
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
          p.push(x+(a-.5)*w,y+(b-.5)*h,z+.006);
          uv.push((l+1+a*(width-2))/512,1-(t+1+(1-b)*(height-2))/1024);
        }
        idx.push(base,base+1,base+2, base,base+2,base+3);
      });
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);
      const panel=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,toneMapped:false}));
      panel.name='文昌帝君 · 书窗楹联';root.add(panel);
    }
    calligraphy();

    for(const [name,b] of batches){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      g.setIndex(b.i);
      for(const range of b.ranges||[])fragments.push({g,...range});
      const metal=name==='鎏金雕花';
      const material=name==='灯火与星辉'?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):
        new T.MeshStandardMaterial({vertexColors:true,roughness:metal?.318:.739,metalness:metal?.51:.015,
          emissive:metal?0x301c05:0x080404});
      const piece=new T.Mesh(g,material);
      piece.name='文昌帝君 · '+name;
      root.add(piece);
    }
    batches.clear();

    // Low-overdraw quads share one animated material. No extra light source,
    // CPU particle simulation, texture fetch or shadow pass is required.
    const time={value:0};
    const p=[],uv=[],kind=[],idx=[];
    function effect(type,x,y,z,w,h){
      const base=p.length/3;
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        p.push(x+a*w/2,y+b*h/2,z);uv.push(a,b);kind.push(type);
      }
      idx.push(base,base+1,base+2,base,base+2,base+3);
    }
    effect(0,0,5.16,-1.49,3.79,3.79);
    effect(1,0,3.078,incenseZ,1.16,1.44);
    for(const s of sides)effect(s*3,s*2.44,2.512,3.805,.84,.928);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('kind',new T.Float32BufferAttribute(kind,1));
    g.setIndex(idx);
    const fx=new T.Mesh(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      uniforms:{clock:time},
      vertexShader:`attribute float kind;
        varying float role;
        varying vec2 q;
        void main(){
          role=kind; q=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`uniform float clock;
        varying float role;
        varying vec2 q;
        void main(){
          float a;
          vec3 color=vec3(1.,.64,.24);
          if(abs(role)<.5){
            float r=length(q);
            a=(1.-smoothstep(.34,.993,r))*(.42+.038*sin(clock*1.25));
          }else if(abs(role)<1.5){
            float t=.5+.5*q.y;
            a=0.;
            for(int k=0;k<3;k++){
              float j=float(k)-1.;
              float u=q.x-j*.184-t*(.24*sin(t*8.-clock*1.5+j)+.085*sin(t*15.-clock*2.+j));
              a+=.27*exp(-pow(abs(u)/(.018+.135*t),2.))*(1.-t);
            }
            color=vec3(.89,.9,1.);
          }else{
            float f=.95+.048*sin(clock*8.+role)+.037*sin(clock*13.-role);
            vec2 d=q-vec2(.02*sin(clock*6.+role),0.);
            a=.55*f*exp(-8.*dot(d,d));
            vec2 tip=d*vec2(8.,3./f);
            a+=1.48*(1.-smoothstep(.2,1.,length(tip)));
          }
          gl_FragColor=vec4(color,a);
          #include <colorspace_fragment>
        }`
    }));
    fx.name='书香袅袅 · 灯烛星晕';
    root.add(fx);
    function update(dt,clock,player,enabled){
      const pos=player?.root?.position;
      // Only the south doorway opens outdoors. Cull the hidden altar from
      // the other pavilions without removing it from authoring/review views.
      root.visible=!enabled||!pos||Math.abs(pos.x+44)<25&&pos.z>-4&&pos.z<52;
      fx.visible=!!pos&&Math.abs(pos.x+44)<14&&pos.z>=6&&pos.z<29;
      if(fx.visible&&enabled)time.value=clock;
    }
    // The small apparition is built on demand. The seated effigy stays on
    // its throne. The two share their face, court cap, brocade, and jade ruyi.
    const V=(...a)=>new T.Vector3(...a), mix=(a,b,t)=>a+(b-a)*t;
    const ease=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
    let spirit;
    function courtier(){
      const figure=new T.Group();
      figure.name='文昌化身 · 抚顶赐福';
      const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.095,
        emissive:0xffae41,transparent:true});
      const goldLight=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,toneMapped:false});
      // Bake once per joint. Expand the lower part of the folded robe into
      // full length pleats, keeping its embroidery tied to each contour.
      function joint(name,tag='',pivot=V(),material=cloth){
        const p=[],n=[],c=[],i=[];
        for(const {g,section,start,end,first,last} of fragments){
          if(section!==tag)continue;
          const {position,normal,color}=g.attributes,offset=p.length/3-start;
          for(let k=start;k<end;k++){
            let x=position.getX(k),y=position.getY(k),z=position.getZ(k);
            if(tag==='robe'&&y<3.1){
              const j=outline.findIndex(row=>row[0]>=y);
              const [lo,w,d,mid]=outline[Math.max(0,j-1)],[hi,w1,d1,mid1]=outline[j];
              const f=hi===lo?0:(y-lo)/(hi-lo),q=(3.1-y)/1.9;
              x*= (1.03+.26*q)/mix(w,w1,f);
              z=(z-mix(mid,mid1,f))*(.73+.22*q)/mix(d,d1,f)+.32-.22*q;
            }
            p.push(x*.324-pivot.x,1.116+(y-3.1)*(tag==='robe'&&y<3.1?.50:.349)-pivot.y,
              (z-.16)*.326-pivot.z);
            n.push(normal.getX(k),normal.getY(k),normal.getZ(k));
            c.push(color.getX(k),color.getY(k),color.getZ(k));
          }
          for(let k=first;k<last;k++)i.push(offset+g.index.array[k]);
        }
        for(const b of batches.values()){
          const offset=p.length/3;
          for(const k of b.i)i.push(offset+k);
          p.push(...b.p);n.push(...b.n);c.push(...b.c);
        }
        batches.clear();
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
        g.setAttribute('color',new T.Float32BufferAttribute(c,3));
        g.setIndex(i);
        const mesh=new T.Mesh(g,material);
        mesh.name='文昌化身 · '+name;mesh.position.copy(pivot);
        figure.add(mesh);return mesh;
      }
      const outline=[[1.1,1.30,.53,1.25],[1.24,1.30,.53,1.25],[1.33,1.38,.64,1.25],[1.51,1.37,.63,1.25],
        [2.19,1.37,.69,1.17],[2.55,1.48,.92,.92],[2.79,1.44,1.02,.73],[2.94,1.26,.99,.60],[3.1,1.03,.73,.32]];
      const robe=joint('玉带云袍','robe'), head=joint('幞头与面相','head',V(0,1.68,-.026));
      const left=joint('左袖与如意','left',V(.31,1.52,0));
      const hem=robe.geometry.attributes.position,rest=hem.array.slice();
      hem.setUsage(T.DynamicDrawUsage);
      // The broad shoulder, hanging cuff and fingers have separate pivots.
      form(red,[[-.44,.115,.139],[-.377,.19,.19],[-.255,.217,.222],[-.08,.22,.209],
        [.018,.208,.188],[.104,.154,.139],[.159,.006,.008]],32,.036);
      for(const [color,y,r] of [[gold,-.105,.223],[jade,-.135,.225],[bronze,-.165,.222]]){
        form(color,[[y-.011,r,r-.009],[y+.011,r,r-.009]],32,.035);
      }
      for(let j=0;j<7;j++){
        const a=j*2*PI/7;
        thread(gold,.006,[[0,0],[.18,.03],[.32,.006],[.35,-.046],[.22,-.064],[.16,-.036],[.22,-.024]]
          .map(([u,h])=>[.223*sin(a+u),h-.022,.212*cos(a+u)]),9);
      }
      const upper=joint('右肩');
      form(red,[[-.337,.103,.101],[-.301,.144,.146],[-.255,.192,.168],[-.17,.219,.185],
        [-.06,.222,.189],[.061,.177,.17],[.13,.089,.092],[.142,.01,.01]],32,.043);
      for(const [color,y,r,h] of [[bronze,-.204,.217,.014],[jade,-.234,.21,.04],[pale,-.26,.195,.015],
        [ivory,-.345,.098,.11],[gold,-.379,.092,.012],[ivory,-.4,.083,.035]]){
        form(color,[[y-h/2,r,r*.87],[y+h/2,r+.003,r*.87]],32,.028);
      }
      const cuff=joint('右袖');
      // Wrist is the origin. The pad under the metacarpals, rather than a
      // fingertip or the elbow pivot, is the contact point for the blessing.
      egg(clay,0,0,.014,.066,.049,.118,-.04);
      egg(clay,0,0,.121,.083,.044,.101);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.037,end=[.241,.265,.279,.263][i];
        thread(clay,.021,[[x*.88,.005,.135],[x,.004,.191],[x*1.07,-.007,end-.032],
          [x*1.08,-.022,end]],9,t=>1-.23*t);
        egg(clay,x*1.08,-.022,end,.0165,.0165,.017);
        egg(0xf1ba86,x*1.08,-.006,end-.004,.011,.003,.014,.45);
      }
      thread(clay,.03,[[.045,0,.066],[.08,-.006,.095],[.103,-.015,.141],[.111,-.024,.171]],9,t=>1-.33*t);
      egg(clay,.111,-.024,.171,.02,.02,.02);
      const hand=joint('抚顶右掌');
      const feet=sides.map(s=>{
        form(ink,[[.055,.084,.093],[.135,.092,.109],[.32,.097,.123],[.56,.117,.127]],14);
        egg(ink,0,.093,.058,.107,.079,.186,-.048);
        egg(timber,0,.032,.06,.11,.029,.193);
        egg(bronze,0,.049,.067,.111,.025,.192);
        thread(gold,.009,[[-.079,.088,.18],[-.037,.122,.215],[0,.135,.211],[.032,.122,.211],[.079,.088,.18]]);
        return joint(s<0?'右靴':'左靴');
      });
      ring(light,0,0,0,.504,.008);
      ring(gold,0,0,0,.532,.003);
      for(let i=0;i<24;i++){
        const a=i*PI/12;
        egg(pale,.52*sin(a),.52*cos(a),0,.007,i%4?.013:.041,.008,0,0,-a);
      }
      const halo=joint('星轮','',V(0,1.892,-.244),goldLight);
      const shadow=new T.Mesh(new T.PlaneGeometry(1.46,1.16),new T.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
        vertexShader:'varying vec2 q; void main(){q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'varying vec2 q; uniform float strength; void main(){gl_FragColor=vec4(.068,.025,.008,strength*pow(max(0.,1.-dot(q,q)),2.));}'
      }));
      shadow.rotation.x=-PI/2;shadow.position.y=.008;shadow.name='袍下投影';figure.add(shadow);
      const shoulder=V(-.324,1.53,.018), down=V(0,-1,0),link=V(),axis=V(),elbow=V();
      const palm=V(),crown=V(),target=V(),pad=V(0,-.044,.145),delta=V(),bend=V();
      const status={palm,head:crown,contact:false,done:false};
      function arm(bone,a,b,length){
        link.subVectors(b,a);
        bone.position.copy(a);bone.scale.y=link.length()/length;
        bone.quaternion.setFromUnitVectors(down,link.normalize());
      }
      function animate(t,player){
        const rise=ease(0,.70,t)-ease(6.8,7.5,t);
        const walk=ease(.7,2.2,t)-ease(5.3,6.8,t);
        const reach=ease(2.2,3.10,t)-ease(4.5,5.3,t),pat=ease(3.1,4.5,t);
        const stride=sin(2*PI*walk),bounce=sin(PI*2*walk)**2;
        const z=15.14+1.16*walk;
        const x=-43.82+.031*stride;
        const ground=nav.templeGroundHeight?.(x,z)??0;
        figure.position.set(x-root.position.x,ground-root.position.y,z-root.position.z);
        figure.scale.setScalar(.85+.15*rise);
        cloth.opacity=rise;cloth.emissiveIntensity=.048+.53*(1-rise)+.056*reach;
        goldLight.opacity=rise*(.57+.087*sin(t*4)+.24*reach);
        shadow.material.uniforms.strength.value=rise*.55;
        halo.rotation.z=t*.08;
        const heave=.019*bounce-.016*reach;
        head.rotation.x=.076+.302*reach+.03*bounce;
        head.rotation.y=-.095-.161*reach-.034*stride;
        head.position.y=1.68+heave;head.position.z=-.026+.037*reach;
        halo.position.y=1.892+heave;
        left.position.y=1.52+heave;left.rotation.x=.084*stride-.047*reach;
        left.rotation.z=.065+.05*reach;left.rotation.y=.148;
        // Hold the sole fixed in world space between heel strike and toe-off.
        for(let i=0;i<2;i++){
          const foot=feet[i],q=ease(.5*i,.5+.5*i,walk),arc=sin(PI*q);
          foot.position.set((i?1:-1)*.142-.031*stride,.139*arc,
            (i?.127:-.127)+q*1.16-walk*1.16);
          foot.rotation.set(.21*arc*cos(PI*q),i?.12:-.12,0);
        }
        for(let k=0;k<hem.count;k++){
          const i=3*k,y=rest[i+1],w=1-ease(.15,1.1,y);
          const phase=rest[i]<0?stride:-stride;
          hem.setXYZ(k,rest[i]-.033*w*stride,y+heave*(1-w)+.047*w*Math.max(0,phase),
            rest[i+2]+.097*w*phase+.019*reach*(1-w));
        }
        hem.needsUpdate=true;
        // Drive the wrist from the actual posed head, including head scale,
        // with a short, shallow stroke across the crown.
        player.head.updateWorldMatrix(true,false);
        const matrix=player.head.matrixWorld,e=matrix.elements;
        const radius=Math.hypot(.335*e[1],.35*e[5],.31*e[9]);
        crown.setFromMatrixPosition(matrix);
        crown.y+=radius;
        const stroke=sin(pat*2*PI);
        target.copy(crown);target.z+=.028*stroke;target.y-=.0015*stroke*stroke;
        figure.worldToLocal(target);
        hand.rotation.set(.54-.45*reach,-.40+.275*reach,-.083*(1-reach));
        delta.copy(pad).applyQuaternion(hand.quaternion);
        target.sub(delta);
        const sweep=ease(.31,1,reach),arc=sin(PI*reach);
        hand.position.set(mix(-.391,target.x,sweep)-.136*arc,
          mix(1.21+heave,target.y,ease(0,.71,reach))+.178*arc,
          mix(.305+.037*stride,target.z,sweep));
        hand.position.y-=.005*reach;
        shoulder.y=1.53+heave;
        axis.subVectors(hand.position,shoulder);
        const d=Math.max(.025,axis.length());axis.divideScalar(d);
        const L=.386,F=.424,a=(d*d+L*L-F*F)/(2*d);
        bend.set(-1,-1+1.95*ease(0,.675,reach),-.229);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
        elbow.copy(shoulder).addScaledVector(axis,a).addScaledVector(bend,Math.sqrt(Math.max(0,L*L-a*a)));
        arm(upper,shoulder,elbow,L);arm(cuff,elbow,hand.position,F);cuff.scale.y*=1-.121*reach;
        hand.localToWorld(palm.copy(pad));
        status.contact=reach>.998&&palm.distanceTo(crown)<.04;
        return status;
      }
      return {figure,animate,status};
    }
    function bless(elapsedSeconds,player){
      if(elapsedSeconds==null||elapsedSeconds>=7.5||!player?.head){
        if(spirit){
          spirit.figure.removeFromParent();spirit.status.contact=false;spirit.status.done=true;
          return spirit.status;
        }
        return {palm:null,head:null,contact:false,done:true};
      }
      spirit??=courtier();
      if(!spirit.figure.parent)root.add(spirit.figure);
      spirit.status.done=false;
      return spirit.animate(elapsedSeconds,player);
    }

    return {root,update,bless};
  }

  window.TempleWenchang={create};
})();
;
/* A six-star gilt bookmark. All coordinates below are in metres. */
(function(){
 'use strict';
 function create(T,world,player){
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const {sin,cos,PI}=Math,tau=PI*2,soft=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
  const source=new T.Vector3(),hand=new T.Vector3(),other=new T.Vector3(),eye=new T.Vector3();
  const temp=new T.Object3D(),n=reduced?10:48;
  let root,mark,fringe,dust,left,right,captured=false,disposed=false,last=-1;
  function build(){
   root=new T.Group();root.name='文昌赐签 · 六星照卷';world.scene.add(root);
   mark=new T.Group();mark.name='鎏金文昌书签';root.add(mark);
   fringe=new T.Group();fringe.name='朱红丝穗';fringe.position.y=-.209;mark.add(fringe);
   left=player.root.getObjectByName('Left palm');right=player.root.getObjectByName('Right palm');
   const enamel=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
   const color=new T.Color(),gold=0xffc45b,pale=0xfff0ac,deep=0xaa541b,ink=0x20344b,red=0xc32d20;
   // Baked highlight and shadow facets keep the fine inlay legible inside
   // the dim pavilion. Each moving part uses a single indexed mesh.
   let p=[],rgb=[],idx=[];
   function vertex(x,y,z,c){
    color.setHex(c);rgb.push(color.r,color.g,color.b);p.push(x,y,z);return p.length/3-1;
   }
   function face(a,b,c,d){idx.push(a,b,c,a,c,d);}
   function finish(group,name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
    const mesh=new T.Mesh(g,enamel);mesh.name=name;group.add(mesh);
    p=[];rgb=[];idx=[];
   }
   function outline(x,y,w,h,r,z,c){
    return [[-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r]]
     .map(([u,v],i)=>vertex(x+u,y+v,z,Array.isArray(c)?c[i]:c));
   }
   function rim(a,b){for(let i=0;i<8;i++){const j=(i+1)%8;face(a[i],a[j],b[j],b[i]);}}
   function fill(a){for(let i=1;i<7;i++)idx.push(a[0],a[i],a[i+1]);}
   function line(x,y,u,v,r,z,c){
    const len=Math.hypot(u-x,v-y),dx=(y-v)*r/len,dy=(u-x)*r/len;
    face(vertex(x+dx,y+dy,z,c),vertex(x-dx,y-dy,z,c),vertex(u-dx,v-dy,z,c),vertex(u+dx,v+dy,z,c));
   }
   const back=outline(0,0,.074,.21,.019,-.007,deep);
   const edge=outline(0,0,.074,.21,.019,.004,gold);
   const front=outline(0,0,.068,.204,.014,.009,[deep,gold,pale,deep,gold,pale,0xfffcde,gold]);
   fill(back);rim(back,edge);rim(edge,front);fill(front);
   rim(outline(0,0,.063,.197,.012,.010,deep),outline(0,0,.060,.194,.011,.010,deep));
   fill(outline(0,.026,.051,.157,.012,.011,ink));
   const stars=[[-.023,.151],[.019,.113],[.009,.070],[-.021,.028],[-.016,-.039],[.021,-.093]];
   for(let i=0;i<stars.length;i++){
    const [x,y]=stars[i];
    if(i>0)line(...stars[i-1],x,y,.0019,.012,gold);
    const centre=vertex(x,y,.017,0xffffff);
    const rays=[];
    for(let k=0;k<8;k++){
     const a=k*tau/8,r=k%2?.005:i===0?.023:.017;
     rays.push(vertex(x+r*cos(a),y+r*sin(a),.013,k%2?gold:pale));
    }
    for(let k=0;k<8;k++)idx.push(centre,rays[k],rays[(k+1)%8]);
   }
   fill(outline(0,-.16,.024,.022,.003,.012,red));
   for(const s of [-1,1]){
    line(s*.014,-.146,s*.014,-.175,.002,.013,pale);
    line(s*.014,-.16,0,-.16,.002,.013,pale);
   }
   line(0,-.146,0,-.175,.002,.013,pale);
   finish(mark,'錾金框与星斗嵌片');
   // Braided loop, double binding and a fan of individually tapered strands.
   for(const s of [-1,1]){
    line(0,0,s*.014,-.023,.004,.002,red);
    line(s*.014,-.023,0,-.042,.004,.002,red);
   }
   for(let i=-9;i<=9;i++){
    const u=i/9,x=u*.013,z=.006*cos(u*PI),tip=u*.036;
    const c=[0x842016,0xe54427,0xff6339,red][(i+9)%4];
    const y=-.167+.015*u*u+.005*sin(4*i);
    face(vertex(x-.002,-.045,z,c),vertex(x+.002,-.045,z,c),vertex(tip+.001,y,z,red),vertex(tip-.001,y,z,0x851817));
   }
   fill(outline(0,-.045,.017,.017,.008,.009,gold));
   fill(outline(0,-.045,.014,.007,.003,.010,red));
   finish(fringe,'朱丝金扣');
   dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xffdc87,toneMapped:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false
   }),n);
   dust.name='淡金星尘';dust.frustumCulled=false;root.add(dust);
  }
  function hide(){
   if(root)root.visible=false;
   captured=false;last=-1;
  }
  function update(elapsed,contact,camera){
   if(disposed)return;
   if(!root)build();
   const t=elapsed;
   if(!Number.isFinite(t)||t<4.25||t>=6.95){hide();return;}
   if(t<last)captured=false;
   last=t;
   if(!captured){
    const q=contact?.palm??contact?.head;
    if(!q||![q.x,q.y,q.z].every(Number.isFinite)){root.visible=false;return;}
    source.copy(q);captured=true;
   }
   root.visible=true;
   if(left&&right){
    left.getWorldPosition(hand);right.getWorldPosition(other);hand.lerp(other,.5);
   }else{
    hand.set(0,.79,.38);player.root.localToWorld(hand);
   }
   if(camera?.position)eye.copy(camera.position);else eye.set(-41,1.58,18.3);
   const appear=soft(4.25,4.92,t),sweep=soft(4.28,5.02,t),receive=soft(5.18,6.34,t);
   const take=soft(6.26,6.78,t),shine=soft(4.25,4.51,t)*(1-soft(6.55,6.95,t));
   // Move round the camera side of the monk's head and only converge on
   // the live hand bones once the torso has straightened.
   const anchor=mark.position;
   anchor.copy(source);
   anchor.x+=.057+.365*sweep;anchor.y+=.045+.085*sweep;anchor.z-=.12*sweep;
   anchor.lerp(hand,receive);
   anchor.x+=.19*sin(PI*receive)+.078*receive*(1-take);
   anchor.y+=.20*receive*(1-take)+.083*sin(PI*receive);
   anchor.z-=.07*receive*(1-take);
   mark.lookAt(eye);
   mark.rotateZ((reduced?0:-.24*(1-sweep)+.093*sin(PI*receive))-.18*receive);
   mark.scale.setScalar(Math.max(.0001,appear*(1-.39*receive)*(1-take)));
   mark.visible=t<6.78;
   fringe.rotation.z=reduced?0:.32*sin((t-4.25)*6.8)*(1-take)-.33*sin(PI*receive);
   dust.material.opacity=shine*.78;
   for(let i=0;i<n;i++){
    const phase=((t-4.25)*(reduced?.26:.87)+i*.618034)%1,a=i*2.39996+phase*(reduced?.13:1.75);
    const r=(.055+.16*((i*23%37)/37))*(1.55-.69*appear+.3*take);
    const scale=(.003+.006*((i*13)%17)/17)*sin(phase*PI);
    temp.position.set(anchor.x+r*cos(a),anchor.y+(phase-.44)*.55,anchor.z+r*sin(a));
    temp.scale.set(scale,scale*1.65,scale);temp.updateMatrix();dust.setMatrixAt(i,temp.matrix);
   }
   dust.instanceMatrix.needsUpdate=true;
  }
  function dispose(){
   if(disposed)return;
   disposed=true;
   if(!root)return;
   root.removeFromParent();dust.dispose();
   root.traverse(o=>o.geometry?.dispose());
   mark.children.find(o=>o.isMesh).material.dispose();dust.material.dispose();
   root=mark=fringe=dust=left=right=null;
  }
  return {update,hide,dispose};
 }
 window.TempleWenchangGift={create};
})();
;
(function(){
 'use strict';
 // The server acknowledges the two regular rites. The keepsake is cosmetic.
 const words={
  'zh-CN':['文昌帝君殿','在炉前上香，在拜垫上礼拜','香已敬好，请到身后拜垫礼拜','礼拜圆满，请在文昌殿上香','文昌帝君赐福','回到拜垫','合掌静候','抚顶赐福','获赠文昌金书签','已收下文昌金书签','文昌金书签','愿你心静如水，落笔生花。','走近文昌香炉，敬香合掌','文昌香炉','静候礼成','返回拜垫领福','轻触收起'],
  'zh-TW':['文昌帝君殿','在爐前上香，在拜墊上禮拜','香已敬好，請到身後拜墊禮拜','禮拜圓滿，請在文昌殿上香','文昌帝君賜福','回到拜墊','合掌靜候','撫頂賜福','獲贈文昌金書籤','已收下文昌金書籤','文昌金書籤','願你心靜如水，落筆生花。','走近文昌香爐，敬香合掌','文昌香爐','靜候禮成','返回拜墊領福','輕觸收起'],
  en:['Wenchang Hall','Offer incense and bow on the cushion','Incense offered. Bow on the cushion behind you.','Bow complete. Offer incense here.','A blessing from Wenchang','Return to the cushion','Kneel in stillness','A gentle blessing','Golden bookmark received','You have the golden bookmark','Golden bookmark','May your mind be still and your words flow freely.','Approaching the incense burner','Incense at Wenchang Hall','Completing the rite','Return to receive the blessing','Tap to close'],
  ja:['文昌帝君殿','献香と座布団での礼拝を行います','献香を終えました。後ろの座布団で礼拝しましょう','礼拝を終えました。献香しましょう','文昌帝君の祝福','座布団に戻る','合掌して待つ','祝福を受ける','金のしおりを授かりました','金のしおりを所持しています','文昌の金のしおり','心静かに、言葉が花開きますように。','香炉へ向かいます','文昌の香炉','礼を結ぶ','座布団で祝福を受ける','タップして閉じる'],
  ko:['문창제군전','향을 올리고 방석에서 절하세요','분향했습니다. 뒤쪽 방석에서 절하세요.','절을 마쳤습니다. 향을 올리세요.','문창제군의 축복','방석으로 돌아가기','합장하고 기다리기','축복 받기','금빛 책갈피를 받았습니다','금빛 책갈피 보유 중','문창의 금빛 책갈피','고요한 마음에서 글이 피어나길.','향로로 이동 중','문창 향로','의식 마무리','방석에서 축복을 받으세요','눌러서 닫기']
 };
 function create(T,{world,player,shrine,camera,notify,groundHeight,canMove,waiting,solo=false}){
  const copy=i=>(words[window.TempleI18n?.locale]||words['zh-CN'])[i];
  const mat={id:'wenchang-mat',x:-44,z:17.25,npc:false};
  const source=world.mats.find(m=>!m.npc&&m.mesh);
  if(!source)throw new Error('Missing prayer cushion');
  mat.mesh=source.mesh.clone();mat.mesh.name='文昌殿 · 拜垫';
  mat.mesh.position.set(mat.x,source.mesh.position.y,mat.z);
  source.mesh.parent.add(mat.mesh);world.mats.push(mat);
  const altar=world.rituals.wenchangIncense={x:-44,z:14.15,burner:{x:-44,z:12.893,y:1.875,ashY:1.875,ashRadius:.31}};
  let pending='',armed=false,incense=false,bow=false,active=false,elapsed=0,walking=false,granted=false,stored=false,waitTime=0;
  let key='',button=null,card=null;
  const pos=player.root.position,gift=window.TempleWenchangGift.create(T,world,player);
  const focus=new T.Vector3(),eye=new T.Vector3();
  function menu(){
   if(!stored||button||typeof document==='undefined')return;
   const box=document.querySelector?.('#temple-menu .clean-menu-utility')||document.querySelector?.('#temple-menu > div');
   if(!box)return;
   button=document.createElement('button');button.type='button';button.textContent=copy(10);button.style.cssText='color:#ffdc87;background:#493526;border:1px solid #ba9048;border-radius:6px;padding:8px;cursor:pointer';
   button.addEventListener('click',()=>{
    document.getElementById('temple-menu')?.removeAttribute('open');
    if(!card){
     card=document.createElement('dialog');
     card.style.cssText='max-width:min(79vw,360px);padding:22px;border:1px solid #d6af60;background:#2c2520;color:#ffdf9a;border-radius:12px;box-shadow:0 12px 55px #130e00a6;text-align:center;font-family:serif';
     card.innerHTML='<div style="width:2.6em;margin:auto;background:linear-gradient(120deg,#ffe199,#c38c38 54%,#edcb78);outline:1px solid #986019;outline-offset:-5px;padding:14px 0;color:#722e1e;border-radius:7px;letter-spacing:.18em"><b style="writing-mode:vertical-rl;font-size:19px"></b></div><i style="display:block;width:4px;height:24px;background:#cb4737;margin:auto;border-radius:1px"></i><p></p><button type="button" style="border:1px solid #ae9056;padding:6px 16px;background:none;color:inherit;border-radius:20px;cursor:pointer"></button>';
     card.querySelector('button').onclick=()=>card.close();document.body.appendChild(card);
    }
    for(const [selector,i] of [['b',10],['p',11],['button',16]])card.querySelector(selector).textContent=copy(i);
    card.showModal();
   });
   box.appendChild(button);
  }
  function load(){
   try{
    key='quiet-temple-wenchang-bookmark-v1:'+(solo?'solo':localStorage.getItem('quiet-temple-visitor-v1')||'visitor');
    stored=localStorage.getItem(key)==='1';
   }catch{}
   menu();
   if(stored&&!button&&typeof requestAnimationFrame==='function')requestAnimationFrame(menu);
  }
  function grant(){
   if(granted)return;
   granted=true;stored=true;
   try{if(key)localStorage.setItem(key,'1');}catch{}
   menu();notify(copy(8)+' · '+copy(11),4.6);
  }
  const gap=q=>Math.hypot(pos.x-q.x,pos.z-q.z);
  function submitted(kind){
   pending=(kind==='incense'&&gap(altar)<.46||kind==='pray'&&gap(mat)<.3)?kind:'';
   if(solo)ack(kind);
  }
  function ack(kind){
   if(!kind||kind!==pending)return;
   pending='';
   if(kind==='incense')incense=true;else bow=true;
   armed=incense&&bow;
   if(!armed)notify(copy(incense?2:3),4.5);
  }
  function begin(){
   if(active||!incense||!bow||Math.min(gap(mat),gap(altar))>.46)return false;
   armed=false;walking=gap(mat)>.012;elapsed=waitTime=0;granted=false;active=true;
   return true;
  }
  function end(){
   if(active){shrine.bless(null);gift.hide();}
   if(granted){incense=bow=false;}
   active=walking=granted=false;elapsed=waitTime=0;
  }
  function clear(){end();pending='';incense=bow=armed=false;}
  function step(dt,clock,prayer){
   if(walking){
    const d=gap(mat),f=Math.min(1,2.1*dt/Math.max(.00001,d));
    const x=pos.x+(mat.x-pos.x)*f,z=pos.z+(mat.z-pos.z)*f;
    if(!canMove(x,z)){
     if(waiting(x,z)&&(waitTime+=dt)<6)return true;
     notify(copy(15));end();return false;
    }
    waitTime=0;
    player.root.rotation.y=Math.atan2(mat.x-pos.x,mat.z-pos.z);
    pos.set(x,groundHeight(x,z),z);player.pose(clock,true);
    if(f===1){prayer.aligning=walking=false;prayer.startYaw=player.root.rotation.y;}
    return true;
   }
   elapsed+=dt;
   const blend=T.MathUtils.smoothstep(elapsed,0,.62),rise=T.MathUtils.smoothstep(elapsed,8.05,8.85);
   const p=.342*blend*(1-rise);
   player.root.rotation.y=T.MathUtils.lerp(prayer.startYaw,Math.PI,blend);
   prayer.time=6.4*p;
   player.pose(clock,false,p);player.root.updateWorldMatrix(true,true);
   const t=Math.max(0,elapsed-.68);
   if(t<7.5){
    const contact=shrine.bless(t,player);
    gift.update(t,contact,camera);
    if(t>=6.76)grant();
   }else if(!prayer.returned){shrine.bless(null);gift.hide();prayer.returned=true;}
   if(elapsed>=8.85){end();return false;}
   return true;
  }
  function directCamera(dt,immediate){
   if(!active||walking)return false;
   const radius=Math.max(3,1.42/Math.max(.25,camera.aspect));
   eye.set(-44+.88*radius,1.55,16.79+.52*radius);
   focus.set(-43.98,1.25,16.68);
   if(immediate)camera.position.copy(eye);
   else camera.position.lerp(eye,1-Math.exp(-dt*5.5));
   camera.lookAt(focus);camera.updateMatrixWorld();return true;
  }
  function tip(){return copy(active?(walking?5:elapsed<3.65?6:elapsed<6.8?7:8):incense&&bow?15:incense?2:bow?3:stored?9:1);}
  return {mat,copy,submitted,ack,load,clear,begin,end,step,directCamera,tip,
   dispose(){clear();gift.dispose();button?.remove();card?.remove();},
   get active(){return active;},get walking(){return walking;},get elapsed(){return elapsed;},
   get armed(){return armed;},get ready(){return incense&&bow;},get stored(){return stored;},get needsIncense(){return bow&&!incense;},
   get pending(){return pending;},get incense(){return incense;},get bow(){return bow;}
  };
 }
 window.TempleWenchangVisit={create};
})();
;
/* 山海行馆 · a walk-in guest house. Physical boundaries use the shared
   layout. Switches, ink and scenery are personal, never game rewards. */
(function(){
  'use strict';
  const PI=Math.PI,TAU=PI*2;
  const wood=0x774332,oak=0xbc8450,ink=0x2e2631,slate=0x213a42,jade=0x316861,
    cream=0xefe0be,silk=0xfff2d6,gold=0xecbb68,blue=0x305064,red=0xa83a24;
  function create(T,world,nav,options={}){
    const plan=nav.villaLayout;
    const root=new T.Group(),shell=new T.Group(),rooms=new T.Group();
    root.name='山海行馆';shell.name='Moon gate and jade roofs';rooms.name='Five furnished rooms';
    root.position.set(plan.x,plan.y,plan.z);root.add(shell,rooms);world.scene.add(root);
    const cameraObstacles=plan.obstacles.slice();
    function cameraBox(x,y,z,w,h,d){
      cameraObstacles.push({x:plan.x+x,y:plan.y+y,z:plan.z+z,hx:w/2,hy:h/2,hz:d/2,label:'villa-beam'});
    }
    cameraBox(0,5.56,0,30,.25,22);
    cameraBox(0,4.72,10,4,1.56,.3);
    for(const side of [-1,1])cameraBox(5*side,4.7,0,.24,1.6,18);
    const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,10,7);
    const drum=new T.CylinderGeometry(1,1,1,16),ring=new T.TorusGeometry(1,.025,5,36);
    const pane=new T.PlaneGeometry(1,1);
    const material=new T.MeshStandardMaterial({roughness:.76});
    const furniture=new T.MeshStandardMaterial({roughness:.74});
    const glow=new T.MeshBasicMaterial({toneMapped:false});
    // Lit rice paper in the transoms, a lighter woven screen at eye level.
    // The thin planes sit within the timber and show from either direction.
    const paper=new T.MeshStandardMaterial({color:0xffe6bc,side:T.DoubleSide,roughness:.8});
    const silkPane=new T.MeshStandardMaterial({color:0xc2d9c8,transparent:true,opacity:.34,
      side:T.DoubleSide,roughness:.35,depthWrite:false});
    const privatePane=silkPane.clone();privatePane.opacity=.71;privatePane.color.setHex(0xf2dbaf);
    for(const mat of [silkPane,privatePane])mat.forceSinglePass=true;
    paper.name='花窗 · 绢纸横披';silkPane.name='花窗 · 透景纱';privatePane.name='花窗 · 内室素绢';
    const entranceSilk=privatePane.clone();
    entranceSilk.name='行馆大门 · 暖白绢纸';
    entranceSilk.color.setHex(0xfff8ea);entranceSilk.opacity=.84;
    entranceSilk.forceSinglePass=true;entranceSilk.roughness=.72;
    const muntin=new T.BoxGeometry(1,1,1);
    // Ends run into the framing, so only the four long faces are needed.
    muntin.setIndex(Array.from(muntin.index.array).slice(12));muntin.clearGroups();
    const windowCounts={bays:0,knots:0,diamonds:0};
    const metal=new T.MeshStandardMaterial({metalness:.42,roughness:.36});
    const water=new T.MeshStandardMaterial({color:0x4bc4c2,transparent:true,opacity:.68,roughness:.18,depthWrite:false});
    const batches=new Map(),dummy=new T.Object3D();
    let parent=shell;
    // One batch per shape and finish, independent of the number of objects.
    function part(shape,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat){
      mat??=tint===gold?metal:parent===shell?material:furniture;
      const key=parent.id+'/'+shape.id+'/'+mat.id;
      if(!batches.has(key))batches.set(key,{shape,mat,parent,instances:[]});
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
      batches.get(key).instances.push([dummy.matrix.clone(),new T.Color(tint)]);
    }
    function box(...args){part(cube,...args);}
    function orb(...args){part(ball,...args);}
    function cyl(t,x,y,z,r,h,mat){part(drum,t,x,y,z,r,h,r,0,0,0,mat);}
    function hoop(t,x,y,z,r,horizontal=false){part(ring,t,x,y,z,r,r,r,horizontal?PI/2:0);}
    function flush(){
      for(const {shape,mat,parent:p,instances} of batches.values()){
        const m=new T.InstancedMesh(shape,mat,instances.length);
        m.name=p.name+' · '+shape.type;
        instances.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c);});
        m.computeBoundingSphere();m.receiveShadow=true;p.add(m);
      }
      batches.clear();
    }
    function moving(p,name,geometry,mat,x,y,z,sx,sy,sz){
      const m=new T.Mesh(geometry,mat);m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);
      return m;
    }
    function painting(w,h,paint,p,name,x,y,z,sx,sy,ry=0){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const pen=c.getContext('2d');
      if(!pen)return null;
      paint(pen,w,h);
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
      const surface=new T.MeshBasicMaterial({map:texture,toneMapped:false});
      const m=moving(p,name,pane,surface,x,y,z,sx,sy,1);m.rotation.y=ry;
      return {pen,texture,canvas:c,m};
    }
    function mountain(p,w,h,phase=0){
      const light=.5+.5*Math.sin(phase);
      const sky=p.createLinearGradient(0,0,0,h);sky.addColorStop(0,'rgb('+Math.round(49+71*light)+','+Math.round(73+95*light)+','+Math.round(101+63*light)+')');sky.addColorStop(.66,'#f7d39d');sky.addColorStop(1,'#517782');
      p.fillStyle=sky;p.fillRect(0,0,w,h);
      p.fillStyle='#ffe6a5';p.beginPath();p.arc((.56+.18*Math.sin(phase*.65))*w,(.35-light*.14)*h,h*.108,0,TAU);p.fill();
      for(let i=0;i<4;i++){
        p.fillStyle=['#a1aba1','#70938e','#496c71','#29484d'][i];p.beginPath();p.moveTo(0,h);
        for(let x=0;x<=w;x+=3){
          const t=x/w*8+i*1.55+phase*(i+1)*.036;
          p.lineTo(x,h*(.44+.143*i+Math.sin(2*t)*.096+Math.cos(5*t)*.058+.013*Math.sin(t*19)));
        }
        p.lineTo(w,h);p.fill();
      }
      p.fillStyle='#38525e';p.fillRect(0,h*.88,w,h*.12);
      for(let i=0;i<43;i++){p.fillStyle=i%3?'#749193':'#daac70';p.fillRect(w*((i*.717+phase*.011)%1),h*(.89+.09*Math.sin(i*.6)**2),w*.035,h*.005);}
    }
    function inscription(p,w,h){
      p.fillStyle='#19383b';p.fillRect(0,0,w,h);p.strokeStyle='#d8ac67';p.lineWidth=4;p.strokeRect(10,10,w-20,h-20);
      p.fillStyle='#ffdb8d';p.textBaseline='middle';p.textAlign='center';p.font='bold '+Math.floor(h*.66)+'px KaiTi,STKaiti,serif';
      [...'山海行馆'].forEach((s,i)=>p.fillText(s,(.2+.2*i)*w,h*.54));
    }
    function lamp(x,z,y,length,r){
      cyl(gold,x,y+length*.5,z,.022,length);
      orb(0xffc874,x,y,z,r,r*1.32,r,0,0,0,glow);
      for(const d of [-1,1]){
        cyl(wood,x,y+d*r*1.24,z,r*.55,.074);cyl(gold,x,y+d*r*1.12,z,r*.62,.035);
        cyl(gold,x,y+d*r*.47,z,r*.96,.012);
      }
      cyl(red,x,y-r*1.8,z,.039,r*.84);
    }
    // The pair of celadon orchid jars and the study's landscape in a tray
    // share one indexed mesh. All offsets are inside the three existing pots.
    // The pair of celadon orchid jars and the study's landscape in a tray
    // share one indexed mesh. All offsets are inside the three existing pots.
    const garden={p:[],c:[],i:[]};
    function shrub(x,z,y){
      const {p,c,i}=garden,tint=new T.Color(),pine=x<-10,side=x<0?-1:1;
      const {sin,cos}=Math;
      function vertex(a,b,d,color,k=1){
        const index=p.length/3;
        p.push(x+a,y+b,z+d);
        tint.setHex(color).multiplyScalar(k);c.push(tint.r,tint.g,tint.b);
        return index;
      }
      function stitch(first,n){
        for(let j=0;j<n;j++){
          const a=first+j,b=first+(j+1)%n;
          i.push(a-n,b-n,b,a-n,b,a);
        }
      }
      // Elliptical sections form the recessed foot, glaze, lip and moss.
      function lathe(rows,n=16,aspect=1){
        rows.forEach(([h,r,color],index)=>{
          const first=p.length/3;
          for(let j=0;j<n;j++){
            const a=j*TAU/n;
            vertex(sin(a)*r,h,cos(a)*r*aspect,color,.9+.1*sin(3*a+.76));
          }
          if(index)stitch(first,n);
        });
      }
      function bough(path,r0,r1,color,steps=6,n=5){
        const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
        curve.arcLengthDivisions=2*steps;
        const tube=new T.TubeGeometry(curve,steps,1,n,false);
        const {position,normal}=tube.attributes,point=new T.Vector3(),v=new T.Vector3();
        for(let j=0;j<=steps;j++){
          const first=p.length/3,t=j/steps,r=r0+(r1-r0)*t;
          for(let k=0;k<n;k++){
            const q=j*(n+1)+k;
            point.fromBufferAttribute(position,q).addScaledVector(v.fromBufferAttribute(normal,q),r-1);
            vertex(point.x,point.y,point.z,color,.72+.26*v.y+.13*sin(k*2.88));
          }
          if(j)stitch(first,n);
        }
      }
      function stone(a,b,d,w,h,depth,color){
        for(let j=0;j<=2;j++){
          const first=p.length/3;
          for(let k=0;k<7;k++){
            const u=TAU*k/7+.27*j,r=(j===0?.85:j===1?1:.13)*(1+.13*sin(17*k+9*a));
            vertex(a+w*(r*sin(u)+j*.086),b+h*([0,.52,1][j]+.1*sin(k*3.23)),d+depth*r*cos(u),color,.51+.27*j+.09*sin(u));
          }
          if(j)stitch(first,7);
        }
      }
      const bronze=0xd49d53,ebony=0x47271d,foot=0x251712,moss=0x4f6330;
      // Applied petals sit on the sloping ceramic shoulder, tapering to the foot.
      function petals(n,h,r,dr,rise,aspect,color){
        for(let j=0;j<n;j++){
          const a=TAU*j/n;
          const pt=(t,q,depth,k)=>{
            const u=a+q*PI/n,f=r+dr*t+depth;
            return vertex(sin(u)*f,h+t*rise,cos(u)*f*aspect,color,k);
          };
          const m=pt(.045,0,.005,.75);
          pt(.484,-.804,.009,.78);pt(.663,0,.019,1.27);pt(.484,.804,.009,.79);
          pt(.962,0,.008,1.03);
          i.push(m,m+2,m+1,m,m+3,m+2,m+1,m+2,m+4,m+2,m+3,m+4);
        }
      }
      if(pine){
        lathe([[0,.433,foot],[.045,.48,ebony],[.072,.48,bronze],[.09,.425,foot],
          [.408,.325,ebony],[.433,.399,bronze],[.482,.469,foot],[.519,.504,ebony],
          [.527,.424,foot],[.553,.424,0x184147],[.624,.577,0x458483],[.662,.611,0x194547],
          [.684,.611,bronze],[.696,.573,0x1d3e35],[.683,.536,0x3e3924],[.724,.328,moss],[.735,0,0x71863b]],18,.72);
        petals(18,.09,.425,-.1,.318,.72,0x965136);
        petals(18,.553,.424,.153,.071,.72,0x7baf98);
        stone(.222,.682,.04,.14,.407,.132,0x6a7165);
        stone(.361,.684,.006,.087,.197,.09,0x4b6054);
        stone(-.276,.681,-.068,.137,.107,.116,0x778853);
        const bark=0x6d4129;
        bough([[-.1,.717,.038],[-.184,.883,.025],[-.099,1.016,-.024],[.072,1.183,.002],
          [.035,1.307,.09],[-.168,1.521,.084],[-.136,1.66,.018],[.054,1.795,.01],[.178,1.962,.083]],.111,.017,bark,17,8);
        for(let j=0;j<7;j++){
          const a=j*2.399;
          bough([[-.148,.822,.02],[-.15+.142*sin(a),.742,.028+.112*cos(a)],
            [-.078+.341*sin(a),.692,.207*cos(a)]],.045,.008,bark,4,4);
        }
        // Windward branches turn upwards at the ends. Each needle spray has
        // a shaded underside, a sunlit ridge and a pointed outer silhouette.
        const pads=[
          [.043,1.154,.019,.37,1.194,-.087,.316],[-.053,1.324,.08,-.386,1.247,.167,.262],
          [.021,1.31,.087,.126,1.377,.327,.247],[-.153,1.503,.065,-.427,1.54,-.055,.248],
          [-.131,1.644,.027,.207,1.548,-.154,.279],[-.097,1.701,.037,-.126,1.77,-.155,.239],
          [.051,1.811,.01,.399,1.787,.049,.223],[.111,1.874,.036,.134,1.966,.052,.293]];
        pads.forEach(([a,b,d,u,h,v,r],j)=>{
          bough([[a,b,d],[a+.44*(u-a),Math.min(h,b)-.076,d+.6*(v-d)],[u,h-.045,v],[u,h+.033,v]],.044,.013,bark,6,5);
          stone(u,h-.042,v,r*.595,.113,r*.483,0x3c673e);
          for(let k=0;k<46;k++){
            const theta=k*2.399+j,sn=sin(theta),cs=cos(theta),f=.37+.63*sin(k*3.62+j)**2;
            const length=f*r,w=.069*f,lift=.012+.144*(1-f)+.061*sin(k*27+j);
            const shade=[0x296541,0x558844,0x6a9a44,0x275b47,0x9aaa5c][(j+k)%5];
            const pt=(t,l,dy,gain)=>vertex(u+sn*length*t+cs*w*l,h+dy,v+cs*length*t*.77-sn*w*l,shade,gain);
            const m=pt(.1,0,-.013,.42);pt(.66,1,lift*.42,.76);pt(.6,0,lift,.93);
            pt(.66,-1,lift*.38,.7);pt(1,0,lift*.68+.018,1.12);
            i.push(m,m+1,m+2,m,m+2,m+3,m+1,m+4,m+2,m+2,m+4,m+3);
          }
        });
        return;
      }

      // Tall vases in matching stands. Offset the two sprays slightly so the
      // blossoms frame the entry without narrowing either clear approach.
      lathe([[0,.307,foot],[.053,.348,ebony],[.079,.321,bronze],[.101,.272,foot],
        [.346,.255,ebony],[.382,.346,bronze],[.422,.354,foot],[.44,.318,ebony],
        [.445,.215,0x295a5d],[.486,.215,0x82b9a2],[.505,.193,0x2b7066],
        [.597,.264,0x4a9283],[.795,.357,0x90c9ad],[.835,.357,0x336c64],
        [.851,.351,bronze],[.864,.337,0x255e5c],[.952,.28,0x599a89],
        [.989,.296,0xafdbc1],[1,.29,bronze],[.99,.256,0x184238],[.97,.233,moss],[1.013,0,0x7d8848]]);
      petals(16,.101,.272,-.017,.245,1,0x804127);
      petals(16,.597,.264,.093,.198,1,0x3c8279);
      petals(16,.864,.337,-.057,.088,1,0x9fcfa1);
      for(let j=0;j<7;j++){
        const a=j*2.39;
        stone(.164*sin(a),.972,.16*cos(a),.053,.061,.041,j%2?0x536d35:0x9c9b77);
      }
      for(let j=0;j<29;j++){
        const a=j*2.399+side*.54,sn=sin(a),cs=cos(a),length=.217+.326*sin(j*.64+.54)**2;
        const rise=.335+.314*cos(j*.74)**2,droop=.115+.495*sin(j*4.04)**2;
        const shade=[0x23573e,0x4d843e,0x326b47,0x86a75b][j%4];
        let last;
        for(let k=0;k<=6;k++){
          const t=k/6,r=.048+length*t**1.57,twist=.107*side*sin(t*3+j)*t;
          const h=.992+rise*sin(1.944*t)-droop*t**3,w=.041*(.09+sin(PI*t)**.65);
          const first=p.length/3;
          for(const l of [-1,0,1]){
            const off=w*l+twist;
            vertex(sn*r+cs*off,h+(l===0?.019:.005)*sin(t*PI),cs*r-sn*off,shade,(l===0?.82:.61)+t*.29);
          }
          if(k)for(let l=0;l<2;l++)i.push(last+l,first+l,first+l+1,last+l,first+l+1,last+l+1);
          last=first;
        }
      }
      function blossom(a,b,d,angle,scale,phase){
        const sn=sin(angle),cs=cos(angle);
        const pt=(u,v,l,color,k)=>vertex(a+(u*cs+l*sn)*scale,b+(v+.21*l)*scale,d+(u*sn-l*cs)*scale,color,k);
        for(let j=0;j<6;j++){
          const t=j*TAU/5+phase,dx=j===5?0:sin(t),dy=j===5?-1:cos(t);
          const w=j===5?.033:(j===1||j===4?.054:.037);
          const r=j===5?.051:.105+.014*cos(21*j),cupping=j===5?.08:.027;
          const color=j===5?0xad3156:j%2?0xffbfaf:0xfff1de;
          const petal=(l,off,depth,gain)=>pt(dx*l*r+dy*off*w,dy*l*r-dx*off*w,depth,color,gain);
          const m=petal(0,0,0,.49);
          petal(.62,-1,.014,.87);petal(.62,1,.014,.92);
          petal(.93,-.62,cupping,.97);petal(.93,.62,cupping,1.03);petal(1.05,0,cupping,1.09);
          i.push(m,m+1,m+2,m+1,m+3,m+2,m+3,m+4,m+2,m+3,m+5,m+4);
        }
        const m=pt(0,.039,.037,0xffcb45,1.16);
        pt(.029,0,.04,0xffce44,.93);pt(0,-.023,.085,0xffab2a,1);pt(-.029,0,.04,0xffda73,1);
        i.push(m,m+1,m+2,m,m+2,m+3);
      }
      for(let j=0;j<3;j++){
        const dx=[-.415,.346,-.121][j]*side,dh=[2.067,1.831,2.133][j]+.012*side,dz=[.061,-.123,.192][j];
        const stem=[[dx*.15,.988,dz*.32],[dx*.21,1.429,dz*.68],[dx*.47,dh-.164,dz],
          [dx*.71,dh,dz],[dx,dh-.041,dz*.83]];
        bough(stem,.016,.005,0x58732e,9,4);
        const curve=new T.CatmullRomCurve3(stem.map(q=>new T.Vector3(...q)));
        for(let k=0;k<4;k++){
          const q=curve.getPoint(.423+k*.179),sign=k%2?-1:1;
          const a=q.x+.047*sign,b=q.y+.038,d=q.z-sign*.085*side;
          bough([q.toArray(),[a,b,d]],.008,.005,0x65772c,1,3);
          blossom(a,b,d,-side*.82+sign*.57+j*.19,k===3?.67:1.04,.18*sign+.12*j);
        }
      }
    }
    // Concave tiled hips with raised corner ridges. Successive eave rings
    // share vertices at the corners to close the roof above every viewpoint.
    // Keep snow off the shared interior and timber batches.
    const snowyRidge=new T.MeshStandardMaterial({roughness:.6});
    world.landscape?.coatRoofSnow?.(snowyRidge,plan.y+5);
    function roof(halfW,halfD,capW,capD,y,rise,tiers,accent){
      const perSide=36,n=perSide*4,P=[],C=[],I=[];
      function mark(i,t,dx=0,dy=0){
        const side=Math.floor(i/perSide),u=(i%perSide)/perSide*2-1;
        const w=halfW+(capW-halfW)*t+dx,d=halfD+(capD-halfD)*t+dx;
        const b=y+rise*(.52*t+.48*t*t)+.76*Math.pow(u,6)*(1-t)**2+dy;
        return [[w*u,b,d],[w,b,-d*u],[-w*u,b,-d],[-w,b,d*u]][side];
      }
      const rings=[[-.002,-.06,-.34,wood],[-.002,0,-.24,accent],[0,0,-.17,ink]];
      for(let j=0;j<tiers;j++)rings.push([j/tiers,0,0,slate],[(j+.93)/tiers,0,.016,0x426568],[(j+1)/tiers,-.04,-.095,0x193039]);
      rings.push([1,0,0,accent]);
      rings.forEach(([t,dx,dy,color],k)=>{
        for(let i=0;i<n;i++){
          P.push(...mark(i,t,dx,dy));
          const tint=new T.Color(i%perSide===0?accent:color);tint.multiplyScalar(i%2?.86:1);C.push(tint.r,tint.g,tint.b);
          const a=k*n+i,b=k*n+(i+1)%n;
          if(k)I.push(a-n,b-n,b,a-n,b,a);
        }
      });
      // Raised cover tiles follow each hip. The pitch stays uniform at
      // the eave and narrows toward the ridge. Bake them into the same mesh.
      const tone=new T.Color();
      function vertex(v,tint,gain=1){
        const id=P.length/3;P.push(...v);
        tone.setHex(tint).multiplyScalar(gain);C.push(tone.r,tone.g,tone.b);
        return id;
      }
      for(let side=0;side<4;side++){
        const span=side%2?halfD:halfW,top=side%2?capD:capW;
        const bays=Math.round(span*2/.51),steps=tiers>10?10:7;
        for(let l=0;l<bays;l++){
          const hip=l===0,i=side*perSide+l*perSide/bays;
          const tint=hip?accent:([0x315e61,0x346165,0x37656a,0x366164][l%4]);
          const r=hip?.145:.088;
          const first=P.length/3;
          for(let j=0;j<=steps;j++){
            const t=j/steps,size=r*(1-t*(1-Math.max(.14,top/span)));
            const width=span*(1-t)+top*t;
            for(let k=0;k<=4;k++){
              const phase=k*PI/4;
              const q=(i-Math.cos(phase)*size*perSide/(2*width)+n)%n;
              const v=mark(q,t,j?0:.05,(hip?.06:.018)+size*Math.sin(phase));
              const a=vertex(v,tint,.66+.37*Math.sin(phase));
              if(j&&k)I.push(a-6,a-5,a,a-6,a,a-1);
            }
          }
          if(!hip){
            const center=mark(i,0,.057,.018);
            const c=vertex(center,0xbc8e48);
            for(let k=0;k<8;k++){
              const a=k*PI/4;
              const v=mark(i-Math.cos(a)*r*perSide/(2*span),0,.051,.018+r*Math.sin(a));
              vertex(v,k%2?0x4c7971:0x27474c);
              I.push(c,c+1+k,c+1+(k+1)%8);
            }
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
      geo.setIndex(I);geo.computeVertexNormals();
      const tiled=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6});
      world.landscape?.coatRoofSnow?.(tiled,plan.y+y-.6);
      moving(shell,'Curved glazed tile roof',geo,tiled,0,0,0,1,1,1);
      box(slate,0,y+rise-.035,0,capW*2,.07,capD*2,0,0,0,snowyRidge);
      box(accent,0,y+rise+.12,0,capW*2+.44,.24,capD*2+.13,0,0,0,snowyRidge);
      for(const sign of [-1,1]){
        orb(gold,sign*capW,y+rise+.28,0,.22,.31,.22);
        for(const v of [-1,1]){
          orb(accent,halfW*sign,y+.78,halfD*v,.18,.15,.18);
          cyl(gold,halfW*sign,y+.46,halfD*v,.038,.42);
        }
      }
    }
    roof(15.78,11.8,6.7,2.8,5.82,3.78,16,0x94714b);
    box(wood,0,10.19,0,12.72,1.12,5.1);
    for(const side of [-1,1]){
      box(jade,0,10.15,side*2.57,12.6,.85,.06);
      for(let i=-13;i<=13;i++)box(oak,i*.46,10.16,side*2.64,.086,1.06,.08);
    }
    roof(7.55,3.65,4.12,.18,10.86,2.18,9,gold);
    // The paint is shared by the curved shafts, the beam faces, the pierced
    // knot centres and the sill panels. One small atlas, no network fetches.
    function lacquerWork(){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
      const p=canvas.getContext('2d'),positions=[],uv=[],indices=[];
      if(!p)return {panel(){},shaft(){},finish(){}};
      const gilt='#e9ba68',shine='#fff0b0',line='#63331e',malachite='#399281';
      function path(pts,width,color){
        p.beginPath();p.moveTo(...pts[0]);
        for(let i=1;i<pts.length;i++)p.lineTo(...pts[i]);
        p.lineWidth=width;p.strokeStyle=color;p.stroke();
      }
      function ellipse(x,y,a,b,c,r=0){
        p.fillStyle=c;p.beginPath();p.ellipse(x,y,a,b,r,0,TAU);p.fill();
      }
      function lotus(x,y,size){
        p.save();p.translate(x,y);p.scale(size,size);
        for(let i=0;i<8;i++){
          p.rotate(PI/4);
          ellipse(0,29,12,25,gilt);ellipse(0,29,9,21,'#bb4b30');
          ellipse(0,24,5,13,'#ed9354');
        }
        ellipse(0,0,18,18,gilt);ellipse(0,0,13,13,'#114341');ellipse(0,0,7,7,shine);
        p.restore();
      }
      function scroll(x,y,s,flip=1){
        p.save();p.translate(x,y);p.scale(s*flip,s);
        p.beginPath();p.moveTo(-94,26);
        p.bezierCurveTo(-55,4,-68,-13,-33,-16);
        p.bezierCurveTo(-23,-68,34,-53,35,-20);
        p.bezierCurveTo(95,-45,88,24,48,13);
        p.bezierCurveTo(11,3,7,41,-38,30);
        p.quadraticCurveTo(-62,20,-94,26);
        p.fillStyle='#b35132';p.fill();p.lineWidth=5;p.strokeStyle=gilt;p.stroke();
        p.beginPath();p.moveTo(-61,15);p.bezierCurveTo(-34,4,-38,-2,-18,-3);
        p.bezierCurveTo(-6,-46,27,-26,14,-9);
        p.bezierCurveTo(24,7,54,-18,57,0);p.lineWidth=4;p.strokeStyle=shine;p.stroke();
        p.restore();
      }
      p.lineJoin=p.lineCap='round';
      p.fillStyle='#872b1e';p.fillRect(0,0,320,1024);
      for(let i=0;i<180;i++){
        const x=160+155*Math.sin(i*i*16.58);
        path([[x,0],[x+3*Math.sin(i),400],[x-3*Math.cos(i),1024]],1.3,'rgba(250,148,48,.09)');
      }
      for(const end of [0,1024]){
        p.save();p.translate(0,end);if(end)p.scale(1,-1);
        p.fillStyle='#154746';p.fillRect(0,0,320,96);
        for(const y of [10,23,88,99,114])path([[0,y],[320,y]],y===99?6:3,gilt);
        for(let i=0;i<8;i++){
          const x=20+40*i;
          ellipse(x,55,18,28,gilt);ellipse(x,55,14,24,malachite);
          ellipse(x,52,6,16,'#164346');ellipse(x,48,3,7,shine);
          path([[x-20,116],[x,144+13*(i%2)],[x+20,116]],3,gilt);
          ellipse(x,158+13*(i%2),4,7,gilt);
        }
        scroll(79,222,.78);scroll(240,260,.81,-1);
        scroll(180,319,.74);scroll(65,357,.5,-1);
        p.restore();
      }
      for(const x of [80,240]){
        path([[x,389],[x-71,512],[x,635],[x+71,512],[x,389]],5,gilt);
        path([[x,408],[x-61,512],[x,616],[x+61,512],[x,408]],3,shine);
        ellipse(x,512,48,57,'#1e5352');lotus(x,512,.96);
      }
      // Paired cloud heads and lotus rosettes on a deep green lintel.
      p.save();p.translate(320,0);
      p.fillStyle='#143737';p.fillRect(0,0,704,192);
      p.fillStyle='#267269';p.fillRect(0,21,704,150);
      for(const y of [11,24,168,181])path([[0,y],[704,y]],y%2?4:6,gilt);
      for(const flip of [-1,1]){
        p.save();p.translate(352,96);p.scale(flip,1);
        path([[0,-64],[54,-64],[108,-32],[236,-53],[303,-25],[352,-25],
          [352,25],[303,25],[236,53],[108,32],[54,64],[0,64]],5,gilt);
        scroll(168,4,.93);lotus(296,0,.42);p.restore();
      }
      ellipse(352,96,66,66,gilt);ellipse(352,96,61,61,'#183341');lotus(352,96,1.05);
      p.restore();
      // Pan chang. At each crossing only one strand passes over the other.
      p.save();p.translate(672,544);p.rotate(PI/4);
      p.lineCap='butt';
      function cord(a,b){
        for(const [w,c] of [[35,line],[28,gilt],[19,'#b95727'],[10,'#ffc563'],[4,shine]])path([a,b],w,c);
      }
      const strands=[-129,-43,43,129];
      for(let axis=0;axis<2;axis++){
        for(const y of strands)cord([-165,y],[165,y]);
        for(const side of [-1,1])for(const a of [-86,86]){
          for(const [w,c] of [[35,line],[28,gilt],[19,'#b95727'],[10,'#ffc563'],[4,shine]]){
            p.beginPath();p.arc(165*side,a,43,-PI/2,PI/2,side<0);p.strokeStyle=c;p.lineWidth=w;p.stroke();
          }
        }
        p.rotate(PI/2);
      }
      strands.forEach((y,i)=>strands.forEach((x,j)=>{
        if((i+j)%2)cord([x-25,y],[x+25,y]);else cord([x,y-25],[x,y+25]);
      }));
      p.restore();
      p.lineCap='round';
      p.fillStyle='#49231e';p.fillRect(320,896,704,128);
      for(const y of [905,914,1006,1015])path([[320,y],[1024,y]],3,gilt);
      for(let i=0;i<8;i++){
        const x=320+i*88;
        path([[x,994],[x,926],[x+68,926],[x+68,973],[x+42,973],[x+42,949],
          [x+22,949],[x+22,994],[x+88,994]],6,gilt);
      }
      const tiles={post:[0,0,320,1024],beam:[320,0,704,192],knot:[320,192,704,704],sill:[320,896,704,128]};
      function quad(tile,x,y,z,X,Z,h,a=0,b=1){
        const [u,v,w,d]=tiles[tile],k=positions.length/3;
        const u0=(u+2+(w-4)*a)/1024,u1=(u+2+(w-4)*b)/1024,
          v0=1-(v+d-2)/1024,v1=1-(v+2)/1024;
        positions.push(x,y,z,X,y,Z,X,y+h,Z,x,y+h,z);
        uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
      function panel(tile,x,y,z,w,h,side=false){
        const a=side?0:w*.5,b=side?w*.5:0;
        quad(tile,x-a,y-h*.5,z+b,x+a,z-b,h);
      }
      const shafts=[];
      function shaft(x,z){
        // A welded loop follows the sixteen sides of the timber core.
        // Reflect the atlas inside its own tile, away from the adjacent beam.
        const start=positions.length/3, r=.228, [u,v,w,d]=tiles.post;
        shafts.push(start);
        for(let i=0;i<16;i++){
          const a=i*TAU/16,px=x+r*Math.sin(a),pz=z+r*Math.cos(a);
          const s=(u+4+(w-8)*(1-Math.abs(i/8-1)))/1024;
          positions.push(px,.395,pz,px,4.475,pz);
          uv.push(s,1-(v+d-2)/1024,s,1-(v+2)/1024);
          const l=start+2*i,n=start+2*((i+1)%16);
          indices.push(l,n,n+1,l,n+1,l+1);
        }
      }
      function finish(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.setIndex(indices);g.computeVertexNormals();
        for(const start of shafts)for(let i=0;i<16;i++){
          const a=i*TAU/16;
          for(let j=0;j<2;j++)g.attributes.normal.setXYZ(start+2*i+j,Math.sin(a),0,Math.cos(a));
        }
        const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
        const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.54,metalness:.1,alphaTest:.45});
        const trim=new T.Mesh(g,mat);trim.name='山海行馆 · 盘长花心与旋子彩画';trim.receiveShadow=true;shell.add(trim);
      }
      return {panel,shaft,finish};
    }
    const lacquer=lacquerWork(),vermilion=0x8e3523,darkTea=0x4d291f;
    // Local u follows each wall. The wooden fretwork has real depth, and
    // its centre stays clear of the sash and curtain by at least 5 cm.
    function fretwork(x,z,len,side){
      const bays=side?14:8,pitch=len/bays;
      function bar(u,y,w,h,tint=wood,angle=0,depth=.104){
        box(tint,x+(side?0:u),y,z-(side?u:0),w,h,depth,0,side?PI/2:0,angle);
      }
      function inlay(tile,u,y,w,h,offset){
        lacquer.panel(tile,x+(side?offset:u),y,z+(side?-u:offset),w,h,side);
      }
      for(const s of [-1,1]){
        for(let i=0;i<bays;i+=2){
          const u=(i+1-bays/2)*pitch;
          inlay('beam',u,4.90,pitch*2-.08,.77,s*.127);
          inlay('sill',u,.37,pitch*2-.09,.48,s*.127);
        }
      }
      for(const yy of [.103,.64,4.49,5.31])bar(0,yy,len,.043,gold,0,.29);
      for(let i=0;i<bays;i++){
        const cx=(i+.5-bays/2)*pitch;
        windowCounts.bays++;
        const atX=x+(side?0:cx),atZ=z-(side?cx:0),angle=side?PI/2:0;
        const weave=(y,h,mat)=>part(pane,0xffffff,atX,y,atZ,pitch-.092,h,1,0,angle,0,mat);
        weave(.93,.43,paper);weave(4.085,.64,paper);
        weave(2.455,2.63,side&&atZ<0?privatePane:silkPane);
        function rod(x0,y0,x1,y1,tint=darkTea,width=.047,depth=.083){
          const u=(x0+x1)*.5;
          part(muntin,tint,atX+(side?0:u),2.455+(y0+y1)*.5,atZ-(side?u:0),
            Math.hypot(x1-x0,y1-y0)+.018,width,depth,0,angle,Math.atan2(y1-y0,x1-x0));
        }
        // Interlocking stepped key pattern on the transom and lower rail.
        for(const [cy,h] of [[4.085,.63],[.93,.42]]){
          bar(cx,cy,.052,h,darkTea);
          for(const s of [-1,1]){
            bar(cx+s*pitch*.147,cy+s*h*.135,pitch*.3,.052,vermilion);
            bar(cx+s*pitch*.29,cy-s*h*.18,.052,h*.64,vermilion);
            bar(cx+s*pitch*.395,cy-s*h*.135,pitch*.21,.052,darkTea);
          }
        }
        const decorated=Math.abs(i+.5-bays/2)%2<1;
        if(decorated){
          windowCounts.knots++;
          const y=2.455,r=.58;
          // Paired willow bars carry the knot to the outer sash.
          for(const s of [-1,1]){
            rod(-pitch*.5,s*.84,pitch*.5,s*.84);
            for(const k of [-1,1]){
              const u=k*pitch*.257;
              rod(u,s*.24,u,s*1.315);
              rod(u,s*.55,k*pitch*.5,s*.55,vermilion,.04);
            }
          }
          for(const s of [-1,1]){
            bar(cx,y+s*.94,.063,.76,darkTea);
            bar(cx,y+s*.73,.126,.126,gold,PI/4,.127);
            bar(cx+s*(pitch*.25+r*.5),y,pitch*.5-r,.065,darkTea);
            for(const k of [-1,1])bar(cx+s*r*.5,y+k*r*.5,r*Math.SQRT2+.032,.068,oak,-s*k*PI/4,.124);
          }
          inlay('knot',cx,y,1.264,1.264,.038);
        }else{
          windowCounts.diamonds++;
          // Three linked lozenges with double side stiles, not empty lights.
          const radius=pitch*.292,h=1.315/3;
          for(const s of [-1,1]){
            rod(s*radius,-1.315,s*radius,1.315,wood,.064,.097);
            rod(-pitch*.5,s*h,pitch*.5,s*h,wood,.063,.1);
            for(const k of [-1,1]){
              rod(s*radius,k*h,s*pitch*.5,k*(h+.29),oak,.047);
              rod(s*radius,k*1.06,s*pitch*.5,k*1.06,vermilion);
            }
          }
          for(const mid of [-2*h,0,2*h]){
            for(const s of [-1,1])for(const k of [-1,1])rod(0,mid+k*h,s*radius,mid,oak,.06,.085);
            bar(cx,2.455+mid,.142,.142,gold,PI/4,.126);
            rod(-pitch*.5,mid,pitch*.5,mid,darkTea,.049,.093);
          }
        }
      }
    }
    function bracket(x,z){
      lacquer.shaft(x,z);
      box(0x776a57,x,.092,z,.591,.184,.591);
      cyl(gold,x,.393,z,.244,.079);
      cyl(gold,x,4.466,z,.247,.078);
      box(vermilion,x,4.585,z,.544,.178,.548);
      box(jade,x,4.735,z,1.124,.142,.408);
      for(const s of [-1,1]){
        box(wood,x+s*.44,4.88,z,.29,.145,.49);
        box(oak,x+s*.64,4.96,z,.54,.092,.35,0,0,s*.43);
        box(vermilion,x+s*.842,5.165,z,.248,.18,.4);
        box(gold,x+s*.44,4.823,z,.30,.042,.51);
      }
      box(jade,x,5.079,z,1.92,.109,.415);
      box(wood,x,4.952,z-.14,.285,.23,1.08);
      box(gold,x,5.155,z,.78,.062,.5);
    }
    // Veranda, mullions, room dividers and lintels are built from the exact
    // same rectangles a moving player encounters.
    box(0xc7b9a3,0,-.225,0,29.36,.422,23.9);
    box(wood,0,5.52,0,30.8,.25,22.99);
    box(ink,0,5.43,11,29,.36,.44);
    // Folded leaves and cupped azalea flowers, planted in two matching
    // troughs. Their colour variation is deterministic on every device.
    const foliage=[],leafTint=[],leafFaces=[];
    const core=new T.SphereGeometry(1,5,3);
    function azaleas(x,z){
      const tint=new T.Color();
      function pt(a,b,c,hex,k){
        foliage.push(a,b,c);tint.setHex(hex).multiplyScalar(k);
        leafTint.push(tint.r,tint.g,tint.b);
      }
      function blade(a,b,c,angle,length,width,lift,curl,hex){
        const index=foliage.length/3,sn=Math.sin(angle),cs=Math.cos(angle);
        const point=(u,v,h,k)=>pt(a+u*length*cs-v*width*sn,b+h,c+u*length*sn+v*width*cs,hex,k);
        point(0,0,0,.53);point(.56,-1,lift*.57,.88);point(.64,0,lift*.63+curl,1.05);
        point(.56,1,lift*.57,.86);point(1,0,lift,.97);
        for(const i of [0,2,1,0,3,2,1,2,4,2,3,4])leafFaces.push(index+i);
      }

      for(let i=0;i<12;i++){
        const xx=x+((i%6)-2.5)*.515,zz=z+(i<6?-.209:.209)+.052*Math.sin(i*2.7);
        const h=.805+.112*Math.sin(7.6*i+.48)+.041*Math.cos(i*1.72);
        part(core,0x304d38,xx,(h+.54)*.5,zz,.275,(h-.44)*.56,.242);
        for(let k=0;k<25;k++){
          const t=k/25,a=i*4.8+k*2.399;
          blade(xx,h-.214+t*.2,zz,a,.328-.13*t+.042*Math.cos(k*26+i),.078,
            .06+.107*t+.084*Math.sin(k*21.2),.034,[0x417045,0x629442,0x235438,0x759b53,0x3c7b5e][(i+k)%5]);
        }
        for(let j=0;j<3;j++){
          const angle=i*1.47+j*2.094,fx=xx+.15*Math.sin(angle),fz=zz+.15*Math.cos(angle);
          const level=h+.092+.054*Math.sin(i*4+j*1.49);
          const shade=[0xd74d53,0xff8673,0xfa6b70,0xffaa98,0xf6b0a7][(i*3+j)%5];
          for(let k=0;k<5;k++)blade(fx,level,fz,angle+k*TAU/5,.112,.066,.059+.035*Math.sin(k*TAU/5+angle),-.015,shade);
          part(core,0xffc258,fx,level+.038,fz,.032,.032,.032);
        }
      }
    }
    for(const o of plan.obstacles){
      const x=o.x-plan.x,z=o.z-plan.z,w=o.hx*2,d=o.hz*2,h=o.hy*2;
      if(o.type==='wall'){
        if(o.label==='villa-north'){
          box(cream,0,h/2,z,10,h,d);
          for(const k of [-1,1])box(jade,k*(5+w/2)/2,h/2,z,w/2-5,h,d);
        }else box(jade,x,h/2,z,w,h,d);
        box(wood,x,.19,z,w+.04,.38,d+.04);
      }else if(o.type==='post'){
        cyl(vermilion,x,2.63,z,.22,5.3);bracket(x,z);
        for(const yy of [.18,4.98]){cyl(ink,x,yy,z,.274,.32);cyl(gold,x,yy+.16,z,.277,.052);}
      }else if(o.type==='screen'){
        box(jade,x,h/2,z,w,h,d);box(wood,x,.45,z,w+.18,.9,d);
        for(const s of [-1,1]){
          for(let i=0;i<3;i++)box(i===2?oak:wood,x,2.94,z+s*(d*.5-.09-i*.19),w+.08,4.09,.079);
          for(const k of [-1,1])box(oak,x,2.94+k*.55,z+s*.55,w+.13,.088,1.58,s*k*PI/4);
          lacquer.panel('knot',x+s*.116,2.94,z,1.88,1.88,true);
          for(const y of [1.32,4.56])lacquer.panel('beam',x+s*.107,y,z,d-1.08,.66,true);
        }
        for(const yy of [.93,4.94])box(gold,x,yy,z,w+.1,.034,d);
      }else if(o.type==='glass'){
        const front=d<w,len=Math.max(d,w);
        box(wood,x,.36,z,w,.72,d);box(wood,x,4.95,z,w,1.1,d);
        fretwork(x,z,len,!front);
        const count=front?8:14;
        for(let i=0;i<=count;i++){
          const u=len*(i/count-.5);
          box(i%2?oak:wood,x+(front?u:0),2.64,z+(front?0:u),front?.13:.32,4,front?.32:.13);
        }
        for(const yy of [.72,1.14,3.77,4.4])box(wood,x,yy,z,w+.08,.083,d+.08);
      }else if(o.type==='planter'){
        box(ink,x,.27,z,w,.52,d);box(gold,x,.52,z,w+.04,.044,d+.04);
        box(0x392c22,x,.54,z,w-.058,.063,d-.05);
        box(wood,x,.27,z,w+.015,.315,d+.018);
        for(const t of [-1,1]){
          box(gold,x,.27+t*.162,z,w+.025,.024,d+.024);
          for(let i=-3;i<=3;i++)box(0xb97939,x+i*.44,.27,z+t*(d/2+.011),.136,.136,.021,0,0,PI/4);
        }
        azaleas(x,z);
      }
    }
    // Freestanding plinths flank the path inside the first pair of posts.
    for(const o of plan.obstacles){
      if(o.type!=='guardian')continue;
      const x=o.x-plan.x,z=o.z-plan.z,s=Math.sign(x),stone=0x9c9b8b,light=0xc6c2ab,shadow=0x62685f;
      box(shadow,x,.03,z,o.hx*2,.098,o.hz*2);
      box(light,x,.116,z,.554,.077,.52);
      box(stone,x,.35,z,.47,.408,.448);
      box(shadow,x,.527,z,.502,.05,.478);
      box(shadow,x,.34,z+.225,.342,.246,.017);
      box(stone,x,.34,z+.233,.312,.216,.013);
      box(light,x,.34,z+.245,.116,.116,.018,0,0,PI/4);
      const lump=(a,b,c,u,v,w,color=stone)=>orb(color,x+s*a,b,z+c,u,v,w);
      box(shadow,x,.616,z,.535,.14,.512);box(stone,x,.724,z,.483,.11,.462);
      box(light,x,.806,z,.576,.066,.54);
      lump(0,1.083,-.085,.211,.292,.191);
      for(const k of [-1,1]){
        lump(.153*k,.985,-.114,.106,.143,.162);
        lump(.123*k,1.03,.095,.074,.181,.076,light);
        lump(.126*k,.889,.159,.103,.057,.118);
        lump(.185*k,1.531,-.04,.082,.084,.057);
      }
      lump(0,1.398,0,.238,.218,.204);
      for(let j=0;j<13;j++){
        const a=TAU*j/13;
        part(core,shadow,x+.222*Math.cos(a),1.405+.209*Math.sin(a),z+.025,.076,.073,.087);
        part(core,stone,x+.222*Math.cos(a),1.408+.209*Math.sin(a),z+.082,.054,.054,.054);
      }
      lump(0,1.312,.176,.142,.06,.065,shadow);
      for(const k of [-1,1]){
        lump(.102*k,1.431,.165,.058,.053,.04,shadow);
        part(core,ink,x+.099*k,1.433,z+.201,.024,.027,.014);
        lump(.07*k,1.361,.193,.089,.056,.065,light);
        part(core,light,x+.104*k,1.493,z+.16,.094,.035,.044,0,0,k*.19);
      }
      lump(0,1.408,.223,.067,.039,.037,shadow);
      lump(0,1.265,.149,.11,.035,.064,light);
      part(core,shadow,x,1.165,z+.123,.047,.067,.042);
    }
    const leaves=new T.BufferGeometry();
    leaves.setAttribute('position',new T.Float32BufferAttribute(foliage,3));
    leaves.setAttribute('color',new T.Float32BufferAttribute(leafTint,3));
    leaves.setIndex(leafFaces);leaves.computeVertexNormals();
    moving(shell,'两厢杜鹃',leaves,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8}),0,0,0,1,1,1);
    box(jade,0,4.72,10,4,1.56,.36);
    // Sliding leaves sit behind the jambs. Their travel stays on the hall
    // side of the windows, clear of the two pots and the exterior columns.
    {
      const planeZ=9.60,cz=plan.z+planeZ,half=1.006,travel=1.992;
      const radius=nav.templeSceneLayout?.character?.radius??.34;
      const panels=[],pull=new T.TorusGeometry(.117,.017,5,16);
      const lacquerRed=0x713421,rosewood=0x4c271e,bronze=0xd49d54;
      const originalParent=parent;
      box(rosewood,0,4.012,9.685,8.19,.166,.35);
      for(const side of [-1,1]){
        const panel=new T.Group();
        panel.name='山海行馆 · '+(side<0?'西':'东')+'扇格心移门';
        panel.position.set(side*(half+.003),0,planeZ);
        panels.push({panel,side});shell.add(panel);parent=panel;
        // A single timber batch carries all the framing and inlay colours.
        const bar=(colour,x,y,w,h,d,z=0,a=0)=>box(colour,x,y,z,w,h,d,0,0,a,material);
        bar(lacquerRed,0,.91,1.83,1.68,.083);
        for(const s of [-1,1]){
          bar(rosewood,s*.932,1.97,.148,3.892,.142);
          bar(oak,s*.84,2.788,.042,1.98,.089);
          bar(oak,s*.796,.918,.042,.955,.111);
          bar(rosewood,s*.47,2.784,.055,2.025,.075);
          bar(wood,0,2.784+s*.59,1.676,.052,.082);
          bar(oak,0,.918+s*.478,1.63,.042,.111);
          bar(rosewood,0,.918+s*.49,1.65,.093,.092);
          for(const k of [-1,1]){
            bar(lacquerRed,k*.235,2.784+s*.295,.754,.06,.085,0,-s*k*.898);
            bar(oak,k*.139,2.784+s*.169,.436,.034,.064,0,-s*k*.882);
            bar(wood,k*.656,2.784+s*.396,.04,.392,.06);
            bar(wood,k*.656,2.784+s*.206,.37,.041,.067);
          }
        }
        for(const y of [.123,1.654,3.82])bar(rosewood,0,y,1.756,.178,.128);
        for(const y of [.246,1.502,1.794,3.692])bar(bronze,0,y,1.727,.031,.098);
        for(const face of [-1,1]){
          bar(jade,0,.915,.519,.519,.031,face*.05,PI/4);
          bar(bronze,0,.915,.381,.381,.02,face*.07,PI/4);
          bar(rosewood,0,.915,.243,.243,.021,face*.089,PI/4);
          const x=-side*.703;
          bar(0x98633b,x,1.554,.235,.235,.047,face*.069,PI/4);
          bar(bronze,x,1.554,.098,.067,.088,face*.097);
          part(pull,gold,x,1.437,face*.118,1,1,1);
        }
      }
      parent=originalParent;
      // A single draw for both sheets. The paper sits between the two
      // faces of the wooden lattice and travels with the actual leaves.
      const cloth=document.createElement('canvas');cloth.width=192;cloth.height=224;
      const ink=cloth.getContext('2d');
      if(ink){
        const shade=ink.createLinearGradient(0,0,0,224);
        for(const [at,c] of [[0,'#cab393'],[.15,'#fdf5e5'],[.58,'#fff9ec'],[.88,'#f4e7cd'],[1,'#c9b18a']])shade.addColorStop(at,c);
        ink.fillStyle=shade;ink.fillRect(0,0,192,224);
        ink.fillStyle='#885c3114';
        for(let i=2;i<224;i+=3)ink.fillRect(0,i,192,1);
        ink.fillStyle='#fffef436';
        for(let i=1;i<192;i+=4)ink.fillRect(i,0,1,224);
        entranceSilk.map=new T.CanvasTexture(cloth);
        entranceSilk.map.colorSpace=T.SRGBColorSpace;
      }
      const sheets=new T.InstancedMesh(pane,entranceSilk,2);
      sheets.name='行馆大门 · 双面绢芯';sheets.receiveShadow=true;
      sheets.boundingSphere=new T.Sphere(new T.Vector3(0,2.74,planeZ),4.4);
      shell.add(sheets);
      function syncSilk(){
        dummy.rotation.set(0,0,0);dummy.scale.set(1.74,2.01,1);
        for(const [i,{panel}] of panels.entries()){
          dummy.position.set(panel.position.x,2.74,planeZ);dummy.updateMatrix();
          sheets.setMatrixAt(i,dummy.matrix);
        }
        sheets.instanceMatrix.needsUpdate=true;
      }
      syncSilk();
      for(const item of panels){
        item.bounds={x:plan.x+item.panel.position.x,y:plan.y+1.97,z:cz,hx:half,hy:1.95,hz:.14,dynamic:true,label:'villa-door'};
        cameraObstacles.push(item.bounds);
      }
      let progress=0,offset=0,hold=0;
      const vicinity=[];
      function sense(p){
        if(!p||Math.abs(p.y-plan.y)>2)return;
        const dx=Math.abs(p.x-plan.x),dz=Math.abs(p.z-cz);
        if(dx<2.55&&dz<3.86)hold=1.55;
        if(dx<4.5&&dz<radius+.14)vicinity.push(p);
      }
      function contact(x,z,shift){
        const dz=Math.abs(z-cz);
        if(dz>=radius+.14)return false;
        const dx=Math.abs(Math.abs(x-plan.x)-half-.003-shift);
        return Math.hypot(Math.max(0,dx-half),Math.max(0,dz-.14))<radius;
      }
      const doorway={
        get progress(){return progress;},
        blocksStep(x,z){return contact(x,z,offset);},
        update(dt,position,peers=[]){
          vicinity.length=0;hold=Math.max(0,hold-dt);sense(position);
          for(const peer of peers){
            sense(peer?.target);sense(peer?.anchor?.position??peer?.detail?.root?.position??peer?.actor?.root?.position);
          }
          const next=reduced?Number(hold>0):T.MathUtils.clamp(progress+(hold>0?dt/.66:-dt/.98),0,1);
          if(progress===next)return;
          const slide=travel*T.MathUtils.smoothstep(next,0,1);
          for(const p of vicinity)if(contact(p.x,p.z,slide)&&!contact(p.x,p.z,offset))return;
          progress=next;offset=slide;
          for(const {panel,side,bounds} of panels){
            panel.position.x=side*(half+.003+offset);
            bounds.x=plan.x+panel.position.x;
          }
          syncSilk();
        }
      };
      world.architecture?.pavilionDoors?.push(doorway);
    }
    // Four paired pocket doors retract into the 20 cm partitions. Both faces
    // have the same raised frame and brass pulls. No floor track or threshold.
    {
      const silk=document.createElement('canvas');silk.width=384;silk.height=992;
      const p=silk.getContext('2d');
      if(p){
        const border=(x,y,w,h,t,c)=>{p.lineWidth=t;p.strokeStyle=c;p.strokeRect(x,y,w,h);};
        const line=(path,t,c)=>{
          p.lineWidth=t;p.strokeStyle=c;p.beginPath();
          path.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.stroke();
        };
        p.fillStyle='#65301e';p.fillRect(0,0,384,992);
        for(let i=0;i<130;i++){
          const x=(i*157)%384;
          line([[x,0],[x+3*Math.sin(i),365],[x+Math.cos(i)*4,732],[x,992]],1.8,i%2?'#eea26128':'#33140f50');
        }
        // Warm opaque silk, interlocking diamonds, and a recessed lower panel.
        const shade=p.createLinearGradient(0,60,0,561);
        shade.addColorStop(0,'#b08654');shade.addColorStop(.28,'#ffedc5');shade.addColorStop(.86,'#ead2a2');shade.addColorStop(1,'#bd935b');
        p.fillStyle=shade;p.fillRect(38,51,308,498);
        for(let j=60;j<549;j+=6){p.fillStyle='#98633421';p.fillRect(38,j,308,1);}
        for(const [width,col] of [[13,'#45211a'],[6,'#935636']]){
          for(const x of [90,294])line([[x,51],[x,549]],width,col);
          for(const y of [106,494])line([[38,y],[346,y]],width,col);
          for(const y of [203,397]){
            line([[192,y-95],[291,y],[192,y+95],[93,y],[192,y-95]],width,col);
            line([[192,y-58],[251,y],[192,y+58],[133,y],[192,y-58]],width,col);
            for(const x of [38,294])line([[x,y],[x+52,y]],width,col);
          }
        }
        border(38,51,308,498,18,'#3b1a14');border(34,47,316,506,3,'#d59d57');
        for(const y of [203,397,787]){
          p.save();p.translate(192,y);p.rotate(PI/4);
          const r=y===787?67:20;
          p.fillStyle='#214d4b';p.fillRect(-r,-r,r*2,r*2);
          border(-r,-r,2*r,2*r,5,'#c28b49');border(-r*.7,-r*.7,r*1.4,r*1.4,2,'#e1b574');
          p.restore();
        }
        for(const [pad,t,c] of [[0,14,'#351712'],[7,4,'#ba8144'],[18,4,'#9b5031']])border(46+pad,634+pad,292-2*pad,307-2*pad,t,c);
        for(const y of [25,570,613,967])line([[0,y],[384,y]],4,'#cc9050');
      }
      const map=p?new T.CanvasTexture(silk):null;
      if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;}
      const board=new T.MeshStandardMaterial({map,color:p?0xffffff:wood,roughness:.65});
      const hinges=new T.MeshStandardMaterial({color:0xd19c56,metalness:.48,roughness:.33});
      function leaves(name,shape,finish,count){
        const mesh=new T.InstancedMesh(shape,finish,count);
        mesh.name='山海行馆 · 内门'+name;mesh.receiveShadow=true;rooms.add(mesh);
        // Fixed bounds enclose the entire travel of all eight leaves.
        mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.96,0),9.65);
        return mesh;
      }
      const surface=leaves('绢格',cube,board,8);
      const frame=leaves('边梃',cube,new T.MeshStandardMaterial({color:0x49221a,roughness:.54}),32);
      const handle=leaves('铜环',new T.TorusGeometry(.095,.017,4,10),hinges,16);
      const catchPlate=leaves('铜座',cube,hinges,16);
      const radius=nav.templeSceneLayout?.character?.radius??.34;
      const set=(mesh,i,x,y,z,w,h,d,ry=0,rx=0)=>{
        dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,0);
        dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      };
      let first=0;
      for(const wing of [-1,1])for(const end of [-1,1]){
        const index=first;first+=2;
        const x=5*wing,z=4.5*end,cx=plan.x+x,cz=plan.z+z;
        const room=wing<0?(end<0?'卧室':'书房'):(end<0?'温泉间':'餐厅');
        const pair=[-1,1].map((sign,i)=>{
          const box={x:cx,y:plan.y+1.96,z:cz,hx:.10,hy:1.94,hz:.75,dynamic:true,label:'villa-door'};
          cameraObstacles.push(box);return {box,sign,i:i+index};
        });
        let progress=0,hold=0,travel=0;
        function place(){
          travel=1.51*T.MathUtils.smoothstep(progress,0,1);
          for(const {box,sign,i} of pair){
            const u=z+sign*(.75+travel);
            box.z=plan.z+u;
            set(surface,i,x,1.961,u,.094,3.892,1.5);
            for(let k=0;k<2;k++){
              const dir=k?1:-1;
              set(frame,4*i+k,x,1.96,u+dir*.697,.137,3.89,.103);
              set(frame,4*i+k+2,x,k?3.84:1.59,u,.123,.092,1.31);
              set(handle,i*2+k,x+dir*.081,1.464,u-sign*.534,1,1,1,PI/2);
              set(catchPlate,i*2+k,x+dir*.067,1.551,u-sign*.534,.057,.127,.127,0,PI/4);
            }
          }
          for(const mesh of [surface,frame,handle,catchPlate])mesh.instanceMatrix.needsUpdate=true;
        }
        function sense(pos){
          if(!pos||Math.abs(pos.y-plan.y)>2)return;
          if(Math.abs(pos.x-cx)<2.42&&Math.abs(pos.z-cz)<2.02)hold=1.18;
        }
        place();
        world.architecture?.pavilionDoors?.push({
          room,get progress(){return progress;},
          blocksStep(px,pz){
            const dx=Math.abs(px-cx),dz=Math.abs(pz-cz);
            if(dx>=.10+radius||dz>1.5+radius||travel>=1.5)return false;
            return Math.hypot(Math.max(0,dx-.10),Math.max(0,travel-dz))<radius;
          },
          update(dt,pos,peers=[]){
            hold=Math.max(0,hold-dt);sense(pos);
            for(const peer of peers){
              sense(peer?.target);sense(peer?.anchor?.position??peer?.detail?.root?.position??peer?.actor?.root?.position);
            }
            const next=reduced?Number(hold>0):T.MathUtils.clamp(progress+(hold>0?dt/.39:-dt/.72),0,1);
            if(next!==progress){progress=next;place();}
          }
        });
      }
    }
    for(const side of [-1,1]){
      box(wood,1.98*side,2.15,10,.19,4.3,.44);
      box(gold,0,4.68+side*.65,10.23,4.75,.062,.22);
      for(const zz of [-4.5,4.5])box(wood,side*5,4.7,zz,.31,1.6,3);
      for(const xx of [3.55,9.24,12.49])lamp(xx*side,10.94,4.13,1.13,.345);
    }
    // Continue the timber bays around the north return and both lintel faces.
    for(let i=-3;i<=3;i++){
      const u=i*4;
      for(const y of [.53,4.75])lacquer.panel('beam',u,y,-10.135,3.9,.86);
      box(jade,u,2.64,-10.132,1.90,1.90,.052,0,0,PI/4);
      lacquer.panel('knot',u,2.64,-10.172,2.31,2.31);
      for(const s of [-1,1])for(const k of [-1,1])
        box(oak,u+s*.695,2.64+k*.695,-10.16,2.01,.102,.115,0,0,-s*k*PI/4);
    }
    for(let i=-7;i<=7;i+=2)box(wood,i*2,2.7,-10.127,.18,5.4,.221);
    for(const y of [.97,4.30,5.18])box(darkTea,0,y,-10.143,28,.125,.18);
    for(const s of [-1,1])for(const z of [-4.5,4.5]){
      for(const k of [-1,1])lacquer.panel('beam',s*5+k*.162,4.53,z,2.96,.81,true);
      box(gold,s*5,4.03,z,.346,.059,3);
    }
    for(let i=-4;i<=4;i++)lacquer.panel('sill',3.2*i,5.42,11.233,3.2,.29);
    shell.userData.windows=windowCounts;
    lacquer.finish();
    painting(768,208,inscription,shell,'山海行馆门匾',0,4.67,10.264,4.08,1.14);
    // The guest quarters are culled as one subtree at a distance.
    parent=rooms;
    // Recessed ceiling panels. The atlas holds nine hand-drawn flower and
    // scroll patterns. All mouldings and the pendant well share a single mesh.
    function paintedCeiling(){
      const canvas=document.createElement('canvas'),tile=384;
      canvas.width=canvas.height=tile*3;
      const p=canvas.getContext('2d');
      if(!p)return;
      const gilt='#e7ae54',light='#ffdf8d',celadon='#63bda5',shadow='#361f21',leaf='#135c59';
      const colors=['#154749','#80352a','#183950','#215657','#592b2a','#153e48','#803926','#1b4848','#173545'];
      function edge(width,color){p.lineWidth=width;p.strokeStyle=color;p.stroke();}
      function dot(x,y,r,color){p.beginPath();p.arc(x,y,r,0,TAU);p.fillStyle=color;p.fill();}
      function loop(r,w,color,n=0){
        p.beginPath();
        if(n){for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;p[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}p.closePath();}
        else p.arc(0,0,r,0,TAU);
        edge(w,color);
      }
      function petal(base,tip,w,fill,bend=0){
        const m=(base+tip)*.5;
        p.beginPath();p.moveTo(0,-base);
        p.bezierCurveTo(-w*.86,-m+7,-w+bend,-m-8,bend,-tip);
        p.bezierCurveTo(w+bend,-m-8,w*.86,-m+7,0,-base);
        p.fillStyle=fill;p.fill();edge(4,shadow);edge(2,gilt);
        p.beginPath();p.moveTo(.5,-base-4);p.quadraticCurveTo(bend*.1,-m,bend,-tip+8);edge(1.7,light);
      }
      function repeat(n,f){p.save();for(let i=0;i<n;i++){f(i);p.rotate(TAU/n);}p.restore();}
      function curl(x,y,r){
        p.beginPath();p.moveTo(x-r*1.7,y+r*.7);
        p.bezierCurveTo(x-r*1.35,y+r*.65,x-r*1.38,y-r*1.12,x,y-r);
        p.bezierCurveTo(x+r*1.3,y-r,x+r*1.27,y+r*.68,x+.1*r,y+.57*r);
        p.bezierCurveTo(x-.69*r,y+.49*r,x-.42*r,y-.58*r,x+.12*r,y-.35*r);
        edge(7,shadow);edge(3.3,gilt);dot(x+.12*r,y-.34*r,3.8,light);
      }
      p.lineJoin=p.lineCap='round';
      for(let motif=0;motif<9;motif++){
        const originX=(motif%3)*tile+192,originY=Math.floor(motif/3)*tile+192;
        p.save();p.translate(originX,originY);
        p.fillStyle=colors[motif];p.fillRect(-192,-192,384,384);
        const poles=[8,6,10,12,8,6,8,10,12][motif],sides=[0,8,0,8,0,6,8,0,0][motif];
        for(const [w,st,col] of [[189,11,shadow],[181,5,gilt],[175,2,light],[166,4,'#a45232'],[161,2,gilt]]){
          p.strokeStyle=col;p.lineWidth=st;p.strokeRect(-w,-w,2*w,2*w);
        }
        repeat(4,()=>{
          p.save();p.translate(145,-145);p.rotate(-3*PI/4);
          for(const k of [-1,1]){p.save();p.rotate(k*.64);petal(2,55,13,leaf);p.restore();}
          petal(2,67,16,motif%2?celadon:'#aa3926');dot(0,0,7,gilt);dot(0,0,3,shadow);p.restore();
          for(const s of [-1,1]){
            p.save();p.scale(s,1);curl(92,-129,19);curl(41,-137,12);
            p.beginPath();p.moveTo(0,-151);p.quadraticCurveTo(32,-128,61,-147);edge(3,celadon);p.restore();
          }
          dot(0,-152,6,gilt);
        });
        dot(0,0,119,shadow);dot(0,0,113,motif%2?'#123e45':'#742c22');
        loop(120,4,gilt,sides);loop(112,2,light,sides);
        repeat(36,()=>dot(0,-104,2.6,light));
        if(motif%3===0)repeat(8,()=>curl(0,-86,12));
        if(motif%3===1)repeat(8,()=>{
          p.beginPath();p.moveTo(-38,-90);p.lineTo(-38,-79);p.lineTo(-12,-79);p.lineTo(-12,-92);
          p.lineTo(9,-92);p.lineTo(9,-83);p.lineTo(28,-83);p.lineTo(28,-94);edge(3.3,gilt);
        });
        loop(72,3,gilt);dot(0,0,68,'#153f49');
        p.rotate(motif*.34);
        repeat(poles,i=>petal(17,motif%3===2?98:73,i%2?21:18,i%2?'#289081':leaf,motif>5?9:0));
        p.rotate(PI/poles);
        repeat(poles,i=>petal(8,i%2===0&&motif%3===2?68:56,18,motif%2?'#ab4529':i%2?'#da813c':'#b5492a'));
        dot(0,0,19,shadow);loop(16,3,gilt);dot(0,0,11,celadon);dot(0,0,6,light);
        p.restore();
      }
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=4;texture.name='团花 · 如意云 · 旋莲九式';
      const mat=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0xffe6bf,
        emissiveIntensity:.39,roughness:.55,metalness:.08,vertexColors:true});
      const P=[],C=[],UV=[],I=[];
      function point(x,y,z,color,u,v){
        const tint=new T.Color(color);P.push(x,y,z);C.push(tint.r,tint.g,tint.b);
        UV.push(u,1-v);return P.length/3-1;
      }
      const coords=(tile,a,b)=>[(tile%3+.012+a*.976)/3,(Math.floor(tile/3)+.012+b*.976)/3];
      // The solid mouldings sample an ivory swatch in the unused atlas margin.
      p.fillStyle='#fff7e6';p.fillRect(0,0,9,9);
      function band(a,b,col){
        const n=a.length;
        for(let i=0;i<n;i++){
          const j=(i+1)%n,k=P.length/3;
          for(const v of [a[i],a[j],b[j],b[i]])point(...v,col,.003,.003);
          I.push(k,k+1,k+2,k,k+2,k+3);
        }
      }
      const xs=[-14,-12.22,-9.5,-6.76,-4.8,-2.14,0,2.14,4.8,6.76,9.5,12.22,14],
        zs=[-10,-8.8,-6.6,-4.4,-2.2,0,2.2,4.4,6.6,8.8,10];
      const distribution=Array(9).fill(0);
      for(let r=0;r<zs.length-1;r++)for(let c=0;c<xs.length-1;c++){
        const left=xs[c],right=xs[c+1],back=zs[r],front=zs[r+1];
        const rect=(d,y)=>[[left+d,y,back+d],[right-d,y,back+d],[right-d,y,front-d],[left+d,y,front-d]];
        const edgeA=rect(0,5.183),edgeB=rect(.096,5.183),goldLip=rect(.133,5.22),inner=rect(.18,5.304),face=rect(.21,5.325);
        band(edgeA,edgeB,0x732f20);band(edgeB,goldLip,0xe5ac4e);band(goldLip,inner,0x195953);band(inner,face,0xe5ad57);
        const col=Math.min(c,11-c),row=Math.min(r,9-r);
        const design=(col*2+row*4+Math.floor(col/2))%9;
        distribution[design]++;
        const k=P.length/3;
        face.forEach((v,i)=>point(...v,0xffffff,...coords(design,i===1||i===2?1:0,i>1?1:0)));
        I.push(k,k+1,k+2,k,k+2,k+3);
      }
      // A stepped octagonal pendant well encircles the twelve existing lamps.
      const oct=(radius,y)=>Array.from({length:8},(_,i)=>{
        const a=(i+.5)*PI/4;return [radius*Math.cos(a),y,5+radius*Math.sin(a)];
      });
      const rings=[[1.97,5.31],[1.97,4.93,0x5c2418],[1.87,4.88,0xe9b548],[1.77,4.88,0x983f22],
        [1.73,4.95,0xe6a348],[1.60,4.95,0x17574e],[1.56,5.01,0xd78e33],[1.46,5.01,0x702619],[1.39,5.061,0xf5c776]];
      for(let i=1;i<rings.length;i++)band(oct(...rings[i-1]),oct(...rings[i]),rings[i][2]);
      const centre=point(0,5.062,5,0xffffff,...coords(8,.5,.5));
      for(const v of oct(1.39,5.062))point(...v,0xffffff,...coords(8,.5+v[0]*.39,.5+(v[2]-5)*.39));
      for(let i=0;i<8;i++)I.push(centre,centre+1+i,centre+1+(i+1)%8);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
      geo.setIndex(I);geo.computeVertexNormals();
      const mesh=moving(rooms,'行馆 · 锦地团花天花与八角莲心藻井',geo,mat,0,0,0,1,1,1);
      mesh.userData.coffers=distribution;return mat;
    }
    const ceilingPaint=paintedCeiling();
    for(let i=0;i<40;i++){
      const tint=[0xb47f55,0xad784f,0xb78155,0xb68359][i%4];
      box(tint,0,-.052,-9.75+i*.5,27.96,.08,.493);
    }
    for(const side of [-1,1]){
      box(wood,side*4.8,5.11,0,.29,.37,19.8);
      for(const x of [2.14,6.76,12.22])box(wood,x*side,5.25,0,.14,.15,19.95);
      for(const z of [-9.79,-6.18,-2.81,2.81,6.18,9.79])box(oak,side*4.87,2.6,z,.22,5.3,.22);
      shrub(side*3.91,8.62,0);
    }
    for(let i=-4;i<=4;i++)box(wood,0,5.21,i*2.2,27.9,.18,.16);
    box(0xd8ceb9,0,.001,5,6.34,.027,8.53);
    for(const s of [-1,1]){
      box(ink,s*3.04,.02,5,.077,.009,8.38);box(ink,0,.02,5+s*4.13,6.05,.009,.077);
      box(gold,s*2.94,.02,5,.029,.009,8.16);box(gold,0,.02,5+s*4.02,5.93,.009,.03);
    }
    cyl(jade,0,.023,5,1.71,.015);
    for(const r of [.97,1.49,1.63])hoop(gold,0,.047,5,r,true);
    // One instance per silk shade, turned end cap and tassel. Eight-sided
    // brass suspension rods are smaller than a pixel across at room scale.
    const shortRod=new T.CylinderGeometry(1,1,1,8,1,true);
    const shadeShell=new T.LatheGeometry([[.54,-1.16],[.88,-.9],[1,-.38],[1,.38],[.88,.9],[.54,1.16]].map(p=>new T.Vector2(...p)),12);
    function pendant(x,z,y,r){
      const length=5.434-y;
      part(shortRod,0xbb9254,x,y+length*.5,z,.016,length,.016);
      part(shadeShell,0xffcf88,x,y,z,r,r,r,0,0,0,glow);
      for(const s of [-1,1]){
        part(drum,0x563323,x,y+s*1.14*r,z,.61*r,.063,.61*r);
        part(shortRod,0xd4a362,x,y+s*.84*r,z,.932*r,.017,.932*r);
      }
      part(drum,0x9b3b2b,x,y-r*1.72,z,.026,r*.92,.026);
    }
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      orb(i%2?0xf2c074:cream,Math.sin(a)*.64,.04,5+Math.cos(a)*.64,.161,.012,.61,0,a,0);
      pendant(1.29*Math.sin(a),5+1.29*Math.cos(a),3.86+.32*Math.cos(a*3),.125);
    }
    for(const z of [-5,5])for(const s of [-1,1]){
      for(const dx of [-.73,0,.73])pendant(9.5*s+dx,z,3.75+dx*.45,.21);
    }
    // Swept rosewood rails, curved splats and soft upholstery share one
    // vertex-coloured mesh. The panel furniture uses the existing batches.
    const huang=0x78462e,rose=0x48291f,edge=0xa36538,reed=0xba8a53;
    // Wood, cane and brocade share a small local atlas. The white patch
    // leaves porcelain, bedding and fittings in the same furniture batch.
    function furnitureMap(){
      const canvas=document.createElement('canvas');
      canvas.width=1024;canvas.height=512;
      const p=canvas.getContext('2d');
      if(!p)return null;
      p.fillStyle='#fff';p.fillRect(0,0,1024,512);
      p.fillStyle='#fff5ed';p.fillRect(0,0,1024,256);
      for(let j=0;j<157;j++){
        const a=j*1.63;
        p.beginPath();
        for(let x=0;x<=1024;x+=8){
          const y=a+2.7*Math.sin(x*.012+a*.086)+1.2*Math.cos(x*.023+a*.04)
            +Math.sin(x*.009+j*.56)*1.3+6*Math.exp(-((x-608)**2)/10500)*Math.sin(a*.12);
          p.lineTo(x,y);
        }
        p.strokeStyle=j%4?'#5c322313':'#7e412c26';p.lineWidth=j%4?.95:2.4;p.stroke();
      }
      // A framed centre board with two slender stringing lines.
      for(const [d,w,color] of [[15,5,'#824b32a0'],[18,1.8,'#fff6d5'],[23,1.2,'#ac6548']]){
        p.lineWidth=w;p.strokeStyle=color;p.strokeRect(d,d*.59,1024-2*d,256-1.18*d);
      }
      p.fillStyle='#946035';p.fillRect(8,264,340,240);
      // Alternate the top strand at every crossing of the split cane.
      for(let i=0;i<32;i++)for(let j=0;j<22;j++){
        const a=18+i*10,b=274+j*10,warp=(i+j)%2;
        p.fillStyle=warp?'#efcb8d':'#d7a866';
        p.fillRect(a+warp,b+1-warp,warp?8:10,warp?10:8);
        p.fillStyle='#ffe2a193';p.fillRect(a+2,b+2,warp?2:7,warp?7:2);
      }
      p.fillStyle='#527b71';p.fillRect(368,264,264,240);
      p.lineWidth=1.5;p.strokeStyle='#c1deb239';
      for(let i=0;i<28;i++)for(let j=0;j<23;j++){
        const x=378+i*9,y=276+j*9;
        p.beginPath();p.moveTo(x,y);p.lineTo(x+4,y+(i%2?3:-3));p.lineTo(x+9,y);p.stroke();
      }
      for(const [x,w] of [[8,340],[368,264]]){
        for(const [d,size,color] of [[7,8,'#34261b70'],[7,3,'#e1ba7d'],[13,1.5,'#eed294']]){
          p.strokeStyle=color;p.lineWidth=size;p.strokeRect(x+d,264+d,w-2*d,240-2*d);
        }
      }
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      return map;
    }
    const joinery=new T.MeshStandardMaterial({roughness:.52,vertexColors:true,map:furnitureMap()});
    const carving={p:[],n:[],c:[],i:[],uv:[]};
    function inlay(shape,tint,x=0,y=0,z=0,rx=0,ry=0,rz=0,uv=null){
      const offset=carving.p.length/3,colour=new T.Color(tint);
      const {position,normal}=shape.attributes;
      const transform=new T.Euler(rx,ry,rz),v=new T.Vector3();
      for(let j=0;j<position.count;j++){
        v.fromBufferAttribute(position,j);
        const [u,t]=uv?uv(v,j):[850,384];
        carving.uv.push(u/1024,1-t/512);
        v.applyEuler(transform);
        carving.p.push(v.x+x,v.y+y,v.z+z);
        v.fromBufferAttribute(normal,j).applyEuler(transform);
        carving.n.push(v.x,v.y,v.z);
        carving.c.push(colour.r,colour.g,colour.b);
      }
      if(shape.index)for(const j of shape.index.array)carving.i.push(offset+j);
      else for(let j=0;j<position.count;j++)carving.i.push(offset+j);
    }
    function rail(tint,radius,points,steps=6,sides=6){
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      path.arcLengthDivisions=steps*3;
      const tube=new T.TubeGeometry(path,steps,radius,sides,false);
      // On the curved crest the wood grain follows arc length.
      const grain=tint===huang||tint===rose;
      const coords=tube.attributes.uv;
      inlay(tube,tint,0,0,0,0,0,0,grain?(_,j)=>[48+coords.getX(j)*920,48+coords.getY(j)*106]:null);
    }
    // Project the outer rings of a segmented cuboid onto a rounded edge.
    function eased(tint,x,y,z,w,h,d,r,rx=0,ry=0,rz=0,uv=null){
      const g=new T.BoxGeometry(w,h,d,3,3,3),v=new T.Vector3(),a=new T.Vector3();
      const p=g.attributes.position,n=g.attributes.normal,half=new T.Vector3(w/2,h/2,d/2);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        for(const k of ['x','y','z']){
          const m=half[k]-r;
          a[k]=Math.sign(v[k])*m;
          v[k]=Math.abs(v[k])>half[k]*.8?Math.sign(v[k])*half[k]:a[k];
        }
        v.sub(a).normalize();n.setXYZ(i,v.x,v.y,v.z);
        v.multiplyScalar(r).add(a);p.setXYZ(i,v.x,v.y,v.z);
      }
      inlay(g,tint,x,y,z,rx,ry,rz,uv);
    }
    // The base and mouth of each vessel are a single turned profile.
    // Narrow bands in the glaze follow the curve, including its inner lip.
    const glaze=0xd6e0d0,celadon=0x8db7a5,teaLeaf=0x6a391d,brass=0xc89b58;
    function porcelain(x,y,z,sections,sides=20){
      const shape=new T.LatheGeometry(sections.map(([radius,h])=>new T.Vector2(radius,h)),sides);
      const n=sections.length,first=carving.c.length;
      inlay(shape,glaze,x,y,z);
      const hues=sections.map(p=>new T.Color(p[2]??glaze));
      for(let j=0;j<shape.attributes.position.count;j++)hues[j%n].toArray(carving.c,first+j*3);
    }
    // All contact shadows use one translucent mesh, including on mobile
    // when dynamic shadow maps are disabled. Plank tops sit at y = -.012.
    const softP=[],softC=[],softI=[];
    function contactShade(x,z,w,d,opacity,y=-.008){
      const offset=softP.length/3;
      softP.push(x,y,z);softC.push(.034,.009,.002,opacity);
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        softP.push(x+w*Math.sin(a),y,z+d*Math.cos(a));softC.push(.034,.009,.002,0);
        softI.push(offset,offset+1+i,offset+1+(i+1)%12);
      }
    }
    function mingSeat(x,z,s,stool=false){
      const w=stool?1.06:.86,d=stool?.77:.79,h=stool?.56:.61;
      const dx=w*.5-.087,dz=d*.5-.109;
      eased(rose,x,h-.074,z,w,.083,d,.018);
      box(edge,x,h-.043,z,w-.016,.028,d-.016);
      const pw=w-.117,pd=d-.117;
      contactShade(x,z,w*.94,d*.95,.30);
      const tx=stool?8:368,tw=stool?340:264;
      eased(0xffffff,x,h-.022,z,pw,.044,pd,.021,0,0,0,
        v=>[tx+tw*.5+(tw-4)*v.x/pw,384+236*v.z/pd]);
      // Narrow piping around each of the four padded edges.
      for(const a of [-1,1]){
        box(stool?edge:0xc9a465,x+a*(pw/2-.003),h-.022,z,.011,.009,pd-.035);
        box(stool?edge:0xc9a465,x,h-.022,z+a*(pd/2-.003),pw-.035,.009,.011);
      }
      for(const u of [-1,1]){
        // Stepped stretchers and subtly splayed legs beneath the seat.
        box(huang,x,.19+u*s*.042,z+u*(dz+.012),2*dx+.033,.053,.045);
        box(rose,x+u*(dx+.012),.225,z,.045,.053,2*dz+.034);
        box(huang,x,h-.135,z+u*dz,2*dx,.075,.05);
        box(huang,x+u*dx,h-.135,z,.05,.075,2*dz);
        for(const v of [-1,1]){
          const ax=x+u*dx,az=z+v*dz;
          contactShade(ax+u*.026,az+v*.025,.18,.16,.51);
          rail(rose,.039,[[ax+u*.026,-.013,az+v*.025],[ax,h-.074,az]],1,8);
          cyl(gold,ax+u*.022,.069,az+v*.021,.041,.024);
        }
      }
      if(stool)return;
      // A continuous crest drops from the back into both arm rests.
      // Coordinates are relative to the seat; positive depth faces away
      // from the table. The forward tips stop short of the table apron.
      const at=(a,b,c)=>[x+a,b,z+s*c];
      const arc=[[0,1.336,.385],[.174,1.323,.352],[.294,1.265,.274],
        [.366,1.148,.127],[.382,1.028,-.074],[.346,.938,-.286],[.387,.933,-.345]];
      const bow=arc.slice(1).reverse().map(([a,b,c])=>[-a,b,c]).concat(arc);
      rail(huang,.044,bow.map(p=>at(...p)),30,8);
      for(const u of [-1,1]){
        orb(huang,...at(u*.387,.933,-.345),.046,.044,.045);
        rail(rose,.032,[at(u*dx,.53,-dz),at(u*.316,.76,-.246),at(u*.346,.94,-.286)]);
        rail(rose,.035,[at(u*dx,.54,dz),at(u*.302,.87,.254),at(u*.294,1.266,.274)]);
        rail(huang,.018,[at(u*.368,.535,.014),at(u*.335,.755,.077),at(u*.379,1.06,-.018)]);
        rail(edge,.014,[at(u*dx,.32,-dz),at(u*.301,.423,-dz),at(u*.211,.46,-dz)],4);
        cyl(gold,...at(u*.331,.628,-.271),.037,.023);
      }
      // Bowed, waisted back splat with mouldings on both edges.
      const profile=[[.54,.291,.134],[.67,.275,.127],[.85,.238,.101],
        [1.01,.267,.098],[1.17,.337,.125],[1.322,.383,.146]];
      const p=[],idx=[];
      for(const [j,[height,depth,half]] of profile.entries()){
        for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.push(...at(half*u,height,depth+v*.025));
        if(j)for(let k=0;k<4;k++){
          const a=(j-1)*4+k,b=(j-1)*4+(k+1)%4;
          if(s>0)idx.push(a,a+4,b,b,a+4,b+4);else idx.push(a,b,a+4,b,b+4,a+4);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setIndex(idx);g.computeVertexNormals();
      inlay(g,huang,0,0,0,0,0,0,v=>[62+(v.y-.54)*1110,125+(v.x-x)*515]);
      for(const u of [-1,1]){
        rail(rose,.016,profile.map(([b,c,a])=>at(u*a,b,c)),9);
        // Gold-edged jade lozenge on the front and back of the splat.
        box(gold,...at(0,1.113,.312+u*.031),.122,.122,.016,.411*s,0,PI/4);
        box(jade,...at(0,1.113,.312+u*.041),.092,.092,.012,.411*s,0,PI/4);
        orb(reed,...at(0,1.113,.312+u*.048),.023,.023,.015);
      }
    }
    function table(x,z,w,d,h){
      const dx=w/2-.157,dz=d/2-.155;
      // Only the two large tables stand on the floorboards. Preserve the
      // lower tea table and the carpet underneath it.
      const tall=h>.8;
      if(tall)contactShade(x,z,w*.72,d*.85,.37);
      eased(tall?0x8e5739:huang,x,h-.046,z,w,.092,d,.024,0,0,0,
        tall?v=>[512+1018*v.x/w,128+252*v.z/d]:null);
      box(rose,x,h-.109,z,w-.106,.047,d-.106);
      box(edge,x,h-.132,z,w-.079,.019,d-.079);
      for(const u of [-1,1]){
        box(rose,x,h-.171,z+u*dz,dx*2,.087,.07);
        box(rose,x+u*dx,h-.171,z,.07,.087,dz*2);
        box(huang,x+u*dx,h*.293,z,.067,.067,dz*2);
        for(const v of [-1,1]){
          const ax=x+u*dx,az=z+v*dz;
          eased(rose,ax,(h-.114)*.5,az,.121,h-.092,.121,.023,0,0,0,
            tall?v=>[512+880*v.y,120+490*(v.x+v.z)]:null);
          if(tall){
            contactShade(ax,az,.29,.26,.56);
            // Pierced corner spandrels echo the paired scrolls on the windows.
            const curl=[[.04,.301],[.095,.294],[.166,.24],[.24,.209],[.295,.228],[.289,.269],[.256,.259]];
            rail(edge,.014,curl.map(([r,b])=>[ax-u*r,h-b,az+v*.031]),9,5);
            rail(huang,.023,[[ax,h-.355,az],[ax,h-.244,az-v*.082],[ax,h-.18,az-v*.26]],5,6);
          }
          box(huang,ax,tall?.051:.058,az,.14,tall?.13:.116,.14);
          box(gold,ax,.111,az,.144,.021,.144);
          rail(huang,.029,[[ax,h-.343,az],[ax-u*.12,h-.246,az],[ax-u*.34,h-.186,az]],5);
        }
      }
    }
    function carpet(x,z,w,d){
      box(blue,x,.001,z,w,.019,d);
      for(const s of [-1,1]){
        box(gold,x+s*(w*.5-.14),.012,z,.054,.012,d-.23);
        box(gold,x,.012,z+s*(d*.5-.14),w-.2,.012,.054);
      }
    }
    function cabinet(x,z,w,d,h,count,facing=1){
      box(rose,x,h/2,z,w,h,d);
      for(let i=0;i<count;i++){
        const u=x+w*((i+.5)/count-.5);
        box(i%2?0x70412a:0x79462d,u,h*.49,z+d*.5*facing,w/count-.025,h*.95,.06);
        const front=z+(d*.5+.037)*facing,breadth=w/count,handle=u+(i%2?-1:1)*breadth*.29;
        box(rose,u,h*.49,front,breadth-.099,h*.797,.018);
        box(i%2?0x613825:0x6a3e29,u,h*.49,front+.011*facing,breadth-.134,h*.797-.054,.015);
        part(drum,gold,handle,h*.54,front+.039*facing,.061,.041,.061,PI/2);
        const turn=[];
        for(let j=0;j<=10;j++)turn.push([handle+.051*Math.sin(TAU*j/10),h*.54-.051+.051*Math.cos(TAU*j/10),front+.073*facing]);
        rail(reed,.012,turn,10,5);
      }
    }
    // Cinema lounge. A moving ink panorama, hearth, silk pillows and tea.
    carpet(0,-4.4,7.4,7.66);
    cabinet(0,-9.08,7.8,1.29,1.22,8);
    box(ink,0,.668,-8.36,4.36,1.08,.15);
    box(ink,0,3.22,-9.68,6.82,3.61,.24);
    const screen=painting(512,256,mountain,rooms,'Animated ink panorama',0,3.22,-9.548,6.48,3.32);
    // Luohan daybed: recessed plinth, silk rolls, raised back rail and
    // side openwork. Keep the low footprint clear of the main passage.
    eased(rose,0,.331,-1.53,5.6,.164,1.55,.041);
    box(edge,0,.283,-1.53,5.592,.023,1.548);
    for(let i=-1;i<=1;i++){
      eased(silk,1.629*i,.515,-1.646,1.619,.223,1.078,.093);
      eased(cream,1.629*i,.811,-1.094,1.615,.502,.257,.11,.14);
    }
    for(const y of [.487,1.032])box(huang,0,y,-.854,5.372,.081,.093);
    for(const s of [-1,1]){
      box(rose,0,.204,-1.53+s*.65,5.31,.119,.081);
      for(const x of [-2.633,0,2.633]){
        box(rose,x,.137,-1.53+s*.65,.184,.294,.167);
        box(gold,x,.073,-1.53+s*.65,.19,.026,.173);
      }
      for(let j=0;j<9;j++){
        const x=s*(.147+j*.304);
        box(rose,x,.771,-.854,.063,.522,.068);
        box(edge,x,.763,-.813,.178,.178,.042,0,0,PI/4);
        box(jade,x,.763,-.789,.13,.13,.025,0,0,PI/4);
      }
      const ax=2.612*s;
      rail(huang,.061,[[ax,.388,-2.14],[ax,.76,-2.107],[ax,.842,-1.932],
        [ax,.869,-1.32],[ax,.994,-1.038],[ax,1.023,-.853]],14,8);
      for(let i=0;i<4;i++)box(rose,ax,.612,-1.915+i*.226,.055,.47,.055);
      box(rose,ax,.702,-.853,.105,.651,.105);
      orb(huang,ax,1.021,-.846,.081,.075,.078);
      eased(0x526d61,1.927*s,.862,-1.443,.68,.699,.271,.123,-.25,.24*s,.13*s);
      eased(0xb38a5b,1.481*s,.811,-1.603,.49,.488,.241,.104,-.21,.18*s,-.28*s);
      box(ink,3.91*s,1.04,-8.08,.65,2.08,.76);
      for(const y of [.43,1.08,1.71]){
        part(drum,slate,s*3.91,y,-7.68,.232,.043,.232,PI/2);
        hoop(gold,s*3.91,y,-7.65,.24);
        orb(ink,s*3.91,y,-7.65,.14,.14,.056);
      }
      pendant(2.59*s,-4.66,3.81,.23);
    }
    table(0,-4.58,3.36,1.6,.58);
    // Carved tray, Yixing clay pot and four celadon cups.
    eased(rose,0,.603,-4.58,2.65,.046,1.09,.014);
    for(let i=-6;i<=6;i++)box(0x926244,0,.631,-4.58+i*.076,2.53,.014,.066);
    for(const s of [-1,1])box(huang,0,.639,-4.58+s*.515,2.64,.046,.048);
    const clay=0x79391f;
    porcelain(0,.638,-4.58,[[.132,0,rose],[.143,.029,clay],[.222,.086,clay],
      [.252,.14,0x944927],[.245,.205,0x9c502d],[.19,.259,clay],[.134,.275,rose],
      [.15,.282,rose],[.145,.302,clay],[.053,.33,clay],[0,.334,clay]],24);
    orb(clay,0,.992,-4.58,.043,.039,.043);
    rail(clay,.039,[[-.18,.735,-4.58],[-.28,.769,-4.58],[-.37,.898,-4.58],[-.459,.921,-4.58]],9,9);
    cyl(ink,-.459,.924,-4.58,.03,.008);
    rail(clay,.027,[[.19,.87,-4.58],[.358,.885,-4.58],[.389,.81,-4.58],[.348,.735,-4.58],[.181,.717,-4.58]],10,8);
    for(const s of [-1,1])for(const u of [-1,1]){
      const x=s*.86,z=-4.58+u*.247;
      porcelain(x,.638,z,[[.068,0,celadon],[.071,.021],[.115,.058],[.135,.121,celadon],
        [.139,.145,0x305a53],[.126,.145,celadon],[.11,.07],[.082,.044],[0,.041]],16);
      cyl(teaLeaf,x,.743,z,.122,.009);
    }
    box(0x41352c,0,.205,-8.222,4.244,.19,.276);
    box(brass,0,.126,-8.08,4.254,.029,.026);
    const ember=new T.LatheGeometry([[0,-1],[.85,-.75],[1,-.28],[.63,.37],[0,1.28]].map(p=>new T.Vector2(...p)),7);
    const fire=new T.Group();fire.name='Amber hearth';rooms.add(fire);
    parent=fire;
    for(let i=0;i<46;i++){
      const f=(i*1.618)%1;
      part(ember,i%2?0xff751c:0xffd27d,1.96-i*.087,.389,-8.248+.041*Math.sin(i),.094,.13+.26*f,.071,0,0,.28*Math.sin(i),glow);
    }
    parent=rooms;
    // Low sleeping platform. Its top is a real supporting surface, so rest,
    // standing, remote poses and walking off the foot all agree.
    const bed=plan.bed,bx=bed.x-plan.x,bz=bed.z-plan.z;
    carpet(bx,-5.7,6.4,6.91);
    box(rose,bx,.069,bz,bed.hx*2,.13,bed.hz*2);
    eased(0xf1dfbc,bx,.178,bz,bed.hx*2-.016,.114,bed.hz*2-.016,.048);
    eased(0x526d61,bx,.244,bz+1.48,bed.hx*2-.034,.023,1.05,.011);
    for(const u of [-1,1])box(brass,bx,.256,bz+1.48+u*.41,bed.hx*2-.06,.005,.021);
    eased(rose,bx,.88,-8.95,4.6,1.76,.42,.061);
    for(let j=-1;j<=1;j++){
      const ux=bx+j*1.46;
      eased(0xb79264,ux,1.008,-8.729,1.385,1.26,.056,.025);
      eased(0xdac6a0,ux,1.008,-8.704,1.325,1.205,.078,.035);
      for(const u of [-1,1])box(0xa7885d,ux+u*.555,1.008,-8.664,.012,1.168,.009);
    }
    for(const s of [-1,1]){
      const px=bx+s*.976,x=bx+s*2.8;
      eased(0xffefd2,px,.322,-8.07,1.658,.185,.756,.089);
      for(const u of [-1,1])box(0xc3ac84,px+u*.636,.414,-8.07,.018,.006,.617);
      cabinet(x,-8.43,.96,.96,.71,2);
      porcelain(x,.71,-8.43,[[.16,0,rose],[.17,.034,rose],[.098,.066,brass],[.131,.114,celadon],
          [.126,.197,celadon],[.079,.238,celadon],[.05,.29,brass],[0,.32,brass]],16);
      part(shadeShell,0xffdb9c,x,1.166,-8.43,.268,.154,.268,0,0,0,glow);
      for(const u of [-1,1])cyl(rose,x,1.166+u*.175,-8.43,.16,.029);
    }
    // A circular landscape rests in a recessed bronze frame on the back wall.
    part(drum,rose,bx,3.41,-9.817,1.49,.136,1.49,PI/2);
    hoop(brass,bx,3.41,-9.74,1.453);
    const roundel=painting(512,512,(p,w,h)=>{
      p.beginPath();p.arc(w/2,h/2,w/2,0,TAU);p.clip();mountain(p,w,h,.03);
    },rooms,'卧房 · 月洞山水',bx,3.41,-9.735,2.866,2.866);
    if(roundel)roundel.m.material.alphaTest=.51;
    // Bedroom side only. Local negative Z faces the bed; the study keeps its plaster.
    const insetWall=painting(1536,874,(p,w,h)=>{
      const rect=(x,y,a,b,c)=>{p.fillStyle=c;p.fillRect(x,y,a,b);};
      const line=(x,y,a,b,c,n)=>{p.strokeStyle=c;p.lineWidth=n;p.strokeRect(x,y,a,b);};
      rect(0,0,w,h,'#23564b');
      rect(0,785,w,89,'#602f20');rect(0,781,w,4,'#c19a59');
      for(const x of [0,594,1433]){rect(x,0,22,h,'#663723');rect(x+3,0,3,h,'#ac7545');}
      for(const y of [26,101,751]){rect(0,y,w,12,'#713c24');rect(0,y+12,w,3,'#d7ad68');}
      for(let x=45;x<590;x+=96){
        p.save();p.translate(x,69);p.rotate(PI/4);
        line(-18,-18,36,36,'#bd935b',4);line(-9,-9,18,18,'#cfb37a',2);p.restore();
      }
      line(51,146,514,577,'#ac8954',3);
      line(60,155,496,559,'#b59762',1);
      rect(119,193,378,485,'#16382f');rect(114,188,378,485,'#61341f');
      rect(124,198,358,465,'#d4b17b');rect(128,202,350,457,'#ead6a9');
      p.save();p.translate(145,223);mountain(p,316,415,1.3);p.restore();
      line(145,223,316,415,'#83603b',3);
      for(const y of [183,668]){rect(101,y,404,11,'#4e2b1f');for(const x of [98,498])rect(x,y-1,10,13,'#c59b50');}
    },rooms,'卧室 · 青绿挂屏',-9.5,2.94,-.106,9,5.12,PI);
    if(insetWall)insetWall.m.material.color.setHex(0xe4ddca);
    box(rose,-11.05,4.07,-.64,4.65,1.74,1.04);
    box(huang,-11.05,4.979,-.675,4.78,.09,1.14);
    painting(1024,384,(p,w,h)=>{
      p.fillStyle='#45251a';p.fillRect(0,0,w,h);
      for(let i=0;i<4;i++){
        const x=256*i;
        p.fillStyle='#75432c';p.fillRect(x+5,9,246,366);
        p.fillStyle='#513020';p.fillRect(x+21,28,214,324);
        p.fillStyle='#234d42';p.fillRect(x+26,33,204,314);
        p.strokeStyle='#c19754';p.lineWidth=3;p.strokeRect(x+35,42,186,296);
        p.save();p.translate(x+128,182);p.rotate(PI/4);
        for(const a of [34,43])p.strokeRect(-a,-a,a*2,a*2);
        for(const u of [-1,1])for(const v of [-1,1])p.strokeRect(21*u-16,21*v-16,32,32);
        p.restore();p.fillStyle='#d3a656';p.beginPath();p.arc(x+(i%2?18:238),305,8,0,TAU);p.fill();
      }
    },rooms,'卧室 · 四扇青漆顶柜',-11.05,4.07,-1.165,4.65,1.74,PI);
    box(rose,-11.05,1.6,-.64,4.65,3.2,1.04);
    for(let i=0;i<4;i++){
      const x=-12.79+i*1.16,handle=x+(i%2?-1:1)*.409;
      box(huang,x,1.58,-1.191,1.119,2.91,.08);
      for(const [y,h] of [[.556,.616],[1.934,1.973]]){
        box(edge,x,y,-1.237,.95,h,.016);box(0x613d2b,x,y,-1.245,.919,h-.033,.009);
      }
      for(const u of [-1,1])part(drum,brass,handle,1.45+u*.226,-1.276,.053,.092,.053,PI/2);
      cyl(rose,handle,1.45,-1.328,.034,.5);
    }
    const drapes=[];
    for(const s of [-1,1]){
      const drape=new T.Group();drape.name='Silk curtain';drape.position.set(-13.71,0,-5.02+4.74*s);rooms.add(drape);drapes.push(drape);
      parent=drape;
      for(let i=0;i<20;i++){
        const z=-s*(i+.5)*.238;
        box(i%2?cream:0xd0b794,.042*(i%2),2.38,z,.086,4.52,.262,0,i%2?.26:-.26);
        box(gold,.109,.476,z,.016,.074,.242);
      }
    }
    parent=rooms;
    // The full stone lip closes the former walk-through gap. Its centre
    // doubles as the landing linking dry treads to three submerged steps.
    const spa=plan.spa;
    for(const [i,tread] of spa.steps.entries()){
      const depth=tread.front-tread.back,mid=(tread.front+tread.back)*.5;
      const w=spa.halfWidth*2;
      box(0x415656,spa.cx,(tread.height-.048)*.5,mid,w,tread.height-.048,depth);
      box(i===3?0xe0d4b8:i<3?0xbdad91:0x719f97,spa.cx,tread.height-.024,mid,w,.048,depth);
      for(const offset of [-.048,.048])box(i===3?brass:0x536561,spa.cx,tread.height+.001,mid+offset,w-.112,.0025,.012);
    }
    box(0x6b9f99,9.6,.006,-6.67,5.12,.034,4.38);
    for(let i=0;i<9;i++)box(cream,7.25+i*.58,.025,-6.67,.016,.006,4.33);
    for(let i=0;i<8;i++)box(cream,9.6,.025,-8.65+i*.56,5.12,.006,.014);
    box(0x394b48,9.6,.625,-8.99,5.58,1.25,.42);
    for(const s of [-1,1]){
      const x=9.6+2.6*s;
      box(slate,x,.407,-6.7,.38,.814,4.62);
      box(cream,x,.84,-6.7,.42,.072,4.62);
      box(slate,9.6+1.8*s,.326,-4.47,1.96,.652,.34);
      box(cream,9.6+1.8*s,.676,-4.47,1.96,.048,.386);
      pendant(x,-8.64,2.5,.175);
    }
    // Teak slats and a supported stone spillway extend down into the basin.
    box(0x49605c,9.6,3,-9.785,5.83,3.72,.235);
    for(let i=0;i<21;i++)box(i%2?0x754b30:0x855937,6.875+i*.2725,3.12,-9.612,.185,3.28,.148);
    for(const h of [1.451,4.782])box(rose,9.6,h,-9.554,5.84,.119,.23);
    eased(0x354543,9.6,1.443,-9.077,2.511,.426,.701,.039);
    eased(0x9e9d8b,9.6,1.72,-8.78,2.45,.121,1.92,.048);
    box(brass,9.6,1.683,-7.813,2.281,.032,.024);
    for(const s of [-1,1]){
      for(let i=0;i<4;i++)eased(0x97633d,9.6+s*1.8,.72,-4.59+i*.08,1.932,.04,.074,.012);
      for(let i=0;i<8;i++)box(0x586b65,9.6+2.6*s,.877,-8.67+i*.57,.391,.008,.013);
    }
    const pool=moving(rooms,'Bath surface',pane,water,spa.cx,spa.surface,-6.71,4.82,4.14,1);
    pool.rotation.x=-PI/2;
    // A ribbed sheet of water curves away from the stone lip.
    const stream=new T.PlaneGeometry(1,1,32,8),points=stream.attributes.position;
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),drop=.5-points.getY(i);
      points.setZ(i,.10*Math.sqrt(drop)+.012*Math.sin(91*x+drop)*(.22+drop));
    }
    stream.computeVertexNormals();
    const flow=water.clone();flow.side=T.DoubleSide;flow.opacity=.58;
    const falls=moving(rooms,'Hot spring cascade',stream,flow,9.6,1.01,-7.808,2.22,1.4,1);
    const steam=new T.Group();steam.name='Steam rings';rooms.add(steam);
    parent=steam;
    const foam=new T.SphereGeometry(1,6,4);
    for(let i=0;i<18;i++)part(foam,0xc8e1d6,8.534+i*.125,.004,-7.704+.038*Math.cos(i*2),.118,.023+.021*Math.sin(i*1.72)**2,.077);
    const ripple=new T.RingGeometry(.972,1,26);
    for(let i=0;i<14;i++){
      const r=.1+(i*.73)%.22;
      part(ripple,0xb9eee2,7.76+(i*1.68)%3.81,.003+i*.003,-8.38+(i*1.73)%3.08,r,r,r,-PI/2);
    }
    parent=rooms;
    cabinet(11,-.85,4.6,1.16,.87,5,-1);
    box(silk,11,.915,-.85,4.68,.088,1.31);
    const mirror=new T.CircleGeometry(.811,48);
    for(const x of [9.98,12.02]){
      porcelain(x,.959,-.87,[[.238,0,celadon],[.241,.03],[.387,.112],[.441,.219],
        [.444,.241,0x638d82],[.417,.242,celadon],[.354,.125],[.209,.064],[0,.057,celadon]],24);
      cyl(0x6f6956,x,1.02,-.87,.052,.01);
      cyl(gold,x,1.192,-.333,.036,.471);
      rail(brass,.035,[[x,1.391,-.333],[x,1.453,-.393],[x,1.459,-.641],[x,1.39,-.691]],8,8);
      cyl(rose,x,1.396,-.69,.041,.046);
      part(drum,rose,x,2.34,-.163,.817,.145,.817,PI/2);
      const first=carving.c.length;
      inlay(mirror,0xb7cac9,x,2.34,-.253,0,PI);
      for(let j=0;j<mirror.attributes.position.count;j++){
        const point=mirror.attributes.position,t=point.getX(j)*.73+point.getY(j);
        const sheen=.86+.19*t+.24*Math.exp(-((t-.24)**2)*25);
        for(let k=0;k<3;k++)carving.c[first+j*3+k]*=sheen;
      }
      hoop(brass,x,2.34,-.263,.822);
    }
    for(let j=0;j<3;j++)eased(j===1?0x82968b:0xebdfc4,11,1.008+j*.096,-.92,.742,.096,.713,.043);
    // Study and working ink desk.
    // The four open bays mix stitched volumes with horizontal slipcases.
    // All spine labels share one transparent panel on the book fronts.
    box(rose,-9.62,1.95,.235,7.3,3.9,.194);
    const spines=[],cloth=[0x30484c,0x444d55,0x663c31,0x536257,0x705238,0x2d3e50];
    for(let row=0;row<5;row++){
      const y=.16+row*.868;
      box(huang,-9.62,y,.573,7.3,.115,.872);
      box(edge,-9.62,y-.016,1.011,7.3,.014,.013);
      if(row===4)break;
      for(let bay=0;bay<4;bay++){
        const left=-13.19+bay*1.79+.085,base=y+.0575,index=4*row+bay;
        const stack=(row+2*bay)%3===1,n=stack?4:8,step=stack?.168:.181;
        for(let i=0;i<n;i++){
          const x=left+(i+.5)*step,h=.545+.039*((index+Math.floor(i/3))%5);
          const tone=cloth[(index+Math.floor(i/3))%cloth.length];
          box(tone,x,base+h/2,.642,step-.012,h,.542);
          box(0xe4cc9d,x,base+h,.642,step-.042,.004,.503);
          spines.push({x,y:base,h,step,index:(3*bay+i+row)%10});
        }
        if(stack)for(let i=0;i<4;i++){
          const x=left+1.16+.013*Math.sin(i+bay),bottom=base+i*.132;
          box(cloth[(row+i)%6],x,bottom+.066,.642,.816,.132,.529);
          box(0xdac29b,x,bottom+.066,.91,.781,.092,.012);
          for(const s of [-1,1])box(0x9b7852,x+s*.307,bottom+.066,.919,.022,.132,.012);
        }
      }
    }
    for(let i=0;i<5;i++)box(rose,-13.19+i*1.79,1.94,.56,.123,3.87,.88);
    eased(huang,-9.62,3.819,.558,7.3,.156,.923,.029);
    const books=painting(1536,768,(p,w,h)=>{
      p.scale(.75,.75);w/=.75;h/=.75;
      const titles=['詩經','論語','孟子','周易','尚書','莊子','楚辭','樂府','文心雕龍','山海經'];
      p.textAlign='center';p.textBaseline='middle';p.font='bold 17px KaiTi,STKaiti,serif';
      for(const b of spines){
        const x=(b.x+13.27)*w/7.3,y=h-(b.y+b.h)*h/3.9,bottom=h-b.y*h/3.9;
        p.fillStyle='#dbc59f';p.fillRect(x-11,y+11,22,93);
        p.fillStyle='#342619';
        [...titles[b.index]].forEach((ch,j)=>p.fillText(ch,x,y+24+j*18));
        p.fillStyle='#a54d37';p.fillRect(x-5,y+89,10,10);
        p.fillStyle='#b69254';
        for(const offset of [11,16])p.fillRect(x-b.step*119,bottom-offset,b.step*238,2);
      }
    },rooms,'书房 · 线装书签',-9.62,1.95,.914,7.3,3.9);
    if(books)books.m.material.alphaTest=.5;
    table(-9.48,4.65,4.08,1.46,.94);mingSeat(-9.48,6.03,1,true);
    contactShade(-10.92,4.49,.32,.28,.66,.943);
    contactShade(-8.03,4.56,.52,.56,.64,.943);
    box(silk,-9.48,.958,4.65,1.82,.035,.936);
    const print=painting(512,256,(p,w,h)=>{p.fillStyle='#f3e1bd';p.fillRect(0,0,w,h);},rooms,'Handwritten scroll',-9.48,.979,4.65,1.795,.9);
    if(print)print.m.rotation.x=-PI/2;
    for(const side of [-1,1]){
      const x=-9.48+side*.948;
      part(drum,huang,x,.996,4.65,.056,1.088,.056,PI/2);
      for(const u of [-1,1])part(drum,brass,x,.996,4.65+u*.536,.061,.041,.061,PI/2);
    }
    eased(0x363738,-8.03,.984,4.56,.521,.088,.62,.034);
    porcelain(-8.03,1.026,4.56,[[.193,0,ink],[.2,.018,slate],[.178,.026,slate],[.166,.007,ink],[0,.008,ink]],16);
    cyl(jade,-10.92,1.161,4.49,.165,.443);
    const brushTip=new T.LatheGeometry([[.025,0],[.033,.052],[.023,.119],[0,.186]].map(p=>new T.Vector2(...p)),8);
    for(let i=-1;i<=1;i++){
      const tilt=.31*i,dx=Math.sin(tilt),dy=Math.cos(tilt);
      part(drum,wood,-10.92+.113*i,1.49,4.49,.024,.676,.024,0,0,-tilt);
      part(drum,gold,-10.92+.113*i+dx*.312,1.49+dy*.312,4.49,.029,.045,.029,0,0,-tilt);
      inlay(brushTip,i===0?ink:0xe9c69e,-10.92+.113*i+dx*.33,1.49+dy*.33,4.49,0,0,-tilt);
    }
    cyl(gold,-10.92,1.364,4.49,.17,.023);
    cyl(0x171820,-8.03,1.036,4.56,.166,.006);
    shrub(-12.38,8.3,0);
    const plants=new T.BufferGeometry();
    plants.setAttribute('position',new T.Float32BufferAttribute(garden.p,3));
    plants.setAttribute('color',new T.Float32BufferAttribute(garden.c,3));
    plants.setIndex(garden.i);plants.computeVertexNormals();
    moving(rooms,'文房松石 · 门庭兰蕙',plants,new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness:.71}),0,0,0,1,1,1).receiveShadow=true;
    // Kitchen. Bringing the pot to a simmer sets out four hot meals.
    cabinet(10,.9,6.8,1.31,1,7);
    box(silk,10,1.05,.9,6.9,.126,1.44);
    box(rose,10,2.94,.397,6.8,1.14,.601);
    for(let i=0;i<7;i++){
      box(huang,7.1+.965*i,2.94,.727,.93,1.08,.063);
      box(rose,7.1+.965*i,2.94,.764,.805,.956,.023);
      box(0x6a3e29,7.1+.965*i,2.94,.78,.768,.922,.018);
      box(gold,7.1+.965*i,2.55,.817,.23,.046,.05);
    }
    box(ink,8.22,1.13,1.11,1.8,.04,.92);
    for(const x of [7.84,8.66])hoop(red,x,1.159,1.14,.333,true);
    porcelain(7.84,1.149,1.14,[[.246,0,ink],[.326,.051,slate],[.362,.226,slate],
      [.349,.302,slate],[.374,.327,ink],[.375,.351,brass],[.292,.368,rose],[.07,.407,huang],[0,.409,huang]],20);
    for(const s of [-1,1])rail(rose,.024,[[7.84+.321*s,1.388,1.04],[7.84+.43*s,1.436,1.14],[7.84+.321*s,1.388,1.24]],6,6);
    cyl(gold,7.84,1.594,1.14,.064,.11);
    box(ink,11.48,1.118,1.111,1.46,.025,.772);
    cyl(gold,12.12,1.384,.893,.036,.519);
    rail(brass,.035,[[12.12,1.6,.893],[12.042,1.668,.893],[11.764,1.665,.893],[11.705,1.585,.893]],8,8);
    // Double pantry doors set into a lacquer case with stiles and pulls.
    eased(0x243b39,13.16,1.54,2.88,1.35,3.08,2.5,.057);
    for(const s of [-1,1]){
      const mid=2.88+s*.596,handle=2.88+s*.143;
      eased(0x613626,12.472,1.57,mid,.074,2.85,1.167,.032);
      for(const [yy,height] of [[.62,.73],[1.89,1.64],[2.83,.159]]){
        box(0x97633d,12.427,yy,mid,.026,height,1.011);
        box(0x633626,12.41,yy,mid,.021,height-.04,.971);
      }
      for(const dy of [-1,1]){
        part(drum,gold,12.384,1.575+dy*.313,handle,.071,.069,.071,0,0,PI/2);
        box(gold,12.342,1.575+dy*.313,handle,.086,.038,.049);
        for(const zEdge of [-1,1])box(0xbb8b4e,12.389,1.891+dy*.652,mid+zEdge*.32,.025,.184,.184,PI/4);
      }
      cyl(rose,12.312,1.575,handle,.038,.667);
      for(let j=-2;j<=2;j++)box(0x482717,12.39,.62+j*.104,mid,.016,.024,.72);
    }
    table(9.55,6.05,3.76,2.08,.92);
    box(0x496b63,9.55,.926,6.05,.758,.013,2.067);
    for(const s of [-1,1]){
      box(0xc3a77c,9.55+s*.321,.934,6.05,.013,.005,2.053);
      for(const x of [8.46,10.64]){
        const z=6.05+s*.527;
        mingSeat(x,6.05+s*1.48,s);
        contactShade(x,z,.426,.426,.65,.923);
        // A foot ring and raised, double-banded rim leave the centre flat
        // enough for a bowl. Each diner gets a right-handed chopstick rest.
        porcelain(x,.92,z,[[.168,0,celadon],[.168,.017],[.257,.029],[.342,.068],
          [.362,.085,0x385d58],[.358,.097,0x315650],[.344,.095],[.326,.086],
          [.32,.083,0x537a74],[.309,.077],[.238,.047],[.166,.041],[0,.041]],24);
        const side=x+s*.451;
        eased(0x9eb7a6,side,.939,z-s*.146,.19,.038,.059,.014);
        for(const u of [-1,1]){
          const xx=side+.031*u;
          rail(rose,.013,[[xx,.956,z+s*.314],[xx,.967,z-s*.314]],1,8);
          rail(brass,.014,[[xx,.957,z+s*.231],[xx,.957,z+s*.255]],1,8);
        }
      }
    }
    const bowl=new T.LatheGeometry([[.104,0],[.104,.026],[.157,.041],[.205,.09],
      [.224,.167],[.227,.185],[.21,.185],[.188,.091],[0,.052]].map(p=>new T.Vector2(...p)),20);
    const meals=new T.Group();meals.name='Four place settings';parent=meals;rooms.add(meals);
    const garnish=new T.SphereGeometry(1,7,4);
    for(const s of [-1,1])for(const x of [8.46,10.64]){
      const z=6.05+s*.527;
      part(bowl,celadon,x,.961,z,1,1,1);
      cyl(0x426e64,x,.985,z,.108,.014);
      orb(0xf6e5bb,x,1.099,z,.208,.068,.207);
      for(let i=0;i<7;i++){
        const a=i*TAU/7+s*x;
        part(garnish,i%2?0x477442:0x84a04d,x+.108*Math.sin(a),1.157,z+.108*Math.cos(a),
          .041,.026,.089,.215,a);
      }
      for(let j=0;j<3;j++){
        const a=j*TAU/3+.5*x;
        part(garnish,j===2?0xc34c2d:0xe9a44e,x+.052*Math.sin(a),1.181,z+.052*Math.cos(a),.046,.031,.038,0,a);
      }
    }
    const woodwork=new T.BufferGeometry();
    for(const [name,values] of [['position',carving.p],['normal',carving.n],['color',carving.c]])
      woodwork.setAttribute(name,new T.Float32BufferAttribute(values,3));
    woodwork.setAttribute('uv',new T.Float32BufferAttribute(carving.uv,2));
    woodwork.setIndex(carving.i);
    moving(rooms,'圈椅 · 书案 · 罗汉榻',woodwork,joinery,0,0,0,1,1,1);
    carving.p.length=carving.n.length=carving.c.length=carving.i.length=carving.uv.length=0;
    const contacts=new T.BufferGeometry();
    contacts.setAttribute('position',new T.Float32BufferAttribute(softP,3));
    contacts.setAttribute('color',new T.Float32BufferAttribute(softC,4));
    contacts.setIndex(softI);
    moving(rooms,'书案与餐桌 · 桌椅落影',contacts,new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}),0,0,0,1,1,1);
    flush();

    // Approaches are opt-in. The shared motion controller owns rest and stand-up.
    const state={lights:true,curtains:false,film:false,fire:true,dinner:false,ink:false};
    const controls=[
      ['lights','点灯','熄灯','點燈','熄燈','Lights on','Lights off'],
      ['curtains','合帘','开帘','合簾','開簾','Close drapes','Open drapes'],
      ['film','放映山水','暂停放映','放映山水','暫停放映','Play panorama','Pause panorama'],
      ['fire','生火','熄火','生火','熄火','Light hearth','Put out fire'],
      ['dine','入座','','入座','','Take a seat',''],
      ['dinner','备素斋','收餐','備素齋','收餐','Serve dinner','Clear table'],
      ['lie','躺下休息','','躺下休息','','Lie down',''],
      ['sit','泡温泉','','泡溫泉','','Soak in spring',''],
      ['ink','挥毫','再写一幅','揮毫','再寫一幅','Brush painting','Paint again']
    ];
    const labels={};
    const host=options.host||document.getElementById('game')||document.body;
    const strip=document.createElement('section');strip.id='villa-controls';strip.hidden=true;
    strip.setAttribute('aria-label','山海行馆');
    const style=document.createElement('style');
    style.textContent=`
      #villa-controls{position:absolute;z-index:24;left:50%;top:max(env(safe-area-inset-top),72px);transform:translateX(-50%);display:flex;gap:6px;width:max-content;max-width:92%;justify-content:center;flex-wrap:wrap}
      #villa-controls[hidden],#villa-controls button[hidden]{display:none}
      #villa-controls button,#villa-ink button{min-height:44px;font:inherit;font-size:14px;color:#fff0ca;background:#22372ff0;border:1px solid #dfa75f88;box-shadow:0 2px 8px #291b1144;border-radius:10px;padding:8px 14px;touch-action:manipulation}
      #villa-controls button[aria-pressed=true]{border-color:#ffe2a2;background:#624531ed}
      #villa-ink{width:min(76vh,88vw,600px);margin:auto;padding:12px;background:#32291f;color:#f6e1b5;border:1px solid #e8b472;border-radius:10px}
      #villa-ink::backdrop{background:#17120c99}
      #villa-ink canvas{display:block;touch-action:none;cursor:crosshair;width:100%;height:auto;aspect-ratio:2;margin-bottom:10px}
      #villa-ink button{margin-right:8px}
      @media (max-height:500px){#villa-controls{top:56px}#villa-controls button{font-size:12px;padding:6px 10px}}
      @media (max-width:500px){#villa-controls{top:116px}#villa-controls button{padding:6px 9px;font-size:13px}}
    `;
    host.append(style,strip);
    let player=null,available='',inkDialog=null,locale='',approach=null;
    function drawScroll(){
      if(!print||inkDialog)return;
      const dialog=document.createElement('dialog');dialog.id='villa-ink';
      if(typeof dialog.showModal!=='function')return;
      dialog.setAttribute('aria-label',locale==='en'?'Ink desk':'书案');
      dialog.addEventListener('keydown',e=>e.stopPropagation());
      const sheet=document.createElement('canvas');sheet.width=512;sheet.height=256;
      const pen=sheet.getContext('2d');if(!pen)return;
      pen.drawImage(print.canvas,0,0);
      pen.lineCap='round';pen.strokeStyle=pen.fillStyle='#242528';
      let pointer=null;
      const xy=e=>{const b=sheet.getBoundingClientRect();return [(e.clientX-b.left)*sheet.width/b.width,(e.clientY-b.top)*sheet.height/b.height];};
      sheet.addEventListener('pointerdown',e=>{
        if(pointer!==null)return;
        pointer=e.pointerId;sheet.setPointerCapture(pointer);
        const [x,y]=xy(e);pen.beginPath();pen.arc(x,y,2,0,TAU);pen.fill();pen.beginPath();pen.moveTo(x,y);
      });
      sheet.addEventListener('pointermove',e=>{
        if(pointer!==e.pointerId)return;
        const [x,y]=xy(e);pen.lineWidth=2+6*(e.pressure||.45);pen.lineTo(x,y);pen.stroke();pen.beginPath();pen.moveTo(x,y);
      });
      sheet.addEventListener('lostpointercapture',()=>{pointer=null;});
      dialog.append(sheet);
      function button(name,action){const b=document.createElement('button');b.type='button';b.textContent=name;b.addEventListener('click',action);dialog.append(b);}
      button(locale==='en'?'Set on desk':locale==='zh-TW'?'放回書案':'放回书案',()=>{
        print.pen.drawImage(sheet,0,0);print.texture.needsUpdate=true;state.ink=true;dialog.close();
      });
      button(locale==='en'?'Clear':'清空',()=>{pen.save();pen.fillStyle='#f3e1bd';pen.fillRect(0,0,512,256);pen.restore();});
      button(locale==='en'?'Cancel':'取消',()=>dialog.close());
      dialog.addEventListener('close',()=>{if(inkDialog===dialog)inkDialog=null;dialog.remove();});
      host.append(dialog);inkDialog=dialog;dialog.showModal();
    }
    function refresh(){
      const offset=locale==='zh-TW'?3:locale==='zh-CN'||!locale?1:5;
      for(const row of controls){
        const id=row[0],b=labels[id];b.hidden=!available.split(' ').includes(id);
        if(b.hidden)continue;
        b.textContent=approach?.kind===id?(locale==='en'?'Cancel':'取消'):row[offset+(state[id]?1:0)];
        if(id in state&&id!=='ink')b.setAttribute('aria-pressed',String(state[id]));
      }
      strip.hidden=!available;
    }
    function adjust(){
      fire.visible=state.fire;meals.visible=state.dinner;
      furniture.color.setHex(state.lights?0xffffff:0x888a93);
      furniture.emissive.setHex(state.lights?0x261808:0);
      joinery.color.copy(furniture.color);
      joinery.emissive.copy(furniture.emissive);
      for(const art of [roundel,books])if(art)art.m.material.color.copy(furniture.color);
      glow.color.setHex(state.lights?0xffffff:0x51494c);
      if(ceilingPaint)ceilingPaint.emissiveIntensity=state.lights?.39:.085;
      paper.emissive.setHex(state.lights?0x9b582d:0x110e0a);
      silkPane.emissive.setHex(state.lights?0x754322:0x090d12);
      privatePane.emissive.setHex(state.lights?0x92502c:0x100e0b);
      entranceSilk.emissive.setHex(state.lights?0x885632:0x110e0b);
      refresh();
    }
    function cancelApproach(){
      if(!approach)return false;
      approach=null;refresh();return true;
    }
    function blockedApproach(){
      cancelApproach();
      options.notify?.(locale==='en'?'The way is blocked. Move a little closer and try again.':
        locale==='zh-TW'?'前方有阻擋，請靠近後再試。':'前方有阻挡，请靠近后再试。');
    }
    // A legal standing point just outside each armrest doubles as the exit.
    const seats=[];
    for(const side of [-1,1])for(const end of [-1,1]){
      const cx=plan.x+9.55+side*1.09,cz=plan.z+6.05+end*1.48;
      seats.push({cx,cz,x:cx+side*1.12,z:cz+end*.14,yaw:end>0?PI:0});
    }
    function diningAt(p){return seats.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<.12);}
    function takeSeat(){
      if(approach)return cancelApproach();
      const p=player.root.position,dist=s=>Math.hypot(s.cx-p.x,s.cz-p.z);
      for(const s of seats.slice().sort((a,b)=>dist(a)-dist(b))){
        if(options.occupied?.(s)||!nav.templeRestFits(s.x,s.z,s.yaw,'sit',nav))continue;
        const dest={x:s.x,z:s.z};
        const route=nav.templeCanTravel(p.x,p.z,s.x,s.z)?[dest]:options.findPath?.(p,dest);
        if(!route?.length)continue;
        approach={kind:'dine',seat:s,route,wait:0,elapsed:0};
        options.onApproachStart?.();refresh();return true;
      }
      blockedApproach();return true;
    }
    // Leave the network capsule at the validated exit. Translate only the drawn pose.
    function showSeat(actor,anchor,action,time,blend=1){
      const o=actor?.root;if(!o)return false;
      const seat=action==='sit'&&diningAt(anchor.position);
      if(!seat){
        if(o.userData.atTable){o.matrixAutoUpdate=true;o.updateMatrix();delete o.userData.atTable;}
        return false;
      }
      actor.loungePose(time,'sit',0,{seatHeight:.61,blend,stoneStool:true});
      const t=blend*blend*(3-2*blend);
      o.userData.atTable=true;o.matrixAutoUpdate=false;o.updateMatrix();
      const dx=(seat.cx-anchor.position.x)*t,dz=(seat.cz-anchor.position.z)*t;
      const yaw=o===anchor?0:anchor.rotation.y;
      o.matrix.elements[12]+=dx*Math.cos(yaw)-dz*Math.sin(yaw);
      o.matrix.elements[14]+=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      o.matrix.elements[13]+=.17*Math.sin(PI*t);
      return true;
    }
    function requestRest(kind){
      if(!player||inkDialog||!available.split(' ').includes(kind))return false;
      if(approach)return true;
      const p=player.root.position,x=p.x-plan.x,z=p.z-plan.z;
      // Face +Z. Shift the feet of a taller figure down the bed so the
      // head still meets the pillow and clears the headboard.
      const extra=Math.max(0,(player.root.userData?.adultHeight||0)-1.80);
      const lying=kind==='lie',target=lying?
        {x:bed.x+(x<bx?-.976:.976),z:bed.z+.05+extra}:
        {x:plan.x+spa.cx,z:plan.z-6.32};
      const route=[];
      function extend(destination){
        const from=route.at(-1)||p;
        if(nav.templeCanTravel(from.x,from.z,destination.x,destination.z)){
          route.push(destination);return true;
        }
        const path=options.findPath?.(from,destination);
        if(!path?.length)return false;
        route.push(...path);
        return true;
      }
      const inPool=x>7.19&&x<12.01&&z<-4.64;
      const onSteps=Math.abs(x-spa.cx)<spa.halfWidth-.35&&z<-2.61;
      if(!nav.templeRestFits(target.x,target.z,0,kind,nav)||
        (!lying&&!inPool&&!onSteps&&!extend({x:plan.x+spa.cx,z:plan.z-2.61}))||
        !extend(target)){
        // Consume an unsuccessful bedside request too. Falling through to
        // the general pose button would leave the player lying on the floor.
        blockedApproach();return true;
      }
      approach={kind,route,wait:0,elapsed:0};
      options.onApproachStart?.();refresh();return true;
    }
    // null returns control to the manual controller. A boolean tells the
    // normal network tick whether this frame contains a legal walking step.
    function stepApproach(dt,clock,manual){
      if(!approach)return null;
      if(manual||!available||!player){cancelApproach();return null;}
      const a=approach,root=player.root,p=root.position;
      dt=Math.max(0,Math.min(dt,.05));
      a.elapsed+=dt;
      if(a.elapsed>12){blockedApproach();return null;}
      const waypoint=a.route[0];
      let facing=a.seat?.yaw??0,moved=false;
      if(waypoint){
        const dx=waypoint.x-p.x,dz=waypoint.z-p.z,distance=Math.hypot(dx,dz);
        const stride=Math.min(distance,nav.PLAYER_MOTION.walkSpeed*dt);
        const nx=stride===distance?waypoint.x:p.x+dx/distance*stride;
        const nz=stride===distance?waypoint.z:p.z+dz/distance*stride;
        if(!nav.templeCanTravel(p.x,p.z,nx,nz)||options.canMove?.(nx,nz)===false){
          a.wait+=dt;
          if(a.wait>(options.isAwaitingMovementAck?.(nx,nz)?5:1.2))blockedApproach();
          player.hideProps?.();player.pose?.(clock,false);return false;
        }
        a.wait=0;
        p.set(nx,nav.templeGroundHeight(nx,nz),nz);
        if(stride===distance)a.route.shift();
        facing=Math.atan2(dx,dz);moved=stride>1e-8;
      }
      const delta=facing-root.rotation.y;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      root.rotation.y+=T.MathUtils.clamp(turn,-dt*9,dt*9);
      player.hideProps?.();player.pose?.(clock,moved);
      if(!waypoint&&Math.abs(turn)<=dt*9+1e-6){
        root.rotation.y=facing;
        cancelApproach();
        if(a.seat){if(options.occupied?.(a.seat)||!options.motion?.('sit'))blockedApproach();return false;}
        if(!nav.templeRestFits(p.x,p.z,0,a.kind,nav)||!options.motion?.(a.kind))blockedApproach();
      }
      return moved;
    }
    function act(id){
      if(!player||!available.split(' ').includes(id)||inkDialog)return false;
      if(id==='dine')return takeSeat();
      if(id==='ink'){drawScroll();return !!inkDialog;}
      if(id==='lie'||id==='sit')return approach?cancelApproach():requestRest(id);
      state[id]=!state[id];adjust();return true;
    }
    for(const [id] of controls){
      const button=document.createElement('button');button.type='button';button.dataset.facility=id;
      button.addEventListener('click',()=>act(id));
      strip.append(button);labels[id]=button;
    }
    function nearby(x,z){
      if(Math.abs(x)>13.84||Math.abs(z)>9.94)return '';
      if(x<-5){
        if(z>0)return print&&Math.abs(x+9.48)<3.31&&Math.abs(z-4.65)<2.84?'ink lights':'lights';
        const edgeDistance=Math.hypot(Math.max(0,Math.abs(x-bx)-bed.hx),Math.max(0,Math.abs(z-bz)-bed.hz));
        return approach?.kind==='lie'||edgeDistance<=1.46?'lie curtains lights':'curtains lights';
      }
      if(x>5){
        if(z>0)return approach?.seat||z>1.5&&x>5.1?'dine dinner lights':'lights';
        return approach?.kind==='sit'||z<-1.98?'sit lights':'lights';
      }
      if(z<-2.64)return screen?'film fire lights':'fire lights';
      return 'lights';
    }
    const level=spa.surface;
    falls.scale.y=1.71-level;falls.position.y=level+falls.scale.y*.5;
    steam.position.y=level+.012;
    let lastFrame=-1,stretch=.11,phase=0;
    const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    function update(dt,time,actor,enabled){
      player=actor;
      const pos=actor.root.position,x=pos.x-plan.x,z=pos.z-plan.z;
      const next=enabled&&Math.abs(pos.y-plan.y)<1.2?nearby(x,z):'';
      const lang=window.TempleI18n?.locale||'zh-CN';
      if(next!==available||lang!==locale){
        if(inkDialog&&!next.includes('ink'))inkDialog.close();
        if(approach&&!next.split(' ').includes(approach.kind))approach=null;
        available=next;locale=lang;refresh();
      }
      rooms.visible=x*x+z*z<44*44;
      if(!rooms.visible)return;
      const step=reduced?1:1-Math.exp(-4.3*dt);
      stretch+=((state.curtains?1:.11)-stretch)*step;
      for(const drape of drapes)drape.scale.z=stretch;
      if(state.fire&&!reduced)fire.scale.y=.98+.079*Math.sin(time*12.6)+.032*Math.sin(time*17.7);
      if(!reduced)steam.position.x=.044*Math.cos(time*1.54);
      if(state.film&&screen){
        phase+=dt*.34;
        if(time-lastFrame>.13&&Math.abs(x)<5.5&&z<6){
          mountain(screen.pen,512,256,phase);screen.texture.needsUpdate=true;lastFrame=time;
        }
      }
    }
    adjust();update(0,0,{root:{position:{x:0,y:0,z:0}}},false);player=null;
    return {root,cameraObstacles,update,act,state,showSeat,diningAt,stepApproach,cancelApproach,
      requestBed:()=>requestRest('lie'),requestSoak:()=>available.split(' ').includes('dine')?takeSeat():requestRest('sit'),get approaching(){return !!approach;}};
  }
  window.TempleVilla={create};
})();
