// Original Blender castings. The tables in the compressed kit use the local
// space of the walkable room, after filtering. Retain every original face
// until the replacement is decoded, validated and ready to draw.
(function(){
 'use strict';
 const packs=new WeakMap();
 const rooms=new Set([5,7,8,9,10,11,12,15,16,17,18,19,20,21,23,24,25,26,27,28,36,37,39]);
 const palette={gold:[1,1,1],silver:[.73,1.43,6.59],jade:[.033,.86,3.48],blue:[.03,.31,3.8],ochre:[.77,.56,.39]};
 // The older five-spiked crowns consisted of single cones. Each leaf now
 // has a rolled edge, heart-shaped inset and central turquoise or coral.
 // The original crown's centre, zenith, five axes and the topknot are kept.
 function diadem(T,id){
  const pos=[],rgb=[],ix=[],color=new T.Color();
  const edge=0xffdf86,gold=0xe5a443,red=0x9e2d1f,jade=0x178a81,bronze=0x8c411c;
  function ring(n,m,fn){
   const start=pos.length/3;
   for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const [x,h,z,tint]=fn(i*2*Math.PI/n,j/m,j,i);
    pos.push(x,h,z);color.setHex(tint);rgb.push(color.r,color.g,color.b);
    if(!j)continue;
    const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;
    ix.push(a,b,a+n,b,b+n,a+n);
   }
  }
  function stone(a,r,h,w,d,c){
   ring(9,6,(u,v)=>{
    const b=Math.PI*(v-.5),x=w*Math.cos(b)*Math.sin(u),z=r+w*.62*Math.cos(b)*Math.cos(u);
    return [Math.sin(a)*z+Math.cos(a)*x,h+d*Math.sin(b),Math.cos(a)*z-Math.sin(a)*x,c];
   });
  }
  for(const [j,h]of [.065,.076,.091].entries()){
   ring(52,6,(a,t)=>{
    const r=.151+.009*Math.cos(t*Math.PI*2);
    return [r*Math.sin(a),h+.009*Math.sin(t*Math.PI*2),r*Math.cos(a),j===1?bronze:edge];
   });
  }
  for(let i=0;i<36;i++)stone(i*Math.PI/18,.159,.078,.006,.007,i%3===0?jade:gold);
  for(let j=-2;j<=2;j++){
   const a=j*.636,s=Math.sin(a),c=Math.cos(a),H=.142+.064*c;
   const hue=(j+id)%2?jade:red;
   for(let layer=0;layer<3;layer++){
    const frac=[1,.8,.56][layer];
    ring(14,16,(u,t,k,l)=>{
     const shape=.004+Math.pow(Math.sin(t*Math.PI),.65)*(.88+.22*Math.sin(3*Math.PI*t))*(1.33-.89*t);
     const x=frac*.047*shape*Math.sin(u),r=.146+.044*t+.012*layer+.014*shape*Math.cos(u);
     return [s*r+c*x,.075+H*(.084*layer+frac*t),c*r-s*x,
      layer===2?hue:layer===1?bronze:l%3===0?gold:edge];
    });
   }
   stone(a,.193,.147,.016,.021,edge);stone(a,.202,.147,.011,.016,hue);
   stone(a,.190,.075+H,.007,.009,edge);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 async function load(T){
  const res=await window.TempleAssets.fetch('assets/palace-sculpture.bin.gz');
  if(!res.ok)throw Error('Sculpture kit unavailable');
  const bytes=await res.arrayBuffer(),view=new DataView(bytes);
  if(view.getUint32(0)!==0x42534331)throw Error('Unexpected sculpture header');
  const size=view.getUint32(4,true);
  const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,8,size)));
  let offset=8+size;
  const raw=new Map(),geometry=new Map();
  for(const [kind,levels]of Object.entries(spec.meshes)){
   const models=[];
   for(const [nv,nf]of levels){
    const pos=new Int16Array(bytes,offset,3*nv);offset+=6*nv;
    const rgb=new Uint8Array(bytes,offset,4*nv);offset+=4*nv;
    const index=new Uint16Array(bytes,offset,3*nf);offset+=6*nf;
    if(!nv||!nf||index.some(i=>i>=nv))throw Error('Invalid sculpture');
    models.push({pos,rgb,index});
   }
   raw.set(kind,models);
  }
  if(offset!==bytes.byteLength)throw Error('Truncated sculpture');
  // Each material and form is resident once. Camera and room transforms are
  // independent per cast. Culling operates on each head, even in long rows.
  function part(kind,shade,detail){
   const key=kind+'-'+shade+'-'+detail;
   if(geometry.has(key))return geometry.get(key);
   const {pos,rgb,index}=raw.get(kind)[detail],tint=palette[shade];
   const g=new T.BufferGeometry(),P=new Float32Array(pos.length),C=new Float32Array(pos.length);
   for(let j=0;j<P.length;j++){
    const k=4*Math.floor(j/3),c=j%3;
    P[j]=pos[j]/18000;
    C[j]=Math.min(1,(rgb[k+c]/255)**2.2*(rgb[k+3]?tint[c]:1));
   }
   g.setAttribute('position',new T.BufferAttribute(P,3));
   g.setAttribute('color',new T.BufferAttribute(C,3));
   g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals();g.computeBoundingSphere();
   geometry.set(key,g);return g;
  }
  const mat=new T.MeshPhongMaterial({vertexColors:true,specular:0x68462b,shininess:33,emissive:0x0b0502,side:T.DoubleSide});
  return {part,mat,crowns:new Map(),registry:spec.rooms};
 }
 // Intersect with any prior removals (lamps, shelves or central shrines).
 function remove(T,obj,cuts){
  if(!cuts?.length)return;
  const g=obj.geometry,vertices=g.attributes.position.count;
  const skip=new Uint8Array(vertices/3);
  for(const [a,b]of cuts)skip.fill(1,a,b);
  const prev=g.index?.array,count=prev?.length??vertices;
  const keep=new Uint32Array(count);let cursor=0;
  for(let j=0;j<count;j+=3){
   const first=prev?prev[j]:j;
   if(skip[first/3])continue;
   keep[cursor++]=first;keep[cursor++]=first+1;keep[cursor++]=first+2;
  }
  g.setIndex(new T.BufferAttribute(keep.subarray(0,cursor),1));
  // Old polished triangles follow the exact same exclusions. Otherwise the
  // previous nose and lips would reappear when approaching the statue.
  const relief=obj.getObjectByName('造像 · 弧面精修')?.levels[0].object;
  const source=relief?.userData.castSource;
  if(source){
   const ix=relief.geometry.index.array,output=new Uint16Array(ix.length);
   const keptFaces=new Uint32Array(source.length);let j=0;
   for(let i=0;i<source.length;i++)if(!skip[source[i]]){
    keptFaces[j/12]=source[i];
    output.set(ix.subarray(i*12,i*12+12),j);j+=12;
   }
   relief.geometry.setIndex(new T.BufferAttribute(output.subarray(0,j),1));
   relief.userData.castSource=keptFaces.subarray(0,j/12);
  }
 }
 async function install(T,obj,id,data){
  if(!rooms.has(id)||obj.userData.sculptureCuts||!window.TempleAssets?.fetch)return false;
  if(!packs.has(T))packs.set(T,load(T).catch(e=>{packs.delete(T);throw e;}));
  const {registry,part,mat,crowns}=await packs.get(T);
  const spec=registry[id];
  if(!spec||!obj.parent||obj.userData.sculptureCuts||spec[0]*9!==data.positions.length)return false;
  const group=new T.Group(),cuts=[];
  group.name='布达拉宫 · 敷彩造像';
  for(const [kind,shade,x,y,z,sx,sy,sz,yaw,intervals] of spec[1]){
   if(!(sx>0&&sy>0&&sz>0&&[x,y,z,yaw].every(Number.isFinite)))return false;
   const [a,b]=intervals[0],point=new T.Vector3();
   const head=new T.LOD();head.position.set(x,y,z);
   const bounds=new T.Box3();
   for(let i=a*9;i<b*9;i+=3)bounds.expandByPoint(point.fromArray(data.positions,i));
   if(bounds.getCenter(point).distanceTo(head.position)>.23*sy||
      Math.abs(bounds.max.y-bounds.min.y-sy*2.2)>.0002)return false;
   for(const [start,end]of intervals){
    if(start<0||start>=end||end>spec[0])return false;
    cuts.push([start,end]);
   }
   head.name='造像 · '+a;
   head.rotation.y=yaw;
   for(let j=0;j<2;j++){
    const m=new T.Mesh(part(kind,shade,j),mat);
    m.userData.palaceShared=true;m.scale.set(sx,sy,sz);m.visible=!j;
    head.addLevel(m,j?Math.min(8,Math.max(1.55,sy*25)):0,.13);
   }
   if(id===26||id===27||id===28){
    const first=a+1336;
    const crownBase=new T.Box3();
    for(let k=9*first;k<9*(first+280);k+=3)crownBase.expandByPoint(point.fromArray(data.positions,k));
    const scale=sy*2.2/.294;
    if(Math.abs(crownBase.max.y-y-.297*scale)<.012){
     if(!crowns.has(id))crowns.set(id,diadem(T,id));
     const top=new T.Mesh(crowns.get(id),mat);top.name='五叶宝冠 · 鎏金嵌彩';
     top.position.copy(head.position);top.rotation.y=yaw;top.scale.setScalar(scale);
     top.userData.palaceShared=true;group.add(top);cuts.push([first,first+280]);
    }
   }
   group.add(head);
  }
  group.traverse(o=>o.layers.set(1));
  remove(T,obj,cuts);
  obj.add(group);obj.userData.sculptureCuts=cuts;obj.userData.sculptureCount=spec[1].length;
  return true;
 }
 window.PalaceSculpture=Object.freeze({install,remove});
})();
