// Original interpretive decoration, fitted to the retained PTL altar fronts.
// Metres in each study. No new floor footprint, collision or title changes.
(function(root){
 'use strict';
 // [centre X, full width, centre Y, height, walkable front Z, gallery front Z]
 const rows={
  15:[[-9,-5.7,-2.88,0,2.88,5.7,9,11.5].map(x=>[x,2.028,.848,.099,1.129,1.129]),0x732b21],
  18:[[-2.726,2.726].map(x=>[x,1.986,.770,.099,-1.076,-1.076]),0x233f64],
  26:[[[0,2.865,.706,.076,-1.826,-.776]],0x7e2932],
  28:[[[0,2.160,.734,.079,-1.989,-1.639],...[-7.021,-4.859,4.859,7.021].map(x=>[x,1.961,.8465,.091,-2.775,-2.425])],0x27534d],
 };
 const eps=.003;
 function faces(data,id,walk){
  if(!rows[id])return [];
  const [expected]=rows[id],found=new Map(),p=data.positions,n=data.normals;
  for(const group of data.groups){
   if(!/(供台|供灯|贡案|仪仗)/.test(group.name))continue;
   const end=(group.start+group.count)*3;
   for(let i=group.start*3;i<end;i+=9){
    if(n[i+2]<.995||Math.abs(p[i+2]-p[i+5])>.0001||Math.abs(p[i+2]-p[i+8])>.0001)continue;
    const l=Math.min(p[i],p[i+3],p[i+6]),r=Math.max(p[i],p[i+3],p[i+6]);
    const b=Math.min(p[i+1],p[i+4],p[i+7]),t=Math.max(p[i+1],p[i+4],p[i+7]),z=p[i+2];
    const key=expected.findIndex(([x,w,y,h,wz,gz])=>Math.abs((l+r)/2-x)<eps&&Math.abs(r-l-w)<eps&&
     Math.abs((b+t)/2-y)<eps&&Math.abs(t-b-h)<eps&&Math.abs(z-(walk?wz:gz))<eps);
    if(key<0)continue;
    const entry=found.get(key)||{x:(l+r)/2,y:(b+t)/2,z,w:r-l,h:t-b,mask:0};
    // Both complementary triangle halves must exist before adding an inlay.
    const corners=[0,3,6].map(k=>(p[i+k]>entry.x?1:0)+(p[i+k+1]>entry.y?2:0));
    if(new Set(corners).size!==3)continue;
    const missing=6-corners.reduce((a,b)=>a+b,0);
    entry.mask|=1<<missing;
    found.set(key,entry);
   }
  }
  return [...found.values()].filter(a=>a.mask===6||a.mask===9);
 }
 // The 9.2 cm relief occupies only the flat centre of each existing red
 // diamond on the P18 side tables. Rays require that face in the active mesh.
 async function installDeer(T,owner,panels,data){
  const support=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(data.positions,3));
  const Face=new T.MeshBasicMaterial({side:T.DoubleSide}), backing=new T.Mesh(support,Face);
  const ray=new T.Raycaster(),down=new T.Vector3(0,0,-1);
  const size=.092,y=.4095,front=-1.010;
  const targets=panels.filter(({x})=>{
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    ray.set(new T.Vector3(x+size*.5*Math.cos(a),y+size*.5*Math.sin(a),front+.012),down);
    if(Math.abs((ray.intersectObject(backing,false)[0]?.point.z??0)-front)>.002)return false;
   }
   return true;
  });
  support.dispose();Face.dispose();
  if(targets.length!==2||!owner.parent)return 0;
  const res=await window.TempleAssets.fetch('assets/tibetan-deer-relief.json');
  if(!res.ok||!owner.parent)return 0;
  const {p,i}=await res.json();
  if(!owner.parent||!Array.isArray(p)||!Array.isArray(i)||p.length>35000||i.length>24000||
   p.length%3||i.length%3||!p.every(Number.isFinite)||
   !i.every(v=>Number.isInteger(v)&&v>=0&&v<p.length/3))return 0;
  const g=new T.BufferGeometry();
  for(let j=0;j<p.length;j+=3){p[j]*=size;p[j+1]*=size;p[j+2]=.0006+.0018*p[j+2];}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);
  g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshPhongMaterial({color:0xcfa05b,shininess:24,emissive:0x34200b});
  for(const {x} of targets){
   const relief=new T.Mesh(g,mat);
   relief.name='药王殿 · 双鹿听法描金浮雕';
   relief.position.set(x,y,front);
   relief.layers.mask=owner.layers.mask;owner.add(relief);
  }
  g.addEventListener('dispose',()=>mat.dispose());
  return targets.length;
 }
 function install(T,owner,id,data,walk=true){
  const panels=faces(data,id,walk);
  if(!panels.length)return null;
  const p=[],c=[],idx=[],rgb=new T.Color();
  function polygon(points,z,color){
   const start=p.length/3;rgb.setHex(color);
   const centre=points.reduce(([x,y],[a,b])=>[x+a/points.length,y+b/points.length],[0,0]);
   for(const [x,y] of [centre,...points]){p.push(x,y,z);c.push(rgb.r,rgb.g,rgb.b);}
   for(let i=0;i<points.length;i++)idx.push(start,start+1+i,start+1+(i+1)%points.length);
  }
  function rect(x,y,w,h,z,col){
   polygon([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z,col);
  }
  const gold=0xc89955,light=0xf0c883,dark=0x593524;
  for(const {x,y,z,w,h} of panels){
   const span=w-.085, high=h*.74,base=z+.0007;
   rect(x,y,span,high,base,dark);
   rect(x,y,span-.014,high-.012,base+.00032,rows[id][1]);
   for(const d of [-1,1])rect(x,y+d*(high/2-.004),span-.021,.004,base+.00054,gold);
   const count=Math.max(7,2*Math.floor(span/.36)+1),pitch=(span-.096)/count;
   for(let j=-(count-1)/2;j<=(count-1)/2;j++){
    const u=x+j*pitch,s=h*(j===0?.35:.23);
    const points=(r,a)=>Array.from({length:8},(_,k)=>{
     const theta=a+k*Math.PI/4,rad=r*(k%2?.49:1);
     return [u+Math.cos(theta)*rad*1.11,y+Math.sin(theta)*rad];
    });
    polygon(points(s,Math.PI/2),base+.00066,j===0?light:gold);
    polygon(points(s*.47,Math.PI/2),base+.00089,j===0?rows[id][1]:dark);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x3c2c1a,emissive:0x0b0704});
  const inlay=new T.Mesh(g,mat);
  inlay.name='供台 · 漆地描金花饰';
  inlay.layers.mask=owner.layers.mask;
  g.addEventListener('dispose',()=>mat.dispose());
  owner.add(inlay);
  if(id===18&&root.TempleAssets?.fetch)inlay.userData.deerReady=Promise.resolve().then(()=>installDeer(T,owner,panels,data)).catch(()=>0);
  return inlay;
 }
 root.PalaceAltars=Object.freeze({faces,install});
})(typeof window==='undefined'?globalThis:window);
