/* Local stone-table activity geometry. No new server seat lease or rewards. */
(function(){
 'use strict';
 window.TempleStoneChessWorld={create(T,world,coreReady=Promise.resolve()){
  const nav=window.TempleNavigation,scene=world.scene,root=new T.Group();root.name='Wishing tree stone chess table';root.layers.set(1);scene.add(root);
  const height=(x,z)=>nav.templeGroundHeight(x,z),support=(x,z)=>nav.templeStoneHeight(x,z)-.004,table={x:52,z:-12,y:support(52,-12),radius:.72,height:.74};
  const seats=[
   {id:'tree-chess-north',x:52,z:-13.12,modelZ:-13.28,yaw:0,seatHeight:.42,approach:[53.2,-13.12],exit:[53.2,-13.12]},
   {id:'tree-chess-south',x:52,z:-10.88,modelZ:-10.72,yaw:Math.PI,seatHeight:.42,approach:[53.2,-10.88],exit:[53.2,-10.88]}
  ];
  for(const s of seats){s.y=height(s.x,s.z);s.modelY=support(s.x,s.modelZ);s.seatHeight=.42+s.modelY-s.y;s.position=[s.x,s.y,s.z];}
  const state={ready:true,modelReady:false,modelSource:'fallback',error:null,pieces:0,seatCount:2,model:'assets/stone-chess.glb'};
  const interactables=[],objects=new T.Group(),pieces=new T.Group();objects.name='Stone table and two stools';pieces.name='Chinese chess pieces';root.add(objects,pieces);
  let disposed=false,activeSeatId=null;const ownedGeometry=new Set(),ownedMaterials=new Set(),ownedTextures=new Set(),pieceTypes=new Map();
  const own=o=>{o.traverse(n=>{n.layers.set(1);if(n.isMesh){n.castShadow=n.receiveShadow=true;ownedGeometry.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material]){ownedMaterials.add(m);for(const value of Object.values(m))if(value?.isTexture)ownedTextures.add(value);}}});return o;};
  const pale=new T.MeshStandardMaterial({color:0x96998d,roughness:.93}),rim=new T.MeshStandardMaterial({color:0xb4b6a9,roughness:.88});ownedMaterials.add(pale);ownedMaterials.add(rim);
  function cylinder(r1,r2,h,y,material,parent){const g=new T.CylinderGeometry(r1,r2,h,32),m=new T.Mesh(g,material);m.position.y=y;parent.add(m);own(m);return m;}
  function tag(group,seat){group.traverse(o=>{if(o.isMesh){o.userData.stoneChess=true;if(seat)o.userData.chessSeatId=seat.id;interactables.push(o);}});}
  function fallback(){
   const group=new T.Group();group.name='Round stone chess table';group.position.set(table.x,table.y,table.z);objects.add(group);
   cylinder(.72,.70,.10,.69,rim,group);cylinder(.27,.32,.60,.32,pale,group);cylinder(.37,.39,.07,.035,pale,group);tag(group);
   for(const seat of seats){const g=new T.Group();g.name='Round stone stool '+seat.id;g.position.set(seat.x,seat.modelY,seat.modelZ);objects.add(g);cylinder(.33,.31,.06,.39,rim,g);cylinder(.20,.22,.32,.19,pale,g);cylinder(.26,.28,.05,.025,pale,g);tag(g,seat);}
  }
  fallback();
  const playerRadius=nav.templeSceneLayout?.character?.radius??.34;
  function blocks(x,z,ignoreSeatId=null){
   if(disposed||Math.abs(x-table.x)>2.5||Math.abs(z-table.z)>3)return false;
   if(Math.hypot(x-table.x,z-table.z)<table.radius+playerRadius)return true;
   for(const seat of seats)if(seat.id!==ignoreSeatId&&Math.hypot(x-seat.x,z-seat.modelZ)<.33+playerRadius)return true;
   return false;
  }
  const oldStand=nav.templeCanStand,oldTravel=nav.templeCanTravel;
  const stand=(x,z,seatId=null)=>oldStand(x,z,seatId)&&!blocks(x,z,seatId??activeSeatId);
  const travel=(ax,az,bx,bz,seatId=null)=>{
   if(!oldTravel(ax,az,bx,bz,seatId))return false;
   if(Math.max(ax,bx)<table.x-2.5||Math.min(ax,bx)>table.x+2.5||Math.max(az,bz)<table.z-3||Math.min(az,bz)>table.z+3)return true;
   const count=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.1));
   for(let i=0;i<=count;i++)if(blocks(ax+(bx-ax)*i/count,az+(bz-az)*i/count,seatId??activeSeatId))return false;
   return true;
  };
  nav.templeCanStand=stand;nav.templeCanTravel=travel;
  function setActiveSeatId(id){activeSeatId=seats.some(s=>s.id===id)?id:null;return activeSeatId;}
  function update(cameraPosition){if(!disposed&&cameraPosition)root.visible=Math.hypot(cameraPosition.x-table.x,cameraPosition.z-table.z)<80;}
  // The old authority accepts these already valid ground coordinates. Only this
  // client adds furniture collision, with one controlled allowance for its stool.
  function nearest(position,maxDistance=3){if(disposed||!position)return null;let result=null,best=maxDistance;for(const seat of seats){const d=Math.hypot(position.x-seat.x,position.z-seat.z);if(d<=best){best=d;result=seat;}}return result;}
  const glyphs={rK:'帅',rA:'仕',rE:'相',rH:'马',rR:'车',rC:'炮',rP:'兵',bK:'将',bA:'士',bE:'象',bH:'马',bR:'车',bC:'炮',bP:'卒'};
  const disk=new T.CylinderGeometry(.032,.032,.016,20),position=disk.attributes.position,uv=disk.attributes.uv;ownedGeometry.add(disk);
  for(let i=0;i<position.count;i++)if(position.getY(i)>.0079)uv.setXY(i,.5+position.getX(i)/.064,.5-position.getZ(i)/.064);else uv.setXY(i,.02,.02);
  function pieceType(key){
   if(pieceTypes.has(key))return pieceTypes.get(key);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),red=key[0]==='r';
   ctx.fillStyle='#e2c896';ctx.fillRect(0,0,128,128);ctx.strokeStyle=red?'#92372a':'#263e3c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(64,64,56,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(64,64,50,0,Math.PI*2);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 76px "Noto Serif CJK SC", "Songti SC", serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(glyphs[key],64,65);
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;ownedTextures.add(texture);
   const material=new T.MeshStandardMaterial({map:texture,roughness:.78});ownedMaterials.add(material);
   const mesh=new T.InstancedMesh(disk,material,5);mesh.count=0;mesh.name='Stone table chess '+key;mesh.layers.set(1);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;pieces.add(mesh);pieceTypes.set(key,mesh);return mesh;
  }
  const matrix=new T.Matrix4(),point=new T.Vector3(),scale=new T.Vector3(1,1,1),quaternion=new T.Quaternion(),up=new T.Vector3(0,1,0);
  function setBoard(board){
   if(disposed||!Array.isArray(board)||board.length!==90)return false;
   const counts=new Map();for(const mesh of pieceTypes.values())mesh.count=0;let total=0;
   for(let i=0;i<board.length;i++){const key=board[i];if(!glyphs[key])continue;const mesh=pieceType(key),n=counts.get(key)||0;if(n>=5)continue;
    point.set(table.x-.34265625+(i%9)*.0856640625,table.y+.7495,table.z-.401455078125+Math.floor(i/9)*.0892122395833333);
    quaternion.setFromAxisAngle(up,key[0]==='b'?Math.PI:0);matrix.compose(point,quaternion,scale);mesh.setMatrixAt(n,matrix);mesh.count=n+1;counts.set(key,n+1);total++;
   }
   for(const mesh of pieceTypes.values()){mesh.instanceMatrix.needsUpdate=true;mesh.visible=mesh.count>0;mesh.computeBoundingSphere?.();}state.pieces=total;return true;
  }
  function removeResources(group){const gs=new Set(),ms=new Set(),ts=new Set();group.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}}});for(const g of gs){g.dispose();ownedGeometry.delete(g);}for(const m of ms){m.dispose();ownedMaterials.delete(m);}for(const t of ts){t.dispose();ownedTextures.delete(t);}group.clear();}
  const ready=Promise.resolve(coreReady).then(()=>window.TempleGLB.load(state.model)).then(gltf=>{
   if(disposed){removeResources(gltf.scene);return null;}
   const tableModel=gltf.scene.getObjectByName('Table'),north=gltf.scene.getObjectByName('StoolA'),south=gltf.scene.getObjectByName('StoolB');
   if(!tableModel||!north||!south){removeResources(gltf.scene);throw Error('Stone chess model groups are incomplete');}
   removeResources(objects);interactables.length=0;
   for(const [model,seat]of[[tableModel,null],[north,seats[0]],[south,seats[1]]]){model.position.set(seat?.x??table.x,seat?.modelY??table.y,seat?.modelZ??table.z);objects.add(model);own(model);tag(model,seat);}
   state.modelReady=true;state.modelSource='blender';state.error=null;return root;
  }).catch(error=>{if(!disposed)state.error=String(error?.message||error);return null;});
  function dispose(){if(disposed)return;disposed=true;if(nav.templeCanStand===stand)nav.templeCanStand=oldStand;if(nav.templeCanTravel===travel)nav.templeCanTravel=oldTravel;root.removeFromParent();for(const g of ownedGeometry)g.dispose();for(const m of ownedMaterials)m.dispose();for(const t of ownedTextures)t.dispose();ownedGeometry.clear();ownedMaterials.clear();ownedTextures.clear();interactables.length=0;pieceTypes.clear();root.clear();state.ready=false;state.modelReady=false;state.pieces=0;}
  return{root,state,ready,table,seats,interactables,nearest,blocks,setActiveSeatId,setBoard,update,dispose};
 }};
})();
