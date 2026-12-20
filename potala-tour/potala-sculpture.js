// The standalone viewer keeps the complete Blender rooms, including all
// architecture. Resolve the same casts against that space without moving the
// source study, its camera, its measurements or its navigation surfaces.
(function(){
 'use strict';
 const rooms=new Set([5,7,8,9,10,11,12,15,16,17,18,19,20,21,22,23,24,25,26,27,28,36,37,39]);
 async function install(T,mesh,id,study){
  if(!rooms.has(id)||!mesh.parent||mesh.userData.castsInstalled)return false;
  const n=study.positions.length/9,trace={bands:[],triangles:new Uint32Array(n)};
  const data=PalaceFurnishings.filter(study,id,trace);
  // Work offscreen until all exclusions are known. Only addition meshes are
  // transferred, never the second copy of the furnishings.
  const g=new T.BufferGeometry(),obj=new T.Mesh(g,mesh.material);
  new T.Group().add(obj);
  g.setAttribute('position',new T.BufferAttribute(data.positions,3));
  let mini=data;
  if(id===19){
   // Back shelves move independently of the side shelves in the game.
   // Re-read their centres from the full study for this viewer.
   const p=new Float32Array(data.positions.length);
   for(let j=0;j<p.length;j+=9){
    const k=trace.triangles[j/9]*9;
    for(let i=0;i<9;i++)p[j+i]=study.positions[k+i];
   }
   mini={...data,positions:p};
  }
  PalaceMiniatures.install(T,obj,id,mini);
  // Study 20 already contains the full thousand-figure wall.
  if(id!==20)PalaceNiches.install(T,obj,id,data);
  PalaceBrocade.install(T,obj,id,data);
  PalaceMantles.install(T,obj,id,data);
  PalaceSculpture.remove(T,obj,obj.userData.brocadeCuts||obj.userData.mantleCuts);
  await Promise.allSettled([PalaceSculpture.install(T,obj,id,data),PalaceIconography.install(T,obj,id,data)]);
  if(!mesh.parent||mesh.userData.castsInstalled||!g.index||!obj.children.length)return false;
  const visible=new Uint8Array(data.positions.length/9);
  for(let j=0;j<g.index.count;j+=3)visible[g.index.array[j]/3]=1;
  const hidden=new Uint8Array(n);
  let reference=null,removed=0;
  for(const band of trace.bands){
   const {first,end,sx,sz,dx,dy,dz}=band;
   for(let j=first;j<end;j++){
    if(visible[j])continue;
    hidden[trace.triangles[j]]=1;removed++;
    if(id===19)continue;
    if(!reference)reference=band;
    const r=reference;
    if(sx!==r.sx||sz!==r.sz||dx!==r.dx||dy!==r.dy||dz!==r.dz)return false;
   }
  }
  if(!removed)return false;
  const root=new T.Group();
  if(reference){
   const {sx,sz,dx,dy,dz}=reference;
   root.scale.set(1/sx,1,1/sz);root.position.set(-dx/sx,-dy,-dz/sz);
  }
  root.add(...obj.children.slice());root.traverse(o=>o.layers.set(0));
  if(id===18)removed+=PalaceMiniatures.murals(T,root,study,hidden);
  const index=new Uint32Array(3*(n-removed));let k=0;
  for(let i=0;i<n;i++)if(!hidden[i]){index[k++]=3*i;index[k++]=3*i+1;index[k++]=3*i+2;}
  mesh.geometry.setIndex(new T.BufferAttribute(index,1));
  mesh.add(root);mesh.userData.castsInstalled=true;
  return true;
 }
 window.PotalaSculpture=Object.freeze({install});
})();
