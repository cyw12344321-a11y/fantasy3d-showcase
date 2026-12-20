// Decorative work within the existing altar volumes. Nothing here changes a
// walking surface, wall, or camera. The model is an interpretation, not a scan.
// The source ranges are triangle intervals in the filtered PTL1 study, never
// triangle numbers in the combined island. Keep the packed fallback until
// the high detail figure and its backing have BOTH finished loading.
(function(){
 'use strict';
 const studies={
 // [face count,begin,end, centre x, base y, centre z, figure height, nimbus y,z,radius]
  15:[85062,36238,40680,-.933,1.227,-.159,2.135,2.909,-.742,.618],
  18:[78214,33506,37948,0,1.86,-3.745,1.869,3.328,-4.255,.571],
  26:[43966,18712,24780,0,.716,-3.242,2.018,2.295,-3.753,.657],
  28:[41092,22310,28378,0,.868,-3.324,2.458,2.826,-3.955,.809],
  // Retain the hands, robes and iconography of the existing teacher.
  39:[41730,15440,16840,0,0,0,0,2.31,-2.917,1]
 };
 const cache=new WeakMap();
 function repousse(T){
  // Turn the raised rim, rolled inner reveals and inset blue field as a single
  // radial surface. No coplanar decal. The rim curves back to a closed shell.
  const points=[],uv=[],index=[],sides=96,TAU=2*Math.PI;
  const profile=[[.001,.012],[.49,.012],[.534,.021],[.552,.035],[.57,.023],
   [.61,.026],[.674,.046],[.701,.037],[.733,.049],[.76,.027],[.802,.012],
   [.879,.025],[.937,.031],[.96,.052],[.976,.054],[.991,.041],[1,.02],
   [.999,-.007],[.966,-.032],[.001,-.032]];
  for(const [j,[r,d]]of profile.entries()){
   for(let i=0;i<sides;i++){
    const a=TAU*i/sides,x=r*Math.cos(a),y=r*Math.sin(a);
    const ridge=j===6?.011*Math.cos(a*32):j===11?.01*Math.cos(a*16):0;
    points.push(x,y,d+ridge);uv.push(.496+.483*x,.503+.483*y);
    if(j===0)continue;
    const b=(j-1)*sides+i,c=(j-1)*sides+(i+1)%sides;
    index.push(b,b+sides,c,c,b+sides,c+sides);
   }
  }
  for(let i=1;i<sides-1;i++){
   const b=sides*(profile.length-1);
   index.push(0,i,i+1,b,b+i+1,b+i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 function studio(T){
  if(!cache.has(T)){
   const request=window.TempleAssets.texture(T,'palace-art/nimbus.webp').then(map=>{
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.flipY=true;
    return {halo:repousse(T),surface:new T.MeshStandardMaterial({map,emissiveMap:map,
     roughness:.46,metalness:.22,emissive:0xffecd2,emissiveIntensity:.3}),
     gold:new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x986633,shininess:47})};
   }).catch(error=>{cache.delete(T);throw error});
   cache.set(T,request);
  }
  return cache.get(T);
 }
 // A flared, elliptical lotus plinth. All petals are curved, solid shells.
 // The incised vein, undercut tip and necklace of beads remain visible in
 // oblique views. Dimensions relative to overall figure height.
 function seat(T,variant){
  const TAU=2*Math.PI,xyz=[],rgb=[],faces=[],color=new T.Color();
  function vertex(x,y,z,c,light=1){
   color.setHex(c);
   rgb.push(color.r*light,color.g*light,color.b*light);xyz.push(x,y,z);
  }
  function sheet(cols,rows,fn){
   let start=xyz.length/3;
   for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
    fn(TAU*j/cols,i/rows,j,i);
    if(!i)continue;
    const a=start+(i-1)*cols+j,b=start+(i-1)*cols+(j+1)%cols;
    faces.push(a,b,a+cols,b,b+cols,a+cols);
   }
  }
  const umber=0x6d2c17,copper=0xc37b34,gold=0xf0b94d,edge=0xffdd89;
  const profile=[[0,0,umber],[.345,0,copper],[.358,.005,gold],[.356,.012,edge],
   [.347,.014,umber],[.345,.019,gold],[.325,.027,copper],[.335,.043,umber],
   [.35,.049,gold],[.356,.053,edge],[.352,.057,copper],[0,.057,copper]];
  sheet(64,profile.length-1,(a,v,j,i)=>{
   const [r,y,c]=profile[i];vertex(r*Math.sin(a),y,.765*r*Math.cos(a),c);
  });
  const count=variant===28?30:26;
  for(let i=0;i<count;i++){
   const theta=TAU*i/count;
   sheet(10,7,(a,v)=>{
    const arc=Math.pow(Math.sin(v*Math.PI),.68);
    const ang=theta+2.87/count*Math.sin(a)*arc;
    const r=.339+arc*(.018+.012*Math.cos(a))+.009*v*v;
    vertex(Math.sin(ang)*r,.014+v*.033,Math.cos(ang)*r*.765,
      v>.86?edge:i%2?gold:0xe6a74a,.67+.35*v+.10*Math.cos(2*a));
   });
   for(let j=0;j<3;j++){
    const phi=theta+TAU*j/(3*count),x=.355*Math.sin(phi),z=.272*Math.cos(phi);
    sheet(7,4,(a,v)=>{
     const r=.0049*Math.sin(v*Math.PI);
     vertex(x+r*Math.sin(a),.009-.005*Math.cos(v*Math.PI),z+r*Math.cos(a),j===0&&i%4===0?0x159788:edge);
    });
   }
  }
  const g=new T.BufferGeometry();
  for(const [key,values]of [['position',xyz],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(values,3));
  g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 // Cast stand behind each repoussé disk. Two feet, collar mouldings
 // and crossbar share one buffer so the mount costs one call per altar.
 function stand(T,center,foot,front,hy,hz,r,id){
  const xyz=[],rgb=[],faces=[],color=new T.Color();
  function box(x,b,z,w,h,d,c){
   const start=xyz.length/3;
   color.setHex(c);
   for(let i=0;i<8;i++){
    xyz.push(x+(i&1?.5:-.5)*w,b+(i&2?h:0),z+(i&4?.5:-.5)*d);
    rgb.push(color.r,color.g,color.b);
   }
   for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]){
    faces.push(start+a,start+b,start+c,start+a,start+c,start+d);
   }
  }
  const z=hz-r*(id===28 ? .038 : .064),heel=r*(id===26||id===28 ? .055 : .13);
  for(const sign of [-1,1]){
   const x=center+sign*.215*r,top=hy+.04*r;
   box(x,foot+.012,z,.078*r,top-foot,.078*r,0x985b27);
   box(x,foot+.022,z-.041*r,.025*r,top-foot-.016,.012*r,0xdca345);
   const reach=Math.max(.135*r,front-z);
   box(x,foot,z+(reach-heel)/2,.17*r,.053*r,reach+heel,0x78411b);
   box(x,foot+.051*r,z,.126*r,.077*r,.126*r,0xc78030);
   for(const y of [foot+.12*r,foot+.19*r,hy-.86*r,hy-.76*r,hy-.19*r])
    box(x,y,z,.105*r,.034*r,.105*r,0xe4ae4c);
  }
  box(center,hy-.133*r,z,.72*r,.115*r,.104*r,0x985b27);
  box(center,hy-.053*r,z-.008*r,.78*r,.037*r,.105*r,0xe3b055);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 // Preserve the 24 attendants' individual postures. Each is measured
 // from the local foot and background disk in the original PTL geometry.
 // Batch the polychrome castings and the inlaid rims separately per room.
 function gallery(T,id,p,group,materials,removed,cupped){
  const rows=id===15?[[44662,1654],[57894,1530]]:id===18?[[37948,1654]]:[];
  if(!rows.length)return;
  const enamel=[],uv=[],inlay=[],v=[],rgb=[],index=[],color=new T.Color();
  const TAU=Math.PI*2;
  function bounds(a,b){
   const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];
   for(let j=a*9;j<b*9;j++){const k=j%3;l[k]=Math.min(l[k],p[j]);h[k]=Math.max(h[k],p[j]);}
   return [(l[0]+h[0])/2,(l[1]+h[1])/2,(l[2]+h[2])/2,h[0]-l[0],h[1]-l[1],h[2]-l[2]];
  }
  function link(dst,b,j,n){
   const a=b+j,c=b+(j+1)%n;
   if(dst===inlay)dst.push(a,a+n,c,c,a+n,c+n);
   else dst.push(a,c,a+n,c,c+n,a+n);
  }
  // Small raised curls and separately tapered fingers. Reuse the same
  // gold buffer for these details, without adding per-figure draw calls.
  function bead(x,y,z,rx,ry,rz,tint,lean=0){
   const base=v.length/3; color.setHex(tint);
   for(let j=0;j<=4;j++){
    const t=Math.PI*(j/4-.5),lift=Math.sin(t),s=Math.cos(t);
    for(let k=0;k<7;k++){
     const a=k*TAU/7;
     v.push(x+rx*s*Math.sin(a)+lean*lift,y+ry*lift,z+rz*s*Math.cos(a));
     const light=.79+.25*lift+.09*Math.cos(a);
     rgb.push(color.r*light,color.g*light,color.b*light);
     if(j)link(index,base+(j-1)*7,k,7);
    }
   }
  }
  // Recover the original shoulder, elbow and wrist axes from the six
  // pairs of facets. Turn a rounded cast along each axis, tapering the
  // raised sleeve at the elbow and leaving all original gestures intact.
  function limb(a,top,draped,w){
   const axis=[0,15].map(off=>{
    const pts=Array.from({length:6},(_,i)=>new T.Vector3().fromArray(p,9*a+18*i+off));
    const center=pts.reduce((v,q)=>v.add(q),new T.Vector3()).multiplyScalar(1/6);
    return [center,center.distanceTo(pts[0])];
   });
   const [[from,r1],[to,r2]]=axis;
   if(Math.min(r1,r2)<w*.025||Math.max(r1,r2)>w*.152||from.distanceTo(to)>w*.56)return;
   removed.push([a,a+24]);
   const dir=to.clone().sub(from).normalize(),u=new T.Vector3(0,0,1).cross(dir).normalize(),side=dir.clone().cross(u);
   const plain=0xe6a44d,deep=0x8d3122,edge=0xf4c75c;
   const rings=top&&draped?
    [[-.30,.03,deep],[-.20,.78,deep],[.01,1.15,0xb54a2d],[.14,1.09,0xa03222],[.24,1.15,0xc84f2f],[.32,1.01,deep],[.58,1.12,0xb4422b],[.72,1.06,deep],[.76,1.13,edge],[.82,1.15,edge],[.84,1.05,deep],[.94,1.09,0xb4422b],[1,.88,deep],[1.14,.06,deep]]:
    [[top?-.29:-.18,.01,plain],[-.13,.78,0xd39139],[0,1.03,plain],[.23,1.045,0xe9a34a],[.5,1.015,plain],[.84,.95,0xd78c3a],[.99,.91,plain],[1.12,.07,plain]];
   const base=v.length/3;
   for(const [i,[t,s,c]]of rings.entries()){
    const center=from.clone().lerp(to,t);
    for(let j=0;j<16;j++){
     const th=TAU*j/16,rad=(r1+(r2-r1)*t)*s*(top&&draped?1+.039*Math.sin(5*th+3*t):1);
     const q=center.clone().addScaledVector(u,rad*Math.cos(th)).addScaledVector(side,rad*Math.sin(th));
     v.push(q.x,q.y,q.z);color.setHex(c);rgb.push(color.r,color.g,color.b);
     if(i)link(index,base+16*(i-1),j,16);
    }
   }
  }
  function details(a,w,stride){
   for(const off of [776,988]){
    limb(a+off,true,off===988,w);limb(a+off+72,false,false,w);
    const [x,y,z,dx,dy,dz]=bounds(a+off+24,a+off+72);
    if(dx>.13*w&&dx<.26*w){
     removed.push([a+off+24,a+off+72]);
     bead(x,y,z,dx*.504,dy*.503,dz*.5,off===988?0x993120:0xe4a148);
    }
   }
   const braid=(stride===1654&&id===18);
   if(braid){
   const [x,y,z,dx,dy,dz]=bounds(a+1286,a+1430);
   if(Math.abs(dx/w-.334)<.02){
   // Cobalt coils wrap the hair mass from the forehead to the nape.
   for(const [j,[ang,num]] of [[-.42,22],[-.14,24],[.13,24],[.40,22],[.67,20],[.94,15],[1.20,9]].entries()){
    const ring=.488*Math.cos(ang),r=.021*w;
    for(let k=0;k<num;k++){
     const t=(k+.5*(j%2))*TAU/num;
     bead(x+dx*ring*Math.sin(t),y+.49*dy*Math.sin(ang),z+dz*ring*Math.cos(t),r,r*1.19,r,((j+k)%3===0?0x234572:0x19365c));
    }
   }
   }}
   for(const off of [872,1084]){
    if(off===1084&&cupped)continue;
    const [u,vv,q,ww,hh,dd]=bounds(a+off,a+off+48);
    if(Math.abs(ww/w-.105)>.012)continue;
    const down=off===872&&stride===1654;
    for(let k=0;k<4;k++){
     const f=k-1.5,t=down?f:-f;
     bead(u+t*ww*.207,vv-hh*.342,q+dd*(.29-.048*f*f),ww*.107,hh*[.295,.343,.319,.246][k],dd*.176,0xe4ac59,ww*.021*t);
    }
    bead(u+(down?1:-1)*ww*.388,vv-hh*.056,q+dd*.254,ww*.138,hh*.25,dd*.188,0xebba63,(down?1:-1)*ww*.106);
   }
  }
  for(const [first,stride]of rows)for(let m=0;m<8;m++){
   const a=first+stride*m,b=a+stride;
   const [x,y,z,w,h,d]=bounds(a,a+140),[cx,cy,cz,diam,dy,dz]=bounds(b-152,b);
   if(Math.abs(cx-x)>.014||Math.abs(diam-dy)>.02||Math.abs(diam/w-.71)>.012||dz>.12)continue;
   const radius=diam*.5;
   details(a,w,stride);
   // Curved gold and lapis filigree on the outer ring; open centre
   // preserves the coloured core of each original halo.
   let base=enamel.length/3;
   for(const [i,[r,depth]] of [[.57,.003],[.63,.008],[.74,.013],[.88,.006],[.955,.016],[.981,.004]].entries()){
    for(let j=0;j<40;j++){
     const t=TAU*j/40,u=r*Math.cos(t),v=r*Math.sin(t);
     enamel.push(cx+u*radius,cy+v*radius,cz+dz/2+depth*w);
     uv.push(.496+.483*u,.503+.483*v);
     if(i)link(inlay,base+40*(i-1),j,40);
    }
   }
   // Fluted gilt lotus over the skirt of the original oval pedestal.
   // The two lobes converge at the tip of each petal.
   const petals=16,n=80;
   base=v.length/3;
   for(const [i,[t,r,c]]of [[.08,.77,0x875122],[.15,.94,0xd79b42],[.23,.98,0xffdd83],[.31,.982,0x8d4618],[.42,1.012,0xbe7b31],[.64,1.012,0xf1ae48],[.78,.96,0xffd681],[.85,.88,0x824314],[.9,.82,0xe19c43]].entries()){
    for(let j=0;j<n;j++){
     const angle=TAU*j/n,flute=.5-.5*Math.cos(petals*angle);
     const leaf=i>=4&&i<=6,tip=i===6?.078*flute:0;
     const size=r+(leaf?.08*flute:0);
     v.push(x+w*.5*size*Math.sin(angle),y+h*(t-.5+tip),z+d*.5*size*Math.cos(angle));
     color.setHex(c);
     const k=leaf?.47+.59*flute:1;rgb.push(color.r*k,color.g*k,color.b*k);
     if(i)link(index,base+n*(i-1),j,n);
    }
   }
  }
  for(const [p,att,key,ix,mat,label]of [[enamel,uv,'uv',inlay,materials.surface,'小像 · 镂花背光'],[v,rgb,'color',index,materials.gold,'小像 · 鎏金莲台']]){
   if(!ix.length)continue;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute(key,new T.Float32BufferAttribute(att,key==='uv'?2:3));
   g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
   const obj=new T.Mesh(g,mat);obj.name=label;group.add(obj);
  }
 }
 async function install(T,obj,id,data){
  const info=studies[id];if(!info||!window.PalaceStatues?.display||!window.TempleAssets?.texture)return false;
  const [total,a,b,x,y,z,h,hy,hz,r]=info;
  const geo=obj.geometry;
  if(data.positions.length!==total*9||!data.groups.some(g=>g.start<=3*a&&g.start+g.count>=3*b))return false;
  let scene=obj;while(scene.parent)scene=scene.parent;
  const [materials,figure]=await Promise.all([studio(T),h?PalaceStatues.display(T,scene,'buddha',h*.945):null]);
  if(!obj.parent||h&&!figure)return false;
  const group=new T.Group();group.name='莲瓣宝相背光 · 陈设推拟';
  const disk=new T.Mesh(materials.halo,materials.surface);disk.name='青金地鎏金卷莲背光';
  disk.position.set(x,hy,hz);disk.scale.setScalar(r);disk.userData.palaceShared=true;group.add(disk);
  const support=new T.Mesh(stand(T,x,h?y:.928,h?z-.13*h:hz+.33,hy,hz,r,id),materials.gold);
  support.name='背光铜托架';group.add(support);
  if(figure){
   window.PalaceStatues?.finishFigure?.(T,figure,id);
   figure.position.set(x,y+.055*h,z);figure.traverse(o=>{o.userData.palaceShared=true;});
   group.add(figure);
   const base=new T.Mesh(seat(T,id),materials.gold);base.name='连珠仰莲台';base.scale.setScalar(h);base.position.set(x,y,z);
   group.add(base);
  }
  const removed=[[a,b],...(obj.userData.miniatureCuts||[]),...(obj.userData.sculptureCuts||[]),...(obj.userData.brocadeCuts||[])];gallery(T,id,data.positions,group,materials,removed,id===18&&!!obj.userData.brocadeCuts);
  group.traverse(o=>o.layers.set(1));
  removed.sort((a,b)=>a[0]-b[0]);
  const keep=new Uint32Array(3*(total-removed.reduce((sum,[l,r])=>sum+r-l,0)));
  let cursor=0,j=0;
  for(const [l,r]of removed){
   if(l<cursor||r>total)return false;
   for(let i=3*cursor;i<3*l;i++)keep[j++]=i;
   cursor=r;
  }
  for(let i=3*cursor;i<3*total;i++)keep[j++]=i;
  geo.setIndex(new T.BufferAttribute(keep,1));obj.add(group);return true;
 }
 window.PalaceIconography={install};
})();
