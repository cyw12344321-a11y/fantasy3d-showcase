/* Shared island vehicles. Local and remote riders use the same chair, step cycle,
   carrier transforms and seat. Movement still goes through the room's ground checks. */
(function(){
 'use strict';
 const berth={x:-7.4,z:23.9,yaw:-.11},asset='assets/palanquin.glb';
 const carriers=['BearerFL','BearerFR','BearerRL','BearerRR','GuideSign','GuideGong'];
 // Positive local Z is the direction of travel. The sign leads, the gong
 // follows single file, and a walkable aisle separates them from the poles.
 const poleEnd=1.708,gongZ=2.72,signZ=4.02,aisle=2.06;
 const frontReach=signZ+.37;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
 const approach=(v,target,inc)=>v+clamp(target-v,-inc,inc);
 const strings={
  'zh-CN':['上轿','落轿','起轿','前后移动，左右转向，按 E 落轿','请移到两侧有空地的位置再下轿','正在上轿','正在落轿','轿队载入中','殿外左侧可乘轿，右侧可骑摩托'],
  'zh-TW':['上轎','落轎','起轎','前後移動，左右轉向，按 E 落轎','請移到兩側有空地的位置再下轎','正在上轎','正在落轎','轎隊載入中','殿外左側可乘轎，右側可騎摩托車'],
  en:['Board','Step out','Setting off','Move forward or back and steer. Press E to step out.','Find an open space to step out.','Boarding','Stepping out','Loading bearers','Sedan chair to the left of the entrance, scooter to the right'],
  ja:['輿に乗る','降りる','出発','前後に移動、左右に旋回。Eで降りる','広い場所で降りてください','乗り込み中','降りています','読み込み中','正殿の外に輿とスクーターがあります'],
  ko:['가마 타기','내리기','출발','앞뒤 이동, 좌우 회전, E로 내리기','넓은 곳에서 내리세요','탑승 중','내리는 중','불러오는 중','법당 밖 왼쪽에는 가마, 오른쪽에는 스쿠터가 있어요']
 };
 const say=k=>(strings[window.TempleI18n?.locale]||strings['zh-CN'])[k];
 const prompts={
  'zh-CN':['推摇杆行进、转向，点「落轿」下轿','重新载入轿队','请先走到轿子旁的空处'],
  'zh-TW':['推搖桿行進、轉向，點「落轎」下轎','重新載入轎隊','請先走到轎子旁的空處'],
  en:['Use the stick to move and steer. Tap Step out to leave.','Retry loading','Move to an open spot beside the sedan chair.'],
  ja:['スティックで移動と旋回。「降りる」をタップします','再読み込み','輿の横の広い場所に移動してください'],
  ko:['스틱으로 이동하고 방향을 바꾸세요. 내리려면 내리기를 누르세요.','다시 불러오기','가마 옆 빈 곳으로 이동하세요']
 };
 const prompt=k=>(prompts[window.TempleI18n?.locale]||prompts['zh-CN'])[k];
 const worldAt=(p,yaw,x,z)=>[p.x+Math.cos(yaw)*x+Math.sin(yaw)*z,p.z-Math.sin(yaw)*x+Math.cos(yaw)*z];
 function local(p,yaw,x,z){const a=x-p.x,b=z-p.z,c=Math.cos(yaw),s=Math.sin(yaw);return [a*c-b*s,a*s+b*c]}
 // A short, damped brass impact. No separate AudioContext, music or looping sample.
 function strike(bus,level){
  const c=bus?.context;if(!c||!bus.master||c.state!=='running'||bus.muted||level<=.001)return;
  const t=c.currentTime;
  for(const [hz,weight,decay] of [[184,.058,1.72],[273,.034,1.34],[423,.027,1.16],[681,.016,.86],[1083,.013,.34],[1650,.008,.14],[2563,.007,.056]]){
   const osc=c.createOscillator(),g=c.createGain();
   osc.frequency.setValueAtTime(hz*1.036,t);osc.frequency.exponentialRampToValueAtTime(hz,t+.16);
   g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(weight*level,t+.008);g.gain.exponentialRampToValueAtTime(.00001,t+decay);
   osc.connect(g);g.connect(bus.master);osc.onended=()=>{osc.disconnect();g.disconnect()};osc.start(t);osc.stop(t+decay+.02);
  }
 }
 // Build four shared displacements per unique mesh. Both feet plant in
 // opposition. The upper coat, arms, shoulder and pole stay in one frame.
 function prepare(T,scene){
  for(const name of ['Frame','Cabin','CurtainL','CurtainR','GongMallet',...carriers]){
   if(!scene?.getObjectByName(name))throw Error('Missing chair node '+name);
  }
  // Preserve hand sockets, shafts and cushion exactly while adding overhead
  // clearance at both side doors for the monk's crown on entry.
  const seen=new Set();
  for(const name of ['Frame','Cabin']){
   scene.getObjectByName(name).traverse(m=>{
    if(!m.isMesh||seen.has(m.geometry))return;
    const g=m.geometry,p=g.attributes.position;
    for(let j=0;j<p.count;j++){
     const y=p.getY(j);p.setY(j,y+.23*clamp((y-.95)/.94,0,1));
    }
    p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();seen.add(g);
   });
  }
  for(const name of ['CurtainL','CurtainR']){
   const panel=scene.getObjectByName(name);panel.position.y=2.197;panel.scale.y=1.21356;
  }
  for(const name of carriers){
   // All six named bodies are meshes. The mallet's two children use a
   // hand-relative coordinate system, so never apply a leg pose to them.
   const root=scene.getObjectByName(name),guide=name.startsWith('Guide');
   if(guide)root.position.set(0,root.position.y,name==='GuideSign'?signZ:gongZ);
   const g=root.geometry;if(!g?.attributes.position)throw Error('Missing chair mesh '+name);
   if(seen.has(g))continue;
   const pos=g.attributes.position;
   seen.add(g);
   const a=new Float32Array(pos.count*3),b=new Float32Array(a.length),c=new Float32Array(a.length),d=new Float32Array(a.length);
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    // The lower edge of the bronze gong shares the herald's mesh.
    if(y>.47||name==='GuideGong'&&pos.getZ(i)>.197&&x>.13)continue;
    const side=clamp(x/.064,-1,1),w=1-smooth((y-.11)/(guide ? .25 : .36)),u=i*3;
    a[u+2]=.19*side*w;d[u]=.068*side*w;
    b[u+1]=.5*(1+side)*w;c[u+1]=.5*(1-side)*w;
   }
   g.morphTargetsRelative=true;g.morphAttributes.position=[a,b,c,d].map(data=>new T.BufferAttribute(data,3));
  }
  scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  return scene;
 }
 // The CPU renderer normally evaluates only skeletal meshes. Supply it
 // the same four relative shapes without making another GLB per rider.
 const shapes=new WeakMap();
 function projectedFeet(T,m){
  const g=m.geometry,{position:p}=g.attributes;
  let proxy=null,prev=null;
  m.userData.canvasProxy=()=>{
   const f=m.morphTargetInfluences;
   if(!f.some(Boolean))return;
   if(prev&&f.every((n,i)=>n===prev[i]))return proxy;
   if(!proxy){
    if(!shapes.has(g)){
     const rest=new Float32Array(p.count*3),moving=[],d=g.morphAttributes.position;
     for(let i=0;i<p.count;i++){
      const u=i*3;rest[u]=p.getX(i);rest[u+1]=p.getY(i);rest[u+2]=p.getZ(i);
      if(d[1].array[u+1]||d[2].array[u+1])moving.push(u);
     }
     shapes.set(g,{rest,moving});
    }
    const position=new T.BufferAttribute(shapes.get(g).rest.slice(),3);
    proxy={geometry:{source:g,attributes:{...g.attributes,position},index:g.index,drawRange:g.drawRange}};
   }
   const next=proxy.geometry.attributes.position,a=next.array;
   const {rest,moving}=shapes.get(g),[fore,left,right,lateral]=g.morphAttributes.position;
   for(const u of moving){
    a[u]=rest[u]+lateral.array[u]*f[3];
    a[u+1]=rest[u+1]+left.array[u+1]*f[1]+right.array[u+1]*f[2];
    a[u+2]=rest[u+2]+fore.array[u+2]*f[0];
   }
   next.needsUpdate=true;prev=f.slice();return proxy;
  };
 }
 // One small instanced draw grounds the cabin and six pairs of shoes even
 // when real-time sun shadows are disabled on lower-powered devices.
 const contactAssets=new WeakMap();
 function contactShadows(T,base,rig,people){
  if(!contactAssets.has(T)){
   const pixels=new Uint8Array(64*64*4).fill(255);
   for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const q=Math.max(0,1-((x-31.5)**2+(y-31.5)**2)/1024);
    pixels[4*(y*64+x)+3]=Math.round(255*q*q);
   }
   const map=new T.DataTexture(pixels,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true;
   const material=new T.MeshBasicMaterial({map,color:0x231512,transparent:true,opacity:.34,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
   contactAssets.set(T,{material,geometry:new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)});
  }
  const {material,geometry}=contactAssets.get(T);
  const mesh=new T.InstancedMesh(geometry,material,people.length+1);
  mesh.name='Palanquin contact shadows';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,0,1.2),3.9);base.add(mesh);
  const matrix=new T.Matrix4(),scale=new T.Vector3();
  mesh.userData.groundShadows=true;
  function update(){
   for(let i=0;i<mesh.count;i++){
    const person=people[i],r=person ? .46 : 1.05;
    matrix.makeRotationFromEuler(rig.rotation).scale(scale.set(r,1,r));
    matrix.setPosition(person?.home.x||0,(person?.floor||0)+.014,person?.home.z||0);
    mesh.setMatrixAt(i,matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
  update();
  return {mesh,update};
 }
 function team(T,scene,template){
  const base=new T.Group(),rig=template.clone(true);base.name='Palanquin procession';base.add(rig);scene.add(base);
  const people=carriers.map((name,i)=>{
   const node=rig.getObjectByName(name);
   node.updateMorphTargets();projectedFeet(T,node);
   return {node,home:node.position.clone(),phase:[0,Math.PI,Math.PI,0,.75,Math.PI+.75][i],fore:0,lateral:0,swing:0};
  });
  const stick=rig.getObjectByName('GongMallet'),rest=stick.rotation.y;
  const curtains=[rig.getObjectByName("CurtainL"),rig.getObjectByName("CurtainR")];
  const shadows=contactShadows(T,base,rig,people);
  return {base,rig,people,stick,rest,curtains,shadows,cycle:0,swing:0,step:0,stamp:-10,roll:0,grade:0};
 }
 function create(T,o){
  const {player,scene,nav,toast,onMode}=o;
  const floor=(x,z,up=false)=>nav.templeGroundHeight(x,z,up,true);
  const load=o.load||((path)=>window.TempleGLB.load(path));
  const bike=window.TempleMotorcycle.create(T,o),p=player.root.position;
  const state={stage:'parked',heading:berth.yaw,speed:0,ready:false,steer:0,distance:0};
  let template=null,parade=null,task=null,retryAt=0,attempts=0,exit=false,transition=null,operating=false;
  let lastGong=-10,notice=false,doorSide=1,chairOccupied=false,bikeOccupied=false;
  const pos=new T.Vector3(berth.x,floor(berth.x,berth.z),berth.z);
  const active=()=>state.stage!=='parked',ready=()=>!!parade;
  function nearChair(){
   if(chairOccupied||!!p.upper!==!!pos.upper||Math.abs(p.y-pos.y)>=.75)return false;
   const [x,z]=local(pos,state.heading,p.x,p.z);
   // Allow an approach from outside the two heralds as well as both doors.
   return Math.hypot(x,z)<2.44||z<signZ+1.03&&Math.hypot(x,z-clamp(z,gongZ,signZ))<1.62;
  }
  const bikeNear=()=>!bikeOccupied&&bike.near()&&(!nearChair()||!ready()||bike.root.position.distanceToSquared(p)<p.distanceToSquared(pos));
  function ensure(){
   if(template||task||performance.now()<retryAt)return task;
   attempts++;state.error=null;
   task=Promise.resolve().then(()=>load(asset)).then(({scene:raw})=>{
    const model=prepare(T,raw);
    parade=team(T,scene,model);template=model;state.ready=true;
    parade.base.position.copy(pos);parade.base.rotation.y=state.heading;
   }).catch(e=>{state.error=String(e?.message||e);retryAt=performance.now()+Math.min(120000,5000*2**Math.min(5,attempts-1));console.warn('Palanquin model',e)})
    .finally(()=>{task=null});
   return task;
  }
  function gong(level,time){
   if(time-lastGong<.50||o.canSound?.()===false)return;
   lastGong=time;strike(o.audio?.(),level);
  }
  function animate(a,where,angle,dt,time,meters,turn,volume,upper,localPlayer){
   const {rig,base}=a;
   base.position.copy(where);base.rotation.y=angle;
   const travel=Math.hypot(meters,turn*1.4);
   const pace=Math.min(1,travel/Math.max(.001,dt)*.95);
   a.swing=approach(a.swing,pace,dt*6);
   a.step=wrap(a.step+travel*Math.PI/.46);
   const step=a.step,w=a.swing;
   const bump=.013*w*(1-Math.cos(2*step)),sway=.011*w*Math.sin(step);
   const height=(dx,dz)=>{const [x,z]=worldAt(where,angle,dx,dz);const h=floor(x,z,upper);return Number.isFinite(h)?h-where.y:0};
   const sample=localPlayer||time-a.stamp>.10;
   if(sample){
    a.stamp=time;
    const front=height(0,1.06),back=height(0,-1.06);
    a.grade=clamp(Math.atan2(back-front,2.12),-.47,.47);a.roll=clamp(Math.atan2(height(.94,0)-height(-.94,0),1.88),-.28,.28);
    for(const person of a.people)person.floor=height(person.home.x,person.home.z);
   }
   rig.rotation.x=approach(rig.rotation.x,a.grade,dt*2.5);rig.rotation.z=approach(rig.rotation.z,a.roll+sway,dt*2.3);
   rig.position.y=bump;
   if(sample)a.shadows.update();
   const sx=Math.sin(rig.rotation.x),cx=Math.cos(rig.rotation.x),sz=Math.sin(rig.rotation.z),cz=Math.cos(rig.rotation.z);
   for(const [i,person] of a.people.entries()){
    // Each bearer walks a different arc on a turn. The fore/aft sign
    // reverses on backing up. The right hand pair use mirrored meshes.
    const {node,home}=person,forward=meters-turn*home.x,side=turn*home.z;
    const distance=Math.hypot(forward,side);
    person.swing=approach(person.swing,Math.min(1,distance/Math.max(.001,dt)*1.35),dt*8);
    if(distance>1e-6){
     const rate=person.swing<.2?2:dt*13;
     person.fore=approach(person.fore,forward/distance,rate);
     person.lateral=approach(person.lateral,side/distance,rate);
     person.phase=wrap(person.phase+distance*Math.PI/.46);
    }
    const t=person.phase,cross=Math.sin(t),stride=Math.asin(.97*Math.cos(t))/1.325*person.swing;
    const dy=((person.floor||0)+sx*home.z-cx*sz*home.x-bump)/(cx*cz);
    const hop=.017*person.swing*Math.sin(t*2);
    if(i>=4){node.position.y=home.y+dy+hop;node.rotation.z=.034*person.swing*cross;node.rotation.x=-rig.rotation.x*.76;}
    const f=node.morphTargetInfluences,baseY=i<4?clamp(dy,-.19,.19):-hop;
    f[0]=stride*person.fore;f[3]=stride*person.lateral*node.scale.x;
    f[1]=baseY+.092*Math.max(0,-cross)*person.swing;
    f[2]=baseY+.092*Math.max(0,cross)*person.swing;
   }
   const prev=a.cycle;
   if(pace>.05)a.cycle=(a.cycle+dt*(.48+.23*pace))%1;
   const beat=a.cycle;
   const arc=beat<.47?smooth(beat/.47):beat<.61?1-smooth((beat-.47)/.14):smooth((beat-.61)/.39)*.25;
   a.stick.rotation.y= a.rest+w*(.1184-.5184*arc);
   if(prev<.61&&beat>=.61&&volume>.01)gong(volume,time);
   return bump;
  }
  // The parked collision follows the last real location. Permit walking away
  // if a resumed player was already inside an unloaded object.
  function clearance(a,b){
   let d=Math.hypot(Math.max(0,Math.abs(a)-.63),Math.max(0,Math.abs(b)-.58))-.26;
   for(const {home} of parade.people)d=Math.min(d,Math.hypot(a-home.x,b-home.z)-.57);
   return Math.min(d,Math.hypot(Math.abs(a)-.73,b-clamp(b,-poleEnd,poleEnd))-.285);
  }
  function blocks(x,z,up){
   const bikeRoot=bike.root;
   if(operating!=='scooter'&&!bikeOccupied&&!bike.active()&&bikeRoot&&!!up===!!bikeRoot.position.upper&&Math.abs(x-bikeRoot.position.x)<1.65&&Math.abs(z-bikeRoot.position.z)<1.65&&bike.model()){
    const distance=(x,z)=>{const [a,b]=local(bikeRoot.position,bikeRoot.rotation.y,x,z);return Math.hypot(a,b-clamp(b,-.37,.90))};
    const d=distance(x,z);if(d<.53&&d<=distance(p.x,p.z)+1e-7)return true;
   }
   if(operating!=='palanquin'&&!chairOccupied&&!active()&&parade&&!!up===!!pos.upper&&Math.abs(x-pos.x)<signZ+.6&&Math.abs(z-pos.z)<signZ+.6){
    const distance=(x,z)=>clearance(...local(pos,state.heading,x,z));
    const d=distance(x,z);if(d<0&&d<=distance(p.x,p.z)+1e-7)return true;
   }
   return false;
  }
  const contacts=[[0,poleEnd],[0,-poleEnd],[0,gongZ],[0,signZ],[0,frontReach]];
  for(const side of [-1,1]){
   contacts.push([side*1.18,0],[side*.4,gongZ+.12],[side*.4,signZ+.12]);
   for(const end of [-1,1])contacts.push([side*.94,end*1.06],[side*.73,end*poleEnd]);
  }
  function footprint(x,z,angle,parked=false){
   if(o.blocked(x,z,!parked))return false;
   const up=!!pos.upper,h=floor(x,z,up);
   if(!Number.isFinite(h))return false;
   for(const [dx,dz] of contacts){
    const [u,v]=worldAt({x,z},angle,dx,dz);
    // Sweep each contact from its own last location. Rechecking the full
    // distance from the seat to every foot on every frame was expensive
    // and missed the outer edge of the arc during a tight turn.
    const [oldX,oldZ]=worldAt(pos,state.heading,dx,dz);
    const ground=floor(u,v,up);
    if(!Number.isFinite(ground)||Math.abs(ground-h)>.23+.36*Math.abs(dz)||parked&&blocks(u,v,up)||
       o.blocked(u,v,!parked,null,false,up,{x:oldX,z:oldZ}))return false;
   }
   return true;
  }
  function waypoint(a,b){
   const [x,z]=worldAt(pos,state.heading,a,b);return {a,b,x,z};
  }
  // Only the last step through the open curtain can cross the chair.
  // Probe map obstacles independently of the current movement receipt.
  function aroundChair(from,to){
   const dx=to.a-from.a,dz=to.b-from.b,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.04));
   let previous=clearance(from.a,from.b);
   for(let k=1;k<=n;k++){
    const d=clearance(from.a+dx*k/n,from.b+dz*k/n);
    if(d<0&&(d<=previous||k===n))return false;
    previous=d;
   }
   return true;
  }
  function clearWalk(from,to){
   if(!nav.templeCanTravel(from.x,from.z,to.x,to.z,null,!!pos.upper))return false;
   const n=Math.max(1,Math.ceil(Math.hypot(to.a-from.a,to.b-from.b)/.20));
   for(let k=1;k<=n;k++){
    const u=k/n;
    const x=from.x+(to.x-from.x)*u,z=from.z+(to.z-from.z)*u;
    if(blocks(x,z,pos.upper)||o.blocked(x,z,false,null,false,!!pos.upper))return false;
   }
   return true;
  }
  function door(side){
   for(const offset of [0,.23,-.23]){
    const q=waypoint(side*1.55,offset);
    if(Math.abs(floor(q.x,q.z,pos.upper)-pos.y)<.22&&clearWalk(waypoint(0,0),q))return {...q,side};
   }
  }
  function route(start,side,checkAll=false){
   if(aroundChair(start,side)&&clearWalk(start,side))return [side];
   // Shortest clear path around the pole caps, the four carriers and the
   // two heralds. Computed only on interaction, never in the movement loop.
   const nodes=[start,side];
   for(const z of [-aisle,aisle,(signZ+gongZ)/2,signZ+.76]){
    for(const x of [0,1.62,-1.62])nodes.push(waypoint(x,z));
   }
   const cost=nodes.map(()=>Infinity),prev=[],seen=new Set();
   cost[0]=0;
   while(true){
    let i=-1;
    for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j;
    if(i<0)return;
    if(i===1){
     const path=[];for(;i;i=prev[i])path.unshift(nodes[i]);
     // Run the expensive world checks only on the chosen route. If an
     // obstacle rules it out, consider alternatives with all checks on.
     if(!checkAll&&path.some((q,j)=>!clearWalk(j?path[j-1]:start,q)))return route(start,side,true);
     return path;
    }
    seen.add(i);
    const a=nodes[i];
    for(let j=1;j<nodes.length;j++){
     if(seen.has(j))continue;
     const b=nodes[j],length=cost[i]+Math.hypot(a.a-b.a,a.b-b.b);
     if(length<cost[j]&&aroundChair(a,b)&&(!checkAll||clearWalk(a,b))){prev[j]=i;cost[j]=length;}
    }
   }
  }
  // The two clients have different walking scales. The room position stays
  // authoritative while the visible body fits the same world-space seat.
  const fitted=new WeakMap();
  function restore(actor){
   const old=fitted.get(actor);if(!old)return;
   if(old.avatar)old.avatar.position.z=old.z;
   if(old.scale)old.body.scale.copy(old.scale);
   actor.root.pivot=old.pivot;
   if(actor.root.position.y===old.lifted)actor.root.position.y=old.ground;
   fitted.delete(actor);
  }
  function park(){
   restore(player);
   for(const panel of parade.curtains)if(panel)panel.scale.y=1.21356;
   state.stage='parked';state.speed=state.steer=0;exit=false;transition=null;
   player.root.rotation.set(0,state.heading,0,'YXZ');p.y=floor(p.x,p.z,!!p.upper);
   player.hideProps();player.pose(0,false);syncParked();onMode?.(false,state.heading,'palanquin');
  }
  function sit(actor,angle,time,bump,blend=1,a=parade){
   const root=actor.root,body=actor.bodyRoot||root;
   const avatar=body.children?.find(ch=>ch.name==='井畔 · 男身'||ch.name==='井畔 · 女身');
   if(fitted.get(actor)?.avatar!==avatar)restore(actor);
   if(!fitted.has(actor))fitted.set(actor,{body,avatar,z:avatar?.position.z,scale:o.legacyScale?body.scale.clone():null,
    pivot:root.pivot,seatPivot:new T.Vector3()});
   const fit=fitted.get(actor);
   if(fit.scale){
    const native=avatar?1/avatar.scale.y:1.44/(body.userData.monkHeight||1.8);
    body.scale.setScalar(fit.scale.y+(native-fit.scale.y)*blend);
   }
   if(avatar)avatar.position.z=fit.z-.138*blend/body.scale.y;
   actor.hideProps();actor.loungePose(time,'sit',0,{seatHeight:0,blend,palanquin:true});
   root.rotation.set(a.rig.rotation.x*blend,angle,a.rig.rotation.z*blend,'YXZ');
   // Rotate about the ground below the cushion. Three applies the root
   // scale to its pivot, so express the lift in unscaled actor units.
   // Only the visual origin tilts. Network x/z remain on the validated path.
   const lift=(avatar ? .860 : .992)*blend/root.scale.y;
   root.pivot=fit.seatPivot.set(0,-lift,0);
   fit.ground=root.position.y;fit.lifted=fit.ground+lift+blend*bump;root.position.y=fit.lifted;
  }
  function board(){
   if(!ready()||!nearChair())return false;
   operating='palanquin';
   try{
    const start=waypoint(...local(pos,state.heading,p.x,p.z));
    if(footprint(pos.x,pos.z,state.heading,true))for(const sign of start.a<0?[-1,1]:[1,-1]){
     const side=door(sign),points=side&&route(start,side);
     if(!points)continue;
     doorSide=sign;transition={points,side};exit=false;state.stage='approach';
     onMode?.(true,state.heading,'palanquin');return true;
    }
    toast(prompt(2));return false;
   }finally{operating=false}
  }
  function move(dt,time,input){
   const y=state.heading;
   if(state.stage!=='riding')animate(parade,pos,y,dt,time,0,0,0,pos.upper,false);
   if(state.stage==='approach'){
    const q=transition.points[0],d=Math.hypot(q.x-p.x,q.z-p.z),u=Math.min(1,dt*2.9/Math.max(.001,d));
    const x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u;
    if(o.blocked(x,z)){park();toast(prompt(2));return false}
    player.root.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);p.set(x,floor(x,z,pos.upper),z);player.pose(time,true);
    if(u>=1){transition.points.shift();if(!transition.points.length){state.stage='mounting';transition.age=0;}}
    return true;
   }
   if(state.stage==='mounting'||state.stage==='dismounting'){
    const on=state.stage==='mounting',s=transition.side;
    const f=clamp((transition.age+=dt)/1.08,0,1),u=on?f:1-f;
    const panel=parade.curtains[s.side===1?0:1];
    if(panel)panel.scale.y=1.21356-1.19356*smooth(u/.24)*smooth((1-u)/.19);
    const a=smooth((u-.19)/.61),x=s.x+(pos.x-s.x)*a,z=s.z+(pos.z-s.z)*a;
    if(o.blocked(x,z)){
     if(on){
      if(!o.blocked(s.x,s.z))p.set(s.x,floor(s.x,s.z,pos.upper),s.z);
      park();toast(prompt(2));return false;
     }
     if(panel)panel.scale.y=1.21356;state.stage='riding';transition=null;p.copy(pos);sit(player,y,time,0);toast(say(4));return false;
    }
    p.set(x,floor(x,z,pos.upper),z);
    const blend=smooth(u/.32);
    sit(player,y,time,.074*smooth(a/.22)*smooth((1-a)/.18),blend);
    if(f>=1){if(on){state.stage='riding';transition=null;toast(say(2));}else park()}
    return false;
   }
   const brake=exit||input.brake,throttle=clamp(input.forward,-1,1);
   const speedMax=Math.min(3.35,o.maxSpeed?.()??3.35);
   state.speed=approach(state.speed,brake?0:throttle*(throttle<0?1.32:speedMax),dt*(brake?6.4:3.9));
   state.steer=approach(state.steer,brake?0:-clamp(input.side,-1,1),dt*4.8);
   const travel=state.speed*dt,turn=state.steer*dt*(state.speed<-.02?-1:1)*(1.28-.10*Math.abs(state.speed));
   let done=0;
   const n=Math.max(1,Math.ceil((Math.abs(travel)+frontReach*Math.abs(turn))/.115));
   if(Math.abs(travel)+Math.abs(turn)>1e-6)for(let j=0;j<n;j++){
    const angle=wrap(state.heading+turn/n),x=pos.x+Math.sin(angle)*travel/n,z=pos.z+Math.cos(angle)*travel/n;
    if(!footprint(x,z,angle)){state.speed=0;break}
    pos.set(x,floor(x,z,pos.upper),z);p.copy(pos);state.heading=angle;done+=travel/n;
   }
   state.distance+=Math.abs(done);p.copy(pos);p.upper=!!pos.upper;
   const bob=animate(parade,pos,state.heading,dt,time,done,wrap(state.heading-y),1,pos.upper,true);
   sit(player,state.heading,time,bob);
   if(exit&&Math.abs(state.speed)<.02){
    const side=door(doorSide)||door(-doorSide);exit=false;state.speed=0;state.steer=0;
    if(side){transition={side,age:0};state.stage='dismounting'}else toast(say(4));
   }
   return Math.abs(done)>.001;
  }
  const peers=new Set();
  // The parked copy and its collision must disappear together. The two
  // oriented footprints include the heralds, not just the centre seat.
  function overlaps(v){
   const q=v.base.position;
   if(v.upper!==!!pos.upper||Math.abs(q.y-pos.y)>1.6||q.distanceToSquared(pos)>4*(frontReach+.35)**2)return false;
   const [a,b]=local(pos,state.heading,q.x,q.z),angle=v.heading-state.heading;
   const s=Math.sin(angle),c=Math.cos(angle),offset=(frontReach-poleEnd)/2;
   const x=a+s*offset,z=b+(c-1)*offset,w=1.32,d=poleEnd+offset;
   const width=w*(1+Math.abs(c))+d*Math.abs(s),depth=d*(1+Math.abs(c))+w*Math.abs(s);
   return Math.abs(x)<width&&Math.abs(z)<depth&&Math.abs(c*x-s*z)<width&&Math.abs(s*x+c*z)<depth;
  }
  function syncParked(){
   chairOccupied=bikeOccupied=false;
   for(const v of peers){
    if(v.key==='palanquin'&&!active()&&overlaps(v))chairOccupied=true;
    if(v.key==='scooter'&&!bike.active()&&v.base.position.distanceToSquared(bike.root.position)<.22)bikeOccupied=true;
   }
   if(parade)parade.base.visible=active()||!chairOccupied&&p.distanceToSquared(pos)<65*65;
   if(!bike.active()&&bike.model())bike.model().visible=!bikeOccupied;
  }
  function clearPeer(r){
   const v=r.vehicle;if(!v)return;
   restore(v.rider);peers.delete(v);v.base.removeFromParent();v.shadows?.mesh.dispose();
   const root=v.rider.root;root.rotation.set(0,root.rotation.y,0,'YXZ');
   delete r.vehicle;syncParked();
  }
  function peer(r,dt,time){
   const actor=r.actor,root=actor?.root,key=r.action;
   if(!root?.visible||r.palace||r.ride||!['scooter','palanquin'].includes(key)){clearPeer(r);return false}
   const here=root.position,angle=root.rotation.y;
   const fit=fitted.get(actor);
   if(fit&&here.y===fit.lifted)here.y=fit.ground;
   if(key==='palanquin'&&here.distanceToSquared(p)>42*42){clearPeer(r);return false}
   if(r.vehicle?.key!==key||r.vehicle.rider!==actor){
    clearPeer(r);
    let v;
    if(key==='palanquin'){
     if(!template){ensure();return false}
     v=team(T,scene,template);
    }else{
     const model=bike.model();if(!model)return false;
     const base=new T.Group(),body=model.clone(true);body.visible=true;base.add(body);scene.add(base);
     v={base,body,front:body.getObjectByName('FrontSpin'),rear:body.getObjectByName('RearSpin'),grips:[new T.Vector3(-.299,1.027,.530),new T.Vector3(.299,1.027,.529)],roll:0};
    }
    v.key=key;v.rider=actor;v.last=here.clone();v.heading=angle;peers.add(v);r.vehicle=v;
   }
   const v=r.vehicle;
   const meters=clamp((here.x-v.last.x)*Math.sin(angle)+(here.z-v.last.z)*Math.cos(angle),-dt*9,dt*9);
   const turn=wrap(angle-v.heading);v.heading=angle;v.upper=!!here.upper;v.last.copy(here);
   if(key==='palanquin'){
    const bump=animate(v,here,angle,dt,time,meters,turn,.39*clamp(1-here.distanceTo(p)/18,0,1),!!here.upper,false);
    sit(actor,angle,time,bump,1,v);
   }else{
    v.base.position.copy(here);
    v.roll=approach(v.roll,clamp(-turn/Math.max(dt,.001)*.12,-.23,.23),dt*1.6);
    v.base.rotation.set(0,angle,v.roll,'YXZ');
    if(v.front)v.front.rotation.x+=meters/.2106;
    if(v.rear)v.rear.rotation.x+=meters/.2124;
    actor.hideProps();actor.loungePose(time,'ride',0,{seatHeight:.775,blend:1,scooter:true,grips:v.grips,grasp:1});
    root.rotation.copy(v.base.rotation);
   }
   syncParked();return true;
  }
  function update(dt,time,input){
   if(!template&&Math.hypot(p.x-pos.x,p.z-pos.z)<23)ensure();
   const lastAngle=active()?state.heading:bike.active()?bike.root.rotation.y:null;
   const moving=bike.update(dt,time,input);
   if(bike.active()&&lastAngle!==null)o.turn?.(wrap(bike.root.rotation.y-lastAngle));
   if(active()){
    const moved=move(Math.min(.2,dt),time,input);
    o.turn?.(wrap(state.heading-lastAngle));return moved;
   }
   if(parade){
    animate(parade,pos,state.heading,dt,time,0,0,0,pos.upper,false);
    if(!notice&&Math.abs(p.x)<4.5&&p.z>18&&p.z<24&&!bike.active()){notice=true;toast(say(8))}
   }
   syncParked();
   return moving;
  }
  const riding=()=>state.stage==='riding'||state.stage==='dismounting';
  const kind=()=>active()?'palanquin':bike.active()?'scooter':null;
  const changing=()=>active()?state.stage!=='riding'||exit:bike.changing();
  const chairMode=()=>active()||(!bike.active()&&nearChair()&&!bikeNear());
  function toggle(){
   if(active()){
    if(changing())return false;
    exit=true;return true;
   }
   if(chairMode()){
    if(!ready()){if(state.error)retryAt=0;ensure();return false}
    return board();
   }
   if(bikeOccupied&&!bike.active())return false;
   operating='scooter';try{return bike.toggle()}finally{operating=false}
  }
  function diagnostics(){
   const chair={...state,position:pos.toArray(),attempts};
   return {...(active()?chair:bike.diagnostics()),kind:kind(),chair,peers:peers.size};
  }
  const status=()=>state.error?prompt(1):say(7);
  const location=key=>(key==='palanquin'?pos:bike.root.position).toArray();
  const atLocation=key=>key==='palanquin'?chairMode():bike.active()||bikeNear();
  function button(){
   if(!chairMode())return bike.button();
   if(!ready())return status();
   if(!active())return say(0);
   return say(!changing()?1:riding()?6:5);
  }
  function hint(){
   if(!chairMode())return bike.hint();
   if(!ready())return status();
   if(!active())return say(2);
   return window.matchMedia?.('(pointer:coarse)')?.matches?prompt(0):say(3);
  }
  return {ready:bike.ready,loadChair:ensure,blocks,peer,clearPeer,update,toggle,diagnostics,kind,location,atLocation,button,hint,
   changing:()=>chairMode()&&!ready()?!state.error:changing(),
   active:()=>active()||bike.active(),seated:()=>riding()||bike.seated(),action:()=>state.stage==='riding'?'palanquin':bike.seated()?'scooter':null,
   near:()=>nearChair()||bikeNear(),park:()=>active()?park():bike.park()};
 }
 window.TempleVehicles={create};
})();
