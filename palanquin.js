/* Shared island vehicles. Local and remote riders use the same chair, step cycle,
   carrier transforms and seat. Movement still goes through the room's ground checks. */
(function(){
 'use strict';
 const berth={x:-7.4,z:23.9,yaw:-.11},asset='assets/palanquin.glb';
 const carriers=['BearerFL','BearerFR','BearerRL','BearerRR','GuideSign','GuideGong'];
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
   const root=scene.getObjectByName(name);if(!root)throw Error('Missing chair node '+name);
   root.traverse(m=>{
    if(!m.isMesh||m.name==='GongMallet'||seen.has(m.geometry))return;
    const g=m.geometry,pos=g.attributes.position;if(!pos)return;
    seen.add(g);
    const a=new Float32Array(pos.count*3),b=new Float32Array(a.length),c=new Float32Array(a.length),d=new Float32Array(a.length);
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i);
     if(y>.52)continue;
     const side=clamp(x/.064,-1,1),w=1-smooth((y-.11)/.36),u=i*3;
     a[u+2]=.152*side*w;
     b[u+1]=.096*Math.max(0,side)*w;c[u+1]=.096*Math.max(0,-side)*w;
     d[u+1]=w;
    }
    g.morphTargetsRelative=true;g.morphAttributes.position=[a,b,c,d].map(data=>new T.BufferAttribute(data,3));
   });
  }
  if(!scene.getObjectByName('GongMallet'))throw Error('Missing hand pivot');
  scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  return scene;
 }
 // The CPU renderer normally evaluates only skeletal meshes. Supply it
 // the same four relative shapes without making another GLB per rider.
 function projectedFeet(T,m){
  const g=m.geometry,{position:p}=g.attributes;
  let proxy=null,prev=null;
  m.userData.canvasProxy=()=>{
   const f=m.morphTargetInfluences;
   if(!f.some(Boolean))return;
   if(prev&&f.every((n,i)=>n===prev[i]))return proxy;
   if(!proxy){
    const position=new T.BufferAttribute(new Float32Array(p.count*3),3);
    proxy={geometry:{source:g,attributes:{...g.attributes,position},index:g.index,drawRange:g.drawRange}};
   }
   const next=proxy.geometry.attributes.position,a=next.array;
   for(let i=0;i<p.count;i++){a[i*3]=p.getX(i);a[i*3+1]=p.getY(i);a[i*3+2]=p.getZ(i)}
   for(let k=0;k<4;k++)if(f[k]){
    const d=g.morphAttributes.position[k].array;
    for(let i=0;i<a.length;i++)a[i]+=d[i]*f[k];
   }
   next.needsUpdate=true;prev=f.slice();return proxy;
  };
 }
 function team(T,scene,template){
  const base=new T.Group(),rig=template.clone(true);base.name='Palanquin procession';base.add(rig);scene.add(base);
  const people=carriers.map((name,i)=>{
   const node=rig.getObjectByName(name),legs=[];node.traverse(m=>{if(m.isMesh&&m.geometry.morphAttributes.position?.length===4){m.updateMorphTargets();projectedFeet(T,m);legs.push(m)}});
   return {node,legs,home:node.position.clone(),phase:[0,Math.PI,Math.PI,0,.75,Math.PI+.75][i]};
  });
  const stick=rig.getObjectByName('GongMallet'),rest=stick.rotation.y;
  const curtains=[rig.getObjectByName("CurtainL"),rig.getObjectByName("CurtainR")];
  return {base,rig,people,stick,rest,curtains,cycle:0,swing:0,step:0,stamp:-10,roll:0,grade:0};
 }
 function create(T,o){
  const {player,scene,nav,toast,onMode}=o;
  const floor=(x,z,up=false)=>nav.templeGroundHeight(x,z,up,true);
  const load=o.load||((path)=>window.TempleGLB.load(path));
  const bike=window.TempleMotorcycle.create(T,o),p=player.root.position;
  const state={stage:'parked',heading:berth.yaw,speed:0,ready:false,steer:0,distance:0};
  let template=null,parade=null,task=null,retryAt=0,attempts=0,exit=false,transition=null,operating=false;
  let lastGong=-10,notice=false;
  const pos=new T.Vector3(berth.x,floor(berth.x,berth.z),berth.z);
  const active=()=>state.stage!=='parked',ready=()=>!!parade;
  const nearChair=()=>ready()&&!!p.upper===!!pos.upper&&Math.abs(p.y-pos.y)<.75&&Math.hypot(p.x-pos.x,p.z-pos.z)<2.44;
  const bikeNear=()=>bike.near()&&(!nearChair()||bike.root.position.distanceToSquared(p)<p.distanceToSquared(pos));
  function ensure(){
   if(template||task||performance.now()<retryAt||window.navigator?.onLine===false)return task;
   attempts++;
   task=Promise.resolve().then(()=>load(asset)).then(({scene:raw})=>{
    template=prepare(T,raw);parade=team(T,scene,template);state.ready=true;state.error=null;
    parade.base.position.copy(pos);parade.base.rotation.y=state.heading;
   }).catch(e=>{state.error=String(e?.message||e);retryAt=performance.now()+Math.min(120000,5000*2**Math.min(5,attempts-1));console.warn('Palanquin model',e)})
    .finally(()=>{task=null});
   return task;
  }
  function gong(level,time){
   if(time-lastGong<.50||o.canSound?.()===false)return;
   lastGong=time;strike(o.audio?.(),level);
  }
  function animate(a,where,angle,dt,time,meters,volume,upper,localPlayer){
   const {rig,base}=a;
   base.position.copy(where);base.rotation.y=angle;
   const pace=Math.min(1,Math.abs(meters)/Math.max(.001,dt)*.95);
   a.swing=approach(a.swing,pace,dt*6);
   a.step=wrap(a.step+clamp(meters,-.5,.5)*Math.PI/.54);
   const step=a.step,w=a.swing;
   const bump=.013*w*(1-Math.cos(2*step)),sway=.011*w*Math.sin(step);
   const height=(dx,dz)=>{const [x,z]=worldAt(where,angle,dx,dz);const h=floor(x,z,upper);return Number.isFinite(h)?h-where.y:0};
   if(localPlayer||time-a.stamp>.10){
    a.stamp=time;
    const front=height(0,1.06),back=height(0,-1.06);
    a.grade=clamp(Math.atan2(back-front,2.12),-.47,.47);a.roll=clamp(Math.atan2(height(.94,0)-height(-.94,0),1.88),-.28,.28);
    for(const person of a.people)person.floor=height(person.home.x,person.home.z);
   }
   rig.rotation.x=approach(rig.rotation.x,a.grade,dt*2.5);rig.rotation.z=approach(rig.rotation.z,a.roll+sway,dt*2.3);
   rig.position.y=bump;
   for(const [i,person] of a.people.entries()){
    const {node,legs,home,phase}=person,t=step+phase;
    const cross=Math.sin(t),stride=Math.cos(t)*w;
    const dy=(person.floor||0)+Math.sin(rig.rotation.x)*home.z-Math.sin(rig.rotation.z)*home.x-bump;
    if(i>=4){node.position.y=home.y+dy+.017*w*Math.sin(t*2);node.rotation.z=.034*w*cross;node.rotation.x=-rig.rotation.x*.76;}
    for(const mesh of legs){
     const f=mesh.morphTargetInfluences;f[0]=stride;f[1]=Math.max(0,-cross)*w;f[2]=Math.max(0,cross)*w;
     f[3]=i<4?clamp(dy,-.19,.19):-.017*w*Math.sin(t*2);
    }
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
  function blocks(x,z,up){
   if(operating===true)return false;
   const bikeRoot=bike.root;
   if(operating!=='scooter'&&!bike.active()&&bikeRoot&&!!up===!!bikeRoot.position.upper&&Math.abs(x-bikeRoot.position.x)<1.65&&Math.abs(z-bikeRoot.position.z)<1.65&&bike.diagnostics().ready){
    const distance=(x,z)=>{const [a,b]=local(bikeRoot.position,bikeRoot.rotation.y,x,z);return Math.hypot(a,b-clamp(b,-.37,.90))};
    const d=distance(x,z);if(d<.53&&d<=distance(p.x,p.z)+1e-7)return true;
   }
   if(!active()&&parade&&!!up===!!pos.upper&&Math.abs(x-pos.x)<3.6&&Math.abs(z-pos.z)<3.6){
    const distance=(x,z)=>{
     const [a,b]=local(pos,state.heading,x,z);
     let d=Math.hypot(Math.max(0,Math.abs(a)-.63),Math.max(0,Math.abs(b)-.58))-.26;
     for(const {home} of parade.people)d=Math.min(d,Math.hypot(a-home.x,b-home.z)-.57);
     return Math.min(d,Math.hypot(Math.abs(a)-.73,b-clamp(b,-1.44,1.44))-.285);
    };
    const d=distance(x,z);if(d<0&&d<=distance(p.x,p.z)+1e-7)return true;
   }
   return false;
  }
  const contacts=[[0,0],[0,1.35],[0,-1.4],[.94,1.06],[-.94,1.06],[.94,-1.06],[-.94,-1.06],[1.18,0],[-1.18,0],[.5,2.35],[-.5,2.35],[.82,2.55],[-.82,2.55],[0,2.72]];
  function footprint(x,z,angle){
   if(o.blocked(x,z))return false;
   const up=!!pos.upper,h=floor(x,z,up);
   if(!Number.isFinite(h))return false;
   for(const [dx,dz] of contacts){
    if(!dx&&!dz)continue;
    const [u,v]=worldAt({x,z},angle,dx,dz);
    if(o.blocked(u,v,true,null,false,up)||Math.abs(floor(u,v,up)-h)>.23+.36*Math.abs(dz))return false;
   }
   return true;
  }
  function exitSide(){
   const [a]=local(pos,state.heading,p.x,p.z);
   for(const side of a<0?[-1,1]:[1,-1]){
    for(const offset of [0,.23,-.23]){
     const [x,z]=worldAt(pos,state.heading,side*1.55,offset);
     if(!o.blocked(x,z)&&Math.abs(floor(x,z,pos.upper)-pos.y)<.22)return {x,z,side};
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
   fitted.delete(actor);
  }
  function park(){
   restore(player);
   for(const panel of parade.curtains)if(panel)panel.scale.y=1.21356;
   state.stage='parked';state.speed=state.steer=0;exit=false;transition=null;
   player.root.rotation.set(0,state.heading,0,'YXZ');p.y=floor(p.x,p.z,!!p.upper);
   player.hideProps();player.pose(0,false);onMode?.(false,state.heading,'palanquin');
  }
  function sit(actor,angle,time,bump,blend=1,a=parade){
   const root=actor.root,body=actor.bodyRoot||root;
   const avatar=body.children?.find(ch=>ch.name==='井畔 · 男身'||ch.name==='井畔 · 女身');
   if(fitted.get(actor)?.avatar!==avatar)restore(actor);
   if(!fitted.has(actor))fitted.set(actor,{body,avatar,z:avatar?.position.z,scale:o.legacyScale?body.scale.clone():null});
   const fit=fitted.get(actor);
   if(fit.scale){
    const native=avatar?1/avatar.scale.y:1.44/(body.userData.monkHeight||1.8);
    body.scale.setScalar(fit.scale.y+(native-fit.scale.y)*blend);
   }
   if(avatar)avatar.position.z=fit.z-.138*blend/body.scale.y;
   actor.hideProps();actor.loungePose(time,'sit',0,{seatHeight:0,blend,palanquin:true});
   root.rotation.set(a.rig.rotation.x*blend,angle,a.rig.rotation.z*blend,'YXZ');
   root.position.y+=blend*((avatar?.860:.992)+bump);
  }
  function board(){
   if(!nearChair())return false;
   operating=true;
   try{
    const side=exitSide();
    if(!side||!footprint(pos.x,pos.z,state.heading)){toast(say(4));return false}
    const [dx,dz]=local(pos,state.heading,p.x,p.z);
    const sign=side.side;
    const points=[];
    if(Math.abs(dz)>.72&&Math.abs(dx)<1.46){
     const [x,z]=worldAt(pos,state.heading,sign*1.55,Math.sign(dz)*1.68);
     points.push({x,z});
    }
    points.push(side);
    let last={x:p.x,z:p.z};
    for(const q of points){
     if(!nav.templeCanTravel(last.x,last.z,q.x,q.z,null,!!p.upper)){toast(say(4));return false}
     last=q;
    }
    transition={points,side};exit=false;state.stage='approach';onMode?.(true,state.heading,'palanquin');return true;
   }finally{operating=false}
  }
  function move(dt,time,input){
   const y=state.heading;
   if(state.stage==='approach'){
    const q=transition.points[0],d=Math.hypot(q.x-p.x,q.z-p.z),u=Math.min(1,dt*2.9/Math.max(.001,d));
    const x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u;
    if(o.blocked(x,z)){park();return false}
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
     if(on){park();return false}
     if(panel)panel.scale.y=1.21356;state.stage='riding';transition=null;p.copy(pos);sit(player,y,time,0);return false;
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
   const n=Math.max(1,Math.ceil((Math.abs(travel)+2.8*Math.abs(turn))/.115));
   if(Math.abs(travel)+Math.abs(turn)>1e-6)for(let j=0;j<n;j++){
    const angle=wrap(state.heading+turn/n),x=pos.x+Math.sin(angle)*travel/n,z=pos.z+Math.cos(angle)*travel/n;
    if(!footprint(x,z,angle)){state.speed=0;break}
    pos.set(x,floor(x,z,pos.upper),z);p.copy(pos);state.heading=angle;done+=travel/n;
   }
   state.distance+=Math.abs(done);p.copy(pos);p.upper=!!pos.upper;
   const bob=animate(parade,pos,state.heading,dt,time,done+Math.abs(wrap(state.heading-y))*.77,1,pos.upper,true);
   sit(player,state.heading,time,bob);
   if(exit&&Math.abs(state.speed)<.02){
    const side=exitSide();exit=false;state.speed=0;
    if(side){transition={side,age:0};state.stage='dismounting'}else toast(say(4));
   }
   return Math.abs(done)>.001;
  }
  const peers=new Set();
  function clearPeer(r){
   const v=r.vehicle;if(!v)return;
   restore(r.actor);peers.delete(v);v.base.removeFromParent();
   if(r.actor?.root)r.actor.root.rotation.set(0,r.actor.root.rotation.y,0,'YXZ');
   delete r.vehicle;
  }
  function peer(r,dt,time){
   const actor=r.actor,root=actor?.root,key=r.action;
   if(!root?.visible||r.palace||r.ride||!['scooter','palanquin'].includes(key)){clearPeer(r);return false}
   const here=root.position,angle=root.rotation.y;
   if(key==='palanquin'&&here.distanceToSquared(p)>42*42){clearPeer(r);return false}
   if(r.vehicle?.key!==key){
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
    v.key=key;v.last=here.clone();v.heading=angle;peers.add(v);r.vehicle=v;
   }
   const v=r.vehicle;
   const meters=clamp((here.x-v.last.x)*Math.sin(angle)+(here.z-v.last.z)*Math.cos(angle),-dt*9,dt*9);
   const turn=wrap(angle-v.heading);v.heading=angle;v.last.copy(here);
   if(key==='palanquin'){
    const bump=animate(v,here,angle,dt,time,meters+Math.abs(turn)*.77,.39*clamp(1-here.distanceTo(p)/18,0,1),!!here.upper,false);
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
   return true;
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
    animate(parade,pos,state.heading,dt,time,0,0,pos.upper,false);
    if(!notice&&Math.abs(p.x)<4.5&&p.z>18&&p.z<24&&!bike.active()){notice=true;toast(say(8))}
   }
   // Suppress coincident parked copies as a peer pulls away from the same berth.
   if(!bike.active()&&bike.model())bike.model().visible=true;
   if(parade)parade.base.visible=p.distanceToSquared(pos)<65*65;
   for(const v of peers){
    if(v.key==='palanquin'&&parade&&v.base.position.distanceToSquared(pos)<.35)parade.base.visible=false;
    if(v.key==='scooter'&&!bike.active()&&bike.model()&&v.base.position.distanceToSquared(bike.root.position)<.22)bike.model().visible=false;
   }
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
   if(chairMode()){parade.base.visible=true;return board()}
   if(!bike.active()&&bike.model())bike.model().visible=true;
   operating='scooter';try{return bike.toggle()}finally{operating=false}
  }
  function diagnostics(){
   const chair={...state,position:pos.toArray(),attempts};
   return {...(active()?chair:bike.diagnostics()),kind:kind(),chair,peers:peers.size};
  }
  return {ready:bike.ready,loadChair:ensure,blocks,peer,clearPeer,update,toggle,diagnostics,kind,changing,
   active:()=>active()||bike.active(),seated:()=>riding()||bike.seated(),action:()=>state.stage==='riding'?'palanquin':bike.seated()?'scooter':null,
   near:()=>nearChair()||bike.near(),park:()=>active()?park():bike.park(),
   button:()=>chairMode()?say(!active()?0:!changing()?1:riding()?6:5):bike.button(),
   hint:()=>chairMode()?say(active()?3:2):bike.hint()};
 }
 window.TempleVehicles={create};
})();
