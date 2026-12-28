/* Quiet Temple island scooter. Terrain remains authoritative; no movement or save protocol change. */
(function(){
 'use strict';
 const home=Object.freeze({x:8.2,z:24,yaw:.13});
 const spec=Object.freeze({scale:1.8,axleFront:.396,axleRear:.392,frontRadius:.117,rearRadius:.118,offset:.27,seat:.775,max:8.25,reverse:1.65});
 const copy={
  'zh-CN':['骑摩托','停车下车','摩托已启动','W 加速 · S 刹车/倒车 · A D 转向 · 空格刹车','推摇杆骑行，点按钮停车下车','这里不能停车下车，移到平坦空地。'],
  'zh-TW':['騎摩托車','停車下車','摩托車已啟動','W 加速 · S 煞車/倒車 · A D 轉向 · 空白鍵煞車','推搖桿騎行，點按鈕停車下車','這裡不能停車下車，請移到平坦空地。'],
  en:['Ride scooter','Stop and dismount','Scooter started','W accelerate · S brake/reverse · A D steer · Space brake','Steer with the stick; tap to stop and dismount','No safe step down here. Move to level ground.'],
  ja:['スクーターに乗る','停車して降りる','始動しました','W 加速 · S ブレーキ/後退 · A D ステア · Space ブレーキ','スティックで運転。ボタンで停車して降ります','平らな場所で降りてください。'],
  ko:['스쿠터 타기','정차 후 내리기','시동을 켰습니다','W 가속 · S 제동/후진 · A D 조향 · Space 제동','스틱으로 조작하고 버튼으로 정차 후 내립니다','평평한 곳으로 이동한 후 내리세요.']
 };
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), towards=(v,a,d)=>v+clamp(a-v,-d,d),wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
 const speedStep=(speed,throttle,brake,dt,limit=spec.max)=>towards(speed,brake?0:throttle>=0?throttle*limit:throttle*spec.reverse,(brake?12:throttle?5.8:3.4)*dt);
 const words=()=>copy[window.TempleI18n?.locale]||copy['zh-CN'];
 const stages={
  'zh-CN':['走到车侧…','迈上踏板，握稳车把…','松开车把，从侧边下车…'],
  'zh-TW':['走到車側…','踏上踏板，握穩車把…','鬆開車把，從側邊下車…'],
  en:['Walk to the side','Step on and grip the bars','Release the bars and step down'],
  ja:['車体の横へ','ステップに乗りハンドルを握る','ハンドルを放して降りる'],
  ko:['오토바이 옆으로 이동','발판에 올라 핸들을 잡기','핸들을 놓고 옆으로 내리기']
 };
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 function create(T,{scene,nav,player,blocked,toast,onMode,maxSpeed=()=>spec.max}){
  const root=new T.Group(),lean=new T.Group();root.name='Island silver scooter';root.add(lean);scene.add(root);
  root.position.set(home.x,nav.templeGroundHeight(home.x,home.z),home.z);root.rotation.y=home.yaw;
  const state={ready:false,error:null,stage:'parked',heading:home.yaw,speed:0,steer:0,front:0,rear:0,lamp:false,smoke:0,distance:0};
  let front,rear,steering,model,board=null,stepOff=null,exitWanted=false,puffTimer=0;
  const grips=[new T.Vector3(-.299,1.027,.530),new T.Vector3(.299,1.027,.529)];
  const gripLocal=grips.map(g=>g.clone());
  const baseY=(x,z)=>nav.templeGroundHeight(x,z);
  // Use the original island mesh, doors and every physical step instead of a latitude cut.
  const surface=(x,z)=>nav.templeCanStand(x,z)&&Number.isFinite(baseY(x,z));
  function footprint(x,z,yaw,ignoreActorStop=false){
   if(!surface(x,z)||(!ignoreActorStop&&blocked(x,z)))return false;
   const h=baseY(x,z),sn=Math.sin(yaw),cs=Math.cos(yaw);
   for(const [a,b] of [[0,1.08],[0,-.58],[-.27,.43],[.27,.43],[-.25,-.38],[.25,-.38]]){
    const px=x+a*cs+b*sn,pz=z-a*sn+b*cs;
    if(!surface(px,pz)||Math.abs(baseY(px,pz)-h)>.25+.25*Math.abs(b)||(!ignoreActorStop&&blocked(px,pz,true,null,false)))return false;
   }
   return true;
  }
  const v=()=>new T.Vector3();
  const lamp=new T.SpotLight(0xffefcf,0,13,.46,.70,1.35);
  lamp.position.set(0,.776,.832);lamp.target.position.set(0,.13,7);
  lamp.layers.enable(1);lamp.castShadow=false;lamp.visible=false;lean.add(lamp,lamp.target);
  const lensMat=new T.MeshBasicMaterial({color:0xffe5ac,toneMapped:false,transparent:true,opacity:.88,depthWrite:false});
  const lens=new T.Mesh(new T.CircleGeometry(.066,28),lensMat);lens.position.set(.001,.770,.841);lens.rotation.x=-.20;lens.visible=false;lean.add(lens);
  const exhaust=new T.Object3D();exhaust.position.set(.19,.137,-.55);lean.add(exhaust);
  const smokeCanvas=document.createElement('canvas');smokeCanvas.width=smokeCanvas.height=48;
  const ctx=smokeCanvas.getContext('2d'),g=ctx.createRadialGradient(25,24,1,24,24,23);
  g.addColorStop(0,'rgba(159,164,167,.95)');g.addColorStop(.4,'rgba(156,162,169,.61)');g.addColorStop(1,'rgba(139,144,150,0)');ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
  const smokeTexture=new T.CanvasTexture(smokeCanvas);smokeTexture.colorSpace=T.SRGBColorSpace;
  const particles=Array.from({length:16},()=>{
   const o=new T.Sprite(new T.SpriteMaterial({map:smokeTexture,transparent:true,depthWrite:false,opacity:0,toneMapped:false}));
   o.visible=false;o.name='Scooter exhaust puff';scene.add(o);return {o,age:2,v:v(),phase:0};
  });
  let next=0;
  function running(on){
   state.lamp=on;lens.visible=lamp.visible=on;lamp.intensity=on?28:0;
   if(!on)puffTimer=0;
  }
  function visual(dt){
   if(state.lamp){
    puffTimer-=dt;
    if(puffTimer<=0){
     puffTimer+=Math.abs(state.speed)>.4?.104:.245;
     const p=particles[next++%particles.length];
     exhaust.getWorldPosition(p.o.position);p.age=0;p.phase=next%11;
     p.v.set(-Math.sin(state.heading)*(.64+Math.abs(state.speed)*.12),.35,-Math.cos(state.heading)*(.64+Math.abs(state.speed)*.12));
     p.o.visible=true;
    }
   }
   let count=0;
   for(const p of particles)if(p.o.visible){
    p.age+=dt;if(p.age>1.36){p.o.visible=false;continue;}
    p.o.position.addScaledVector(p.v,dt);p.o.position.x+=Math.sin(p.phase+p.age*6)*dt*.075;
    p.o.scale.setScalar(.105+p.age*.43);p.o.material.opacity=.43*(1-p.age/1.36)**1.42;count++;
   }
   state.smoke=count;
  }
  let assetAttempts=0,retryAsset=false,failAt=null;
  function requestAsset(){
   assetAttempts++;retryAsset=false;failAt=null;
   return window.TempleGLB.load('assets/silver-scooter.glb').then(asset=>{
    const loaded=asset.scene;
    const f=loaded.getObjectByName('FrontSpin'),r=loaded.getObjectByName('RearSpin'),s=loaded.getObjectByName('FrontSteer');
    if(!f||!r||!s)throw Error('Separate wheel pivots not found');
    model=loaded;front=f;rear=r;steering=s;model.name='Silver scooter · owner FBX, repaired';
    model.scale.setScalar(spec.scale);model.position.z=spec.offset;lean.add(model);state.ready=true;state.error=null;
   }).catch(e=>{
    state.error=String(e?.message||e);
    // A broken transfer can recover; missing files, policy denials and
    // malformed models must not trigger repeated downloads.
    retryAsset=assetAttempts===1&&e?.name==='TypeError'&&/failed to fetch|networkerror when attempting to fetch|load failed/i.test(state.error);
    console.warn('Island scooter asset:',e);
   });
  }
  const ready=requestAsset();
  const changing=()=>['approach','mounting','dismounting'].includes(state.stage);
  const active=()=>state.stage!=='parked';
  function near(){
   const p=player.root.position;return state.ready&&surface(p.x,p.z)&&Math.hypot(p.x-root.position.x,p.z-root.position.z)<1.82&&Math.abs(p.y-root.position.y)<.60;
  }
  function stance(t,blend,grasp=1,step=null){
   const rider=player.root,pitch=lean.rotation.x*blend,roll=lean.rotation.z*blend;
   rider.rotation.set(pitch,state.heading,roll,'YXZ');
   for(let i=0;i<2;i++)rider.worldToLocal(lean.localToWorld(gripLocal[i].copy(grips[i])));
   player.hideProps();
   player.loungePose(t,'ride',0,{seatHeight:spec.seat+root.position.y-rider.position.y,blend,scooter:true,grips:gripLocal,grasp,step});
   // The generic pose resets tilt. Apply the very same seat transform after it.
   rider.rotation.set(pitch,state.heading,roll,'YXZ');
  }
  function findSide(){
   const q=player.root.position,sn=Math.sin(state.heading),cs=Math.cos(state.heading);
   const first=((q.x-root.position.x)*cs-(q.z-root.position.z)*sn)<0?-1:1;
   for(const side of [first,-first]) for(const delta of [-.12,.13,-.28]){
    const x=root.position.x+side*.80*cs+delta*sn,z=root.position.z-side*.80*sn+delta*cs;
    if(surface(x,z)&&!blocked(x,z)&&Math.abs(baseY(x,z)-root.position.y)<.22)return {x,z,side};
   }
   return null;
  }
  function begin(){
   if(!near()||active()||!footprint(root.position.x,root.position.z,state.heading))return false;
   const side=findSide();
   if(!side){toast(words()[5]);return false;}
   const p=player.root.position;
   board={...side,fromX:p.x,fromZ:p.z,age:0,length:Math.max(.21,Math.hypot(p.x-side.x,p.z-side.z)/2.0)};
   exitWanted=false;state.stage='approach';onMode?.(true,state.heading);return true;
  }
  function findExit(){
   const side=findSide();
   return side?{...side,age:0,length:.84}:null;
  }
  function park(){
   state.stage='parked';state.speed=state.steer=0;board=stepOff=null;exitWanted=false;running(false);
   if(steering)steering.rotation.y=0;lean.rotation.z=0;
   player.hideProps();player.pose(0,false);onMode?.(false,state.heading);
  }
  function requestOff(){if(state.stage!=='riding')return active();exitWanted=true;return true;}
  function toggle(){return active()?requestOff():begin();}
  function update(dt,time,input){
   if(!state.ready){
    if(retryAsset&&Number.isFinite(time)){
     failAt??=time;
     const p=player.root.position;
     if(time-failAt>=3&&window.navigator?.onLine!==false&&Math.hypot(p.x-root.position.x,p.z-root.position.z)<12)requestAsset();
    }
    return false;
   }
   dt=Math.max(0,Math.min(dt,.10));visual(dt);
   const p=player.root.position;
   if(!active())return false;
   if(state.stage==='approach'){
    board.age+=dt;const f=clamp(board.age/board.length,0,1);
    const x=board.fromX+(board.x-board.fromX)*f,z=board.fromZ+(board.z-board.fromZ)*f;
    if(blocked(x,z)){park();return false;}
    const dx=x-p.x,dz=z-p.z;p.set(x,baseY(x,z),z);
    if(Math.hypot(dx,dz)>.0001)player.root.rotation.y=Math.atan2(dx,dz);
    player.pose(time,f<1);
    if(f>=1){state.stage='mounting';board.age=0;board.length=.82;}
    return f<1;
   }
   if(state.stage==='mounting'){
    board.age+=dt;const f=clamp(board.age/board.length,0,1),u=smooth((f-.17)/.70);
    const x=board.x+(root.position.x-board.x)*u,z=board.z+(root.position.z-board.z)*u;
    if(blocked(x,z)){park();return false;}
    p.set(x,baseY(x,z),z);
    stance(time,smooth((f-.10)/.78),smooth((f-.49)/.43),{phase:f,side:board.side});
    if(f>=1){state.stage='riding';running(true);toast(words()[2]);}
    return false;
   }
   if(state.stage==='dismounting'){
    stepOff.age+=dt;const f=clamp(stepOff.age/stepOff.length,0,1),u=smooth((f-.22)/.67);
    const x=root.position.x+(stepOff.x-root.position.x)*u,z=root.position.z+(stepOff.z-root.position.z)*u;
    if(blocked(x,z)){p.copy(root.position);state.stage='riding';stepOff=null;running(true);return false;}
    p.set(x,baseY(x,z),z);
    lean.rotation.x=towards(lean.rotation.x,0,dt*.65);lean.rotation.z=towards(lean.rotation.z,0,dt*.85);
    stance(time,1-smooth((f-.16)/.70),1-smooth(f/.26),{phase:1-f,side:stepOff.side});
    if(f>=1)park();return false;
   }
   let travel=0;
   const throttle=clamp(input.forward,-1,1),turn=clamp(input.side,-1,1);
   state.speed=speedStep(state.speed,throttle,input.brake||exitWanted,dt,maxSpeed()*(1-.33*Math.abs(turn)));
   // Rider right is local -X when facing +Z; keyboard and stick share it.
   state.steer=towards(state.steer,-turn*.25,dt*2.7);
   if(exitWanted&&Math.abs(state.speed)<.05){
    state.speed=0;exitWanted=false;stepOff=findExit();
    if(stepOff){state.stage='dismounting';running(false);}
    else toast(words()[5]);
   }
   const ds=state.speed*dt;
   if(Math.abs(ds)>1e-6){
    const slices=Math.ceil(Math.abs(ds)/.095);
    for(let i=0;i<slices;i++){
     const delta=ds/slices,angle=wrap(state.heading+Math.tan(state.steer)*delta/1.38);
     const x=p.x+Math.sin(angle)*delta,z=p.z+Math.cos(angle)*delta;
     if(!footprint(x,z,angle)){state.speed=0;break;}
     p.set(x,baseY(x,z),z);state.heading=angle;travel+=delta;
    }
   }
   const sy=state.heading,gf=baseY(p.x+Math.sin(sy)*.72,p.z+Math.cos(sy)*.72),gr=baseY(p.x-Math.sin(sy)*.69,p.z-Math.cos(sy)*.69);
   root.position.set(p.x,p.y,p.z);root.rotation.y=sy;lean.rotation.x=towards(lean.rotation.x,clamp(Math.atan2(gr-gf,1.41),-.14,.14),dt*.74);
   lean.rotation.z=towards(lean.rotation.z,clamp(-state.steer*state.speed*.14,-.19,.19),dt*2);
   steering.rotation.y=state.steer;
   state.distance+=Math.abs(travel);
   state.front=wrap(state.front+travel/(spec.frontRadius*spec.scale));state.rear=wrap(state.rear+travel/(spec.rearRadius*spec.scale));
   front.rotation.x=state.front;rear.rotation.x=state.rear;
   stance(time,1);
   return Math.abs(travel)>1e-6;
  }
  const stageCopy=()=>stages[window.TempleI18n?.locale]||stages['zh-CN'];
  const button=()=>words()[active()?1:0],hint=()=>changing()?stageCopy()[{approach:0,mounting:1,dismounting:2}[state.stage]]:words()[active()?(matchMedia('(pointer: coarse)').matches?4:3):0];
  return {ready,root,model:()=>model,near,toggle,active,changing,button,hint,update,park, seated:()=>['riding','dismounting'].includes(state.stage),
   diagnostics:()=>({...state,assetAttempts,position:root.position.toArray(),axles:!!front&&!!rear,light:lamp.intensity,roll:lean.rotation.z,riderRoll:player.root.rotation.z,gripError:player.root.userData.scooterGripError??null,worldFront:front?.rotation.x??null,worldRear:rear?.rotation.x??null})};
 }
 window.TempleMotorcycle={create,home,spec,speedStep};
})();
;
/* A room-local loop. No third-party player, overlay or extra interaction.
   Until the recording is supplied, leave the existing ambient mix alone. */
(function(){
 'use strict';
 function create(audio,nav){
  const path='assets/wenchang-chant.mp3';
  const available=Object.keys(window.TEMPLE_ASSET_REVISIONS||{}).some(key=>key===path||key.endsWith('/'+path));
  if(!available||!audio)return {update(){}};
  let source=null,context=null,gain=null,loading=false,wanted=false,level=0,retryAt=0;
  function fade(){
   const value=wanted?.53:0;
   if(!gain||value===level)return;
   level=value;gain.gain.setTargetAtTime(value,context.currentTime,value?.26:.08);
  }
  async function start(ctx){
   loading=true;
   try{
    const response=await window.TempleAssets.fetch(path);
    if(!response.ok)throw Error('Room recording unavailable');
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    if(ctx!==audio.context||ctx.state==='closed'||!wanted)return;
    const node=ctx.createBufferSource(),mix=ctx.createGain();
    mix.gain.value=0;mix.connect(audio.master);
    node.buffer=buffer;node.loop=true;node.connect(mix);node.start();
    source=node;gain=mix;context=ctx;level=0;fade();
   }catch(_){retryAt=performance.now()+30000;}
   finally{loading=false;}
  }
  return {update(player,active){
   if(context&&context!==audio.context){
    source.disconnect();gain.disconnect();source=gain=context=null;
   }
   const p=player.root.position;
   wanted=!!active&&audio.enabled&&nav.templeIndoorArea(p.x,p.z)==='wenchang';
   if(wanted&&!source&&!loading&&performance.now()>=retryAt)void start(audio.context);
   fade();
  }};
 }
 window.TempleHallMusic={create};
})();

;
(function(){
'use strict';
window.createTempleWellArt=function(T,well){
  var art=new T.Group(); art.name='一念·石井'; well.add(art);
  var N=16, step=Math.PI*2/N, dummy=new T.Object3D();
  function stoneGeo(profile){
    var p=[],ix=[],uv=[],m=profile.length,s=10,a=step-.014;
    for(var j=0;j<=s;j++){
      var t=-a/2+a*j/s;
      for(var k=0;k<m;k++){
        var q=profile[k]; p.push(q[0]*Math.sin(t),q[1],q[0]*Math.cos(t)); uv.push(j/s,k/m);
      }
    }
    for(j=0;j<s;j++)for(k=0;k<m;k++){
      var b=j*m+k,c=j*m+(k+1)%m;
      ix.push(b,b+m,c,c,b+m,c+m);
    }
    for(var e=0;e<2;e++){
      var angle=e?a/2:-a/2,base=p.length/3,r=0,h=0;
      for(k=0;k<m;k++){r+=profile[k][0]/m;h+=profile[k][1]/m;}
      p.push(r*Math.sin(angle),h,r*Math.cos(angle));uv.push(.5,.5);
      for(k=0;k<m;k++){
        q=profile[k];p.push(q[0]*Math.sin(angle),q[1],q[0]*Math.cos(angle));uv.push(0,0);
      }
      for(k=0;k<m;k++){
        var v=base+1+k,w=base+1+(k+1)%m;
        if(e)ix.push(base,v,w);else ix.push(base,w,v);
      }
    }
    var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  // Rounded cross sections, swept into separate fitted voussoirs; never a lid.
  var bodyGeo=stoneGeo([[.752,0],[1.003,0],[1.025,.024],[1.025,.305],[1.003,.33],[.752,.33],[.731,.305],[.731,.024]]);
  var capGeo=stoneGeo([[.728,0],[1.067,0],[1.102,.025],[1.112,.065],[1.105,.131],[1.078,.169],[1.042,.18],[.751,.18],[.714,.157],[.697,.117],[.699,.046]]);
  var grain=document.createElement('canvas');grain.width=grain.height=128;
  var gc=grain.getContext('2d'),gt=null,seed=71;
  function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  if(gc){
    var im=gc.createImageData(128,128);
    for(var z=0;z<im.data.length;z+=4){var v=228+Math.floor(rnd()*24);im.data[z]=im.data[z+1]=im.data[z+2]=v;im.data[z+3]=255;}
    gc.putImageData(im,0,0);gc.strokeStyle='rgba(100,100,100,.24)';gc.lineWidth=.55;
    for(var f=0;f<3;f++){var cx=20+rnd()*70,cy=20+rnd()*60;gc.beginPath();gc.moveTo(cx,cy);for(var h=0;h<7;h++){cx+=rnd()*5-2.5;cy+=2+rnd()*3;gc.lineTo(cx,cy);}gc.stroke();}
    gt=new T.CanvasTexture(grain);
  }
  var stone=new T.MeshStandardMaterial({color:0xffffff,map:gt,bumpMap:gt,bumpScale:.002,roughness:.94,metalness:0,side:T.DoubleSide});
  var blocks=new T.InstancedMesh(bodyGeo,stone,N*2),caps=new T.InstancedMesh(capGeo,stone,N);
  function tint(mesh,i,base){
    var n=(Math.sin(i*37.17+4)*437.1)%1;
    var col=new T.Color(base);col.multiplyScalar(.96+n*.065);mesh.setColorAt(i,col);
  }
  for(var row=0;row<2;row++)for(var i=0;i<N;i++){
    dummy.position.set(0,.065+row*.337,0);dummy.rotation.set(0,i*step+row*step/2,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
    blocks.setMatrixAt(row*N+i,dummy.matrix);tint(blocks,row*N+i,0x827b69);
  }
  for(i=0;i<N;i++){
    dummy.position.set(0,.744,0);dummy.rotation.set(0,i*step+step*.23,0);dummy.updateMatrix();caps.setMatrixAt(i,dummy.matrix);tint(caps,i,0xa49b84);
  }
  blocks.castShadow=caps.castShadow=true;blocks.receiveShadow=caps.receiveShadow=true;art.add(blocks,caps);
  // A dark inner wall and shallow physical water plane give a readable deep opening.
  var lining=new T.Mesh(new T.CylinderGeometry(.726,.726,.65,48,1,true),new T.MeshStandardMaterial({color:0x363b33,roughness:1,side:T.BackSide}));
  lining.position.y=.403;lining.receiveShadow=true;art.add(lining);
  var water=new T.Mesh(new T.CircleGeometry(.724,64),new T.MeshStandardMaterial({color:0x142c2b,roughness:.26,metalness:.22}));
  water.rotation.x=-Math.PI/2;water.position.y=.082;water.receiveShadow=true;art.add(water);
  var rippleMat=new T.MeshStandardMaterial({color:0x69837b,roughness:.45,transparent:true,opacity:.19,depthWrite:false});
  [.281,.506].forEach(function(r){
    var ring=new T.Mesh(new T.RingGeometry(r,r+.005,64),rippleMat);ring.rotation.x=-Math.PI/2;ring.position.set(.025,.085,-.018);art.add(ring);
  });
  var moss=new T.InstancedMesh(new T.SphereGeometry(1,8,4),new T.MeshStandardMaterial({color:0x505c39,roughness:1}),9);
  for(i=0;i<9;i++){
    var angle=1.4+i*.115,rr=1.024;
    dummy.position.set(Math.sin(angle)*rr,.39+Math.sin(i*2.7)*.033,Math.cos(angle)*rr);
    dummy.rotation.set(0,angle,0);dummy.scale.set(.026+(i%3)*.009,.011+(i%2)*.006,.006);dummy.updateMatrix();moss.setMatrixAt(i,dummy.matrix);
  }
  moss.receiveShadow=true;art.add(moss);
  var bronze=new T.MeshStandardMaterial({color:0x786448,roughness:.9,metalness:.48});
  var plate=new T.Mesh(new T.BoxGeometry(.46,.22,.018),bronze);plate.position.set(0,.615,1.024);plate.castShadow=true;art.add(plate);
  var canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  var ctx=canvas.getContext('2d');
  if(ctx){
    ctx.fillStyle='#25221c';ctx.fillRect(0,0,512,256);
    ctx.strokeStyle='#786448';ctx.lineWidth=3;ctx.strokeRect(8,8,496,240);
    ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#fff0bd';
    var size=192,metrics,ascent,descent;
    do{
      ctx.font='900 '+size+'px "Noto Sans CJK SC","Source Han Sans SC","Microsoft YaHei","PingFang SC","Heiti SC",sans-serif';
      metrics=ctx.measureText('古井');
      ascent=metrics.actualBoundingBoxAscent===undefined?size*.88:metrics.actualBoundingBoxAscent;
      descent=metrics.actualBoundingBoxDescent===undefined?size*.12:metrics.actualBoundingBoxDescent;
      if(metrics.width<=448&&ascent+descent<=208)break;
      size-=2;
    }while(size>2);
    ctx.fillText('古井',256,128+(ascent-descent)/2);
    var tex=new T.CanvasTexture(canvas);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;
    var face=new T.Mesh(new T.PlaneGeometry(.446,.206),new T.MeshStandardMaterial({map:tex,roughness:.95,metalness:.05,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.025}));face.position.set(0,.615,1.034);art.add(face);
  }
  return art;
};
})();
;
// Shared by the courtyard animals and independently summoned companions.
(function(){
 'use strict';
 // Radial bounds include the furthest vertex across each walk and response
 // clip, so a turn in place cannot swing the muzzle through a stool.
 const radius={cat:.38,shiba:.48,dog:.48,husky:.63,crane:.79};
 const reach={cat:.74,shiba:.90,dog:.90,husky:1,crane:1.16};
 const response={cat:'Pet_Response',shiba:'Idle_2',dog:'Idle_2',husky:'Idle_2_HeadLow'};
 const words={
  'zh-CN':['抚摸','仙鹤','轻抚仙鹤','这里有点挤，换个空处再试吧。','走近一点，停下后再抚摸。','唤来抚摸','等我','跟上','等候中','在空地奔跑，仙鹤会展翅跟随。'],
  'zh-TW':['撫摸','仙鶴','輕撫仙鶴','這裡有點擠，換個空處再試吧。','走近一點，停下後再撫摸。','喚來撫摸','等我','跟上','等候中','在空地奔跑，仙鶴會展翅跟隨。'],
  en:['Pet','Crane','Greet the crane','Find a little more room.','Step closer and stand still.','Call & pet','Stay','Follow','Waiting','Run in an open area to see the crane take flight.'],
  ja:['なでる','丹頂鶴','鶴をなでる','広い場所でお試しください。','近づいて立ち止まってください。','呼んでなでる','待て','ついてきて','待機中','広い場所で走ると鶴が飛んでついてきます。'],
  ko:['쓰다듬기','두루미','두루미 쓰다듬기','조금 더 넓은 곳에서 시도하세요.','가까이 다가가 멈춰 주세요.','불러서 쓰다듬기','기다려','따라와','기다리는 중','넓은 곳에서 달리면 두루미가 날아와요.']
 };
 function labels(){return words[window.TempleI18n?.locale]||words['zh-CN'];}
 function gap(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
 }
 // Player seat exemptions must never propagate to animals. Use each actual
 // stool's model centre, not the monk's slightly offset sitting position.
 function clear(nav,id,a,b=a){
  if(!radius[id])return true;
  const tree=nav.templeSceneLayout?.props?.wishingTree?.position;
  if(!tree)return true;
  const pad=radius[id]+.07;
  if(gap(tree[0],tree[2],a,b)<6.86+pad)return false;
  const furniture=nav.petFurniture;
  if(furniture){
   const {table,seats}=furniture;
   if(gap(table.x,table.z,a,b)<table.radius+pad)return false;
   for(const seat of seats)if(gap(seat.x,seat.modelZ,a,b)<.33+pad)return false;
  }
  return true;
 }
 function unpose(a){
  if(!a.gesture)return;
  for(const {bone,base} of a.gesture)bone.quaternion.copy(base);
  a.gesture=null;
 }
 function greet(a,id,t,k){
  if(k<=.001||id==='crane')return;
  const cat=id==='cat';
  if(!a.bones)a.bones=['Head',cat?'Tail01':'Tail1',cat?'Tail02':'Tail2'].map(n=>a.model.getObjectByName(n));
  const {bones}=a;a.gesture=[];
  for(let i=0;i<bones.length;i++){
   const bone=bones[i];if(!bone)continue;
   a.gesture.push({bone,base:bone.quaternion.clone()});
   if(i===0){bone.rotateX((cat?-.11:.10)*k);bone.rotateY(.07*k*Math.sin(3*t));}
   else bone.rotateZ(k*(cat?.18:.39)*Math.sin((cat?5:15)*t-i*.6));
  }
 }
 const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
 function create(T,world,nav,player,pets,residents,toast){
  const root=player.root,head=new T.Vector3(),focus=new T.Vector3();
  let current=null,heart=null,zoom=0,viewAngle=0;
  function symbol(){
   const h=new T.Shape();h.moveTo(0,-.86);
   h.bezierCurveTo(-.2,-.62,-1,.02,-.82,.49);h.bezierCurveTo(-.67,.94,-.21,.86,0,.54);
   h.bezierCurveTo(.21,.86,.67,.94,.82,.49);h.bezierCurveTo(1,.02,.2,-.62,0,-.86);
   const mesh=new T.Mesh(new T.ShapeGeometry(h,9),new T.MeshBasicMaterial({color:0xff7059,side:T.DoubleSide,transparent:true,toneMapped:false,depthWrite:false}));
   mesh.name='Companion greeting';world.scene.add(mesh);return mesh;
  }
  function select(nearTree=false){
   const pos=root.position,local=pets.companion;
   const animal=residents.nearest(pos);
   if(animal?.spec.kind==='alpaca')return animal;
   if(nearTree)return animal&&pos.distanceTo(animal.anchor.position)<1.8?animal:null;
   if(!local||local.flight>.08)return animal;
   const p=local.anchor.position;
   const distance=Math.hypot(pos.x-p.x,pos.z-p.z);
   if(distance>3.3||Math.abs(p.y-pos.y)>.65)return animal;
   if(animal&&pos.distanceTo(animal.anchor.position)<distance+.2)return animal;
   return nav.templeCanTravel(pos.x,pos.z,p.x,p.z,'')?local:animal;
  }
  function pick(event,camera,canvas){
   const r=canvas.getBoundingClientRect();
   const ray=new T.Raycaster();
   ray.layers.enable(1);
   ray.setFromCamera(new T.Vector2(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height),camera);
   let target=null,first=Infinity;
   for(const a of [pets.companion,residents.nearest(root.position)]){
    if(!a||a.spec.kind==='alpaca'||a.flight>.08||a.anchor.position.distanceTo(root.position)>3.3)continue;
    const hit=ray.intersectObject(a.model,true)[0];
    if(hit&&hit.distance<first){target=a;first=hit.distance;}
   }
   return target;
  }
  function describe(s){
   if(!s.personal)return residents.nearbyText(s);
   const l=labels();return {button:l[0],title:s.spec.id==='crane'?l[2]:l[0]+' · '+pets.name(s.spec.id)};
  }
  function valid(a,point,yaw){
   const p=a.anchor.position;
   if(!clear(nav,a.spec.id,p,point)||!nav.templeCanTravel(p.x,p.z,point.x,point.z,''))return false;
   if(!a.personal)return residents.allowsAnimalStep(a,point.x,point.z,yaw,root.position);
   if(!residents.canTravel(p.x,p.z,point.x,point.z,null))return false;
   return residents.canOccupy(point.x,point.z,null);
  }
  function play(a,name,once=false){
   const clip=a.actions?.get(name);if(!clip||clip===a.action)return;
   a.action?.fadeOut(.14);a.action=clip;
   clip.reset().setEffectiveTimeScale(1).setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);
   clip.clampWhenFinished=once;clip.fadeIn(.14).play();
  }
  function end(){
   if(!current)return;
   const {a}=current;current=null;
   a.caring=false;unpose(a);a.response=0;a.moving=false;
   if(!a.personal)a.wait=a.spec.rest||2;
   if(a.anchor.parent)play(a,'Idle');
   if(heart)heart.visible=false;
  }
  function begin(a){
   if(!a)return false;
   if(current)return true;
   const pos=root.position,p=a.anchor.position,id=a.spec.id,dist=Math.hypot(p.x-pos.x,p.z-pos.z);
   if(!reach[id]||!a.anchor.parent||dist>4.8||Math.abs(p.y-pos.y)>.65||a.flight>.1){toast(labels()[4]);return true;}
   const bearing=Math.atan2(p.x-pos.x,p.z-pos.z);
   for(const offset of [0,.34,-.34,.69,-.69,1.02,-1.02]){
    const yaw=bearing+offset;
    const destination=new T.Vector3(pos.x+Math.sin(yaw)*reach[id],0,pos.z+Math.cos(yaw)*reach[id]);
    destination.y=nav.templeGroundHeight(destination.x,destination.z);
    if(!Number.isFinite(destination.y)||Math.abs(destination.y-pos.y)>.13)continue;
    if(!valid(a,destination,yaw+Math.PI)||!nav.templeCanTravel(pos.x,pos.z,destination.x,destination.z,''))continue;
    if(gap(pos.x,pos.z,p,destination)<Math.min(dist-.001,reach[id]-.15))continue;
    a.caring=true;unpose(a);
    current={a,id,destination,yaw,elapsed:0,wait:0,origin:pos.clone()};
    if(a.personal)pets.wait(false);
    return true;
   }
   toast(labels()[3]);return true;
  }
  function update(dt,time,camera,allowed){
   if(!allowed||current&&(!current.a.anchor.parent||root.position.distanceTo(current.origin)>.18))end();
   zoom=T.MathUtils.damp(zoom,current?1:0,6,dt);
   if(!current)return;
   const c=current,{a,id,yaw,destination}=c,p=a.anchor.position;
   if(!c.wait&&!c.elapsed){
    const side=Math.sin(Math.atan2(camera.position.x-root.position.x,camera.position.z-root.position.z)-yaw)>=0?1:-1;
    viewAngle=yaw+side*1.79;
   }
   const dx=destination.x-p.x,dz=destination.z-p.z,dist=Math.hypot(dx,dz),moving=dist>.005;
   const turn=moving&&dist>.20?Math.atan2(dx,dz):yaw+Math.PI;
   const nextYaw=a.model.rotation.y+angle(turn-a.model.rotation.y)*Math.min(1,dt*11);
   root.rotation.y+=angle(yaw-.235-root.rotation.y)*Math.min(1,dt*10);
   focus.copy(root.position).lerp(p,.46);focus.y=root.position.y+(id==='crane'?1.02:.67);
   unpose(a);
   if(moving){
    const step=Math.min(1,dt*(id==='crane'?1.25:1.6)/dist);
    const next={x:p.x+dx*step,z:p.z+dz*step};
    if(!valid(a,next,nextYaw)){end();toast(labels()[3]);return;}
    p.set(next.x,nav.templeGroundHeight(next.x,next.z),next.z);
   }
   a.model.rotation.y=nextYaw;
   if(moving||Math.abs(angle(yaw+Math.PI-nextYaw))>.065||Math.abs(angle(yaw-.235-root.rotation.y))>.08){
    if((c.wait+=dt)>4.5){end();return;}
    play(a,moving?'Walk':'Idle');a.mixer?.update(dt);
    a.crane?.update(dt,{flight:0,speed:moving?1.25:0,pet:0,time});return;
   }
   if(!c.elapsed){
    play(a,response[id]||'Idle',true);
    if(!a.personal)residents.interacted(a);
   }
   c.elapsed+=dt;
   const duration=id==='crane'?2.8:(a.action?.getClip().duration||2.4);
   const progress=Math.min(1,c.elapsed/duration),lift=Math.sin(Math.PI*progress);
   a.mixer?.update(dt);greet(a,id,time,lift);
   if(a.crane){
    a.crane.update(dt,{flight:0,speed:0,pet:progress,time});a.crane.getCrown(head);
   }else{
    const bone=a.model.getObjectByName('Head');
    if(bone)bone.getWorldPosition(head);else head.copy(p).add(new T.Vector3(0,.5,0));
   }
   player.petPose(time,progress,head,id);
   if(progress>.27&&progress<.94){
    const u=(progress-.27)/.67;
    heart??=symbol();heart.visible=true;heart.quaternion.copy(camera.quaternion);
    heart.position.copy(head);heart.position.y+=.34+u*.43;
    heart.scale.setScalar((.071+.018*Math.sin(u*Math.PI))*Math.min(1,u*7));
    heart.material.opacity=Math.min(1,(1-u)*4);
   }else if(heart)heart.visible=false;
   if(progress>=1)end();
  }
  function dispose(){end();if(heart){heart.removeFromParent();heart.material.dispose();heart.geometry.dispose();}}
  return {select,pick,describe,begin,update,dispose,focus,get viewAngle(){return viewAngle;},get zoom(){return zoom;},get active(){return !!current;}};
 }
 window.TempleCare={create,clear,labels,unpose,greet,reach};
})();
;
/* Asian elephant family. Local +Z is forward. The feet and trunk are
   continuous skins attached to moving joints, with a terrain sample per sole. */
(function(){
 'use strict';
 const {sin,cos,max,min,sqrt,PI}=Math,TAU=2*PI,mix=(a,b,t)=>a+(b-a)*t;
 const clamp=x=>min(1,max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
 const band=(p,a,b,c,d)=>ease((p-a)/(b-a))*ease((d-p)/(d-c));
 const skins=new WeakMap();
 function leather(T){
  if(skins.has(T))return skins.get(T);
  const n=128,bytes=new Uint8Array(n*n*4);
  let seed=803;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const u=x*TAU/n,v=y*TAU/n;
   const wrinkle=sin(14*v+sin(7*u+sin(6*v))+2*sin(u*3+v));
   const m=245+((seed>>>24)-128)*.069-23*max(0,wrinkle)**4-10*max(0,sin(13*u+2*sin(4*v)+sin(3*u+4*v)))**6;
   const i=4*(y*n+x);bytes[i]=bytes[i+1]=bytes[i+2]=min(255,m);bytes[i+3]=255;
  }
  const tex=new T.DataTexture(bytes,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  const data={mat:new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.93}),count:0};
  skins.set(T,data);return data;
 }
 function create(T,kind){
  const calf=kind==='calf',bull=kind==='father',scale=calf?.53:bull?1:.91;
  const phase=calf?2.76:bull?.3:5.61;
  const V=(x,y,z)=>new T.Vector3(x,y,z),C=n=>new T.Color(n);
  const tint=C(calf?0xae9e94:bull?0x918f92:0xa19a97);
  const rose=C(calf?0xe5aaa0:0xdb9d88),coal=C(0x372e31),nail=C(0xbaa692);
  const shade=(q,m=0,c=rose)=>tint.clone().lerp(c,m).multiplyScalar(q);
  const shared=leather(T);shared.count++;
  const model=new T.Group(),body=new T.Group(),head=new T.Group();
  model.name='Asian elephant · '+kind;model.scale.setScalar(scale);model.add(body);body.add(head);
  const geometries=[],batch=()=>({p:[],colors:[],uv:[],ix:[]});
  let seed=153;const random=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296);
  function point(b,x,y,z,c,u,v){
   b.p.push(x,y,z);b.colors.push(c.r,c.g,c.b);b.uv.push(u??(x+.43*z)*1.4,v??(y+.18*z)*1.4);
  }
  function connect(b,start,n,rows,reverse=false){
   for(let j=0;j<rows;j++)for(let k=0;k<n;k++){
    const a=start+j*n+k,l=start+j*n+(k+1)%n;
    if(reverse)b.ix.push(a,a+n,l,l,a+n,l+n);else b.ix.push(a,l,a+n,l,l+n,a+n);
   }
  }
  function mesh(parent,b,name){
   const g=new T.BufferGeometry();geometries.push(g);
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.ix);g.computeVertexNormals();
   const o=new T.Mesh(g,shared.mat);o.name=name;o.layers.set(1);o.receiveShadow=true;parent.add(o);return o;
  }
  // A closed succession of cross-sections. Heights, girths and asymmetric
  // temple, cheek, brow and rump profiles are authored independently.
  function shape(b,n,sections,vertex,rev=false){
   const start=b.p.length/3;
   for(let j=0;j<sections;j++)for(let i=0;i<n;i++)vertex(j,i*TAU/n);
   connect(b,start,n,sections-1,rev);
  }
  function oval(b,x,y,z,rx,ry,rz,color,n=9,m=6,rot=0,tilt=0){
   shape(b,n,m+1,(j,a)=>{
    const t=j*PI/m,s=sin(t),ux=cos(a)*rx*s,uy=-cos(t)*ry,uz=-sin(a)*rz*s;
    const dx=ux*cos(tilt)-uy*sin(tilt),dy=uy*cos(tilt)+ux*sin(tilt);
    point(b,x+dx*cos(rot)+uz*sin(rot),y+dy,z+uz*cos(rot)-dx*sin(rot),color);
   });
  }
  function cord(b,arr,n,col){
   const p=arr.map(q=>V(...q)),t=V(),u=V(),v=V();
   const base=Math.abs(arr[0][0]-arr.at(-1)[0])>Math.abs(arr[0][2]-arr.at(-1)[2])+.06?V(0,0,1):V(1,0,0);
   shape(b,n,p.length,(j,a)=>{
    const r=arr[j][3];t.subVectors(p[min(j+1,p.length-1)],p[max(j-1,0)]).normalize();
    v.crossVectors(t,base).normalize();u.crossVectors(v,t);
    const x=r*cos(a),y=r*sin(a),q=p[j];
    point(b,q.x+x*u.x+y*v.x,q.y+x*u.y+y*v.y,q.z+x*u.z+y*v.z,typeof col==='function'?col(j,a):col);
   });
  }
  const coat=batch();
  // z, half-width, upper back, abdomen
  const back=[[-1.68,.02,1.89,1.86],[-1.64,.23,2.16,1.57],[-1.55,.47,2.40,1.36],[-1.39,.65,2.59,1.19],[-1.2,.76,2.72,1.11],[-.97,.795,2.81,1.09],[-.74,.799,2.87,1.06],[-.52,.83,2.92,1.03],[-.26,.884,2.96,1.01],[-.01,.9,2.982,1.02],[.24,.879,2.956,1.04],[.43,.846,2.90,1.10],[.55,.82,2.85,1.14],[.62,.81,2.82,1.16],[.69,.825,2.79,1.18],[.86,.82,2.746,1.2],[1.02,.785,2.697,1.24],[1.15,.72,2.65,1.32],[1.29,.615,2.58,1.40],[1.43,.47,2.46,1.56],[1.53,.27,2.38,1.72],[1.59,.01,2.18,2.09]];
  shape(coat,28,back.length,(j,a)=>{
   let [z,r,h,l]=back[j];const s=sin(a),k=cos(a);
   h+=calf?-.07:0;
   const haunch=Math.exp(-((z+.99)**2)/.108)*(.08-.034*s)*max(0,1-1.5*s);
   const shoulder=.047*Math.exp(-((z-.91)**2)/.043);
   const f=Math.abs(k)**3*(haunch+shoulder);
   const x=(r+f)*k*(calf?1.02:1);
   const y=mix(l,h,(s+1)/2)-.032*sin(2*z)*k*k;
   point(coat,x,y,z,shade((.87+.23*s+.027*cos(11*z)+random()*.038)*(j===13?.93:1)),(a/TAU)*7,z*1.5);
  });
  mesh(body,coat,'Arched back and shoulder folds');
  // Head coordinates are relative to the joint behind the jaw.
  const crown=batch(),eyes=batch();
  const face=[[1.46,.025,1.25,.05],[1.53,.275,1.30,.32],[1.65,.405,1.34,.402],[1.83,.515,1.38,.46],[1.96,.58,1.414,.491],[2.08,.604,1.423,.510],[2.17,.600,1.424,.514],[2.25,.58,1.432,.515],[2.31,.581,1.436,.524],[2.384,.603,1.435,.532],[2.494,.606,1.423,.523],[2.655,.582,1.394,.501],[2.814,.54,1.363,.466],[2.954,.462,1.344,.38],[3.053,.351,1.34,.271],[3.10,.195,1.34,.155],[3.116,.022,1.34,.021]];
  const H=2.26,Z=1.17;
  shape(crown,28,face.length,(j,a)=>{
   const [y,r,z,d]=face[j],k=cos(a),s=-sin(a),x=r*k;
   const temple=ease((y-2.72)/.32)*Math.exp(-((Math.abs(x)-.244)**2)/.016);
   const brow=clamp((s-.2)*2)*ease((y-2.19)/.13)*ease((2.56-y)/.18);
   const freckles=random()>.81&&a>3.46&&Math.abs(x)>.3&&j<9;
   point(crown,x,y-H+temple*.069,z+d*s-Z+.023*brow,shade(.87+.16*(y-2.2)+.08*s+.035*random(),freckles?.22:0),a/TAU*5,y*1.6);
  });
  for(const s of [-1,1]){
   const rot=s*.91,ex=.412*s,ez=1.773,eye=calf?.094:.071;
   oval(crown,s*.22,.54,.225,.177,.184,.184,shade(1.08),12,8);
   oval(crown,ex,.026,ez-Z,.154,.118,.036,shade(.65,.16),13,7,rot,-s*.18);
   oval(crown,ex,.099,ez-Z+.008,.167,.063,.051,shade(1.02),12,6,rot,-s*.16);
   oval(crown,ex,-.067,ez-Z-.003,.132,.039,.056,shade(.76,.12),12,6,rot);
   oval(eyes,ex+s*.004,0,ez-Z+.006,eye*1.18,eye*.93,eye*.94,C(0x392324),15,9,rot);
   oval(eyes,ex+s*.018,.003,ez-Z+.023,eye*.89,eye*.86,eye*.85,C(0x1c1518),12,8,rot);
   oval(eyes,ex+s*.045,eye*.33,ez-Z+.02+eye*.766,.017,.016,.017,C(0xfff6e2),8,5);
   if(bull){
    oval(crown,s*.249,-.376,.614,.148,.158,.159,shade(.90,.17),11,7);
    cord(crown,[[s*.263,-.35,.62,.121],[s*.29,-.42,.713,.113],[s*.331,-.50,.816,.092],[s*.365,-.56,.946,.073],[s*.39,-.59,1.09,.053],[s*.399,-.58,1.22,.037],[s*.4,-.535,1.36,.019],[s*.393,-.474,1.448,.002]],12,(i)=>C(0xffedc7).multiplyScalar(.75+i*.033));
   }
  }
  oval(crown,0,-.61,.456,.205,.145,.258,shade(.71,.18),12,7);
  mesh(head,crown,'Twin domes and cheeks');const eyeMesh=mesh(head,eyes,'Blinking espresso eyes');
  // Sculpt both sides of each ear as a continuous tapered shell.
  const ears=[-1,1].map(s=>{
   const b=batch(),sweep=calf?.936:.89;
   const sections=[[.623,.052,.31],[.595,.013,.47],[.52,-.021,.666],[.40,-.043,.809],[.21,-.046,.934],[.063,-.058,.964],[-.058,-.063,.918],[-.181,-.066,.896],[-.266,-.062,.816],[-.381,-.025,.784],[-.49,.015,.684],[-.613,.088,.575],[-.708,.122,.433],[-.746,.20,.283]];
   shape(b,26,sections.length,(j,a)=>{
    const [y,l,h]=sections[j],t=(1+cos(a))/2,x=mix(l,h,t),lip=Math.pow(t,6),sag=Math.pow(x,2);
    const z=.10-.38*x-.228*sag-.099*y+.09*lip+.022*cos(17*y+4*x)*x+.064*sin(a)*(1-.25*x);
    const blush=.04+.23*lip+.06*max(0,sin(a))+(random()>.69?lip*.45:0);
    point(b,s*x*sweep,y,z,shade(.72+.18*t+.094*sin(a)+.038*random()+.06*cos(17*y+4*x),blush),x*1.5,y*1.5);
   },s<0);
   const m=mesh(head,b,'Scalloped pinna');m.position.set(s*.403,.132,.192);return m;
  });
  const switchHair=batch();
  cord(switchHair,[[0,0,0,.063],[0,-.15,-.122,.053],[0,-.387,-.183,.046],[0,-.66,-.222,.036],[0,-1.035,-.226,.028],[0,-1.338,-.193,.027],[0,-1.52,-.217,.017]],8,shade(.73));
  for(let i=-2;i<=2;i++)cord(switchHair,[[0,-1.34,-.195,.016],[i*.018,-1.436,-.223,.021],[i*.025,-1.561,-.257,.022],[i*.026,-1.68,-.32,.011],[i*.02,-1.74+.038*i,-.358,.002]],5,coal);
  const tail=mesh(body,switchHair,'Tail brush');tail.position.set(0,2.26,-1.49);
  const legs=[];
  for(const front of [true,false])for(const s of [-1,1]){
   const b=batch(),ox=.45*s,oz=front?.90:-.94;
   const radii=[[0,.19],[.025,.225],[.07,.245],[.139,.25],[.207,.24],[.264,.216],[.305,.203],[.36,.204],[.39,.199],[.44,.204],[.615,.21],[.736,.232],[.80,.229],[.846,.239],[.94,.243],[1.09,.27],[1.27,.316],[1.54,.384],[1.815,.406],[2.014,.329],[2.24,.01]];
   shape(b,16,radii.length,(j,a)=>{
    const [y,r]=radii[j],bulk=(front?.982:1.11),g=ease((y-.32)/1.1);
    const x=r*cos(a)*mix(1,bulk,g)-.04*s*g;
    const z=-r*sin(a)*(1.057+g*(front?.02:.13))+(front?.045:-.048)*sin(y*1.8);
    point(b,x,y,z,shade((j===6||j===8||j===12?.78:.94)-.19*ease((y-.40)/.57)+.09*ease((y-1.20)/.43)+.035*random()+.061*cos(a)*s),a/TAU*2,y*1.84);
   });
   for(let i=-1.5;i<=1.5;i++){
    const a=i*.44+s*.11;
    oval(b,sin(a)*.238,.082,cos(a)*.246,.056,.064,.026,nail,8,5,a);
   }
   const m=mesh(model,b,front?'Foreleg':'Hindleg'),p=m.geometry.attributes.position;
   m.position.set(ox,0,oz);m.geometry.boundingSphere=new T.Sphere(V(0,1,0),1.8);
   const rest=new Float32Array(p.array),weights=[];
   // Ease the normals into the crease of the chest and haunch.
   const norms=m.geometry.attributes.normal;
   const normal=V(),v=V();
   for(let j=0;j<norms.count;j++){
    const x=p.getX(j)+ox,y=p.getY(j),z=p.getZ(j)+oz;
    const k=ease((y-1.14)/.36)*ease((s*x-.38)/.33);
    if(k>0){
     normal.fromBufferAttribute(norms,j).lerp(v.set(x,y-2,z*.31).normalize(),k).normalize();
     norms.setXYZ(j,normal.x,normal.y,normal.z);
    }
   }
   const normals=new Float32Array(norms.array);
   for(let i=0;i<p.count;i++){
    const h=rest[3*i+1],a=1-ease((h-.19)/1.46);
    weights.push(a,sin(PI*clamp((h-.16)/1.38)),ease((h-.22)/1.19));
   }
   p.setUsage(T.DynamicDrawUsage);
   legs.push({front,s,ox,oz,m,p,rest,weights,normals,norms,sole:V()});
  }
  const trunkBand=batch(),N=14,M=42;
  const centers=Array.from({length:M+1},()=>V());
  const offsets=[];
  shape(trunkBand,N,M+1,(i,a)=>{
   const t=i/M,wrinkle=i%2===0?.011*max(.38,1-t):0;
   const r=.066+.071*(1-t)+.116*(1-t)**4+.019*t**22-wrinkle;
   offsets.push(cos(a)*r,sin(a)*r*.93);
   point(trunkBand,cos(a)*r,sin(a)*r,-i/M,shade((i%2?.997:.84)+.034*random(),t**3*.32+(random()>.84?.205:0)),a/TAU,t*3.5);
  });
  const trunk=mesh(head,trunkBand,'Prehensile trunk'),tp=trunk.geometry.attributes.position;
  tp.setUsage(T.DynamicDrawUsage);trunk.geometry.boundingSphere=new T.Sphere(V(0,-.26,1.14),2.88);
  const nose=batch();
  oval(nose,0,0,0,.086,.078,.028,shade(.89,.55),12,7);
  for(const s of [-1,1])oval(nose,s*.034,0,.022,.023,.035,.010,coal,8,6);
  oval(nose,0,.055,.018,.033,.024,.033,shade(.82,.52));
  const tip=mesh(head,nose,'Twin nostrils');
  const nodes=Array.from({length:7},()=>V()),path=new T.CatmullRomCurve3(nodes,false,'catmullrom',.48);
  const axis=V(1,0,0),vertical=V(),horizontal=V(),tangent=V(),basis=new T.Matrix4();
  const hang=[[2.266,1.773],[1.921,1.994],[1.55,2.115],[1.15,2.126],[.745,2.10],[.459,2.206],[.442,2.449]];
  const drink=[[2.266,1.773],[1.921,1.994],[1.55,2.115],[1.15,2.139],[.752,2.20],[.389,2.34],[.098,2.53]];
  const lift=[[2.266,1.773],[2.143,2.119],[2.133,2.50],[2.231,2.844],[2.538,3.013],[2.88,2.946],[3.2,2.69]];
  const smell=[[2.266,1.773],[1.934,1.996],[1.688,2.193],[1.63,2.57],[1.757,2.942],[2.023,3.103],[2.289,3.065]];
  const curl=[[2.266,1.773],[1.940,2.035],[1.58,2.221],[1.235,2.35],[1.024,2.17],[1.108,1.853],[1.375,1.678]];
  function bend(t,up,down,reach,feed,swing,ground){
   // Raise a full length trunk in an outward arc, never shortening it
   // straight through the tusks during the change in direction.
   const bendOut=4*up*(1-up);
   for(let i=0;i<7;i++){
    const k=i/6,w=k*k;
    const q=hang[i],a=drink[i],b=lift[i],c=smell[i],e=curl[i];
    const y=q[0]+(a[0]-q[0])*down+(b[0]-q[0])*up+(c[0]-q[0])*reach+(e[0]-q[0])*feed;
    const z=q[1]+(a[1]-q[1])*down+(b[1]-q[1])*up+(c[1]-q[1])*reach+(e[1]-q[1])*feed;
    const outward=(c[1]-(b[1]+q[1])*.5)*bendOut;
    nodes[i].set(swing*w,y-H+ground*w*down+(c[0]-(b[0]+q[0])*.5)*bendOut*.79,z-Z+outward+.064*sin(2*t-k)*w*(1-up-down));
   }
   // Turn the tip through the outward tangent when the elephant lifts
   // its trunk from the water. The down and up tangents are nearly opposed.
   const theta=-.07+2.32*up-.92*down+1.78*reach+2.21*feed+.34*bendOut;
   const length=.243+.166*up+.106*down+.024*reach+.077*feed;
   nodes[5].y=nodes[6].y-length*sin(theta);nodes[5].z=nodes[6].z-length*cos(theta);
   const arch=4*(up*down+feed*down);
   nodes[4].z-=.19*arch;nodes[4].y-=.03*arch;
   for(let j=0;j<=M;j++)path.getPoint(j/M,centers[j]);
   for(let j=0;j<=M;j++){
    const p=centers[j];tangent.subVectors(centers[min(M,j+1)],centers[max(0,j-1)]).normalize();
    vertical.crossVectors(tangent,axis).normalize();horizontal.crossVectors(vertical,tangent);
    for(let k=j*N;k<(j+1)*N;k++){
     const a=offsets[2*k],b=offsets[2*k+1];
     tp.setXYZ(k,p.x+a*horizontal.x+b*vertical.x,p.y+a*horizontal.y+b*vertical.y,p.z+a*horizontal.z+b*vertical.z);
    }
   }
   tip.position.copy(centers[M]);tip.quaternion.setFromRotationMatrix(basis.makeBasis(horizontal,vertical,tangent));
   tp.needsUpdate=true;trunk.geometry.computeVertexNormals();
  }
  let elapsed=0,pace=0,turn=0,disposed=false;
  function update(dt,{time,gait=0,speed=0,yawRate=0,action='idle',progress=0,look=0,feet,detail=1}={}){
   if(disposed)return;
   elapsed=Number.isFinite(time)?time:elapsed+dt;
   const t=elapsed*(calf?1.21:1)+phase,p=clamp(progress);
   pace+=(clamp(speed/(.78*scale))-pace)*(1-Math.exp(-dt*9));
   turn+=(max(-1,min(1,yawRate))*(1-pace)-turn)*(1-Math.exp(-dt*12));
   const cycle=gait/(scale*2.035),step=cycle*TAU;
   const amt=band(p,0,.26,.71,1),spray=action==='spray',graze=action==='graze';
   const play=action==='play'?amt:0,rest=action==='rest'?amt:0,greet=action==='greet'?amt:0;
   const dust=action==='dust'?amt:0;
   const up=spray?band(p,.25,.48,.74,.98):action==='trumpet'?amt:play*(.43+.26*sin(t*4));
   const down=spray?band(p,0,.125,.25,.48):graze?band(p,0,.18,.41,.69):dust*ease((.54-p)/.27);
   const feed=graze?band(p,.41,.69,.82,1):0;
   const reach=action==='sniff'?amt:greet*.9;
   const blink=1-.96*max(0,cos(t*1.38))**164;
   const bob=.012*sin(1.96*t)+pace*.032*cos(2*step+.2)-.11*rest+.093*play*sin(5*t);
   const sway=.43*pace*sin(step)+.112*sin(t*2.07)+.25*play*sin(5*t);
   let avg=0;
   const height=(x,z,i)=>(typeof feet==='function'?feet(x*scale,z*scale):feet?.[i])||0;
   for(let i=0;i<4;i++){
    const {s,front,ox,oz,sole,p:buffer,rest:base,weights,normals,norms}=legs[i];
    const u=(cycle+(s===1?.5:0)+(front?.77:0))%1,w=clamp((u-.61)/.39);
    const swing=sin(PI*w)**2;
    const stomp=play*max(0,sin(5*t+s*1.46))**2*(front?.284:.121);
    // The front and rear feet step in opposite arcs on a pivot.
    const phaseOffset=u<.61?1-2*u/.61:2*ease(w)-1;
    const dx=turn*oz*.194*phaseOffset;
    const dz=(pace*.62-turn*ox*.194)*phaseOffset+stomp*.41;
    const floor=height(ox+dx,oz+dz,i)/scale;
    const lift=floor+(.161*pace+.122*Math.abs(turn))*swing+stomp;
    avg+=floor*.25;
    sole.set(ox+dx,lift,oz+dz);
    for(let j=0;j<base.length;j+=3){
     const k=weights[j],b=weights[j+1],c=weights[j+2];
     // Differential of the longitudinal shear, applied to the bind normals.
     if(detail&&j<16*21*3){
      const ny=normals[j+1]+(normals[j]*dx+normals[j+2]*dz)*b*.93;
      const d=1/sqrt(1+(ny-normals[j+1])*(ny+normals[j+1]));
      norms.setXYZ(j/3,normals[j]*d,ny*d,normals[j+2]*d);
     }
     buffer.setXYZ(j/3,base[j]+dx*k+s*.027*b*pace,base[j+1]+lift*k+bob*c,base[j+2]+k*dz+b*((front?-.126:.172)*pace*swing+stomp*(front?.37:-.45)));
    }
    buffer.needsUpdate=true;if(detail)norms.needsUpdate=true;
   }
   body.position.set(.035*pace*sin(step),bob+avg,0);
   head.position.set(0,H,Z);
   head.rotation.set((.017*sin(t*1.41)+.043*pace*sin(step)-.045*up+.084*rest+.045*greet*sin(t*4))*(1-down),max(-.32,min(.32,look))*.78*(1-down)*(1-up*.7)+.026*sin(t*1.5),.028*sin(t*1.3)+.034*pace*sin(step)+dust*.105*sin(t*5));
   eyeMesh.scale.y=blink*(1-.8*rest);
   for(let i=0;i<2;i++){
    const s=i?1:-1;
    ears[i].rotation.y=s*(.085+.089*sin(t*1.97+.29*s)+.086*pace*cos(step)+(.24*up+.31*play+.28*greet+.28*dust+.18*max(0,sin(t*.83))**5)*sin(8*t+s*.61)-.195*up);
    ears[i].rotation.z=s*(.05*sin(t*2+.36*s)-.056*rest);
   }
   tail.rotation.z=.181*sin(2*t)+pace*.112*sin(step)+(.112+.123*play)*sin(3.11*t);
   tail.rotation.x=.055+.042*sin(t*3.28)+.058*pace*(1+sin(step));
   const ground=down?max(-.17,min(.26,(typeof feet==='function'?height(0,2.53,0)/scale-avg:0)-bob)):0;
   bend(t,up,down,reach,feed,(sway+.20*greet*sin(t*3))*(1-down)*(1-up*.84)*(1-feed),ground);
  }
  function getTip(position,direction){
   tip.localToWorld(position.set(0,0,.035));direction.set(0,0,1).transformDirection(tip.matrixWorld);return position;
  }
  function getFeet(points){
   model.updateWorldMatrix(true,false);
   for(let i=0;i<4;i++)points[i].copy(legs[i].sole).applyMatrix4(model.matrixWorld);
   return points;
  }
  function dispose(){
   if(disposed)return;disposed=true;
   model.removeFromParent();for(const g of geometries)g.dispose();
   if(--shared.count===0){shared.mat.map.dispose();shared.mat.dispose();skins.delete(T);}
  }
  update(0);return {model,update,getFeet,getTip,dispose};
 }
 window.TempleElephant={create};
})();;
/* Ballistic trunk spray, water displaced by feet, and concentric waves.
   All three animals share one droplet batch and one ripple batch. */
(function(){
 'use strict';
 function create(T,world,shore){
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const cap=reduced?540:1100,waves=30,segments=26,tau=Math.PI*2,gravity=9.81;
  const {abs,max,min,sin,cos,sqrt,hypot}=Math;
  const clamp=v=>max(0,min(1,v)),V=()=>new T.Vector3();
  // The beach moves by up to 12 cm with the tide. Match the existing
  // ocean's vertex shader, then interpolate on its actual two triangles
  // per cell. Sampling a continuous sine at each splash would make the
  // foam hover above some crests and disappear into others.
  const ocean=world.scene.getObjectByName('Unbroken ocean horizon');
  const pos=ocean?.geometry?.attributes.position,coast=ocean?.geometry?.attributes.coast;
  const seaY=pos?.getY(0),originZ=pos?.getZ(0);
  let stride=1,timeAtSea=0,tide=0,frameId=0;
  if(coast)while(stride<coast.count&&coast.getX(stride)>coast.getX(stride-1))stride++;
  const sectors=(coast?.count||0)/stride;
  const radius=new Float32Array(pos?.count||0),levels=new Float32Array(radius.length),stamp=new Uint32Array(radius.length);
  for(let i=0;i<radius.length;i++)radius[i]=hypot(pos.getX(i),pos.getZ(i)-originZ);
  function vertex(i){
   if(stamp[i]===frameId)return levels[i];
   const x=pos.getX(i),z=pos.getZ(i),r=coast.getX(i),t=timeAtSea;
   const k=clamp((r-4)/41),deep=k*k*(3-2*k);
   const near=.082*sin(.69*r+1.04*t+.76*sin(.037*x+.019*z)+.30*sin(-.021*x+.048*z-.17*t));
   const far=.065*sin(.21*x+.14*z-.72*t);
   levels[i]=tide+near+(far-near)*deep;stamp[i]=frameId;return levels[i];
  }
  function height(x,z){
   if(!coast)return shore.height(x,z);
   const depth=shore.depth(x,z);
   if(!(depth>-.121))return NaN;
   // Resolve the radial sector first. In the basis of its two rays the
   // four vertices are (R,0), (0,S), (R+d,0), (0,S+d).
   const f=(Math.atan2(z-originZ,x)/tau+1)*sectors,n=Math.floor(f);
   let a=(n%sectors)*stride,b=((n+1)%sectors)*stride;
   const angular=tau/sectors,scaled=hypot(x,z-originZ)/sin(angular);
   const u=scaled*sin((n+1-f)*angular),v=scaled*sin((f-n)*angular);
   const end=a+stride-2;
   while(a<end&&u/radius[a+1]+v/radius[b+1]>1){a++;b++;}
   const s=v/radius[b],p=u/radius[a+1];
   let dy;
   if(s+p<=1){
    const q=(u-(1-s)*radius[a])/(radius[a+1]-radius[a]);
    dy=(1-s-q)*vertex(a)+s*vertex(b)+q*vertex(a+1);
   }else{
    const q=(v-(1-p)*radius[b])/(radius[b+1]-radius[b]);
    dy=(1-p-q)*vertex(b)+p*vertex(a+1)+q*vertex(b+1);
   }
   return depth+dy>.005?seaY+dy:NaN;
  }
  const group=new T.Group();group.name='Elephants · spray and wakes';world.scene.add(group);
  const stats={activeDrops:0,activeRipples:0,emitted:0,rings:0,impacts:0,sprays:0,bodyHits:0,footfalls:0,draws:0};
  let seed=9411338;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function attr(g,name,n,dim){
   const a=new T.BufferAttribute(new Float32Array(n*dim),dim).setUsage(T.DynamicDrawUsage);
   g.setAttribute(name,a);return a;
  }
  function flush(a,n){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}
  function batch(g,mat,name,order){
   const o=new T.Mesh(g,mat);o.name=name;o.renderOrder=order;o.layers.set(1);
   o.visible=false;o.frustumCulled=false;group.add(o);return o;
  }
  // Camera-facing ellipses stretch along projected velocity, retaining a round
  // glint at the apex and breaking up into thin streaks on the descent.
  const gd=new T.BufferGeometry(),positions=attr(gd,'position',cap*4,3);
  const velocity=attr(gd,'waterVelocity',cap*4,4),life=attr(gd,'waterFade',cap*4,2);
  const corners=[],indices=[];
  for(let i=0;i<cap*4;i+=4){
   corners.push(-1,-1,1,-1,1,1,-1,1);indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  gd.setIndex(indices);gd.setAttribute('uv',new T.Float32BufferAttribute(corners,2));
  const tint=new T.Color();
  const drops=batch(gd,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{waterTint:{value:tint}},
   vertexShader:`
    attribute vec4 waterVelocity;
    attribute vec2 waterFade;
    varying vec2 bead;
    varying vec2 fade;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     vec2 velocity=(mat3(modelViewMatrix)*waterVelocity.xyz).xy;
     float speed=length(velocity);
     vec2 axis=speed>.001?velocity/speed:vec2(0.,1.);
     float r=waterVelocity.w;
     vec2 circle=vec2(axis.y,-axis.x)*uv.x+axis*uv.y;
     p.xy+=circle*r+axis*uv.y*min(.078,speed*.008);
     bead=circle;fade=waterFade;fade.x*=smoothstep(.3,1.5,-p.z);
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform vec3 waterTint;
    varying vec2 bead;
    varying vec2 fade;
    void main(){
     float d=dot(bead,bead);
     float rim=1.-smoothstep(.58,1.,d);
     vec2 q=bead-vec2(-.26,.37);
     float glint=(1.-smoothstep(.0,.38,dot(q,q)))*fade.y;
     float alpha=fade.x*rim*(.58+.35*d+.5*glint);
     vec3 hue=mix(vec3(.18,.55,.73),vec3(.64,.9,1.),.46+.35*bead.y+.2*d);
     gl_FragColor=vec4((hue+1.6*glint)*waterTint,min(1.,alpha));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  }),'Sunlit spray',4);
  const gw=new T.BufferGeometry(),frame=attr(gw,'position',segments*waves*3,3);
  const foam=attr(gw,'color',segments*waves*3,4),faces=[];
  const xs=[],zs=[];
  for(let i=0;i<segments;i++){xs.push(sin(i*tau/segments));zs.push(cos(i*tau/segments));}
  for(let i=0;i<waves;i++)for(let j=0;j<segments;j++){
   const l=(i*segments+j)*3,r=(i*segments+(j+1)%segments)*3;
   faces.push(l,l+1,r,r,l+1,r+1,l+1,l+2,r+1,r+1,l+2,r+2);
  }
  gw.setIndex(faces);
  const wakes=batch(gw,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}),'Wading ripples',3);
  wakes.material.forceSinglePass=true;
  const pool=Array.from({length:cap},()=>({})),circles=Array.from({length:waves},()=>({}));
  let count=0,nWave=0,closed=false,quality=1;
  function spawn(x,y,z,vx,vy,vz,size,alpha,source,delay=0){
   if(count>=cap)return;
   const d=pool[count++];stats.emitted++;
   d.x=x+vx*delay;d.y=y+vy*delay-.5*gravity*delay*delay;d.z=z+vz*delay;
   d.vx=vx;d.vy=vy-gravity*delay;d.vz=vz;
   d.radius=size;d.alpha=alpha;d.owner=source;d.age=delay;d.seed=rnd()*tau;
  }
  function wave(x,z,start,end,lifetime,alpha){
   if(nWave>=waves)return;
   const q=circles[nWave++];stats.rings++;
   q.x=x;q.z=z;q.y=height(x,z)+.014;q.start=start;q.end=end;q.time=0;q.duration=lifetime;q.power=alpha;
  }
  // A soft crown rises and spreads outwards at contact. Secondary drops do
  // not spawn more crowns, so the pool stays bounded during family play.
  function kick(x,y,z,s,force){
   wave(x,z,.14*s,(.61+force*.34)*s,.75+force*.42,.36+force*.35);
   if(force>.66)wave(x,z,.12*s,.53*s,1.04,.43);
   const number=Math.floor((5+24*force)*quality);
   for(let i=0;i<number;i++){
    const a=(i+rnd())*tau/number,h=(.7+1.3*rnd())*sqrt(s);
    spawn(x+.16*s*cos(a),y+.03,z+.16*s*sin(a),cos(a)*h,(.8+force*2.8)*(.44+rnd()*.61)*sqrt(s),sin(a)*h,(.016+rnd()*.034)*s,.94,null);
   }
  }
  const tracked=Array.from({length:3},()=>({
   tip:V(),direction:V(),lastTip:V(),feet:[V(),V(),V(),V()],last:[V(),V(),V(),V()],wait:[0,0,0,0],planted:[true,true,true,true],
   initialized:false,lastAction:'',poolTimer:0,emission:0,jet:false,drip:0,forward:V(),base:V()
  }));
  function emit(dt,t,a,h){
   const {model,rig,progress:p,action}=a,s=h.scale=a.kind==='father'?1:a.kind==='calf'?.53:.91;
   h.base.copy(model.position);h.forward.set(0,0,1).applyQuaternion(model.quaternion);
   rig.getFeet(h.feet);rig.getTip(h.tip,h.direction);
   const changed=h.lastAction!==action;
   if(changed){h.lastAction=action;h.poolTimer=0;h.drip=0;}
   const playing=action==='play';
   for(let i=0;i<4;i++){
    const b=h.feet[i],prev=h.last[i],level=height(b.x,b.z);
    h.wait[i]-=dt;
    if(Number.isFinite(level)&&b.y<=level+.025){
     const dy=b.y-prev.y,travel=hypot(b.x-prev.x,b.z-prev.z);
     if(h.initialized&&h.wait[i]<=0){
      const strike=!h.planted[i]||dy<-.26*s*dt;
      if(strike||travel>.63*s*dt){
       const force=playing?1:clamp(.27+abs(dy)*.32/dt+.12*a.speed);
       kick(b.x,level,b.z,s,force);
       h.wait[i]=playing?.21:.44;stats.footfalls++;
      }else if(playing&&i<2&&dy<-.014*s*dt){
       kick(b.x,level,b.z,s,.83);h.wait[i]=.46;stats.footfalls++;
      }
     }
     h.planted[i]=true;
    }else h.planted[i]=false;
    prev.copy(b);
   }
   const spray=action==='spray',tip=h.tip,d=h.direction;
   if(spray&&p<.39){
    const water=height(tip.x,tip.z);
    h.poolTimer-=dt;
    if(tip.y<water+.04&&h.poolTimer<=0){
     wave(tip.x,tip.z,.1*s,.84*s,1.15,.75);h.poolTimer=.34;
    }else if(tip.y>water+.06&&p>.24){
     h.drip-=dt;
     if(h.drip<=0){spawn(tip.x,tip.y,tip.z,0,-.5,0,.032*s,.9,null);h.drip=.09;}
    }
   }
   if(spray&&p>=.48&&p<.74){
    if(!h.jet){h.jet=true;h.lastTip.copy(tip);h.emission=0;stats.sprays++;}
    const power=clamp(min((p-.48)*31,(.74-p)*26)),rate=quality*222;
    h.emission+=dt*rate;
    const ux=d.z/Math.max(.01,hypot(d.x,d.z)),uz=-d.x/Math.max(.01,hypot(d.x,d.z));
    while(h.emission>=1){
     const delay=(--h.emission)/rate,k=delay/dt;
     const spread=rnd()<.62?.17:.96,twist=sin((t-delay)*9)*.17;
     const speed=(5.77+.28*sin(t*15)+spread*(rnd()-.5)*2.7)*sqrt(s)*(.6+.4*power);
     const side=((rnd()-.5)*2.9*spread+twist)*sqrt(s),lift=(rnd()-.5)*1.34*spread;
     const width=s*(.027+rnd()*.033)*(spread>.5?.65:1);
     const x=tip.x+k*(h.lastTip.x-tip.x),y=tip.y+k*(h.lastTip.y-tip.y),z=tip.z+k*(h.lastTip.z-tip.z);
     spawn(x,y,z,d.x*speed+ux*side,d.y*speed+lift,d.z*speed+uz*side,width,.67+.24*power,h,delay);
    }
   }else h.jet=false;
   h.lastTip.copy(tip);h.initialized=true;
  }
  // Head and back receive the shower. Deflect droplets laterally off the hide
  // instead of passing straight through the animal to the sea below.
  function deflect(d,h){
   const s=h.scale,f=h.forward,x=(d.x-h.base.x)/s,z=(d.z-h.base.z)/s,y=(d.y-h.base.y)/s;
   if(y>3.25||y<1.83)return;
   const across=x*f.z-z*f.x,along=x*f.x+z*f.z;
   const body=(across/.91)**2+((y-1.98)/1.0)**2+(along/1.55)**2;
   const brow=(across/.60)**2+((y-2.30)/.86)**2+((along-1.40)/.56)**2;
   if(min(body,brow)>1.04)return;
   const sign=across>0?1:-1,q=sqrt(s),v=sign*(1.25+rnd()*1.7)*q;
   d.owner=null;d.vx=.28*d.vx+v*f.z;d.vz=.28*d.vz-v*f.x;
   d.vy=(.27+1.68*rnd())*q;d.radius*=.68;d.alpha*=.76;
   stats.bodyHits++;
  }
  function advance(dt){
   for(let i=count-1;i>=0;i--){
    const d=pool[i];d.age+=dt;
    d.x+=dt*d.vx;d.z+=dt*d.vz;d.y+=dt*(d.vy-gravity*.5*dt);d.vy-=gravity*dt;
    if(d.owner&&d.vy<0)deflect(d,d.owner);
    const level=d.vy<0&&(!coast||d.y<=seaY+.121)?height(d.x,d.z):NaN;
    if(d.y<=level||d.age>2.4||(coast&&d.y<seaY-.13)){
     if(d.y<=level){
      stats.impacts++;
      if(d.age>.45&&rnd()<quality*.09)wave(d.x,d.z,.02,.28+rnd()*.17,.46+rnd()*.22,.34+rnd()*.18);
     }
     pool[i]=pool[--count];pool[count]=d;
    }
   }
   for(let i=nWave-1;i>=0;i--){
    const w=circles[i];w.time+=dt;
    if(w.time>w.duration){circles[i]=circles[--nWave];circles[nWave]=w;}
   }
  }
  function draw(time,env,opacity){
   const night=env?.time==='night',dusk=env?.time==='sunset';
   if(night)tint.setRGB(.145,.24,.42);
   else if(dusk)tint.setRGB(1.1,.69,.48);
   else tint.setRGB(.95,1.12,1.22);
   if(env?.weather==='rain')tint.multiplyScalar(.76);
   for(let i=0;i<count;i++){
    const d=pool[i],r=d.radius*(1-.26*min(d.age,1));
    const flash=.3+.7*sin(d.seed+time*8.4)**4;
    const alpha=opacity*d.alpha*clamp((2.4-d.age)*3);
    for(let k=i*4;k<i*4+4;k++){
     positions.setXYZ(k,d.x,d.y,d.z);velocity.setXYZW(k,d.vx,d.vy,d.vz,r);
     life.setXY(k,alpha,flash);
    }
   }
   if(count){
    flush(positions,count*4);flush(velocity,count*4);flush(life,count*4);gd.setDrawRange(0,count*6);
   }
   wakes.material.color.copy(tint);
   for(let i=0;i<nWave;i++){
    const w=circles[i],p=w.time/w.duration;
    const r=w.start+(w.end-w.start)*(1-(1-p)**1.45);
    const brightness=w.power*opacity*clamp((1-p)*1.7);
    const width=(.032+.04*p)*min(1,w.end*1.7);
    for(let j=0;j<segments;j++){
     const phase=j*tau/segments,shine=sin(4*phase+2*time+w.x);
     const rad=r*(1+.034*shine+.022*cos(phase*7-w.z));
     const x=w.x+rad*xs[j],z=w.z+rad*zs[j];
     const surface=height(x,z),base=(i*segments+j)*3;
     const valid=Number.isFinite(surface),y=valid?surface+.014:w.y;
     const a=valid?brightness*clamp(.71+.40*shine+.17*cos(phase*2-w.z)):0;
     frame.setXYZ(base,x-width*xs[j],y,z-width*zs[j]);foam.setXYZW(base,.04,.29,.44,0);
     frame.setXYZ(base+1,x,y+.008,z);foam.setXYZW(base+1,.73,1,1,a);
     frame.setXYZ(base+2,x+width*xs[j],y,z+width*zs[j]);foam.setXYZW(base+2,.15,.42,.55,0);
    }
   }
   if(nWave){flush(frame,nWave*segments*3);flush(foam,nWave*segments*3);gw.setDrawRange(0,nWave*segments*12);}
   stats.activeDrops=count;stats.activeRipples=nWave;
   drops.visible=count>0;wakes.visible=nWave>0;stats.draws=Number(drops.visible)+Number(wakes.visible);
  }
  function update(dt,time,actors,cameraPosition,effects=1,ambienceState){
   if(closed||dt<=0)return;
   let closest=Infinity;
   for(const a of actors)if(a.rig&&a.model.visible)closest=min(closest,cameraPosition?cameraPosition.distanceToSquared(a.model.position):0);
   if(closest>=65*65){
    if(group.visible){
     count=nWave=stats.activeDrops=stats.activeRipples=stats.draws=0;
     for(const h of tracked){h.initialized=false;h.jet=false;}
     group.visible=false;
    }
    return;
   }
   const distance=sqrt(closest);group.visible=true;
   timeAtSea=ocean?.material?.uniforms?.time?.value??(reduced?0:time);
   tide=.038*sin(.24*timeAtSea);frameId++;
   quality=(reduced?.44:effects<.6?.64:1)*(distance>34?.52:1);
   dt=min(dt,.1);advance(dt);
   for(let i=0;i<actors.length;i++){
    const a=actors[i],h=tracked[i];
    if(!a.rig||!a.model.visible||!h)continue;
    // The front feet can reach the incoming wave before the hips.
    if(shore.depth(a.model.position.x,a.model.position.z)<-.68&&a.action!=='spray'&&a.action!=='play'){
     h.initialized=false;h.jet=false;continue;
    }
    emit(dt,time,a,h);
   }
   draw(time,ambienceState,clamp((65-distance)/19));
  }
  function dispose(){
   if(closed)return;closed=true;group.removeFromParent();
   for(const obj of [wakes,drops]){obj.geometry.dispose();obj.material.dispose();}
   count=nWave=stats.activeDrops=stats.activeRipples=stats.draws=0;
  }
  return {update,dispose,stats};
 }
 window.TempleSplash={create};
})();;
/* A pair of adults and a calf roam between the western meadow and the sea. */
(function(){
 'use strict';
 const {abs,max,min,sin,cos,hypot,atan2,PI}=Math;
 const clamp=(x,a,b)=>max(a,min(x,b)),angle=a=>atan2(sin(a),cos(a));
 const words={
  'zh-CN':['看大象','返回角色'],'zh-TW':['看大象','返回角色'],
  en:['Watch elephants','Back to player'],ja:['象を観察','戻る'],ko:['코끼리 보기','돌아가기']
 };
 function viewer(host,onChange){
  const panel=document.getElementById('pet-panel');
  if(!panel)return;
  const button=document.createElement('button'),exit=document.createElement('button');
  button.id='elephant-view';exit.id='elephant-exit';button.type=exit.type='button';
  const style=document.createElement('style');
  style.textContent=`
   #game #pet-panel #elephant-view{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;color:#ffedc4;background:linear-gradient(110deg,#ad91552b,#91733c09),#20463c;cursor:pointer;margin:6px 0 9px;min-height:40px;border:1px solid #d4b37796;border-radius:9px;font-size:14px;font-family:inherit;font-weight:600;letter-spacing:.04em}
   #elephant-view svg{width:24px;height:21px}
   #game #elephant-exit{display:none;position:absolute;z-index:35;left:max(14px,env(safe-area-inset-left));top:max(14px,env(safe-area-inset-top));cursor:pointer;pointer-events:auto;background:#0e302bd9;border:1px solid #ffe6a883;border-radius:24px;padding:0 16px;color:#ffefd2;font:500 14px/1.4 system-ui;height:42px}
   #game.hud-ready:is([data-view=elephants],[data-view=meadow]) #elephant-exit{display:block}
   #game.hud-ready:is([data-view=elephants],[data-view=meadow]) :is(.ritual-actions,#motion-controls,.interaction,#touch-controls,#chat-toggle,#first-visit,#room-actions,.stone-chess-near,#player-label,#speech-layer,#run-control,.topbar,.merit-panel,.bottom-bar){display:none!important}
  `;
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 28 23" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45"><path d="M2 14V9C2 4 9 3 13 5C18-1 24 4 24 9v6q0 3 2 1q2 6-4 5q-2 0-2-6l-2-1v6h-4v-5H9v5H5V10M17 4c-7 0-7 6-3 9q4 3 4-5M21 8h.3"/></svg>';
  const text=document.createElement('span');button.append(text);
  function render(){const w=words[window.TempleI18n?.locale]||words['zh-CN'];text.textContent=w[0];exit.textContent=w[1];}
  render();window.TempleI18n?.onChange?.(render);
  const start=document.getElementById('crane-summon');
  if(start)start.after(button);else panel.prepend(button);
  host.append(exit,style);
  button.addEventListener('click',()=>{
   document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'elephants'}));
   button.blur();onChange(true);
  });
  exit.addEventListener('click',()=>{exit.blur();onChange(false);});
 }
 // Discs follow the hips, shoulders, ears and proboscis as the elephant
 // turns. A segment sweep also blocks a fast rider or pet crossing the herd.
 const body=[[-.95,1.12],[0,1.19],[.96,1.46],[1.83,.89],[2.54,.62],[3.07,.36]];
 function create(T,world,nav,{seed=Date.now()>>>0}={}){
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=list=>list[Math.floor(random()*list.length)];
  const terrain=(x,z)=>nav.islandHeight(x,z)+.01;
  const group=new T.Group();group.name='Western shore · elephant family';world.scene.add(group);
  const sea=nav.islandLandscape.seaY;
  const water={
   depth:(x,z)=>sea-nav.islandHeight(x,z),
   height:(x,z)=>nav.islandHeight(x,z)<sea?sea:NaN
  };
  // Sample the actual triangle mesh of this beach at the requested depth.
  function tideLine(z,depth){
   let lo=-192,hi=-150;
   for(let i=0;i<18;i++){
    const x=(lo+hi)*.5;
    if(water.depth(x,z)>depth)lo=x;else hi=x;
   }
   return (lo+hi)*.5;
  }
  const along=z=>atan2(tideLine(z+1,0)-tideLine(z-1,0),2);
  let splash=null,shade=null,disposed=false;
  let age=0,phase='sea',clock=0,linger=26+random()*5,stops=0,fromX=-177,fromZ=147;
  let observing=false,focusX=-177,focusZ=147,extent=8,inspectTime=0;
  const target=new T.Vector3(),eye=new T.Vector3();
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function member(kind,scale,side,x,z,yaw,action,duration,offset){
   const a={kind,scale,side,x,z,yaw,action,duration,progress:offset,speed:0,yawRate:0,gait:0,look:0,
    tx:x,tz:z,facing:yaw,delay:0,arrived:true,offset:random()*13,greetAt:0,blocked:0,rig:null,model:null,
    discs:body.map(([d,r])=>({d:d*scale,r:r*scale,x:0,z:0})),sinceUpdate:1};
   a.feet=(lx,lz)=>terrain(a.x+a.cos*lx+a.sin*lz,a.z-a.sin*lx+a.cos*lz)-a.y;
   sync(a);return a;
  }
  function sync(a){
   a.sin=sin(a.yaw);a.cos=cos(a.yaw);a.y=terrain(a.x,a.z);
   for(const d of a.discs){d.x=a.x+a.sin*d.d;d.z=a.z+a.cos*d.d;}
  }
  const actors=[
   member('father',1,1,tideLine(153,.41),153,along(153)+PI-.33,'spray',8,.08),
   member('mother',.91,-1,tideLine(141,.375),141,along(141)+.31,'sniff',3.4,0),
   member('calf',.53,0,tideLine(147,.183),147,along(147)+.22,'play',4.8,0)
  ];
  function canTravel(ax,az,bx,bz,r=.38){
   if(min(ax,bx)>-82||max(az,bz)<124||min(az,bz)>181)return true;
   const dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz;
   for(const a of actors){
    if(a.x<min(ax,bx)-5||a.x>max(ax,bx)+5||a.z<min(az,bz)-5||a.z>max(az,bz)+5)continue;
    for(const d of a.discs){
     const x=d.x-ax,z=d.z-az,u=len?clamp((x*dx+z*dz)/len,0,1):0;
     if((x-dx*u)**2+(z-dz*u)**2>=(r+d.r)**2)continue;
     if(!len||x*dx+z*dz>0)return false;
    }
   }
   return true;
  }
  // Ground collision is shared with followers without replacing the island's
  // static navigation or changing a room's validated walking routes.
  function attach(residents){
   const canStand=residents.canOccupy,travel=residents.canTravel;
   residents.canOccupy=(x,z,skip)=>canStand(x,z,skip)&&canTravel(x,z,x,z,.62);
   residents.canTravel=(x,z,tx,tz,skip)=>travel(x,z,tx,tz,skip)&&canTravel(x,z,tx,tz);
  }
  function clear(a,x,z,yaw,obstacles){
   const sx=sin(yaw),sz=cos(yaw);
   for(const b of actors){
    if(b===a||abs(b.x-x)>7.3||abs(b.z-z)>7.3)continue;
    for(const d of a.discs){
     const dx=x+sx*d.d,dz=z+sz*d.d;
     for(const e of b.discs)if((dx-e.x)**2+(dz-e.z)**2<(d.r+e.r+.075)**2)return false;
    }
   }
   for(const p of obstacles){
    if(!p||abs(x-p.x)>6||abs(z-p.z)>6)continue;
    for(const d of a.discs){
     const gap=(x+sx*d.d-p.x)**2+(z+sz*d.d-p.z)**2;
     if(gap<(d.r+p.r)**2&&gap<=(d.x-p.x)**2+(d.z-p.z)**2)return false;
    }
   }
   return true;
  }
  const durations={idle:3.35,graze:5.2,sniff:3.2,rest:6.4,dust:4.8,play:4.0,trumpet:4.3,spray:8,greet:3.2};
  function act(a,name){
   a.action=name;a.progress=0;
   a.duration=durations[name]*(name==='spray'?1:.85+random()*.32);
  }
  function wet(a){
   return water.depth(a.x,a.z)>.10&&water.depth(a.x+a.sin*2.53*a.scale,a.z+a.cos*2.53*a.scale)>.08;
  }
  function relax(a){
   const calf=a.side===0;
   let name;
   const atSea=wet(a);
   if(atSea&&!(phase==='sea'&&clock>linger-5)){
    if(a.action==='spray')name=calf?'play':pick(['sniff','rest','greet','idle']);
    else if(a.action==='sniff'||a.action==='play'||random()<.58)name='spray';
    else name=calf?'play':pick(['sniff','greet','trumpet','idle']);
   }else if(atSea){
    name=calf?'play':pick(['greet','rest','idle']);
   }else{
    const sandy=nav.islandRadius(a.x,a.z)>.807;
    const actions=sandy?['sniff','dust','rest','greet',calf?'play':'trumpet']:calf?['play','play','sniff','graze','greet','trumpet']:['graze','graze','sniff','rest','trumpet','idle','greet'];
    name=pick(actions.filter(s=>s!==a.action));
   }
   act(a,name);
  }
  // Choose loose destinations instead of looping a patrol. The adults
  // pause to let the calf catch up, and stop in different places to forage.
  function choose(){
   if(phase==='sea')stops=2+Math.floor(random()*2);
   const swimming=stops--<=0;
   let x,z;
   if(swimming){
    z=141+random()*17;x=tideLine(z,.27);
   }else if(phase==='sea'){
    x=-157+random()*12;z=140+random()*17;
   }else{
    for(let i=0;i<18;i++){
     x=-141+random()*8;z=139+random()*8;
     if(hypot(x-fromX,z-fromZ)>6.5)break;
    }
   }
   const duration=max(5,hypot(x-fromX,z-fromZ)/1.42);
   fromX=x;fromZ=z;phase=swimming?'wading':'roam';clock=0;
   linger=swimming?26+random()*12:5+random()*7;
   for(const a of actors){
    const s=a.side;
    a.tz=z+s*(5.64+random()*.52)+(random()-.5)*(swimming?.48:1.05);
    a.tx=swimming?tideLine(a.tz,s?.38+random()*.07:.175+random()*.045):x+(random()-.5)*3.4;
    a.facing=swimming?along(a.tz)+(s>0?PI-.27:s<0?.27:.2)+(random()-.5)*.095:
     s?(s>0?PI:0)+(random()-.5)*2.5:random()*2*PI;
    a.delay=random()*(s?.84:1.25);
    a.trip=max(.2,hypot(a.tx-a.x,a.tz-a.z));
    a.arrived=false;a.blocked=0;
    a.pace=clamp(hypot(a.tx-a.x,a.tz-a.z)/duration,.67,s?1.68:1.96);
   }
  }
  function step(a,dt,time,obstacles,observer){
   const calf=!a.side,near=observer&&hypot(observer.x-a.x,observer.z-a.z)<7.7;
   a.yawRate=0;
   a.progress=min(1,a.progress+dt/a.duration);
   if(a.arrived||a.delay>0){
    a.delay=max(0,a.delay-dt);
    if(a.progress>=1){if(a.arrived)relax(a);else act(a,'idle');}
    if(a.arrived&&near&&age>a.greetAt&&a.action!=='spray'){
     a.greetAt=age+13+random()*8;act(a,calf?'play':'greet');
    }
   }else{
    const dx=a.tx-a.x,dz=a.tz-a.z,dist=hypot(dx,dz);
    const settling=dist<.085,previous=a.yaw;
    let desired=settling?a.facing:atan2(dx,dz);
    // Lead a walking animal around visitors. A resting one can watch them
    // but never sweeps its trunk through their position.
    if(!settling){
     for(const b of obstacles){
      if(!b)continue;
      const rx=b.x-a.x,rz=b.z-a.z,along=rx*sin(desired)+rz*cos(desired),side=rx*cos(desired)-rz*sin(desired);
      const pad=2.2*a.scale+b.r;
      if(along>0&&along<min(6,dist+1)&&abs(side)<pad)
       desired-=(side>=0?1:-1)*min(1.35,(pad-abs(side))*.65);
     }
     desired+=.115*sin(time*.79+a.offset)*min(1,dist*.35);
    }
    const error=angle(desired-previous),limit=(calf?1.65:.96)*dt;
    const yaw=previous+clamp(error,-limit,limit);
    let pace=settling?0:min(a.pace,dist*1.55)*max(0,cos(error))**2;
    // Match progress along each animal's own route. A late starter can
    // catch up without the others marching on or snapping back to it.
    const progress=1-dist/a.trip;
    for(const b of actors){
     if(a===b||b.arrived)continue;
     const lead=(progress-1+hypot(b.tx-b.x,b.tz-b.z)/b.trip)*min(a.trip,b.trip);
     pace*=clamp((2.7-lead)*.72,0,1);
    }
    if(calf)pace*=1+.18*sin(2.8*time+a.offset);
    const speed=a.speed+clamp(pace-a.speed,-dt*1.9,dt*1.26),length=min(dist,speed*dt);
    const x=a.x+sin(yaw)*length,z=a.z+cos(yaw)*length;
    if(water.depth(x,z)<(calf?.31:.54)&&clear(a,x,z,yaw,obstacles)){
     a.yawRate=(yaw-previous)/dt;
     a.x=x;a.z=z;a.yaw=yaw;a.speed=length/dt;
     a.gait+=max(length,abs(yaw-previous)*a.scale*2.5);sync(a);a.blocked=0;
    }else{
     a.speed=0;a.blocked+=dt;
     if(a.blocked>2.2){
      for(const b of actors){b.speed=0;b.delay=0;b.arrived=true;act(b,near?'greet':'sniff');}
      // A player may be stationary in the middle of the intended route.
      // Regroup here and choose a fresh destination after a short pause.
      phase='grass';clock=0;linger=3.2+random()*2;
     }
    }
    if(!a.arrived){
     if(settling&&abs(error)<.035){a.arrived=true;a.speed=0;relax(a);}
     else if(a.speed>.07){a.action='walk';a.progress=0;}
     else if(a.action==='walk'){act(a,'idle');}
    }
   }
   const look=near?clamp(angle(atan2(observer.x-a.x,observer.z-a.z)-a.yaw),-.27,.27):.1*sin(.53*time+a.offset);
   a.look+=((a.action==='spray'?0:look)-a.look)*(1-Math.exp(-dt*2.9));
  }
  // Soft ground contact beneath the belly and feet, even with shadows off.
  // Conform the three fans to the beach gradient rather than floating planes.
  function shadows(){
   const n=20,m=4,vertices=[],rgba=[],indices=[];
   for(const a of actors){
    const base=vertices.length/3;
    for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
     const k=base+i*n+j,next=base+i*n+(j+1)%n;
     vertices.push(0,0,0);rgba.push(.043,.026,.021,.41*(1-i*i/(m*m))**2);
     if(i)indices.push(k-n,k,next,next,next-n,k-n);
    }
   }
   const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(vertices,3);
   geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));geo.setIndex(indices);
   const material=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false});
   material.forceSinglePass=true;
   const mesh=new T.Mesh(geo,material);mesh.layers.set(1);mesh.frustumCulled=false;mesh.renderOrder=-2;group.add(mesh);
   return {update(){
    let k=0;
    for(const a of actors){
     for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
      const t=j*2*PI/n,side=cos(t)*i/m*1.64*a.scale,front=(.23+sin(t)*i/m*2.48)*a.scale;
      const x=a.x+a.cos*side+a.sin*front,z=a.z-a.sin*side+a.cos*front;
      pos.setXYZ(k++,x,terrain(x,z)+.021,z);
     }
    }
    pos.needsUpdate=true;
   },dispose(){geo.dispose();material.dispose();}};
  }
  function ensure(){
   if(splash)return;
   for(const a of actors){
    a.rig=window.TempleElephant.create(T,a.kind);a.model=a.rig.model;group.add(a.model);
   }
   shade=shadows();splash=window.TempleSplash.create(T,world,water);
  }
  function update(dt,time,observer,petPosition,cameraPosition,effects,ambienceState,watching,mounted){
   if(disposed||dt<=0)return;
   const obstacles=[observer&&{x:observer.x,z:observer.z,r:mounted?1.23:.51},petPosition&&{x:petPosition.x,z:petPosition.z,r:.88}];
   // Fixed maximum step keeps feet and trunk clearances valid after frame drops.
   dt=min(dt,.15);
   for(let remaining=dt;remaining>1e-8;remaining-=.05){
    const h=min(.05,remaining);age+=h;clock+=h;
    for(const a of actors)step(a,h,age,obstacles,observer);
    if(phase==='roam'||phase==='wading'){
     if(clock>68)for(const a of actors)if(!a.arrived){a.speed=0;a.arrived=true;relax(a);}
     if(actors.every(a=>a.arrived)){phase=phase==='wading'?'sea':'grass';clock=0;}
    }else if(clock>linger&&!actors.some(a=>a.action==='spray'))choose();
   }
   if(!watching)observing=false;
   const center=actors[2];
   const range=watching?0:hypot(cameraPosition.x-center.x,cameraPosition.y-center.y,cameraPosition.z-center.z);
   group.visible=range<205&&(range<110||!nav.templeIndoorArea(cameraPosition.x,cameraPosition.z));
   if(group.visible)ensure();
   if(!splash)return;
   let moved=false;
   for(const a of actors){
    a.sinceUpdate+=dt;
    a.model.visible=group.visible;
    if(!group.visible||a.sinceUpdate<(range>110?.25:range>58?.10:0))continue;
    a.model.position.set(a.x,a.y,a.z);a.model.rotation.y=a.yaw;
    a.rig.update(min(a.sinceUpdate,.3),{time:age+a.offset,speed:a.speed,yawRate:a.yawRate,gait:a.gait,action:a.action,
     progress:a.progress,look:a.look,feet:a.feet,detail:range<60?1:0});
    a.sinceUpdate=0;moved=true;
   }
   if(moved)shade.update();
   splash.update(dt,time,actors,cameraPosition,effects,ambienceState);
  }
  // From the sand, frame both adults and the calf with the open sea beyond.
  function view(camera,dt){
   if(!observing)inspectTime=0;
   inspectTime+=dt;
   const mix=observing?1-Math.exp(-dt*3.35):1;
   const loX=min(...actors.map(a=>a.x)),hiX=max(...actors.map(a=>a.x));
   const loZ=min(...actors.map(a=>a.z)),hiZ=max(...actors.map(a=>a.z));
   focusX+=((loX+hiX)*.5-focusX)*mix;focusZ+=((loZ+hiZ)*.5-focusZ)*mix;
   const width=(hiZ-loZ)*.5+2.04,depth=(hiX-loX)*.5;
   const distance=max(7.45,width/(Math.tan(camera.fov*PI/360)*camera.aspect))+.85*depth+1.15;
   extent+=(distance-extent)*(distance>extent?max(mix,.19):mix);
   const bearing=.29+(reduced?0:.115*sin(inspectTime*.119)),cy=terrain(focusX,focusZ);
   const ex=focusX+cos(bearing)*extent,ez=focusZ-sin(bearing)*extent;
   target.set(focusX,cy+1.68,focusZ);
   let ey=max(cy+3.72,terrain(ex,ez)+1.58,cy+extent*.34);
   // Keep a direct view of each body over the bank, including the calf.
   for(const a of actors)for(let i=1;i<12;i++){
    const u=i/12,h=terrain(ex+(a.x-ex)*u,ez+(a.z-ez)*u);
    ey=max(ey,(h+.66-u*(a.y+1.34*a.scale))/(1-u));
   }
   eye.set(ex,observing?max(ey,eye.y+(ey-eye.y)*mix):ey,ez);
   camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();observing=true;
  }
  function diagnostics(){
   return {phase,actors:actors.map(a=>({kind:a.kind,x:a.x,y:a.y,z:a.z,yaw:a.yaw,speed:a.speed,
    gait:a.gait,action:a.action,progress:a.progress,depth:water.depth(a.x,a.z)})),water:{...splash?.stats}};
  }
  function dispose(){
   if(disposed)return;
   disposed=true;group.removeFromParent();shade?.dispose();splash?.dispose();for(const a of actors)a.rig?.dispose();
  }
  return {attach,update,view,diagnostics,dispose,canTravel};
 }
 window.TempleHerd={create,viewer};
})();;
// Flight heights are absolute world Y at the feet. Vertical departure and
// approach use launch() to validate the column below the cruise envelope.
window.TempleAirspace = (() => {
  'use strict';
  function create(nav) {
    const {x0,z0,seaY,step,columns,rows} = nav.islandLandscape;
    const width = columns + 24, depth = rows + 24;
    const ox = x0 - 12*step, oz = z0 - 12*step;
    const wings = 3.1, margin = wings + 1.5*step;
    const map = new Float32Array(width*depth).fill(seaY);
    const obstacles = [];
    const land = (x,z) => nav.islandHeight(x,z);
    function limit(x,z) {
      return ((x+40)/365)**2 + ((z-135)/310)**2 <= 1;
    }
    function stamp(x,z,rx,rz,top,round=false) {
      if (!Number.isFinite(top)) return;
      obstacles.push({x,z,rx,rz,round});
      const left = Math.max(0,Math.ceil((x-rx-margin-ox)/step));
      const right = Math.min(width-1,Math.floor((x+rx+margin-ox)/step));
      const near = Math.max(0,Math.ceil((z-rz-margin-oz)/step));
      const far = Math.min(depth-1,Math.floor((z+rz+margin-oz)/step));
      for (let j=near;j<=far;j++) for (let i=left;i<=right;i++) {
        if (round && (ox+i*step-x)**2 + (oz+j*step-z)**2 > (rx+margin)**2) continue;
        const p = j*width+i;
        map[p] = Math.max(map[p],top);
      }
    }
    function build() {
      // Inflate the terrain for the wing tips, triangle vertices and the
      // interpolation kernel. A separable max filter keeps this linear.
      const temp = new Float32Array(map.length);
      for (let j=0;j<rows-1;j++) for (let i=0;i<columns-1;i++) {
        const h = land(x0+i*step,z0+j*step);
        map[(j+12)*width+i+12] = Math.max(seaY,h+.55);
      }
      const n = Math.ceil((margin+step)/step);
      for (let p=0;p<map.length;p++) {
        let h = seaY;
        for (let q=Math.max(0,p-n);q<=Math.min(map.length-1,p+n);q++) h=Math.max(h,map[q]);
        temp[p]=h;
      }
      for (let p=0;p<map.length;p++) {
        let h=seaY;
        for (let q=p-n*width;q<=p+n*width;q+=width) if(q>=0 && q<map.length) h=Math.max(h,temp[q]);
        map[p]=h;
      }
      // Bounds follow the successive eaves of the scanned temple model.
      function roof(x,z,s) {
        stamp(x,z+1.5*s,29.5*s,26*s,22.7*s+.4);
        stamp(x,z-s,24.5*s,19*s,27.7*s+.4);
        stamp(x,z-2.5*s,17.5*s,8*s,30.7*s+.4);
        stamp(x,z-2.5*s,17*s,4.5*s,36.5*s+.4);
      }
      roof(0,0,1);
      for(const hall of nav.templeSceneLayout.sideHalls) roof(hall.x,hall.z,hall.scale);
      const court=nav.islandLandscape.terrace;
      if(court){
        // Absolute world height includes the six metre rise under both roofs.
        stamp(-20,-68,15,14,court.y+19);
        stamp(20,-68,16,12,court.y+15.5);
        for(const m of court.markers)stamp(m.x,m.z,m.hx,m.hz,nav.templeGroundHeight(m.x,m.z)+m.height);
      }
      const tree = nav.templeSceneLayout.props.wishingTree;
      stamp(tree.position[0],tree.position[2],13.8,13.8,tree.position[1]+tree.height+2,true);
      stamp(-51,-23.7,21.5,23,3.4);
      stamp(48.5,-22,26,21,1.4);
      for(const pad of nav.templeGardenLayout.pads) stamp(pad.x,pad.z,6,5,nav.templeGroundHeight(pad.x,pad.z)+3.8);
      // Reserve the southern alpaca trail when selecting an outdoor pad.
      obstacles.push({x:12.55,z:43.3,rx:1.8,rz:1.6,round:false});
      // The western shore is shared with a roaming elephant family.
      for(let x=-178;x<=-130;x+=4)stamp(x,148,3,20,land(x+3,146)+6.2);
      stamp(0,118,1.3,1.3,land(0,118)+1.8,true);
      stamp(-163.64,125,1.8,1.8,land(-163.64,125)+2.2,true);
      for (const t of nav.islandTrees) {
        const r = t.canopyRadius ? t.canopyRadius+.4 : Math.max(4.4,t.height*.62);
        stamp(t.x,t.z,r,r,land(t.x,t.z)+t.height+1.1,true);
      }
      // Palm bounds include the offshore lean and upright spear fronds.
      for(const t of nav.islandForest?.palms||[]){
        stamp(t.x,t.z,t.canopyRadius,t.canopyRadius,land(t.x,t.z)+t.height*1.35+.55,true);
      }
      for (const type of ['rocks','shrubs','ferns']) for(const p of nav.islandForest?.[type] || []) {
        stamp(p.x,p.z,p.radius,p.radius,land(p.x,p.z)+p.height+.3,true);
      }
      // Spread each high point outward with a bounded climb slope. No mesh
      // raycasts or scene traversal in the per-frame look-ahead loop.
      const rise = .88*step, diagonal = Math.SQRT2*rise;
      for(const dir of [1,-1]) {
        let p=dir>0 ? width+1 : map.length-width-2;
        for(;p>=width+1 && p<map.length-width-1;p+=dir) {
          const row=p-dir*width;
          map[p]=Math.max(map[p],map[p-dir]-rise,map[row]-rise,map[row-1]-diagonal,map[row+1]-diagonal);
        }
      }
    }
    function floor(x,z,ship) {
      const u=(x-ox)/step, v=(z-oz)/step, i=Math.round(u), j=Math.round(v);
      let h=seaY;
      if (i>0 && i<width-1 && j>0 && j<depth-1) {
        // Quadratic B-spline. All supporting cells include the swept wing.
        const a=u-i,b=v-j,l=.5*(.5-a)**2,c=.75-a*a,r=.5*(.5+a)**2;
        const p=j*width+i, q=p-width, s=p+width;
        h=.5*(.5-b)**2*(l*map[q-1]+c*map[q]+r*map[q+1])
          +(.75-b*b)*(l*map[p-1]+c*map[p]+r*map[p+1])
          +.5*(.5+b)**2*(l*map[s-1]+c*map[s]+r*map[s+1]);
      }
      if (ship) {
        // Includes the full turning radius, sails, mast and sea motion.
        const d=Math.hypot(x-ship.x,z-ship.z);
        if (d<98) {
          const t=Math.max(0,(d-34)/64);
          h=Math.max(h,seaY+38*(1-t*t*(3-2*t)));
        }
      }
      return h+1.05;
    }
    function launch(x,z,ship) {
      if (!limit(x,z) || !(land(x,z)>seaY+.9) || !nav.templeCanStand(x,z) || nav.templeIndoorArea(x,z)) return false;
      if (ship && Math.hypot(x-ship.x,z-ship.z)<36) return false;
      for (const o of obstacles) {
        const dx=Math.abs(x-o.x),dz=Math.abs(z-o.z);
        if (dx<=o.rx+wings && dz<=o.rz+wings && (!o.round || dx*dx+dz*dz<=(o.rx+wings)**2)) return false;
      }
      const h=nav.templeGroundHeight(x,z);
      for(let k=0;k<8;k++) {
        const px=x+2.85*Math.cos(k*Math.PI/4),pz=z+2.85*Math.sin(k*Math.PI/4);
        if (!(land(px,pz)>seaY+.25) || Math.abs(nav.templeGroundHeight(px,pz)-h)>.8 || !nav.templeCanStand(px,pz)) return false;
      }
      return true;
    }
    build();
    return {floor,limit,launch};
  }
  return {create};
})();
;
/* Island and ship landings on the red-crowned crane. Flight snapshots carry
   the visual ride separately from the player's valid ground position. */
(function(){
 'use strict';
 const strings={
  'zh-CN':['骑鹤飞行','登鹤','展翅','环岛巡游','自由飞行','正在归航','落地','归航','上升','下降','悬停','巡游','先结束当前动作，再骑鹤。','摇杆掌舵 · 右侧升降','W 加速 · S 减速 · A D 转向 · 空格升高 · C 降低','临近海域边界，已转回岛内','返回出发处','继续飞行'],
  'zh-TW':['騎鶴飛行','登鶴','展翅','環島巡遊','自由飛行','正在歸航','落地','歸航','上升','下降','懸停','巡遊','先結束目前動作，再騎鶴。','搖桿掌舵 · 右側升降','W 加速 · S 減速 · A D 轉向 · 空白鍵升高 · C 降低','臨近海域邊界，已轉回島內','返回出發處','繼續飛行'],
  en:['Ride the crane','Mounting','Takeoff','Island tour','Free flight','Flying home','Landing','Return','Up','Down','Hover','Tour','Finish your current action before flying.','Steer with the stick · Hold Up or Down','W / S speed · A / D turn · Space up · C down','Turning back toward the island','Back at the starting point','Resume'],
  ja:['鶴に乗る','搭乗','離陸','島巡り','自由飛行','帰還中','着陸','戻る','上昇','下降','停止','島巡り','今の動作を終えてから乗ってください。','左で操縦 · 右で昇降','W / S 速度 · A / D 旋回 · Space 上昇 · C 下降','島に向かって旋回します','出発地点に戻りました','再開'],
  ko:['학 타기','탑승','이륙','섬 일주','자유 비행','귀환 중','착륙','귀환','상승','하강','정지','섬 일주','현재 동작을 마친 후 탑승하세요.','왼쪽 조종 · 오른쪽 높이 조절','W / S 속도 · A / D 회전 · Space 상승 · C 하강','섬 방향으로 돌아갑니다','출발 지점으로 돌아왔습니다','계속']
 };
 // The first eighteen labels are shared with rider badges and the game shell.
 // 18 deck, 19–21 actions, 22–23 approach, 24–27 landing notices, 28–29 walking.
 const landings={
  'zh-CN':['船上甲板','落地收鹤','降到船上','骑鹤起飞','正在飞往大船','正在就地降落','附近没有安全落点，请换个位置。','落点未确认，已收鹤并回到出发处。','正在确认落地…','已移到最近的安全落点。','摇杆走动 · 滑动环顾','W A S D 走动 · F 骑鹤起飞'],
  'zh-TW':['船上甲板','落地收鶴','降到船上','騎鶴起飛','正在飛往大船','正在就地降落','附近沒有安全落點，請換個位置。','落點未確認，已收鶴並回到出發處。','正在確認落地…','已移到最近的安全落點。','搖桿走動 · 滑動環顧','W A S D 走動 · F 騎鶴起飛'],
  en:['On deck','Land & dismount','Land on ship','Take off','Flying to the ship','Landing nearby','No safe spot nearby. Try another location.','Landing not confirmed. Back on foot at the starting point.','Confirming landing…','Moved to the nearest safe spot.','Move with the stick · Swipe to look around','W A S D to walk · F to take off'],
  ja:['甲板','降りて鶴を帰す','船に着陸','鶴で離陸','船へ飛行中','付近に着陸中','近くに安全な着陸場所がありません。別の場所へ移動してください。','着陸を確認できなかったため、鶴を帰して出発地点に戻りました。','着陸を確認中…','最寄りの安全な場所に移動しました。','スティックで移動 · スワイプで見回す','W A S D で移動 · F で離陸'],
  ko:['갑판','착륙 후 내리기','배에 착륙','학 타고 이륙','배로 비행 중','가까운 곳에 착륙 중','근처에 안전한 착륙 지점이 없습니다. 다른 곳으로 이동하세요.','착륙을 확인할 수 없어 학에서 내려 출발지로 돌아왔습니다.','착륙 확인 중…','가장 가까운 안전한 지점으로 이동했습니다.','스틱으로 이동 · 화면을 밀어 둘러보기','W A S D 이동 · F 이륙']
 };
 for(const locale of Object.keys(strings))strings[locale].push(...landings[locale]);
 const words=()=>strings[window.TempleI18n?.locale]||strings['zh-CN'];
 const {sin,cos,min,max,hypot,atan2,PI}=Math,clamp=(v,a=0,b=1)=>max(a,min(v,b));
 const smooth=x=>(x=clamp(x),x*x*(3-2*x)),angle=x=>atan2(sin(x),cos(x));
 const css=`
 #game #pet-panel #crane-summon{display:flex;justify-content:center;align-items:center;gap:9px;min-height:40px;width:100%;border:1px solid #e4c88d99;border-radius:9px;font-family:inherit;font-size:14px;font-weight:600;line-height:1.3;background:linear-gradient(115deg,#bda16a22,#ffe9ae16),#165149;color:#ffebbd;cursor:pointer;margin:8px 0 4px;letter-spacing:.04em}
 #crane-summon svg{width:24px;height:19px}
 #game.crane-flight :is(.topbar,.top-actions,.bottom-bar,.interaction,.ritual-actions,#chat-toggle,#run-control,#motion-controls,#player-label,#first-visit,#room-actions,.room-actions,#stone-chess-open,#stone-chess-toggle,#toast,.merit-panel,#shengbei-open,#online-status){display:none!important}
 #game.crane-flight #speech-layer>:not(.air-rider){display:none!important}
 #game .remote-name.air-rider{font:500 12px/1.35 system-ui,sans-serif;padding:4px 9px;color:#fff5dc;background:#103435dc;border:1px solid #f9d494a8;box-shadow:0 2px 7px #071e2430;pointer-events:none}
 #crane-hud,#crane-fade{display:none;pointer-events:none;position:absolute;inset:0;z-index:34;font-family:system-ui,"PingFang SC",sans-serif;color:#fff7e3;--side:max(16px,env(safe-area-inset-right));--edge:max(14px,env(safe-area-inset-bottom))}
 #game.crane-flight.hud-ready #crane-hud,#game.crane-flight.hud-ready #crane-fade{display:block}
 #crane-fade{z-index:37;background:radial-gradient(ellipse at center,#fffdf1 0%,#f2eddc 50%,#c1dcd5 100%)}
 #crane-hud .sky-status,#crane-hud button,#crane-hud .sky-hint{background:#0b302cda;color:inherit;box-shadow:0 2px 10px #14352f23;border:1px solid #ffe2a873;border-radius:24px;letter-spacing:.04em;font-size:14px;font-weight:550;white-space:nowrap;line-height:1.4}
 #crane-hud button{pointer-events:auto;touch-action:none;padding:0 17px;min-width:58px;height:46px;cursor:pointer;font-family:inherit;user-select:none;-webkit-user-select:none}
 #crane-hud button:is(:active,[aria-pressed=true]){background:#935326ee;color:#fff4d1}
 #crane-hud button:focus-visible,#crane-summon:focus-visible{outline:2px solid #ffc567;outline-offset:2px}
 #crane-hud button:disabled{opacity:.68;cursor:default}
 #crane-hud .sky-status{position:absolute;left:50%;transform:translateX(-50%);top:max(14px,env(safe-area-inset-top));padding:9px 15px;font-variant-numeric:tabular-nums}
 #crane-hud .sky-status b{font-size:13px;font-weight:500;color:#ffe6ad;padding-left:12px;margin-left:12px;border-left:1px solid #fce2ab66}
 #crane-hud [hidden]{display:none!important}
 #crane-hud .sky-actions{position:absolute;right:var(--side);bottom:var(--edge);display:flex;flex-direction:column;align-items:flex-end;gap:8px}
 #crane-hud .sky-controls{display:flex;gap:8px}
 #crane-hud .sky-lift{display:grid;gap:8px}
 #crane-hud .sky-lift button{border-radius:17px;padding:0 11px;min-width:72px;min-height:50px}
 #crane-hud .sky-lift button::before{content:"↑";font:18px/1 sans-serif;color:#ffdda5;margin-right:4px}
 #crane-hud .sky-lift button+button::before{content:"↓"}
 #game.crane-flight :is(.stone-chess-near,.shengbei-near){display:none!important}
 #crane-hud .sky-home{background:#834827ed;color:#fff4d5}
 #crane-hud .sky-land{background:#1b5649f2;border-color:#e4ca83c7}
 #crane-hud .sky-ship{background:#163f50f2;border-color:#d6d7aea6}
 #crane-hud button:enabled:active{background:#955429;color:#fff4d1}
 #crane-hud .sky-hint{position:absolute;top:calc(max(14px,env(safe-area-inset-top)) + 47px);left:50%;transform:translateX(-50%);font-size:13px;font-weight:450;white-space:normal;width:max-content;max-width:calc(100% - 32px);text-align:center;line-height:1.45;padding:6px 14px;transition:opacity .25s}
 #crane-hud .sky-alert{background:#5b321cf2;border-color:#ffda8b;color:#fff6da}
 @media(pointer:fine) and (min-width:761px){#crane-hud button[aria-keyshortcuts]::after{content:attr(aria-keyshortcuts);display:inline-block;margin-left:8px;border:1px solid #fff2c770;border-radius:4px;padding:1px 5px;color:#ffdf9a;font:600 11px/1.4 system-ui}}
 @media(max-width:760px),(max-height:480px){
  #crane-hud{--side:max(11px,env(safe-area-inset-right));--edge:max(11px,env(safe-area-inset-bottom))}
  #crane-hud button{font-size:13px;letter-spacing:normal;min-width:52px;padding:0 10px;height:44px}
  #crane-hud .sky-actions,#crane-hud .sky-lift,#crane-hud .sky-controls{gap:6px}
  #crane-hud .sky-lift button{min-height:44px;min-width:64px}
  #crane-hud .sky-status{font-size:13px;padding:6px 11px;top:max(8px,env(safe-area-inset-top))}
  #crane-hud .sky-hint{top:calc(max(8px,env(safe-area-inset-top)) + 39px);font-size:12px;padding:4px 11px}
 }
 @media(max-width:640px){
  #crane-hud .sky-actions{width:min(192px,calc(100% - var(--side) - 144px))}
  #crane-hud .sky-controls,#crane-hud .sky-lift{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  #crane-hud .sky-controls button,#crane-hud .sky-lift button{min-width:0;padding:0 4px;line-height:1.18;white-space:normal;overflow-wrap:anywhere;border-radius:16px;text-wrap:balance}
  #crane-hud .sky-home{grid-column:span 2}
  #crane-hud .sky-controls.on-deck{grid-template-columns:1fr}
  #crane-hud .on-deck .sky-home{grid-column:auto}
 }
 @media(max-height:400px) and (min-width:430px) and (max-width:640px){
  #crane-hud .sky-actions{width:222px;align-items:start;flex-direction:row-reverse}
  #crane-hud .sky-lift{width:66px;grid-template-columns:1fr}
  #crane-hud .sky-controls{width:150px}
 }
 @media(max-height:327px) and (max-width:429px){
  #crane-hud button,#crane-hud .sky-lift button{min-height:37px;height:37px}
  #crane-hud .sky-hint{width:42%;max-width:141px;left:8px;top:54px;transform:none;padding:4px 6px}
 }
 @media(pointer:coarse){#game.crane-flight.hud-ready #touch-controls{display:block!important}}
 `;
 function rideButton(panel,start){
  const btn=document.createElement('button');btn.type='button';btn.id='crane-summon';
  btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><path d="M2 4Q10 3 16 13Q22 3 30 4M4 9Q10 9 16 16Q22 9 28 9M9 15L16 20L23 15"/></svg>';
  const label=document.createElement('span');btn.append(label);
  const translate=()=>{label.textContent=words()[0];btn.title=words()[0]+' (F)';};translate();
  window.TempleI18n?.onChange(translate);
  btn.addEventListener('click',()=>{btn.blur();start()});panel.append(btn);
 }
 function display(host,commands){
  const add=(tag,p,cls='')=>{const el=document.createElement(tag);el.className=cls;p.append(el);return el;};
  const style=add('style',host);style.textContent=css;
  const hud=add('div',host),fade=add('div',host);hud.id='crane-hud';fade.id='crane-fade';
  const status=add('div',hud,'sky-status'),label=add('span',status),height=add('b',status);
  const hint=add('div',hud,'sky-hint'),actions=add('div',hud,'sky-actions');
  const lift=add('div',actions,'sky-lift'),buttons=add('div',actions,'sky-controls');
  const up=add('button',lift),down=add('button',lift),hold=add('button',buttons),tour=add('button',buttons);
  const land=add('button',buttons,'sky-land'),ship=add('button',buttons,'sky-ship'),home=add('button',buttons,'sky-home');
  up.id='crane-up';down.id='crane-down';home.id='crane-home';hold.id='crane-hold';tour.id='crane-tour';
  land.id='crane-land';ship.id='crane-ship';hint.setAttribute('role','status');
  label.setAttribute('aria-live','polite');
  const coarse=window.matchMedia?.('(pointer: coarse)').matches;
  const pressed=new Set();
  for(const [button,sign] of [[up,1],[down,-1]]){
   button.type='button';
   let lastPress=0;
   button.addEventListener('pointerdown',e=>{if(button.disabled)return;e.preventDefault();button.setPointerCapture?.(e.pointerId);pressed.add(sign);lastPress=e.timeStamp;});
   button.addEventListener('pointerup',e=>{if(pressed.has(sign)&&e.timeStamp-lastPress<150)commands.nudge(sign)});
   for(const type of ['lostpointercapture','pointerup','pointercancel'])button.addEventListener(type,()=>pressed.delete(sign));
   button.addEventListener('click',e=>{if(!button.disabled&&!e.detail)commands.nudge(sign)});
  }
  for(const [b,action] of [[hold,commands.hover],[tour,commands.tour],[land,commands.land],[ship,commands.ship],[home,commands.back]]){
   b.type='button';b.addEventListener('click',()=>{if(!b.disabled&&!b.hidden){b.blur?.();action?.();}});
  }
  const show=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  const shortcut=(button,text,key)=>{
   show(button,text);
   const title=text+' ('+key+')';
   if(button.title!==title){button.title=title;button.setAttribute('aria-keyshortcuts',key);}
  };
  const notices={unsafe:24,waiting:26,shifted:27};
  let last=null;
  const reset=()=>{pressed.clear();last=null;};
  window.addEventListener('blur',reset);
  return {fade,reset,get vertical(){return Number(pressed.has(1))-Number(pressed.has(-1))},
   draw(stage,auto,hover,alt,t,edge,destination='',notice=''){
    const w=words(),deck=stage==='deck',flying=stage==='fly',waiting=notice==='waiting';
    const altitude=Math.round(max(0,alt));
    if(!deck)show(height,altitude+' m');
    // Keep rapid altitude changes out of the announcement and button updates.
    const early=t<9;
    if(last&&last.w===w&&last.stage===stage&&last.auto===auto&&last.hover===hover&&
      last.edge===edge&&last.destination===destination&&last.notice===notice&&last.early===early)return;
    last={w,stage,auto,hover,edge,destination,notice,early};
    const approach=destination==='ship'?22:destination==='ground'?23:5;
    show(label,w[{board:1,lift:2,fly:auto?3:hover?10:4,return:approach,land:6,exit:6,deck:18}[stage]??0]);
    height.hidden=deck;
    lift.hidden=up.hidden=down.hidden=hold.hidden=tour.hidden=ship.hidden=deck;
    buttons.className=deck?'sky-controls on-deck':'sky-controls';
    show(up,w[8]);show(down,w[9]);show(hold,w[hover?17:10]);show(tour,w[11]);show(home,w[7]);
    shortcut(land,w[deck?21:19],deck?'F':'L');shortcut(ship,w[20],'B');
    for(const b of [up,down,hold,tour,ship])b.disabled=!flying||waiting;
    land.disabled=(!flying&&!deck)||waiting;
    const approaching=destination==='ship'||destination==='ground';
    home.disabled=waiting||stage==='exit'||stage==='land'||(!approaching&&stage==='return');
    if(up.disabled)pressed.clear();
    tour.setAttribute('aria-pressed',String(auto));hold.setAttribute('aria-pressed',String(hover));
    const message=notices[notice]??(deck?(coarse?28:29):edge?15:coarse?13:14);
    const visible=notice||deck||edge||(early&&stage!=='return'&&stage!=='land'&&stage!=='exit');
    hint.className=notice==='unsafe'?'sky-hint sky-alert':'sky-hint';
    show(hint,visible?w[message]:'');hint.style.opacity=visible?'1':'0';
   },dispose(){window.removeEventListener('blur',reset);hud.remove();fade.remove();style.remove();}
  };
 }
 // Steering uses a yaw measured from +Z. The chase camera may orbit
 // independently without rotating the original ground camera on return.
 function create(T,{world,nav,player,pets,companions,voyage,host,keys,toast,onEnd,commitLanding}){
  let air;
  const ship=voyage.state.position;
  const terrain=(x,z)=>{const y=nav.islandHeight(x,z),sea=nav.islandLandscape.seaY;return Number.isFinite(y)?max(y,sea):sea;};
  const v=()=>new T.Vector3(),seat=v(),foot=v(),watch=v(),cam=v(),origin=v();
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const rig=new T.Group();rig.name='Cloud passage';rig.rotation.order='YXZ';
  let crane,hiddenPet,stage='',age=0,timer=0,base,heading=0,cameraYaw=0,tilt=.30,orbit=0,linger=0;
  let auto=true,hover=false,index=0,throttle=0,speed=0,roll=0,nose=0,level=0,launchLevel=0;
  let edge=0,earlyReturn=false,raised=false,clearance=0,launchYaw=0,approachHeading=0,landingHeight=0;
  const home={x:0,z:0,yaw:0,pet:'',action:'idle',progress:0};
  const pos=rig.position;
  let wing=0,size=0,riding=0;
  let destination='',notice='',noteTime=0,pending=false,epoch=0;
  let entryYaw=0,dockU=0,dockV=0,deckFacing=0,boarding=false;
  const departure=v();
  function note(value){notice=value;noteTime=3.5;}
  function deckTarget(){
   const q=voyage.deckPose();
   base.set(q.x,q.y,q.z);launchYaw=q.heading;
   foot.copy(base);
  }
  function direct(target){
   destination=target;auto=hover=false;edge=0;ui.reset();keys.clear();
   change('return');orbit=linger=0;tilt=.37;
  }
  function toShip(){
   if(stage!=='fly'||!voyage.deckPose)return false;
   deckTarget();note('');direct('ship');return true;
  }
  function reboard(goHome){
   if(stage!=='deck'||boarding)return;
   keys.clear();ui.reset();boarding=true;earlyReturn=goHome;
  }
  // F and the visibly labelled deck button may summon the crane. The
  // landing shortcut itself must never start a new ride.
  function toggleRide(){
   if(stage==='deck'){reboard(false);return true;}
   return land();
  }
  function land(){
   if(stage!=='fly')return false;
   if(voyage.deckPose&&hypot(ship.x-pos.x,ship.z-pos.z)<31)return toShip();
   // Prefer exactly under the bird. For a tree or an uneven verge try a
   // nearby clearing, never an arbitrary pad elsewhere on the island.
   const dry=terrain(pos.x,pos.z)>nav.islandLandscape.seaY+.12;
   if(dry)for(let radius=0;radius<=14;radius+=1.75){
    const count=radius===0?1:16;
    for(let i=0;i<count;i++){
     const a=heading+i*2*PI/count;
     const x=Math.round((pos.x+radius*sin(a))*1000)/1000,z=Math.round((pos.z+radius*cos(a))*1000)/1000;
     if(!air.launch(x,z,ship)||!companions.canOccupy(x,z,null))continue;
     base.set(x,nav.templeGroundHeight(x,z),z);
     // The player owns the selected anchor. Find room next to it for
     // the bird, trying other headings before considering another pad.
     const yaw=[0,1,-1,2,-2,3,-3,4].map(k=>heading+k*PI/4).find(a=>{
      const bx=x+cos(a)*stepAside,bz=z-sin(a)*stepAside;
      return nav.templeCanStand(bx,bz,'')&&companions.canOccupy(bx,bz,null)
       &&nav.templeCanTravel?.(x,z,bx,bz,'')!==false
       &&Math.abs(nav.templeGroundHeight(bx,bz)-base.y)<.38;
     });
     if(yaw===undefined)continue;
     foot.copy(base);launchYaw=yaw;
     direct('ground');note(radius?'shifted':'');return true;
    }
   }
   free();hover=true;throttle=speed=0;note('unsafe');return false;
  }
  function launchFromDeck(){
   deckTarget();
   rig.visible=true;pos.copy(base);foot.copy(base);
   heading=cameraYaw=launchYaw;orbit=0;tilt=.3;
   launchLevel=max(35,base.y+18,air.floor(base.x,base.z,ship)+5);
   level=launchLevel;raised=auto=false;hover=true;
   speed=throttle=nose=roll=0;keys.clear();ui.reset();change('board');
  }
  function walkDeck(dt){
   const b=voyage.deckBounds,q=voyage.deckPose(),stick=window.TempleTouchInput;
   const side=dir('KeyD','ArrowRight')-dir('KeyA','ArrowLeft')+(stick?.x||0);
   const forward=dir('KeyW','ArrowUp')-dir('KeyS','ArrowDown')-(stick?.y||0);
   const dx=boarding?-dockU:forward*sin(orbit)-side*cos(orbit);
   const dz=boarding?-dockV:forward*cos(orbit)+side*sin(orbit);
   const len=hypot(dx,dz),step=dt*2.35/max(1e-5,boarding?len:max(1,len));
   if(boarding&&len<=dt*2.35+.005){
    dockU=dockV=0;boarding=false;launchFromDeck();return;
   }
   const u=clamp(dockU+dx*step,b.uMin,b.uMax),v=clamp(dockV+dz*step,b.vMin,b.vMax);
   const moving=hypot(u-dockU,v-dockV)>.0001;
   if(moving)deckFacing+=angle(atan2(dx,dz)-deckFacing)*min(dt*15,1);
   dockU=u;dockV=v;
   const at=voyage.deckPose(u,v);
   heading=q.heading+deckFacing;cameraYaw=q.heading;
   pos.set(at.x,at.y,at.z);player.root.position.copy(pos);player.root.rotation.set(0,heading,0,'YXZ');
   speed=moving?2.35:0;wing=riding=size=0;
   player.pose(age,moving);player.root.userData.craneBlend=0;
   ui.draw(stage,false,false,0,age,false,destination,'');
  }
  function confirmGround(){
   if(pending)return;
   const attempt=epoch;
   pending=true;note('waiting');
   // The rider has already stepped off. Keep only the exit snapshot
   // alive until the room confirms the new ground anchor.
   rig.visible=false;wing=size=riding=speed=0;
   player.root.position.copy(base);
   player.root.rotation.set(0,angle(heading),0,'YXZ');
   player.pose(age,false);
   const target={x:base.x,z:base.z,yaw:angle(heading)};
   const resolve=ok=>{
    if(attempt!==epoch||stage!=='exit')return;
    pending=false;
    // An unconfirmed position cannot replace the last ground anchor.
    // Either outcome ends the ride, even with movement input held.
    if(ok){origin.copy(base);Object.assign(home,target);}
    finish();
    if(!ok)toast(words()[25]);
   };
   try{
    if(!commitLanding){resolve(true);return;}
    Promise.resolve(commitLanding(target)).then(resolve,()=>resolve(false));
   }catch{resolve(false);}
  }
  function sample(){
   return stage?{stage,x:pos.x,y:pos.y,z:pos.z,heading:angle(heading),nose,roll,speed,
    age,auto,hover,wing,growth:size,blend:riding,...(destination==='ship'?{ship:true}:{})}:null;
  }
  // Start toward the prayer tree, circle past the temple, follow the west
  // headland to the ship, then fly back along the beach.
  const route=[[61,-23],[37,-65],[-55,-47],[-114,8],[-165,108],[-208,161],[-242,232],[-217,285],[-111,304],[18,248],[81,140],[97,52]];
  function nearest(){
   let best=Infinity;
   for(let i=0;i<route.length;i++){
    const [x,z]=route[i],d=hypot(x-pos.x,z-pos.z),turn=Math.abs(angle(atan2(x-pos.x,z-pos.z)-heading));
    const score=d+(d<23?90:0)+turn*31;
    if(score<best){index=i;best=score;}
   }
  }
  function change(s){stage=s;timer=0;}
  function back(){
   if(!stage)return;
   if(stage==='board'||stage==='lift'){earlyReturn=true;return;}
   if(stage==='deck'){reboard(true);return;}
   if(stage!=='fly'&&stage!=='return')return;
   base.copy(departure);launchYaw=entryYaw;
   foot.copy(base);
   note('');direct('home');
  }
  function free(){if(auto){auto=false;throttle=max(8,speed);}}
  function hold(){
   if(stage!=='fly')return;
   free();hover=!hover;throttle=hover?0:11;
  }
  function tour(){
   if(stage!=='fly')return;
   if(auto){free();return;}
   nearest();hover=false;auto=true;raised=false;linger=0;tilt=.30;
  }
  function nudge(sign){if(stage==='fly'){raised=true;level=clamp(pos.y+sign*4,-20,78);}}
  const ui=display(host,{back,hover:hold,tour,nudge,land:toggleRide,ship:toShip});
  function reset(){ui.reset();linger=0;}
  function valid(x,z,yaw){
   if(!air.launch(x,z,ship))return false;
   const sx=x+cos(yaw)*1.19,sz=z-sin(yaw)*1.19;
   if(!nav.templeCanStand(sx,sz,'')||!companions.canOccupy(sx,sz,null))return false;
   return Math.abs(nav.templeGroundHeight(x,z)-nav.templeGroundHeight(sx,sz))<.16;
  }
  // Candidate pad centres for a full 50-seat room, in increasing distance
  // from the hall. Always re-check the live ship, terrain and companion paths.
  const pads=[
   [0,38],[5,39],[-6,35],[0,48],[-1,32],[5,32],[7,44],[11,38],[-11,36],[11,32],
   [-5,50],[5,50],[11,48],[-1,54],[-15,32],[17,38],[-11,52],[17,32],[9,54],[-7,56],
   [17,48],[3,58],[-21,34],[21,42],[15,54],[-3,60],[23,36],[-17,54],[9,60],[-13,58],
   [23,48],[-9,62],[1,64],[21,54],[15,60],[27,40],[-27,34],[27,32],[-5,66],[7,66],
   [-21,58],[-17,62],[29,46],[27,52],[21,60],[-13,66],[13,66],[31,36],[-1,70],[-33,34]
  ];
  function begin(slot=0){
   if(stage)return false;
   air??=window.TempleAirspace.create(nav);
   const root=player.root,p=root.position;
   origin.copy(p);
   Object.assign(home,{x:p.x,z:p.z,yaw:root.rotation.y});
   // Enclosed rooms cannot accommodate a 4.7 m wingspan. In that case
   // use the open approach to the hall as the embarkation point.
   base=null;
   // Players inside the hall fan out across independently vetted pads.
   const offset=Number.isInteger(slot)?Math.abs(slot)%pads.length:0;
   for(const [x,z] of [[p.x,p.z],...pads.slice(offset),...pads.slice(0,offset)]){
    index=hypot(x-61,z+23)<24?1:0;
    heading=atan2(route[index][0]-x,route[index][1]-z);
    if(valid(x,z,heading)){base=new T.Vector3(x,nav.templeGroundHeight(x,z),z);break;}
   }
   if(!base){toast(words()[12]);return false;}
   crane??=window.TempleCrane.create(T,{mount:true});
   if(!crane.model.parent)rig.add(crane.model);
   world.scene.add(rig);pos.copy(base);rig.rotation.set(0,heading,0,'YXZ');
   foot.set(base.x+cos(heading)*1.19,base.y,base.z-sin(heading)*1.19);
   foot.y=nav.templeGroundHeight(foot.x,foot.z);
   hiddenPet=pets.companion?.anchor;
   if(hiddenPet)hiddenPet.visible=false;
   entryYaw=launchYaw=heading;departure.copy(base);
   epoch++;pending=boarding=false;destination=notice='';noteTime=0;rig.visible=true;
   age=0;roll=nose=0;cameraYaw=heading;orbit=linger=edge=0;tilt=.30;
   launchLevel=max(base.y+18,air.floor(pos.x,pos.z,ship)+4,35);
   level=launchLevel;throttle=speed=0;
   auto=!commitLanding;hover=!auto;earlyReturn=raised=false;
   ui.reset();ui.fade.style.opacity='1';keys.clear();host.classList.add('crane-flight');
   change('board');player.hideProps();update(0,0);return true;
  }
  function dismount(){
   // Preserve held walk controls through a delayed landing response.
   for(const code of keys)if(!/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(code))keys.delete(code);
   if(pets.activeId==='crane'){
    // The companion uses a separate, reusable model from the mount.
    if(hiddenPet)hiddenPet.visible=true;
    hiddenPet=null;pets.setActive('crane',false);
   }
  }
  function finish(){
   if(!stage)return;
   epoch++;pending=boarding=false;rig.removeFromParent();change('');
   destination=notice='';speed=wing=size=riding=0;
   dismount();
   if(hiddenPet)hiddenPet.visible=true;
   hiddenPet=null;
   host.classList.remove('crane-flight');ui.reset();
   player.root.position.copy(origin);player.root.rotation.set(0,home.yaw,0,'YXZ');
   player.pose(age,false);player.root.userData.craneBlend=0;
   pets.afterLanding?.(player.root);
   onEnd();
  }
  const dir=(a,b)=>Number(keys.has(a)||keys.has(b));
  function fly(dt){
   const returning=stage==='return',stick=window.TempleTouchInput;
   const steer=clamp(dir('KeyD','ArrowRight')-dir('KeyA','ArrowLeft')+(stick?.x||0),-1,1);
   const gas=clamp(dir('KeyW','ArrowUp')-dir('KeyS','ArrowDown')-(stick?.y||0),-1,1);
   const vertical=clamp(ui.vertical+dir('Space','KeyR')-dir('KeyC','ShiftLeft'),-1,1);
   if(returning&&destination==='ship')deckTarget();
   const dx=base.x-pos.x,dz=base.z-pos.z,dist=hypot(dx,dz);
   if(returning&&dist<(destination==='ship'?.42:.16)){
    if(destination==='ground'&&(!air.launch(base.x,base.z,ship)||!companions.canOccupy(base.x,base.z,null))){
     speed=throttle=0;destination='';change('fly');hover=true;note('unsafe');return;
    }
    pos.x=base.x;pos.z=base.z;speed=0;landingHeight=pos.y;approachHeading=heading;change('land');return;
   }
   let turn=0;
   if(returning){
    const difference=angle(atan2(dx,dz)-heading);
    turn=clamp(difference*3.4,-1.85,1.85);
    throttle=min(34,dist*2.1,Math.sqrt(35*dist))*max(0,cos(difference));
   }else{
    if(Math.abs(steer)>.1||Math.abs(gas)>.1){
     free();if(gas>.1||Math.abs(steer)>.1&&hover){hover=false;throttle=max(throttle,7);}
     if(gas>.1)throttle=min(19,throttle+dt*12*gas);
     if(gas<-.1){throttle=max(0,throttle+dt*16*gas);hover=throttle<.1;}
    }
    if(vertical){
     if(!raised||Math.abs(level-pos.y)>4)level=pos.y;
     raised=true;level=clamp(level+dt*vertical*12,-20,78);
    }
    if(edge>0){
     edge=max(0,edge-dt);
     turn=clamp(angle(atan2(-pos.x,40-pos.z)-heading)*3,-1.7,1.7);throttle=10;
    }else if(auto){
     if(hypot(route[index][0]-pos.x,route[index][1]-pos.z)<18)index=(index+1)%route.length;
     const [x,z]=route[index],diff=angle(atan2(x-pos.x,z-pos.z)-heading);
     turn=clamp(diff*1.7,-.83,.83);throttle=13.5-5*clamp(Math.abs(diff));
    }else turn=-steer*1.32;
   }
   heading+=turn*dt;speed+=clamp(throttle-speed,-18*dt,11*dt);
   let vx=sin(heading),vz=cos(heading);
   if(returning){
    // Brake first on a hairpin; never orbit the destination or snap across it.
    const avg=cos(angle(atan2(dx,dz)-heading));
    speed=min(speed,dist/max(.0001,dt),dist*2.5)*clamp(avg*3);
    if(dist<6){
     vx=dx/dist;vz=dz/dist;
     if(destination==='ship')speed=min(dist/max(.0001,dt),min(8,dist*10));
    }
   }
   let nx=pos.x+vx*dt*speed,nz=pos.z+vz*dt*speed;
   if(!air.limit(nx,nz)){
    nx=pos.x;nz=pos.z;speed=0;if(edge<=0){auto=false;hover=false;edge=2.6;}
   }
   // Sample the upcoming corridor before a roof or the moving ship reaches
   // the wings. Slow horizontally if clearance cannot be gained in time.
   const current=air.floor(pos.x,pos.z,ship),next=air.floor(nx,nz,ship);
   let safe=max(current,next);
   for(let m=3;m<=min(54,6+speed*2);m+=3)
    safe=max(safe,air.floor(nx+vx*m,nz+vz*m,ship)-m*.39);
   if(returning)level=max(35,base.y+18);
   else if(auto&&!raised)level=14+21*smooth((pos.x+185)/143);
   const desired=max(level,safe+1.5);
   const vy=clamp((desired-pos.y)*2.2,-11,18);
   pos.y=max(current+.15,pos.y+vy*dt);
   if(pos.y>=next+.12){pos.x=nx;pos.z=nz;}
   else speed*=Math.exp(-dt*5);
   roll+=(clamp(-turn*.35,-.36,.36)-roll)*(1-Math.exp(-dt*4));
   nose+=(-clamp(vy*.012,-.13,.16)-nose)*(1-Math.exp(-dt*3));
  }
  function update(dt,time){
   if(!stage)return;
   age+=dt;timer+=dt;noteTime-=dt;
   if(noteTime<=0&&!pending)notice='';
   if(stage==='deck'){walkDeck(dt);return;}
   if(destination==='ship'&&stage!=='return'){
    deckTarget();pos.x=base.x;pos.z=base.z;
    if(stage==='board'||stage==='exit'){pos.y=base.y;heading=launchYaw;}
   }
   let f=1,blend=1,growth=1,fade=0;
   if(stage==='board'||stage==='exit'){
    const board=stage==='board',u=clamp(timer/1.76),k=board?u:1-u;
    fade=destination===''||destination==='home'?1-smooth(k/.22):0;growth=smooth(k/.55);
    blend=smooth((k-.30)/.67);f=0;
    if(u>=1){
     if(!board){
      if(destination==='ground'){
       if(!pending)confirmGround();
       if(pending){
        player.pose(age,false);
        ui.draw(stage,false,false,0,age,false,destination,notice);
       }
       return;
      }
      else if(destination==='ship'){
       change('deck');rig.visible=false;dismount();dockU=dockV=deckFacing=orbit=0;tilt=.23;walkDeck(0);return;
      }else{finish();return;}
     }
     if(board)change('lift');
    }
   }else if(stage==='lift'){
    const u=clamp(timer/2.72);
    f=smooth(u/.32);pos.y=base.y+(launchLevel-base.y)*smooth((u-.05)/.95);
    nose=-.14*sin(PI*u);
    if(u>=1){
     destination='';change('fly');if(earlyReturn){earlyReturn=false;back();}
    }
   }else if(stage==='land'){
    const u=clamp(timer/3.15);
    heading=approachHeading+angle(launchYaw-approachHeading)*smooth(u/.8);
    f=smooth((1-u)/.27);pos.y=landingHeight+(base.y-landingHeight)*smooth(u/.94);
    roll*=Math.exp(-dt*5);nose*=Math.exp(-dt*4);
    if(u>=1){
     pos.copy(base);roll=nose=0;
     change('exit');
    }
   }else fly(dt);
   ui.fade.style.opacity=String(fade);
   rig.rotation.set(nose,heading,roll,'YXZ');
   // Do not move pos: it is also the coordinate checked by the room.
   const dx=birdStep(stage,age,blend,destination==='ship');
   crane.model.position.set(dx,dx?nav.templeGroundHeight(pos.x+dx*cos(heading),pos.z-dx*sin(heading))-pos.y:0,0);
   crane.update(dt,{flight:f,time:age,growth,speed:0});
   crane.getSeat(seat);
   // Lift before crossing the saddle rim, then settle both feet. The
   // anatomical pose and rider position use the same world-space socket.
   wing=f;size=growth;riding=blend;
   seatRider(player.root,rig,foot,seat,blend);
   player.cranePose(age,{flight:f,speed,bank:roll,blend});
   linger=max(0,linger-dt);if(!linger)orbit*=Math.exp(-dt*2.3);
   cameraYaw+=angle(heading-cameraYaw)*(1-Math.exp(-dt*4.8));
   clearance=pos.y-terrain(pos.x,pos.z);
   ui.draw(stage,auto,hover,clearance,age,edge>0,destination,notice);
  }
  function drag(x,y){
   orbit-=x*.005;linger=2.2;tilt=clamp(tilt+y*.003,.02,1.14);
  }
  function cameraView(camera,dt){
   if(stage==='deck'){
    const a=cameraYaw+orbit,d=min(3.35,2.52/camera.aspect+.95);
    watch.copy(pos);watch.y+=1.2;
    cam.set(pos.x-d*cos(tilt)*sin(a),watch.y+sin(tilt)*d,pos.z-d*cos(tilt)*cos(a));
    camera.position.copy(cam);camera.lookAt(watch);camera.updateMatrixWorld();return;
   }
   const ground=stage==='board'||stage==='exit'?1:stage==='lift'?1-smooth(timer/2.5):stage==='land'?smooth(timer/3.15):0;
   const theta=cameraYaw+orbit+ground*(reduced?0:1.24);
   const pitch=tilt*(1-ground)+.115*ground;
   const dist=destination==='ship'?7.65-4.32*ground:max(7.65+.05*speed-2*ground,4.45/camera.aspect);
   const len=dist*cos(pitch);
   watch.copy(pos);watch.y+=1.49+ground*.1;
   cam.set(pos.x-len*sin(theta),watch.y+sin(pitch)*dist,pos.z-len*cos(theta));
   // On launch the camera is beside the bird. In cruise its end point
   // must clear the ridge behind a descending rider too.
   const minY=max(terrain(cam.x,cam.z)+1,(air.floor(cam.x,cam.z,ship)+.3)-ground*45);
   cam.y=max(cam.y,minY);
   camera.position.copy(cam);
   watch.y+=.48-ground*.17;
   camera.lookAt(watch);camera.updateMatrixWorld();
  }
  return {begin,update,sample,cameraView,drag,back,land,toggleRide,toShip,hold,tour,reset,finish,home,
   get origin(){return origin;},get active(){return !!stage;},state:()=>({active:!!stage,stage,x:pos.x,y:pos.y,z:pos.z,speed,auto,hover,heading,clearance,destination,notice}),
   dispose(){finish();crane?.dispose();ui.dispose();}};
 }
 // The crane steps aside as the rider dismounts on land.
 const stepAside=1.19;
 function birdStep(stage,age,blend,ship){
  return !ship&&(stage==='exit'||stage==='board'&&age>1.76)
   ?stepAside*(1-smooth((blend-.20)/.8)):0;
 }
 // Both riders use the same moving saddle, including the step up from the
 // departure pad. Only the local controller can move the ground avatar.
 function seatRider(root,rig,foot,seat,blend){
  root.position.copy(foot).lerp(seat,smooth((blend-.20)/.8));
  root.position.y=foot.y+(seat.y-foot.y)*smooth(blend/.78)+.40*sin(PI*blend);
  root.quaternion.copy(rig.quaternion);
 }
 const channels=['x','y','z','nose','roll','speed','wing','growth','blend'];
 function createRemote(T,world){
  const rig=new T.Group(),foot=new T.Vector3(),seat=new T.Vector3();
  rig.name='Remote crane ride';
  const frames=[];
  let draw=null,lastAt=0,playAt=0,cursor=0,delay=.14,crane=null,proxy=null,disposed=false,retryAt=0;
  // Received age is the sender's simulation time, independent of clock skew.
  // Delay one interval plus jitter for both local pushes and slower relays.
  function push(p,now){
   if(disposed||!p||!Number.isFinite(now)||!Number.isFinite(p.age)||!Number.isFinite(p.heading)
      ||!channels.every(k=>Number.isFinite(p[k])))return false;
   const last=frames.at(-1);
   // A new boarding may arrive before the previous landing was observed.
   // Network revisions reject stale relay frames before this local clock.
   const restart=last&&p.stage==='board'&&p.age<last.age;
   if(last&&(now<lastAt||(!restart&&p.age<=last.age)))return false;
   if(!last||restart||now-lastAt>1800||p.age-last.age>1.8){
    frames.length=0;draw={...p};delay=.14;cursor=p.age-delay;playAt=now;
   }else{
    const interval=max((now-lastAt)/1000,p.age-last.age);
    // Slow cross-worker checkpoints need extra jitter headroom. Shrink
    // the buffer gradually after a missed frame to avoid stop/start motion.
    delay=max(.14,min(.70,interval*(interval>.35?1.35:1.2)),delay*.975);
   }
   lastAt=now;
   frames.push({...p});
   if(frames.length>16)frames.shift();
   return true;
  }
  function interpolate(now){
   const dt=clamp((now-playAt)/1000,0,1);
   playAt=now;
   const last=frames.at(-1),goal=last.age+(now-lastAt)/1000-delay;
   // Gently slew the playback rate. Never predict a flight beyond its final
   // validated point, including a stalled connection during approach.
   cursor=min(last.age,cursor+dt*clamp(1+(goal-cursor)*4,.72,1.28));
   while(frames.length>1&&frames[1].age<=cursor)frames.shift();
   const [a,b]=frames;
   if(!b||cursor<=a.age){Object.assign(draw,a);return;}
   const t=clamp((cursor-a.age)/(b.age-a.age));
   draw.stage=a.stage;draw.ship=a.ship;draw.auto=a.auto;draw.hover=a.hover;draw.age=cursor;
   draw.heading=a.heading+angle(b.heading-a.heading)*t;
   for(const k of channels)draw[k]=a[k]+(b[k]-a[k])*t;
  }
  function update(dt,now,actor,cameraPosition,detailed=true){
   if(!draw||disposed)return Infinity;
   interpolate(now);
   const p=draw,root=actor.root;
   rig.position.set(p.x,p.y,p.z);rig.rotation.set(p.nose,p.heading,p.roll,'YXZ');
   const dx=birdStep(p.stage,p.age,p.blend,p.ship);
   if(dx){
    rig.position.x+=dx*cos(p.heading);rig.position.z-=dx*sin(p.heading);
    const y=window.TempleNavigation?.templeGroundHeight(rig.position.x,rig.position.z);
    if(Number.isFinite(y))rig.position.y=y;
   }
   const distance=cameraPosition?.distanceToSquared(rig.position)??0;
   if(p.stage==='deck'||(p.stage==='exit'&&p.blend===0&&p.growth===0)){
    if(proxy){proxy.release();proxy=null;}
    if(crane){crane.dispose();crane=null;rig.removeFromParent();}
    root.position.set(p.x,p.y,p.z);root.rotation.set(0,p.heading,0,'YXZ');
    root.visible=distance<75*75;root.userData.craneBlend=0;
    if(root.visible)actor.pose?.(p.age,p.speed>.05);
    return distance;
   }
   // Separate near/far thresholds prevent rebuilding geometry on every
   // movement around the budget boundary.
   // A scanned outfit can still be loading for a newly joined observer.
   // Keep a coloured passenger on the saddle until the real rig is drawable.
   const waiting=window.TempleWardrobe&&!actor.adultReady&&!(actor.outfitRoot||root).userData.outfitAsset;
   if(waiting&&actor.pose&&now>=retryAt){retryAt=now+750;actor.pose(0,false);}
   const near=detailed&&!waiting&&distance<(crane?38*38:32*32);
   if(near){
    if(proxy){proxy.release();proxy=null;}
    if(!crane){
     crane=window.TempleCrane.create(T,{mount:true});
     rig.add(crane.model);world.scene.add(rig);
    }
    crane.update(dt,{flight:p.wing,time:p.age,growth:p.growth});
    crane.getSeat(seat);
   }else{
    if(crane){crane.dispose();crane=null;rig.removeFromParent();}
    proxy??=window.TempleCrane.createProxy(T,world);
    proxy.seat(seat,rig,p);
   }
   if(p.blend<1){
    foot.set(p.x+cos(p.heading)*1.19,p.y,p.z-sin(p.heading)*1.19);
    const y=window.TempleNavigation?.templeGroundHeight(foot.x,foot.z);
    if(p.ship||p.stage==='exit'||dx)foot.set(p.x,p.y,p.z);
    else if(Number.isFinite(y))foot.y=y;
   }
   seatRider(root,rig,foot,seat,p.blend);
   root.visible=near;
   if(near)actor.cranePose(p.age,{flight:p.wing,speed:p.speed,bank:p.roll,blend:p.blend});
   else proxy.draw(rig,actor,p);
   return cameraPosition?.distanceToSquared(root.position)??distance;
  }
  function dispose(){
   if(disposed)return;
   disposed=true;frames.length=0;draw=null;
   crane?.dispose();proxy?.release();rig.removeFromParent();crane=proxy=null;
  }
  return {push,update,dispose,state:()=>draw&&({...draw,detailed:!!crane})};
 }
 // Keep the ground target live, but draw exactly one monk per player. The
 // GitHub client parents detailed actors to an anchor, while the same-origin
 // client puts the actor directly in the scene.
 function createPeers(T,world,remotes,camera,budget){
  const head=new T.Vector3(),projected=new T.Vector3(),candidates=[];
  const touch=window.matchMedia?.('(pointer: coarse)')?.matches;
  let nextBudget=0;
  function clear(r){
   if(!r?.ride)return;
   r.ride.dispose();r.ride=null;r.rider=null;r.airDetail=false;
   const root=r.anchor||r.actor.root;
   root.position.copy(r.target);root.rotation.set(0,r.yaw,0,'YXZ');root.visible=true;
   if(r.from){
    r.from.copy(r.target);r.fromYaw=r.yaw;r.motionMs=0;r.pathQueue=[];r.lastMoveAt=null;
   }
   if(r.poses?.length>1)r.poses.splice(0,r.poses.length-1);
   const actor=r.actor||r.detail;
   if(actor){actor.hideProps();actor.pose(0,false);actor.root.userData.craneBlend=0;}
   r.posedAction=null;r.nextPoseAt=0;r.lieBlend=0;r.nextVisibilityCheck=0;
   r.label.classList.remove('air-rider');r.label.textContent=r.name||r.appearance?.name||'';
   r.label.hidden=true;nextBudget=0;
  }
  function receive({id,flight}){
   const r=remotes.get(id);
   if(!r)return;
   if(!flight){clear(r);return;}
   const now=performance.now();
   if(!r.ride){
    r.ride=createRemote(T,world);
    r.rider={root:r.anchor||r.actor.root,appearance:r.appearance,
     pose(age,moving){
      const actor=r.actor||r.detail;
      if(!actor)return;
      if(r.anchor){actor.root.visible=true;actor.root.position.set(0,0,0);}
      actor.root.userData.craneBlend=0;actor.hideProps();actor.pose(age,moving);
     },
     cranePose(age,pose){
      const actor=r.actor||r.detail;
      if(r.anchor){actor.root.visible=true;actor.root.position.set(0,0,0);}
      actor.hideProps();actor.cranePose(age,pose);
     }};
    r.label.classList.add('air-rider');r.airLabelAt=0;
    if(r.petFollower){r.petFollower.dispose();r.petFollower=null;r.displayedPet=null;}
    nextBudget=0;
   }
   r.ride.push(flight,now);r.airSeen=now;
  }
  function prepare(now){
   if(now<nextBudget)return;
   nextBudget=now+240;
   candidates.length=0;
   for(const r of remotes.values()){
    if(!r.ride)continue;
    if(now-r.airSeen>3100){clear(r);continue;}
    const p=r.ride.state();
    if(!p)continue;
    const d=head.set(p.x,p.y,p.z).distanceToSquared(camera.position);
    r.airScore=d*(r.airDetail ? .75 : 1);
    r.airDetail=false;
    if(d<38*38&&(r.actor||r.detail))candidates.push(r);
   }
   candidates.sort((a,b)=>a.airScore-b.airScore);
   const limit=budget.level===2?1:touch||budget.level===1?2:4;
   for(let i=0;i<min(candidates.length,limit);i++)candidates[i].airDetail=true;
  }
  function draw(r,dt,now,exterior){
   if(r.speech){
    if(now>r.speech.expires){r.speech.element.remove();r.speech=null;}
    else r.speech.element.hidden=true;
   }
   const actor=r.actor||r.detail;
   r.rider.outfitRoot=actor?.root;
   r.rider.adultReady=!!(r.adult&&r.bodyState?.avatar);
   if(actor&&!r.rider.adultReady&&window.TempleWardrobe&&!actor.root.userData.outfitAsset&&now>=(r.pendingRetryAt||0)){
    r.pendingRetryAt=now+750;actor.pose(0,false);
   }
   const detailed=r.airDetail&&!!(r.actor||r.rider.adultReady||actor?.root.userData.outfitAsset);
   const d=r.ride.update(dt,now,r.rider,camera.position,detailed);
   if(now<r.airLabelAt)return;
   r.airLabelAt=now+(touch?100:65);
   if(d>56*56||document.getElementById('game').classList.contains('hide-player-text')){
    r.label.hidden=true;return;
   }
   head.copy(r.rider.root.position);head.y+=1.65;
   projected.copy(head);projected.y+=.42;projected.project(camera);
   if(Math.abs(projected.z)>1||Math.abs(projected.x)>.92||Math.abs(projected.y)>.74||
      (exterior?.state.ready&&exterior.clearDistance(camera.position,head,.08)<camera.position.distanceTo(head)-.12)){
    r.label.hidden=true;return;
   }
   const p=r.ride.state(),w=words();
   const mode={board:1,lift:2,fly:p.auto?3:p.hover?10:4,return:5,land:6,exit:6,deck:18}[p.stage];
   const label=(r.name||r.appearance?.name||'')+' · '+w[mode];
   if(r.label.textContent!==label)r.label.textContent=label;
   r.label.style.left=(projected.x*.5+.5)*innerWidth+'px';
   r.label.style.top=(-projected.y*.5+.5)*innerHeight+'px';
   r.label.hidden=false;
  }
  function slot(id){
   if(!id)return 0;
   return [id,...remotes.keys()].sort().indexOf(id);
  }
  return {receive,prepare,draw,clear,slot};
 }
 window.TempleFlight={create,createRemote,createPeers,rideButton,words};
})();
;
/* Red-crowned crane. Local +Z is forward. All measurements are in metres. */
(function(){
  'use strict';
  const TAU=2*Math.PI, {sin,cos,sqrt,atan2}=Math, mix=(a,b,t)=>a+(b-a)*t;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const pets=new WeakMap(),mounts=new WeakMap();
  const mountSize=1.75,seatY=1.69,seatZ=-.04;
  function sculpt(T,mount) {
    const v=(x,y,z)=>new T.Vector3(x,y,z), tint=c=>new T.Color(c);
    const ivory=0xfffcf0, cool=0xc1cbd1, onyx=0x192335, ink=0x0e1724, gold=0xeeb250;
    const batch=()=>({xyz:[],rgb:[],tri:[]});
    function put(b,x,y,z,c,shade=1){
      b.xyz.push(x,y,z);b.rgb.push(c.r*shade,c.g*shade,c.b*shade);
    }
    function join(b,n,start,count){
      for(let a=start;a<start+(count-1)*n;a+=n)for(let k=0;k<n;k++){
        const i=a+k,j=a+(k+1)%n;b.tri.push(i,j,i+n,i+n,j,j+n);
      }
    }
    function finish(b){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));g.setIndex(b.tri);
      g.computeVertexNormals();return g;
    }
    // Cross sections [z, centre Y, radius X, radius Y, colour].
    function loft(b,rows,n=12,x=0) {
      const start=b.xyz.length/3;
      for(const [z,y,w,h,color] of rows){
        const c=tint(color);
        for(let k=0;k<n;k++){
          const a=k*TAU/n;
          put(b,x+w*cos(a),y+h*sin(a),z,c,.88+.12*sin(a));
        }
      }
      join(b,n,start,rows.length);
    }
    function oval(b,x,y,z,w,h,d,c,n=10,m=6){
      const rows=[];
      for(let i=0;i<=m;i++){
        const a=Math.PI*(i/m-.5),r=Math.max(.001,cos(a));
        rows.push([z+d*sin(a),y,w*r,h*r,c]);
      }
      loft(b,rows,n,x);
    }
    // Local +Y struts. Also used for the tapered crest ornaments and toes.
    function spindle(b,rows,n=8){
      const start=b.xyz.length/3;
      for(const [y,r,c] of rows)for(let k=0;k<n;k++){
        const a=k*TAU/n;put(b,r*cos(a),y,-r*sin(a),tint(c));
      }
      join(b,n,start,rows.length);
    }
    const body=batch();
    loft(body,[
      [-.46,.773,.003,.004,0x7f8d99],[-.36,.766,.068,.043,cool],
      [-.243,.771,.115,.083,0xf4f3ed],[-.121,.761,.142,.126,ivory],
      [.006,.753,.151,.154,ivory],[.108,.756,.143,.161,ivory],
      [.18,.77,.124,.15,ivory],[.23,.786,.097,.122,ivory],
      [.269,.805,.052,.076,0xf8f6ee],[.283,.81,.001,.001,cool]
    ],18);
    for(let j=-3;j<=3;j++){
      const a=Math.abs(j)/3;
      loft(body,[[-.498+a*.083,.777-a*.034,.001,.001,cool],[-.446+a*.063,.795-a*.025,.026,.01,ivory],
        [-.368,.83-a*.02,.041,.023,ivory],[-.222,.842-a*.035,.038,.025,0xf3f1e9],[-.14,.831,.004,.006,cool]],8,j*.022);
    }
    if(mount){
      // A longer keel supports the shoulder behind the saddle. A narrower
      // breast leaves the original monk's calves clear of the bird.
      for(let i=0;i<body.xyz.length;i+=3){
        const z=body.xyz[i+2],aft=clamp((-z-.078)/.14);
        body.xyz[i]*=mix(.735,1.2,aft);
        if(z<-.12)body.xyz[i+1]+=.022*aft*clamp((body.xyz[i+1]-.77)*13);
      }
    }
    const face=batch();
    // White rear cheek flows into a black mask. The red cap is rounded, not a comb.
    loft(face,[[-.087,.006,.001,.001,cool],[-.072,.007,.036,.043,ivory],[-.051,.008,.054,.055,ivory],
      [-.032,.008,.06,.06,ivory],[-.017,.007,.062,.061,0x303946],[.011,.004,.064,.06,ink],
      [.04,.003,.057,.051,onyx],[.062,.002,.042,.038,0x263442],[.079,.001,.024,.024,ink],[.088,.001,.001,.001,ink]],16);
    loft(face,[[-.059,.041,.001,.001,0xaa1620],[-.043,.05,.035,.021,0xc11e19],[-.014,.055,.049,.027,0xf03422],
      [.012,.054,.045,.024,0xec2716],[.032,.047,.036,.017,0xce1515],[.055,.034,.001,.001,0x981722]],14);
    // Straight taper of upper and lower mandibles, dark commissure.
    loft(face,[[.046,.003,.032,.028,0x625139],[.076,.008,.029,.022,0xb99e60],[.107,.005,.022,.016,0xc7a768],
      [.209,.001,.012,.008,0x988054],[.273,-.005,.001,.001,0x544738]],10);
    loft(face,[[.055,-.016,.029,.014,0x27231e],[.087,-.016,.026,.011,0x8b7647],[.208,-.009,.012,.006,0xa8925f],
      [.269,-.006,.001,.001,0x544738]],10);
    for(const s of [-1,1]){
      oval(face,s*.026,.012,.09,.002,.0034,.013,0x4b4032,6,5);
      oval(face,s*.061,.01,.021,.009,.016,.016,ink,10);
      oval(face,s*.066,.011,.022,.006,.0117,.0117,0xf1a038,10);
      oval(face,s*.07,.011,.024,.004,.008,.008,0x121626,8);
      oval(face,s*.0735,.015,.027,.0017,.003,.0026,0xfffdf2,6,4);
    }
    const anklet=batch();
    spindle(anklet,[[-.016,.014,0x90512b],[-.014,.019,gold],[-.01,.019,0xffd789],[-.008,.017,0xaf1816],
      [.008,.017,0xe22515],[.01,.019,gold],[.014,.019,0xffdb8e],[.016,.014,0x9f4e1e]],10);
    const thigh=batch(),shin=batch(),foot=batch(),charm=batch();
    spindle(thigh,[[0,.016,onyx],[.044,.019,0x4f5360],[.36,.012,0x303749],[.55,.014,0x424652],
      [.62,.026,cool],[.72,.041,ivory],[.94,.061,ivory],[1,.023,cool]],9);
    spindle(shin,[[0,.017,onyx],[.063,.015,0x4e5156],[.16,.011,0x323846],[.87,.0108,0x303440],
      [.939,.013,0x585869],[.975,.018,0x2c303d],[1,.016,onyx]],8);
    oval(shin,0,1,0,.018,.057,.018,0x333544,8,5);
    oval(foot,0,-.012,.001,.024,.013,.036,0x343d4a,8,5);
    for(const yaw of [0,-.67,.67,Math.PI]){
      const b=batch(),length=yaw===Math.PI?.046:yaw===0?.126:.107;
      loft(b,[[0,-.009,.011,.009,onyx],[length*.28,-.016,.01,.009,0x414551],
        [length*.69,-.017,.007,.007,0x44434b],[length*.88,-.018,.005,.004,0x675742],
        [length,-.022,.0005,.001,ink]],6);
      const i=foot.xyz.length/3;
      for(let a=0;a<b.xyz.length;a+=3)foot.xyz.push(b.xyz[a]*cos(yaw)+b.xyz[a+2]*sin(yaw),b.xyz[a+1],b.xyz[a+2]*cos(yaw)-b.xyz[a]*sin(yaw));
      foot.tri.push(...b.tri.map(q=>q+i));foot.rgb.push(...b.rgb);
    }
    // Vermilion silk neck band, edged in warm gold. A single drop of jade.
    spindle(charm,[[-.014,.069,0xbc681e],[-.012,.071,gold],[-.009,.071,0xffe5a0],[-.008,.070,0xb5191a],
      [.008,.068,0xe12718],[.009,.069,0xc5772f],[.012,.069,0xffda7b],[.014,.067,gold]],18);
    oval(charm,0,-.005,.069,.019,.019,.012,gold);
    oval(charm,0,-.005,.078,.014,.014,.008,0xab1914);
    oval(charm,0,-.037,.079,.011,.017,.009,0x389b7d);
    oval(charm,0,-.055,.079,.006,.006,.006,gold,6,4);

    // Withers, padded saddle and fittings share the same moving torso.
    // The measurements below are real seat-space metres at riding size.
    function brocade(){
      const b=batch(),jade=0x116465,edge=0x092f3f,light=0x328a85,brass=0xd89737,red=0xa62520;
      const P=(x,y,z)=>v(x,y,z);
      function bead(x,y,z,r,h,d,c){
        oval(b,x,y,z,r,h,d,c,8,5);
      }
      // Circular sections along the curved bridle, raised piping and grips.
      function cord(path,r,c,n=6){
        const start=b.xyz.length/3,axis=v(),u=v(),w=v(),p=v(),color=tint(c);
        const initial=v(0,0,1);
        for(let i=0;i<path.length;i++){
          axis.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize();
          if(!i&&Math.abs(axis.dot(initial))>.87)initial.set(0,1,0);
          u.crossVectors(initial,axis).normalize();w.crossVectors(axis,u);
          initial.copy(w);
          for(let j=0;j<n;j++){
            const a=j*TAU/n;p.copy(path[i]).addScaledVector(u,r*cos(a)).addScaledVector(w,r*sin(a));
            put(b,p.x,p.y,p.z,color,.91+.09*sin(a));
          }
        }
        join(b,n,start,path.length);
      }
      // Rounded jade seat edged with gold brocade and a small rising cantle.
      const rail=[
        [-.34,-.119,.024,.027,edge],[-.31,-.073,.14,.077,edge],
        [-.255,-.048,.21,.112,jade],[-.215,-.048,.216,.112,light],
        [-.171,-.068,.204,.086,jade],[-.125,-.074,.186,.075,light],
        [-.032,-.073,.169,.075,jade],[.07,-.069,.154,.069,jade],
        [.147,-.052,.14,.069,light],[.204,-.019,.118,.067,jade],
        [.232,-.019,.097,.044,edge],[.243,-.02,.018,.012,edge]
      ];
      loft(b,rail,24);
      loft(b,[[-.275,-.14,.048,.027,edge],[-.19,-.143,.16,.063,edge],
        [-.038,-.141,.141,.063,light],[.112,-.127,.137,.058,jade],
        [.20,-.091,.098,.066,edge],[.225,-.086,.005,.015,edge]],16);
      // Gilt piping, crossed silk bands down the breast, and swept pommels.
      for(const s of [-1,1]){
        for(const h of [-.57,.03,.61])cord(rail.map(([z,y,w,r])=>P(s*(w*sqrt(1-h*h)+.001),y+h*r,z)),h>0?.0056:.0045,h>0?gold:brass);
        const cinch=[P(.096*s,-.057,.133),P(.139*s,-.128,.154),P(.17*s,-.221,.187)];
        for(let i=0;i<=9;i++){
          const angle=mix(-.255,Math.PI*.5,i/9);
          cinch.push(P(.188*s*cos(angle),-.365-.285*sin(angle),.211));
        }
        cord(cinch,.015,edge,8);
        cord(cinch.map(p=>P(p.x,p.y,p.z+.014)),.0035,brass,5);
        const grip=[P(.067*s,-.02,.196),P(.081*s,.027,.223),P(.104*s,.108,.253),P(.112*s,.19,.274),
          P(.133*s,.23,.291),P(.159*s,.245,.3),P(.223*s,.245,.3)];
        cord(grip,.019,brass,10);
        cord([P(.144*s,.24,.298),P(.162*s,.245,.30),P(.219*s,.245,.30)],.023,edge,10);
        bead(.228*s,.245,.30,.02,.028,.028,gold);
        bead(.242*s,.245,.30,.012,.016,.016,light);
        bead(.079*s,.034,.226,.031,.035,.031,gold);
        bead(.096*s,.034,.238,.019,.021,.021,red);
        // A graduated line of brass studs follows the cantle and borders.
        for(let j=2;j<=8;j++){
          const [z,y,w]=rail[j];bead((w+.003)*s,y-.019,z,.008,.008,.008,gold);
        }
      }
      // Stylized lotus embroidery on the lifted rear panel is visible from
      // the trailing flight camera. Every cord conforms to the padded roll.
      // A curved textile backing supports the raised lotus and cabochon.
      loft(b,[[-.352,-.087,.052,.027,edge],[-.341,-.078,.092,.052,jade],
        [-.317,-.066,.13,.079,light],[-.292,-.059,.123,.064,jade]],16);
      const cloth=(x,y)=>P(x,y,-.359+1.24*x*x+.27*(y+.09));
      for(let k=-2;k<=2;k++){
        const a=k*.554,path=[];
        for(let j=0;j<=12;j++){
          const q=TAU*j/12,t=.5-.5*cos(q),w=sin(q)*.017;
          path.push(cloth(.099*t*sin(a)+w*cos(a),-.094+.081*t*cos(a)-w*sin(a)));
        }
        cord(path,.0045,gold,5);
      }
      bead(0,-.094,-.365,.024,.022,.016,brass);
      bead(0,-.094,-.374,.015,.015,.011,red);
      for(let j=0;j<b.xyz.length;j+=3){
        b.xyz[j]/=mountSize;b.xyz[j+1]=(b.xyz[j+1]+seatY)/mountSize;b.xyz[j+2]=(b.xyz[j+2]+seatZ)/mountSize;
      }
      return finish(b);
    }

    // Each wing has one topology for both folded and airborne poses. The
    // long overlapping feathers retain their individual camber and rachis.
    function wing(spread){
      const b=batch();
      function feather(base,tip,width,thickness,tilt,c0,c1){
        const start=b.xyz.length/3,p=v(...base),d=v(...tip).sub(p);
        const out=spread?v(0,1,0):v(1,0,0);
        const across=v().crossVectors(out,d).normalize(),normal=v().crossVectors(d,across).normalize();
        const pivot=across.clone().multiplyScalar(sin(tilt)).addScaledVector(normal,cos(tilt));
        const dir=normal.multiplyScalar(-sin(tilt)).addScaledVector(across,cos(tilt));
        const color=tint(c0),end=tint(c1),pt=v();
        for(const [t,scale] of [[0,.39],[.34,.91],[.68,1],[.89,.71],[.98,.33],[1,.012]]){
          const tone=color.clone().lerp(end,t);
          const row=p.clone().addScaledVector(d,t).addScaledVector(pivot,thickness*1.23*sin(t*Math.PI));
          for(const [w,h,k] of [[1,0,.71],[.39,.77,.95],[0,1.17,1.1],[-.52,.72,1],[-1,0,.78],[0,-.66,.84]]){
            pt.copy(row).addScaledVector(dir,w*width*scale).addScaledVector(pivot,h*thickness*scale);
            put(b,pt.x,pt.y,pt.z,tone,k);
          }
        }
        join(b,6,start,6);
      }
      // Continuous patagium and underlying folded muscle.
      const start=b.xyz.length/3;
      for(let i=0;i<=16;i++){
        const t=i/16,bulge=Math.max(.02,sqrt(1-(t*2-1)**2));
        for(let j=0;j<12;j++){
          const a=j*TAU/12,r=cos(a),h=sin(a);
          if(spread)put(b,.049+.944*t,.828+.061*bulge*h,-.002+.115*t-.235*r*(bulge*.52+.48),tint(ivory),.81+.19*h);
          else put(b,.081+.094*bulge*h,.789+.103*bulge*r+.023*t-.07*t*t,.177-.551*t,tint(ivory),.83+.17*r);
        }
      }
      join(b,12,start,17);
      for(let i=0;i<=9;i++){
        const t=i/9;
        if(spread)feather([.668+.169*t,.821,.139-t*.184],[1.355-.397*t*t,.772-.063*t,.192-t*.591],.051,.012,.18,onyx,0x313f55);
        else feather([.114,.786-.053*t,-.095],[.038+.077*t,.754-.172*t,-.581+.123*t*t],.029,.009,-.14,ink,0x304058);
      }
      for(let i=0;i<=10;i++){
        const t=i/10;
        if(spread)feather([.079+.764*t,.822,.111],[.14+.83*t,.779,-.355-.081*sin(t*2.8)],.07,.017,.16,0x1c2633,0x35455b);
        else feather([.12+.015*sin(t*Math.PI),.79,.058-.22*t],[.138+.006*sin(t*Math.PI)-.022*t,.617-.088*sin(t*2.49),-.159-.337*t],.033,.009,.2,ink,0x243041);
      }
      for(let r=0;r<2;r++)for(let i=0;i<=11;i++){
        const t=i/11;
        if(spread)feather([.079+.799*t,.855+.016*r,.13+.077*t],[.132+1.02*t,.84+.029*r,-.259+.139*r+.308*t**3],.076,.016,.15,cool,ivory);
        else feather([.088+.056*sin(Math.PI*t),.845-.041*t,.156-.383*t],[.118+.076*sin(Math.PI*t)-.026*t,.65+.049*r+.041*t*t,.015-.436*t+.056*r],.041,.0105,.18,0xd3d7d6,ivory);
      }
      for(let i=0;i<=8;i++){
        const t=i/8;
        if(spread)feather([.07+.69*t,.866,.118+.105*t],[.181+.79*t,.872,-.07+.225*t],.066,.018,.23,0xeeeeec,ivory);
        else feather([.085,.824+.039*sin(t*Math.PI),.171-.337*t],[.144+.049*sin(t*Math.PI)-.042*t*t,.752+.007*t,.053-.349*t],.04,.013,.22,0xe5e9e7,ivory);
      }
      if(mount){
        // Carry the wrist aft of the rider, then fan forward beyond the knee.
        // The two poses have identical topology throughout the folding arc.
        for(let j=0;j<b.xyz.length;j+=3){
          const x=b.xyz[j],z=b.xyz[j+2],t=clamp((x-.40)/.68);
          b.xyz[j+2]=spread?mix(.62*z-.298,z,t*t*(3-2*t)):.73*z-.261;
        }
      }
      return finish(b);
    }
    return {
      saddle:mount?brocade():null,
      body:finish(body),face:finish(face),anklet:finish(anklet),thigh:finish(thigh),shin:finish(shin),foot:finish(foot),
      charm:finish(charm),closed:wing(false),open:wing(true),
      material:new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.025}),
      references:0
    };
  }

  function create(T,{mount=false}={}) {
    const cache=mount?mounts:pets;
    let template=cache.get(T);if(!template){template=sculpt(T,mount);cache.set(T,template);}template.references++;
    const V=(...p)=>new T.Vector3(...p), Y=V(0,1,0);
    const model=new T.Group(),torso=new T.Group();
    model.name=mount?'Red-crowned crane with saddle':'Red-crowned crane';
    const rig=mount?new T.Group():model;
    if(mount)model.add(rig);
    rig.add(torso);
    function mesh(parent,g,name) {
      const m=new T.Mesh(g,template.material);
      m.layers.set(1);m.receiveShadow=true;m.name=name;parent.add(m);return m;
    }
    mesh(torso,template.body,'Ivory mantle');
    const seat=mount?mesh(torso,template.saddle,'Jade lotus saddle'):null;
    const head=mesh(torso,template.face,'Vermilion crown');
    const charm=mesh(torso,template.charm,'Jade pendant');
    // A single reusable position/normal buffer drives both mirrored wings.
    const wing=new T.BufferGeometry(),closed=template.closed.attributes,open=template.open.attributes;
    for(const key of ['position','normal'])wing.setAttribute(key,closed[key].clone().setUsage(T.DynamicDrawUsage));
    wing.setAttribute('color',closed.color.clone());wing.setIndex(template.closed.index.clone());
    wing.boundingSphere=new T.Sphere(V(0,.82,0),1.62);
    const wings=[-1,1].map(side=>{
      const m=mesh(torso,wing,side===1?'Left wing':'Right wing');m.scale.x=side;return m;
    });
    const spread=wing.attributes.position,normal=wing.attributes.normal;
    const lifts=new Uint8Array(spread.count),bend=new Float32Array(32),tilt=new Float32Array(32);
    for(let i=0;i<lifts.length;i++)lifts[i]=Math.round(31*clamp((open.position.getX(i)-.338)/.6));
    let folded=true;
    function flap(f,phase,bow){
      for(const m of wings){
        const sign=m.scale.x>0?1:-1;
        m.rotation.z=sign*bow*.051*(1-f);
        m.position.x=.82*sin(m.rotation.z)+sign*bow*.006;
      }
      if(f===0&&folded)return;
      folded=f===0;
      const stroke=(.145+.655*sin(phase))*f,lag=.433*sin(phase-1.28)*f;
      for(let i=0;i<32;i++){
        const t=i/31,a=stroke+lag*t*t;bend[i]=sin(a);tilt[i]=cos(a);
      }
      const a=closed.position.array,b=open.position.array,c=closed.normal.array,d=open.normal.array;
      const p=spread.array,n=normal.array;
      // Expand around the shoulder, with a delayed flex of the outer primaries.
      for(let i=0,j=0;i<lifts.length;i++,j+=3){
        const k=lifts[i],s=bend[k],h=tilt[k],w=.55*lifts[i]/31;
        const x=mix(a[j],b[j],f)-.078-w*f,y=mix(a[j+1],b[j+1],f)-.832;
        p[j]=.078+w*f*tilt[0]+x*h-y*s;
        p[j+1]=.832+w*f*bend[0]+x*s+y*h;
        p[j+2]=mix(a[j+2],b[j+2],f);
        const u=mix(c[j],d[j],f),v=mix(c[j+1],d[j+1],f);
        n[j]=u*h-v*s;n[j+1]=u*s+v*h;n[j+2]=mix(c[j+2],d[j+2],f);
      }
      spread.needsUpdate=normal.needsUpdate=true;
    }
    // A cubic spline with circular sections keeps the head and throat joined
    // through the S-shaped rest pose, the greeting and forward extension.
    const neck=new T.BufferGeometry(),N=14,R=20,count=N*(R+1);
    const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
    const norm=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
    const colors=[],idx=[],dark=new T.Color(0x192232),white=new T.Color(0xfffbef),tone=new T.Color();
    const radius=[],rings=[];
    for(let i=0;i<=R;i++){
      const t=i/R;
      radius.push(.041+.05*(1-t)**3+.006*t**8);rings.push(V());
      for(let k=0;k<N;k++){
        const a=TAU*k/N,j=i*N+k,next=i*N+(k+1)%N;
        tone.copy(dark).lerp(white,clamp((.36-t)*12)+clamp((t-.39)*7)*clamp((-cos(a)-.46)*8));
        colors.push(tone.r,tone.g,tone.b);
        if(i<R)idx.push(j,next,j+N,j+N,next,next+N);
      }
    }
    neck.setAttribute('position',pos);neck.setAttribute('normal',norm);neck.setAttribute('color',new T.Float32BufferAttribute(colors,3));neck.setIndex(idx);
    neck.boundingSphere=new T.Sphere(V(0,1.16,.4),.69);
    mesh(torso,neck,'Silk neck');
    const nodes=Array.from({length:6},()=>V()),line=new T.CatmullRomCurve3(nodes,false,'catmullrom',.48);
    const tangent=V(),side=V(),front=V(),right=V(1,0,0);
    // The larger mount carries its head forward, clear of the seated monk.
    const rest=mount
      ?[[.804,.174],[.909,.295],[1.021,.391],[1.173,.404],[1.303,.353],[1.40,.41]]
      :[[.804,.174],[.911,.284],[1.032,.317],[1.202,.237],[1.329,.188],[1.425,.226]];
    const greet=[[.804,.174],[.91,.271],[1.02,.274],[1.133,.299],[1.159,.394],[1.106,.485]];
    const cruise=[[.804,.174],[.867,.311],[.89,.438],[.914,.57],[.948,.688],[.966,.786]];
    function aim(f,bow,look,bob,t){
      for(let i=0;i<6;i++){
        const [y,z]=rest[i],k=i/5;
        nodes[i].set(look*k*k*.047,mix(mix(y,greet[i][0],bow),cruise[i][0],f)+bob*k,
          mix(mix(z,greet[i][1],bow),cruise[i][1],f)+(1-f)*.012*sin(t*1.52)*k);
      }
      for(let i=0;i<=R;i++)line.getPoint(i/R,rings[i]);
      for(let i=0;i<=R;i++){
        const center=rings[i];
        tangent.subVectors(rings[Math.min(i+1,R)],rings[Math.max(i-1,0)]).normalize();
        front.crossVectors(right,tangent).normalize();side.crossVectors(tangent,front);
        if(i===5){
          charm.position.copy(center);
          charm.quaternion.setFromUnitVectors(Y,tangent);
        }
        for(let k=0;k<N;k++){
          const j=i*N+k,c=cos(TAU*k/N),s=sin(TAU*k/N);
          const x=c*front.x+s*side.x,y=c*front.y+s*side.y,z=c*front.z+s*side.z;
          norm.setXYZ(j,x,y,z);pos.setXYZ(j,center.x+x*radius[i],center.y+y*radius[i],center.z+z*radius[i]);
        }
      }
      pos.needsUpdate=norm.needsUpdate=true;
      head.position.copy(nodes[5]);head.position.z+=.025;
      head.rotation.set(mix(.14+.45*bow+.041*sin(t*2.54),.048,f),look*.32,-look*.113,'YXZ');
    }
    const legs=[-1,1].map(s=>{
      const shin=mesh(rig,template.shin,'Tarsus');
      return {s,thigh:mesh(rig,template.thigh,'Leg'),shin,
        foot:mesh(rig,template.foot,'Toes'),band:s===1?mesh(rig,template.anklet,'Vermilion anklet'):null};
    });
    function joint(m,x,y,z,dy,dz){
      m.position.set(x,y,z);m.scale.y=Math.hypot(dy,dz);m.rotation.x=atan2(dz,dy);
    }
    // Solve the hocks from the planted toe positions, then straighten both
    // legs aft in flight. The contact half of the stride follows ground speed.
    function gait(leg,f,step,pace,lift){
      const {s,thigh,shin,foot,band}=leg;
      const phase=(step+(s>0?.5:0))%1;
      const a=phase<.5?phase*2:(phase-.5)*2;
      const q=phase<.5?1-2*a:-cos(Math.PI*a);
      const arch=phase<.5?0:sin(a*Math.PI)*pace;
      const x=s*(.054-.027*f),hipY=.72+lift,hipZ=.019;
      const footY=.026+.089*arch,footZ=s*.041+.141*pace*q;
      const vy=hipY-footY,vz=hipZ-footZ;
      const distance=Math.hypot(vy,vz),offset=sqrt(Math.max(0,.367**2-.25*distance**2))/distance;
      const hY=(hipY+footY)*.5+offset*vz,hZ=(hipZ+footZ)*.5-offset*vy;
      const ankleY=mix(footY,hipY-.116,f)-.066*sin(Math.PI*f);
      const ankleZ=mix(footZ,-.702,f)-.119*sin(Math.PI*f);
      const hockY=mix(hY,hipY-.071,f),hockZ=mix(hZ,-.339,f);
      joint(thigh,x,hockY,hockZ,hipY-hockY,hipZ-hockZ);
      joint(shin,x,ankleY,ankleZ,hockY-ankleY,hockZ-ankleZ);
      if(band){
        band.position.copy(shin.position).lerp(thigh.position,.77);
        band.rotation.x=shin.rotation.x;
      }
      foot.position.copy(shin.position);foot.rotation.set(mix(.36*arch*cos(Math.PI*a),2.87,f),s*.12*(1-f),0);
    }
    let elapsed=0,step=0,pace=0,disposed=false;
    function update(dt,{flight=0,speed=0,pet=0,time,growth=1}={}){
      if(disposed)return;
      if(mount){
        const g=clamp(growth);
        rig.scale.setScalar(mix(1,mountSize,g));
        seat.visible=g>.04;
      }
      elapsed=Number.isFinite(time)?time:elapsed+dt;
      const t=elapsed,f=clamp(flight),bow=sin(Math.PI*.5*clamp(Math.min(pet,1-pet)/.32))**2*(1-f);
      const phase=TAU*t*(mount?1.04:1.41);
      const speedOnFoot=Math.min(1.48,Math.abs(speed)/(mount?rig.scale.x:1));
      pace+=(clamp(speedOnFoot/.56)-pace)*(1-Math.exp(-dt*14));
      step=(step+dt*speedOnFoot/.564)%1;
      const lift=mountLift(t,f,phase)-pace*.013*cos(step*TAU*2)*(1-f)-bow*.031;
      torso.position.y=lift;
      const look=(1-f)*(1-bow)*(.39*sin(.98*t)+.29*sin(t*1.71)+.16*sin(t*3.1));
      aim(f,bow,look,.006*sin(2*t)+.01*pace*sin(step*TAU*2)*(1-f),t);
      flap(f,phase,bow);
      for(const leg of legs)gait(leg,f,step,pace,lift);
    }
    function getCrown(target){return head.localToWorld(target.set(0,.081,-.012));}
    function getSeat(target){
      return mount?torso.localToWorld(target.set(0,seatY/mountSize,seatZ/mountSize)):null;
    }
    function dispose(){
      if(disposed)return;
      disposed=true;model.removeFromParent();neck.dispose();wing.dispose();
      if(--template.references===0){
        for(const asset of Object.values(template))asset?.dispose?.();
        cache.delete(T);
      }
    }
    update(0);
    return {model,update,getCrown,getSeat,dispose};
  }
  // Distant riders use one instanced flock per scene. Its seven draws cover
  // every low-detail mount, including the two independently moving wings.
  const flocks=new WeakMap();
  function createFlock(T,scene){
    const material=new T.MeshLambertMaterial({vertexColors:true});
    const root=new T.Group(),slots=[],meshes=[];
    root.name='Distant crane riders';scene.add(root);
    const tmp=new T.Object3D(),worldMatrix=new T.Matrix4(),tint=new T.Color();
    const ivory=0xfffcf0,ink=0x192335,white=0xffffff;
    // Bake ellipsoids once in mount space, independent of the camera and roster.
    function geometry(parts){
      const positions=[],colors=[],indices=[];
      for(const [color,x,y,z,w,h,d,rx=0,ry=0,rz=0] of parts){
        const g=new T.SphereGeometry(1,8,5),offset=positions.length/3;
        tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);
        tmp.updateMatrix();g.applyMatrix4(tmp.matrix);tint.set(color);
        positions.push(...g.attributes.position.array);
        for(let i=0;i<g.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
        for(const i of g.index.array)indices.push(i+offset);
        g.dispose();
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }
    const pose={morphTargetInfluences:[0,0,0,0,0]};
    function batch(parts,targets){
      const g=geometry(parts);
      if(targets){
        const shapes=targets.map(geometry);
        for(const key of ['position','normal'])g.morphAttributes[key]=shapes.map(shape=>shape.getAttribute(key));
      }
      const mesh=new T.InstancedMesh(g,material,50);mesh.layers.set(1);
      // Three.js sizes the pose texture from count on the first upload.
      if(targets)mesh.setMorphAt(0,pose);
      mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      meshes.push(mesh);root.add(mesh);return mesh;
    }
    const body=batch([[ivory,0,1.33,-.09,.24,.29,.66],[0x116465,0,1.58,-.10,.25,.12,.32],
      [ivory,0,1.38,-.58,.17,.075,.31]]);
    const neck=batch([[ink,0,.51,0,.075,.57,.079],[ivory,0,.15,0,.12,.30,.12],
      [ink,0,.98,.047,.11,.11,.155],[0xe62818,0,1.06,.035,.083,.052,.091],
      [0xb29256,0,.98,.32,.033,.039,.24]]);
    const sides=[-1,1],legs=batch(sides.map(s=>[ink,s*.077,-.63,0,.027,.69,.03]));
    const wings=sides.map(s=>batch([[ink,1.29*s,0,-.15,1.03,.051,.48,0,-.13*s],
      [ivory,.93*s,.035,0,1.0,.105,.44,0,-.17*s]]));
    // Bake standing and seated silhouettes once. Thigh, calf and shoe follow
    // the detailed rigs in metres relative to the same moving saddle socket.
    function riderShape(sex,mounted){
      const adult=!!sex,woman=sex==='woman';
      const lift=mounted?0:adult?(woman?.90:.92):.39;
      const robe=[],face=[];
      if(adult){
        robe.push([white,0,lift+(woman?.46:.49),mounted?.018:-.05,woman?.225:.248,woman?.45:.49,.17,mounted?.14:0]);
        face.push([white,0,lift+(woman?1.01:1.085),mounted?.114:-.01,.151,.181,.158]);
      }else{
        robe.push([white,0,lift+.393,mounted?.064:0,.31,.383,.27,mounted?.16:0]);
        face.push([white,0,lift+1.043,mounted?.173:.01,.335,.35,.31]);
      }
      function limb(a,b,r){
        const d=new T.Vector3().subVectors(a,b),half=d.length()/2;
        const m=a.clone().lerp(b,.5);
        tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
        robe.push([white,m.x,m.y,m.z,r,half+.55*r,r,tmp.rotation.x,tmp.rotation.y,tmp.rotation.z]);
      }
      for(const side of sides){
        const point=(x,y,z)=>new T.Vector3(side*x,y,z);
        const hip=adult?point(.108,lift+(woman?.167:.193),-.044):point(.142,lift+.088,0);
        const knee=mounted?(adult?point(.309,woman?-.024:-.047,.315):point(.268,.005,.115)):point(.15,adult?.64:.29,0);
        const ankle=mounted?(adult?point(.263,woman?-.459:-.480,.090):point(.299,-.177,.068)):point(.15,adult?.15:.095,0);
        limb(hip,knee,adult?.118:.10);
        limb(knee,ankle,adult?.086:.081);
        robe.push([0x665747,ankle.x,ankle.y-(adult?.078:.024),ankle.z+.054,.094,.072,.165,.06,mounted?.09*side:0]);
        const shoulder=point(.25,lift+(adult?.76:.62),mounted?(adult?0:.11):0);
        const hand=mounted?point(.194,adult?.286:.245,.292):point(.32,adult?1.11:.59,.03);
        const elbow=mounted?point(.32,adult?.49:.37,.108):point(.325,adult?1.40:.8,0);
        limb(shoulder,elbow,adult?.092:.105);
        limb(elbow,hand,.079);
        face.push([white,hand.x,hand.y,hand.z,.062,.078,.055]);
      }
      return {robe,face};
    }
    const standing=riderShape('',false);
    const shapes=[riderShape('',true),riderShape('man',false),riderShape('man',true),
      riderShape('woman',false),riderShape('woman',true)];
    const robe=batch(standing.robe,shapes.map(s=>s.robe)),face=batch(standing.face,shapes.map(s=>s.face));
    function move(mesh,i,base,x,y,z,rx,ry,rz,scale=1){
      tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.setScalar(scale);
      tmp.updateMatrix();mesh.setMatrixAt(i,worldMatrix.multiplyMatrices(base,tmp.matrix));
      mesh.instanceMatrix.needsUpdate=true;
    }
    function shade(mesh,i,color){
      mesh.setColorAt(i,tint.set(color));mesh.instanceColor.needsUpdate=true;
    }
    return {acquire(){
      const slot={i:slots.length};slots.push(slot);
      for(const m of meshes)m.count=slots.length;
      return {
        seat(out,rig,p){
          const lift=mountLift(p.age,p.wing),g=mix(1,mountSize,p.growth);
          return out.set(0,(seatY/mountSize+lift)*g,seatZ/mountSize*g)
            .applyQuaternion(rig.quaternion).add(rig.position);
        },
        draw(rig,actor,p){
          const i=slot.i,f=p.wing,g=mix(1/mountSize,1,p.growth);
          const stroke=(.145+.655*sin(TAU*p.age*1.04))*f;
          rig.updateMatrix();actor.root.updateMatrix();
          const base=rig.matrix,rider=actor.root.matrix,dy=mountLift(p.age,f)*g*mountSize;
          move(body,i,base,0,dy,0,0,0,0,g);
          move(neck,i,base,0,1.43*g+dy,.39*g,.27+1.02*f,0,0,g);
          move(legs,i,base,0,1.30*g+dy,0,1.39*f,0,0,g);
          for(let k=0;k<2;k++){
            const s=sides[k];
            move(wings[k],i,base,.123*s*g,1.42*g+dy,-.37*g,0,s*(1-f)*1.40,s*stroke,g*(.4+.6*f));
          }
          const adult=actor.appearance?.adult,top=(actor.appearance?.adultStyle||0)%3;
          robe.setMatrixAt(i,rider);face.setMatrixAt(i,rider);
          robe.instanceMatrix.needsUpdate=face.instanceMatrix.needsUpdate=true;
          const t=clamp(p.blend??1),b=t*t*(3-2*t);
          if(slot.adult!==adult||slot.blend!==b){
            const weights=pose.morphTargetInfluences,at=adult==='woman'?3:1;
            weights.fill(0);
            if(adult){weights[at]=1-b;weights[at+1]=b;}else weights[0]=b;
            robe.setMorphAt(i,pose);face.setMorphAt(i,pose);
            robe.morphTexture.needsUpdate=face.morphTexture.needsUpdate=true;
            slot.adult=adult;slot.blend=b;
          }
          const cloth=adult?(top===1?0x2a766a:top===2?0xd4b57f:0x343737):(actor.appearance?.robe||0x939e98);
          const skin=adult?0xdaaa8a:(actor.appearance?.skin||0xd8a476);
          if(slot.cloth!==cloth)shade(robe,i,slot.cloth=cloth);
          if(slot.skin!==skin)shade(face,i,slot.skin=skin);
        },
        release(){
          const last=slots.pop();
          if(slot!==last){
            for(const mesh of meshes){
              mesh.getMatrixAt(last.i,worldMatrix);mesh.setMatrixAt(slot.i,worldMatrix);
              mesh.instanceMatrix.needsUpdate=true;
              if(mesh.morphTexture){
                mesh.getMorphAt(last.i,pose);mesh.setMorphAt(slot.i,pose);mesh.morphTexture.needsUpdate=true;
              }
              if(mesh.instanceColor){mesh.getColorAt(last.i,tint);shade(mesh,slot.i,tint);}
            }
            slots[slot.i]=last;last.i=slot.i;
          }
          for(const m of meshes)m.count=slots.length;
          if(!slots.length){
            for(const m of meshes){m.dispose();m.geometry.dispose();}
            material.dispose();root.removeFromParent();flocks.delete(scene);
          }
        }
      };
    }};
  }
  function createProxy(T,world){
    let flock=flocks.get(world.scene);
    if(!flock){flock=createFlock(T,world.scene);flocks.set(world.scene,flock);}
    return flock.acquire();
  }
  function mountLift(t,f,phase=TAU*t*1.04){
    return .005*sin(t*2.1)+f*.027*sin(phase-.48);
  }
  window.TempleCrane={create,createProxy};
})();
;
/* 曦狮号 · the west headland's sun-lion privateer. */
(function(){
 'use strict';
 // One local silk atlas. The main course and the black pennants share a
 // one-eyed navigator's crest with twin crossed oars and a compass earring.
 function silk(T){
  const n=512,data=new Uint8Array(n*n*4);
  const ink=[28,27,42],red=[210,48,28],ruby=[159,26,24],gold=[255,181,46],
        light=[255,232,136],ivory=[255,245,208],bone=[255,254,236],teal=[11,103,113];
  let ox,oy;
  const {min,max,sin,floor,ceil,sqrt}=Math;
  function pixel(x,y,c,k=1){
   const p=((x+ox)+(y+oy)*n)*4;
   data[p]=min(255,c[0]*k);data[p+1]=min(255,c[1]*k);
   data[p+2]=min(255,c[2]*k);data[p+3]=255;
  }
  function oval(x,y,w,h,c){
   for(let j=ceil(y-h);j<=y+h;j++){
    const r=w*sqrt(max(0,1-((j-y)/h)**2));
    for(let i=ceil(x-r);i<=x+r;i++)pixel(i,j,c);
   }
  }
  function bar(x,y,u,v,r,c){
   const l=ceil(Math.hypot(u-x,v-y));
   for(let t=0;t<=l;t++)oval(x+(u-x)*t/l,y+(v-y)*t/l,r,r,c);
  }
  function fill(points,c){
   const rows=points.map(p=>p[1]);
   for(let j=ceil(min(...rows));j<=max(...rows);j++){
    const cuts=[];
    for(let i=0;i<points.length;i++){
     const [x,y]=points[i],[u,v]=points[(i+1)%points.length];
     if((y>j)!==(v>j))cuts.push(x+(j-y)*(u-x)/(v-y));
    }
    cuts.sort((a,b)=>a-b);
    for(let l=0;l<cuts.length;l+=2)for(let i=ceil(cuts[l]);i<=cuts[l+1];i++)pixel(i,j,c);
   }
  }
  function star(x,y,r,c,points=4,slim=.34){
   const path=[];
   for(let i=0;i<points*2;i++){
    const a=i*Math.PI/points,s=i%2?r*slim:r;
    path.push([x+s*sin(a),y+s*Math.cos(a)]);
   }
   fill(path,c);
  }
  // Reuse the same woven base. Building it once also keeps the cloth
  // inexpensive to prepare on the mobile loading screen.
  const silkGain=new Float32Array(256*256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const grain=(((x*12251^y*701^x*y*7)&31)-16)*.0016;
   const fold=sin(x*.194+y*.004)*.043+sin(x*.387-y*.008)*.027;
   silkGain[y*256+x]=1+grain+fold-(x%32<1?.16:0);
  }
  for(let tile=0;tile<4;tile++){
   ox=tile%2*256;oy=tile>1?256:0;
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const edge=min(x,255-x,y,255-y),band=floor((x+16)/32);
    const dye=tile===2?ink:tile===1&&!(band%2)?red:ivory;
    const col=edge<4?(tile===1?teal:tile===2?ink:ruby):edge<8?gold:edge===11?ruby:dye;
    pixel(x,y,col,silkGain[y*256+x]);
   }
   if(tile===1)continue;
   if(tile===3){
    oval(128,128,56,77,gold);oval(128,128,49,69,ivory);
    for(const side of [-1,1]){
     for(const [dx,dy,w] of [[0,108,14],[49,60,7],[84,0,17],[49,-60,7]]){
      const x=dx*side,y=dy*side,r=Math.hypot(dx,dy);
      for(const s of [-1,1])fill([[128,128],[128+x,128+y],[128+x*.19-y*w*s/r,128+y*.19+x*w*s/r]],s===1?red:ruby);
     }
     star(128+side*100,128,10,teal);
    }
    oval(128,128,13,19,teal);oval(128,128,6,10,gold);
    continue;
   }
   if(!tile){
    star(128,131,109,gold,16,.72);
    oval(128,131,83,83,red);oval(128,131,75,75,light);
   }
   for(const s of [-1,1]){
    const x=u=>128+s*u;
    bar(x(-85),49,x(82),207,9,tile===2?ivory:ink);
    bar(x(-85),49,x(82),207,4,tile===2?gold:light);
    fill([[x(52),193],[x(76),231],[x(106),202],[x(67),178]],tile===2?ivory:ink);
    fill([[x(60),193],[x(77),223],[x(98),202],[x(67),186]],gold);
    oval(x(-85),49,14,14,tile===2?ivory:ink);
    oval(x(-85),49,8,8,gold);
   }
   if(tile===2)oval(128,129,79,91,gold);
   oval(128,151,70,67,ink);oval(128,88,51,44,ink);
   oval(128,152,60,55,bone);oval(128,88,40,34,bone);
   bar(90,92,166,92,4,ink);
   for(const x of [107,128,149])bar(x,70,x,90,3,ink);
   oval(99,146,17,21,ink);oval(95,153,5,6,bone);
   bar(84,188,183,127,5,ink);
   oval(155,149,24,25,ink);oval(155,149,18,19,ruby);star(155,149,14,light);
   fill([[128,129],[117,108],[139,108]],ink);
   oval(188,111,13,17,ink);oval(188,111,9,13,gold);oval(188,111,5,8,ink);
   for(const s of [-1,1]){
    star(128+s*100,148,12,red);star(128+s*89,103,7,teal);
   }
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
 }
 function create(T,world,navigation,ambience){
  const root=new T.Group(),vessel=new T.Group(),sea=navigation.islandLandscape.seaY;
  root.name='曦狮号 · western sea passage';vessel.name='Sun-lion privateer';world.scene.add(root);root.add(vessel);
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const state={seaLevel:sea,angle:0,draws:0,triangles:0,position:root.position},clock={value:0};
  const colors=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z),tau=Math.PI*2;
  const pine=0x984627,teak=0xc0763d,rail=0x5b2519,umber=0x301b22,iron=0x211c29;
  const jade=0x146671,verm=0xda331b,gold=0xffad25,sun=0xffda77,rope=0x462c23;
  const resources=[];
  function batch(parent,name,{print=false,foam=false,lit=false}={}){
   const p=[],index=[],color=[],uv=[],wind=[];
   function push(a,c,gain=1,coords=[0,0],breeze=0){
    if(!colors.has(c))colors.set(c,new T.Color(c));
    const tint=colors.get(c);
    p.push(a.x,a.y,a.z);
    color.push(tint.r*gain,tint.g*gain,tint.b*gain);
    if(foam)color.push(coords[0]);
    if(print)uv.push(...coords);
    if(!lit)wind.push(breeze);
    return p.length/3-1;
   }
   function face(a,b,c,d){index.push(a,b,c,a,c,d);}
   function quad(a,b,c,d,hue,k=1){
    face(push(a,hue,k),push(b,hue,k),push(c,hue,k),push(d,hue,k));
   }
   // Tapered struts with a square or octagonal cross section.
   function rod(a,b,r,hue,n=4,end=r){
    const axis=b.clone().sub(a).normalize();
    const u=axis.clone().cross(Math.abs(axis.y)>.95?V(0,0,1):V(0,1,0)).normalize();
    const v=axis.clone().cross(u);
    let x,y;
    for(let i=0;i<=n;i++){
     const f=(i+.5)*tau/n,w=u.clone().multiplyScalar(Math.cos(f)).addScaledVector(v,Math.sin(f));
     const A=a.clone().addScaledVector(w,r),B=b.clone().addScaledVector(w,end);
     if(i)quad(x,y,B,A,hue,.72+.25*w.y+.12*w.x);
     x=A;y=B;
    }
   }
   function box(x,y,z,w,h,d,c){
    const a=x-w*.5,b=x+w*.5,f=y-h*.5,g=y+h*.5,l=z-d*.5,r=z+d*.5;
    for(const i of [a,b])quad(V(i,f,l),V(i,g,l),V(i,g,r),V(i,f,r),c,i===a?.68:.85);
    for(const j of [l,r])quad(V(a,f,j),V(a,g,j),V(b,g,j),V(b,f,j),c);
    quad(V(a,g,l),V(a,g,r),V(b,g,r),V(b,g,l),c,1.13);
    quad(V(a,f,l),V(a,f,r),V(b,f,r),V(b,f,l),c,.4);
   }
   function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(color,foam?4:3));
    if(print)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(!lit)g.setAttribute('passageWind',new T.Float32BufferAttribute(wind,1));
    g.setIndex(index);
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:foam,depthWrite:!foam,map:print?silk(T):null});
    mat.forceSinglePass=true;
    if(!lit){
     mat.onBeforeCompile=s=>{
      s.uniforms.passageTime=clock;
      s.vertexShader='uniform float passageTime;attribute float passageWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       float vesselGust=passageTime*1.3+position.x*.47-position.y*.14;
       transformed.z+=passageWind*(sin(vesselGust)*.7+.3*sin(vesselGust*2.31));
       transformed.y+=abs(passageWind)*.23*cos(vesselGust*1.4);`);
     };
     mat.customProgramCacheKey=()=>'sun-lion-wind-1';
    }
    const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.layers.set(1);parent.add(mesh);
    if(foam)mesh.renderOrder=1;
    resources.push(mesh);state.draws++;state.triangles+=index.length/3;
    return mat;
   }
   return {rod,box,push,quad,face,finish};
  }
  const wood=batch(vessel,'Lion figurehead, hull and rigging'),windows=batch(vessel,'Amber cabin lights',{lit:true});
  const panels=batch(vessel,'Crossed oars · sails and flags',{print:true}),wake=batch(root,'Bow wave and feathered wake',{foam:true});
  const {rod,box,quad}=wood;
  // Cross-sections from broad stern transom to the raked bow. Heights are
  // measured from the moving waterline and widths from the keel.
  const stations=[[-23,4.05,6.4],[-21,4.75,5.6],[-18,5.3,4.9],[-14,5.62,4.55],[-9,5.8,4.2],[-3,5.92,4.05],[4,5.83,4.08],[10,5.5,4.29],[15,4.65,4.66],[19,3.22,5.15],[22,1.75,5.8],[24.5,.19,6.8]];
  function point([x,w,h],f,s){
   const flare=f<0?.65+.27*f:.85+.15*Math.sqrt(f);
   return V(x-(1-f)*(x>15?(x-15)*.28:x<-18?(x+18)*.34:0),f*h,s*w*flare);
  }
  const courses=[[-.41,0x3e241b],[0,0x7f291d],[.09,0xd0a04f],[.13,umber],[.25,rail],[.37,pine],[.41,sun],[.45,iron],[.67,gold],[.71,verm],[.86,0xfff2d0],[.92,jade],[.97,sun],[1,0]];
  for(let i=0;i<stations.length;i++){
   const a=stations[i],b=stations[i+1];
   if(b)quad(point(a,1,1),point(a,1,-1),point(b,1,-1),point(b,1,1),teak);
   for(let j=0;j+1<courses.length;j++){
    const [lo,c]=courses[j],hi=courses[j+1][0];
    if(!i||!b)quad(point(a,lo,-1),point(a,lo,1),point(a,hi,1),point(a,hi,-1),c,.76);
    if(!b)continue;
    for(const s of [-1,1])quad(point(a,lo,s),point(b,lo,s),point(b,hi,s),point(a,hi,s),c,1-.25*Math.pow(Math.abs(a[0])/24,2));
   }
   for(const s of [-1,1]){
    const A=point(a,1,s),up=V(0,1,0);
    rod(A,A.clone().addScaledVector(up,1.04),.16,rail);
    if(!b)continue;
    const B=point(b,1,s);
    for(const t of [.38,.95])rod(A.clone().addScaledVector(up,t),B.clone().addScaledVector(up,t),.12,t>.5?gold:rail);
    for(let k=1;k<3;k++){
     const at=A.clone().lerp(B,k/3);
     rod(at,at.clone().addScaledVector(up,.95),.08,verm);
    }
    if(i>=2&&i<9){
     const q=point(a,.55,s).lerp(point(b,.55,s),.5);q.z+=.085*s;
     const C=q.clone();C.z+=.17*s;
     rod(q,C,.45,gold,8);rod(C,C.clone().add(V(0,0,s*.1)),.33,iron,8);
     for(let i=0;i<8;i++){
      const a=i*tau/8,b=(i+1)*tau/8,at=(v,r)=>V(C.x+r*Math.cos(v),C.y+r*Math.sin(v),C.z+.024*s);
      quad(at(a,.31),at(b,.31),at(b,.45),at(a,.45),gold,.86);
     }
     const eye=C.clone();eye.z+=.08*s;box(eye.x,eye.y,eye.z,.52,.52,.04,umber);
    }
   }
  }
  // Planking follows the sheer of the deck. A raised hatch and rope-bound
  // tea chests break up the space between the running stays.
  for(let i=0;i+1<stations.length;i++)for(let j=-5;j<=5;j++){
   const seam=site=>V(site[0],site[2]+.018,site[1]*j/7);
   const a=seam(stations[i]),b=seam(stations[i+1]),off=V(0,0,.042);
   quad(a,b,b.clone().add(off),a.clone().add(off),pine);
  }
  for(const x of [-4.3]){
   const y=x>0?4.2:4.05;
   box(x,y+.19,0,3.5,.5,4.28,rail);
   for(let j=-4;j<=4;j++)box(x+j*.36,y+.48,0,.29,.13,4.05,teak);
  }
  for(const s of [-1,1])for(const x of [-6.7,-4.9,.7]){
   const y=4.65,z=s*3.86;
   box(x,y,z,1.62,1.12,1.31,x<0?pine:teak);
   for(const dx of [-.49,.49])box(x+dx,y,z,.12,1.17,1.37,gold);
  }
  // The raised teak landing occupies the forward waist. The longitudinal
  // axis of this model is +X, with starboard along -Z. Pose and mesh use
  // exactly the same top plane, including the vessel's pitch and roll.
  const deckX=6.4,deckY=4.65;
  const deckBounds=Object.freeze({uMin:-4.05,uMax:4.05,vMin:-2.9,vMax:2.9});
  box(deckX,4.36,0,7.24,.51,9.52,rail);
  for(let i=-9;i<=9;i++)box(deckX,deckY-.045,i*.5,7.24,.09,.493,i%3?teak:0xad5d30);
  for(const s of [-1,1]){
   box(deckX,deckY-.042,s*4.74,7.31,.089,.129,gold);
   box(deckX+s*3.59,deckY-.042,0,.074,.089,9.43,gold);
   for(const a of [-1,1]){
    box(deckX+s*3.27,deckY+.003,a*4.03,.044,.008,.78,sun);
    box(deckX+s*2.89,deckY+.003,a*4.42,.8,.008,.044,sun);
   }
  }
  // Brass compass inlay marks the centre without a raised collider.
  for(let i=0;i<32;i++){
   const rim=(k,r)=>V(deckX+r*Math.cos(k*tau/32),deckY+.003,r*Math.sin(k*tau/32));
   quad(rim(i,1.34),rim(i+1,1.34),rim(i+1,1.39),rim(i,1.39),gold);
   if(i%4===0)quad(rim(i,0),rim(i+2,.36),rim(i,i%8?.78:1.19),rim(i-2,.36),i%8?gold:sun);
  }
  const ivory=0xffefbd,coral=0xff7130,blue=0x11384e;
  function ellipsoid(x,y,z,w,h,d,c,n=10,rings=6){
   for(let j=0;j<=rings;j++){
    const b=Math.PI*(j/rings-.5),r=Math.cos(b),v=Math.sin(b);
    for(let i=0;i<=n;i++){
     const a=tau*i/n,u=Math.cos(a)*r,t=Math.sin(a)*r;
     const id=wood.push(V(x+u*w,y+v*h,z+t*d),c,.86+.24*v+.14*u);
     if(i&&j)wood.face(id-n-2,id-n-1,id,id-1);
    }
   }
  }
  // Carved guardian. The mane's swept blades have two bevels and a distinct
  // silhouette from the side, where the departing ship is usually seen.
  const lionX=24,lionY=8.22;
  ellipsoid(lionX-1,lionY,0,2.87,3.7,3.75,verm,16,8);
  for(let j=0;j<14;j++){
   const a=tau*j/14,flare=j%2?.84:1;
   const curl=(offset,r,t)=>V(lionX+offset,lionY+r*Math.cos(a)-t*Math.sin(a),r*Math.sin(a)+t*Math.cos(a));
   const center=curl(1.1,3.23,0),back=curl(-2.75,3.31,0),tip=curl(-1.75,4.91*flare,.91);
   const left=curl(-.82,3.75,-.84),right=curl(-.76,3.91,.84),base=curl(.1,2.38,0);
   quad(center,base,left,tip,j%2?coral:gold);
   quad(center,tip,right,base,j%2?0xf24419:coral);
   quad(back,left,tip,right,verm);
   quad(back,right,base,left,0x9e1c1c);
   rod(center,tip,.15,sun,4,.03);
  }
  for(const s of [-1,1]){
   ellipsoid(24.15,10.65,s*2.32,.88,1.28,1.24,gold);
   ellipsoid(24.89,10.63,s*2.35,.3,.85,.79,verm);
  }
  ellipsoid(24.34,8.24,0,2.43,2.89,3.04,0xffbd30,20,12);
  ellipsoid(25.78,6.7,0,1.23,1.03,1.61,ivory);
  ellipsoid(26.61,6.8,0,.45,.81,1.16,umber);
  ellipsoid(26.95,6.37,0,.14,.28,.63,coral);
  for(const s of [-1,1]){
   ellipsoid(26.36,8.8,s*1.14,.39,.63,.45,iron);
   ellipsoid(26.67,9.05,s*1.22,.11,.16,.13,0xffffff,8,4);
   ellipsoid(26.54,7.47,s*.86,1.01,.88,1.04,ivory,12,7);
   ellipsoid(25.72,7.88,s*2.08,.27,.39,.41,coral);
   rod(V(26.57,9.48,s*.54),V(26.08,9.99,s*1.58),.19,verm,6,.13);
   rod(V(26.08,9.99,s*1.58),V(25.62,9.84,s*2),.14,verm,6,.04);
   for(let j=0;j<3;j++){
    const origin=V(26.47,7.54-j*.21,s*1.64);
    rod(origin,V(25.91,7.92-j*.69,s*(3.63-j*.16)),.085,ivory,4,.024);
   }
  }
  ellipsoid(27.23,8.02,0,.6,.42,.71,iron,10,6);
  ellipsoid(27.68,8.18,.04,.11,.09,.29,0x9e6b4d,6,4);
  ellipsoid(26.22,10.21,0,.24,.41,.33,verm);
  rod(V(22.16,3.7,0),V(23.4,7,0),.59,gold,8);
  // Gilded quarter galleries, arched roof ribs and a lantern balcony.
  function gallery(x,y,w,h,d){
   box(x,y+h*.5,0,w,h,d,blue);
   for(const s of [-1,1]){
    const z=s*(d*.5+.04);
    for(let j=0;j<5;j++){
     const xx=x+w*((j+.5)/5-.5);
     windows.box(xx,y+h*.53,z,w/5-.29,h*.57,.07,0xffb448);
     box(xx,y+h*.54,z+s*.06,.083,h*.59,.07,rail);
     box(xx-w/10,y+h*.5,z+s*.12,.18,h,.19,verm);
    }
    for(const dy of [.2,.52,.84])box(x,y+h*dy,z+s*.09,w+.15,.12,.12,dy===.52?rail:gold);
    for(const dx of [-1,1])box(x+dx*w*.5,y+.5*h,s*d*.49,.32,h,.32,verm);
    const end=x+s*(w*.5+.041);
    for(let j=-1;j<=1;j++){
     const center=j*d*.28;
     windows.box(end,y+h*.53,center,.09,h*.58,d*.21,0xffa536);
     box(end+s*.06,y+h*.53,center,.1,h*.58,.08,pine);
     box(end+s*.064,y+h*.51,center,.11,.1,d*.22,rail);
    }
    box(end,y+h*.86,0,.15,.13,d,gold);
   }
   box(x,y+h,0,w+.85,.24,d+.91,verm);
   box(x,y+h+.16,0,w+1.07,.12,d+1.06,sun);
  }
  box(-17.99,5.63,0,10.5,1.17,9.48,teak);
  gallery(-18.6,6.14,9.61,2.43,8.47);
  gallery(-19.35,8.82,8.02,2.26,7.46);
  for(let j=0;j<10;j++){
   const arc=(k,x)=>V(x,11.38+1.79*Math.sin(k*Math.PI/10),4.39*Math.cos(k*Math.PI/10));
   quad(arc(j,-14.8),arc(j,-23.96),arc(j+1,-23.96),arc(j+1,-14.8),jade,.61+.66*Math.sin(Math.PI*(j+.5)/10));
   for(const x of [-14.8,-17.85,-20.91,-23.96])rod(arc(j,x),arc(j+1,x),.108,gold);
   for(const x of [-14.8,-23.96])quad(arc(j,x),arc(j+1,x),V(x,11.36,arc(j+1,x).z),V(x,11.36,arc(j,x).z),blue);
  }
  for(const x of [-14.98,-23.85])ellipsoid(x,13.25,0,.44,.58,.44,gold);
  for(const s of [-1,1]){
   for(const x of [-23.16,-14.04]){
    const z=4.8*s;
    rod(V(x,7.61,z),V(x,8.82,z),.087,gold);
    ellipsoid(x,7.48,z,.44,.73,.44,verm,8,5);
    windows.box(x,7.43,z,.76,.39,.78,0xff882b);
    rod(V(x,6.94,z),V(x,6.38,z),.14,gold,5,.04);
   }
   // Double iron hoops and an oak cask in each corner of the hatch.
   for(const x of [-8.5,-1.42,11.61]){
    const y=x>8?4.28:4.13,z=3.84*s;
    ellipsoid(x,y+.86,z,.82,1,.82,teak,8,5);
    for(const f of [.57,1.14])rod(V(x,y+f,z),V(x,y+f+.14,z),.86,iron,8);
   }
  }
  // Bow forecastle with an inset lawn and a wheel on the raised helm.
  box(14.34,4.89,0,8.83,.86,6.49,pine);
  box(14.24,5.31,0,8.54,.15,6.17,0x6b9935);
  box(-11.77,5.23,0,3.12,1.69,6.58,pine);
  for(let i=0;i<5;i++)box(-10.19+i*.38,5.85-i*.37,0,.44,.25,2.72,teak);
  box(-11.31,6.74,0,.38,1.38,.38,rail);
  for(let i=0;i<12;i++){
   const spoke=(k,r)=>V(-11.06,7.46+r*Math.sin(tau*k/12),r*Math.cos(tau*k/12));
   rod(spoke(i,.85),spoke(i+1,.85),.097,teak);
   rod(spoke(i,0),spoke(i,1.07),.061,gold);
  }
  ellipsoid(-11.06,7.46,0,.28,.28,.28,gold,8,4);
  // The yards are braced across the wind. UVs follow the cloth instead of
  // the world plane, so both flanks carry the same moving crest.
  function panel(tile,p,gain,u,v,wind){
   return panels.push(p,0xffffff,gain,[(tile%2+(2+252*u)/256)*.5,((tile>>1)+(2+252*v)/256)*.5],wind);
  }
  function flag(x,peak,w,h){
   for(let i=0;i<=16;i++)for(let j=0;j<=8;j++){
    const u=i/16,v=j/8,ripple=Math.sin(8*u+v*.75);
    const p=V(x-w*u*(1-.12*(1-Math.abs(v*2-1))*u**4),peak-h*(1-v)-u*.46+u*.18*ripple,u*.71*ripple);
    const id=panel(2,p,.9+.19*Math.cos(u*8),u,v,.77*u);
    if(i&&j)panels.face(id-10,id-1,id,id-9);
   }
  }
  function sail(x,bottom,top,width,tile){
   const height=top-bottom;
   function cloth(u,v){
    const span=(u-.5)*width*(1-.13*v);
    const belly=.49+(.36+.64*Math.sin(v*Math.PI))*width*.157*(.55+.45*Math.sin(Math.PI*u));
    const scallop=.25*Math.sin(u*Math.PI*6);
    const broad=x>-2;
    return V(x+(broad?.12*span+.76*belly:.8*span+.6*belly),bottom+height*v-.47*Math.sin(Math.PI*u)*(1-v)+scallop*(1-v)**4,broad?.993*span-.12*belly:.6*span-.8*belly);
   }
   const n=16,m=10;
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/m,a=cloth(u,v),bow=Math.sin(u*Math.PI);
    const shade=.73+.17*v+.21*bow+.063*Math.sin(8*u*Math.PI+v*.9);
    const id=panel(tile,a,shade,u,v,.24*bow*(1-v));
    if(i&&j)panels.face(id-n-2,id-n-1,id,id-1);
   }
   // Stitched bindings keep the cloth along the curved yard.
   for(let k=0;k<8;k++)rod(cloth(k/8,1),cloth((k+1)/8,1),.154,rail,5);
   for(const u of [0,1]){
    const pin=V(x+(u?1:-1)*1.87,4.79,(u?1:-1)*4.47);
    rod(cloth(u,1),V(x,top+1.25,0),.057,gold);
    rod(cloth(u,0),pin,.064,rope);
   }
  }
  function rig(x,base,yard,top,width,main=false){
   const peak=V(x,top+1.68,0);
   rod(V(x,3.95,0),peak,.39,pine,8,.19);
   rod(V(x,top+.74,0),peak,.23,gold,8);
   ellipsoid(x,peak.y,0,.34,.41,.34,sun,8,4);
   for(const s of [-1,1]){
    // Sweep the leeward shrouds aft so ratlines never pierce the sails.
    const z=(x>10?3.82:5.14)*s,cap=V(x,yard+.78,0);
    const left=s>0?V(x-1.48,4.68,z):x<-2?V(x-8.4,8.82,-4.7):V(x-2.85,4.68,z);
    const right=s>0?V(x+1.48,4.68,z):x<-2?V(x-6.11,8.82,-4.7):V(x-1.31,4.68,z);
    rod(left,cap,.069,rope);rod(right,cap,.071,rope);
    for(let k=1;k<14;k++){
     const t=k/16;
     rod(left.clone().lerp(cap,t),right.clone().lerp(cap,t),.042,rope,3);
    }
   }
   const split=main?2.07:1.33;
   sail(x,base,yard,width,main?0:1);
   sail(x,yard+split,top,width*.7,main?1:3);
   if(main){
    const keel=V(x,yard+.1,0),rim=V(x,yard+1.71,0);
    rod(keel,rim,1.21,teak,12,1.84);
    rod(V(x,yard+1.49,0),rim,1.79,gold,12,1.87);
    rod(V(x,yard+.29,0),V(x,yard+.53,0),1.31,verm,12,1.47);
    rod(peak,V(x,36.52,0),.135,rail,6);
    flag(x,36.35,8.11,4.34);
   }else{
    for(const s of [-1,1])for(let i=0;i<=10;i++){
     const f=i*.1,k=x-f*width*(x>10?.28:.47),y=top+1.29+Math.sin(f*5)*.31+s*(.2+.29*f);
     const id=wood.push(V(k,y-.29*(1-f*.65),.18),s<0?gold:verm,1,undefined,f*.72);
     wood.push(V(k,y+.29*(1-f*.65),.18),s<0?gold:verm,1,undefined,f*.72);
     if(i)wood.face(id-2,id-1,id+1,id);
    }
   }
  }
  rig(-13.44,13.78,21.53,26.42,12.24);
  rig(-.48,8.79,23.73,31.11,18.44,true);
  rig(15.3,9.48,19.57,25.38,12.76);
  rod(V(-22.5,11.8,0),V(-24.18,18.56,0),.139,rail,6);
  flag(-24.1,18.41,5.68,3.62);
  for(const [ax,ay,bx,by] of [[-23.2,13.22,-13.44,27.86],[-13.44,27.86,-.48,32.62],[15.3,26.91,20.06,5.82]]){
   const a=V(ax,ay,0),b=V(bx,by,0);
   let last=a;
   for(let j=1;j<=8;j++){
    const end=a.clone().lerp(b,j/8);end.y-=.53*Math.sin(j*Math.PI/8);rod(last,end,.064,rope);last=end;
   }
  }
  // Thin translucent ribbons lie on the ocean plane. Bright ridges break into
  // a wide fading V behind the transom. They do not write to scene depth.
  for(const s of [-1,1]){
   for(const lane of [0,1,2]){
    for(let j=0;j<=52;j++){
     const t=j/52,x=23.9-78*t,b=Math.min(1,(.04+4.2*t)),d=t*78;
     const edge=Math.min(5.88,d*.44)+Math.max(0,d-22)*.198;
     const z=lane===0?edge*.44:edge+(lane-1)*(.8+d*.048)+.28*Math.sin(54*t+s)+.22*Math.sin(t*98);
     const width=lane===0?edge*.81:(.42+.37*Math.sin(t*38+lane)+.55*b)*(1+t);
     const alpha=(lane===0?.5:lane===1?.72:.38)*(1-t)**1.5*b*(.72+.22*Math.sin(124*t+s));
     for(let k=0;k<=2;k++){
      const id=wake.push(V(x,.076,s*(z+(k-1)*width)),lane===0?0x12332c:0xecffff,1,[k===1?alpha:0],.23);
      if(k&&j)wake.face(id-4,id-3,id,id-1);
     }
    }
   }
  }
  const hull=wood.finish(),glow=windows.finish(),sails=panels.finish(),froth=wake.finish();
  let disposed=false,prior='',offset=0,synchronized=false;
  function syncClock(serverTimeMs,localTimeSec){
   if(!Number.isFinite(serverTimeMs)||!Number.isFinite(localTimeSec))return;
   const value=serverTimeMs*.001-localTimeSec;
   offset=!synchronized||Math.abs(value-offset)>1?value:offset+.15*(value-offset);
   synchronized=true;
  }
  const temp=V(0,0,0),forward=V(1,0,0);
  function deckPose(u=0,v=0){
   const {uMin,uMax,vMin,vMax}=deckBounds;
   const point=temp.set(deckX+T.MathUtils.clamp(v,vMin,vMax),deckY,-T.MathUtils.clamp(u,uMin,uMax));
   point.applyQuaternion(vessel.quaternion).add(vessel.position).applyQuaternion(root.quaternion).add(root.position);
   forward.set(1,0,0).applyQuaternion(vessel.quaternion).applyQuaternion(root.quaternion);
   return {x:point.x,y:point.y,z:point.z,heading:Math.atan2(forward.x,forward.z)};
  }
  function update(dt,time,cameraPosition,effects=1){
   if(disposed)return;
   const t=Number.isFinite(time)?time+offset:offset;
   const phase=(t*.049-.31)%tau,si=Math.sin(phase),cs=Math.cos(phase);
   // A complete orbit stays at least 17 m offshore. The tangent gives each
   // course its own heading and avoids a discontinuity at the end of a lap.
   const x=-249-.755*37*si+.656*57*cs,z=213-.656*37*si-.755*57*cs;
   const dx=-.755*37*cs-.656*57*si,dz=-.656*37*cs+.755*57*si;
   state.angle=phase;root.position.set(x,sea,z);root.rotation.y=-Math.atan2(dz,dx);
   const visible=!cameraPosition||root.position.distanceToSquared(cameraPosition)<650*650;
   root.visible=visible;
   const env=ambience?.state,night=env?.time==='night',dusk=env?.time==='sunset',storm=env?.weather==='rain';
   const light=String(env?.time)+env?.weather;
   if(light!==prior){
    prior=light;
    hull.color.set(night?0x617390:dusk?0xffc292:0xfff7ec).multiplyScalar(storm?.68:1);
    sails.color.set(night?0x9caacc:dusk?0xffd7a8:0xffffff).multiplyScalar(storm?.72:1);
    glow.color.setScalar(night?2.4:dusk?1.8:1.05);
    froth.color.set(night?0x5d87a2:dusk?0xf7c2a4:0xe6faff);
   }
   const swell=reduced?0:t,heave=.038*Math.sin(swell*.24)+.065*Math.sin(x*.21+z*.14-swell*.72);
   vessel.position.y=heave;
   vessel.rotation.x=(storm?.052:.022)*Math.sin(swell*.78);
   vessel.rotation.z=(storm?.022:.011)*Math.sin(swell*.49+.55);
   clock.value=synchronized?swell%4096:swell;
   froth.opacity=effects<.55?.66:.91;
  }
  function dispose(){
   if(disposed)return;disposed=true;root.removeFromParent();
   for(const mesh of resources){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}
  }
  update(0,0);
  return {state,update,dispose,deckPose,deckBounds,syncClock};
 }
 window.TempleVoyage={create};
})();
;
(function () {
  'use strict';
  const species = {
    cat: { file: 'Cow_Cat', scale: .78, distance: 1.35, side: -1 },
    dog: { file: 'Shiba_Inu', scale: .18, distance: 2.45, side: 1 },
    crane: { scale:1, distance:2.2, side:-1 }
  };
  const storageKey = 'quiet-temple-followers-v1';
  const labels = {
    'zh-CN': ['宠物', '奶牛猫', '柴犬', '放出', '收起', '正在加载', '跟随中', '已收起', '加载失败，请重试'],
    'zh-TW': ['寵物', '乳牛貓', '柴犬', '放出', '收起', '正在載入', '跟隨中', '已收起', '載入失敗，請重試'],
    en: ['Pets', 'Piebald cat', 'Shiba Inu', 'Summon', 'Recall', 'Loading', 'Following', 'Recalled', 'Could not load. Try again.'],
    ja: ['ペット', '白黒猫', '柴犬', '呼ぶ', '戻す', '読み込み中', '同行中', '待機中', '再試行してください'],
    ko: ['반려동물', '얼룩 고양이', '시바견', '부르기', '돌려보내기', '불러오는 중', '따라가는 중', '대기 중', '다시 시도하세요']
  };
  const distance = (a, b) => Math.hypot(a.x-b.x, a.z-b.z);

  const models = new Map();

  function create(T, world, nav, canOccupy, {remote = false} = {}) {
    let saved = [];
    if (!remote) try { saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch {}
    const savedPet = Array.isArray(saved) ? saved.find(id => Object.hasOwn(species, id)) : null;
    const slots = Object.entries(species).filter(([id])=>id!=='crane'||!remote&&window.TempleCrane).map(([id, spec]) => ({
      id, spec, enabled: savedPet === id,
      actor: null, loading: null, error: false, waiting: 0, action: null
    }));
    const listeners = new Set();
    const trail = [];
    let disposed=false,stay=false,elapsed=0;
    const care=window.TempleCare;
    const idName=id=>id==='crane'?care.labels()[1]:(labels[window.TempleI18n?.locale]||labels['zh-CN'])[id==='cat'?1:2];
    const wait=value=>{stay=value;if(!stay)trail.length=0;notify();};
    const notify = () => listeners.forEach(fn => fn());
    function remember() {
      if (remote) return;
      try { localStorage.setItem(storageKey, JSON.stringify(slots.filter(s => s.enabled).map(s => s.id))); } catch {}
    }
    function hide(slot) {
      if (!slot.actor) return;
      const wasFollowing = !!slot.actor.anchor.parent;
      slot.actor.anchor.removeFromParent();
      slot.actor.mixer?.stopAllAction();
      care?.unpose(slot.actor);
      slot.actor.flight=0;slot.actor.model.position.y=0;slot.actor.caring=false;
      slot.actor.action = null;
      slot.waiting = 0;
      if (wasFollowing && !disposed) notify();
    }
    function load(slot) {
      if (slot.actor || slot.loading || disposed) return;
      if(slot.id==='crane'){
        const crane=window.TempleCrane.create(T),anchor=new T.Group();
        anchor.name='Player pet: crane';anchor.add(crane.model);
        slot.actor={anchor,model:crane.model,crane,flight:0,personal:true,spec:{id:'crane'}};
        return;
      }
      if (!models.has(slot.id)) {
        models.set(slot.id, Promise.resolve().then(() => window.TempleGLB.load('assets/companions/'+slot.spec.file+'.glb.gz'))
          .catch(error => { models.delete(slot.id); throw error; }));
      }
      slot.loading = models.get(slot.id)
        .then(({scene, animations}) => {
          if (disposed) return;
          const model = window.TempleGLTFLoader ? window.TempleGLTFLoader.cloneScene(scene) : scene.clone(true);
          const anchor = new T.Group();
          anchor.name = 'Player pet: '+slot.id;
          model.scale.multiplyScalar(slot.spec.scale);
          model.traverse(node => {
            node.layers.set(1);
            if (node.isMesh) { node.castShadow = false; node.receiveShadow = !remote; }
          });
          anchor.add(model);
          const mixer = new T.AnimationMixer(model);
          const actions = new Map(animations.map(clip => [clip.name, mixer.clipAction(clip)]));
          slot.actor = {anchor, model, mixer, actions,personal:true,spec:{id:slot.id}};
        }).catch(() => {
          if (disposed || !slot.enabled) return;
          slot.enabled = false;
          slot.error = true;
          remember();
        }).finally(() => { slot.loading = null; if (!disposed) notify(); });
      notify();
    }
    function setActive(id, enabled) {
      const slot = slots.find(item => item.id === id);
      if (!slot || disposed || slot.enabled === enabled) return;
      stay=false;trail.length=0;slot.enabled = enabled;
      slot.error = false;
      if (!enabled) hide(slot);
      else {
        for (const other of slots) {
          if (other === slot || !other.enabled) continue;
          other.enabled = false;
          hide(other);
        }
        load(slot);
      }
      remember();
      notify();
    }
    function play(slot, moving, speed = 0) {
      const action = slot.actor.actions?.get(moving ? 'Walk' : 'Idle');
      if (!action) return;
      if (action !== slot.actor.action) {
        slot.actor.action?.fadeOut(.16);
        action.reset().setLoop(T.LoopRepeat,Infinity);action.clampWhenFinished=false;action.fadeIn(.16).play();
        slot.actor.action = action;
      }
      action.setEffectiveTimeScale(moving ? Math.max(.75, Math.min(2.8, speed/.9)) : 1);
    }
    function clear(slot, point) {
      if (!nav.templeCanStand(point.x, point.z,'') || (care&&!care.clear(nav,slot.id,point)) || !canOccupy(point.x, point.z)) return false;
      return slots.every(other => other === slot || !other.actor?.anchor.parent || distance(other.actor.anchor.position, point) >= .65);
    }
    function place(slot, player, preferred) {
      const {position: origin} = player;
      const yaw = player.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
      const candidates = [];
      if (preferred) candidates.push(preferred);
      for (const [side, back] of [[slot.spec.side*1.32,-.82],[slot.spec.side,1],[-slot.spec.side,1],[slot.spec.side,0],[-slot.spec.side,0],[slot.spec.side,-1]]) {
        candidates.push({x: origin.x+side*c-back*s, z: origin.z-side*s-back*c});
      }
      const point = candidates.find(p => distance(p, origin) >= (slot.id==='crane'?1.15:.8) && distance(p, origin) <= 3.3
        && clear(slot, p) && nav.templeCanTravel(origin.x, origin.z, p.x, p.z,''));
      if (!point) return;
      const {anchor, model} = slot.actor;
      anchor.position.set(point.x, nav.templeGroundHeight(point.x, point.z), point.z);
      model.rotation.y = Math.atan2(origin.x-point.x,origin.z-point.z);
      slot.waiting = 0;
      world.scene.add(anchor);
      play(slot, false);
      notify();
    }
    function afterLanding(player) {
      // The pre-flight trail may end right beneath the dismount. A pet
      // asked to stay should retain its spot unless that spot is occupied.
      trail.length=0;
      for(const slot of slots){
        if(!slot.enabled||!slot.actor)continue;
        const anchor=slot.actor.anchor;
        const gap=distance(anchor.position,player.position);
        if(anchor.parent&&gap>=(slot.id==='crane'?1.15:.85)&&(stay||gap<=3.3))continue;
        hide(slot);
        place(slot,player);
      }
    }
    function openSky(nav,p){
      // Leave room to land before door frames, the chess canopy and trees.
      if(p.z<30&&Math.abs(p.x)<71&&p.z>-24)return false;
      if(nav.templeIndoorArea?.(p.x,p.z))return false;
      if(nav.islandTrees?.some(t=>(p.x-t.x)**2+(p.z-t.z)**2<16))return false;
      return true;
    }
    function update(dt, player) {
      if (disposed) return;
      if (!slots.some(slot => slot.enabled)) { trail.length = 0; return; }
      elapsed+=dt;
      const origin = player.position;
      const last = trail.at(-1);
      if (!stay && last && distance(last, origin) > 9) {
        trail.length = 0;
        slots.forEach(hide);
      }
      if (!trail.length || distance(trail.at(-1), origin) >= .32) {
        trail.push({x: origin.x, z: origin.z});
        if (trail.length > 45) trail.shift();
      }
      for (const slot of slots) {
        if (!slot.enabled) continue;
        if (!slot.actor) { load(slot); continue; }
        const {anchor, model, mixer} = slot.actor, p = anchor.position;
        const a=slot.actor;
        if(a.caring)continue;
        care?.unpose(a);
        const grounded=slot.id!=='crane';
        const minSpace=grounded?(slot.id==='cat'?.72:.85):1.12;
        if(stay&&anchor.parent){
          play(slot,false);mixer?.update(dt);
          if(a.crane){a.flight=Math.max(0,a.flight-2*dt);model.position.y=a.flight*1.38;a.crane.update(dt,{flight:a.flight,speed:0,pet:0,time:elapsed});}
          continue;
        }
        let goalIndex = -1, gap = 0, next = origin;
        for (let i = trail.length-1; i >= 0; i--) {
          gap += distance(next, trail[i]);
          if (gap >= slot.spec.distance) { goalIndex = i; break; }
          next = trail[i];
        }
        let target = trail[goalIndex];
        const trace=(b)=>nav.templeCanTravel(p.x,p.z,b.x,b.z,'')&&(!care||care.clear(nav,slot.id,p,b));
        // Keep open wings to one side of the character and the chase camera.
        if(!grounded&&target&&anchor.parent){
          const c=Math.cos(player.rotation.y),s=Math.sin(player.rotation.y);
          const side={x:target.x-1.95*c,z:target.z+1.95*s};
          if(openSky(nav,side)&&trace(side))target=side;
        }
        if (!anchor.parent || distance(p, origin) > 13 || slot.waiting > 3 || (care&&!care.clear(nav,slot.id,p))) {
          hide(slot);
          place(slot, player, target);
          continue;
        }
        // If a corner blocks the direct route, trace the player's prior steps around it.
        let waypoint = target;
        const reachable = point => point && trace(point);
        if (!reachable(waypoint)) {
          waypoint = null;
          for (let i = goalIndex-1; i >= 0; i--) {
            if (distance(p, trail[i]) > .3 && reachable(trail[i])) { waypoint = trail[i]; break; }
          }
        }
        // If the owner doubles back, step aside rather than walk through them.
        const ownerGap=distance(p,origin);
        if(ownerGap<minSpace){
          const yaw=Math.atan2(p.x-origin.x,p.z-origin.z);
          waypoint=null;
          for(const angle of [yaw,yaw+1,yaw-1,yaw+1.5,yaw-1.5]){
            const away={x:origin.x+Math.sin(angle)*(minSpace+.32),z:origin.z+Math.cos(angle)*(minSpace+.32)};
            if(reachable(away)&&clear(slot,away)){waypoint=away;break;}
          }
        }
        let moved = false, speed = 0;
        if (waypoint) {
          const remaining = distance(p, waypoint);
          if (remaining > .20) {
            speed = Math.min(5.7, 1.6+Math.max(0, distance(p, origin)-1.4)*1.8);
            const ratio = Math.min(1, speed*dt/remaining);
            const step = {x: p.x+(waypoint.x-p.x)*ratio, z: p.z+(waypoint.z-p.z)*ratio};
            if ((distance(step,origin)>=minSpace||distance(step,origin)>ownerGap) && clear(slot, step) && trace(step)) {
              const yaw = Math.atan2(step.x-p.x, step.z-p.z);
              const turn = yaw-model.rotation.y;
              model.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn))*Math.min(1, dt*10);
              if (!remote&&grounded) world.landscape?.trackAnimal?.(anchor,slot.id,p.x,p.z,step.x,step.z);
              p.set(step.x, nav.templeGroundHeight(step.x, step.z), step.z);
              moved = ratio > 0;
            }
          }
        }
        slot.waiting = !moved && distance(p, origin)>3.5 ? slot.waiting+dt : 0;
        play(slot, moved, speed);
        if(!moved&&ownerGap<4){
          const yaw=Math.atan2(origin.x-p.x,origin.z-p.z)-model.rotation.y;
          model.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*Math.min(1,dt*4.2);
        }
        mixer?.update(dt);
        if(!remote&&!moved&&ownerGap<3.5)care?.greet(a,slot.id,elapsed,.37);
        if(a.crane){
          const takeOff=moved&&speed>2.45&&ownerGap>1.85&&openSky(nav,p)&&openSky(nav,origin);
          a.flight=T.MathUtils.clamp(a.flight+(takeOff?1.65:-2.3)*dt,0,1);
          model.position.y=T.MathUtils.smoothstep(a.flight,0,1)*1.38;
          a.crane.update(dt,{flight:a.flight,speed:moved?speed:0,pet:0,time:elapsed});
        }
      }
    }
    function status() {
      return slots.map(slot => ({
        id: slot.id, enabled: slot.enabled, error: slot.error,
        loading: !!slot.loading, following: !!slot.actor?.anchor.parent,
        position: slot.actor?.anchor.parent ? slot.actor.anchor.position.toArray() : null
      }));
    }
    function dispose() {
      disposed = true;
      slots.forEach(hide);
      for (const slot of slots) if (slot.actor) {
        const {model,mixer} = slot.actor;
        if(slot.actor.crane){slot.actor.crane.dispose();continue;}
        mixer.uncacheRoot(model);
        model.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
      }
      listeners.clear();
    }
    return {setActive, update, afterLanding, status, dispose, wait,name:idName,
      get companion(){return slots.find(s=>s.enabled&&s.actor?.anchor.parent)?.actor;},
      get staying(){return stay;},
      get activeId() { return slots.find(slot => slot.enabled)?.id || ''; },
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
    };
  }

  function mountControls(pets, top, stroke, ride) {
    const container = document.createElement('div');
    container.className = 'pet-controls';
    const toggle = document.createElement('button');
    toggle.id = 'pet-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'pet-panel');
    const panel = document.createElement('section');
    panel.id = 'pet-panel';
    const title = document.createElement('strong');
    panel.append(title);
    container.append(toggle, panel);
    top.append(container);
    if(ride)window.TempleFlight.rideButton(panel,()=>{setOpen(false);ride();});
    const rows = pets.status().map(({id}) => {
      const row = document.createElement('div');
      row.className = 'pet-row';
      const description = document.createElement('div');
      const name = document.createElement('span');
      const state = document.createElement('small');
      state.setAttribute('aria-live', 'polite');
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => pets.setActive(id, !pets.status().find(slot => slot.id === id).enabled));
      description.append(name, state);
      row.append(description, button);
      panel.append(row);
      return {name, state, button};
    });
    const commands=document.createElement('div'),greet=document.createElement('button'),hold=document.createElement('button');
    const note=document.createElement('small');
    commands.className='pet-row pet-commands';
    commands.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
    note.style.cssText='width:100%;line-height:1.45;font-size:13px';
    greet.type=hold.type='button';
    for(const button of [greet,hold])button.style.flex='1 0 auto';
    commands.append(greet,hold,note);panel.append(commands);
    greet.addEventListener('click',()=>{setOpen(false);stroke?.();});
    hold.addEventListener('click',()=>pets.wait(!pets.staying));
    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        document.exitPointerLock?.();
        document.dispatchEvent(new CustomEvent('temple-ui-open', {detail:'pets'}));
      }
    }
    toggle.addEventListener('click', () => setOpen(panel.hidden));
    container.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); event.preventDefault(); event.stopPropagation(); }
    });
    document.addEventListener('pointerdown', event => { if (!container.contains(event.target)) setOpen(false); });
    document.addEventListener('temple-ui-open', event => { if (event.detail !== 'pets') setOpen(false); });
    document.addEventListener('temple-hud-hidden', () => setOpen(false));
    function render() {
      const names = labels[window.TempleI18n?.locale] || labels['zh-CN'];
      toggle.textContent = names[0];
      panel.setAttribute('aria-label', names[0]);
      title.textContent = names[0];
      pets.status().forEach((slot, i) => {
        const row = rows[i], name = pets.name(slot.id);
        row.name.textContent = name;
        row.state.textContent = names[slot.error ? 8 : slot.enabled ? slot.loading || !slot.following ? 5 : 6 : 7];
        if(slot.following&&pets.staying)row.state.textContent=window.TempleCare.labels()[8];
        row.button.textContent = names[slot.enabled ? 4 : 3];
        row.button.setAttribute('aria-label', name+' · '+row.button.textContent);
        row.button.setAttribute('aria-pressed', String(slot.enabled));
      });
      const l=window.TempleCare.labels();
      commands.style.display=pets.companion?'flex':'none';
      greet.textContent=l[5];hold.textContent=l[pets.staying?7:6];hold.setAttribute('aria-pressed',String(pets.staying));
      note.hidden=pets.activeId!=='crane';note.textContent=l[9];
    }
    pets.subscribe(render);
    window.TempleI18n?.onChange(render);
    setOpen(false);
    render();
  }
  window.TemplePets = {create, mountControls};
})();
;
/* Daily invitations and the library novice's fortune sticks. */
(function () {
  const invitations = {
    'zh-CN': ['随我听一声木鱼，等余音散了再走。','今天去海边吧。看一道白浪，从出现到消散。','藏经阁里挑一句喜欢的话，坐一会儿再走。','岛上的猫醒了。走近些，让它先看看你。','去花田走一圈，找一朵朝着光的花。','进茶室坐坐，给自己留一盏茶的工夫。','抬头看看殿里的圆纹，从中心慢慢看到最外圈。'],
    'zh-TW': ['隨我聽一聲木魚，等餘音散了再走。','今天去海邊吧。看一道白浪，從出現到消散。','藏經閣裡挑一句喜歡的話，坐一會兒再走。','島上的貓醒了。走近些，讓牠先看看你。','去花田走一圈，找一朵朝著光的花。','進茶室坐坐，給自己留一盞茶的工夫。','抬頭看看殿裡的圓紋，從中心慢慢看到最外圈。'],
    en: ['Listen to the woodfish until the last note fades.','At the shore, follow one white wave until it disappears.','Choose a line in the scripture hall and sit with it awhile.','The cat is awake. Come close and let it look at you.','Walk the flower path and find a bloom facing the light.','Take a seat in the tea room. Stay for a cup.','Trace a circle on the temple wall, from its heart to its edge.'],
    ja: ['木魚の余韻が消えるまで、耳を澄ませましょう。','浜辺で、白い波が消えるまで見届けましょう。','経蔵で好きな一節を選んで、少し座ってみましょう。','猫が目を覚ましました。そっと近づいてみましょう。','花畑で、光のほうを向いた花を探してみましょう。','茶室で、お茶一杯ぶんの時間を過ごしましょう。','堂内の壁の円を、中心から外側へ目でたどってみましょう。'],
    ko: ['목탁 소리가 잦아들 때까지 귀를 기울여 보세요.','바닷가에서 흰 파도 하나가 사라질 때까지 바라보세요.','경전에서 마음에 드는 한 구절을 골라 잠시 앉아 보세요.','고양이가 깨어났어요. 살며시 다가가 눈을 맞춰 보세요.','꽃길에서 빛을 향해 핀 꽃 한 송이를 찾아보세요.','다실에 앉아 차 한 잔의 여유를 누려 보세요.','법당 벽의 원을 가운데부터 가장자리까지 눈으로 따라가 보세요.']
  };
  const fortunes={
    'zh-CN':{
      title:'求签 · 解签',hint:'从小和尚手中的签筒抽一支签，听他解签。',draw:'抽一支签',close:'合上签册',number:n=>'第 '+n+' 签',
      slips:[
        ['浮云暂遮月，稍候见清光','心里还乱时，给自己一点时间。先做一件小事，等心静下来再决定。'],
        ['春水绕山行，自有入海时','遇到难走的路，可以换个方向。今天先试一步，看看哪里走得通。'],
        ['一灯分千火，光色两相明','若有人与你同路，不妨分一点力气给他。若你累了，也可以开口请人帮忙。'],
        ['竹影疏窗动，茶香一盏长','留一盏茶的工夫给自己。听听窗外的声音，把今天走过的路想一想。']
      ]
    },
    'zh-TW':{
      title:'求籤 · 解籤',hint:'從小和尚手中的籤筒抽一支籤，聽他解籤。',draw:'抽一支籤',close:'闔上籤冊',number:n=>'第 '+n+' 籤',
      slips:[
        ['浮雲暫遮月，稍候見清光','心裡還亂時，給自己一點時間。先做一件小事，等心靜下來再決定。'],
        ['春水繞山行，自有入海時','遇到難走的路，可以換個方向。今天先試一步，看看哪裡走得通。'],
        ['一燈分千火，光色兩相明','若有人與你同路，不妨分一點力氣給他。若你累了，也可以開口請人幫忙。'],
        ['竹影疏窗動，茶香一盞長','留一盞茶的工夫給自己。聽聽窗外的聲音，把今天走過的路想一想。']
      ]
    },
    en:{
      title:'Fortune sticks',hint:'Draw a bamboo slip and hear the novice’s reading.',draw:'Draw a slip',close:'Close',number:n=>'Slip '+n,
      slips:[
        ['A passing cloud hides the moon. Wait for the clear light.','Give yourself a little time. Do one small thing, then decide when your mind settles.'],
        ['Spring water winds through the hills and finds the sea.','If the path gets difficult, try a different direction. Take one step and see where it leads.'],
        ['One lamp lights a thousand flames. Each burns just as bright.','If someone is walking beside you, share the work. If you are tired, ask for a hand.'],
        ['Bamboo shadows cross the lattice. The scent of tea lingers.','Set aside the time it takes to drink a cup of tea. Listen to the world outside and think back over your day.']
      ]
    },
    ja:{
      title:'おみくじ',hint:'小僧の筒から一本引いて、ことばに耳を傾けましょう。',draw:'おみくじを引く',close:'閉じる',number:n=>'第 '+n+' 番',
      slips:[
        ['流れる雲が月を隠す。やがて澄んだ光が差す。','気持ちが落ち着くまで、小さなことを一つだけ。決めるのはそのあとでも大丈夫です。'],
        ['春の水は山を巡り、やがて海にたどり着く。','道が険しければ、別の方角へ。まず一歩、歩いてみましょう。'],
        ['一つの灯から千の灯へ。光はどれも明るい。','道連れには手を貸しましょう。疲れたときは、あなたも手を借りていいのです。'],
        ['格子窓に竹の影。お茶の香りが残る。','お茶一杯の時間を自分に。外の音を聴いて、今日をゆっくり振り返りましょう。']
      ]
    },
    ko:{
      title:'운세 풀이',hint:'동자승의 통에서 대나무 제비를 뽑고 이야기를 들어보세요.',draw:'제비 뽑기',close:'닫기',number:n=>n+'번 제비',
      slips:[
        ['구름이 잠시 달을 가려도, 곧 맑은 빛이 비친다.','마음이 복잡할 때에는 작은 일 하나부터 해보세요. 마음이 가라앉으면 그때 결정하세요.'],
        ['봄물이 산을 돌아 마침내 바다에 이른다.','길이 험하면 방향을 바꿔 보세요. 한 걸음 내딛고 어디로 이어지는지 살펴보세요.'],
        ['등불 하나가 천 개의 불을 밝힌다. 빛은 저마다 환하다.','함께 걷는 사람에게 손을 내밀어 주세요. 지칠 때에는 도움을 청해도 좋습니다.'],
        ['창살에 대나무 그림자가 일렁이고, 차 향이 오래 남는다.','차 한 잔만큼의 시간을 스스로에게 주세요. 바깥 소리에 귀 기울이며 하루를 돌아보세요.']
      ]
    }
  };
  const wording=()=>fortunes[window.TempleI18n?.locale]??fortunes.en;

  function makeFortuneTube(T){
    const tube=new T.Group();
    tube.name='Bamboo fortune-stick tube';
    const lacquer=new T.MeshStandardMaterial({color:0x843b23,roughness:.52});
    const brass=new T.MeshStandardMaterial({color:0xd0a35a,roughness:.36,metalness:.4});
    const inner=new T.MeshStandardMaterial({color:0x3d2718,roughness:.8,side:T.DoubleSide});
    const bamboo=new T.MeshStandardMaterial({color:0xe0bf70,roughness:.75});
    const vermilion=new T.MeshStandardMaterial({color:0xa33926,roughness:.58});
    const place=(geometry,material,y,parent=tube)=>{
      const mesh=new T.Mesh(geometry,material);
      mesh.position.y=y;parent.add(mesh);return mesh;
    };
    place(new T.CylinderGeometry(.052,.047,.166,20,1,true),lacquer,0);
    place(new T.CylinderGeometry(.047,.044,.16,20,1,true),inner,0);
    place(new T.CylinderGeometry(.047,.047,.014,20),lacquer,-.078);
    const rim=new T.TorusGeometry(.048,.0044,7,24);
    for(const y of [-.069,.079])place(rim,brass,y).rotation.x=Math.PI/2;
    const stickShape=new T.BoxGeometry(.008,.133,.005);
    const tipShape=new T.BoxGeometry(.008,.032,.005);
    const sticks=Array.from({length:7},(_,index)=>{
      const stick=new T.Group(),angle=index*Math.PI*2/7;
      stick.position.set(Math.cos(angle)*.029,.065+index%3*.007,Math.sin(angle)*.029);
      stick.rotation.set(Math.sin(angle)*.14,angle,-Math.cos(angle)*.14);
      place(stickShape,bamboo,0,stick);place(tipShape,vermilion,.05,stick);
      tube.add(stick);return stick;
    });
    return {tube,sticks};
  }

  window.TempleGuide = {
    create(T, world, groundHeight, notice) {
      const {templeSceneLayout,templeIndoorArea}=window.TempleNavigation;
      const {x,z,room,yaw}=templeSceneLayout.props.fortuneGuide;
      let model, mixer, idle, bow, loading = false, nextAttempt = 0;
      let accumulated = 0, greeted = false, animationClock = 0, readyToBow = true, updateCalls=0,lastClock=0,lastDistance=0,lastLoadGate=false;
      let hand, fortuneTube, dialog, drawn=-1, lifted=0;
      const guideEye = new T.Vector3(), palm = new T.Vector3();
      function inRoom(position){return templeIndoorArea(position.x,position.z)===room;}
      function near(position){return !!position&&Math.hypot(position.x-x,position.z-z)<2.65&&inRoom(position);}
      function clearDraw(){
        if(drawn<0)return;
        fortuneTube.sticks[drawn].position.y-=lifted;
        drawn=-1;lifted=0;
      }
      function open(position){
        if(!near(position)||dialog?.open)return false;
        if(!dialog){
          dialog=document.createElement('dialog');
          dialog.id='fortune-dialog';
          dialog.setAttribute('aria-labelledby','fortune-title');
          dialog.innerHTML='<h2 id="fortune-title"></h2><p class="fortune-hint"></p><div class="fortune-slip" aria-live="polite"><span></span><strong></strong><p></p></div><div class="fortune-buttons"><button type="button" class="fortune-draw"></button><button type="button" class="fortune-close"></button></div>';
          const draw=dialog.querySelector('.fortune-draw'),close=dialog.querySelector('.fortune-close'),slip=dialog.querySelector('.fortune-slip');
          draw.addEventListener('click',()=>{
            const text=wording(),index=Math.floor(Math.random()*text.slips.length),[verse,reading]=text.slips[index];
            drawn=index;slip.children[0].textContent=text.number(index+1);
            slip.children[1].textContent=verse;slip.children[2].textContent=reading;
            close.focus();draw.hidden=true;
          });
          close.addEventListener('click',()=>dialog.close());
          dialog.addEventListener('close',clearDraw);
          document.body.appendChild(dialog);
        }
        clearDraw();
        const text=wording();
        dialog.querySelector('h2').textContent=text.title;
        dialog.querySelector('.fortune-hint').textContent=text.hint;
        for(const line of dialog.querySelector('.fortune-slip').children)line.textContent='';
        const draw=dialog.querySelector('.fortune-draw');
        draw.hidden=false;draw.textContent=text.draw;
        dialog.querySelector('.fortune-close').textContent=text.close;
        model.rotation.y=Math.atan2(position.x-x,position.z-z);
        document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'fortune'}));
        dialog.showModal();draw.focus();return true;
      }
      function placeTube(dt){
        if(!hand)return;
        hand.getWorldPosition(palm);
        model.worldToLocal(palm);
        fortuneTube.tube.position.copy(palm);
        fortuneTube.tube.position.x-=.021;
        fortuneTube.tube.position.z+=.058;
        if(drawn>=0){
          const rise=Math.min(.043-lifted,dt*.14);
          fortuneTube.sticks[drawn].position.y+=rise;lifted+=rise;
        }
      }
      async function load() {
        loading = true;
        try {
          const asset = await window.TempleGLB.load('assets/monk-guide.glb');
          model = asset.scene;
          model.name = 'Fortune novice in the Scripture library';
          model.scale.setScalar(1.28);
          model.position.set(x, groundHeight(x,z), z);
          model.rotation.y = yaw;
          world.scene.add(model);
          hand=model.getObjectByName('Hand_R');
          if(hand){
            fortuneTube=makeFortuneTube(T);
            model.add(fortuneTube.tube);
            placeTube(0);
          }
          mixer = new T.AnimationMixer(model);
          const clip = name => asset.animations.find(action => action.name === name);
          idle = mixer.clipAction(clip('Idle_Breathing_Loop'));
          const bowClip = clip('Respectful_Bow').clone();
          // The scan faces +Z. Its two spinal keys pitch backward, while the
          // head already nods forward. Reverse just the spine's sagittal pitch.
          for(const track of bowClip.tracks){
            if(track.name==='Spine_01.quaternion'||track.name==='Spine_02.quaternion'){
              for(let i=0;i<track.values.length;i+=4)track.values[i]*=-1;
            }
          }
          bow = mixer.clipAction(bowClip).setLoop(T.LoopRepeat,3);
          mixer.addEventListener('finished', e => { if(e.action === bow) idle.reset().play(); });
          idle.play();
        } catch (error) {
          if(model)world.scene.remove(model);
          model = null; hand=null; fortuneTube=null; nextAttempt = performance.now() + 30000;
          console.warn('Temple guide:', error.message);
        } finally { loading = false; }
      }
      return {near,open,label:()=>wording().title,get isOpen(){return !!dialog?.open;},diagnostics(){return {modelLoaded:!!model,handLoaded:!!hand,tubeReady:!!fortuneTube,loading,retryAt:nextAttempt,updateCalls,lastClock,lastDistance,lastLoadGate};}, update(dt, position, clock, allowGreeting, camera) {
        updateCalls++;lastClock=clock;lastDistance=Math.hypot(position.x-x,position.z-z);lastLoadGate=clock>2&&lastDistance<55;
        const dx=position.x-x, dz=position.z-z, d2=dx*dx+dz*dz;
        if(!model) {
          // Warm the novice asset as the player approaches the west pavilion;
          // the model is already visible by the time the player reaches its door.
          if(d2<55*55 && !loading && performance.now()>=nextAttempt && window.TempleGLB)load();
          return;
        }
        if(d2>=12*12)readyToBow=true;
        model.visible=d2<50*50;
        if(!model.visible)return;
        const canGreet=allowGreeting&&inRoom(position);
        if(readyToBow && d2<=7.5*7.5 && canGreet && !bow.isRunning()){
          guideEye.set(x,model.position.y+1.2,z);
          if(camera)guideEye.project(camera);
          if(!camera||(Math.abs(guideEye.x)<.95 && Math.abs(guideEye.y)<.95 && guideEye.z>=-1 && guideEye.z<=1)){
            readyToBow=false;
            if(d2>.04)model.rotation.y=Math.atan2(dx,dz);
            idle.stop();bow.reset().play();
          }
        }
        accumulated+=dt;
        if(accumulated>=(d2<100?1/30:1/12)){mixer.update(accumulated);placeTube(accumulated);accumulated=0;}
        if(d2<2.8*2.8 && canGreet && !greeted && clock>animationClock) {
          greeted=true; animationClock=clock+15;
          if(!bow.isRunning())model.rotation.y=Math.atan2(dx,dz);
          const messages=invitations[window.TempleI18n?.locale]||invitations.en;
          notice(messages[new Date().getDay()],5);
        }
        if(d2>6*6)greeted=false;
      }};
    }
  };
})();
;
/* Small, deterministic runtime budgets. Assets and game state stay unchanged. */
(function(){
 'use strict';
 const levels=Object.freeze([
  Object.freeze({name:'high',shadows:true,effects:1,scale:1}),
  Object.freeze({name:'balanced',shadows:true,effects:.7,scale:.85}),
  Object.freeze({name:'low',shadows:false,effects:.45,scale:.65})
 ]);
 function createBudget({coarse=false,memory=0,cores=0}={}){
  // Input type does not tell us how fast the GPU is.
  let level=(memory>0&&memory<=4)||(cores>0&&cores<=4)?2:0;
  let slow=0,steady=0,nextChange=0,severe=0,relief=false,recovered=0;
  const lighter=Object.freeze({...levels[2],scale:.52});
  return {get level(){return level;},get settings(){return relief?lighter:levels[level];},
   sample(fps,now,active=true){
    if(!active||!Number.isFinite(fps)||fps<=0){slow=steady=severe=recovered=0;return false;}
    slow=fps<40?slow+1:0;
    // Skip the intermediate shadowed preset only if both windows are very slow.
    severe=fps<23?severe+1:0;
    if(severe>=2&&level<2&&now>=nextChange){
     level=2;slow=steady=severe=0;nextChange=now+5000;return true;
    }
    // Only sustained distress at the lowest preset changes the pixel
    // budget further. Restore it before attempting lighting upgrades.
    if(level===2&&!relief&&severe>=3&&now>=nextChange){
     relief=true;recovered=steady=slow=severe=0;nextChange=now+5000;return true;
    }
    if(relief){
     recovered=fps>=43&&now>=nextChange?recovered+1:0;
     if(recovered<6)return false;
     relief=false;recovered=steady=slow=severe=0;nextChange=now+5000;return true;
    }
    // A short shader compilation spike should not blur an entire visit.
    steady=fps>=56&&now>=nextChange?steady+1:0;
    if(steady>=12&&level>0){
     level--;slow=steady=0;nextChange=now+8000;return true;
    }
    if(slow<2||level===2||now<nextChange)return false;
    level++;slow=0;nextChange=now+5000;return true;
   }
  };
 }
 function direction(x,y){const length=Math.hypot(x,y);return length>1e-5?{x:x/length,y:y/length,moving:true}:{x:0,y:0,moving:false};}
 function poseInterval(distanceSquared){return distanceSquared<18*18?0:distanceSquared<35*35?50:distanceSquared<55*55?100:200;}
 const actions={
  'zh-CN':{idle:'静候',walk:'行走',run:'奔跑',jump:'跳跃',sit:'打坐',lie:'仰躺',greet:'合十',pray:'礼拜',read:'读经',tea:'喝茶',woodfish:'木鱼',incense:'上香'},
  'zh-TW':{idle:'靜候',walk:'行走',run:'奔跑',jump:'跳躍',sit:'打坐',lie:'仰躺',greet:'合十',pray:'禮拜',read:'讀經',tea:'喝茶',woodfish:'木魚',incense:'上香'},
  en:{idle:'Idle',walk:'Walking',run:'Running',jump:'Jumping',sit:'Seated',lie:'Resting',greet:'Greeting',pray:'Bowing',read:'Reading',tea:'Tea',woodfish:'Woodfish',incense:'Incense'},
  ja:{idle:'待機',walk:'歩行',run:'走行',jump:'ジャンプ',sit:'座禅',lie:'仰向け',greet:'合掌',pray:'礼拝',read:'読経',tea:'お茶',woodfish:'木魚',incense:'焼香'},
  ko:{idle:'대기',walk:'걷기',run:'달리기',jump:'점프',sit:'참선',lie:'눕기',greet:'합장',pray:'절하기',read:'독경',tea:'차',woodfish:'목탁',incense:'분향'}
 };
 for(const [lang,scooter,palanquin] of [['zh-CN','骑摩托','乘轿'],['zh-TW','騎摩托車','乘轎'],['en','Riding a scooter','In a sedan chair'],['ja','スクーター','輿に乗る'],['ko','스쿠터','가마']]){
   Object.assign(actions[lang],{scooter,palanquin});
 }
 function playerLabel(name,action,distance,locale='zh-CN'){
  const table=actions[locale]||actions.en,unit=locale==='zh-CN'||locale==='zh-TW'?'米':'m';
  return name+' · '+(table[action]||table.idle)+' · '+Math.round(Math.max(0,distance))+unit;
 }
 // Canvas writes discard the current image, including writes of the same size.
 // Commit a pending change only when a new frame is about to replace it.
 // Reuse a complete map between updates. Rebuild on a lighting transition,
 // context restore, or camera cut. Manual HD keeps the full refresh rate.
 function createShadowClock(){
  let last=-Infinity,x=0,y=0,z=0,previous=null;
  return function schedule(map,now,light,eye,hd){
   if(!map.enabled||!light){
    previous=null;map.autoUpdate=true;return;
   }
   const due=hd||light!==previous||map.needsUpdate||now-last>=1000/30-.75||
    (x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2>1;
   map.autoUpdate=!!hd;
   map.needsUpdate=!!due;
   if(due){last=now;x=eye.x;y=eye.y;z=eye.z;previous=light;}
  };
 }
 function createSurface(renderer,gate,{suspend,restore}){
  const canvas=renderer.domElement,gl=renderer.getContext?.();
  canvas.style.width=canvas.style.height='100%';
  let dirty=true,lost=false,rebuilding=false,pressure=0,losses=0;
  let width=0,height=0,dpr=0,logicalWidth=0,logicalHeight=0;
  let failures=0,retryAt=0,notice=null,timer=0;
  function showRecovery(){
   if(notice)return;
   const words=({
    'zh-CN':['正在恢复画面…','重新加载游戏'],
    'zh-TW':['正在恢復畫面…','重新載入遊戲'],
    ja:['画面を復元中…','ゲームを再読み込み'],
    ko:['화면을 복구하는 중…','게임 다시 불러오기']
   })[window.TempleI18n?.locale]||['Restoring the scene…','Reload game'];
   notice=document.createElement('div');
   notice.id='scene-recovery';
   notice.setAttribute('role','status');
   notice.style.cssText='position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;align-content:center;gap:1rem;background:radial-gradient(ellipse at center,#21433d,#0b201e);color:#ffefca;font:500 1rem/1.5 system-ui;letter-spacing:.08em;touch-action:none';
   notice.textContent=words[0];
   document.body.append(notice);
   // Keep the room and player in place. Only the user can request a reload.
   timer=setTimeout(()=>{
    if(!notice)return;
    const retry=document.createElement('button');
    retry.type='button';retry.textContent=words[1];
    retry.style.cssText='background:#f3deb1;color:#16312c;font:inherit;border:0;border-radius:2rem;padding:.7rem 1.35rem';
    retry.onclick=()=>{
     try{sessionStorage.setItem('temple-retry-entry','1');}catch{}
     location.reload();
    };
    notice.append(retry);
   },8000);
  }
  function contextLost(event){
   event?.preventDefault();
   if(lost)return;
   lost=true;losses++;dirty=true;
   showRecovery();suspend();
  }
  canvas.addEventListener('webglcontextlost',contextLost);
  canvas.addEventListener('webglcontextrestored',()=>{
   // Three restores its caches first. Rebuild resolution and shadows on the
   // next visible frame, even when returning with the same viewport.
   lost=false;rebuilding=true;dirty=true;failures=retryAt=0;
   pressure=Math.min(2,pressure+1);width=height=dpr=0;
  });
  function unavailable(){
   if(!lost&&gl?.isContextLost?.())contextLost();
   return lost;
  }
  function begin(camera,now){
   if(unavailable()||now<retryAt)return false;
   const w=window.innerWidth,h=window.innerHeight;
   if(!(w>=2&&h>=2&&Number.isFinite(w*h))){dirty=true;return false;}
   if(w!==logicalWidth||h!==logicalHeight){
    dirty=true;logicalWidth=w;logicalHeight=h;
    camera.aspect=w/h;camera.updateProjectionMatrix();
   }
   if(rebuilding){restore();rebuilding=false;}
   return true;
  }
  function commitSize(detailScale){
   const w=logicalWidth,h=logicalHeight;
   const limit=gate?.hd?2:gate?.eco?1.15:1.5;
   const ratio=Math.min(limit,Math.max(window.devicePixelRatio||1,gate?.hd?1.2:1));
   const budget=gate?.hd?3840*2160:gate?.eco?1280*800:2560*1440;
   const scale=gate?.hd?1:gate?.eco?Math.min(.72,detailScale):detailScale;
   // Only a real context loss reduces this session's GPU footprint.
   // Keep foliage and textures intact, and honor a manual quality change.
   const cap=scale<.6?(gate?.software?116640:810000):pressure===2?1024000:pressure?1728000:budget;
   const target=Math.min(ratio*scale,pressure===2?1:pressure?1.25:limit,Math.sqrt(Math.min(budget,cap)/(w*h)));
   if(w!==width||h!==height||target!==dpr){
    if(renderer.setDrawingBufferSize)renderer.setDrawingBufferSize(w,h,target);
    else{
     if(renderer.getPixelRatio()!==target)renderer.setPixelRatio(target);
     renderer.setSize(w,h,false);
    }
    width=w;height=h;dpr=target;
   }
   dirty=false;
  }
  // Restore an extra step of spatial resolution after the camera settles.
  // Compare against the last stable pose so slow pans accumulate. No GPU
  // readback and no resize while the same detail tier remains active.
  let stillSince=0,focus=false,px=NaN,py,pz,qx,qy,qz,qw,fov;
  function focusScale(camera,scale,now){
   const p=camera?.position,q=camera?.quaternion;
   if(!p||!q)return scale;
   if(!Number.isFinite(px)||(p.x-px)**2+(p.y-py)**2+(p.z-pz)**2>.0004||
      Math.abs(qx*q.x+qy*q.y+qz*q.z+qw*q.w)<.999999||fov!==camera.fov){
    px=p.x;py=p.y;pz=p.z;qx=q.x;qy=q.y;qz=q.z;qw=q.w;fov=camera.fov;
    stillSince=now;
   }
   const next=now-stillSince>=950&&scale<1&&!pressure&&!gate?.eco&&!gate?.hd&&!gate?.software;
   if(next!==focus){focus=next;dirty=true;}
   return !focus?scale:scale<.6?.65:scale<.8?.82:1;
  }
  function present(scene,camera,detailScale,now){
   if(lost)return false;
   detailScale=focusScale(camera,detailScale,now);
   try{
    if(failures)renderer.resetState?.();
    if(dirty){
     commitSize(detailScale);
     if(unavailable())return false;
    }
    renderer.render(scene,camera);
    if(unavailable())return false;
   }catch(error){
    if(unavailable())return false;
    if(!failures)console.error(error);
    failures++;dirty=true;
    if(failures>=3)retryAt=now+Math.min(2000,250*(failures-2));
    showRecovery();
    return false;
   }
   if(notice){clearTimeout(timer);notice.remove();notice=null;}
   failures=retryAt=0;
   return true;
  }
  return {begin,present,refresh(){dirty=true;},manualQuality(){if(!lost)pressure=0;dirty=true;},
   get pending(){return dirty;},get pressure(){return pressure;},
   get status(){return {lost,losses,pressure,failures,recovering:!!notice};}};
 }
 window.TemplePerformance={createSurface,createBudget,createShadowClock,direction,poseInterval,playerLabel,levels};
})();
;
/* The rig is authored in metres. Scale the assembled figure once. Only the game
   controller may translate or turn the outer group. */
(function(){
 'use strict';
 // Short tail of the game-tested donor run-stop, retargeted onto the stocked
 // 24-joint avatar. Only animation tracks are included (no new body or costume).
 // Source: Carnegie Mellon University Graphics Lab, motion capture 16_08.
 const ADULT_BRAKE={"man":{"time":[0.0,0.03403,0.06805,0.10208,0.13611,0.17014,0.20417,0.23819,0.27222,0.30625,0.34028,0.3743,0.40833,0.44236,0.47639,0.51042,0.54444],"q":{"Hips":[-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997,-0.00345,-0.00508,-0.00508,0.99997],"Spine02":[0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],"Spine01":[0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],"Spine":[-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995,-0.00015,-0.00675,-0.0068,0.99995],"neck":[-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],"Head":[0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703,0.06693,-0.02598,-0.02775,0.99703],"LeftShoulder":[-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172,-0.54703,-0.44365,-0.43405,0.56172],"LeftArm":[-0.65862,0.44132,-0.30067,0.53014,-0.65747,0.43904,-0.30467,0.53118,-0.65707,0.43826,-0.30602,0.53154,-0.65667,0.4375,-0.30736,0.5319,-0.6559,0.43604,-0.30989,0.53257,-0.65493,0.43423,-0.31303,0.5334,-0.65383,0.43218,-0.31657,0.53434,-0.64983,0.4309,-0.3196,0.53843,-0.63561,0.43099,-0.32273,0.55326,-0.61345,0.43305,-0.32362,0.57568,-0.58572,0.4368,-0.32139,0.60237,-0.55408,0.44042,-0.31799,0.6308,-0.52086,0.44291,-0.31451,0.6585,-0.48907,0.44422,-0.31117,0.68312,-0.46225,0.44497,-0.30767,0.70261,-0.44376,0.44538,-0.30481,0.71541,-0.43692,0.44556,-0.30357,0.72001],"LeftForeArm":[0.27175,0.28048,0.04018,0.91971,0.30382,0.28437,0.03031,0.9088,0.34435,0.2887,0.01818,0.89317,0.38605,0.29234,0.00659,0.87491,0.42329,0.29485,-0.00281,0.85667,0.45287,0.29629,-0.00947,0.84085,0.47447,0.29697,-0.01364,0.82855,0.48239,0.29452,-0.01857,0.82475,0.46403,0.28302,-0.02952,0.83887,0.42855,0.26538,-0.0423,0.86263,0.38578,0.2455,-0.05136,0.88784,0.34258,0.22675,-0.05167,0.91025,0.30398,0.21159,-0.04138,0.92796,0.27495,0.20111,-0.02272,0.93992,0.2591,0.19477,-0.00119,0.94601,0.25415,0.19133,0.01636,0.94791,0.25349,0.19022,0.02345,0.94816],"LeftHand":[-0.11557,-0.25837,-0.09962,0.95392,-0.11557,-0.25837,-0.09962,0.95392,-0.11557,-0.25837,-0.09962,0.95392,-0.11557,-0.25837,-0.09962,0.95392,-0.11557,-0.25837,-0.09962,0.95392,-0.11557,-0.25837,-0.09962,0.95392,-0.11557,-0.25837,-0.09962,0.95392,-0.11289,-0.25624,-0.10152,0.95461,-0.10301,-0.24841,-0.11031,0.95682,-0.09391,-0.24013,-0.1256,0.95799,-0.09319,-0.236,-0.14493,0.95635,-0.10404,-0.23739,-0.16306,0.95196,-0.12478,-0.24249,-0.17368,0.94629,-0.1488,-0.24796,-0.17323,0.94147,-0.16707,-0.25142,-0.16372,0.93919,-0.1756,-0.25274,-0.15195,0.93925,-0.1777,-0.25296,-0.1464,0.93968],"LeftUpLeg":[0.95502,0.14275,0.04245,0.25645,0.95646,0.14129,0.04275,0.2518,0.95782,0.14007,0.043,0.24722,0.95909,0.13959,0.04314,0.24247,0.9602,0.13962,0.0432,0.23804,0.96135,0.13931,0.04331,0.23351,0.96261,0.13884,0.04346,0.22849,0.96481,0.13748,0.04378,0.21983,0.96914,0.13327,0.04462,0.20254,0.97505,0.12537,0.04607,0.17729,0.98113,0.11536,0.04783,0.14761,0.9863,0.10459,0.04962,0.11756,0.99033,0.09363,0.05138,0.08851,0.99322,0.08297,0.05302,0.06173,0.99499,0.0739,0.05437,0.03976,0.99586,0.06764,0.05528,0.02508,0.99612,0.06532,0.05561,0.01966],"LeftLeg":[0.46179,-0.00081,0.09469,0.88192,0.46457,-0.00076,0.09555,0.88037,0.4667,-0.00072,0.09625,0.87916,0.46779,-0.00069,0.09657,0.87855,0.469,-0.00061,0.09672,0.87789,0.46992,-0.00058,0.09696,0.87737,0.46989,-0.00064,0.09717,0.87736,0.46091,-0.00179,0.09536,0.88231,0.42496,-0.00622,0.08731,0.90097,0.37051,-0.01257,0.07576,0.92565,0.30701,-0.0191,0.06315,0.94942,0.24409,-0.02447,0.05166,0.96807,0.18789,-0.02797,0.04299,0.98085,0.14325,-0.02934,0.03815,0.98852,0.11141,-0.02912,0.03643,0.99268,0.09243,-0.02826,0.03646,0.99465,0.08598,-0.02781,0.03669,0.99523],"LeftFoot":[-0.47344,0.18753,-0.24607,0.8247,-0.47656,0.18668,-0.24897,0.82223,-0.48236,0.18466,-0.25221,0.8183,-0.4901,0.18196,-0.25487,0.81347,-0.5006,0.1782,-0.25757,0.80703,-0.51118,0.1742,-0.26068,0.80024,-0.52127,0.17022,-0.26377,0.79356,-0.52743,0.16677,-0.26535,0.78968,-0.50839,0.1707,-0.25957,0.80313,-0.47588,0.1778,-0.25287,0.8234,-0.44157,0.18483,-0.24824,0.84216,-0.41158,0.19087,-0.24646,0.8564,-0.38838,0.19578,-0.24694,0.86594,-0.37453,0.19872,-0.24886,0.87081,-0.36753,0.2003,-0.25016,0.87305,-0.36454,0.2011,-0.25033,0.87407,-0.3637,0.20136,-0.25015,0.87441],"LeftToeBase":[0.16257,0.82666,-0.32884,0.4267,0.16257,0.82666,-0.32884,0.4267,0.16257,0.82666,-0.32884,0.4267,0.16257,0.82666,-0.32884,0.4267,0.16257,0.82666,-0.32884,0.4267,0.16257,0.82666,-0.32884,0.4267,0.16257,0.82666,-0.32884,0.4267,0.16278,0.82528,-0.33136,0.42733,0.16329,0.82016,-0.34038,0.42989,0.16321,0.81498,-0.34882,0.43302,0.16252,0.8127,-0.35174,0.43518,0.16182,0.81407,-0.34869,0.43533,0.16159,0.81809,-0.34189,0.43327,0.16222,0.82205,-0.33582,0.43029,0.16279,0.82478,-0.33181,0.42796,0.16276,0.82621,-0.3296,0.42691,0.16257,0.82666,-0.32884,0.4267],"RightShoulder":[-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022,-0.54667,0.4441,0.46053,0.54022],"RightArm":[-0.6417,-0.40781,0.35655,0.54294,-0.64242,-0.40892,0.35473,0.54245,-0.64314,-0.41004,0.3529,0.54194,-0.64401,-0.41144,0.35061,0.54133,-0.64419,-0.41174,0.35012,0.5412,-0.64447,-0.41223,0.34932,0.54101,-0.64539,-0.41383,0.34671,0.54039,-0.64405,-0.41731,0.34174,0.54247,-0.63318,-0.42354,0.33454,0.55478,-0.61338,-0.43004,0.32803,0.57553,-0.58704,-0.43656,0.32123,0.60134,-0.55609,-0.44178,0.31522,0.62947,-0.52287,-0.44474,0.311,0.65734,-0.49037,-0.44529,0.30884,0.68255,-0.46315,-0.44575,0.30574,0.70237,-0.44446,-0.44606,0.30298,0.71532,-0.4375,-0.44614,0.30189,0.72001],"RightForeArm":[0.46955,-0.28931,0.01546,0.83401,0.43367,-0.28742,0.00786,0.85396,0.39331,-0.28449,-0.00177,0.87428,0.36062,-0.28155,-0.0102,0.88914,0.3301,-0.27829,-0.01895,0.90179,0.30507,-0.27529,-0.0265,0.91129,0.28794,-0.27312,-0.03166,0.91733,0.27849,-0.27034,-0.02955,0.92113,0.26906,-0.26251,-0.01319,0.92656,0.25454,-0.25022,0.00773,0.9341,0.24332,-0.23595,0.02674,0.94043,0.23756,-0.22125,0.03748,0.9451,0.23593,-0.20759,0.03641,0.94864,0.23819,-0.19638,0.02489,0.95083,0.24572,-0.18845,0.00867,0.95081,0.25306,-0.18376,-0.00604,0.94982,0.2562,-0.18217,-0.01223,0.94922],"RightHand":[-0.11764,0.25318,0.09265,0.95576,-0.11764,0.25318,0.09265,0.95576,-0.11764,0.25318,0.09265,0.95576,-0.11764,0.25318,0.09265,0.95576,-0.11764,0.25318,0.09265,0.95576,-0.11764,0.25318,0.09265,0.95576,-0.11764,0.25318,0.09265,0.95576,-0.11837,0.25168,0.09334,0.956,-0.12235,0.24616,0.09745,0.95652,-0.13131,0.24006,0.10709,0.95586,-0.14458,0.23632,0.1225,0.95302,-0.1593,0.23615,0.14003,0.94829,-0.17277,0.23906,0.15309,0.94317,-0.18225,0.24323,0.15675,0.93971,-0.18416,0.2465,0.15187,0.93929,-0.18199,0.24818,0.14317,0.94063,-0.18038,0.24862,0.13869,0.9415],"RightUpLeg":[0.97431,-0.03331,-0.06131,0.21412,0.97488,-0.03582,-0.06102,0.21121,0.9749,-0.03814,-0.0607,0.21079,0.97468,-0.0398,-0.06044,0.21156,0.97454,-0.0404,-0.06035,0.21214,0.97452,-0.04049,-0.06033,0.2122,0.97425,-0.04017,-0.06035,0.21351,0.97425,-0.04004,-0.06037,0.21352,0.97622,-0.04018,-0.06055,0.20423,0.97992,-0.04029,-0.06092,0.18553,0.98456,-0.04078,-0.06136,0.15879,0.98903,-0.04243,-0.06166,0.12737,0.99245,-0.04454,-0.06182,0.09607,0.99472,-0.04693,-0.06185,0.06711,0.99594,-0.04907,-0.0618,0.04326,0.99644,-0.05062,-0.06173,0.02722,0.99655,-0.05118,-0.0617,0.0213],"RightLeg":[0.47207,0.01387,-0.12391,0.8727,0.47654,0.01338,-0.12353,0.87033,0.48254,0.01288,-0.12363,0.86701,0.48855,0.01245,-0.12402,0.86359,0.49007,0.01234,-0.12409,0.86272,0.48528,0.01257,-0.1234,0.86552,0.47675,0.01306,-0.1224,0.87037,0.45913,0.01367,-0.12033,0.88008,0.41536,0.01451,-0.11486,0.90226,0.35489,0.01543,-0.10671,0.92867,0.28962,0.01644,-0.0966,0.95211,0.22558,0.01808,-0.08432,0.9704,0.16868,0.02051,-0.07113,0.98289,0.12418,0.02358,-0.05823,0.99027,0.09301,0.02676,-0.04711,0.99419,0.07472,0.02928,-0.03932,0.996,0.06858,0.03027,-0.03643,0.99652],"RightFoot":[-0.56011,-0.05515,0.18543,0.80552,-0.55784,-0.05556,0.18191,0.80786,-0.55748,-0.05579,0.17929,0.80868,-0.56496,-0.05544,0.17862,0.80364,-0.57544,-0.05486,0.1793,0.79606,-0.59195,-0.05405,0.18081,0.78357,-0.61344,-0.05294,0.18322,0.76637,-0.62216,-0.05283,0.18238,0.75952,-0.60272,-0.05485,0.17286,0.77707,-0.55219,-0.05853,0.15592,0.81691,-0.5068,-0.06117,0.137,0.84891,-0.47987,-0.06211,0.11929,0.86697,-0.46255,-0.06232,0.10498,0.87815,-0.45523,-0.06205,0.09569,0.88304,-0.45253,-0.06183,0.09113,0.88492,-0.45143,-0.06181,0.08973,0.88563,-0.45107,-0.06184,0.08958,0.88583],"RightToeBase":[0.04086,-0.92723,0.33982,0.15197,0.04086,-0.92723,0.33982,0.15197,0.04086,-0.92723,0.33982,0.15197,0.04086,-0.92723,0.33982,0.15197,0.04086,-0.92723,0.33982,0.15197,0.04086,-0.92723,0.33982,0.15197,0.04086,-0.92723,0.33982,0.15197,0.04182,-0.92614,0.34305,0.15113,0.04534,-0.92205,0.35481,0.14793,0.04893,-0.91941,0.36266,0.14415,0.0506,-0.92012,0.36153,0.1418,0.04968,-0.92208,0.35643,0.14231,0.04685,-0.92469,0.34884,0.14511,0.04378,-0.92615,0.34387,0.14862,0.04174,-0.92677,0.34138,0.15105,0.04097,-0.9271,0.3402,0.1519,0.04086,-0.92723,0.33982,0.15197]},"hips":[-0.776601,91.75727,-1.310616,-0.776601,91.881184,-1.310616,-0.776601,91.835752,-1.310616,-0.776601,91.45315,-1.310616,-0.776601,91.017455,-1.310616,-0.776601,90.431888,-1.310616,-0.776601,89.609906,-1.310616,-0.776601,89.50688,-1.310616,-0.776601,91.073612,-1.310616,-0.776601,93.556847,-1.310616,-0.776601,95.692548,-1.310616,-0.776601,97.080544,-1.310616,-0.776601,97.912206,-1.310616,-0.776601,98.270741,-1.310616,-0.776601,98.369212,-1.310616,-0.776601,98.374484,-1.310616,-0.776601,98.387917,-1.310616]},"woman":{"time":[0.0,0.03403,0.06805,0.10208,0.13611,0.17014,0.20417,0.23819,0.27222,0.30625,0.34028,0.3743,0.40833,0.44236,0.47639,0.51042,0.54444],"q":{"Hips":[0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995,0.00663,-0.00541,-0.00541,0.99995],"Spine02":[0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],"Spine01":[0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],"Spine":[-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995,-0.00019,-0.00725,-0.00716,0.99995],"neck":[-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,-0.0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],"Head":[0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794,0.0538,-0.02415,-0.02519,0.99794],"LeftShoulder":[-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098,-0.55684,-0.44274,-0.42334,0.56098],"LeftArm":[-0.70849,0.4296,-0.24362,0.50412,-0.7076,0.42766,-0.24784,0.50496,-0.70729,0.427,-0.24927,0.50525,-0.70698,0.42635,-0.25068,0.50554,-0.70637,0.42511,-0.25337,0.50609,-0.70561,0.42357,-0.25668,0.50677,-0.70474,0.42182,-0.26043,0.50753,-0.70097,0.42027,-0.26466,0.51183,-0.68705,0.4183,-0.2724,0.52801,-0.66498,0.41667,-0.28049,0.55274,-0.63699,0.41547,-0.28715,0.58239,-0.60481,0.4135,-0.29358,0.61403,-0.57082,0.41032,-0.30005,0.6448,-0.53812,0.40635,-0.30591,0.6721,-0.51039,0.40269,-0.30996,0.69374,-0.49119,0.40006,-0.31221,0.70796,-0.48406,0.39912,-0.31284,0.71311],"LeftForeArm":[0.24514,0.28842,0.03189,0.92504,0.27572,0.29633,0.02026,0.9142,0.31449,0.30568,0.00591,0.89868,0.3546,0.31432,-0.00792,0.88057,0.39066,0.32111,-0.01926,0.8625,0.41949,0.3258,-0.02743,0.84684,0.44068,0.32872,-0.03267,0.83467,0.44687,0.32749,-0.03707,0.83167,0.42219,0.31581,-0.04334,0.84861,0.37756,0.29654,-0.04879,0.87586,0.32513,0.27346,-0.04945,0.90392,0.27396,0.24979,-0.04156,0.92781,0.2304,0.22836,-0.0242,0.94561,0.19965,0.21126,-0.00027,0.95682,0.18451,0.19938,0.02437,0.96209,0.18118,0.19239,0.0432,0.96348,0.18135,0.19001,0.05058,0.96356],"LeftHand":[-0.09165,-0.16538,-0.06434,0.97985,-0.09165,-0.16538,-0.06434,0.97985,-0.09165,-0.16538,-0.06434,0.97985,-0.09165,-0.16538,-0.06434,0.97985,-0.09165,-0.16538,-0.06434,0.97985,-0.09165,-0.16538,-0.06434,0.97985,-0.09165,-0.16538,-0.06434,0.97985,-0.08755,-0.16286,-0.06652,0.9805,-0.0722,-0.15328,-0.0764,0.98258,-0.05616,-0.14215,-0.09309,0.98386,-0.04934,-0.13476,-0.11361,0.98311,-0.05579,-0.13356,-0.13232,0.98058,-0.07329,-0.13786,-0.14279,0.97736,-0.09422,-0.14479,-0.1416,0.97474,-0.10909,-0.1512,-0.13106,0.97368,-0.11454,-0.15545,-0.11845,0.97401,-0.11528,-0.15694,-0.11258,0.97437],"LeftUpLeg":[0.95415,0.12715,0.03941,0.26812,0.95561,0.12571,0.03956,0.26351,0.957,0.12452,0.03967,0.25897,0.95833,0.12407,0.03967,0.25423,0.95949,0.12412,0.03961,0.2498,0.96069,0.12383,0.03959,0.24529,0.96202,0.12339,0.03958,0.24028,0.96432,0.12215,0.03963,0.23149,0.9689,0.11837,0.0399,0.21363,0.97512,0.11113,0.04048,0.18748,0.98151,0.10196,0.04121,0.15666,0.98694,0.0921,0.04196,0.12533,0.99117,0.08206,0.0427,0.09497,0.99419,0.07226,0.04341,0.06697,0.99601,0.06391,0.044,0.044,0.99691,0.05813,0.0444,0.02864,0.99717,0.056,0.04455,0.02296],"LeftLeg":[0.44817,0.0036,0.06013,0.89192,0.45107,0.00361,0.06101,0.89039,0.45331,0.00361,0.06173,0.88921,0.45444,0.00362,0.06206,0.88861,0.45567,0.00368,0.06223,0.88797,0.45662,0.0037,0.06248,0.88746,0.4566,0.00364,0.06268,0.88745,0.44742,0.00265,0.06124,0.89222,0.41064,-0.00118,0.0548,0.91015,0.35515,-0.00668,0.04591,0.93366,0.29074,-0.01236,0.03671,0.95602,0.22732,-0.01708,0.02904,0.97324,0.17113,-0.0202,0.02418,0.98474,0.12695,-0.02147,0.02279,0.99142,0.09581,-0.02134,0.02385,0.99489,0.07745,-0.02064,0.02573,0.99645,0.07126,-0.02026,0.02664,0.9969],"LeftFoot":[-0.49181,0.09712,-0.11007,0.85824,-0.4954,0.09691,-0.1127,0.85586,-0.50174,0.09585,-0.11545,0.85191,-0.50991,0.09426,-0.11744,0.84694,-0.52087,0.09192,-0.11924,0.84025,-0.53198,0.08941,-0.12148,0.83321,-0.54259,0.08689,-0.12376,0.82627,-0.54901,0.08444,-0.12555,0.82201,-0.5289,0.0863,-0.12415,0.83511,-0.49522,0.09039,-0.1242,0.85508,-0.46021,0.09496,-0.12668,0.87358,-0.42998,0.09949,-0.13099,0.88773,-0.40675,0.10361,-0.13594,0.89741,-0.39282,0.10643,-0.14041,0.90258,-0.38543,0.10805,-0.14284,0.90519,-0.38187,0.10883,-0.14334,0.90653,-0.38074,0.10905,-0.14322,0.90699],"LeftToeBase":[0.10099,0.87835,-0.38845,0.25963,0.10099,0.87835,-0.38845,0.25963,0.10099,0.87835,-0.38845,0.25963,0.10099,0.87835,-0.38845,0.25963,0.10099,0.87835,-0.38845,0.25963,0.10099,0.87835,-0.38845,0.25963,0.10099,0.87835,-0.38845,0.25963,0.10084,0.87701,-0.39101,0.26038,0.10015,0.87204,-0.40019,0.26339,0.09908,0.86701,-0.40884,0.26707,0.09826,0.86481,-0.41206,0.26955,0.09818,0.86608,-0.40936,0.2696,0.09887,0.86984,-0.40278,0.26716,0.10015,0.87356,-0.39667,0.26366,0.10103,0.87625,-0.39227,0.26097,0.10113,0.87781,-0.3895,0.25982,0.10099,0.87835,-0.38845,0.25963],"RightShoulder":[-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976,-0.5578,0.44153,0.45008,0.53976],"RightArm":[-0.66355,-0.42182,0.32735,0.52403,-0.66421,-0.42282,0.32547,0.52356,-0.66488,-0.42383,0.32358,0.52307,-0.66567,-0.42509,0.3212,0.52251,-0.66583,-0.42536,0.3207,0.52239,-0.66608,-0.4258,0.31986,0.52222,-0.66689,-0.42724,0.31716,0.52167,-0.66524,-0.4299,0.31288,0.52415,-0.65362,-0.43345,0.30921,0.53786,-0.63275,-0.43591,0.30856,0.56072,-0.60502,-0.4374,0.30919,0.58909,-0.57246,-0.43708,0.31144,0.61989,-0.53748,-0.43443,0.31558,0.65023,-0.50321,-0.42979,0.32114,0.67744,-0.47441,-0.42586,0.32432,0.69885,-0.45458,-0.42313,0.3258,0.71286,-0.44719,-0.42207,0.32627,0.71793],"RightForeArm":[0.42098,-0.28281,0.05028,0.86039,0.38523,-0.27712,0.04208,0.87922,0.34525,-0.26981,0.03165,0.89833,0.31304,-0.26329,0.02248,0.91224,0.28314,-0.25658,0.01297,0.92403,0.25872,-0.25074,0.00476,0.93283,0.242,-0.24665,-0.00084,0.9384,0.23081,-0.24317,3e-05,0.94212,0.21366,-0.23561,0.01203,0.948,0.18819,-0.22326,0.02641,0.95605,0.16557,-0.20882,0.0384,0.96307,0.15027,-0.1935,0.04287,0.96858,0.14236,-0.17838,0.03695,0.97291,0.14181,-0.16507,0.02226,0.97578,0.14916,-0.15529,0.00453,0.97653,0.15754,-0.1492,-0.01067,0.97612,0.1613,-0.14706,-0.01693,0.97574],"RightHand":[-0.04529,0.26608,0.16394,0.94883,-0.04529,0.26608,0.16394,0.94883,-0.04529,0.26608,0.16394,0.94883,-0.04529,0.26608,0.16394,0.94883,-0.04529,0.26608,0.16394,0.94883,-0.04529,0.26608,0.16394,0.94883,-0.04529,0.26608,0.16394,0.94883,-0.04494,0.26441,0.16521,0.94909,-0.04488,0.25817,0.17137,0.94972,-0.04907,0.25117,0.18284,0.94925,-0.05872,0.24662,0.19858,0.94673,-0.07116,0.24599,0.21477,0.9425,-0.08246,0.24924,0.22555,0.93819,-0.08852,0.25465,0.22711,0.93581,-0.08578,0.25919,0.22133,0.9362,-0.07908,0.26191,0.21264,0.93805,-0.07546,0.26278,0.20833,0.93907],"RightUpLeg":[0.97203,-0.01929,-0.05821,0.22672,0.97268,-0.02183,-0.05787,0.22376,0.97275,-0.02419,-0.05755,0.22329,0.97255,-0.02586,-0.05733,0.22403,0.9724,-0.02646,-0.05725,0.22461,0.97239,-0.02654,-0.05724,0.22468,0.97208,-0.02618,-0.05729,0.22602,0.97211,-0.0261,-0.0573,0.22593,0.97434,-0.02659,-0.05722,0.21607,0.97848,-0.02732,-0.05706,0.19641,0.98367,-0.02864,-0.05675,0.16839,0.98869,-0.03122,-0.0562,0.1355,0.99257,-0.03429,-0.05551,0.10269,0.99517,-0.03757,-0.05476,0.07231,0.9966,-0.04045,-0.05407,0.04728,0.99719,-0.0425,-0.05357,0.03042,0.99734,-0.04325,-0.05339,0.0242],"RightLeg":[0.47945,-0.01001,-0.08646,0.87324,0.48377,-0.01048,-0.0862,0.87088,0.48961,-0.01096,-0.08647,0.86758,0.49551,-0.01136,-0.08704,0.86416,0.49699,-0.01147,-0.08715,0.86329,0.49224,-0.01124,-0.08632,0.8661,0.48381,-0.01079,-0.08508,0.87096,0.46614,-0.01021,-0.08296,0.88076,0.42185,-0.00944,-0.07823,0.90323,0.36055,-0.00847,-0.07164,0.92994,0.29442,-0.00722,-0.06381,0.95352,0.22976,-0.00513,-0.05425,0.97172,0.17267,-0.00209,-0.04391,0.984,0.12842,0.00164,-0.03372,0.99114,0.09778,0.00542,-0.02485,0.99488,0.08001,0.00837,-0.0186,0.99659,0.07411,0.00952,-0.01628,0.99707],"RightFoot":[-0.51208,-0.03692,0.18324,0.83835,-0.5098,-0.03774,0.17958,0.84049,-0.50946,-0.03823,0.1769,0.84124,-0.51717,-0.03764,0.17658,0.83663,-0.52795,-0.03653,0.17779,0.82965,-0.54497,-0.03476,0.18019,0.81812,-0.56715,-0.03232,0.18382,0.80219,-0.57605,-0.03181,0.18419,0.79575,-0.55559,-0.03591,0.17637,0.81174,-0.50322,-0.04406,0.16056,0.84797,-0.45662,-0.05132,0.14313,0.87657,-0.42929,-0.05606,0.12717,0.89241,-0.41179,-0.05921,0.11408,0.90217,-0.40423,-0.06079,0.10553,0.90651,-0.40106,-0.06151,0.10122,0.90836,-0.3994,-0.06184,0.0998,0.90923,-0.39878,-0.06194,0.0996,0.90952],"RightToeBase":[0.07083,-0.89585,0.39408,0.19271,0.07083,-0.89585,0.39408,0.19271,0.07083,-0.89585,0.39408,0.19271,0.07083,-0.89585,0.39408,0.19271,0.07083,-0.89585,0.39408,0.19271,0.07083,-0.89585,0.39408,0.19271,0.07083,-0.89585,0.39408,0.19271,0.07183,-0.89447,0.39722,0.1923,0.07555,-0.88936,0.40864,0.19063,0.07939,-0.88597,0.41631,0.18826,0.08126,-0.88661,0.41543,0.18637,0.08044,-0.88884,0.41081,0.18634,0.0775,-0.89198,0.40377,0.18798,0.07419,-0.89389,0.39902,0.19038,0.0719,-0.8949,0.39632,0.19212,0.07098,-0.89557,0.39471,0.1927,0.07083,-0.89585,0.39408,0.19271]},"hips":[-0.362415,87.128455,-0.052004,-0.362415,87.201168,-0.052004,-0.362415,87.133249,-0.052004,-0.362415,86.760092,-0.052004,-0.362415,86.359303,-0.052004,-0.362415,85.928449,-0.052004,-0.362415,85.519597,-0.052004,-0.362415,85.708631,-0.052004,-0.362415,87.227162,-0.052004,-0.362415,89.621863,-0.052004,-0.362415,91.699477,-0.052004,-0.362415,93.060535,-0.052004,-0.362415,93.888799,-0.052004,-0.362415,94.255842,-0.052004,-0.362415,94.368712,-0.052004,-0.362415,94.37289,-0.052004,-0.362415,94.365646,-0.052004]}};
 function makeBrake(T,sex,scene){
  const d=ADULT_BRAKE[sex];
  if(!d||Object.keys(d.q).some(n=>!scene.getObjectByName(n)))return null;
  return new T.AnimationClip('adult-run-stop',d.time.at(-1),[
   ...Object.entries(d.q).map(([name,frames])=>new T.QuaternionKeyframeTrack(name+'.quaternion',d.time,frames)),
   new T.VectorKeyframeTrack('Hips.position',d.time,d.hips)
  ]);
 }

 // The tallest standard monk is 1.80 scene units with his robe on.
 // A grown figure stands 2.25 / 2.13, without scaling its movement root.
 const scaleFor=sex=>sex==='man'?1.25:sex==='woman'?1.27:1;
 const clipSets=new WeakMap();
 // The male scan doubles back on itself along a narrow ring above each knee.
 // Unfold the strip once in bind space, sharing the solution across UV seams.
 // Preserve the original bone weights, rig, joint lengths and other garments.
 const fittedThighs=new WeakSet();
 function fitThighs(T,geometry){
  if(fittedThighs.has(geometry))return;
  const {position:p,normal:n}=geometry.attributes,tri=geometry.index.array;
  const byVertex=[],points=new Map(),strip=[];
  for(let i=0;i<p.count;i++){
   const y=p.getY(i);
   if(y<.39||y>.84||Math.abs(p.getX(i))>.25)continue;
   const key=p.getX(i)+','+y+','+p.getZ(i);
   let node=points.get(key);
   if(!node){
    node={y,ring:null};
    if(y>.557&&y<.685){node.ring=new Set();strip.push(node);}
    points.set(key,node);
   }
   byVertex[i]=node;
  }
  for(let i=0;i<tri.length;i+=3){
   for(let k=0;k<3;k++){
    const v=byVertex[tri[i+k]];
    if(!v?.ring)continue;
    for(let j=0;j<3;j++){
     const other=byVertex[tri[i+j]];
     if(other&&other!==v)v.ring.add(other);
    }
   }
  }
  // Relax only longitudinal coordinates, so the thigh keeps its volume.
  for(let step=0;step<25;step++)for(const v of strip){
   let sum=0;
   for(const q of v.ring)sum+=q.y;
   if(v.ring.size)v.y=sum/v.ring.size;
  }
  const normal=new T.Vector3(),radial=new T.Vector3(),smooth=T.MathUtils.smoothstep;
  for(let i=0;i<byVertex.length;i++){
   const v=byVertex[i];
   if(!v?.ring)continue;
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),dx=x-Math.sign(x)*.119,dz=z+.013;
   const taper=(v.y-y)*1.75;
   p.setXYZ(i,x+dx*taper,v.y,z+dz*taper);
   // Replace inward shading normals at the fold, feather into the scan.
   const blend=smooth(y,.557,.581)*(1-smooth(y,.654,.685));
   radial.set(dx,-.012,dz).normalize();
   normal.fromBufferAttribute(n,i).lerp(radial,blend).normalize();
   n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  p.needsUpdate=n.needsUpdate=true;
  fittedThighs.add(geometry);
 }
 // The scans stop at the wrist. Bake a closed hand in bind space just
 // once per mesh, with a separate influence on each player's skeleton.
 function woodfishGrip(T,scene,hand,female,size){
  const V=T.Vector3,Q=T.Quaternion;
  const skin=scene.getObjectByProperty('isSkinnedMesh',true);
  const geo=skin.geometry,rig=skin.skeleton,index=rig.bones.indexOf(hand);
  // Centimetres in the hand bone frame. The shaft crosses the knuckles
  // diagonally, from the heel of the palm towards the index finger.
  const normal=new V(.75,0,-Math.sqrt(1-.75*.75));
  const across=new V(-normal.z,0,normal.x);
  const axis=across.clone().add(new V(0,.29,0)).normalize();
  const fingers=new V().crossVectors(axis,normal);
  const origin=new V(0,female?8.65:9.35,0).addScaledVector(normal,female?3.02:3.38).addScaledVector(across,.8);
  const frame=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,fingers,axis));
  const socket=new T.Group();socket.name='Woodfish grip';
  socket.position.copy(origin);socket.quaternion.copy(frame);hand.add(socket);
  if(!geo.morphAttributes.position){
   const {position,skinIndex,skinWeight}=geo.attributes;
   const toHand=rig.boneInverses[index].clone().multiply(skin.bindMatrix);
   const toBind=toHand.clone().invert(),v=new V();
   const closed=new T.BufferAttribute(new Float32Array(3*position.count),3),delta=new T.BufferAttribute(new Float32Array(3*position.count),3);
   const smooth=T.MathUtils.smoothstep;
   for(let i=0;i<position.count;i++){
    closed.copyAt(i,position,i);
    if(skinIndex.getX(i)!==index||skinWeight.getX(i)<.5)continue;
    v.fromBufferAttribute(position,i).applyMatrix4(toHand);
    const y=v.y;
    if(y<3)continue;
    const a=v.dot(across),p=v.dot(normal);
    const thumb=smooth(a+.50*p,female?4.18:4.65,female?5.1:5.8)*(1-smooth(y,14.4,15.8));
    v.sub(origin);
    const d=v.dot(fingers),h=v.dot(normal),z=v.dot(axis);
    // Curve all four fingers around the same cylinder. Remove the
    // relaxed curl of the fingertips before applying the tighter one.
    const bend=Math.max(0,d)*(female?.40:.372);
    const radius=Math.max(1.66,-h+Math.max(0,y-12.5)*.43-(female?2.06:1.34)*smooth(d,0,2.5));
    let u=d>0?radius*Math.sin(bend):d;
    let w=d>0?-radius*Math.cos(bend):h;
    // Oppose the thumb on the other side of the shaft.
    const wrap=thumb*smooth(y,4,11.5);
    u+=(.44*d-1.62-u)*wrap;
    w+=(h+(female?4.65:2.9)-w)*wrap;
    const r=Math.hypot(w,u),clearance=female?1.67:1.71;
    if(r<clearance){const k=clearance/Math.max(.001,r);w*=k;u*=k;}
    v.copy(origin).addScaledVector(axis,z-.64*wrap).addScaledVector(fingers,u).addScaledVector(normal,w).applyMatrix4(toBind);
    closed.setXYZ(i,v.x,v.y,v.z);
    delta.setXYZ(i,v.x-position.getX(i),v.y-position.getY(i),v.z-position.getZ(i));
   }
   const surface=new T.BufferGeometry().setAttribute('position',closed).setIndex(geo.index);
   surface.computeVertexNormals();
   const normals=surface.attributes.normal;
   for(let i=0;i<normals.count;i++){
    if(!delta.getX(i)&&!delta.getY(i)&&!delta.getZ(i))normals.setXYZ(i,0,0,0);
    else normals.setXYZ(i,normals.getX(i)-geo.attributes.normal.getX(i),
     normals.getY(i)-geo.attributes.normal.getY(i),normals.getZ(i)-geo.attributes.normal.getZ(i));
   }
   delta.name=normals.name='Woodfish grip';
   geo.morphTargetsRelative=true;
   geo.morphAttributes.position=[delta];geo.morphAttributes.normal=[normals];
  }
  skin.updateMorphTargets();
  // Keep the shaft rigid in hand space. Solve the elbow from the wrist
  // target, so the entire arm carries the mallet through the strike.
  const fore=hand.parent,arm=fore.parent,shoulder=arm.parent;
  const upper=arm.getWorldPosition(new V()).distanceTo(fore.getWorldPosition(new V()))*size;
  const lower=hand.getWorldPosition(new V()).distanceTo(fore.getWorldPosition(new V()))*size;
  const offset=origin.clone().multiplyScalar(.01*size);
  const local=frame.clone().invert(),shaft=new Q(),base=new Q(),parent=new Q(),turn=new Q();
  const up=new V(0,1,0),x=new V(1,0,0),to=new V(),pole=new V(),elbow=new V(),tmp=new V();
  const root=scene.parent,neutral=arm.getWorldQuaternion(new Q());
  const relaxed=new Q(),lowerRest=new Q(),roll=new Q().setFromAxisAngle(new V(0,0,1),-.40);
  function strike(hit,uncompressed){
   // All targets are relative to the actor, including on rotated peers.
   // The handle crosses the forearm obliquely. Lead with the elbow
   // and shorten the lift to keep the heel of the hand above the wrist.
   const pitch=-.125+.375*hit;
   shaft.setFromAxisAngle(up,-.60).multiply(turn.setFromAxisAngle(x,pitch)).multiply(roll);
   // Follow the woodfish's brief 3.5% squash rather than sinking into
   // the instrument just before and after its lowest point.
   const tip=to.set(.104+.075*(1-hit),1.06775+.216*(1-hit)+.018*hit*uncompressed,.862-.149*(1-hit));
   const goal=turn.copy(shaft).multiply(local);
   tip.sub(tmp.copy(offset).applyQuaternion(goal)).sub(tmp.set(0,0,.36).applyQuaternion(shaft));
   root.getWorldQuaternion(base).invert();
   root.worldToLocal(arm.getWorldPosition(tmp)).multiplyScalar(size);
   to.sub(tmp);
   const distance=T.MathUtils.clamp(to.length(),Math.abs(upper-lower)+.0001,upper+lower-.0001);
   to.normalize();pole.set(.04,-1,0);
   pole.addScaledVector(to,-pole.dot(to)).normalize();
   const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
   elbow.copy(to).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
   to.multiplyScalar(distance).sub(elbow).normalize();
   shoulder.getWorldQuaternion(parent).premultiply(base);
   // Parallel transport from the hand to the forearm preserves wrist roll.
   const fq=base.setFromUnitVectors(tmp.copy(up).applyQuaternion(goal),to).multiply(goal);
   const aq=shaft.setFromUnitVectors(to,elbow.normalize()).multiply(fq);
   // Share the rotation between the shoulder, forearm and wrist instead
   // of twisting the deltoid through the entire palm rotation.
   relaxed.setFromUnitVectors(tmp.copy(up).applyQuaternion(neutral),elbow).multiply(neutral);
   lowerRest.setFromUnitVectors(elbow,to).multiply(relaxed);
   aq.slerp(relaxed,.65);fq.slerp(lowerRest,.115);
   arm.quaternion.copy(parent.invert().multiply(aq));
   fore.quaternion.copy(aq.invert().multiply(fq));
   hand.quaternion.copy(fq.invert().multiply(goal));
  }
  return {socket,strike,closed(value){skin.morphTargetInfluences[0]=value;}};
 }

 // Keep one parsed, unposed template per sex. Object3D.clone on its own
 // retains the source skeleton: build an independent palette and map it
 // to this copy's bones so one guest can bow while another is flying.
 function spawn(T,template,sex){
  const scene=template.scene.clone(true),mapping=new Map();
  function pair(a,b){
   mapping.set(a,b);
   for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i]);
  }
  pair(template.scene,scene);
  for(const [a,b] of mapping){
   if(!a.isMesh)continue;
   b.material=Array.isArray(a.material)?a.material.map(m=>m.clone()):a.material.clone();
   if(a.isSkinnedMesh){
    const bones=a.skeleton.bones.map(bone=>mapping.get(bone));
    if(bones.some(b=>!b))throw new Error('Missing bone in adult copy');
    b.skeleton=new T.Skeleton(bones,a.skeleton.boneInverses);
   }
  }
  return create(T,{scene,animations:template.animations},sex,template);
 }
 function disposeResources(scene,keepShared){
  const resources=new Set();
  scene.traverse(o=>{
   if(!o.isMesh)return;
   if(!keepShared)resources.add(o.geometry);
   if(o.skeleton)resources.add(o.skeleton);
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    resources.add(m);
    if(!keepShared)for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
   }
  });
  for(const item of resources)item.dispose?.();
 }
 function disposeTemplate(template){
  clipSets.delete(template);
  disposeResources(template.scene,false);
 }
 function create(T,gltf,sex,template=null){
  const scene=gltf.scene,root=new T.Group(),female=sex==='woman',size=scaleFor(sex);
  const V=T.Vector3,Q=T.Quaternion;
  const bone=name=>scene.getObjectByName(name);
  const clip=name=>gltf.animations.find(a=>a.name===name);
  if(!clip('walk')||!clip('run')||!bone('Hips')||!bone('Spine'))throw new Error('Incomplete adult rig');
  root.name='井畔 · '+(female?'女身':'男身');
  root.add(scene);root.updateMatrixWorld(true);
  scene.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=o.receiveShadow=true;
   // These are single-surface opaque scans, including the clothing.
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!female)m.side=T.FrontSide;
    m.transparent=false;m.opacity=1;m.depthWrite=true;
   }
   if(o.isSkinnedMesh){
    if(!female)fitThighs(T,o.geometry);
    // Include a running stride in culling bounds even when loaded at rest.
    // Vertices are in metres, but the armature's object frame is in cm.
    // Transform the loader's envelope instead of CPU-skinning every vertex.
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    o.boundingSphere=o.geometry.boundingSphere.clone().applyMatrix4(o.bindMatrix).applyMatrix4(o.bindMatrixInverse);
    o.boundingSphere.radius*=1.35;
   }
  });
  // Mark the palms and crown in metre-scale frames for officiants.
  function marker(id,name,offset,scale){
   const b=bone(id),unit=1/b.getWorldScale(new V()).x;
   const o=new T.Group();o.name=name;o.scale.setScalar(unit*scale);o.position.y=offset*unit;
   b.add(o);return o;
  }
  const head=marker('Head','Adult head',0,female?.69:.76);
  const leftPalm=marker('LeftHand','Left palm',.078,1),rightPalm=marker('RightHand','Right palm',.078,1);
  const wrist=bone('LeftHand'),unit=1/wrist.getWorldScale(new V()).x;
  const grip=woodfishGrip(T,scene,wrist,female,size);
  const beads=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({color:0x793d1b,roughness:.52}),18);
  const bead=new T.Object3D();
  for(let i=0;i<18;i++){
   const angle=i*Math.PI/9;
   bead.scale.setScalar(unit*.0105);bead.position.set(unit*.035*Math.sin(angle),-unit*.016,unit*.035*Math.cos(angle));
   bead.updateMatrix();beads.setMatrixAt(i,bead.matrix);beads.setColorAt(i,new T.Color(i%6?0xffefe0:0xffe376));
  }
  wrist.add(beads);
  const rotation=b=>b.getWorldQuaternion(new Q());
  const position=b=>b.getWorldPosition(new V());
  const along=(b,v)=>new Q().setFromUnitVectors(
   new V(0,1,0).applyQuaternion(rotation(b)),v.normalize()).multiply(rotation(b));
  const relative=(parent,world)=>parent.clone().invert().multiply(world);
  const pitch=(q,a)=>new Q().setFromAxisAngle(new V(1,0,0),a).multiply(q);
  // Build two quiet breathing cycles in the rig's own local bone space.
  // Leave the pelvis and feet at bind height so both soles stay planted.
  function rest(prayer){
   const keys=new Map(),length=prayer?4.65:4.15,times=[];
   function key(b,q){
    if(!keys.has(b.name))keys.set(b.name,[]);
    keys.get(b.name).push(q.x,q.y,q.z,q.w);
   }
   for(let i=0;i<=12;i++){
    const a=2*Math.PI*i/12,b=Math.sin(a),sway=Math.sin(a+.36);
    times.push(length*i/12);
    const spine=bone('Spine01'),head=bone('Head');
    key(spine,pitch(spine.quaternion,(prayer?.072:0)-.014*b));
    const look=new Q().setFromAxisAngle(new V(0,1,0),prayer?0:.027*sway);
    key(head,look.multiply(pitch(head.quaternion,(prayer?.24:.012)+.011*b)));
    for(const side of [-1,1]){
     const prefix=side>0?'Left':'Right';
     const shoulder=bone(prefix+'Shoulder'),arm=bone(prefix+'Arm');
     const fore=bone(prefix+'ForeArm'),hand=bone(prefix+'Hand');
     const home=position(arm),l=home.distanceTo(position(fore)),r=position(fore).distanceTo(position(hand));
     const shrug=new Q().setFromAxisAngle(new V(0,0,1),side*(prayer?-.038:.014*b-.038));
     key(shoulder,shrug.multiply(shoulder.quaternion));
     let upper=new V(side*(female?.238:.208),-1,-.068+.015*b),lower=new V(side*.088,-1,.46+.018*sway);
     if(prayer){
      // Triangle from shoulder to wrist. The outward/downward pole keeps
      // the elbow away from the torso even on the more slender skeleton.
      const reach=new V(side*(female?.032:.055),home.y-.109,female?.23:.244).sub(home);
      const d=reach.length(),axis=reach.clone().normalize(),u=(l*l-r*r+d*d)/(2*d);
      const pole=new V(side*.44,-1,0);
      pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      upper=axis.multiplyScalar(u).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-u*u)));
      lower=reach.sub(upper);
     }
     const upperQ=along(arm,upper),lowerQ=along(fore,lower);
     key(arm,relative(rotation(shoulder),upperQ));
     key(fore,relative(upperQ,lowerQ));
     const fingers=along(hand,new V(side*.04,-1,prayer?-.055:.09));
     key(hand,relative(lowerQ,prayer?pitch(fingers,-Math.PI):fingers));
    }
   }
   return new T.AnimationClip(prayer?'Offering':'Breathe',length,
    Array.from(keys,([id,values])=>new T.QuaternionKeyframeTrack(id+'.quaternion',times,values)));
  }
  // Bake the correction into the two shared clips once, before the mixer
  // blends them. The armature uses centimetres, with +Z facing forward.
  const strideLength={walk:1,run:.82};
  function alignStride(loop,run){
   const track=(id,key='quaternion')=>loop.tracks.find(t=>t.name===id+'.'+key);
   const hip=track('Hips'),shift=track('Hips','position');
   const n=hip.times.length;
   const sides=[-1,1].map(s=>{
    const prefix=s>0?'Left':'Right',bones=['UpLeg','Leg','Foot'].map(id=>bone(prefix+id));
    const tracks=bones.map(b=>track(b.name));
    // Measure lateral orientation from the scanned soles. The toe-bone
    // axes on these rigs point diagonally even with both feet planted.
    const neutral=female?-.019:.087;
    const across=new V(Math.cos(neutral),0,-s*Math.sin(neutral)).applyQuaternion(rotation(bones[2]).invert());
    const offsets=bones.map(b=>new V().fromArray(track(b.name,'position').values));
    return {s,offsets,tracks,across};
   });
   if([shift,...sides.flatMap(v=>v.tracks)].some(t=>!t||t.times.length!==n))return;
   const forward=(origin,delta,q)=>delta.clone().applyQuaternion(q).add(origin);
   const redirect=(q,oldDir,newDir)=>q.premultiply(new Q().setFromUnitVectors(oldDir.normalize(),newDir.normalize()));
   const armature=bone('Hips').parent;
   const center=armature.position.x/armature.scale.x;
   let sway=0;
   for(let i=0;i<n-1;i++)sway+=shift.values[3*i]+center;
   sway/=n-1;
   for(let i=0;i<n;i++){
    const h=new Q().fromArray(hip.values,4*i);
    const p=new V().fromArray(shift.values,3*i);
    shift.values[3*i]=(p.x+center-sway)*.76-center;
    const dx=shift.values[3*i]-p.x;
    for(const {s,offsets,tracks,across} of sides){
     const [upper,lower,foot]=tracks.map(t=>new Q().fromArray(t.values,4*i));
     upper.premultiply(h);lower.premultiply(upper);foot.premultiply(lower);
     const a=forward(p,offsets[0],h),b=forward(a,offsets[1],upper),c=forward(b,offsets[2],lower);
     const ab=b.clone().sub(a),bc=c.clone().sub(b);
     a.x+=dx;
     const lane=s*(run?6.8:7.3)/size;
     const x=T.MathUtils.lerp(c.x+center,lane,run?.70:.64)-center;
     const kx=T.MathUtils.lerp(b.x+dx,.34*a.x+.66*x+s*.3,.84);
     // Solve the remaining two axes using the measured segment lengths.
     // Keep ankle height, lift and toe-off from the animation.
     const thigh=Math.sqrt(Math.max(0,ab.lengthSq()-(kx-a.x)**2));
     const shin=Math.sqrt(Math.max(0,bc.lengthSq()-(x-kx)**2));
     const reach=new V(0,c.y-a.y,(c.z-a.z)*(run?strideLength.run:1));
     const distance=Math.max(.001,Math.min(reach.length(),thigh+shin-.015));
     reach.normalize();
     const along=(thigh*thigh-shin*shin+distance*distance)/(2*distance);
     const bend=Math.sqrt(Math.max(0,thigh*thigh-along*along));
     b.copy(a).addScaledVector(reach,along).addScaledVector(new V(0,reach.z,-reach.y),bend);b.x=kx;
     c.copy(a).addScaledVector(reach,distance);c.x=x;
     redirect(upper,ab,b.clone().sub(a));redirect(lower,bc,c.clone().sub(b));
     // Align the lateral axis instead of using atan2 on a vertical foot.
     // That preserves heel lift when the sole faces back in mid-stride.
     const right=across.clone().applyQuaternion(foot),toe=s*(female?.048:.016);
     const desired=new V(Math.cos(toe),right.y*.42,-Math.sin(toe)).normalize();
     redirect(foot,right,right.clone().lerp(desired,.96));
     relative(h,upper).toArray(tracks[0].values,4*i);
     relative(upper,lower).toArray(tracks[1].values,4*i);
     relative(lower,foot).toArray(tracks[2].values,4*i);
    }
   }
  }
  // The source cycles end up to ten degrees off their initial pose.
  // Share the seam error across adjacent samples, retaining foot timing.
  function cycle(name){
   const loop=clip(name).clone();
   for(const track of loop.tracks){
    const t=track.times,data=track.values,n=t.length-1;
    if(n<2)continue;
    const quat=track.name.endsWith('.quaternion');
    const delta=quat?new Q().fromArray(data,4*n).invert().multiply(new Q().fromArray(data))
     :new V().fromArray(data).sub(new V().fromArray(data,3*n));
    for(let i=0;i<=n;i++){
     const dist=Math.min(t[i],loop.duration-t[i]);
     if(dist>=.13)continue;
     const w=(t[i]>.5*loop.duration?.25:-.25)*(1+Math.cos(Math.PI*dist/.13));
     if(quat)new Q().fromArray(data,4*i).multiply(new Q().slerp(delta,w)).normalize().toArray(data,4*i);
     else new V().fromArray(data,3*i).addScaledVector(delta,w).toArray(data,3*i);
    }
   }
   alignStride(loop,name==='run');
   return loop;
  }
  const mixer=new T.AnimationMixer(scene);
  const clips=(template&&clipSets.get(template))||{
   idle:rest(false),pray:rest(true),walk:cycle('walk'),run:cycle('run')
  };
  if(template)clipSets.set(template,clips);
  const actions={};
  for(const name of Object.keys(clips))actions[name]=mixer.clipAction(clips[name]);
  const names=Object.keys(actions);
  for(const name of names)actions[name].setEffectiveWeight(name==='idle'?1:0).play();
  const brake=makeBrake(T,sex,scene),brakeAction=brake?mixer.clipAction(brake):null;
  if(brakeAction){brakeAction.setLoop(T.LoopOnce,0);brakeAction.clampWhenFinished=true;}
  let brakeAge=Infinity;
  // Ground-contact velocity sampled from the metatarsal joints, m/s.
  const pace={walk:female?1.44:1.51,run:female?4.94:5.19};
  // All offsets below are model-local. The collision capsule and the
  // animated seat socket remain owned by the game's movement system.
  const saturate=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=saturate(x);return x*x*(3-2*x);};
  const pelvis=bone('Hips'),low=bone('Spine02'),mid=bone('Spine01'),neck=bone('neck');
  const legs=[],arms=[],controlled=[];
  function track(b){controlled.push({b,raw:b.quaternion.clone()});return b;}
  const back=bone('Spine'),skull=bone('Head');
  [low,mid,neck,pelvis,back,skull].forEach(track);
  const hipHeight=female?.855:.889;
  for(const s of [-1,1]){
   const prefix=s>0?'Left':'Right';
   const upper=track(bone(prefix+'UpLeg')),lower=track(bone(prefix+'Leg')),foot=track(bone(prefix+'Foot'));
   const a=track(bone(prefix+'Arm')),f=track(bone(prefix+'ForeArm')),hand=track(bone(prefix+'Hand'));
   function legPose(thigh,shin,pitchAngle){
    const u=along(upper,thigh),l=along(lower,shin);
    return [relative(rotation(pelvis),u),relative(u,l),relative(l,pitch(rotation(foot),pitchAngle))];
   }
   // Aim at the two flanks in saddle space (+Z forward). Work in world
   // units so the shorter scan clears the same tack without scaling its rig.
   function ridingLeg(crane){
    const hip=position(upper).multiplyScalar(size);
    const thigh=position(upper).distanceTo(position(lower))*size;
    const calf=position(lower).distanceTo(position(foot))*size;
    const kneeX=s*(crane?.309:.302),kneeZ=crane?.315:.295;
    const ankleX=s*(crane?.263:.254),ankleZ=crane?.090:.067;
    function segment(x,z,length){
     return new V(x,-Math.sqrt(Math.max(0,length*length-x*x-z*z)),z);
    }
    const up=segment(kneeX-hip.x,kneeZ-hip.z,thigh);
    const down=segment(ankleX-kneeX,ankleZ-kneeZ,calf);
    // Share the rotation around the knee's hinge axis with the shin.
    // Keep some of the scan's natural twist and level the visible sole.
    const hinge=new V().crossVectors(up,down).normalize();
    function bent(b,v){
     const q=along(b,v);
     return q.slerp(new Q().setFromUnitVectors(new V(1,0,0).applyQuaternion(q),hinge).multiply(q),.66);
    }
    const u=bent(upper,up),l=bent(lower,down);
    const sole=pitch(rotation(foot),.065).premultiply(new Q().setFromAxisAngle(new V(0,1,0),s*(female?.10:.018)));
    return [relative(rotation(pelvis),u),relative(u,l),relative(l,sole)];
   }
   function armPose(upper,fore,grip){
    const u=along(a,upper),l=along(f,fore),h=along(hand,grip);
    return [relative(rotation(a.parent),u),relative(u,l),relative(l,h)];
   }
   legs.push({bones:[upper,lower,foot],flat:rotation(foot),
    kneel:legPose(new V(s*.035,-.59,.81),new V(s*.025,.026,-1),2.29),
    saddle:ridingLeg(false),crane:ridingLeg(true),side:s,
    tuck:legPose(new V(s*.47,-.12,.88),new V(s*.10,-.318,-.94),.54),
    chair:legPose(new V(s*.095,female?.137:.145,1),new V(s*.016,-1,.10),0),
    high:legPose(new V(s*.08,-.16,.986),new V(s*.02,-1,-.19),.035),
    sedan:legPose(new V(s*.55,.68,.45),new V(-s*.745,female?-.62:-.64,.11),0),
    ground:legPose(new V(s*.45,.68,.58),new V(-s*.37,female?-.579:-.605,.68),0),
    jump:legPose(new V(s*.12,-.77,.62),new V(s*.06,-.80,-.60),.26),
    floor:legPose(new V(s*.32,female?.647:.625,.77),new V(-s*.41,-.89,.16),-.04),
    thigh:position(lower).distanceTo(position(upper)),calf:position(foot).distanceTo(position(lower))});
   arms.push({bones:[a,f,hand],side:s,
    cupTake:armPose(new V(s*.13,-.83,.46),new V(-s*.41,.09,.91),new V(-s*.14,.25,.96)),
    cupHold:armPose(new V(s*.27,-.88,-.28),new V(-s*.50,.49,.79),new V(-s*.22,.79,.64)),
    cupCast:armPose(new V(s*.19,-.46,.86),new V(-s*.16,.04,.987),new V(-s*.15,-.20,.96)),
    drink:armPose(new V(s*.31,-.34,.83),new V(-s*.79,.61,.112),new V(-s*.27,.95,-.13)),
    animal:armPose(new V(-s*.11,-.59,.78),new V(-s*.23,-.33,.90),new V(-s*.12,-.14,.90)),
    jump:armPose(new V(s*.74,-.55,.34),new V(s*.51,.32,.80),new V(s*.50,.36,.78)),
    chair:armPose(new V(s*.2,-.99,.12),new V(-s*.32,.04,.94),new V(-s*.19,-.31,.91))});
  }
  // Measured ankle-to-sole support at 0..2.29 radians, from each scan.
  // During descent point the toes only after the knees have started to
  // bend. This keeps the toes on the floor instead of sweeping through it.
  const sole=female?[.115,.142,.169,.188,.200,.202,.194,.177,.151,.118,.078]
   :[.123,.162,.196,.221,.235,.237,.228,.208,.177,.138,.092];
  const q1=new Q(),q2=new Q(),q3=new Q(),v1=new V(),v2=new V(),sideAxis=new V(1,0,0);
  const bend=(joint,a)=>joint.quaternion.multiply(q1.setFromAxisAngle(sideAxis,a));
  function mixPose(segment,pose,k){
   for(let j=0;j<3;j++)segment.bones[j].quaternion.slerp(pose[j],k);
  }
  // Residual ankle clearance in metres sampled from the skinned soles
  // during descent. These corrections affect the mesh only, never the
  // ground root or the multiplayer position.
  const sitContact=female?[0,.008,.015,.017,.012,.001,-.012,-.024,-.027,-.019,0]
   :[0,.007,.012,.013,.008,-.003,-.018,-.029,-.035,-.028,0];
  const chairContact=female?[0,.006,.009,.012,.012,.010,.007,.003,0,0,0]
   :[0,.006,.010,.012,.013,.013,.011,.008,.005,.002,0];
  // Solve in actor space. Each contact has its own precomputed palm frame.
  const reading={position:new V(),pitch:-.32};
  function support(arm,kind='bow'){
   const incense=kind==='incense',read=kind==='read',ride=kind==='ride',rest=kind==='thigh';
   const [a,f,h]=arm.bones,s=arm.side;
   // The scans have no finger bones. The long axis and back of each hand
   // were measured independently in its wrist frame (including asymmetry).
   const finger=female?s>0?[.038,.990,-.135]:[.331,.911,-.245]:[s*.076,.995,-.058];
   const dorsal=female?s>0?[-.670,.126,.731]:[.531,.035,.847]:[-s*.49,.086,.87];
   const basis=(forward,normal)=>{
    const z=new V(...forward).normalize(),x=new V().crossVectors(new V(...normal),z).normalize();
    return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z));
   };
   const around=ride?basis([-s*.14,-.35,1],[s,.17,0]).multiply(basis(finger,dorsal).invert()):null;
   const hand=(incense?basis([-s*.17,1,.33],[s,0,0])
    :ride?basis([-s*.14,-.47,1],[0,1,0])
    :rest?basis([.12,-1.04,1],[0,1,1.04])
    :read?basis([-s*.33,female?.056:.024,1],[0,-1,0])
    :basis([-s*.22,female?(s>0?-.195:-.172):-.143,1],[0,1,0])).multiply(basis(finger,dorsal).invert());
   const L=position(a).distanceTo(position(f)),R=position(f).distanceTo(position(h));
   const home=rotation(a),fore=rotation(f),upAxis=new V(0,1,0).applyQuaternion(home),foreAxis=new V(0,1,0).applyQuaternion(fore);
   // Reach ahead before the head arrives and leave space for the beads.
   const wrist=new V(s*(female?.163:.193),female?.045:.052,female?.255:.300);
   // Measured contact surface of each palm relative to its own cover.
   // Distances are in scene metres, before conversion to the scan's scale.
   const under=read?new V(s*.173,-(female?(s>0?.035:.043):.049),-.180):null;
   if(read){
    const cover=new Q().setFromAxisAngle(sideAxis,reading.pitch)
     .multiply(new Q().setFromAxisAngle(new V(0,0,1),s*.10));
    under.applyQuaternion(cover);hand.premultiply(cover);
   }
   const axis=new V(),pole=new V(),upper=new V(),lower=new V(),parent=new Q(),uQ=new Q(),fQ=new Q(),temp=new Q();
   return (k,lift,reach,seat,open=0,target=null)=>{
    const w=kind==='bow'?ease((k-.03)/.7):read?ease(k/.6):k;
    if(!w)return;
    // The stems stay vertical as the wrists travel together from chest
    // to brow and out to the censer. Coordinates are in the actor frame.
    if(incense)wrist.set(s*((female?(s>0?.0575:.0675):.072)+.054*open),(female?1.47:1.55)+.28*lift+.11*reach,
     .282+.048*lift+(female?.152:.174)*reach).divideScalar(size);
    if(read)wrist.addVectors(reading.position,under).divideScalar(size);
    if(rest)wrist.set(female?-.170:-.192,female?.485:.52,.082).divideScalar(size);
    if(ride){
     // Crane grips are fixed to the moving saddle. Bareback riders
     // instead rest both hands to either side of the animal's neck.
     if(target){
      // Target the centre of the existing palm marker, not the wrist pivot.
      wrist.copy(target).divideScalar(size).sub(axis.set(0,.078,0).applyQuaternion(around));
     }else{
      if(seat===undefined)wrist.set(s*.207,.324+lift,.195);
      else wrist.set(s*(female?.150:.162),.315+seat+lift,.292);
      wrist.divideScalar(size);
     }
    }
    root.worldToLocal(a.getWorldPosition(axis));
    axis.subVectors(wrist,axis);
    const d=T.MathUtils.clamp(axis.length(),Math.abs(L-R)+.001,L+R-.006);
    axis.normalize();
    if(incense)pole.set(s*.36,-1,-.36);
    else if(read)pole.set(s*.4,-1,-.34);
    else if(rest)pole.set(-.23,0,-1);
    else if(ride)pole.set(s*.52,-1,-.35);
    else pole.set(s*.68,-.25,-1);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const u=(L*L+d*d-R*R)/(2*d);
    upper.copy(axis).multiplyScalar(u).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-u*u)));
    lower.copy(axis).multiplyScalar(d).sub(upper);
    uQ.setFromUnitVectors(upAxis,upper.normalize()).multiply(home);
    fQ.setFromUnitVectors(foreAxis,lower.normalize()).multiply(fore);
    if(read){
     // Carry supination back along the forearm; a 150-degree turn at
     // the wrist alone collapses the skinned cuff and the base of the hand.
     fQ.setFromUnitVectors(axis.set(0,1,0).applyQuaternion(hand),lower).multiply(hand);
     temp.setFromUnitVectors(lower,upper).multiply(fQ);
     fQ.slerp(parent.setFromUnitVectors(upper,lower).multiply(uQ),.16);
     uQ.slerp(temp,.62);
    }
    root.getWorldQuaternion(parent).invert().multiply(a.parent.getWorldQuaternion(temp));
    a.quaternion.slerp(parent.invert().multiply(uQ),w);
    f.quaternion.slerp(uQ.invert().multiply(fQ),w);
    h.quaternion.slerp(fQ.invert().multiply(ride&&seat!==undefined?around:hand),w);
   };
  }
  const restHand=support(arms[0],'thigh');
  const supports=arms.map(arm=>support(arm)),offers=arms.map(arm=>support(arm,'incense'));
  const readers=arms.map(arm=>support(arm,'read')),reins=arms.map(arm=>support(arm,'ride'));
  const hipPivot=legs[0].bones[0].position.clone().lerp(legs[1].bones[0].position,.5).multiplyScalar(1/unit);
  const postureMid=mid.quaternion.clone(),postureHead=skull.quaternion.clone();
  function prostrate(k){
   // Hinge at the hip sockets, not the lumbar joint. Counter-rotate the
   // thighs so the knees stay put while the head folds over the hands.
   // The forward petals of the lotus crown reach the cushion first.
   const tilt=(root.userData.lotusCrown?(female?1.292:1.312):(female?1.333:1.33))*k;
   v1.copy(hipPivot).applyQuaternion(pelvis.quaternion);
   q1.copy(pelvis.quaternion);
   pelvis.quaternion.premultiply(q2.setFromAxisAngle(sideAxis,tilt));
   scene.position.add(v1.sub(v2.copy(hipPivot).applyQuaternion(pelvis.quaternion)));
   q2.copy(pelvis.quaternion).invert().multiply(q1);
   for(const leg of legs)leg.bones[0].quaternion.premultiply(q2);
   // Fade out the breathing clip at contact to prevent bobbing through the mat.
   mid.quaternion.slerp(postureMid,k);
   skull.quaternion.slerp(postureHead,k);
   bend(low,.20*k);bend(mid,.292*k);bend(back,.15*k);bend(neck,.076*k);bend(skull,(female?-.041:-.154)*k);
   // Settle the knees as the torso lowers, keeping the toes planted.
   for(const {bones:[thigh,shin,foot]} of legs){
    q1.copy(pelvis.quaternion).multiply(thigh.quaternion);
    q2.copy(q1).multiply(shin.quaternion);
    q3.setFromAxisAngle(sideAxis,(female?.092:.107)*k).multiply(q2);
    shin.quaternion.copy(q1.invert()).multiply(q3);
    foot.quaternion.premultiply(q3.invert().multiply(q2));
   }
   scene.position.y-=(female?.044:.042)*k;
   for(const plant of supports)plant(k);
  }
  function posture(type,b,seat,bow,flight,bank,crane=false,scooter=null,sedan=false){
   const down=type==='kneel',ride=type==='ride',ground=!down&&!ride&&seat===0;
   const high=saturate((seat-.42)/.19);
   const saddle=crane?(female?.132:.154):(female?.122:.149);
   const lift=ride?saddle:ground?(female?.104:.107):seat<.29?(female?.111:.114):.126+.004*high;
   // A stool or a saddle is fixed in the world. Convert its elevation
   // back into rig space without changing the offsets of the actual bones.
   let y=seat/size+lift;
   // The crane approaches from +X and already lifts the player root.
   // Ground mounts can be boarded from either side with a short vault.
   const crossing=ride?ease((b-.18)/.45)*ease((1-b)/.24):0;
   for(const leg of legs){
    if(ride){
     const step=scooter?.step,lead=leg.side===step?.side;
     const legBlend=step?ease((step.phase-(lead?.07:.28))/(lead?.64:.66)):b;
     mixPose(leg,crane?leg.crane:leg.saddle,legBlend);
     if(crossing&&(!crane||leg.side>0))mixPose(leg,leg.tuck,crane?.64*crossing:crossing);
    }else if(down||seat<.29)mixPose(leg,down?leg.kneel:ground?(sedan?leg.sedan:leg.ground):leg.floor,b);
    else for(let j=0;j<3;j++)leg.bones[j].quaternion.slerp(q1.copy(leg.chair[j]).slerp(leg.high[j],high),b);
   }
   if(down){
    // Solve the vertical pelvis position from each bent knee and ankle.
    // The heels move behind the body as it descends onto the prayer mat.
    y=0;
    for(const leg of legs){
     q1.copy(pelvis.quaternion).multiply(leg.bones[0].quaternion);
     q2.copy(q1).multiply(leg.bones[1].quaternion);
     const knee=v1.set(0,leg.thigh,0).applyQuaternion(q1).y;
     const ankle=knee+v2.set(0,leg.calf,0).applyQuaternion(q2).y;
     const t=b*b,i=Math.min(9,Math.floor(t*10));
     q3.setFromAxisAngle(sideAxis,2.29*t).multiply(leg.flat);
     leg.bones[2].quaternion.copy(q2.invert().multiply(q3));
     const h=sole[i]+(sole[i+1]-sole[i])*(t*10-i);
     y=Math.max(y,.08-knee,h-ankle);
    }
    scene.position.y+=y-hipHeight;
    bend(low,.058*b);
    if(bow>0)prostrate(bow*b);
   }else{
    scene.position.y+=(y-hipHeight)*(ride?b:Math.pow(b,1.58));
    if(!ride&&(ground||seat>=.29)){
     const h=ground?sitContact:chairContact,i=Math.min(9,Math.floor(b*10));
     scene.position.y+=h[i]+(h[i+1]-h[i])*(b*10-i);
    }
    if(!ride)for(const arm of arms)mixPose(arm,arm.chair,b);
    bend(low,b*(ride?.19+.034*flight:.075)+.18*crossing+(scooter?.12*b:0));
    bend(neck,b*(ride?-.12:.034));
    if(ride){
     if(!crane)scene.position.y+=.36*crossing/size;
     low.rotateZ(-.10*b*bank);
     if(scooter?.grips){
      scene.position.z+=.14*b/size;
      for(let i=0;i<reins.length;i++)reins[i](scooter.grasp??1,0,0,seat,0,scooter.grips[arms[i].side<0?0:1]);
     }else for(const rest of reins)rest(b,(crane?.43:.55)*crossing,0,crane?undefined:seat);
    }
   }
  }
  function activity(kind,options,p,b){
   const left=arms[1],right=arms[0];
   if(kind==='jump'){
    for(const leg of legs)mixPose(leg,leg.jump,b);
    for(const arm of arms)mixPose(arm,arm.jump,b);
    bend(low,.14*b);
   }else if(kind==='read'){
    // Move both hands and the book as one, including when a reader is
    // still settling onto a low cushion or switching from a moving clip.
    const y0=root.worldToLocal(arms[0].bones[0].getWorldPosition(v1)).y;
    const y1=root.worldToLocal(arms[1].bones[0].getWorldPosition(v2)).y;
    reading.position.set(0,(y0+y1)*size*.5-.12,female?.485:.51);
    for(const hold of readers)hold(b);
    bend(neck,.31*b);
   }else if(kind==='tea'){
    const lift=saturate(options.lift??ease((p-.18)/.18)*(1-ease((p-.7)/.18)));
    mixPose(left,left.drink,lift*b);bend(neck,.09*b-.17*lift*b);
   }else if(kind==='incense'){
    const reach=ease((p-.29)/.25),lift=ease(p/.24)*(1-reach);
    const open=ease((p-.63)/.035),hold=1-ease((p-.665)/.10);
    const bow=ease((p-.68)/.12)*(1-ease((p-.88)/.12));
    bend(low,.15*reach*hold+.27*bow);
    for(const offer of offers)offer(hold,lift,reach,0,open);
   }else if(kind==='shengbei'){
    // Reach, bring the blocks to the chest, release, and settle.
    const recover=1-ease((p-.68)/.28);
    const take=ease(p/.22)*recover,draw=ease((p-.20)/.28)*recover,cast=ease((p-.48)/.18)*recover;
    for(const arm of arms){
     mixPose(arm,arm.cupTake,take);mixPose(arm,arm.cupHold,draw);mixPose(arm,arm.cupCast,cast);
    }
    bend(low,.14*take-.18*draw+.15*cast);
    bend(neck,.19*take-.13*cast);
   }else if(kind==='woodfish'){
    const t=Number.isFinite(options.time)?options.time:p*7.2;
    const hit=Math.sin(t*Math.PI/.8)**2;
    posture('kneel',1,0,0,0,0);
    bend(low,.054+.033*hit);bend(neck,.21);
    restHand(1);
    grip.strike(hit,Math.min(1,Math.abs((t/.8)%1-.5)*16));
   }else if(kind==='pet'){
    const crane=options.species==='crane',fold=ease(p/.22)*ease((1-p)/.22);
    const reach=ease((p-.06)/.21)*ease((.95-p)/.19);
    if(!crane)posture('kneel',fold,0,0,0,0);
    const y=options.target?options.target.y/size:(crane?1:.64);
    const lean=T.MathUtils.clamp((crane?1.54:1.04)-y,.15,.66);
    bend(low,reach*lean);bend(neck,.13*reach);
    mixPose(left,left.animal,reach);
    mixPose(right,right.chair,fold*.6);
    bend(left.bones[1],reach*(.10*Math.sin(8*Math.PI*p)+.31*(y-(crane?1:.64))));
   }
  }
  let disposed=false,last='idle',jumpBlend=0;
  function update(dt,action='idle',speed,options={}){
   if(disposed)return;
   for(const {b,raw} of controlled)b.quaternion.copy(raw);
   const kind=action;
   grip.closed(kind==='woodfish'?1:0);
   const p=Number.isFinite(options.progress)?saturate(options.progress):null;
   const blend=saturate(options.blend??1);
   const kneel=action==='kneel' || (action==='pray'&&p!==null);
   const sit=['sit','tea','read'].includes(action);
   const ride=action==='ride',lie=action==='lie';
   // The blessing holds at .342. Only a full prayer continues onto the mat.
   const fold=action==='kneel'?blend:kneel?ease((p-.18)/.18)*(1-ease((p-.742)/.145)):0;
   const bow=action==='kneel'?saturate(options.bow??0):kneel?ease((p-.342)/.158)*(1-ease((p-.605)/.15)):0;
   const join=kneel&&action==='pray'?ease(p/.16)*(1-ease((p-.87)/.13)):action==='greet'?ease(blend):1;
   if(kneel||['greet','incense'].includes(action))action='pray';
   if(!names.includes(action))action='idle';
   const seconds=Number.isFinite(dt)?Math.min(.2,Math.max(0,dt)):0;
   const move=action==='run'||action==='walk';
   if(brakeAction&&kind==='idle'&&last==='run'&&seconds>0){
    brakeAge=0;brakeAction.reset().setEffectiveWeight(0).play();
   }else if(kind!=='idle'&&brakeAction&&Number.isFinite(brakeAge)){
    brakeAge=Infinity;brakeAction.stop();
   }
   if(Number.isFinite(brakeAge))brakeAge+=seconds;
   const braking=brakeAction&&kind==='idle'&&brakeAge<brake.duration;
   const brakeWeight=braking ? .72*ease(brakeAge/.09)*(1-ease((brakeAge-brake.duration+.17)/.17)):0;
   if(brakeAction){
    brakeAction.setEffectiveWeight(brakeWeight);
    if(!braking&&Number.isFinite(brakeAge)){brakeAge=Infinity;brakeAction.stop();}
   }
   if(move&&last!==action){
    const from=actions[last],to=actions[action];
    // Match gait phase on a speed change instead of resetting both feet.
    to.time=last==='run'||last==='walk'
     ?from.time/from.getClip().duration*to.getClip().duration:0;
   }
   // A newly visible peer can arrive mid-bow with the walk clip active.
   const k=Math.max(ease((bow-.15)/.55),1-Math.exp(-seconds*(action==='pray'||actions.pray.weight>.08?7:15)));
   for(const name of names){
    const a=actions[name],target=action==='pray'?(name==='pray'?join:name==='idle'?1-join:0):Number(action===name);
    const prior=a.userDataBaseWeight??a.weight;
    const weight=prior+(target-prior)*k;
    a.userDataBaseWeight=Math.abs(target-weight)<.00001?target:weight;
    a.setEffectiveWeight(a.userDataBaseWeight*(1-brakeWeight));
    if(move&&name===action){
     const rate=Number.isFinite(speed)&&speed>0?speed/(pace[name]*size*strideLength[name]):1;
     a.setEffectiveTimeScale(Math.min(1.95,Math.max(.32,rate)));
    }
   }
   last=action;mixer.update(seconds);
   for(const {b,raw} of controlled)raw.copy(b.quaternion);
   // Correct the small clearance in the source clips without flattening
   // the airborne phase of the run or touching the controller's position.
   scene.position.y=-(female?.024:.019)*actions.walk.weight-(female?.014:.009)*actions.run.weight;
   scene.rotation.x=0;
   // The root is already on the cushion surface. Fit forehead and toes
   // within its ±0.69 depth without moving the actor or the network anchor.
   scene.position.z=kneel?-(female?.204:.212)*fold*fold:0;
   if(kneel&&fold>0){
    // The shorter scan's toe tip otherwise dips 3 mm midway through the fold.
    if(female)scene.position.y+=.018*fold*(1-fold);
    posture('kneel',fold,0,bow,0,0);
   }
   if(ride||sit)posture(ride?'ride':'sit',blend,options.seatHeight??(ride?0:.42),0,
    options.flight??0,options.bank??0,options.mount==='crane',options.scooter?options:null,options.palanquin);
   jumpBlend=saturate(jumpBlend+seconds*(kind==='jump'?6:-9));
   if(jumpBlend&&(kind==='jump'||kind==='idle'||move))activity('jump',options,0,ease(jumpBlend));
   if(kind!=='jump')activity(kind,options,p??0,blend);
   if(lie&&!options.parentLying){
    scene.rotation.x=-Math.PI*.5*blend;scene.position.y+=(female?.184:.197)*blend;
   }
  }
  function dispose(){
   if(disposed)return;
   disposed=true;
   mixer.stopAllAction();mixer.uncacheRoot(scene);root.removeFromParent();
   disposeResources(scene,!!template);
   if(template)beads.geometry.dispose();
   beads.dispose();root.clear();
  }
  // Sample bind lengths, hand markers and clip directions at native scale first.
  root.scale.setScalar(size);
  update(0);
  return {root,head,leftPalm,rightPalm,reading,malletGrip:grip.socket,update,dispose,
   stature:(female?1.68:1.8)*size,supineLift:(female?.184:.197)*size,sex};
 }
 window.TempleRebirthAvatar={create,spawn,disposeTemplate,scaleFor};
})();
;
/* A travelling reliquary. Times are absolute seconds from play(), so the
   reveal is deterministic even when a frame is missed or the preview seeks. */
(function(){
 'use strict';
 function create(T,scene){
  const PI=Math.PI,TAU=2*PI,{sin,cos}=Math;
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const small=reduced||(window.navigator?.hardwareConcurrency||8)<=4||(window.navigator?.deviceMemory||8)<=3;
  const smooth=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x);};
  const ramp=(t,a,b)=>smooth((t-a)/(b-a));
  function group(parent,name){
   const g=new T.Group();g.name=name;parent.add(g);return g;
  }
  const root=group(scene,'古井 · 莲生'),arc=group(root,'莲台 · 起棺'),lid=group(arc,'流云莲盖');
  const halo=group(root,'莲华圆光'),seal=group(root,'金线地印');
  root.visible=false;
  // Interior x +/- .50, z +/- .36. The sill stays below the actor's soles.
  lid.position.set(0,.028,.433);halo.position.set(0,1.34,-.55);
  // Allow for the sloping turf beside the well without changing the terrain.
  seal.position.y=.078;seal.rotation.x=-PI/2;
  const forms=new Set(),finishes=new Set();
  function show(parent,name,geo,mat){
   const m=new T.Mesh(geo,mat);m.name=name;parent.add(m);
   forms.add(geo);finishes.add(mat);return m;
  }
  // Bake reliefs into solid, vertex-coloured batches. Share primitive buffers
  // only during construction and retain no per-petal draw calls at runtime.
  const cube=new T.BoxGeometry(),pearl=new T.SphereGeometry(1,small?7:10,small?5:7);
  const M=new T.Matrix4(),N=new T.Matrix3(),Q=new T.Quaternion(),E=new T.Euler();
  const v=new T.Vector3(),sc=new T.Vector3(),c=new T.Color();
  let points=[],normals=[],tints=[],indices=[];
  function append(src,tint,x,y,z,w=1,h=1,d=1,rz=0,rx=0,ry=0){
   const base=points.length/3,a=src.attributes;
   c.setHex(tint);
   Q.setFromEuler(E.set(rx,ry,rz,'YXZ'));
   M.compose(v.set(x,y,z),Q,sc.set(w,h,d));N.getNormalMatrix(M);
   for(let i=0;i<a.position.count;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(M);points.push(v.x,v.y,v.z);
    v.fromBufferAttribute(a.normal,i).applyMatrix3(N).normalize();normals.push(v.x,v.y,v.z);
    tints.push(c.r,c.g,c.b);
   }
   if(src.index)for(const i of src.index.array)indices.push(i+base);
   else for(let i=0;i<a.position.count;i++)indices.push(base+i);
   if(src!==cube&&src!==pearl)src.dispose();
  }
  function bake(parent,name,lit=true){
   const geo=new T.BufferGeometry();
   for(const [key,data] of [['position',points],['normal',normals],['color',tints]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
   geo.setIndex(indices);geo.computeBoundingSphere();
   points=[];normals=[];tints=[];indices=[];
   const mat=lit?new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.16,emissive:0x160a03}):
    new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide});
   mat.forceSinglePass=true;
   return show(parent,name,geo,mat);
  }
  const wood=0x6d2e20,red=0x923f23,deep=0x341913,ink=0x26130f,edge=0xb46333;
  const bronze=0x995320,gold=0xe4ac51,light=0xffda83,jade=0x216d61,sea=0x6ba987,green=0x0b413f;
  const box=(...args)=>append(cube,...args),bead=(...args)=>append(pearl,...args);
  function circle(tint,y,z,r,thick,x=0,ry=0){
   append(new T.TorusGeometry(r,thick,small?4:6,small?40:64),tint,x,y,z,1,1,1,0,0,ry);
  }
  function cord(tint,path,r,steps){
   const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
   append(new T.TubeGeometry(curve,small?Math.ceil(steps*.68):steps,r,small?4:6,false),tint,0,0,0);
  }
  // One pointed, convex leaf. Ridges and lip use different surface normals.
  function petal(tint,x,y,z,w,h,angle,depth=.014){
   const ps=[],is=[],n=small?5:8;
   for(let i=0;i<=n;i++){
    const u=i/n,b=Math.pow(Math.max(0,sin(u*PI)),.8);
    for(let j=-2;j<=2;j++){
     const a=j*.5;
     ps.push(w*a*b,h*u,depth*(1-a*a)*b);
     if(i&&j>-2){const k=ps.length/3-1;is.push(k-6,k-5,k,k-6,k,k-1);}
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(is);g.computeVertexNormals();
   append(g,tint,x,y,z,1,1,1,angle);
  }
  // Fine, tapered saw-grain on the varnished boards. Fixed seed on all peers.
  function grain(x,y,z,w,h,side=0){
   const count=small?10:21;
   for(let i=0;i<count;i++){
    const a=sin(21*i+3),b=sin(43*i),u=((i+.5+.28*a)/count-.5)*w;
    box(i%3?wood:edge,x+(side?0:u),y+b*.105*h,z+(side?u:0),.0014+.001*(1+b),(.51+.25*a)*h,.0018,.003*a,0,side*PI/2);
   }
  }
  // Dark recessed lining with solid side stiles, raised gold bands and
  // cast ring handles secured to jade escutcheons on either side.
  box(ink,0,1.067,-.413,1.116,2.126,.09);
  for(let i=-1;i<=1;i++)box(deep,i*.331,1.072,-.36,.327,2.022,.025);
  for(const s of [-1,1]){
   box(wood,s*.544,1.074,0,.088,2.114,.82);
   for(let i=-1;i<=1;i++){
    box(red,s*.591,1.078,i*.235,.034,1.904,.228);
    grain(s*.608,1.078,i*.235,.228,1.9,s);
   }
   for(const a of [-1,1]){
    box(deep,s*.567,1.07,a*.371,.119,2.067,.093);
    box(gold,s*.627,1.07,a*.359,.009,1.954,.017);
    box(edge,s*.617,1.07,a*.384,.025,1.942,.011);
   }
   box(bronze,s*.556,1.07,.42,.093,1.98,.023);
   box(gold,s*.515,1.07,.433,.014,1.9,.009);
   for(const y of [.39,1.66]){
    box(bronze,s*.613,y,0,.043,.125,.675);
    for(const a of [-1,1]){
     box(gold,s*.637,y+.053*a,0,.014,.013,.686);
     bead(light,s*.645,y,a*.262,.017,.024,.024);
    }
    box(gold,s*.642,y,0,.023,.174,.174,0,PI/4);
    box(jade,s*.655,y,0,.024,.136,.136,0,PI/4);
    bead(gold,s*.682,y,0,.042,.035,.038);
    circle(gold,y-.085,0,.094,.014,s*.69,PI/2);
   }
  }
  for(const [h,y,w,d,k] of [[.078,2.06,1.257,.922,deep],[.04,2.118,1.31,.96,edge],[.016,2.145,1.326,.975,gold],[.066,2.185,1.365,1.01,wood],[.035,2.233,1.288,.957,red],[.023,2.26,1.229,.897,bronze]]){
   box(k,0,y,0,w,h,d);
  }
  for(const s of [-1,1]){
   box(deep,s*.568,.077,0,.158,.15,.891);
   box(gold,s*.568,.128,0,.159,.02,.899);
   box(edge,s*.568,.048,0,.164,.035,.901);
  }
  box(deep,0,-.013,0,1.18,.026,.833);
  const body=bake(arc,'漆木 · 鎏金提环');
  // The cover pivots outward about its foot. All ornament is fixed in
  // leaf-local coordinates; the reverse face has its own recessed panel.
  box(deep,0,.997,0,1.043,1.994,.096);
  box(wood,0,.997,-.051,.91,1.869,.015);
  for(let i=-1;i<=1;i++){
   box(red,i*.301,.997,.052,.297,1.857,.022);
   grain(i*.301,.997,.064,.295,1.85);
  }
  function border(width,height,z,r,k){
   for(const a of [-1,1]){
    box(k,a*width/2,.997,z,r,height+r,r);
    box(k,0,.997+a*height/2,z,width,r,r);
   }
  }
  border(.991,1.94,.054,.047,wood);
  border(.957,1.91,.083,.012,gold);
  border(.906,1.86,.075,.031,edge);
  border(.861,1.814,.078,.018,deep);
  border(.814,1.764,.078,.011,gold);
  for(const a of [-1,1])for(const b of [-1,1]){
   const x=a*.443,y=.997+b*.883;
   box(bronze,x,y,.095,.105,.118,.023);
   box(gold,x-a*.074,y+b*.035,.1,.132,.034,.02);
   box(gold,x+a*.036,y-b*.076,.1,.032,.144,.02);
   bead(light,x,y,.109,.024,.024,.014);
   for(const k of [0,1,2])box(gold,x-a*(.075+.044*k),y-b*.05,.098,.023,.023,.012,PI/4);
   // Ruyi scroll, mirrored at the four corners.
   const cloud=[[.038,.488],[.109,.521],[.18,.607],[.294,.628],[.345,.694],[.306,.77],[.234,.756],[.219,.705],[.267,.677],[.288,.704]];
   cord(gold,cloud.map(([u,v])=>[a*u,.997+b*v,.087]),.011,31);
   cord(edge,[[a*.07,.997+b*.545,.083],[a*.12,.997+b*.629,.083],[a*.116,.997+b*.71,.083],[a*.165,.997+b*.734,.083]],.009,11);
  }
  for(const a of [-1,1]){
   for(let i=0;i<4;i++)bead(i%2?light:gold,0,.997+a*(.433+i*.06),.099,.015,.022,.015);
   for(const [r,z,k] of [[.144,.1,bronze],[.116,.114,light],[.091,.122,jade]])
    box(k,0,.997+a*.724,z,r,r,.021,PI/4);
  }
  bead(green,0,.997,.086,.351,.351,.035);
  circle(bronze,.997,.098,.361,.024);
  circle(light,.997,.116,.369,.008);
  circle(gold,.997,.111,.331,.011);
  for(let i=0;i<24;i++){
   const a=TAU*i/24;
   bead(i%2?gold:light,.305*cos(a),.997+.305*sin(a),.114,.011,.011,.009);
  }
  for(let i=-3;i<=3;i++)petal(gold,0,.85,.132,.07,.409-.059*Math.abs(i),i*.474,.018);
  for(let i=-2;i<=2;i++)petal(i%2?jade:sea,0,.864,.154,.049,.317-.05*Math.abs(i),i*.584,.025);
  for(let i=-1;i<=1;i++)petal(light,0,.874,.18,.04,.203-.036*Math.abs(i),i*.72,.017);
  bead(gold,0,.854,.164,.145,.025,.023);
  bead(light,0,.814,.164,.087,.013,.015);
  const panel=bake(lid,'青玉 · 莲瓣如意纹');
  cube.dispose();pearl.dispose();
  for(const r of [.866,.934,1.115,1.134])circle(r<1?light:gold,0,0,r,r===.934?.009:.004);
  for(let i=0;i<32;i++){
   const a=i*TAU/32;
   petal(i%2?light:gold,-.941*sin(a),.941*cos(a),0,.072,i%2?.115:.173,a,.005);
  }
  const nimbus=bake(halo,'金轮 · 流光',false);
  for(const r of [.64,.722,.974,1.17,1.205])circle(gold,0,0,r,.007);
  for(let i=0;i<8;i++){
   const a=i*TAU/8;
   circle(light,.65*cos(a),0,.328,.006,.65*sin(a));
   petal(gold,-.997*sin(a),.997*cos(a),0,.061,.16,a);
  }
  const imprint=bake(seal,'八瓣莲印',false);
  // Graduated aureoles soften the transition even without bloom.
  // Alpha is stored on the radial vertices, so this needs no canvas or PNG.
  const radial=new T.RingGeometry(.0001,1,small?24:48,12);
  const pcs=[],p=radial.attributes.position;
  for(let i=0;i<p.count;i++){
   const r=Math.hypot(p.getX(i),p.getY(i));
   pcs.push(1,.67-.42*r,.30-.25*r,Math.pow(1-r,2));
  }
  radial.setAttribute('color',new T.Float32BufferAttribute(pcs,4));
  const shine=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,toneMapped:false});
  shine.forceSinglePass=true;
  const glints=[];
  for(const [y,z,w,h] of [[.14,.28,1.98,.68],[1.13,-.497,1.9,1.99],[.85,.57,1.7,2.1]]){
   const m=show(root,'柔光',radial,shine.clone());m.scale.set(w,h,1);m.position.set(0,y,z);m.renderOrder=5;glints.push(m);
  }
  const burst=show(root,'金光 · 化身',new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:0xfff0af,toneMapped:false,transparent:true,depthWrite:false}));
  burst.position.y=.91;burst.renderOrder=4;
  const count=small?64:148;
  const stars=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
  }),count);
  stars.name='浮尘 · 飞金';stars.frustumCulled=false;stars.renderOrder=6;root.add(stars);
  forms.add(stars.geometry);finishes.add(stars.material);shine.dispose();
  const dummy=new T.Object3D();
  for(let i=0;i<count;i++)stars.setColorAt(i,c.setHex([0xffc15b,0xffeed1,0xeca856,0xffdf82][i%4]));
  let active=false,disposed=false;
  function play(x,y,z,yaw=0){
   if(disposed)return;
   root.position.set(x,y,z);root.rotation.y=yaw;
   active=root.visible=true;update(0);
  }
  function stop(){active=root.visible=false;}
  function fade(m,a){
   m.visible=a>.001;
   if(!m.visible)return;
   const mat=m.material;
   mat.opacity=a;
   if(mat.isMeshStandardMaterial){
    const blend=a<.999;
    if(mat.transparent!==blend){mat.transparent=blend;mat.depthWrite=!blend;mat.needsUpdate=true;}
   }
  }
  function update(seconds){
   if(!active||!Number.isFinite(seconds))return;
   const t=Math.max(0,seconds);
   if(t>=5.85){stop();return;}
   const rise=ramp(t,1.15,2.8),end=1-ramp(t,4.52,5.78);
   const opening=ramp(t,3.15,4.1),flash=ramp(t,.70,.965)*(1-ramp(t,1.045,1.43));
   arc.position.y=-2.36*(1-rise);
   arc.visible=t>=1.15&&end>.001;
   fade(body,end);
   lid.rotation.x=(PI/2-.022)*opening*opening;
   fade(panel,1-ramp(t,3.78,4.14));
   halo.rotation.z=reduced?0:t*.134;
   seal.rotation.z=reduced?0:-t*.32;
   const glow=ramp(t,.03,.77)*(1-ramp(t,4.51,5.82)),release=ramp(t,3,3.65)*(1-ramp(t,3.68,4.4));
   halo.scale.setScalar(.68+.32*rise+.06*release);
   seal.scale.setScalar(.32+.68*ramp(t,0,.98));
   fade(imprint,glow*(.71+.28*flash));
   fade(nimbus,glow*(.39+.32*rise+.25*release));
   fade(glints[0],glow*(.58+.42*(1-rise)));
   fade(glints[1],glow*(.77+.22*release));
   fade(glints[2],Math.min(1,flash+.27*release));
   burst.scale.set(.74*flash,1.16*flash,.70*flash);
   fade(burst,ramp(flash,.14,.95));
   fade(stars,ramp(t,.06,.65)*(1-ramp(t,4.85,5.84)));
   for(let i=0;i<count;i++){
    const dust=i%4===0,u=(i*.618034+t*(dust?.86:.33+.019*(i%9))*(reduced?.46:1))%1;
    const a=i*2.39996+u*(reduced?.035:.45),life=sin(u*PI);
    const r=(.57+.38*(.5+.5*cos(i*5.91))+(dust?.62*u:.08*sin(4*u+i)))*(.54+.46*ramp(t,.08,.91));
    const s=(dust?.028:.006+.002*(i%5))*life*(1+.5*flash+.71*release);
    dummy.position.set(r*cos(a),dust?.048+u*.36:u*(2.08+.96*rise),r*sin(a));
    dummy.rotation.set(0,a,dust?i+t:.09*sin(i+t));
    dummy.scale.set(s,s*(dust?.61:1.75+2.35*release),s);
    dummy.updateMatrix();stars.setMatrixAt(i,dummy.matrix);
   }
   stars.instanceMatrix.needsUpdate=true;
  }
  function dispose(){
   if(disposed)return;
   disposed=true;stop();root.removeFromParent();stars.dispose();
   for(const g of forms)g.dispose();
   for(const m of finishes)m.dispose();
   forms.clear();finishes.clear();
  }
  return {root,play,update,stop,dispose};
 }
 window.TempleRebirthRitual={create};
})();
;
/* Local and detailed peer actors share this adapter. The game retains its
   locomotion root, movement journal, saddle transform and original wardrobe. */
(function(){
 'use strict';
 function create(T,player){
  const root=player.root,head=player.head,body=player.body,data=root.userData;
  const originals={},monk=new T.Group(),tools=new T.Group();
  monk.name='本相 · 僧衣';tools.name='随身器物';
  const left=root.getObjectByName('Left palm'),right=root.getObjectByName('Right palm');
  // The original props are owned by the actor. Reuse those same models so
  // the existing page turn, cup hand-off and incense insertion remain live.
  const groups=body?.children.filter(o=>o.isGroup)||[];
  const incense=body?.getObjectByName('Held incense');
  const mallet=groups.find(o=>o.children.length===2&&o.children[0]?.geometry?.type==='CylinderGeometry'&&o.children[1]?.geometry?.type==='SphereGeometry');
  // The monk's palm is centred at the tool origin. The adult socket
  // sits 8 cm ahead of it. Keep the head and the shaft in the same frame.
  const monkMallet=mallet&&{z:mallet.children[0].position.z,head:mallet.children[1].position.z};
  function fitMallet(adult){
   if(!mallet)return;
   const [shaft,head]=mallet.children;
   shaft.scale.y=adult?.42/shaft.geometry.parameters.height:1;
   shaft.position.z=adult?.20:monkMallet.z;
   head.position.z=adult?.44:monkMallet.head;
   mallet.rotation.set(0,0,0);
  }
  const book=body?.getObjectByName('Held open scripture');
  const cup=body?.getObjectByName('Hand-held celadon tea cup');
  const props=[incense,mallet,book,cup].filter(Boolean);
  const a=new T.Vector3(),b=new T.Vector3(),mid=new T.Vector3(),copy=new T.Vector3(),aim=new T.Vector3();
  let active=null,hidden=false,disposed=false,savedLift=data.supineLift,elapsed=0,adultLift=.19;
  const gripRotation=new T.Quaternion();
  let mode='idle',rate=0,opts={};
  // Isolate visibility at a parent above the skinned robes. A late texture
  // or clothing load may enable a mesh but cannot reveal this hidden group.
  for(const node of [...root.children])monk.add(node);
  root.add(monk,tools);
  function added(e){
   const o=e.child;
   if((o?.isSkinnedMesh||o?.isBone)&&o!==active?.root)monk.add(o);
  }
  root.addEventListener('childadded',added);
  function visibility(){
   monk.visible=!hidden&&!active;
   tools.visible=!hidden&&!!active;
   if(active)active.root.visible=!hidden;
  }
  function rememberLift(){
   if(data.supineLift!==adultLift)savedLift=data.supineLift;
   data.supineLift=adultLift;
  }
  function hands(){
   if(!active?.leftPalm||!active.rightPalm)return;
   // These two original palm pivots are cached by the gift animation.
   // Keep even pre-transformation references at the live adult hand centres.
   active.leftPalm.getWorldPosition(a);active.rightPalm.getWorldPosition(b);
   if(left?.parent)left.position.copy(left.parent.worldToLocal(copy.copy(a)));
   if(right?.parent)right.position.copy(right.parent.worldToLocal(copy.copy(b)));
   root.worldToLocal(a);root.worldToLocal(b);mid.copy(a).lerp(b,.5);
   if(book?.visible&&active.reading){
    book.position.copy(active.reading.position);
    book.rotation.x=active.reading.pitch;
   }
   if(cup?.visible){cup.position.copy(a);cup.position.x-=.058;cup.position.z+=.01;}
   if(mallet?.visible&&active.malletGrip){
    // Leave 8 cm of handle behind the grip. Use the same bone for both
    // position and rotation, independent of the hidden monk’s pose.
    const socket=active.malletGrip;
    tools.worldToLocal(socket.getWorldPosition(mallet.position));
    tools.getWorldQuaternion(gripRotation).invert();
    socket.getWorldQuaternion(mallet.quaternion).premultiply(gripRotation);
    mallet.translateZ(-.08);
   }
   if(incense?.visible){
    // Meet the inner edges of the two scanned palms, below the fingers.
    incense.position.set(0,mid.y-.03,mid.z-.035);
    incense.rotation.set(0,0,0);
   }
  }
  function update(dt=0){
   if(disposed||!active||hidden)return;
   rememberLift();
   active.update(dt,mode,rate,opts);
   hands();
  }
  function set(type,t,speed,options={}){
   elapsed=t;mode=type;rate=speed;opts=options;opts.time=t;
  }
  // Delegate first: seat reservations, motion transitions and prop state
  // are authoritative in the original game. Only the visible pose changes.
  const poses={
   pose(t,walk,p){
    if(p!==null&&p!==undefined){
     set('pray',t,0,{progress:p});
     // The officiant samples the crown before the frame's final update.
     if(active)update(0);
    }else set(walk?'walk':'idle',t,walk?2.35:0);
   },
   freePose(t,kind,blend=1){
    if(kind==='lie'&&active)rememberLift();
    set(kind,t,kind==='run'?(window.TempleNavigation?.PLAYER_MOTION?.runSpeed??4.2):0,{blend,seatHeight:kind==='sit'?0:undefined,parentLying:kind==='lie'});
   },
   ritualPose(t,kind,progress){
    set(kind,t,0,{progress});
    // The robe loader can hide monk props before its own mesh is ready.
    if(active&&mallet)mallet.visible=kind==='woodfish';
    if(active&&incense)incense.visible=kind==='incense'&&progress<.63;
   },
   loungePose(t,kind,progress,o={}){
    set(kind,t,0,{...o,progress,lift:data.lounge?.lift??0});
    if(active&&book)book.visible=kind==='read'&&data.loungeBlend>.7;
   },
   cranePose(t,o={}){set('ride',t,0,{...o,mount:'crane',seatHeight:0});},
   throwPose(progress){
    // Cup physics samples both hands immediately, before the render loop.
    set('shengbei',progress*1.62,0,{progress});
    if(active)update(0);
   },
   petPose(t,progress,target,species){
    if(target)root.worldToLocal(aim.copy(target));
    set('pet',t,0,{progress,species,target:aim});
   }
  };
  for(const key of Object.keys(poses)){
   if(typeof player[key]!=='function')continue;
   const fn=originals[key]=player[key];
   player[key]=function(...args){
    const value=fn.apply(player,args);
    poses[key](...args);
    return value;
   };
  }
  function use(next){
   if(disposed||active===next)return;
   if(active){
    if(data.supineLift!==adultLift)savedLift=data.supineLift;
    active.root.removeFromParent();active.root.visible=false;
    data.supineLift=savedLift;delete data.adultHeight;
    player.head=head;
    fitMallet(false);
    for(const o of props)body.add(o);
    active=null;
   }
   if(next){
    active=next;savedLift=data.supineLift;
    adultLift=next.supineLift??(next.sex==="woman"?.184:.197);
    data.adultHeight=next.stature;
    root.add(next.root);
    if(next.head)player.head=next.head;
    fitMallet(true);
    for(const o of props)tools.add(o);
    rememberLift();
   }else{
    player.hideProps?.();
    originals.pose?.call(player,elapsed,false);
    set('idle',elapsed,0);
   }
   visibility();update(0);
  }
  function setHidden(v,showOriginal=false){
   hidden=!!v;visibility();
   if(hidden&&showOriginal)monk.visible=true;
  }
  function dispose(){
   if(disposed)return;
   use(null);disposed=true;
   root.removeEventListener('childadded',added);
   Object.assign(player,originals);
   for(const node of [...monk.children])root.add(node);
   monk.removeFromParent();tools.removeFromParent();
  }
  visibility();
  return {use,setHidden,update,dispose};
 }
 window.TempleBodyBridge={create};
})();
;
/* One-pass tailored garments. The underlying GLBs are permanently clothed.
   Shape the shell in bind space before skinning so every pose, including
   the bent knee, retains the original rig weights without a second avatar. */
(function(){
 'use strict';
 const fabric=`
 uniform vec4 qtDress;
 varying vec3 qtCut;
 // Lengths normalised to the male pattern. Both characters face local +Z.
 vec3 qtFit(vec3 q){
   return q*mix(vec3(1.),vec3(1.09,1.07143,1.07),qtDress.w);
 }
 // Upper arms travel diagonally across the pattern. Distance along each
 // sleeve gives an angled cuff, leaving the wrist and beads uncovered.
 float qtArm(vec3 p){
   float side=abs(p.x)-mix(.208,.190,qtDress.w);
   return side*.52+(1.40-p.y)*.85;
 }
 float qtSleeve(vec3 p){
   return smoothstep(.188,.228,abs(p.x))*(1.-smoothstep(1.20,1.34,p.y));
 }
 float qtTopEdge(vec3 p){
   float body=p.y-.915-.030*smoothstep(.105,.205,abs(p.x));
   return mix(body,(qtDress.x<1.5?.437:.295)-qtArm(p),qtSleeve(p));
 }
 float qtCollar(vec3 p){
   float back=(1.-smoothstep(-.046,.044,p.z));
   float v=abs(p.x+.006)-.090+(1.506-p.y)*.46;
   if(qtDress.x>1.5)v=length(vec2(p.x,(1.506-p.y)*.9))-.095;
   return mix(v,1.49-p.y,back);
 }
 float qtHem(){return qtDress.y<1.5?.146:.238;}
 float qtAnkle(vec3 p){
   return (qtDress.z<1.5?.107:.165)-p.y-.035*smoothstep(.012,.083,p.z);
 }
 `;
 const shape=`
 qtCut=qtFit(position);
 {
   vec3 p=qtCut;
   float x=abs(p.x), y=p.y;
   float jacket=step(.5,qtDress.x)*smoothstep(-.016,.005,qtTopEdge(p))
     *smoothstep(-.012,.003,qtCollar(p))*(1.-smoothstep(1.489,1.529,y));
   float pants=step(.5,qtDress.y)*smoothstep(qtHem()-.014,qtHem()+.068,y)
     *(1.-smoothstep(.970,1.,y))*(1.-smoothstep(.21,.247,x));
   float shoe=step(.5,qtDress.z)*smoothstep(-.015,.007,qtAnkle(p));
   // Ease through the waist and elbows, gather the cuffs, reinforce
   // collar and sash. No extra scale or translation of the actor root.
   float sleeve=qtSleeve(p);
   float ease=max(.0,1.-abs(y-1.11)*6.);
   float sash=1.-smoothstep(.018,.056,abs(y-1.027));
   float band=1.-smoothstep(.014,.048,abs(qtCollar(p)));
   float folds=.002*sin(p.x*86.+p.z*62.+p.y*5.);
   float topWidth=.009+mix(ease*.016,.007,sleeve)+sash*.003+band*.004+folds*.65;
   float shin=1.-smoothstep(.52,.77,y);
   float trouser=.008+shin*(.011+folds*.76)+.004*(1.-smoothstep(.0,.13,abs(y-.62)));
   float inner=smoothstep(.002,.040,x);
   transformed+=normal*max(jacket*topWidth,pants*trouser*inner);
   if(shoe>0.){
     float toe=smoothstep(.006,.085,p.z);
     float sole=1.-smoothstep(.012,.032,y);
     vec3 boot=normal*vec3(.009,.007,.011);
     boot.y=max(boot.y,-position.y+.001);
     boot.y+=toe*(1.-sole)*max(0.,.069-.12*abs(x-.163)-y)*.70;
     transformed+=shoe*boot;
   }
 }
 `;
 const surface=`
 {
   vec3 q=qtFit(position);
   if(qtDress.z>.5&&q.y<.095&&q.z>.022){
     float blend=smoothstep(.022,.08,q.z)*(1.-smoothstep(.068,.095,q.y));
     float center=mix(.162+.21*q.z,.149+.19*q.z,qtDress.w);
     vec3 toeNormal=normalize(vec3(sign(q.x)*(abs(q.x)-center)*.86,(q.y-.025)*2.1,max(q.z-.111,0.)));
     objectNormal=normalize(mix(objectNormal,toeNormal,.91*blend));
   }
   if(qtDress.x>.5&&q.y>.928&&q.y<1.46&&abs(q.x)<.20){
     float vest=smoothstep(.928,1.05,q.y)*(1.-smoothstep(1.379,1.46,q.y));
     vest*=1.-smoothstep(.15,.20,abs(q.x));
     vest*=smoothstep(.009,.042,qtCollar(q));
     objectNormal=normalize(mix(objectNormal,normalize(vec3(q.x,0.,q.z)),.52*vest));
   }
 }
 `;
 const weave=`
 uniform vec2 qtFace;
 float qtBlush(vec2 delta,vec2 span){
   vec2 v=delta/span;
   return 1.-smoothstep(.0,1.,dot(v,v));
 }
 vec3 qtBeauty(vec3 q,vec3 under){
   if(q.y<1.416)return under;
   vec2 pos=q.xy-mix(vec2(.0,1.662),vec2(.004,1.536),qtDress.w);
   float x=abs(pos.x),y=pos.y;
   if(qtFace.x>.5){
     // Only tint the scanned hair. Exclude eyebrows, ears and jaw.
     float root=smoothstep(.047,.063,y)*smoothstep(.035,.060,x)+smoothstep(.059,.086,y);
     float back=1.-smoothstep(-.044,-.010,q.z);
     float temple=smoothstep(.071,.077,x)*smoothstep(-.004,.012,y);
     float mask=max(temple,max(back,root))*(1.-smoothstep(.13,.29,under.r));
     mask*=smoothstep(-.076,-.023,y);
     vec3 tone=qtFace.x<1.5?vec3(.245,.39,.66):vec3(1.34,.74,.56);
     under*=mix(vec3(1.),tone,clamp(mask,0.,1.));
   }
   if(qtFace.y<.5||q.z<.027||y<-.094||y>.070)return under;
   bool cinnabar=qtFace.y>1.5;
   float intensity=mix(.45,.78,qtDress.w);
   vec2 mirrored=vec2(x,y);
   float tint=qtBlush(mirrored-vec2(.046,-.024),vec2(.026,.017));
   vec2 eye=mirrored-vec2(.036,.009);
   eye.y-=eye.x*.125;
   float shadow=qtBlush(eye,vec2(.023,.007));
   float lipY=mix(-.069,-.068,qtDress.w);
   float lipWidth=mix(.029,.027,qtDress.w);
   float lips=qtBlush(vec2(pos.x,y-lipY-.0009*sin(218.*x)),vec2(lipWidth,mix(.0058,.009,qtDress.w)));
   vec3 c=under;
   c=mix(c,c*vec3(1.095,.43,.47),tint*intensity*(cinnabar?.50:.37));
   c=mix(c,c*(cinnabar?vec3(.93,.38,.37):vec3(1.13,.60,.69)),shadow*intensity*.78);
   c=mix(c,c*(cinnabar?vec3(1.49,.19,.16):vec3(1.33,.46,.58)),lips*intensity);
   if(cinnabar){
     // Three vermilion petals on the forehead with a gilt centre.
     vec2 d=vec2(x,y-.035);
     float mid=length(d/vec2(.0028,.0066));
     d-=vec2(.0046,-.003);
     float wing=length(vec2(d.x+d.y,d.x-d.y)/vec2(.0067,.0025));
     float flower=min(mid,wing);
     c=mix(c,vec3(.45,.019,.008),1.-smoothstep(.76,1.20,flower));
     c=mix(c,vec3(1.,.58,.16),1.-smoothstep(.001,.002,length(vec2(x,y-.028))));
   }
   return c;
 }

 float qtStripe(float d,float width){
   float blur=max(.00065,fwidth(d)*.62);
   return 1.-smoothstep(width-blur,width+blur,abs(d));
 }
 vec3 qtMaterial(vec3 p,vec3 under,out float covered){
   float x=abs(p.x),y=p.y,z=p.z;
   bool green=qtDress.x<1.5;
   vec3 gold=vec3(.71,.431,.135),ivory=vec3(.78,.667,.457),jade=vec3(.048,.22,.186);
   vec3 cloth=green?vec3(.021,.162,.137):vec3(.643,.495,.267);
   vec3 edge=green?vec3(.009,.047,.046):vec3(.235,.052,.016);
   vec3 silk=green?gold:ivory;
   vec3 c=qtBeauty(p/mix(vec3(1.),vec3(1.09,1.07143,1.07),qtDress.w),under);
   covered=0.;
   if(qtDress.y>.5&&y>qtHem()&&y<.987&&x<.244){
     // Trouser fronts, facing, narrow woven seam and ankle binding.
     float hem=y-qtHem();
     bool teal=qtDress.y<1.5;
     vec3 mainPant=teal?vec3(.014,.060,.064):vec3(.183,.082,.032);
     vec3 pantEdge=teal?vec3(.047,.160,.144):vec3(.42,.179,.042);
     c=mainPant*(.94+.08*cos((x+.4*z)*108.+5.*y));
     c=mix(c,pantEdge,max(1.-smoothstep(.046,.05,hem),qtStripe(y-.959,.028)));
     c=mix(c,gold*.76,max(qtStripe(hem-.032,.0026),qtStripe(y-.973,.002)));
     covered=1.;
   }
   if(qtDress.z>.5&&qtAnkle(p)>0.){
     float rim=qtAnkle(p);
     bool low=qtDress.z<1.5;
     c=low?vec3(.007,.032,.033):vec3(.175,.061,.018);
     c=mix(c,low?jade*.46:gold*.43,qtStripe(rim-.015,.012));
     c=mix(c,gold*.84,qtStripe(rim-.013,.002));
     float upper=smoothstep(.006,.049,z)*smoothstep(.023,.055,y);
     c=mix(c,ivory*.75,upper*qtStripe(z-.059,.011));
     c=mix(c,vec3(.43,.328,.200),1.-smoothstep(.017,.020,y));
     c=mix(c,vec3(.012,.014,.013),1.-smoothstep(.005,.007,y));
     covered=1.;
   }
   float cuff=qtTopEdge(p),neck=qtCollar(p);
   if(qtDress.x>.5&&cuff>=0.&&neck>=0.&&y<1.514){
     float hem=y-.915;
     float facing=neck;
     float front=smoothstep(.012,.044,z);
     // Overlapping lapels with a diagonal return from heart to hip.
     float line=p.x+.006-(1.311-y)*.46;
     float lapel=mix(facing,abs(line),front*(1.-smoothstep(1.297,1.327,y)));
     if(!green){
       float frontSeam=abs(p.x);
       lapel=mix(facing,min(facing,frontSeam),front);
     }
     float border=min(min(lapel,cuff),1.514-y);
     float width=mix(.03,.046,qtSleeve(p));
     c=cloth*(.96+.041*sin(145.*p.x+50.*z+5.*y));
     c=mix(c,edge,1.-smoothstep(width-.002,width+.001,border));
     c=mix(c,silk,max(qtStripe(border-.006,.0025),qtStripe(border-width+.004,.0017)));
     // Tiny lozenges repeat along the sleeve cuffs and collar.
     float grain=(x+z*.74+y*.21)*28.;
     float diamonds=abs(fract(grain)-.5)+abs((border-.018)*28.);
     c=mix(c,silk*.75,qtStripe(diamonds-.29,.054)*step(border,.028));
     if(!green&&x<.072&&front>.5&&y>1.084&&y<1.375){
       // The shorter jacket has a round collar and five knotted toggles.
       float line=mod(y-1.083,.058)-.029;
       float petal=length(vec2((x-.037)*.65,line));
       c=mix(c,gold,max(qtStripe(petal-.008,.002),qtStripe(line,.003)*step(x,.029)));
       c=mix(c,ivory,qtStripe(length(vec2(x-.003,line)),.0065));
     }
     if(x<.233&&abs(y-1.022)<.044){
       float b=abs(y-1.022);
       c=mix(edge,edge*1.6,qtStripe(y-1.022,.031));
       c=mix(c,silk,max(qtStripe(b-.033,.0027),qtStripe(b-.039,.001)));
       if(z>.05){
         float gem=abs(p.x-.022)+abs(y-1.022);
         c=mix(c,gold,qtStripe(gem,.034));
         c=mix(c,jade,qtStripe(gem,.025));
         c=mix(c,ivory,qtStripe(gem,.009));
       }
     }
     covered=1.;
   }
   return c;
 }
 `;
 // One rigid mesh per hairstyle. Assemble in the scan's bind pose, then
 // compensate for the centimetre armature on the head just once.
 function ornament(T,body,female,style){
   const rig=body.skeleton,head=rig.getBoneByName('Head');
   const position=[],color=[],normal=[],index=[],v=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color();
   const gold=0xefbc62,highlight=0xffe7a9,jade=0x187769,lightJade=0x75d3ae;
   const dark=0x231e21,black=0x161523,ruby=0xa52112;
   const center=female?.005:0,top=female?1.673:1.795;
   function add(g,x,y,z,c,rz=0,rx=0){
     g.rotateZ(rz);g.rotateX(rx);
     rgb.setHex(c);
     const a=g.attributes,offset=position.length/3;
     for(let i=0;i<a.position.count;i++){
       v.fromBufferAttribute(a.position,i);n.fromBufferAttribute(a.normal,i);
       position.push(center+x+v.x,top+y+v.y,z+v.z);
       normal.push(n.x,n.y,n.z);color.push(rgb.r,rgb.g,rgb.b);
     }
     for(const i of g.index.array)index.push(i+offset);
     g.dispose();
   }
   function oval(x,y,z,rx,ry,rz,c,tilt=0,spin=0){
     const big=rx>.03||ry>.03;
     add(new T.SphereGeometry(1,big?16:9,big?10:6).scale(rx,ry,rz),x,y,z,c,tilt,spin);
   }
   function ring(y,z,radius,thick,c,tilt=0){
     add(new T.TorusGeometry(radius,thick,6,24),0,y,z,c,0,Math.PI*.5+tilt);
   }
   if(style===1){
     const back=female?-.082:-.050;
     oval(0,-.013,back,.051,.056,.055,black);
     oval(0,.026,back,.045,.043,.046,dark,.24);
     for(let i=-2;i<=2;i++){
       const z=back+i*.011;
       oval(0,.034,z,.045-i*i*.0016,.038-i*i*.0018,.018,i%2?dark:black,-.52);
     }
     ring(.005,back,.048,.009,jade);
     for(let i of [-1,1])ring(.005+i*.008,back,.049,.0024,gold);
     oval(0,.030,back,.093,.0038,.0038,gold,.115);
     oval(-.089,.020,back,.013,.008,.008,lightJade,.115);
     for(let s of [-1,1]){
       oval(s*.057,.030+s*.006,back,.006,.007,.007,highlight);
       oval(s*.064,.030+s*.007,back,.005,.006,.006,jade);
     }
     // A small jade flower on the raised end of the horizontal hairpin.
     for(let i=0;i<5;i++){
       const a=i*Math.PI*.4;
       oval(.092+.012*Math.sin(a),.040+.012*Math.cos(a),back,.006,.012,.006,lightJade,-a);
     }
     oval(.092,.04,back,.009,.009,.009,gold);
   }else{
     // Gold ribbon follows an elliptical path round the temples.
     const y=female?-.069:-.072,z=female?.003:-.012;
     function circlet(d,r,c){
       add(new T.TorusGeometry(.098,r,6,40).scale(1,1.14,1),0,y+d,z,c,0,Math.PI*.5+.065);
     }
     circlet(0,.0065,ruby);circlet(-.006,.0025,gold);circlet(.006,.0025,highlight);
     for(let s of [-1,1]){
       for(let i=1;i<=3;i++){
         let a=.39*i;
         oval(s*.10*Math.sin(a),y-.005*Math.cos(a),z+.113*Math.cos(a),.005,.009,.005,gold,-s*.44);
       }
       oval(s*.097,y-.001,z+.027,.009,.012,.009,ruby);
       for(let i=0;i<4;i++)oval(s*.098,y-.018-i*.009,z+.028,.003,.004,.003,highlight);
       oval(s*.098,y-.062,z+.028,.006,.013,.006,ruby);
     }
     // Two ranks of pointed petals, a garnet centre, and a suspended drop.
     for(let i=-2;i<=2;i++){
       let a=i*.56;
       const x=Math.sin(a)*.040,h=Math.cos(a)*.040;
       oval(x,y+h,z+(female?.102:.116),.013,.039,.006,gold,-a,-.13);
       oval(x,y+h,z+(female?.106:.120),.007,.032,.004,i%2?ruby:highlight,-a,-.13);
     }
     for(let i=-1;i<=1;i++)oval(i*.018,y+.011,z+(female?.114:.126),.009,.025,.006,highlight,-i*.93);
     oval(0,y+.004,z+(female?.118:.130),.015,.017,.007,gold);
     oval(0,y+.004,z+(female?.123:.135),.010,.012,.006,ruby);
     oval(0,y-.016,z+(female?.115:.127),.004,.007,.004,highlight);
   }
   const g=new T.BufferGeometry();
   for(const [key,data] of Object.entries({position,color,normal}))g.setAttribute(key,new T.Float32BufferAttribute(data,3));
   g.setIndex(index);
   const item=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.43}));
   item.name=style===1?'青玉束髻':'流金莲冠';
   item.matrixAutoUpdate=false;
   item.matrix.copy(rig.boneInverses[rig.bones.indexOf(head)]).multiply(body.bindMatrix);
   head.add(item);
   return item;
 }
 function create(T,avatar,sex){
   let body;
   avatar.root.traverse(o=>{if(o.isSkinnedMesh&&!body)body=o;});
   if(!body)throw new Error('Missing adult wardrobe rig');
   const original=body.material,outer=original.clone();
   const style=new T.Vector4(0,0,0,sex==='woman'?1:0);
   const face=new T.Vector2(),hairpieces=new Map();
   outer.name='行装 · 交领衫、束脚裤、布履';
   outer.customProgramCacheKey=()=> 'temple-dress-1';
   outer.onBeforeCompile=shader=>{
     shader.uniforms.qtFace={value:face};
     shader.uniforms.qtDress={value:style};
     shader.vertexShader=fabric+shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+surface).replace('#include <begin_vertex>','#include <begin_vertex>\n'+shape);
     shader.fragmentShader=fabric+weave+shader.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\nfloat worn; diffuseColor.rgb=qtMaterial(qtCut,diffuseColor.rgb,worn);')
       .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,0.,worn);roughnessFactor=mix(roughnessFactor,.79,worn);')
       .replace('#include <normal_fragment_maps>','vec3 linenNormal=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,linenNormal,worn*.91));');
   };
   let disposed=false;
   const pick=x=>x===1||x===2?x:0;
   function apply({top=0,bottom=0,shoes=0,hair=0,makeup=0}={}){
     if(disposed)return;
     style.set(pick(top),pick(bottom),pick(shoes),style.w);
     face.set(pick(hair),pick(makeup));
     avatar.root.userData.lotusCrown=face.x===2;
     if(face.x&&!hairpieces.has(face.x))hairpieces.set(face.x,ornament(T,body,sex==='woman',face.x));
     for(const [id,piece] of hairpieces)piece.visible=id===face.x;
     body.material=style.x||style.y||style.z||face.x||face.y?outer:original;
   }
   function dispose(){
     if(disposed)return;
     disposed=true;
     for(const piece of hairpieces.values()){
       piece.removeFromParent();piece.geometry.dispose();piece.material.dispose();
     }
     hairpieces.clear();
     delete avatar.root.userData.lotusCrown;
     body.material=original;outer.dispose();
   }
   return {apply,dispose};
 }
 window.TempleDress={create};
})();
;
/* A private fitting mirror. Only the confirmed selection leaves this dialog. */
(function () {
 'use strict';
 const rows=[
  ['set','套装','初见','松烟','照金'],
  ['top','上衣','贴身背心','墨青交领','杏金短衫'],
  ['bottom','下衣','运动短裤','青黛长裤','栗色束裤'],
  ['shoes','鞋履','赤足','青缎履','绛金靴'],
  ['hair','发型','原发','青玉束髻','流金莲冠'],
  ['makeup','面妆','本色','桃花','朱砂']
 ];
 const palette=[
  ['#dcc5a2,#75828a','#41867a,#233e42','#e2be7e,#974a2d'],
  ['#dfcdb2','#387c73','#e5be7f'],['#687380','#25444a','#925838'],
  ['#d4a681','#204849','#9d482e'],['#352923','#6caa91','#eebc5c'],['#d8a785','#e68e94','#b14032']
 ];
 const encode=parts=>parts.top+3*parts.bottom+9*parts.shoes+27*parts.hair+81*parts.makeup;
 function unpack(code){
  const out={};
  for(const [key] of rows.slice(1)){out[key]=code%3;code=Math.floor(code/3);}
  return out;
 }
 const css=`
 #rebirth-ui{--line:#cfa96c50;--gold:#edcf91;--sub:#d6be96;--gap:clamp(10px,2.1vw,22px);box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(836px,calc(100vw - 24px));max-width:none;max-height:none;overflow:hidden;border:1px solid #cfac7091;border-radius:20px;box-shadow:0 24px 96px #10090894;background:linear-gradient(125deg,#403227,#30261f 56%,#28221d);color:#f9eacf;font:14px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;user-select:none;-webkit-user-select:none;overscroll-behavior:contain}
 #rebirth-ui *{box-sizing:border-box}
 #rebirth-ui::backdrop{background:#160f0cb8;backdrop-filter:blur(4px)}
 #rebirth-ui [hidden]{display:none!important}
 #rebirth-ui button{position:relative;min-width:0;padding:0 4px;box-shadow:none;border:1px solid transparent;border-radius:9px;color:inherit;background:transparent;font:inherit;white-space:nowrap;touch-action:manipulation;cursor:pointer}
 #rebirth-ui button:disabled{opacity:.54;cursor:default}
 #rebirth-ui button:focus-visible,#rebirth-ui .mirror:focus-visible{outline:2px solid #f4d893;outline-offset:-3px}
 #rebirth-ui .wr-panel{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:14px;padding:18px var(--gap);height:min(554px,calc(100vh - 26px));height:min(554px,calc(100dvh - 26px))}
 #rebirth-ui .wr-head,#rebirth-ui .wr-foot,#rebirth-ui .bodies,#rebirth-ui .poses{display:flex;align-items:center;gap:12px}
 #rebirth-ui .wr-head h2{flex:1;margin:0;font:400 24px/1.35 "Songti SC",SimSun,serif;letter-spacing:3px;color:#ffebc1}
 #rebirth-ui .bodies{gap:2px;padding:3px;border:1px solid var(--line);border-radius:24px;background:#1f171390}
 #rebirth-ui .bodies button{font-size:14px;min-width:68px;min-height:32px;border-radius:20px;color:var(--sub)}
 #rebirth-ui .bodies button[aria-pressed=true]{background:#e8c994;color:#322319}
 #rebirth-ui .wr-x{width:37px;height:37px;border-color:var(--line);border-radius:50%;font:24px/1 sans-serif;color:var(--gold)}
 #rebirth-ui .wr-main{display:grid;grid-template-columns: minmax(0,.82fr) minmax(0,1.18fr);gap:var(--gap);min-height:0}
 #rebirth-ui .glass{display:grid;grid-template-rows:minmax(0,1fr) auto;min-height:0;border:1px solid var(--line);border-radius:13px;overflow:hidden;background:#251f19}
 #rebirth-ui .mirror{position:relative;isolation:isolate;overflow:hidden;touch-action:none;cursor:grab;background:radial-gradient(ellipse at 48% 34%,#fdf2d9,#e7d8ba 65%,#c9b991)}
 #rebirth-ui .mirror:active{cursor:grabbing}
 #rebirth-ui .mirror:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 20% 2.4% at 50% 91%,#64432b78,transparent)}
 #rebirth-ui .mirror[data-near=true]:before{display:none}
 #rebirth-ui .mirror svg{position:absolute;left:0;bottom:0;width:100%;height:100%;pointer-events:none}
 #rebirth-ui .mirror canvas{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}
 #rebirth-ui .change-view,#rebirth-ui .reset-view{position:absolute;top:9px;min-width:42px;height:32px;line-height:1;font-size:12px;color:#4b3b29;background:#fffae8a6;border:1px solid #8874554a;border-radius:16px}
 #rebirth-ui .change-view{right:9px}
 #rebirth-ui .reset-view{left:9px}
 #rebirth-ui .wr-wait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;color:#503b26;font-size:13px}
 #rebirth-ui .retry{background:#392820;color:#fff4db;min-width:80px;min-height:35px}
 #rebirth-ui .poses{gap:3px;padding:4px 6px;justify-content:center}
 #rebirth-ui .poses button{flex:1;font-size:13px;min-height:34px;color:#d4be9e}
 #rebirth-ui .poses button[aria-pressed=true]{background:#574535;color:#ffe4ad}
 #rebirth-ui .poses small{font-size:11px;color:#b29c7b;margin-right:4px;white-space:nowrap}
 #rebirth-ui .closet{min-width:0;min-height:0;display:flex;flex-direction:column;gap:9px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b39562 transparent;padding:1px}
 #rebirth-ui .wr-row{display:grid;grid-template-columns:38px repeat(3,minmax(0,1fr));align-items:stretch;gap:8px;flex:1 0 42px}
 #rebirth-ui .wr-row>span{display:flex;align-items:center;font-size:13px;color:var(--sub)}
 #rebirth-ui .wr-row button{display:flex;align-items:center;justify-content:center;gap:6px;border-color:#c8a57242;color:#efdfc3;background:#fff0c106}
 #rebirth-ui .wr-row button i{display:block;width:12px;height:12px;border-radius:50%;border:1px solid #ffefca77}
 #rebirth-ui .wr-row:first-child{padding-bottom:12px;border-bottom:1px solid var(--line);flex:1.13 0 57px}
 #rebirth-ui .wr-row:first-child button{font-family:"Songti SC",SimSun,serif;font-size:18px;letter-spacing:2px}
 #rebirth-ui .wr-row:first-child button i{width:19px;height:19px;border-radius:5px;transform:rotate(45deg);margin-right:5px}
 #rebirth-ui .wr-row button[aria-pressed=true]{background:#34534b;border-color:#e4c58c;color:#fff1cf}
 #rebirth-ui .wr-row button[aria-pressed=true]:after{content:"";position:absolute;right:4px;bottom:4px;width:4px;height:4px;border-radius:50%;background:#ffdf95}
 #rebirth-ui .wr-foot{border-top:1px solid var(--line);padding-top:13px}
 #rebirth-ui .wr-note{flex:1;min-width:0;margin:0;color:var(--sub);font-size:13px;overflow-wrap:anywhere}
 #rebirth-ui .wr-note[data-error=true]{color:#ffb994}
 #rebirth-ui .wr-monk{border-color:var(--line);min-height:42px;padding:0 12px;color:#f0d7b1}
 #rebirth-ui .wr-save{padding:0 24px;min-width:130px;min-height:44px;background:linear-gradient(#f4daa3,#dcad67);color:#39251a;font-weight:600;letter-spacing:2px}
 @media (hover:hover){#rebirth-ui button:enabled:hover{border-color:#ffe1a2;filter:brightness(1.13)}}
 @media(max-width:745px){
  #rebirth-ui .wr-row{gap:5px;grid-template-columns:29px repeat(3,minmax(0,1fr))}
  #rebirth-ui .wr-row button{font-size:13px;gap:4px}
  #rebirth-ui .wr-row button i{width:9px;height:9px}
  #rebirth-ui .wr-row:first-child button i{width:13px;height:13px}
  #rebirth-ui .poses small{display:none}
  #rebirth-ui .wr-save{min-width:104px;padding:0 12px}
  #rebirth-ui .wr-foot{gap:7px}
 }
 @media(max-width:635px),(max-height:465px){
  #rebirth-ui{--gap:10px;width:calc(100vw - 12px);max-width:780px;border-radius:14px}
  #rebirth-ui .wr-panel{gap:8px;padding:9px var(--gap);height:calc(100vh - 14px);height:min(554px,calc(100dvh - 14px))}
  #rebirth-ui .wr-head h2{font-size:20px;letter-spacing:1px}
  #rebirth-ui .wr-head{gap:8px}
  #rebirth-ui .bodies button{min-width:53px;min-height:29px;font-size:13px}
  #rebirth-ui .wr-x{width:34px;height:34px}
  #rebirth-ui .closet{gap:5px}
  #rebirth-ui .wr-row{flex-basis:35px}
  #rebirth-ui .wr-row:first-child{padding-bottom:5px;flex-basis:41px}
  #rebirth-ui .wr-row:first-child button{font-size:15px}
  #rebirth-ui .wr-foot{padding-top:7px}
  #rebirth-ui .wr-note{font-size:12px}
  #rebirth-ui .wr-monk,#rebirth-ui .wr-save{min-height:38px;font-size:13px;padding:0 9px;min-width:0;letter-spacing:1px}
  #rebirth-ui .poses{padding:3px}
  #rebirth-ui .poses button{min-height:30px;padding:0 1px;font-size:12px}
 }
 @media(max-height:465px) and (orientation:landscape){
  #rebirth-ui{width:min(780px,calc(100vw - max(12px,env(safe-area-inset-left)*2,env(safe-area-inset-right)*2)))}
  #rebirth-ui .wr-main{grid-template-columns:minmax(148px,.72fr) minmax(280px,1.28fr)}
 }
 @media(max-width:635px) and (min-height:466px),(max-width:475px){
  #rebirth-ui .wr-panel{height:calc(100vh - 14px);height:min(802px,calc(100dvh - 14px))}
  #rebirth-ui .wr-main{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,min(41dvh,310px))}
  #rebirth-ui .wr-foot{flex-wrap:wrap}
  #rebirth-ui .wr-monk:not([hidden])~.wr-save{flex:1}
  #rebirth-ui .wr-foot[data-return=true] .wr-note{flex-basis:100%}
  #rebirth-ui .poses small{display:block;margin-left:10px}
 }
 @media(max-width:635px) and (max-height:565px) and (orientation:portrait),(max-width:475px) and (max-height:565px){
  #rebirth-ui .wr-main{grid-template-rows:minmax(0,1.08fr) minmax(0,1fr)}
 }
 @media(max-width:370px),(max-width:587px) and (orientation:landscape){
  #rebirth-ui .wr-row button{font-size:12px}
  #rebirth-ui .wr-row:not(:first-child) button i{display:none}
 }
 `;
 // A quiet painted screen behind the figure, independent of the island lighting.
 const screen=`<svg aria-hidden="true" viewBox="0 0 300 360" preserveAspectRatio="xMidYMax slice">
  <circle cx="150" cy="135" r="115" fill="#fffbed" fill-opacity=".4" stroke="#be995d" stroke-opacity=".44"/>
  <circle cx="150" cy="135" r="110" fill="none" stroke="#be995d" stroke-opacity=".32"/>
  <path fill="#688279" opacity=".16" d="M0 148l20 22 14 2 24 21 9-5 24 26 33 11 18 21 47-23 23-19 9 2 32-37 14 5 33-34v150H0Z"/>
  <path fill="#506a62" opacity=".21" d="M0 197l23 13 22 24 18 8 16 15 38 14 24 4 25-18 25-12 27-1 35-24 13-1 34-28v108H0Z"/>
  <path fill="#46635d" opacity=".32" d="M0 256l21 8 22 15 44 14 21 8H0ZM300 242l-19 15-15 4-21 17-44 13-7 6h106Z"/>
  <g fill="none" stroke="#916d3e" stroke-width="1.2" stroke-linecap="round" opacity=".69">
   <path d="M44 106q8-1 11 5q0-6 7-10M66 91q5 0 8 4q2-6 8-7M59 123q4 1 7 4q1-4 6-7"/>
  </g></svg>`;
 function create(T){
  let current=null;
  function close(){current?.close();}
  function open(options){
   if(current)return false;
   const {adult,atWell,online}=options,merit=Math.max(0,Math.floor(+options.merit||0));
   let sex=adult||'man',sequence=0,avatar,renderer,scene,camera,frame=0,last=0;
   let lastWidth=0,lastHeight=0,yaw=-.13,near=false,motion='idle',bowTime=0,drag=null,returning=false,busy=false,error='',ready=false;
   const initial=Number.isInteger(options.style)&&options.style>=0&&options.style<=242?options.style:121;
   const draft={man:unpack(adult==='man'?initial:121),woman:unpack(adult==='woman'?initial:121)};
   const dialog=document.createElement('dialog'),previous=document.activeElement;
   dialog.id='rebirth-ui';
   dialog.setAttribute('aria-labelledby','wr-title');
   dialog.setAttribute('aria-modal','true');
   dialog.innerHTML=`<style>${css}</style><div class="wr-panel">
    <div class="wr-head"><h2 id="wr-title">${atWell?'古井转生':'云裳衣柜'}</h2>
      <div class="bodies" role="group" aria-label="选择化身"><button data-body="man">男身</button><button data-body="woman">女身</button></div>
      <button class="wr-x" aria-label="关闭" autofocus>×</button></div>
    <div class="wr-main">
     <div class="glass">
      <div class="mirror" tabindex="0" role="group" aria-label="试衣镜，拖动或按左右键旋转，按下 Home 回正">
       ${screen}<canvas aria-hidden="true"></canvas>
       <button class="reset-view">回正</button><button class="change-view">近看</button>
       <div class="wr-wait" role="status"><span>正在加载化身…</span><button class="retry" hidden>重试</button></div>
      </div>
      <div class="poses" role="group" aria-label="试演动作"><small>拖动旋转</small><button data-motion="idle">站立</button><button data-motion="walk">行走</button><button data-motion="pray">合掌</button><button data-motion="bow">跪拜</button></div>
     </div>
     <div class="closet">${rows.map(([key,title,...items],i)=>`<div class="wr-row" role="group" aria-label="${title}">
      <span>${title}</span>${items.map((name,j)=>`<button data-part="${key}" data-index="${j}"><i style="background:${i?palette[i][j]:'linear-gradient(90deg,'+palette[i][j]+')'}"></i>${name}</button>`).join('')}</div>`).join('')}</div>
    </div>
    <div class="wr-foot"><p class="wr-note" role="status" aria-live="polite"></p><button class="wr-monk"></button><button class="wr-save"></button></div>
   </div>`;
   const get=s=>dialog.querySelector(s),all=s=>[...dialog.querySelectorAll(s)];
   const mirror=get('.mirror'),canvas=get('canvas'),note=get('.wr-note'),save=get('.wr-save'),secondary=get('.wr-monk');
   const wait=get('.wr-wait'),retry=get('.retry'),zoom=get('.change-view'),reset=get('.reset-view');
   const slots=all('[data-part]'),bodies=all('[data-body]'),poses=all('[data-motion]');
   const guide=!atWell&&typeof options.guide==='function';
   get('.bodies').hidden=!!adult&&!atWell;
   secondary.hidden=!guide&&!(adult&&atWell);
   get('.wr-foot').dataset.return=String(!secondary.hidden);
   function release(){
    avatar?.dispose();avatar=null;ready=false;
   }
   function dispose(){
    if(current!==session)return;
    current=null;sequence++;cancelAnimationFrame(frame);release();
    if(renderer){renderer.dispose();renderer.forceContextLoss?.();renderer=null;}
    if(dialog.open)dialog.close?.();
    dialog.remove();
    if(previous?.isConnected)previous.focus?.({preventScroll:true});
    options.onClose?.();
   }
   function center(){yaw=0;}
   const session={close:dispose,reset:center};
   current=session;
   function refresh(){
    const style=encode(draft[sex]),change=sex!==adult,locked=change&&(!atWell||merit<600);
    const press=(b,value)=>b.setAttribute('aria-pressed',String(value));
    for(const b of slots){
     const {part,index}=b.dataset;
     press(b,part==='set'?style===121*Number(index):draft[sex][part]===Number(index));
    }
    for(const b of bodies)press(b,b.dataset.body===sex);
    for(const b of poses)press(b,b.dataset.motion===motion);
    for(const b of [...slots,...bodies,...poses])b.disabled=busy||returning;
    get('.wr-x').disabled=secondary.disabled=busy;
    mirror.dataset.near=String(near);zoom.textContent=near?'全身':'近看';
    reset.hidden=zoom.hidden=!ready;
    secondary.textContent=guide?'古井引路':returning?'取消':'切回小沙弥';
    save.hidden=!adult&&!atWell;
    save.disabled=busy||(!returning&&(locked||!ready||(!change&&style===initial)));
    save.textContent=busy?'保存中…':returning?'确认切回':change?'确认转生':style===initial?'已穿戴':'保存搭配';
    note.dataset.error=String(!!error);
    note.textContent=error||(returning?'切回小沙弥后，功德和僧衣都会保留。':
     !atWell&&!adult?'可先试穿。大殿前沿石路直行，过草地到古井。':
     locked?'功德 '+merit+' / 600，尚差 '+(600-merit)+' 点可转生。':
     change?'功德 '+merit+' / 600　转生不消耗功德。':
     online?'确认搭配后，同房玩家也能看见。':'搭配保存在本机。');
   }
   function fail(message){
    cancelAnimationFrame(frame);frame=0;release();canvas.hidden=true;
    wait.hidden=false;get('.wr-wait span').textContent=message;retry.hidden=false;refresh();
   }
   function paint(now){
    if(current!==session||!avatar)return;
    frame=requestAnimationFrame(paint);
    if(document.hidden||now-last<1000/30)return;
    const w=mirror.clientWidth,h=mirror.clientHeight;
    if(!w||!h)return;
    try{
     if(lastWidth!==w||lastHeight!==h){
      lastWidth=w;lastHeight=h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(420000/(w*h))));
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
     }
     const dt=Math.min(.09,(now-last)/1000);last=now;
     const size=avatar.root.scale.x,height=avatar.stature??(sex==='woman'?1.68:1.8)*size;
     const visible=near?Math.max(.63,.42/camera.aspect)*size:Math.max(height/.802,(motion==='bow'?1.26:.94)*size/camera.aspect);
     const focus=near?height-.14*size:height*.507;
     camera.position.set(0,focus+(near?.015:.075)*size,visible/(2*Math.tan(camera.fov*Math.PI/360)));
     camera.lookAt(0,focus,0);
     avatar.root.rotation.y=yaw;
     if(motion==='bow'){
      // Use the same kneel, bow and rise phases as the temple mat.
      bowTime=(bowTime+dt)%6.4;
      avatar.update(dt,'pray',0,{progress:bowTime/6.4});
     }else avatar.update(dt,motion,motion==='walk'?2.15:0);
     renderer.render(scene,camera);
     if(!ready){ready=true;wait.hidden=true;canvas.hidden=false;refresh();}
    }catch{fail('试衣镜暂时不可用');}
   }
   async function load(next){
    const tag=++sequence;
    cancelAnimationFrame(frame);frame=0;release();sex=next;bowTime=0;
    error='';returning=false;wait.hidden=false;retry.hidden=true;canvas.hidden=true;
    get('.wr-wait span').textContent='正在加载化身…';refresh();
    try{
     const actor=await options.load(sex);
     if(tag!==sequence){actor?.dispose();return;}
     if(!actor)throw new Error('No actor');
     avatar=actor;
     if(!renderer){
      renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setClearColor(0,0);
      scene=new T.Scene();camera=new T.PerspectiveCamera(29,1,.04,15);
      const key=new T.DirectionalLight(0xffefd7,2.1),rim=new T.DirectionalLight(0xffe6bc,1.12);
      key.position.set(-3,4,4);rim.position.set(2,2,-3);
      scene.add(new T.HemisphereLight(0xfff8ec,0xc0c7c3,1.92),key,rim);
     }
     avatar.dress.apply(draft[sex]);scene.add(avatar.root);
     last=0;frame=requestAnimationFrame(paint);
    }catch{if(tag===sequence)fail('化身加载失败');}
   }
   for(const b of bodies)b.onclick=()=>{if(b.dataset.body!==sex)load(b.dataset.body);};
   for(const b of slots)b.onclick=()=>{
    const {part,index}=b.dataset;
    if(part==='set')draft[sex]=unpack(121*Number(index));else draft[sex][part]=Number(index);
    near=part==='hair'||part==='makeup';
    if(near){center();motion='idle';}
    error='';refresh();
    try{avatar?.dress.apply(draft[sex]);}catch{fail('试穿失败');}
   };
   for(const b of poses)b.onclick=()=>{motion=b.dataset.motion;bowTime=0;near=false;refresh();};
   secondary.onclick=()=>{
    if(guide){dispose();options.guide();return;}
    error='';returning=!returning;refresh();
   };
   save.onclick=async()=>{
    if(save.disabled||busy)return;
    const picked=returning?'':sex,style=returning?0:encode(draft[sex]);
    busy=true;error='';refresh();
    let ok=false;
    try{ok=await options.save(picked,style);}catch{}
    if(current!==session)return;
    if(ok){dispose();return;}
    busy=false;error=picked===adult?'搭配未保存，请稍后重试。':'未能切换，请在井边站稳后重试。';refresh();
   };
   function dismiss(){if(!busy)dispose();}
   dialog.oncancel=e=>{e.preventDefault();dismiss();};
   dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();dismiss();}
    if(e.target!==mirror)return;
    if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){
     e.preventDefault();
     if(e.key==='Home')center();else yaw+=(e.key==='ArrowRight'?1:-1)*Math.PI/8;
    }
   };
   get('.wr-x').onclick=dismiss;
   retry.onclick=()=>load(sex);
   zoom.onclick=()=>{near=!near;if(near)motion='idle';refresh();};
   reset.onclick=center;
   mirror.onpointerdown=e=>{
    if(e.button!==0||!ready||e.target!==mirror)return;
    drag={id:e.pointerId,x:e.clientX};mirror.setPointerCapture(e.pointerId);
   };
   mirror.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    yaw+=(e.clientX-drag.x)*.019;drag.x=e.clientX;
   };
   mirror.onpointerup=mirror.onpointercancel=mirror.onlostpointercapture=()=>{drag=null;};
   canvas.addEventListener('webglcontextlost',e=>{
    if(current!==session)return;
    e.preventDefault();sequence++;lastWidth=lastHeight=0;fail('试衣镜已暂停');
   });
   canvas.addEventListener('webglcontextrestored',()=>{
    if(current===session)load(sex);
   });
   (document.fullscreenElement||document.body).append(dialog);
   if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
   load(sex);return true;
  }
  return {open,close,isOpen:()=>!!current,reset:()=>current?.reset()};
 }
 window.TempleRebirthUI={create};
})();
;
/* Rigged models from Grab3D, CC0, characters/man-base-character and woman-base-character.
   The well changes the visible actor only. The original controller continues
   to own position, activities, merit, movement acknowledgements and mounts. */
(function(){
 'use strict';
 const forms=['','man','woman'],soloKey='quiet-temple-well-body-v1';
 const valid=n=>Number.isInteger(n)&&n>=0&&n<=242;
 const unpack=n=>({top:n%3,bottom:Math.floor(n/3)%3,shoes:Math.floor(n/9)%3,hair:Math.floor(n/27)%3,makeup:Math.floor(n/81)%3});
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function create(T,{world,player,camera,network,merit,solo=false,ready,lock,notify,bell}){
  const models=new Map(),templates=window.TempleRebirthAvatar;
  const ui=window.TempleRebirthUI.create(T);
  const local={actor:player,sex:'',style:0};
  const pos=player.root.position;
  const distance=()=>Math.hypot(pos.x,pos.z-118);
  const near=()=>distance()<=3.25;
  const localName='云裳衣柜';
  // The familiar wardrobe shortcut follows the current form. The full
  // profile still offers the original monk wardrobe at any time.
  document.addEventListener?.('click',event=>{
   if(local.sex&&event.target.closest?.('.wardrobe-shortcut')){
    event.preventDefault();event.stopPropagation();open();
   }
  },true);
  let pending=false,serverProfile=null,button=null,marker=null,nextHint=0,showHint=false;
  const hold=e=>{if(local.fx){e.preventDefault();e.stopImmediatePropagation();}};
  for(const name of ['pointerdown','click','touchstart','keydown'])window.addEventListener?.(name,hold,{capture:true,passive:false});
  async function load(sex){
   if(!sex||!forms.includes(sex))throw Error('Unknown adult');
   if(!models.has(sex)){
    const request=window.TempleGLB.load('assets/temple-'+sex+'-118.glb').catch(e=>{models.delete(sex);throw e;});
    models.set(sex,request);
   }
   const source=await models.get(sex),avatar=templates.spawn(T,source,sex);
   try{avatar.dress=window.TempleDress.create(T,avatar,sex);}
   catch(e){avatar.dispose();throw e;}
   const release=avatar.dispose;
   let disposed=false;
   avatar.dispose=()=>{if(disposed)return;disposed=true;avatar.dress.dispose();release();};
   return avatar;
  }
  function finish(state){
   const fx=state.fx;
   if(!fx)return;
   fx.model.dispose();state.fx=null;
   if(state.avatar){state.avatar.root.position.set(0,0,0);state.avatar.root.rotation.set(0,0,0);}
   state.bridge?.setHidden(false);
   if(state===local){lock(false);notify('已化身，随时可在菜单里换装');}
  }
  function remove(r){
   const state=r.bodyState;
   if(!state)return;
   state.dead=true;finish(state);
   state.bridge?.dispose();state.avatar?.dispose();r.bodyState=null;
  }
  function change(state,sex,style,avatar){
   if(state.fx)finish(state);
   if(sex){
    avatar.dress.apply(unpack(style));
    state.bridge??=window.TempleBodyBridge.create(T,state.actor);
    state.bridge.use(avatar);
   }else{
    state.bridge?.dispose();state.bridge=null;
   }
   if(state.avatar!==avatar)state.avatar?.dispose();
   state.wasMonk=!state.sex;state.avatar=avatar;state.sex=sex;state.style=style;
  }
  function sync(state,sex,style,now){
   if(!forms.includes(sex))return;
   if(!valid(style))style=0;
   state.desired=sex;state.choice=style;
   if(sex===state.sex){
    if(style!==state.style){state.style=style;state.avatar?.dress.apply(unpack(style));}
    return;
   }
   if(!sex){change(state,'',0,null);return;}
   if(state.loading||now<(state.retry||0))return;
   state.loading=true;
   load(sex).then(a=>{
    if(state.dead||state.desired!==sex){a.dispose();return;}
    change(state,sex,state.choice,a);
   }).catch(()=>{
    state.retry=performance.now()+8000;
    if(state===local)notify('化身模型加载中断，将自动重试');
   }).finally(()=>{state.loading=false;});
  }
  function profile(p){
   if(!p||!forms.includes(p.adult))return;
   serverProfile={adult:p.adult,adultStyle:valid(p.adultStyle)?p.adultStyle:0};
   if(!pending)sync(local,serverProfile.adult,serverProfile.adultStyle,performance.now());
  }
  if(solo){try{profile(JSON.parse(localStorage.getItem(soloKey)));}catch{}}
  function begin(state,root,start){
   // Walk out tangentially to the rim. Animate in the actor's local space
   // so the server and collisions never see a fictional step through the well.
   const p=root.position,a=Math.atan2(p.x,p.z-118)+Math.PI*.5;
   const model=window.TempleRebirthRitual.create(T,world.scene);
   state.bridge.setHidden(true,state.wasMonk);
   model.play(p.x-.71*Math.sin(a),p.y,p.z-.71*Math.cos(a),a);
   state.fx={model,start,angle:a,position:p.clone(),chime:false};
   if(state===local){lock(true);bell();}
  }
  function animate(state,root,dt,now){
   const fx=state.fx;
   if(!fx){state.bridge?.update(dt);return;}
   const age=Math.max(0,(now-fx.start)/1000);
   if(age>=5.85||fx.position.distanceToSquared(root.position)>1){
    finish(state);state.bridge?.update(dt);return;
   }
   fx.model.update(age);state.bridge.setHidden(age<2.85,state.wasMonk&&age<1);
   const body=state.avatar.root;
   const offset=.71*(clamp((age-4.39)/.56)-1);
   const a=turn(fx.angle-root.rotation.y);
   body.position.set(offset*Math.sin(a),0,offset*Math.cos(a));
   body.rotation.y=a*(1-ease((age-5.0)/.84));
   state.avatar.update(dt,age>=4.37&&age<4.96?'walk':'idle',1.28);
   if(state===local&&age>=3.2&&!fx.chime){fx.chime=true;bell();}
  }
  async function save(sex,style){
   if(pending||!forms.includes(sex)||!valid(style))return false;
   const transform=sex!==local.sex;
   if(transform&&(!near()||(sex&&merit()<600)))return false;
   if(!solo&&(!network()?.status.connected||network()?.status.rebirthProtocol!==1)){
    notify('房间正在重连，请稍后保存');return false;
   }
   pending=true;
   let fresh=null;
   try{
    if(sex&&transform)fresh=await load(sex);
    if(solo){
     localStorage.setItem(soloKey,JSON.stringify({adult:sex,adultStyle:style}));
    }else if(!await network().rebirth(sex,style))return false;
    serverProfile={adult:sex,adultStyle:style};
    local.desired=sex;local.choice=style;
    if(transform){
     change(local,sex,style,fresh);fresh=null;
     if(sex){
      if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)notify('化身已保存');
      else begin(local,player.root,performance.now());
     }else notify('已恢复小沙弥，原有法衣已保留');
    }else{local.avatar?.dress.apply(unpack(style));local.style=style;notify('已换上新装');}
    return true;
   }catch(e){notify('换装未完成，请稍后重试');return false;}
   finally{
    fresh?.dispose();pending=false;
    if(serverProfile)profile(serverProfile);
   }
  }
  function open(){
   if(ui.isOpen()||local.fx||pending)return;
   if(!ready()){notify('请先停下当前动作，再打开衣柜');return;}
   document.getElementById('temple-menu')?.removeAttribute('open');
   document.dispatchEvent(new Event('temple-ui-open'));
   lock(true);
   ui.open({atWell:near(),adult:local.sex,style:local.style,merit:merit(),online:!solo,load,save,
    guide(){showHint=true;nextHint=0;},onClose(){if(!local.fx)lock(false);}});
  }
  // Always keep the existing on-screen controls for touch players.
  const host=document.getElementById('game');
  function direct(id,title,css){
   const b=document.createElement('button');b.type='button';b.id=id;b.textContent=title;
   b.style.cssText='position:absolute;z-index:28;pointer-events:auto;font:600 14px/1.45 serif;letter-spacing:.08em;cursor:pointer;background:linear-gradient(#28524a,#103a32);color:#fff0c8;border:1px solid #deb96d;border-radius:22px;padding:8px 14px;box-shadow:0 3px 14px #0003,inset 0 0 0 3px #153d36;'+css;
   b.hidden=true;b.addEventListener('click',open);host.appendChild(b);return b;
  }
  const entry=direct('well-entry','古井转生','bottom:28%;left:50%;transform:translateX(-50%);white-space:nowrap');
  const gear=direct('well-wardrobe','衣装','top:31%;right:max(12px,env(safe-area-inset-right))');
  function menu(){
   if(button?.isConnected)return;
   const slot=document.querySelector('#temple-menu .clean-menu-utility')||document.querySelector('#temple-menu > div');
   if(!slot)return;
   button=document.createElement('button');button.id='well-closet-menu';button.type='button';button.textContent=localName;
   button.style.cssText='color:#ffdc91;background:#3e3426;border:1px solid #a68a57;border-radius:6px;justify-content:center;cursor:pointer;padding:7px';
   button.addEventListener('click',open);slot.prepend(button);
  }
  const direction=new T.Vector3();
  function guide(now,enabled){
   if(now<nextHint)return;
   nextHint=now+120;menu();
   const available=enabled&&!pending&&!local.fx&&!ui.isOpen()&&ready()&&!document.getElementById('temple-menu')?.open;
   entry.hidden=!(available&&near());
   gear.hidden=!(available&&local.sex&&!near());
   if(near())showHint=false;
   if(!showHint||!enabled){if(marker)marker.hidden=true;return;}
   if(!marker){
    marker=document.createElement('button');marker.type='button';marker.title='停止古井引路';
    marker.style.cssText='position:absolute;top:21%;left:50%;transform:translateX(-50%);pointer-events:auto;color:#ffe9b7;background:#241d16db;border:1px solid #c6a06688;padding:7px 15px;border-radius:24px;z-index:16;font:14px serif;cursor:pointer';
    marker.innerHTML='<b style="display:inline-block;margin-right:8px">↑</b><span></span>　×';
    marker.onclick=()=>{showHint=false;marker.hidden=true;};
    document.getElementById('game').appendChild(marker);
   }
   camera.getWorldDirection(direction);
   const a=Math.atan2(-pos.x,pos.z-118)-Math.atan2(direction.x,-direction.z);
   marker.firstChild.style.transform='rotate('+a+'rad)';
   marker.querySelector('span').textContent='古井 · '+Math.ceil(distance())+' 米';
   marker.hidden=false;
  }
  function update(dt,now,enabled){
   if(!pending&&serverProfile&&local.sex!==serverProfile.adult)sync(local,serverProfile.adult,serverProfile.adultStyle,now);
   animate(local,player.root,dt,now);guide(now,enabled);
  }
  function cameraView(){
   if(!local.fx)return false;
   const f=local.fx,t=(performance.now()-f.start)/1000;
   const angle=f.angle-.34+.17*Math.sin(Math.PI*t/5.85);
   const d=(4.12-.54*ease((t-3.8)/1.85))*Math.max(1,.64/camera.aspect);
   camera.position.set(pos.x+Math.sin(angle)*d,pos.y+1.6,pos.z+Math.cos(angle)*d);
   camera.lookAt(pos.x-.34*Math.sin(f.angle),pos.y+1.03,pos.z-.34*Math.cos(f.angle));camera.updateMatrixWorld();
   return true;
  }
  function peer(r,p,serverTime){
   if(!r||!p)return;
   if(forms.includes(p.adult))r.adult=p.adult;
   if(valid(p.adultStyle))r.adultStyle=p.adultStyle;
   if(r.appearance){r.appearance.adult=r.adult;r.appearance.adultStyle=r.adultStyle;}
   if(p.rebirth&&p.rebirth!==r.lastBirth){
    r.lastBirth=p.rebirth;
    r.birthTime=performance.now()-Math.max(0,(serverTime||Date.now())-p.rebirth);
   }
  }
  function drawPeer(r,dt,now){
   const actor=r.detail||r.actor;
   if(!actor)return;
   const root=r.anchor||actor.root;
   if(r.bodyState&&r.bodyState.actor!==actor)remove(r);
   if(!r.adult){r.birthTime=null;if(r.bodyState)remove(r);return;}
   const d=camera.position.distanceToSquared(root.position);
   if(!root.visible||d>75*75){if(r.bodyState?.fx)finish(r.bodyState);return;}
   const state=r.bodyState??={actor,sex:'',style:0};
   if(state.avatar&&!state.poseReady){r.nextPoseAt=0;state.poseReady=true;}
   sync(state,r.adult,r.adultStyle,now);
   if(!state.avatar)return;
   if(!r.ride&&r.birthTime!=null&&now-r.birthTime<5800&&d<38*38&&r.action==='idle'&&
       Math.hypot(root.position.x,root.position.z-118)<3.35&&state.sex===r.adult){
    begin(state,root,r.birthTime);r.birthTime=null;
   }
   if(state.fx&&(r.ride||r.action!=='idle'))finish(state);
   state.elapsed=(state.elapsed||0)+dt;
   if(d<18*18||state.fx||now>=(state.tick||0)){
    animate(state,root,Math.min(.2,state.elapsed),now);
    state.elapsed=0;state.tick=now+(d<32*32?50:115);
   }
  }
  return {near,open,profile,update,peer,remove,drawPeer,cameraView,
   get active(){return !!local.fx;},get busy(){return !!local.fx||ui.isOpen()||pending;},
   get state(){return {adult:local.sex,style:local.style,ritual:!!local.fx,open:ui.isOpen(),near:near()};}};
 }
 window.TempleRebirth={create,unpack};
})();
;
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = (key,args) => window.TempleI18n?.t(key,args) ?? key;
  const fatal = message => { $('fatal').hidden = false; $('fatal').textContent = message; };
  try {
    if (!window.THREE || !window.TempleWorld || !window.TempleActors) throw new Error(t('场景文件不完整，请完整解压后再打开 index.html。'));
    const T = window.THREE;
    const gpuBudget=window.TemplePerformance.createBudget({coarse:matchMedia('(pointer: coarse)').matches,memory:navigator.deviceMemory||0,cores:navigator.hardwareConcurrency||0});
    const gate=window.TempleGate;
    // Loading may span a screen lock after the welcome screen created GL.
    const canvas=gate?.canvas;
    const initialGL=!gate?.software&&canvas?.getContext('webgl2');
    const reuse=initialGL&&!initialGL.isContextLost?.();
    const renderer = gate?.software ? window.PalaceSoftware.create(T,canvas) : new T.WebGLRenderer({ ...(reuse?{canvas}:{}), antialias: gpuBudget.level!==2, powerPreference: 'high-performance' });
    if(canvas&&!reuse&&!gate?.software)gate.canvas=renderer.domElement;
    const scheduleShadows=window.TemplePerformance.createShadowClock();
    let detailScale=gpuBudget.settings.scale;
    const surface=window.TemplePerformance.createSurface(renderer,gate,{
      suspend(){
        keys.clear();releaseLook();
        document.dispatchEvent(new Event('temple:render-suspended'));
      },
      restore(){
        setRenderBudget();refineShadows();resumeDrawing();
      }
    });
    function setRenderBudget(){
      surface.refresh();
      renderer.shadowMap.enabled=!gate?.software&&surface.pressure<2&&(!!gate?.hd||(gpuBudget.settings.shadows&&!gate?.eco));
      renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
    }
    function effectsLevel(){return gate?.eco ? .45 : gate?.hd ? 1 : gpuBudget.settings.effects;}
    function refineShadows(){
      for(const light of [...world.lights,...world.scene.children]){
        if(!light.isDirectionalLight||!(light.userData?.hallShadow||(light.layers.mask===2&&!light.userData?.weatherManaged)))continue;
        const shadow=light.shadow,edge=gate?.hd&&!surface.pressure?2048:1024;
        if(shadow.mapSize.x===edge)continue;
        shadow.mapSize.set(edge,edge);
        shadow.map?.setSize(edge,edge);
        if(shadow.map)shadow.map.viewport.set(0,0,edge,edge);
        shadow.needsUpdate=true;
      }
    }
    addEventListener('temple:power',()=>{
      surface.manualQuality();setRenderBudget();refineShadows();ambience?.setQuality(effectsLevel());
      world.landscape?.setQuality?.(gate?.eco?'eco':gate?.hd?'hd':'normal');
    });
    setRenderBudget();
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    $('viewport').appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', t('佛堂三维画面'));
    // Request the dressed player before scenery saturates the mobile download queue.
    void window.TempleWardrobe?.load?.(T,'lotus')?.catch(()=>{});
    const world = TempleWorld.create(T);
    const replacementStatue=window.TempleStatue?.create(T,world)||null;
    const exterior=window.TempleExterior?.create(T,world)||null;
    const caisson=window.TempleCeiling?.create(T,world)||null;
    world.architecture.caisson=caisson;
    world.architecture.millwork=window.TempleEnvironment?.interior(T,world)||null;
    world.architecture.forecourt=window.TempleEnvironment?.forecourt(T,world)||null;
    const artState=world.architecture.state;
    artState.ceiling=caisson?.state??null;
    caisson?.ready.then(()=>{$('game').dataset.caisson=caisson.state.plaqueLoaded?'ready':'model';})
      .catch(()=>{$('game').dataset.caisson='model';});
    world.architecture.loadSurfaces?.().then(results=>{artState.surfaceFinishes=results.filter(Boolean).length;});
    const decorCoreReady=Promise.all([world.roofReady,exterior?.ready,replacementStatue?.ready,replacementStatue?.guanyinReady,replacementStatue?.leftStatueReady]);
    const uploadedProps=window.TempleUploadedProps?.create(T,world,Promise.all([exterior?.ready,replacementStatue?.ready]))||null;
    const ambience=window.TempleAmbience?.create(T,world,exterior)||null;
    if(gate?.hd)refineShadows();
    ambience?.setQuality(effectsLevel());
    const navigation=window.TempleNavigation;
    const voyage=window.TempleVoyage.create(T,world,navigation,ambience);
    const companions=window.TempleIslandCompanions.create(T,world,navigation);
    const herd=window.TempleHerd.create(T,world,navigation);herd.attach(companions);
    const pets=window.TemplePets.create(T,world,navigation,companions.canOccupy);
    window.TemplePets.mountControls(pets,document.querySelector('.top-actions'),greetCompanion,callCrane);
    const layout=navigation.templeSceneLayout;
    // The original rear console belongs to the elevated library, not the main hall.
    const updateLibraryFigure=(()=>{
      const arch=world.architecture,tbl=layout.design?.furniture?.find(f=>f.id==='scripture-rear-console');
      if(!arch?.state||!tbl||arch.state.scriptureFigure?.ready)return ()=>{};
      const state={ready:false,error:null};
      arch.state.scriptureFigure=state;
      const [x,,z]=tbl.position,deck=layout.library.y+tbl.size[1]-.0005;
      let retryAt=0,busy=false,anchor;
      return (p,visible,playing)=>{
        if(state.ready||busy||(!visible&&(!playing||(p.x-x)**2+(p.z-z)**2>24*24))||performance.now()<retryAt||!window.TempleGLB?.load)return;
        const root=world.scene.getObjectByName('藏经阁')||world.scene.getObjectByName('Scripture centre thangka')?.parent;
        if(!root){state.error='Library not mounted';retryAt=performance.now()+4000;return}
        if(root.getObjectByName('Scripture user emoji throne')){state.ready=true;return}
        busy=true;
        arch.libraryFigureReady=Promise.resolve().then(()=>window.TempleGLB.load('assets/scripture-emoji-throne.glb.gz')).then(asset=>{
          const model=asset.scene,box=new T.Box3().setFromObject(model),height=box.max.y-box.min.y;
          if(!(height>.8&&height<1.2))throw Error('Unexpected throne scale');
          const s=.90/height;
          model.scale.setScalar(s);
          model.position.set(-(box.min.x+box.max.x)*s/2,-box.min.y*s,-(box.min.z+box.max.z)*s/2);
          anchor=new T.Group();anchor.name='Scripture user emoji throne';
          anchor.position.copy(root.worldToLocal(new T.Vector3(x,deck-.0011,z)));
          root.add(anchor);anchor.add(model);anchor.updateWorldMatrix(true,true);
          const bounds=new T.Box3().setFromObject(anchor),{min,max}=bounds;
          if(!(Math.abs(min.y-deck)<.004&&max.y<layout.library.y+1.8&&min.z>z-tbl.size[2]/2+.025&&max.z<z+tbl.size[2]/2-.025&&min.x>x-.24&&max.x<x+.24))
            throw Error('Throne outside display console');
          model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});
          world.cameraObstacles?.push({x,y:deck+.45,z,hx:.24,hy:.47,hz:.23,label:'Library user throne silhouette'});
          Object.assign(state,{ready:true,error:null,min:min.toArray(),max:max.toArray(),deck});return model;
        }).catch(e=>{anchor?.removeFromParent();state.error=String(e.message||e);retryAt=performance.now()+15000;return null}).finally(()=>{busy=false});
      };
    })();

    const newRoomLabels={
      'zh-CN':['文昌帝君殿','到门边向小和尚求签','山海行馆','靠近家具即可使用'],
      'zh-TW':['文昌帝君殿','到門邊向小和尚求籤','山海行館','靠近家具即可使用'],
      en:['Wenchang Hall','Ask the young monk by the door for a fortune stick.','Hilltop villa','Approach the furnishings to use them.'],
      ja:['文昌帝君殿','入口の小僧さんにおみくじを頼めます。','山海の別邸','家具に近づくと使えます。'],
      ko:['문창제군전','문 옆의 동자승에게 점괘를 청하세요.','산해 별장','가구에 다가가면 사용할 수 있어요.']
    };
    const scriptureBounds=layout.library.bounds;
    const garden=window.TempleIslandGarden?.create(T,world,exterior,navigation)||null;
    const stoneChessProps=window.TempleStoneChessWorld?.create(T,world,uploadedProps?.treeReady||Promise.resolve())||null;
    const groundHeight=(x,z)=>navigation.templeGroundHeight(x,z)+world.prayerMatLift(x,z);
    const camera = new T.PerspectiveCamera(layout.camera.fov??65, innerWidth>=2&&innerHeight>=2?innerWidth/innerHeight:1, .1, 1200);
    camera.layers.enable(1);
    const audio = window.TempleAudio ? new TempleAudio() : null;
    if (gate) gate.hallAudio = audio;
    const audioEnvironment={position:null,indoors:false,active:false,weather:'clear'};
    const names = ['明和', '行愿', '静初', '觉安', '慧宁', '清远', '善然', '圆心', '安之', '知朴', '念初', '澄心'];
    const robes = ['#a1aaa4', '#8e9f9d', '#a4a29a', '#8e969e', '#a7ada1'];
    const sashes = ['#d7bc70', '#c6ae65', '#ddc985', '#cdb77d'];
    const skins = ['#dba77c', '#d1a17b', '#e3b68a', '#c7956e'];
    const randomItem = items => items[Math.floor(Math.random() * items.length)];
    const identity = { name: randomItem(names), robe: randomItem(robes), sash: randomItem(sashes), skin: randomItem(skins) };
    const player = TempleActors.create(T, identity);
    navigation.petFurniture=stoneChessProps;
    const care=window.TempleCare.create(T,world,navigation,player,pets,companions,toast);
    player.root.position.set(layout.spawn.x,groundHeight(layout.spawn.x,layout.spawn.z),layout.spawn.z); player.root.rotation.y=layout.spawn.yaw;
    world.scene.add(player.root);
    const courtyardWell = new T.Group();
    courtyardWell.name = '一念古井';
    courtyardWell.position.set(0, groundHeight(0, 118), 118);
    window.createTempleWellArt(T, courtyardWell);
    world.scene.add(courtyardWell);
    $('identity').textContent = t('identity',{name:identity.name});
    const npcs=world.mats.filter(mat=>mat.npc).map((mat,i)=>{
      const actor=TempleActors.create(T,{robe:robes[i%robes.length],sash:sashes[i%sashes.length],skin:skins[i%skins.length]});
      actor.root.name='Worshipper '+(i+1);
      actor.root.position.set(mat.x,groundHeight(mat.x,mat.z),mat.z);
      actor.root.rotation.y=Math.PI;
      const phase=(i*4.83)%12.5;
      world.scene.add(actor.root);
      return {...actor,mat,phase};
    });
    const playerRing = new T.Mesh(new T.RingGeometry(.39, .415, 36), new T.MeshBasicMaterial({ color: '#c8db9b', transparent: true, opacity: .55, depthWrite: false }));
    playerRing.rotation.x = -Math.PI / 2; playerRing.position.y = player.root.position.y+.017; world.scene.add(playerRing);
    const targetRing = new T.Mesh(new T.RingGeometry(.60, .625, 48), new T.MeshBasicMaterial({ color: '#e8c985', transparent: true, opacity: .65, depthWrite: false }));
    targetRing.rotation.x = -Math.PI / 2; targetRing.position.y = (world.floorY??0)+.15; world.scene.add(targetRing);
    const keys = new Set();
    const PRAYER_DURATION = 6.4;
    const PRAYER_ALIGN_DURATION = .64;
    let started = false, paused = true, entryPending = false, prayer = null, nearest = null, isMoving = false;
    let decorCoreLoaded=false;
    let clock = 0, lastTime = performance.now(), footsteps = 0, muted = gate?.muted??false, toastUntil = 0;
    let yaw = 0, pitch = layout.camera.pitch??.08, distance = layout.camera.distance, dragging = null;
    let speech = null, audioStarted = false, pageVisible = !document.hidden;
    let profilePanel=null, profileOpen=false, latestProfile=null,roomActivities=null,motion=null,shengbei=null,chess=null;
    const flight=window.TempleFlight.create(T,{world,nav:navigation,player,pets,companions,voyage,host:$('game'),keys,toast,
      commitLanding:target=>!onlineMode ? true : network?.status.craneLandingProtocol===1 && (network.landCrane?.(target)??false),
      onEnd(){if(network?.status.flightProtocol===1)network.sendFlight?.(null);playerRing.visible=true;isMoving=false;releaseLook();nextPromptUpdate=0;}});
    const motorcycle=window.TempleVehicles.create(T,{scene:world.scene,nav:navigation,player,blocked,toast,
      legacyScale:true,turn:delta=>{yaw+=delta},canSound:()=>!muted&&pageVisible&&started&&!paused,audio:()=>audio,load:path=>window.TempleGLB.load(path),
      maxSpeed:()=>onlineMode?4.84:8.25,onMode(active,heading,kind){
      keys.clear();releaseLook();motion?.reset();isMoving=false;
      if(active){if(villa.approaching)villa.cancelApproach();setOverview(0);yaw=heading-Math.PI+(kind==='palanquin'?.62:0);pitch=kind==='palanquin'?.28:.13;playerRing.visible=targetRing.visible=false;}
      else playerRing.visible=true;
      nextPromptUpdate=0;
    }});
    if(gate){gate.vehicleLocation=motorcycle.location;gate.atVehicle=motorcycle.atLocation;}
    window.TempleTerrace.create(T,world,navigation);
    const wenchang=window.TempleWenchang.create(T,world,navigation);
    const hallMusic=window.TempleHallMusic.create(audio,navigation);
    const villa=window.TempleVilla.create(T,world,navigation,{
      host:$('game'),notify:toast,motion:kind=>motion?.request(kind,true),
      findPath:(from,to)=>findPath(from,to),canMove:(x,z)=>!blocked(x,z),
      isAwaitingMovementAck:awaitingMovementAck,
      occupied:s=>{for(const r of remotes.values())if(r.action==="sit"&&villa.diningAt(r.target)===s)return true;return false;},
      onApproachStart:()=>{keys.clear();releaseLook();setOverview(0);}
    });
    const initialView=new URLSearchParams(location.search).get('view');
    const pavilionCeilings=world.architecture.pavilionCeilings;
    const indoorViews=new Map([['ceiling',caisson],['wealth-ceiling',pavilionCeilings.tea],['scripture-ceiling',pavilionCeilings.scripture]]);
    const initialCeiling=indoorViews.get(initialView);
    let viewedCeiling=initialCeiling??caisson;
    let overview=initialCeiling?4:initialView==='elephants'?5:initialView==='meadow'?6:ambience?.coastalLookout&&initialView==='coast'?3:0,suppressSceneClick=false;
    let reviewCamera=null;
    if(location.hostname==='127.0.0.1'&&location.port==='8782'){
      window.templeReviewCamera=(position,target)=>{reviewCamera=position?{position,target}:null;};
      // Read-only geometry probe for diagnosing visible seams in the QA preview.
      window.templeReviewPick=(u,v)=>{const ray=new T.Raycaster(),meshes=[];ray.layers.enable(1);ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),camera);world.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});return ray.intersectObjects(meshes,false).filter(h=>!h.object.userData.templeInteriorClip?.contains(h.point.x,h.point.y,h.point.z)).slice(0,8).map(h=>{const m=Array.isArray(h.object.material)?h.object.material[h.face.materialIndex]:h.object.material;return{name:h.object.name,parent:h.object.parent?.name,point:h.point.toArray(),distance:h.distance,normal:h.face.normal.toArray(),colour:m?.color?.getHexString(),instance:h.instanceId??null};});};
    }
    function releaseLook(){if(document.pointerLockElement===renderer.domElement)document.exitPointerLock?.();dragging=null;}
    const overviewButton=document.createElement('button');overviewButton.className='icon-button';overviewButton.id='temple-overview';
    const ceilingButton=caisson?document.createElement('button'):null;
    const ceilingExit=caisson?document.createElement('button'):null;
    if(ceilingButton){
      ceilingButton.className='icon-button';ceilingButton.id='ceiling-view';ceilingButton.textContent='◇';
      ceilingExit.type='button';ceilingExit.id='ceiling-exit';
      function toggleCeiling(){
        if(overview!==4)viewedCeiling=pavilionCeilings[navigation.templeIndoorArea(player.root.position.x,player.root.position.z)]??caisson;
        setOverview(overview===4?0:4);keys.clear();releaseLook();$('temple-menu')?.removeAttribute('open');
        (overview===4?ceilingExit:$('temple-menu')?.querySelector('summary'))?.focus({preventScroll:true});
      }
      ceilingButton.addEventListener('click',toggleCeiling);
      ceilingExit.addEventListener('click',toggleCeiling);
      $('game').append(ceilingExit);
      document.querySelector('.top-actions').prepend(ceilingButton);
    }
    function refreshViewButton(){
      const coast=overview===3;
      overviewButton.textContent=coast?'≋':'⌂';
      overviewButton.title=t(coast?'exterior.coastView':'exterior.overview');
      overviewButton.setAttribute('aria-label',overviewButton.title);
      if(ceilingButton){
        ceilingButton.title=t(overview===4?'ceiling.return':'ceiling.look');
        ceilingButton.setAttribute('aria-label',ceilingButton.title);
        ceilingButton.setAttribute('aria-pressed',String(overview===4));
        ceilingExit.textContent=t('ceiling.return');
      }
      $('game').dataset.view=['player','temple','island','coast','ceiling','elephants','meadow'][overview];
    }
    let snapAfterVisit=false;
    function setOverview(value){if(overview>=5&&value<5)snapAfterVisit=true;overview=value;refreshViewButton();}
    window.TempleHerd.viewer($('game'),show=>{
      if(!started||paused||flight.active||chess?.isBusy||care.active)return;
      releaseLook();keys.clear();setOverview(show?5:0);
    });
    refreshViewButton();document.querySelector('.top-actions').prepend(overviewButton);
    overviewButton.addEventListener('click',()=>{setOverview(overview===4?0:(overview+1)%(ambience?.coastalLookout?4:3));keys.clear();dragging=null;});
    const SAVE_KEY = window.TEMPLE_CONFIG?.multiplayer ? 'quiet-temple-rooms-v1' : 'quiet-temple-v1';
    let saveAvailable = true;
    let stats = { merit: 0, count: 0, incense: 0, practice: 0, offerings: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (saved && Number.isSafeInteger(saved.count) && saved.count >= 0 && saved.count < 1000000) {
        const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0;
        stats={count:saved.count,practice:safe(saved.practice),offerings:safe(saved.offerings),merit:saved.count*10+safe(saved.practice)*8+safe(saved.offerings)*5,incense:saved.count+safe(saved.offerings)};
      }
    } catch (_) { saveAvailable = false; }
    function updateStats() { $('merit').textContent = stats.merit; $('worship-count').textContent = stats.count; $('incense').textContent = stats.incense; if(latestProfile)profilePanel?.update(latestProfile,stats,identity); }
    function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(stats)); } catch (_) { saveAvailable = false; } }
    function toast(text, duration = 3.1) { $('toast').textContent = t(text); $('toast').classList.add('visible'); toastUntil = clock + duration; }
    async function unlockAudio() {
      if (!audio || muted || (audioStarted && audio.context?.state === 'running')) return;
      try {
        audio.setMuted(muted);
        audioStarted = await audio.unlock();
        audio.setMuted(muted);
        updateSoundButton();
      } catch (_) { /* Silent play remains usable. */ }
    }
    function resumeOnGesture(event) {
      if (event.isTrusted && started && !paused && !muted && audio?.context?.state !== 'running') unlockAudio();
    }
    addEventListener('pointerup', resumeOnGesture, true);
    addEventListener('keydown', resumeOnGesture, true);
    function updateSoundButton() {
      const status = audio && audio.status;
      $('sound').textContent = muted ? '♪' : '♫';
      $('sound').style.opacity = muted ? '.5' : '1';
      $('sound').setAttribute('aria-label', muted ? t('开启声音') : t('关闭声音'));
      $('sound').title = status && status.available === false ? t('当前浏览器不支持声音') : muted ? t('开启声音') : t('关闭声音');
    }
    const guide=window.TempleGuide.create(T,world,groundHeight,toast);
    const radius = layout.character.radius;
    function blocked(x, z, checkTravel=true,ignoreSeatId=chess?.seatId||roomActivities?.active?.seat?.id||null,checkNetwork=true,contactUpper,contactFrom) {
      const start=contactFrom??player.root.position;
      // Shared terrain and collision are built synchronously. Decorative model
      // downloads must never freeze an otherwise navigable position.
      if(checkTravel?!companions.canTravel(start.x,start.z,x,z):!companions.canOccupy(x,z))return true;
      if(motorcycle.blocks(x,z,contactUpper??player.root.position.upper))return true;
      if (!navigation?.templeCanStand(x,z,ignoreSeatId)) return true;
      if(checkTravel&&world.architecture.pavilionDoors.some(door=>door.blocksStep(x,z)))return true;
      if(checkTravel&&!navigation.templeCanTravel(start.x,start.z,x,z,ignoreSeatId))return true;
      if(checkTravel&&checkNetwork&&network?.canRoam){
        if(network.predictsMovement){if(!network.canAdvance(x,z))return true;}
        else for(const anchor of network.movementAnchors)if(Math.hypot(x-anchor.x,z-anchor.z)>4.5||!navigation.templeCanTravel(anchor.x,anchor.z,x,z,ignoreSeatId))return true;
      }
      for (const npc of npcs) if (npc.mat&&Math.hypot(x - npc.mat.x, z - npc.mat.z) < radius + .37) return true;
      return false;
    }
    function awaitingMovementAck(x,z) {
      const seatId=chess?.seatId||roomActivities?.active?.seat?.id||null;
      return !!network?.canRoam&&!blocked(x,z,true,seatId,false)&&(network.predictsMovement?!network.canAdvance(x,z):network.movementAnchors.some(anchor=>Math.hypot(x-anchor.x,z-anchor.z)>4.5||!navigation.templeCanTravel(anchor.x,anchor.z,x,z,seatId)));
    }
    const onlineMode = /^https?:$/.test(location.protocol) && window.TEMPLE_CONFIG?.multiplayer !== false;
    let network = null;
    let roomClockOffset=null;
    function noteRoomClock(time) {
      if(!Number.isFinite(time))return;
      const offset=time-performance.now();
      roomClockOffset=roomClockOffset===null||Math.abs(offset-roomClockOffset)>1800?offset:Math.max(offset,roomClockOffset-8);
    }
    const remotes = new Map();
    const insideRitualHall=()=>navigation.templeIndoorArea(player.root.position.x,player.root.position.z)==='hall';
    const insideWealthHall=()=>navigation.templeIndoorArea(player.root.position.x,player.root.position.z)==='tea';
    const insideStudy=()=>navigation.templeIndoorArea(player.root.position.x,player.root.position.z)==='wenchang';
    const study=window.TempleWenchangVisit.create(T,{world,player,shrine:wenchang,camera,notify:toast,groundHeight,
      canMove:(x,z)=>!blocked(x,z),waiting:awaitingMovementAck,solo:!onlineMode});
    function receiveBlessing(){
      if(!study.ready||!insideStudy()||prayer||rituals.active||flight.active||companions.mountSubject||profileOpen||
         !started||paused||motion?.busy||roomActivities?.isBusy||chess?.isBusy||guide.isOpen||wishes.isOpen||
         keys.size||window.TempleTouchInput?.x||window.TempleTouchInput?.y||!study.begin())return false;
      setOverview(0);releaseLook();
      prayer={reception:true,mat:study.mat,time:0,aligning:study.walking,startYaw:player.root.rotation.y};
      document.body.classList.add('praying');
      $('prayer-status').hidden=false;
      $('prayer-word').textContent=study.tip();$('prayer-progress').style.width='0%';
      return true;
    }

    const rituals = TempleRituals.create({ THREE:T,world,player,audio,blocked:(x,z)=>blocked(x,z,false),canMove:(x,z)=>!blocked(x,z),isAwaitingMovementAck:awaitingMovementAck,
      canStart:(kind)=>!flight.active&&!companions.mountSubject&&started&&!paused&&!profileOpen&&!prayer&&!motion?.busy&&!roomActivities?.isBusy&&!chess?.isBusy&&(kind==='woodfish'?insideRitualHall():insideRitualHall()||insideWealthHall()||insideStudy())&&(!onlineMode||network?.status.connected),
      onStart:kind=>{keys.clear();yaw=kind==='woodfish'?-.28:-.35;pitch=.24;toast(kind==='woodfish'?t('慢慢走向木鱼，静心修行'):insideStudy()?study.copy(12):t('慢慢走到佛前，敬香合掌'));},
      onComplete:kind=>{
        if(onlineMode){if(network?.complete(kind))study.submitted(kind);toast(t('仪式圆满，正在记下这一份善念'));}
        else {study.submitted(kind);if(kind==='woodfish'){stats.practice++;stats.merit+=8;}else{stats.offerings++;stats.incense++;stats.merit+=5;}persist();updateStats();toast(kind==='woodfish'?t('木鱼修行圆满 · 功德 +8'):t('敬香圆满 · 香火 +1 · 功德 +5'));}
        audio&&audio.bell('complete');$('prayer-status').hidden=true;
      },onNotice:message=>toast(t(message)) });
    // Crowd figures share geometry and draw calls. The nearest visible guests keep their
    // original scanned outfits; the remaining figures keep their own colors, motion and gear.
    const rebirth=window.TempleRebirth.create(T,{world,player,camera,network:()=>network,merit:()=>stats.merit,solo:!onlineMode,
      ready:()=>readyToPet()&&!care.active&&!villa.approaching&&!companions.transitioning,
      lock(value){
        profileOpen=value;isMoving=false;keys.clear();releaseLook();
        if(value){motion?.reset();setOverview(0);}
        nextPromptUpdate=0;
      },
      notify:toast,bell:()=>audio?.bell('complete')
    });
    function createRemoteCrowd() {
      const batches = new Map();
      const material = new T.MeshLambertMaterial({vertexColors: true});
      const transform = new T.Object3D(), limb = new T.Object3D();
      const torsoMatrix = new T.Matrix4(), worldMatrix = new T.Matrix4(), outputMatrix = new T.Matrix4();
      const armTop = new T.Vector3(), elbow = new T.Vector3(), palm = new T.Vector3(), direction = new T.Vector3();
      const up = new T.Vector3(0, 1, 0), light = new T.Color();
      const root = new T.Group(); root.name = 'Instanced crowd'; world.scene.add(root);
      function geometryWithParts(parts) {
        const positions=[], normals=[], colors=[];
        for (const [geo,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0] of parts) {
          transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.scale.set(sx,sy,sz);transform.updateMatrix();
          const g=geo.index?geo.toNonIndexed():geo;
          g.applyMatrix4(transform.matrix);const p=g.getAttribute('position'),n=g.getAttribute('normal');
          light.set(color);
          for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(light.r,light.g,light.b);}
          if(g!==geo)g.dispose();geo.dispose();
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
      }
      const white=0xffffff,sphere=()=>new T.SphereGeometry(1,10,7), cylinder=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n);
      const ball=(color,x,y,z,sx,sy,sz)=>[sphere(),color,x,y,z,sx,sy,sz];
      function batch(key,capacity,parts) {
        const mesh=new T.InstancedMesh(geometryWithParts(parts),material,capacity);
        mesh.name='Crowd '+key;mesh.count=0;mesh.frustumCulled=false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,light.set(white));mesh.instanceColor.setUsage(T.DynamicDrawUsage);
        root.add(mesh);batches.set(key,mesh);
      }
      batch('head',50,[ball(white,0,0,0,.332,.348,.31),
        ...[-1,1].flatMap(s=>[ball(white,s*.32,-.02,0,.059,.079,.052),ball(0x382d28,s*.107,-.018,.29,.02,.027,.016)]),
        ball(white,0,-.068,.303,.046,.04,.039),ball(0x8b6253,0,-.12,.287,.041,.009,.008)]);
      batch('robe',50,[[cylinder(.266,.337,.64,14),white,0,.31,0,1,1,1],
        ball(white,0,.58,0,.28,.12,.23)]);
      batch('sash',50,[[cylinder(.326,.332,.052,14),white,0,.095,0,1,1,1],
        [new T.BoxGeometry(.091,.50,.033),white,.018,.374,.28,1,1,1,0,0,-.44]]);
      batch('sleeve',200,[[cylinder(.093,.105,1),white,0,0,0,1,1,1]]);
      batch('hands',100,[ball(white,0,0,0,1,1,1)]);
      batch('legs',200,[[cylinder(.089,.084,1),white,0,0,0,1,1,1]]);
      batch('shoes',100,[ball(white,0,0,0,.103,.065,.17)]);
      batch('hair',50,[ball(0x342527,0,.056,-.014,.125,.133,.119),
        ball(0x342527,0,.008,-.064,.118,.139,.092)]);
      batch('round',260,[ball(white,0,0,0,1,1,1)]);
      batch('box',100,[[new T.BoxGeometry(1,1,1),white,0,0,0,1,1,1]]);
      batch('stick',150,[[cylinder(1,1,1,6),white,0,0,0,1,1,1]]);
      const part=(key,color,matrix)=>{const mesh=batches.get(key),i=mesh.count++;mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);};
      function put(key,color,base,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0) {
        transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.set(rx,ry,rz);transform.updateMatrix();
        part(key,color,outputMatrix.multiplyMatrices(base,transform.matrix));
      }
      function segment(key,color,base,a,b,scale=1) {
        direction.subVectors(b,a);const length=direction.length();if(length<1e-5)return;
        limb.position.copy(a).lerp(b,.5);limb.quaternion.setFromUnitVectors(up,direction.multiplyScalar(1/length));
        limb.scale.set(scale,length,scale);limb.updateMatrix();part(key,color,outputMatrix.multiplyMatrices(base,limb.matrix));
      }
      const skinDefault=new T.Color('#d8a476'),shoeBrown=new T.Color('#68594b'),shoeIndigo=new T.Color('#404764');
      const gold=new T.Color('#d8ad59'),wood=new T.Color('#8c603c'),jade=new T.Color('#648b72'),paper=new T.Color('#ded0a5');
      const outfits=[0x4b5161,0x297363,0xd4b586].map(v=>new T.Color(v));
      const pants=[0x343243,0x153941,0x733e27].map(v=>new T.Color(v));
      const shoes=[0xd8a476,0x142526,0x6a3826].map(v=>new T.Color(v));
      const cloudTrim=new T.Color('#f5dfa0');
      const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
      const axisX=new T.Vector3(1,0,0),tip=new T.Vector3(),handle=new T.Vector3();
      const mallet=new T.Object3D(),gripFrame=new T.Matrix4();
      let figures=0;
      return {
        begin(){figures=0;for(const mesh of batches.values())mesh.count=0;},
        draw(r,clock,seatHeight,jumpHeight){
          figures++;const a=r.action,c=r.colors,phase=r.phase,wave=Math.sin((clock+phase)*(a==='run'?13.2:8.8));
          const adult=!!r.appearance.adult,style=r.appearance.adultStyle||0;
          const top=adult?outfits[style%3]:c.robe;
          const lower=adult?pants[Math.floor(style/3)%3]:c.robe;
          const feet=adult?shoes[Math.floor(style/9)%3]:null;
          const hair=adult?Math.floor(style/27)%3:0;
          const t=a==='pray'?r.progress:0;
          const throwP=a==='shengbei'?Math.min(1,r.progress+(clock-(r.receivedAt??clock))/1.62):0;
          const throwGather=smooth(throwP/.22),throwDraw=smooth((throwP-.20)/.28),throwRelease=smooth((throwP-.48)/.18),throwRecover=smooth((throwP-.68)/.28);
          // Adult prayer follows the same phases as the skinned actor.
          const kneel=a==='woodfish'?1:smooth((t-.18)/.18)*(1-(adult?smooth((t-.742)/.145):smooth((t-.70)/.18)));
          const bow=adult?smooth((t-.342)/.158)*(1-smooth((t-.605)/.15)):smooth((t-.30)/.18)*(1-smooth((t-.65)/.20));
          const fold=adult?bow:0,deep=adult?0:smooth((bow-.20)/.80);
          const back=-.30*fold-.245*deep,female=r.appearance.adult==='woman';
          const join=a==='greet'?1:a==='incense'?.9:smooth(t/.16)*(1-smooth((t-.87)/.13));
          const sitting=['sit','read','tea'].includes(a),stride=a==='walk'||a==='run'?wave:0;
          const bodyScale=window.TempleRebirthAvatar.scaleFor(r.appearance.adult);
          const hip=sitting?seatHeight/bodyScale+(adult?.105:0):(adult?.845-.50*kneel-.075*fold:.46-.215*kneel)+Math.abs(stride)*.024;
          const reading=a==='read',offering=a==='incense',u=1/bodyScale;
          const raise=offering?smooth(r.progress/.24)*(1-smooth((r.progress-.29)/.25)):0;
          const release=offering?smooth((r.progress-.665)/.10):0;
          const offer=offering?smooth((r.progress-.29)/.25)*(1-release):0;
          const salute=offering?smooth((r.progress-.68)/.12)*(1-smooth((r.progress-.88)/.12)):0;
          const lean=offering?(adult?.15:.16)*offer+.27*salute:bow*1.18+fold*(female?.561:.549)+deep*.385+(a==='run'?.12:a==='woodfish'?.10:join*.03)+(a==='shengbei'?.04*throwDraw-.10*throwRelease+.025*throwRecover:0);
          transform.position.copy(r.anchor.position);transform.position.y+=jumpHeight;transform.quaternion.copy(r.anchor.quaternion);
          if(r.lieBlend){transform.rotateX(-Math.PI*.5*smooth(r.lieBlend));transform.position.y+=(adult?(r.appearance.adult==='woman'?.184:.197)*bodyScale:.34)*smooth(r.lieBlend);}
          transform.scale.setScalar(bodyScale);transform.updateMatrix();worldMatrix.copy(transform.matrix);
          transform.scale.setScalar(1);
          transform.position.set(0,hip+.08*deep,back);transform.rotation.set(lean,0,stride*.025);transform.updateMatrix();
          torsoMatrix.multiplyMatrices(worldMatrix,transform.matrix);
          if(adult){
            const h=r.appearance.adult==='woman'?.712:.778;
            put('robe',top,torsoMatrix,0,0,0,.66,.97,.56-.065*fold);
            put('sash',gold,torsoMatrix,0,0,0,.66,.97,.56-.065*fold);
            put('head',c.skin||skinDefault,torsoMatrix,0,h,0,.35,.44,.38,join*.07+fold*.22);
            put('hair',paper,torsoMatrix,0,h,0);
            if(hair)put('round',hair===1?jade:gold,torsoMatrix,0,h+.164,-.044,hair===1?.061:.106,.071,.074);
            r.headWorld.set(0,h,0).applyMatrix4(torsoMatrix);
          }else{
          const depth=1-.08*deep;
          put('robe',c.robe,torsoMatrix,0,0,0,1,1,depth);put('sash',c.sash,torsoMatrix,0,0,0,1,1,depth);
          if(r.appearance.outfitId==='cloud'||r.appearance.outfitId==='golden')put('box',cloudTrim,torsoMatrix,-.103,.38,.274,.035,.42,.038,0,0,-.44);
          const h=.974-.16*deep;
          put('head',c.skin||skinDefault,torsoMatrix,0,h,0,1,1,1,join*.07+deep*.34);
          r.headWorld.set(0,h,0).applyMatrix4(torsoMatrix);
          }
          const gear=adult?{}:r.appearance.gear||{};
          if(!adult&&(gear.neck==='gold'||r.appearance.goldBeads||gear.neck==='sandal'))put('round',gear.neck==='gold'||r.appearance.goldBeads?gold:wood,torsoMatrix,0,.54,.222,.21,.066,.048);
          if(gear.waist==='pouch'||gear.waist==='jade')put('round',gear.waist==='jade'?jade:wood,torsoMatrix,.20,.13,.220,.078,.10,.046);
          // The prop, both palms and cuff ends use one support frame. Tools
          // are the same size on all rigs even though their bodies differ.
          const pitch=reading?(adult?-.32:-.30):-lean;
          if(reading){
            tip.set(0,adult?.55-.12*u:.41,(adult?(female?.485:.51):.51)*u);
          }else if(offering){
            if(adult){
              const y=(female?1.48:1.56)+.33*raise-.025*offer;
              const z=.31+.048*raise+(female?.152:.174)*offer;
              tip.set(0,y*u-hip,z*u).applyAxisAngle(axisX,-lean);
            }else tip.set(0,.51+.262*raise+.075*offer,.371+.012*raise+.094*offer+.022*release);
          }
          for(const side of [-1,1]){
            const swing=side*stride;
            armTop.set(side*.25,.55,.01);
            elbow.set(side*(.31-.09*join),.30+.06*join,.015+.21*join+.07*swing);
            palm.set(side*(.32-.286*join),.12+.395*join,.032+.30*join+.16*swing);
            if(a==='shengbei'){
              elbow.set(side*.30,.31,.10).lerp(new T.Vector3(side*.25,.35,.34),throwGather).lerp(new T.Vector3(side*.30,.43,-.015),throwDraw).lerp(new T.Vector3(side*.28,.39,.39),throwRelease);
              palm.set(side*.32,.18,.05).lerp(new T.Vector3(side*.12,.59,.24),throwGather).lerp(new T.Vector3(side*.15,.66,.035),throwDraw).lerp(new T.Vector3(side*.20,.48,.59),throwRelease).lerp(new T.Vector3(side*.30,.23,.13),throwRecover);
            }
            if(fold){
              elbow.lerp(direction.set(side*.40,.41,.04),fold);
              // Keep palms on the cushion as the torso finishes folding.
              const support=direction.set(side*(female?.14:.175),.052-hip,(female?.33:.385)-back);
              palm.lerp(support.applyAxisAngle(axisX,-lean),smooth(fold/.84));
            }else if(bow){
              elbow.lerp(direction.set(side*.42,.44,.11),bow);
              palm.lerp(direction.set(side*.395,.697,.258),bow);
            }
            if(sitting){elbow.set(side*.26,.29,.17);palm.set(side*(a==='sit'?.22:.15),a==='sit'?.14:.39,.32);}
            if(a==='tea'&&side===1){palm.y+=.13*(1+Math.sin(clock*1.8));}
            if(a==='woodfish'){
              if(side===1){
                // Use the sender's nine beats. Palm, thumb, shaft and striker
                // share one rigid frame in the same units as the near rigs.
                const beat=r.progress*9,hit=Math.sin(Math.PI*beat)**2;
                const free=Math.min(1,Math.abs(beat%1-.5)*16);
                if(adult){
                  mallet.rotation.set(-.125+.375*hit,-.60,-.40,'YXZ');
                  mallet.position.set(.104+.075*(1-hit),1.06775+.216*(1-hit)+.018*hit*free,.862-.149*(1-hit));
                  mallet.translateZ(-.36);
                  elbow.set(.315-.045*hit,.866+(female?.03:0),.21+.03*hit).multiplyScalar(u);
                  elbow.y-=hip;elbow.applyAxisAngle(axisX,-lean);
                }else{
                  const rise=.18-.10*hit,reach=Math.min(1,.4475/Math.hypot(.055,rise,.42));
                  mallet.position.set(.255-.055*reach,.55+rise*reach,.01+.42*reach).applyAxisAngle(axisX,.08);
                  mallet.position.y+=.27;
                  mallet.rotation.set(-.84+.373*hit+.042*(1-free),0,0,'YXZ');
                  mallet.translateZ(-.035);
                  elbow.set(.34,.45+.08*(1-hit),.22);
                }
                mallet.position.multiplyScalar(u);mallet.scale.setScalar(u);mallet.updateMatrix();
                gripFrame.multiplyMatrices(worldMatrix,mallet.matrix);
                // End the sleeve on the wrist, behind the closed fingers.
                if(adult)palm.set(.016,-.057,-.003);
                else palm.set(.050,-.033,.012);
                palm.applyMatrix4(mallet.matrix);
                palm.y-=hip;palm.applyAxisAngle(axisX,-lean);
              }else{
                elbow.set(-.31,.326,.14);
                if(adult){
                  palm.set(female?-.17:-.19,female?.46:.49,.18).multiplyScalar(u);
                  palm.y-=hip;palm.applyAxisAngle(axisX,-lean);
                }
                else palm.set(-.082,.468,.312);
              }
            }
            if(adult){armTop.x*=.8;if(a!=='woodfish'||side<0)elbow.x*=.89;if(!sitting&&!join&&!throwP&&a!=='woodfish')palm.y-=.162;}
            const sleeve=adult&&style%3===0?c.skin:top;
            if(reading||offering){
              if(reading){
                // A 3.4 cm palm radius plus 1.4 cm half-thickness keeps
                // fingers tangent to the underside, away from turning pages.
                palm.set(side*.144,-.048,-.021);
                handle.set(side*.164,-.075,-.079);
                elbow.set(side*.27,-.131,-.245);
              }else{
                const gap=(.0275+.048*smooth((r.progress-.63)/.035))*(1-release);
                palm.set(side*(.034+gap),0,0);
                handle.set(side*(.077+gap),-.049,-.029);
                elbow.set(side*.253,-.158-.082*raise+.06*offer,-.197);
              }
              palm.multiplyScalar(u).applyAxisAngle(axisX,pitch).add(tip);
              handle.multiplyScalar(u).applyAxisAngle(axisX,pitch).add(tip);
              elbow.multiplyScalar(u).applyAxisAngle(axisX,pitch).add(tip);
            }
            segment('sleeve',sleeve,torsoMatrix,armTop,elbow,adult?.68:1);
            segment('sleeve',sleeve,torsoMatrix,elbow,reading||offering?handle:palm,a==='woodfish'&&!adult&&side===1?.43:reading||offering||a==='woodfish'?.58*u:adult?.56:.86-.32*deep);
            if(reading)put('hands',c.skin,torsoMatrix,palm.x,palm.y,palm.z,.05*u,.034*u,.079*u,pitch);
            else if(offering)put('hands',c.skin,torsoMatrix,palm.x,palm.y,palm.z,.034*u,.077*u,.051*u,pitch);
            else if(a==='woodfish'&&side===1){
              const back=adult?.08:.10,front=adult?.36:.475;
              put('hands',c.skin,gripFrame,0,0,0,.052,.061,.059);
              put('round',c.skin,gripFrame,-.041,.019,.021,.026,.030,.036,-.2,.2,0);
              put('stick',wood,gripFrame,0,0,(front-back)/2,.02,front+back,.02,Math.PI/2);
              put('round',wood,gripFrame,0,0,front,.085,.072,.085);
            }else if(a==='woodfish'&&adult)put('hands',c.skin,torsoMatrix,palm.x,palm.y,palm.z,.052*u,.039*u,.091*u,.61,.14);
            else if(a==='woodfish')put('hands',c.skin,torsoMatrix,palm.x,palm.y,palm.z,.053,.083,.043,-.28);
            else put('hands',c.skin,torsoMatrix,palm.x,palm.y,palm.z,.058-.026*join,.077,.049);
            if(a==='tea'&&side===1)put('round',jade,torsoMatrix,palm.x,palm.y+.032,palm.z+.035,.054,.058,.054);
            const angle=sitting?-1.04:kneel*1.05+swing*(a==='run'?.69:.42)-(a==='jump'?.28:0);
            armTop.set(side*.135,hip+.015,back);
            palm.set(side*.135,Math.max(.07+(a==='pray'?.005*kneel:0),hip-.39*Math.cos(angle)),back+.045-.36*Math.sin(angle));
            if(adult){
              const pitch=sitting?1.46:kneel?1.03*kneel:-angle;
              elbow.set(side*.132,Math.max(.09,hip-.381*Math.cos(pitch)),back+.396*Math.sin(pitch));
              palm.set(side*.138,Math.max(.058,elbow.y-.395*(1-kneel)),elbow.z+(sitting?.01:kneel?-.402*kneel:.03-.376*Math.sin(angle)));
              segment('legs',lower,worldMatrix,armTop,elbow,.98);
              segment('legs',Math.floor(style/3)%3===0?c.skin:lower,worldMatrix,elbow,palm,.83);
              put('shoes',feet,worldMatrix,palm.x,palm.y,palm.z+.042,.79,.90,.85);
            }else{
              segment('legs',lower,worldMatrix,armTop,palm);put('shoes',gear.feet==='indigo'?shoeIndigo:shoeBrown,worldMatrix,palm.x,palm.y,palm.z+.032);
            }
          }
          if(reading)put('box',paper,torsoMatrix,0,tip.y,tip.z,.464*u,.028*u,.29*u,pitch);
          if(offering&&r.progress<.63){
            tip.applyAxisAngle(axisX,lean);
            const origin=r.incenseOrigin??=new T.Vector3();
            origin.set(0,hip+tip.y,tip.z).applyMatrix4(worldMatrix);
            for(let i=-1;i<=1;i++)put('stick',gold,worldMatrix,.021*i*u,hip+tip.y+.26*u,tip.z,.0065*u,.60*u,.0065*u);
          }
        },
        end(){for(const mesh of batches.values()){mesh.visible=mesh.count>0;if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}}},
        stats(){return {figures,draws:[...batches.values()].filter(m=>m.count>0).length};},
        dispose(){for(const m of batches.values()){m.geometry.dispose();m.dispose();}material.dispose();root.removeFromParent();}
      };
    }
    let crowd=null,nextDetailCheck=0,detailCount=0,nextRemoteLabels=0;
    const remoteView=new T.Frustum(), remoteVP=new T.Matrix4(), remoteBounds=new T.Sphere(new T.Vector3(),1.75);
    function mayShowRemote(r){
      remoteBounds.center.copy(r.anchor.position);remoteBounds.center.y+=.75;
      return remoteView.intersectsSphere(remoteBounds);
    }
    function vehicleAction(r){return !r.ride&&!r.palace&&(r.action==='scooter'||r.action==='palanquin')}
    function clearRemoteVehicle(r){
      if(!r.vehicleView)return;
      motorcycle.clearPeer(r.vehicleView);r.vehicleView=null;
      if(!r.palace&&!r.ride){
        r.anchor.position.y=groundHeight(r.anchor.position.x,r.anchor.position.z);
        r.anchor.rotation.set(0,r.anchor.rotation.y,0,'YXZ');
      }
    }
    function drawRemoteVehicle(r,actor,dt){
      if(!vehicleAction(r))return false;
      // On this client the walking rig is a child of the interpolated world anchor.
      // Keep its ground position independent of the seat lift and animation.
      const root=r.anchor;
      root.position.y=groundHeight(root.position.x,root.position.z);
      const view=r.vehicleView??={actor:{root,bodyRoot:actor.root,hideProps:()=>actor.hideProps(),loungePose:(...args)=>actor.loungePose(...args)}};
      view.action=r.action;
      return motorcycle.peer(view,dt,clock);
    }
    function setRemoteDetail(r,detailed){
      if(detailed===!!r.detail)return;
      if(detailed){
        r.detail=TempleActors.create(T,{...r.appearance,gear:{...r.appearance.gear}});
        r.anchor.add(r.detail.root);
        // Keep the last snapshot on the anchor, independent of LOD churn.
        rebirth.peer(r,r.appearance,roomClockOffset===null?Date.now():performance.now()+roomClockOffset);
      }else{
        clearRemoteVehicle(r);rebirth.remove(r);
        r.detail.root.removeFromParent();r.detail.dispose?.();r.detail=null;
      }
    }
    function chooseRemoteDetail(now) {
      remoteView.setFromProjectionMatrix(remoteVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(now<nextDetailCheck)return;
      nextDetailCheck=now+500;
      const people=[...remotes.values()], crowded=people.length>6;
      const cameraDistance=r=>camera.position.distanceToSquared(r.anchor.position);
      const candidates=crowded?people.filter(r=>mayShowRemote(r)&&cameraDistance(r)<196).sort((a,b)=>
        (cameraDistance(a)*(a.detail?.78:1))-(cameraDistance(b)*(b.detail?.78:1))):people;
      const selected=new Set(crowded?candidates.slice(0,2):candidates);
      if(crowded){
        // Limit additional fully animated vehicles in crowds. Prefer nearby riders.
        const riders=people.filter(r=>vehicleAction(r)&&mayShowRemote(r)&&cameraDistance(r)<26*26)
                           .sort((a,b)=>cameraDistance(a)-cameraDistance(b));
        for(const r of riders.slice(0,gpuBudget.level===2?2:4))selected.add(r);
      }
      detailCount=selected.size;
      for(const r of people)setRemoteDetail(r,selected.has(r));
    }
    function updateRemoteAppearance(r,p){
      const a=r.appearance,colors=r.colors;
      if(p.adult!==undefined){
        a.adult=p.adult;a.adultStyle=p.adultStyle??0;a.rebirth=p.rebirth;
        rebirth.peer(r,p,roomClockOffset===null?Date.now():performance.now()+roomClockOffset);
      }
      const changed=['outfitId','robe','sash','skin','goldBeads'].some(k=>p[k]!==a[k])||
        ['feet','neck','waist'].some(k=>p.gear?.[k]!==a.gear?.[k]);
      if(!changed)return;
      for(const k of ['outfitId','robe','sash','skin','goldBeads'])if(p[k]!==undefined)a[k]=p[k];
      if(p.gear)a.gear={...p.gear};
      for(const k of ['robe','sash','skin'])if(typeof a[k]==='string')colors[k].set(a[k]);
      r.detail?.setAppearance?.(a);
    }
    function addRemote(p){
      if(!p||p.id===network?.status.id||remotes.has(p.id))return;
      const x=p.x??0,z=p.z??7.5,y=groundHeight(x,z),anchor=new T.Group();
      anchor.position.set(x,y,z);anchor.rotation.y=p.yaw??Math.PI;world.scene.add(anchor);
      const label=document.createElement('div');label.className='remote-name';label.textContent=p.name||t('香客');$('speech-layer').appendChild(label);
      const colors={robe:new T.Color(p.robe||'#939e98'),sash:new T.Color(p.sash||'#d5b963'),skin:new T.Color(p.skin||'#d8a476')};
      const r={anchor,detail:null,appearance:{...p,gear:{...p.gear}},colors,headWorld:new T.Vector3(),phase:remotes.size*.71,
        label,from:new T.Vector3(x,y,z),fromYaw:p.yaw??Math.PI,motionStart:0,motionMs:0,missingSince:null,streamAt:0,target:new T.Vector3(x,y,z),yaw:p.yaw??Math.PI,action:p.action||'idle',progress:p.progress||0,speech:null,inserted:false};
      remotes.set(p.id,r);rebirth.peer(r,p,roomClockOffset===null?Date.now():performance.now()+roomClockOffset);nextDetailCheck=0;
    }
    function removeRemote(id){
      const r=remotes.get(id);if(!r)return;
      clearRemoteVehicle(r);peerFlights.clear(r);
      if(!r.detail)rebirth.remove(r);
      setRemoteDetail(r,false);r.anchor.removeFromParent();r.label.remove();r.speech?.element.remove();remotes.delete(id);nextDetailCheck=0;
      if(!remotes.size&&crowd){crowd.dispose();crowd=null;}
    }
    let remoteRoom=null;
    function updateRemote(r,p,now,realtime=false){
      r.missingSince=null;
      updateRemoteAppearance(r,p);
      const name=r.name=p.name||r.name||r.appearance.name||t('guest');if(!r.ride&&r.label.textContent!==name)r.label.textContent=name;
      if(p.x!==r.target.x||p.z!==r.target.z||p.yaw!==r.yaw){
        const q=r.pathQueue??=[];
        const gap=now-(r.lastMoveAt??now);
        const dist=Math.hypot(p.x-r.target.x,p.z-r.target.z);
        const valid=!r.ride&&dist<=6&&navigation.templeCanTravel(r.target.x,r.target.z,p.x,p.z);
        if(!valid||gap>900||r.liveMode!==realtime){
          q.length=0;r.cadence=realtime?95:260;r.jitter=0;
        }else if(gap>0){
          const bounded=Math.min(gap,realtime?260:550);
          r.jitter=.75*r.jitter+.25*Math.abs(bounded-r.cadence);
          r.cadence+=.18*(bounded-r.cadence);
        }
        r.lastMoveAt=now;r.liveMode=realtime;
        const lag=realtime?Math.min(210,Math.max(85,r.cadence+1.1*r.jitter)):Math.min(480,Math.max(160,r.cadence+r.jitter));
        const prev=q[q.length-1];
        const due=prev?Math.min(now+lag+65,Math.max(now+lag*.62,prev.t+r.cadence*1.0+(now+lag-prev.t-r.cadence)*.34)):now+lag;
        r.target.set(p.x,groundHeight(p.x,p.z),p.z);r.yaw=p.yaw;
        if(!valid||q.length>=16||(!prev&&(Math.hypot(r.anchor.position.x-p.x,r.anchor.position.z-p.z)>6||!navigation.templeCanTravel(r.anchor.position.x,r.anchor.position.z,p.x,p.z)))){
          q.length=0;r.anchor.position.copy(r.target);r.anchor.rotation.y=p.yaw;
        }else{
          if(!prev)q.push({x:r.anchor.position.x,z:r.anchor.position.z,yaw:r.anchor.rotation.y,t:now});
          q.push({x:p.x,z:p.z,yaw:p.yaw,t:prev?Math.max(prev.t+1,due):due});
        }
      }
      r.lastPacket=now;r.action=p.action;r.progress=p.progress;r.receivedAt=clock;
    }
    function syncRemoteRoster(players,room,ownId){
      const now=performance.now();
      if(remoteRoom!==null&&room!==remoteRoom){
        for(const id of [...remotes.keys()])removeRemote(id);
      }
      remoteRoom=room;
      const live=new Set(players.filter(p=>p.id!==ownId).map(p=>p.id));
      const missing=[...remotes].filter(([id])=>!live.has(id));
      // Room snapshots may omit a peer for one poll. Keep the visible model
      // across that gap, but yield its slot immediately to a real replacement.
      let excess=live.size+missing.length-49;
      missing.sort((a,b)=>(a[1].missingSince??now)-(b[1].missingSince??now));
      for(const [id,r] of missing){
        if(excess>0){removeRemote(id);excess--;continue;}
        if(r.missingSince===null)r.missingSince=now;
        else if(now-r.missingSince>=850)removeRemote(id);
      }
      for(const p of players){
        if(p.id===ownId)continue;
        if(!remotes.has(p.id))addRemote(p);
        const r=remotes.get(p.id);if(r){if(now-(r.streamAt||0)<1200){updateRemoteAppearance(r,p);const name=r.name=p.name||r.name||r.appearance.name||t('guest');if(!r.ride&&r.label.textContent!==name)r.label.textContent=name;}else updateRemote(r,p,now);}
      }
    }
    function reconcilePosition(confirmed,preserve){
      if(wing?.attached)return;
      if(flight.active&&confirmed)flight.finish();
      if(!confirmed||![confirmed.x,confirmed.z,confirmed.yaw].every(Number.isFinite))return;
      const position=player.root.position;
      // The local movement journal permits up to 55 metres without acknowledgement.
      const nearby=Math.hypot(confirmed.x-position.x,confirmed.z-position.z)<=55.01;
      position.set(confirmed.x,groundHeight(confirmed.x,confirmed.z),confirmed.z);
      player.root.rotation.y=confirmed.yaw;
      if(companions.mountSubject)companions.reconcileRide(player,preserve&&nearby);
      if(motorcycle.active())motorcycle.park();
    }
    // The island journal stays on its validated last step. The scene stream
    // owns the avatar only until a newer ground/ride frame or timeout.
    function palaceSample(){
      if(!wing?.attached)return null;
      const {x,y,z}=player.root.position;
      const action=['sit','lie','greet','jump'].includes(motion?.action)?motion.action:isMoving&&!paused?'run':'idle';
      return {stage:'palace',zone:wing.zone,x:x-palaceShift(z,wing.zone),y,z,heading:player.root.rotation.y,action};
    }
    // Keep room coordinates in the original town grid. Apply the inverse
    // before interpolation so an observer on a different terrace sees the
    // same world point. The four mountain landings use this identical shear.
    function palaceShift(z,zone){
      const t=zone==='causeway'?(-94-z)/106.05:(z+556.15)/126;
      return 37.6*Math.max(0,Math.min(1,t));
    }
    function receiveScene(msg){
      const r=remotes.get(msg.id),s=msg.flight;
      if(!r)return;
      if(s?.stage==='palace'){
        if(!r.palace){
          peerFlights.clear(r);
          r.petFollower?.dispose();r.petFollower=null;r.displayedPet=null;
          r.palace={steps:[]};
        }
        const q=r.palace.steps,t=performance.now();
        q.push({...s,x:s.x+palaceShift(s.z,s.zone),t});if(q.length>8)q.shift();
        return;
      }
      if(r.palace){
        r.palace=null;
        const root=r.anchor||r.actor.root;
        root.position.copy(r.target);root.rotation.y=r.yaw;root.visible=true;r.action='idle';
        if(r.from){r.from.copy(r.target);r.fromYaw=r.yaw;r.motionMs=0;}
        if(r.pathQueue)r.pathQueue.length=0;
        if(r.poses?.length>1)r.poses.splice(0,r.poses.length-1);
        r.nextPoseAt=0;r.lieBlend=0;
      }
      peerFlights.receive(msg);
    }
    function drawScenePeer(r,now){
      const q=r.palace.steps,root=r.anchor||r.actor.root;
      if(r.pathQueue)r.pathQueue.length=0;
      const t=now-125;
      while(q.length>1&&q[1].t<=t)q.shift();
      const a=q[0],b=q[1]||a,u=a===b?1:Math.max(0,Math.min(1,(t-a.t)/Math.max(1,b.t-a.t)));
      root.position.set(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u);
      root.rotation.y=a.heading+Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading))*u;
      r.action=a.action;r.progress=0;r.drawUpper=false;
      const here=wing?.zone||'',there=u<.5?a.zone:b.zone;
      const near=player.root.position.distanceToSquared(root.position);
      // Adjacent thresholds overlap only while both avatars share headroom.
      const meet=here.split('>').some(k=>there.split('>').includes(k));
      return near<75*75&&(meet||near<7*7&&Math.abs(player.root.position.y-root.position.y)<2.15);
    }
    const peerFlights=window.TempleFlight.createPeers(T,world,remotes,camera,gpuBudget);
    if(window.TempleNetwork&&onlineMode){
      network=new TempleNetwork({
        onFlight:receiveScene,
        onWelcome:msg=>{
          if(flight.active)flight.finish();
          for(const r of remotes.values())peerFlights.clear(r);
          roomClockOffset=null;
          noteRoomClock(msg.serverTime);
          // A network welcome resets server-owned activities, not the keyboard.
          // Keyup, blur and pause remain authoritative for physical input.
          study.clear();
          prayer=null;rituals.cancel();roomActivities?.reset({notifyStop:false});chess?.reset();motion?.reset({keepRun:msg.resumedPosition});$('prayer-status').hidden=true;document.body.classList.remove('praying');
          const own=msg.players.find(p=>p.id===msg.id);reconcilePosition(own,msg.resumedPosition);rebirth.profile(own);
          if(msg.stats){stats={...stats,...msg.stats};persist();updateStats();}
          syncRemoteRoster(msg.players,msg.room,msg.id);
          $('save-status').textContent=t('累计功德已保存');
          if(msg.reconnected)toast(t('已恢复连接，累计功德已保留'),5);
        },
        onSnapshot:msg=>{noteRoomClock(msg.serverTime);syncRemoteRoster(msg.players,network.status.room,network.status.id);},
        onMotion:msg=>{if(!msg||msg.id===network?.status.id)return;const r=remotes.get(msg.id);if(!r)return;const now=performance.now();if(msg.type==='pose'){r.action=msg.lying?'lie':'idle';r.progress=0;r.receivedAt=clock;r.lastPacket=now;r.streamAt=now;return;}updateRemote(r,{...r.appearance,id:msg.id,x:msg.x,z:msg.z,yaw:msg.yaw,action:msg.action,progress:0},now,true);r.streamAt=now;},
        onChat:msg=>{if(msg.id===network.status.id)return;const r=remotes.get(msg.id);if(!r)return;r.speech?.element.remove();const el=document.createElement('div');el.className='speech remote-speech';el.textContent=msg.text;$('speech-layer').appendChild(el);r.speech={element:el,expires:performance.now()+8000};},
        onPresence:()=>{},
        onSeats:seats=>{roomActivities?.setOccupancy(seats.filter(s=>s.sessionId!==network?.status.id));if(!roomActivities?.active&&!network?.status.seatReleasePending&&seats.some(s=>s.sessionId===network?.status.id))network?.releaseSeat();},
        onProfile:msg=>applyProfile(msg.profile,msg.appearance),
        onReward:msg=>{
          study.ack(msg.action);
          stats={...stats,...msg.stats};persist();updateStats();$('save-status').textContent=t('累计功德已保存');if(!msg.silent&&!insideStudy())toast(t('notice.saved',{action:msg.action==='woodfish'?t('修行圆满'):msg.action==='incense'?t('敬香圆满'):t('礼拜圆满')}));},
        onStatus:status=>{
          $('save-status').textContent=status.storageAvailable===false?t('当前浏览器无法保留身份，下次可能无法找回'):status.pendingComplete?t('正在保存这份善念…'):status.connected?t('累计功德已保存'):t('正在连接累计存档…');
          if(entryPending)updateEntry(status);
        },
        onError:msg=>{if(['speed','invalid_state','wrong_place','action_position','busy'].includes(msg.code))study.clear();const key='error.'+msg.code;const message=t(key)!==key?t(key):(t(msg.message)||t('error.generic'));toast(message);profilePanel?.setError(message);if((msg.code==='speed'||msg.code==='invalid_state')&&msg.confirmed){roomActivities?.reset({notifyStop:false});chess?.reset();motion?.reset({keepRun:true});reconcilePosition(msg.confirmed,true);}if(msg.code==='busy'||msg.code==='action_position'||msg.code==='speed'||(msg.code==='invalid_state'&&msg.confirmed)){prayer=null;rituals.cancel();$('prayer-status').hidden=true;document.body.classList.remove('praying');}}
      });
    }
    study.load();
    function applyProfile(profile,appearance){
      if(!profile)return;latestProfile=profile;
      rebirth.profile(appearance?.adult!==undefined?appearance:profile);
      if(appearance){Object.assign(identity,appearance);player.setAppearance?.(appearance);}
      if(profile.dharmaName)identity.name=profile.dharmaName;
      $('identity').textContent=t('identity',{name:identity.name});
      profilePanel?.update(profile,stats,appearance||identity);
    }
    const beadReward=window.TempleBeadReward.create(T,world.scene,player.root,camera);
    document.addEventListener('temple-gold-beads-earned',()=>beadReward.show(performance.now()));
    profilePanel=window.TempleProfile?.create({THREE:T,scene:world.scene,statue:world.statue,player,t,
      onRewardBlessing:()=>replacementStatue?.beginBlessing?.(player.root),
      onEquip:id=>network?.equip(id),onGear:(slot,item)=>network?.setGear(slot,item),onGoldBeads:on=>network?.setGoldBeads(on),onRename:name=>network?.rename(name),onAcknowledge:thresholds=>network?.acknowledgeBlessings(thresholds),
      onOpenChange:open=>{if(open){stopPrayer();releaseLook();}profileOpen=open;keys.clear();dragging=null;isMoving=false;}
    })||null;
    const findPath=(from,destination,seatId)=>TemplePaths.find(from,destination,{layout,seatId,canStand:(x,z,id)=>!blocked(x,z,false,id),canTravel:navigation.templeCanTravel});
    roomActivities=window.TempleRoomActivities?.create({THREE:T,world,player,layout,navigation,groundHeight,camera,canvas:renderer.domElement,
      findPath,canMove:(x,z)=>!blocked(x,z),isAwaitingMovementAck:awaitingMovementAck,canStart:()=>!flight.active&&!companions.mountSubject&&started&&!paused&&!profileOpen&&!prayer&&!motion?.busy&&!rituals.active&&!network?.status.pendingComplete&&(!onlineMode||network?.status.connected),
      onStart:()=>{keys.clear();releaseLook();setOverview(0);const seat=roomActivities?.active?.seat;if(seat)yaw=seat.yaw+Math.PI;pitch=.22;},onStop:()=>{keys.clear();},onNotice:message=>toast(message),releaseLook,
      claimSeat:id=>onlineMode?network?.requestSeat(id):Promise.resolve(true),releaseSeat:id=>onlineMode?network?.releaseSeat(id):Promise.resolve(true)
    })||null;
    shengbei=window.TempleShengbei?.create({THREE:T,layout,world,audio,player,
      canStart:()=>!flight.active&&started&&!paused&&!profileOpen&&!prayer&&!rituals.active&&!roomActivities?.isBusy&&!chess?.isBusy&&!motion?.busy&&!companions.mountSubject&&!network?.status.pendingComplete&&(!onlineMode||network?.status.connected),
      onOpen:()=>{keys.clear();isMoving=false;releaseLook();},
      onClose:()=>{keys.clear();isMoving=false;updatePrompt();}
    })||null;
    const poseNav=Object.create(navigation,{
      templeCanStand:{value:(x,z,...args)=>wing?.attached?wing.stand(x,z):navigation.templeCanStand(x,z,...args)},
      templeGroundHeight:{value:(x,z,...args)=>wing?.floor(x,z)??navigation.templeGroundHeight(x,z,...args)}
    });
    motion=window.TemplePlayerMotion.create({player,navigation:poseNav,bedRequest:()=>villa.requestBed(),soakRequest:()=>villa.requestSoak(),isMounted:()=>!!companions.mountSubject||motorcycle.active(),canStart:kind=>!motorcycle.active()&&!rebirth.busy&&!flight.active&&(!companions.mountSubject||(kind==='run'&&!companions.transitioning))&&started&&!paused&&!profileOpen&&!shengbei?.isOpen&&!shengbei?.isAnimating&&!rituals.active&&!roomActivities?.isBusy&&!chess?.isBusy&&!network?.status.pendingComplete&&(!onlineMode||network?.canRoam),onRequest:stopPrayer,notice:toast});
    // Local chess match; no new room endpoint or server seat lease.
    chess=window.TempleStoneChessUI?.create({player,props:stoneChessProps,groundHeight,findPath,
      canMove:(x,z,id)=>!blocked(x,z,true,id),isAwaitingMovementAck:awaitingMovementAck,
      canStart:()=>!flight.active&&started&&!paused&&(!onlineMode||network?.canRoam)&&!profileOpen&&!shengbei?.isOpen&&!shengbei?.isAnimating&&!prayer&&!rituals.active&&!roomActivities?.isBusy&&!motion?.busy&&!companions.mountSubject&&!network?.status.pendingComplete&&!wishes.isOpen&&!guide.isOpen,
      onOpen:seat=>{keys.clear();releaseLook();setOverview(0);yaw=seat.yaw+Math.PI;pitch=.22;isMoving=false;},
      onClose:()=>{keys.clear();isMoving=false;},notice:toast
    })||null;
    function locateMat() {
      let result = null, best = 1.35;
      for (const m of world.mats) {
        const d = Math.hypot(player.root.position.x - m.x, player.root.position.z - m.z);
        if (d < best) { best = d; result = m; }
      }
      return result;
    }
    const wishes=TempleWishRibbon.create(T,world.scene,navigation,toast,uploadedProps?.treeReady);
    function atWishTree(){
      return started&&!paused&&!profileOpen&&!prayer&&!rituals.active&&!motion?.busy&&!roomActivities?.isBusy&&!chess?.isBusy&&!companions.mountSubject&&wishes.near(player.root.position);
    }
    function atFortuneGuide(){
      return started&&!paused&&!profileOpen&&!prayer&&!rituals.active&&!motion?.busy&&!roomActivities?.isBusy&&!chess?.isBusy&&!companions.mountSubject&&!shengbei?.isOpen&&guide.near(player.root.position);
    }
    function requestHallDecor(retry=false,inHall=insideRitualHall()){
      const decor=world.architecture?.decor;if(!decor||decor.state.ready||decor.state.disposed)return;
      const context={coreReady:decorCoreLoaded&&player.root.userData.outfitReady===true,entered:started&&!paused&&pageVisible,near:inHall};
      if(retry)decor.retry(context);else decor.request(context);
    }
    function updatePrompt() {
      if(flight.active||rebirth.busy){
        roomActivities?.setEnabled(false);
        $('interact').disabled=$('practice').disabled=$('offer-incense').disabled=true;
        targetRing.visible=false;return;
      }
      if(motorcycle.active()||started&&!paused&&motorcycle.near()&&readyToPet()){
        roomActivities?.setEnabled(false);targetRing.visible=false;
        const b=$('interact'),label=motorcycle.button();
        b.disabled=motorcycle.changing();b.dataset.label=label;b.setAttribute('aria-label',label);
        $('practice').disabled=$('offer-incense').disabled=true;
        $('interaction-label').textContent=label;$('interaction-note').textContent=motorcycle.hint();return;
      }
      updateLibraryFigure(player.root.position,overview===4&&viewedCeiling===pavilionCeilings.scripture,started&&!paused);
      if(!world.architecture.libraryArtworkReady){
        const {x,z}=player.root.position;
        const [west,east,back,front]=scriptureBounds;
        const distance=Math.hypot(Math.max(west-x,0,x-east),Math.max(back-z,0,z-front));
        if((overview===4&&viewedCeiling===pavilionCeilings.scripture)||(started&&!paused&&distance<20)){
          world.architecture.loadScriptureArtwork?.();
        }
      }
      requestHallDecor();
      nearest = locateMat();
      const busy=!!prayer||!!rituals.active||!!roomActivities?.isBusy||!!chess?.isBusy||!!shengbei?.isAnimating||!!network?.status.pendingComplete;
      roomActivities?.setEnabled(!chess?.isBusy&&!companions.mountSubject&&started&&!paused&&!profileOpen&&!motion?.busy&&!prayer&&!rituals.active&&!network?.status.pendingComplete&&(!nearest||roomActivities.isBusy));
      profilePanel?.setStarted(started&&!paused);profilePanel?.setBusy(busy||rebirth.busy||!network?.status.connected);
      const disconnected=onlineMode&&!network?.status.connected;
      const animal=companions.mountSubject||(!nearest&&!motion?.busy?care.select(atWishTree()):null);
      const petText=animal?care.describe(animal):null;
      $('interact').dataset.label=petText?.button||t('hud.bow');
      const guideNear=atFortuneGuide();
      const shengbeiNear=!!shengbei?.near(player.root.position);
      $('interact').disabled = !started || paused || profileOpen || busy || companions.transitioning || (animal?.spec.kind==='alpaca' && onlineMode && !network?.canRoam) || (!animal && !guideNear && !shengbeiNear && (!nearest || nearest.npc || disconnected));
      const ritualBlocked=!!companions.mountSubject||!started||paused||profileOpen||!!shengbei?.isOpen||!!shengbei?.isAnimating||!!rituals.active||!!roomActivities?.isBusy||!!chess?.isBusy||network?.status.pendingComplete||disconnected;
      $('practice').disabled=ritualBlocked||!insideRitualHall();
      $('offer-incense').disabled=ritualBlocked||study.active||!(insideRitualHall()||insideWealthHall()||insideStudy());
      $('practice').classList.toggle('active',rituals.active?.kind==='woodfish');
      $('offer-incense').classList.toggle('active',rituals.active?.kind==='incense');
      const statusElement=$('online-status'),status=network?.status;
      const waitingForRoom=!!(started&&!paused&&onlineMode&&status&&!status.canRoam);
      statusElement.classList.toggle('recovering',waitingForRoom);
      const statusText=waitingForRoom?t('联机已断开 · 正在重试'):status?.connected
        ?t('online.status',{room:status.room,players:remotes.size+1,online:Number.isFinite(status.online)?status.online:t('统计中')})
        :status?t(status.connecting?'正在走入联网佛堂…':'联机已断开 · 正在重试'):t(window.TEMPLE_CONFIG?.modeLabel||'online.local');
      if(statusElement.textContent!==statusText)statusElement.textContent=statusText;
      if(guideNear){$('interact').disabled=false;$('interact').dataset.label=guide.label();$('interaction-label').textContent=guide.label();$('interaction-note').textContent='';}
      else if(shengbeiNear){$('interact').disabled=false;$('interact').dataset.label='地藏王前 · 掷圣杯';$('interaction-label').textContent='地藏王前 · 掷圣杯';$('interaction-note').textContent='默念所问，双手掷出圣杯';}
      else if(network?.status.pendingComplete){$('interaction-label').textContent=t('正在保存善念');$('interaction-note').textContent=t('等记录完成，再继续礼佛');}
      else if(roomActivities?.isBusy){$('interaction-label').textContent=t(roomActivities.active?.kind==='tea'?'room.drinking':'room.reading');$('interaction-note').textContent=t('room.activityHelp');}
      else if(rituals.active){$('interaction-label').textContent=rituals.active.stage==='walking'?t('正在前往佛前'):rituals.active.kind==='woodfish'?t('正在敲木鱼'):t('正在上香合掌');$('interaction-note').textContent=t('请安住片刻，仪式会自动完成');}
      else if (prayer) { $('interaction-label').textContent = t('礼拜进行中'); $('interaction-note').textContent = t('prompt.praying.note'); }
      else if (nearest && nearest.npc) { $('interaction-label').textContent = t('此处已有香客'); $('interaction-note').textContent = t('请选一方空拜垫，轻声慢行'); }
      else if (nearest) { $('interaction-label').textContent = t('合掌 · 跪拜'); $('interaction-note').textContent = t('完成一次礼拜，功德 +10'); }
      else if (animal) { $('interaction-label').textContent=petText.title; $('interaction-note').textContent=''; }
      else if(atWishTree()){
        $('interact').disabled=false;$('interact').dataset.label=wishes.label();
        $('interaction-label').textContent=wishes.label();$('interaction-note').textContent='';
      }
      else if(['wenchang','villa'].includes(navigation.templeIndoorArea(player.root.position.x,player.root.position.z))){
        const labels=newRoomLabels[window.TempleI18n?.locale]||newRoomLabels['zh-CN'];
        const i=navigation.templeIndoorArea(player.root.position.x,player.root.position.z)==='villa'?2:0;
        $('interaction-label').textContent=labels[i];$('interaction-note').textContent=labels[i+1];
      }
      else if(['scripture','tea'].includes(navigation?.templeIndoorArea(player.root.position.x,player.root.position.z))){$('interaction-label').textContent=t(player.root.position.x<0?'room.scripture':'room.tea');$('interaction-note').textContent=t('room.return');}
      else if(!navigation?.templeIndoorArea(player.root.position.x,player.root.position.z)&&(player.root.position.z>11||Math.abs(player.root.position.x)>8)){$('interaction-label').textContent=t('exterior.explore');const p=player.root.position;$('interaction-note').textContent=t(Math.abs(p.x)<7&&p.z<74?'exterior.ramp':p.x>=0&&p.x<78&&p.z>73&&p.z<88?'exterior.path':'exterior.shore');}
      else { $('interaction-label').textContent = t('走近一方空拜垫'); $('interaction-note').textContent = t('中央一列的空拜垫正在等你'); }
      if(insideStudy()&&!guideNear&&!profileOpen&&!flight.active){
        if(study.active||(!prayer&&!rituals.active&&!network?.status.pendingComplete&&!animal)){
          $('interaction-label').textContent=study.copy(study.active?4:0);
          $('interaction-note').textContent=study.tip();
        }else if(rituals.active?.site==='wenchang'){
          $('interaction-label').textContent=study.copy(13);
        }
      }
      if(rebirth.near()&&readyToPet()&&!care.active&&!villa.approaching){
        $('interact').disabled=false;$('interact').dataset.label='转生';
        $('interaction-label').textContent='古井转生';
        $('interaction-note').textContent=stats.merit<600?'累计六百功德后可转生':'选择化身或更换衣装';
      }
      const prompt=$('interact');if(prompt.getAttribute('aria-label')!==prompt.dataset.label)prompt.setAttribute('aria-label',prompt.dataset.label);
      targetRing.visible = !!nearest && !nearest.npc && !rituals.active&&!roomActivities?.isBusy&&!chess?.isBusy;
      if (nearest) { targetRing.position.set(nearest.x,groundHeight(nearest.x,nearest.z)+.007,nearest.z); }
    }
    function startPrayer() {
      if(flight.active)return false;
      if (companions.mountSubject || !started || paused || profileOpen || prayer || motion?.busy || rituals.active || roomActivities?.isBusy || chess?.isBusy || network?.status.pendingComplete || (onlineMode&&!network?.status.connected)) return false;
      const mat = locateMat();
      if (!mat) { toast(t('请先走近一方空拜垫')); return false; }
      if (mat.npc) { toast(t('这方拜垫已有香客，请选空位')); return false; }
      if(mat===study.mat&&study.ready&&receiveBlessing())return true;
      if (blocked(mat.x, mat.z)) return false;
      keys.clear();
      prayer = { time: 0, alignTime: 0, aligning: true, mat, from: player.root.position.clone() };
      $('prayer-status').hidden = false; document.body.classList.add('praying');
      audio && audio.bell('start'); updatePrompt(); return true;
    }
    function stopPrayer() {
      if (!prayer) return;
      if(prayer.reception)study.end();
      prayer = null;
      $('prayer-status').hidden = true;
      document.body.classList.remove('praying');
      updatePrompt();
    }
    function finishPrayer() {
      if(onlineMode){if(network?.complete('pray'))study.submitted('pray');}
      else{study.submitted('pray');stats.count++; stats.merit += 10; stats.incense++; persist(); updateStats();}
      prayer.time = 0;
      if(prayer.mat===study.mat)stopPrayer();
      audio && audio.bell('complete');
      toast(onlineMode?t('礼拜圆满，正在记下这一份善念'):t('notice.prayerReward')+(saveAvailable?'':t('notice.sessionOnly')), 3.6);
      updatePrompt();
    }
    function setOverlay(mode) {
      flight.reset();
      $('overlay').dataset.mode=mode;
      if($('game').classList.contains('chat-open'))$('chat-close')?.click();
      stopPrayer();chess?.close();
      paused = true; audioEnvironment.active=false;audio?.update(0,false,audioEnvironment); releaseLook(); keys.clear(); dragging = null; $('overlay').hidden = false;
      $('welcome-title').dataset.i18n=mode==='help'?'help.title':'pause.title';
      $('welcome-copy').dataset.i18n=mode==='help'?'help.copy':'pause.copy';
      $('welcome-title').textContent = mode === 'help' ? t('在一呼一吸之间。') : t('歇一歇，再出发。');
      $('welcome-copy').textContent = mode === 'help' ? t('help.copy') : t('佛堂为你留了一盏灯。准备好了，就继续。');
      $('start').firstElementChild.dataset.i18n='welcome.resume';
      $('start').firstElementChild.textContent = t('welcome.resume');
      $('pause').textContent = '▶'; updatePrompt(); $('start').focus({preventScroll:true});
    }
    function entryLabel(key,busy){
      const button=$('start'),label=button.firstElementChild;
      button.setAttribute('aria-busy',String(busy));
      label.dataset.i18n=key;label.textContent=t(key);
    }

    // Stream the extension into the existing island. Movement and camera remain
    // attached to player.root, including when crossing the north doorway.
    let wing=null,wingLoading=false,wingRetry=0,wingHidden=false;
    function requestWing(){
      if(wing||wingLoading)return;
      if(performance.now()<wingRetry){
        if(entryPending&&gate?.enterPalace)setTimeout(requestWing,3600);
        return;
      }
      wingLoading=true;
      import(new URL('potala-tour/chambers-k1-r1.js?v=c05eb35f2ad41172bb10',document.baseURI).href).then(m=>{
        wing=m.extend({T,scene:world.scene,layout:navigation.palaceLayout,mainland:true,notify:toast});
      }).catch(e=>{wingRetry=performance.now()+3500;console.warn('北廊',e)}).finally(()=>{
        wingLoading=false;
        if(gate?.enterPalace&&entryPending&&!document.hidden){
          if(!wing){entryPending=false;gate.enterPalace=false;entryLabel('welcome.enter',false);toast('宫殿资源加载失败，请重试');return}
          if(!onlineMode||network?.canRoam)finishEntry();
        }
      });
    }
    function syncWing(dt,now){
      const p=player.root.position;
      if(started)requestWing();
      if(!wing)return;

      wing.tick(p,camera.position,dt,now);

    }
    function correctFloor(){
      const p=player.root.position;
      p.y=wing?.floor(p.x,p.z)??groundHeight(p.x,p.z);
    }
     function finishEntry() {
      if(gate?.enterPalace&&!wing){
        entryPending=true;entryLabel('online.connecting',true);
        requestWing();return;
      }
      if(gate?.enterPalace&&wing){
        gate.enterPalace=false;wing.spawn(player.root.position);
        yaw=Math.PI/2;player.root.rotation.y=-Math.PI/2;pitch=.12;
        wing.tick(player.root.position,camera.position,0,performance.now());
      }
      entryPending=false;entryLabel('welcome.resume',false);
      started = true; paused = false; lastTime = performance.now();
      audio?.setHallActive(!flight.active&&insideRitualHall());
      $('overlay').hidden = true; $('start').blur(); $('pause').textContent = 'Ⅱ'; updatePrompt();

    }
    function updateEntry(status){
      if(status.canRoam&&!document.hidden){finishEntry();return;}
      entryLabel(status.error?'online.retry':'online.connecting',true);
    }
    function enter() {
      if(entryPending)return;
      keys.clear();unlockAudio();
      if(!onlineMode||network?.canRoam){finishEntry();return;}
      entryPending=true;
      if(!network){entryPending=false;fatal(t('场景文件不完整，请完整解压后再打开 index.html。'));return;}
      updateEntry(network.status);
      if(!network.status.connecting)network.connect(identity,new URLSearchParams(location.search).get('room')||'auto');
    }
    $('start').addEventListener('click', enter);
    $('help').addEventListener('click', () => { if (started) setOverlay('help'); });
    $('pause').addEventListener('click', () => { if (!started) return; if (paused) enter(); else setOverlay('pause'); });
    $('sound').addEventListener('click', () => {
      muted = !muted; gate?.setMuted(muted); audio?.setMuted(muted);
      updateSoundButton();
      if (!muted) unlockAudio();
    });
    $('gate-sound')?.addEventListener('click',()=>{
      muted=gate?.muted??muted;audio?.setMuted(muted);updateSoundButton();
    });
    function callCrane(){
      if(motorcycle.active())return;
      if(flight.active){flight.toggleRide();return;}
      if(!readyToPet()||care.active){toast(window.TempleFlight.words()[12]);return;}
      if(!flight.begin(peerFlights.slot(network?.status.id)))return;
      if(villa.approaching)villa.cancelApproach();
      releaseLook();keys.clear();motion.reset();setOverview(0);
      $('temple-menu')?.removeAttribute('open');
      if($('game').classList.contains('chat-open'))$('chat-close')?.click();
      document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'flight'}));
      playerRing.visible=targetRing.visible=isMoving=false;
      updatePrompt();
    }
    function readyToPet(){
      return !motorcycle.active()&&!rebirth.busy&&!flight.active&&started&&!paused&&!profileOpen&&!prayer&&!motion?.busy&&!chess?.isBusy&&!rituals.active&&!roomActivities?.isBusy&&!network?.status.pendingComplete&&!companions.mountSubject&&!guide.isOpen&&!wishes.isOpen&&!shengbei?.isOpen&&!shengbei?.isAnimating&&(!onlineMode||network?.canRoam);
    }
    function greetCompanion(){
      if(!readyToPet()||isMoving||!pets.companion){toast(window.TempleCare.labels()[4]);return;}
      if(overview)setOverview(0);
      care.begin(pets.companion);
    }
    function petNearby() {
      if(flight.active)return false;
      if(!started||paused||profileOpen||shengbei?.isOpen||motion?.busy||prayer||rituals.active||roomActivities?.isBusy||chess?.isBusy||network?.status.pendingComplete)return false;
      if(companions.mountSubject){
        if(!companions.transitioning&&!companions.dismount(player))toast(companions.nearbyText(companions.mountSubject).blocked);
        keys.clear();return true;
      }
      if(locateMat())return false;
      const subject=care.select(atWishTree());
      if(subject?.spec.kind==='alpaca'){
        if(onlineMode&&!network?.canRoam)return false;
        if(companions.mount(subject,player)){motion.reset();keys.clear();}
        else toast(companions.nearbyText(subject).blocked);
        return true;
      }
      if(!subject||!readyToPet())return false;
      if(overview)setOverview(0);
      if(isMoving){toast(window.TempleCare.labels()[4]);return true;}
      return care.begin(subject);
    }
    function motorcycleInteract(){
      if(motorcycle.active()||motorcycle.near()&&readyToPet()){
        motorcycle.toggle();updatePrompt();return true;
      }
      return false;
    }
    $('interact').addEventListener('click', () => {
      unlockAudio();if(motorcycleInteract())return;
      if(rebirth.near()&&readyToPet()){rebirth.open();return;}
      if(atFortuneGuide()){guide.open(player.root.position);return;}
      if(shengbei?.near(player.root.position)){shengbei.open();return;}
      if(!petNearby()){if(atWishTree())wishes.open();else startPrayer();}
    });
    $('practice').addEventListener('click',()=>{stopPrayer();unlockAudio();rituals.start('woodfish');});
    $('offer-incense').addEventListener('click',()=>{stopPrayer();unlockAudio();rituals.start('incense',insideStudy()?'wenchang':insideWealthHall()?'wealth':'hall');});
    $('chat-input').addEventListener('focus', () => {stopPrayer();releaseLook();keys.clear();});
    document.addEventListener('temple-ui-open',event=>{
      stopPrayer();releaseLook();keys.clear();
      if(event.detail!=='weather')ambience?.closePanel?.();
      if(event.detail!=='chat'&&$('game').classList.contains('chat-open'))$('chat-close')?.click();
    });
    $('chat-form').addEventListener('submit', event => {
      event.preventDefault();
      if (!started || paused) return;
      const text = Array.from($('chat-input').value.trim()).slice(0, 40).join('');
      if (text) {
        if(onlineMode&&!network?.sendChat(text)){toast(t('文字还未发送，请等待连接恢复'));return;}
        if (speech) speech.element.remove();
        const element = document.createElement('div'); element.className = 'speech'; element.textContent = text;
        $('speech-layer').appendChild(element); speech = { element, expires: clock + 8, text };
        $('chat-input').value = '';
      }
      $('chat-input').blur(); keys.clear();
    });
    addEventListener('keydown', event => {
      if(rebirth.busy||event.defaultPrevented||event.isComposing||event.keyCode===229||shengbei?.isOpen||shengbei?.isAnimating||chess?.isBusy||wishes.isOpen||profileOpen||guide.isOpen||document.querySelector('dialog[open]')||roomActivities?.panelOpen||gate?.inLite)return;
      if((event.code==='Space'||event.code==='Enter')&&event.target?.closest?.('button:focus-visible,summary:focus-visible,a:focus-visible'))return;
      const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||'');
      if(entryPending&&!typing&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(event.code)){
        event.preventDefault();keys.add(event.code);return;
      }
      if (event.code === 'Escape') {
        if(villa.approaching){event.preventDefault();villa.cancelApproach();return;}
        if(overview>=5&&started&&!paused){event.preventDefault();setOverview(0);return;}
        const guest=$('guestbook-panel');
        if(guest&&!guest.hidden){event.preventDefault();$('guestbook-toggle')?.click();$('guestbook-toggle')?.focus();return;}
        event.preventDefault();
        if ($('game').classList.contains('chat-open')) { $('chat-close')?.click(); return; }
        if (typing) { document.activeElement?.blur(); return; }
        if (started) { if (paused) enter(); else setOverlay('pause'); } return;
      }
      if (typing) return;
      if (!started || paused) return;
      if(overview>=5&&!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code))return;
      if(event.code==='KeyF'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
        event.preventDefault();if(!event.repeat)callCrane();return;
      }
      if(flight.active){
        if(event.ctrlKey||event.metaKey||event.altKey)return;
        if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','KeyC','KeyR','ShiftLeft'].includes(event.code)){
          event.preventDefault();keys.add(event.code);
        }else if(!event.repeat&&event.code==='KeyL')flight.land();
        else if(!event.repeat&&event.code==='KeyB')flight.toShip();
        else if(!event.repeat&&event.code==='KeyH')flight.hold();
        else if(!event.repeat&&event.code==='KeyT')flight.tour();
        return;
      }
      if(motorcycle.active()){
        if(event.ctrlKey||event.metaKey||event.altKey)return;
        if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'].includes(event.code)){event.preventDefault();keys.add(event.code);}
        else if(event.code==='KeyE'&&!event.repeat){event.preventDefault();motorcycleInteract();}
        return;
      }
      if (prayer && !event.repeat && event.code !== 'KeyE') stopPrayer();
      if (event.code === 'Enter') { event.preventDefault(); releaseLook();keys.clear(); if($('chat-toggle'))$('chat-toggle').click();else $('chat-input').focus(); return; }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE'].includes(event.code)) event.preventDefault();
      if (event.repeat && ['KeyE','Space','KeyC','KeyZ','KeyG'].includes(event.code)) return;
      if(['Space','KeyC','KeyZ','KeyG'].includes(event.code)){event.preventDefault();motion.request({Space:'jump',KeyC:'sit',KeyZ:'lie',KeyG:'greet'}[event.code]);return;}
      if (event.code === 'KeyE') { if(motorcycleInteract())return;if(rebirth.near()&&readyToPet()){unlockAudio();rebirth.open();return;}if(atFortuneGuide()){unlockAudio();guide.open(player.root.position);return;} if(shengbei?.near(player.root.position)){unlockAudio();shengbei.open();return;} if(motion?.busy){motion.stand();return;}unlockAudio();if(!companions.mountSubject&&locateMat()&&!roomActivities?.isBusy&&!chess?.isBusy){startPrayer();return;}if(petNearby())return;if(atWishTree()){wishes.open();return;}if(roomActivities?.interact())return; startPrayer(); return; }
      keys.add(event.code);
    });
    addEventListener('keyup', event => keys.delete(event.code));
    addEventListener('blur', () => { keys.clear(); dragging = null; });
    addEventListener('pagehide',()=>{
      if(entryPending){entryPending=false;keys.clear();entryLabel(started?'welcome.resume':'welcome.enter',false);}
      chess?.reset();
      network?.disconnect();
    });
    function resumeDrawing(){
      surface.refresh();
      lastTime=fpsTime=performance.now();
      nextBackdropFrame=nextEcoFrame=frameCount=windowLongest=windowOver50=0;
    }
    addEventListener('pageshow',event=>{
      pageVisible=!document.hidden;
      if(pageVisible)resumeDrawing();
      if(event.persisted&&started)setOverlay('pause');
    });
    document.addEventListener('visibilitychange', () => {
      pageVisible = !document.hidden; keys.clear();
      if(pageVisible)resumeDrawing();
      if(pageVisible&&entryPending)updateEntry(network.status);
      if (!pageVisible && started && !paused) setOverlay('pause');
    });
    renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
    renderer.domElement.addEventListener('click',e=>{
      if(e.button!==0||!started||paused||profileOpen||chess?.isBusy||e.pointerType==='touch')return;
      if(flight.active)return;
      if(suppressSceneClick){suppressSceneClick=false;return;}
      if(roomActivities?.handleSceneClick(e,camera,renderer.domElement)||roomActivities?.isBusy||chess?.isBusy)return;
    });
    // The cursor stays visible. Legacy lock events must never clear held movement.
    document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===renderer.domElement)document.exitPointerLock?.();});
    document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target?.closest?.('#touch-controls,#motion-controls,#interact'))return;if(e.target?.closest?.('button,input,select,textarea'))releaseLook();});
    let petTap=null;
    renderer.domElement.addEventListener('pointerdown', e => {
      petTap=!overview&&e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
      if(e.pointerType==='touch'&&(e.clientX<innerWidth*.45||dragging))return;
      if ((e.button === 0 || e.pointerType === 'touch') && started && !paused && !profileOpen&&!chess?.isBusy&&!roomActivities?.panelOpen) { e.preventDefault();if(overview)setOverview(0);suppressSceneClick=false;dragging = { x: e.clientX, y: e.clientY,startX:e.clientX,startY:e.clientY,moved:false,pointerId:e.pointerId,pointerType:e.pointerType }; renderer.domElement.setPointerCapture(e.pointerId); }
    });
    renderer.domElement.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId!==dragging.pointerId || paused || document.pointerLockElement===renderer.domElement) return;
      if(!dragging.moved&&Math.hypot(e.clientX-dragging.startX,e.clientY-dragging.startY)<4)return;
      if(flight.active){
        flight.drag(e.clientX-dragging.x,e.clientY-dragging.y);
        dragging.x=e.clientX;dragging.y=e.clientY;dragging.moved=true;return;
      }
      yaw -= (e.clientX - dragging.x) * .004;
      pitch = T.MathUtils.clamp(pitch + (e.clientY - dragging.y) * .003, -.28, .95);
      dragging.x=e.clientX;dragging.y=e.clientY;dragging.moved=true;
    });
    const endDrag = e => {if(dragging&&e.pointerId===dragging.pointerId){if(dragging.moved&&dragging.pointerType!=='touch')suppressSceneClick=true;dragging=null;}};
    renderer.domElement.addEventListener('pointerup',e=>{
      const tap=petTap;petTap=null;
      if(!tap||tap.id!==e.pointerId||dragging?.moved||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6||!readyToPet()||overview||isMoving)return;
      const pet=care.pick(e,camera,renderer.domElement);
      if(pet){suppressSceneClick=true;care.begin(pet);}
    });
    renderer.domElement.addEventListener('pointerup', endDrag);
    renderer.domElement.addEventListener('pointercancel', endDrag);
    renderer.domElement.addEventListener('lostpointercapture',endDrag);
    renderer.domElement.addEventListener('wheel', e => { e.preventDefault(); if(flight.active)return; distance = T.MathUtils.clamp(distance + e.deltaY * .004, 3.7, 8.5); }, { passive: false });
    document.querySelectorAll('[data-move]').forEach(button => {
      button.addEventListener('pointerdown', e => { e.preventDefault(); if (started && !paused && !profileOpen) { stopPrayer(); keys.add(button.dataset.move); button.setPointerCapture(e.pointerId); } });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, () => keys.delete(button.dataset.move)));
    });
    addEventListener('resize', () => { releaseLook();surface.refresh(); });
    const remoteHead=new T.Vector3();
    const target = new T.Vector3(), desiredCamera = new T.Vector3(), projected = new T.Vector3();
    const cameraOffsets=[[0,0,0],[.18,0,0],[-.18,0,0],[0,.18,0],[0,0,.18],[0,0,-.18]].map(p=>new T.Vector3(...p));
    let cameraObstructed=false,cameraAvoidAngle=0;
    const rayStart=new T.Vector3(),rayEnd=new T.Vector3(),rayDirection=new T.Vector3(),roomDirection=new T.Vector3();
    const cameraEye=new T.Vector3(),angleCandidate=new T.Vector3(),bestCandidate=new T.Vector3();
    const predictedView={from:new T.Vector3(),to:new T.Vector3(),result:new T.Vector3(),valid:false,obstructed:false};
    const renderedView={from:new T.Vector3(),to:new T.Vector3(),result:new T.Vector3(),valid:false,obstructed:false};
    const avoidanceAngles=[-.5,.5,-1,1,-1.5,1.5,Math.PI];
    const avoidanceViews=new Map([0,...avoidanceAngles].map(angle=>[angle,{
      from:new T.Vector3(),to:new T.Vector3(),result:new T.Vector3(),valid:false,obstructed:false
    }]));
    let exteriorCameraReady=false;
    const roomCameraRay=new T.Ray(),roomCameraHit=new T.Vector3();
    // The garden references the live room, coastal trunks and furniture list.
    const villaPlan=navigation.villaLayout, movingBoxes=[];
    let villaReach=null;
    function placeCameraBox(box,b){
      box.min.set(b.x-b.hx,b.y-b.hy,b.z-b.hz);
      box.max.set(b.x+b.hx,b.y+b.hy,b.z+b.hz);
      return box;
    }
    const roomCameraBoxes=(garden?.cameraObstacles ?? navigation.roomColliders.cameraObstacles)
      .concat(villaPlan?villa.cameraObstacles:[]).map(b=>{
        const box=placeCameraBox(new T.Box3(),b);
        if(b.dynamic)movingBoxes.push({box,b});
        return box;
      });
    function updateCameraDoors(){
      let changed=false;
      for(const {box,b} of movingBoxes){
        if(box.min.x===b.x-b.hx&&box.min.y===b.y-b.hy&&box.min.z===b.z-b.hz)continue;
        placeCameraBox(box,b);changed=true;
      }
      if(changed){
        predictedView.valid=renderedView.valid=false;
        for(const view of avoidanceViews.values())view.valid=false;
      }
    }
    const cameraSweep=new T.Box3(),nearbyCameraBoxes=[];
    function roomClearDistance(from,to){const d=roomDirection.subVectors(to,from),length=d.length();if(length<.001)return length;roomCameraRay.set(from,d.divideScalar(length));let safe=length;for(const box of nearbyCameraBoxes){const hit=roomCameraRay.intersectBox(box,roomCameraHit);if(hit){const distance=from.distanceTo(hit);if(distance>.03&&distance<safe)safe=Math.max(.12,distance-.22);}}return safe;}

    function protectCamera(eye,point,cache){
      if(cache?.valid&&cache.from.equals(eye)&&cache.to.equals(point)){
        point.copy(cache.result);cameraObstructed ||= cache.obstructed;return;
      }
      if(cache){cache.from.copy(eye);cache.to.copy(point);}
      const direction=rayDirection.subVectors(point,eye),length=direction.length();
      let safe=length;
      // All six parallel rays stay inside this swept box, including both ends.
      cameraSweep.min.copy(eye).min(point);cameraSweep.max.copy(eye).max(point);
      cameraSweep.expandByScalar(.18);nearbyCameraBoxes.length=0;
      for(const box of roomCameraBoxes)if(cameraSweep.intersectsBox(box))nearbyCameraBoxes.push(box);
      for(const offset of cameraOffsets){
        rayStart.copy(eye).add(offset);rayEnd.copy(point).add(offset);
        safe=Math.min(safe,roomClearDistance(rayStart,rayEnd));
        if(exteriorCameraReady)safe=Math.min(safe,exterior.clearDistance(rayStart,rayEnd));
      }
      if(safe<length){point.copy(eye).addScaledVector(direction.normalize(),safe);cameraObstructed=true;}
      if(cache){cache.result.copy(point);cache.obstructed=safe<length;cache.valid=true;}
    }
    function updateCamera(dt, immediate = false) {
      if(wing?.attached&&!flight.active&&!overview){
        player.root.visible=wing.follow(player.root.position,camera,yaw,pitch,distance,dt);
        wingHidden=!player.root.visible;playerRing.visible=player.root.visible;
        return;
      }
      if(wingHidden){player.root.visible=true;wingHidden=false}
      const p = player.root.position;
      const lookingUp=overview===4,exteriorView=flight.active||overview>0&&!lookingUp;
      const indoor=lookingUp||!!navigation?.templeIndoorArea(reviewCamera?.position[0]??p.x,reviewCamera?.position[2]??p.z);
      const outside=!indoor&&(p.z>10||p.z< -24||Math.abs(p.x)>8);
      const haze=ambience?.state?.haze??.0015;
      // Preserve aerial navigation range and the clear approach to the altar.
      world.scene.fog.density=lookingUp?.006:overview===2?haze*.28:exteriorView?haze*.47:outside?haze:.010;
      if(ambience&&indoor&&!exteriorView)world.scene.fog.color.set(0x4c3b2c);
      // Three tracks shadow-casting light counts when reusing programs. Drop
      // the count to zero with the render budget, even before leaving the hall.
      const shadows=renderer.shadowMap.enabled;
      for(const light of world.lights)if(light.isDirectionalLight)light.castShadow=shadows&&indoor&&!exteriorView&&light.userData?.hallShadow===true;
      for(const light of world.scene.children)if(light.isDirectionalLight&&light.layers.mask===2&&!light.userData?.weatherManaged)light.castShadow=shadows&&(!indoor||exteriorView);
      if(lookingUp&&viewedCeiling&&!reviewCamera){viewedCeiling.aimCamera(camera);return;}
      const fov=layout.camera.fov??65;
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
      if(flight.active){flight.cameraView(camera,dt);return;}
      if(rebirth.cameraView())return;
      if(!reviewCamera&&study.directCamera(dt,immediate))return;
      if(reviewCamera){camera.position.fromArray(reviewCamera.position);camera.lookAt(new T.Vector3().fromArray(reviewCamera.target));camera.updateMatrixWorld();return;}
      if(overview===5){herd.view(camera,dt);return;}
      // A fixed point beside the eastern trail allows direct comparisons
      // across screens without moving the player or changing the room.
      if(overview===6){
        const h=navigation.islandHeight(19,112);
        camera.position.set(19,h+1.23,112);
        camera.lookAt(31,h+2.16,132);camera.updateMatrixWorld();return;
      }
      if(overview===3){
        const lookout=ambience.coastalLookout;
        camera.position.copy(lookout.position);camera.lookAt(lookout.target);camera.updateMatrixWorld();return;
      }
      if(overview){if(overview===2)desiredCamera.set(270,160+layout.assetOffsetY,440);else{const fit=Math.max(104,68/(Math.tan(camera.fov*Math.PI/360)*camera.aspect));desiredCamera.set(0,11.2+fit*.18,6+fit);}if(immediate)camera.position.copy(desiredCamera);else camera.position.lerp(desiredCamera,1-Math.exp(-dt*4));if(overview===2)camera.lookAt(0,-55+layout.assetOffsetY,135);else camera.lookAt(0,8+layout.assetOffsetY,6);camera.updateMatrixWorld();return;}
      const foyer=Math.abs(p.x)<5.3?T.MathUtils.smoothstep(p.z,9,12)*T.MathUtils.smoothstep(17-p.z,0,2.4):0;
      const inChair=motorcycle.kind()==='palanquin';
      const availableDistance=inChair?Math.max(6.2,distance,Math.min(10.2,4.1/camera.aspect)):distance-foyer*Math.max(0,distance-5.45);
      const cameraDistance=roomActivities?.isBusy?Math.min(availableDistance,4.8):availableDistance;
      const aimHeight=inChair?.68:motion?.action==='sit'||motion?.action==='lie'?.65:indoor&&!['scripture','tea','villa','wenchang'].includes(navigation.templeIndoorArea(p.x,p.z))&&!roomActivities?.isBusy&&!chess?.isBusy?(layout.camera.hallTargetHeight??2.7):layout.camera.targetHeight;
      desiredCamera.set(p.x + Math.sin(yaw) * cameraDistance * Math.cos(pitch), p.y+layout.camera.eyeHeight + Math.sin(pitch) * cameraDistance, p.z + Math.cos(yaw) * cameraDistance * Math.cos(pitch));
      // A low side view keeps both the pet and the reaching hand in frame.
      // Blend out on movement without altering the player's control direction.
      if(care.zoom>.001){
        const offset=care.viewAngle;
        const radius=Math.max(3.65,2.35/camera.aspect);
        desiredCamera.lerp(angleCandidate.set(care.focus.x+Math.sin(offset)*radius,
          p.y+1.38,care.focus.z+Math.cos(offset)*radius),care.zoom);
      }
      const cameraFloor=groundHeight(desiredCamera.x,desiredCamera.z);if(Number.isFinite(cameraFloor))desiredCamera.y=Math.max(desiredCamera.y,cameraFloor+.5);
      const terrainBounds=navigation.islandLandscape;
      desiredCamera.x = T.MathUtils.clamp(desiredCamera.x,terrainBounds.x0+5,terrainBounds.x0+(terrainBounds.columns-1)*terrainBounds.step-5);
      desiredCamera.z = T.MathUtils.clamp(desiredCamera.z,terrainBounds.z0+5,terrainBounds.z0+(terrainBounds.rows-1)*terrainBounds.step-5);
      cameraObstructed=false;
      const eye=cameraEye.set(p.x,p.y+1.6,p.z);
      // Room walls/furniture provide camera collision as soon as the scene
      // exists. Refresh stationary-camera results when the exterior index arrives.
      if(!exteriorCameraReady&&exterior?.state.ready){
       exteriorCameraReady=true;predictedView.valid=false;renderedView.valid=false;
      }
      updateCameraDoors();
      protectCamera(eye,desiredCamera,predictedView);
      // The villa has narrow aisles on both sides of the entrance. A side
      // orbit there can reverse the on-screen direction of a held thumbstick.
      const bounds=villaPlan?.bounds;
      const villaFollow=bounds&&p.x>=bounds[0]-4&&p.x<=bounds[1]+4&&
        p.z>=bounds[2]-4&&p.z<=bounds[3]+4&&care.zoom<=.001;
      if(villaFollow)cameraAvoidAngle=0;
      else if(exteriorCameraReady){
       if(eye.distanceTo(desiredCamera)<3.1){
        let best=null,bestScore=-Infinity;
        for(const angle of [cameraAvoidAngle,...avoidanceAngles]){
         const candidate=angleCandidate.set(p.x+Math.sin(yaw+angle)*cameraDistance*Math.cos(pitch),p.y+1.6+Math.sin(pitch)*cameraDistance,p.z+Math.cos(yaw+angle)*cameraDistance*Math.cos(pitch));
         const anglePenalty=Math.abs(angle)*.5,switchPenalty=angle===cameraAvoidAngle?0:.2;
         // Collision can only shorten a candidate. Its unobstructed score
         // is an upper bound and ties keep the earlier candidate.
         if(eye.distanceTo(candidate)-anglePenalty-switchPenalty<=bestScore)continue;
         protectCamera(eye,candidate,avoidanceViews.get(angle));
         const length=eye.distanceTo(candidate),score=length-anglePenalty-switchPenalty;
         if(score>bestScore){bestScore=score;best={candidate:bestCandidate.copy(candidate),angle,length};}
        }
        if(best&&best.length>eye.distanceTo(desiredCamera)+.4){desiredCamera.copy(best.candidate);cameraAvoidAngle=best.angle;}
       }else cameraAvoidAngle=0;
      }
      if(!villaFollow) villaReach=null;
      if(immediate||snapAfterVisit){camera.position.copy(desiredCamera);snapAfterVisit=false;villaReach=null;}
      else if(!villaFollow)camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * 7));
      let closeView=0;
      if(villaFollow){
        // Compress immediately against a wall, but ease back as doors open.
        // Damp only the radius, never the heading selected by mouse or touch.
        const reach=eye.distanceTo(desiredCamera);
        villaReach=villaReach===null?reach:Math.min(reach,T.MathUtils.lerp(villaReach,reach,1-Math.exp(-dt*7)));
        camera.position.lerpVectors(eye,desiredCamera,villaReach/Math.max(.001,reach));
        closeView=1-T.MathUtils.smoothstep(villaReach,.4,2.4);
        camera.position.y+=closeView*.94;
      }
      protectCamera(eye,camera.position,renderedView);
      if(!villaFollow&&eye.distanceTo(camera.position)<2.2&&eye.distanceTo(desiredCamera)>3.2)camera.position.copy(desiredCamera);
      const finalFloor=groundHeight(camera.position.x,camera.position.z);if(Number.isFinite(finalFloor))camera.position.y=Math.max(camera.position.y,finalFloor+.5);
      const ahead=.8+closeView*1.65;
      target.set(p.x - Math.sin(yaw) * ahead, p.y+aimHeight, p.z - Math.cos(yaw) * ahead); if(care.zoom>.001)target.lerp(care.focus,care.zoom);camera.lookAt(target);
      camera.updateMatrixWorld();
    }
    function updateLabels() {
      player.head.getWorldPosition(projected);
      projected.y += .48;
      projected.project(camera);
      const visible = projected.z < 1 && projected.z > -1 && camera.position.distanceToSquared(player.root.position)<676;
      $('player-label').style.display = visible && !speech ? '' : 'none';
      $('player-label').style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
      $('player-label').style.top = `${(-projected.y * .5 + .5) * innerHeight}px`;
      $('player-label').textContent = t('player.you',{name:identity.name});
      if (speech) {
        speech.element.style.display = visible ? '' : 'none';
        speech.element.style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
        speech.element.style.top = `${(-projected.y * .5 + .5) * innerHeight - 6}px`;
        if (clock > speech.expires) { speech.element.remove(); speech = null; }
      }
    }
    function updatePlayer(dt) {
      if(flight.active){isMoving=false;flight.update(dt,clock);return;}
      correctFloor();
      const stick = window.TempleTouchInput;
      if(motorcycle.active()){
        const can=(!onlineMode||network?.canRoam)&&!profileOpen&&!guide.isOpen&&!wishes.isOpen&&!shengbei?.isOpen&&!$('game').classList.contains('chat-open');
        const up=Number(keys.has('KeyW')||keys.has('ArrowUp')),down=Number(keys.has('KeyS')||keys.has('ArrowDown')),
          right=Number(keys.has('KeyD')||keys.has('ArrowRight')),left=Number(keys.has('KeyA')||keys.has('ArrowLeft'));
        isMoving=motorcycle.update(dt,clock,{forward:can?up-down-(stick?.y||0):0,side:can?right-left+(stick?.x||0):0,brake:!can||keys.has('Space')});
        return;
      }
      motorcycle.update(dt,clock,{forward:0,side:0,brake:false});
      if (prayer && (stick?.x || stick?.y)) stopPrayer();
      if(onlineMode&&!network?.canRoam){isMoving=false;return;}
      if(companions.transitioning){isMoving=false;return;}
      if(chess?.isBusy){isMoving=false;return;}
      if(roomActivities?.isBusy){isMoving=false;roomActivities.update(dt,clock);return;}
      if(wishes.isOpen||profileOpen||guide.isOpen||shengbei?.isOpen){isMoving=false;player.pose(clock,false);return;}
      if(shengbei?.isAnimating){isMoving=false;return;}
      if(prayer&&network?.status.pendingComplete){isMoving=false;player.hideProps();player.pose(clock,false);return;}
      if(rituals.active){rituals.update(dt,clock);$('prayer-status').hidden=rituals.active?.stage!=='acting';if(rituals.active?.stage==='acting'){$('prayer-word').textContent=rituals.active.kind==='woodfish'?t('木鱼静心'):t('敬香合掌');$('prayer-progress').style.width=`${rituals.progress*100}%`;}return;}
      if(prayer?.reception){
        isMoving=false;
        if(!study.active||!study.step(dt,clock,prayer)){stopPrayer();return;}
        $('prayer-word').textContent=study.tip();
        $('prayer-progress').style.width=Math.min(100,study.elapsed/8.85*100)+'%';
        return;
      }
      if (prayer) {
        isMoving = false;
        player.root.rotation.y = Math.PI;
        if (prayer.aligning) {
          prayer.alignTime = Math.min(PRAYER_ALIGN_DURATION, prayer.alignTime + dt);
          const align = T.MathUtils.smoothstep(prayer.alignTime, 0, PRAYER_ALIGN_DURATION);
          player.root.position.x = T.MathUtils.lerp(prayer.from.x, prayer.mat.x, align);
          player.root.position.z = T.MathUtils.lerp(prayer.from.z, prayer.mat.z, align);
          player.root.position.y = groundHeight(player.root.position.x,player.root.position.z);
          player.pose(clock, false, 0);
          $('prayer-progress').style.width = '0%';
          $('prayer-word').textContent = t('合掌静心');
          // Only advertise a prayer once its position is on the authoritative mat.
          if (prayer.alignTime >= PRAYER_ALIGN_DURATION) prayer.aligning = false;
          return;
        }
        prayer.time += dt;
        const p = Math.min(1, prayer.time / PRAYER_DURATION);
        player.pose(clock, false, p);
        $('prayer-progress').style.width = `${p * 100}%`;
        $('prayer-word').textContent = p < .18 ? t('合掌静心') : p < .42 ? t('缓缓下拜') : p < .70 ? t('静心礼拜') : p < .90 ? t('缓缓起身') : t('礼拜圆满');
        if (p >= 1) finishPrayer();
        return;
      }
      let forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
      let side = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      forward-=window.TempleTouchInput?.y||0;side+=window.TempleTouchInput?.x||0;
      const length = Math.hypot(forward, side); isMoving = length > 1e-5;
      if(motion.update(dt,clock,isMoving)){isMoving=false;return;}
      if(villa.approaching){
        const approaching=villa.stepApproach(dt,clock,isMoving||motion.busy);
        if(approaching!==null){isMoving=approaching;return;}
      }
      const running=isMoving;
      const moveSpeed=companions.mountSubject ? companions.rideSpeed(dt,running,isMoving)
        : navigation.PLAYER_MOTION.runSpeed;
      if (isMoving) {
        if(overview)setOverview(0);
        forward /= length; side /= length;
        const vx = (side * Math.cos(yaw) - forward * Math.sin(yaw)) * moveSpeed * dt;
        const vz = (-forward * Math.cos(yaw) - side * Math.sin(yaw)) * moveSpeed * dt;
        const position = player.root.position;
        const fromX=position.x,fromZ=position.z;
        if(!wing?.move(position,vx,vz)){
        if (!blocked(position.x + vx, position.z) && companions.canRideTo(position.x+vx,position.z,player.root.rotation.y)) position.x += vx;
        if (!blocked(position.x, position.z + vz) && companions.canRideTo(position.x,position.z+vz,player.root.rotation.y)) position.z += vz;
        }
        const facing = Math.atan2(vx, vz);
        const difference = Math.atan2(Math.sin(facing - player.root.rotation.y), Math.cos(facing - player.root.rotation.y));
        const nextYaw=player.root.rotation.y+difference*Math.min(1,dt*12);
        if(companions.canRideTo(position.x,position.z,nextYaw))player.root.rotation.y=nextYaw;
        isMoving=Math.hypot(position.x-fromX,position.z-fromZ)>1e-7;
        if(isMoving&&!companions.mountSubject&&motion.action!=='jump')world.landscape?.trackWalk(fromX,fromZ,position.x,position.z,clock);
        if(isMoving)footsteps += dt;
        if (footsteps > .40) { footsteps = 0; audio && audio.step(); }
      }
      correctFloor();
      if(companions.mountSubject)return;
      if(!motion.pose(running)){player.hideProps();player.pose(clock,isMoving);}
    }
    // This build shares instanced trees between the coast and the rainforest.
    // Cull only their draw batches, never the terrain, collision or distant views.
    const groveBounds=[],groveMeshes=[],groveView=new T.Frustum(),viewProjection=new T.Matrix4();
    world.landscape?.treesReady?.then(()=>{
      const land=world.landscape;
      if(!land?.state.rainforest?.ready)return;
      const cells=new Map();
      for(const tree of navigation.islandTrees){
        const key=Math.floor(tree.x/36)+','+Math.floor(tree.z/36);
        let bounds=cells.get(key);
        if(!bounds){bounds=new T.Box3();cells.set(key,bounds);}
        const y=navigation.islandHeight(tree.x,tree.z);
        bounds.expandByPoint(new T.Vector3(tree.x,y,tree.z));
        bounds.expandByPoint(new T.Vector3(tree.x,y+tree.height,tree.z));
      }
      for(const bounds of cells.values())groveBounds.push(bounds.expandByScalar(10));
      for(const mesh of land.root.children)if(mesh.isInstancedMesh&&mesh.name.startsWith('Rainforest '))groveMeshes.push(mesh);
    });
    let nextEcoFrame=0,firstFrameDrawn=false;
    let nextBackdropFrame=0, nextWorshipperPose=0;
    let frameCount=0,fpsTime=performance.now(),measuredFPS=0,nextPromptUpdate=0;
    let windowLongest=0,windowOver50=0,lastFrameWindow={longestMs:0,over50ms:0};
    function frame(now) {
      requestAnimationFrame(frame);
      if(!pageVisible||!surface.begin(camera,now))return;
      if(!paused&&gate?.eco){
        if(surface.pending)nextEcoFrame=now;
        if(now+1<nextEcoFrame)return;
        nextEcoFrame=Math.max(now,nextEcoFrame)+1000/30;
      }
      if(paused&&!surface.pending&&now<nextBackdropFrame)return;
      if(paused)nextBackdropFrame=now+(started?500:200);
      const frameMs=Math.max(0,now-lastTime);
      const dt=Math.min(frameMs/1000,.05);lastTime=now;
      if(started&&!paused){windowLongest=Math.max(windowLongest,frameMs);if(frameMs>50)windowOver50++;}
      if(!pageVisible)return;
      if (!paused && pageVisible) {
        for(const door of world.architecture.pavilionDoors)door.update(dt,flight.active?flight.origin:player.root.position,remotes.values());
        clock += dt;
        if(started){
          if(roomClockOffset!==null)voyage.syncClock?.(now+roomClockOffset,clock);
          voyage.update(dt,clock,camera.position,effectsLevel());
        }
        if(study.incense||study.bow||study.pending){
          if(!insideStudy()||flight.active)study.clear();
          else if(study.armed&&!prayer&&!network?.status.pendingComplete)receiveBlessing();
        }
        updatePlayer(dt);
      }
      audioEnvironment.position=player.root.position;audioEnvironment.indoors=wing?.indoors||!flight.active&&!!navigation.templeIndoorArea(player.root.position.x,player.root.position.z);audioEnvironment.active=started&&!paused;audioEnvironment.weather=ambience?.state.weather||'clear';
      audio?.update(dt,audioEnvironment.active&&!flight.active&&insideRitualHall(),audioEnvironment);
      if(network?.canRoam&&network.status.flightProtocol===1)network.sendFlight?.(flight.active?flight.sample():palaceSample());
      if(network?.canRoam){network.sendState(wing?.anchor|| (flight.active?flight.home:{x:player.root.position.x,z:player.root.position.z,yaw:player.root.rotation.y,action:(network.status.vehicleProtocol===1&&motorcycle.action())||(chess?.isBusy?chess.action:prayer?(prayer.aligning?'walk':'pray'):rituals.active?rituals.action:roomActivities?.active?roomActivities.action:shengbei?.isAnimating?'shengbei':motion?.action||(isMoving&&!paused?(villa.approaching?'walk':'run'):'idle')),progress:prayer?Math.min(1,prayer.time/PRAYER_DURATION):roomActivities?.active?roomActivities.progress:shengbei?.isAnimating?shengbei.progress:motion?.action?motion.progress:rituals.progress}));}
      if (!paused && now>=nextWorshipperPose) {
       nextWorshipperPose=now+50;
       npcs.forEach(npc => {
        if(!npc.root.visible)return;
        const cycle = (clock + npc.phase) % 12.5;
        npc.pose(clock + npc.phase, false, cycle < PRAYER_DURATION ? cycle / PRAYER_DURATION : null);
      });
      }
      if(started&&!paused&&!flight.active)guide.update(dt,player.root.position,clock,!prayer&&!rituals.active&&!roomActivities?.isBusy&&!chess?.isBusy&&!profileOpen&&!guide.isOpen&&!shengbei?.isOpen&&!shengbei?.isAnimating,camera);
      const stormEvent=ambience?.update(dt,started?clock:now/1000,player.root.position,camera.position);if(stormEvent?.thunder&&audioEnvironment.active)audio?.thunder(stormEvent.thunder);
      garden?.update(dt,clock,player.root.position);
      const freeVisit=started&&!paused&&!motorcycle.active()&&!flight.active&&!overview&&!profileOpen&&!prayer&&!rituals.active&&!roomActivities?.isBusy&&!chess?.isBusy&&!guide.isOpen&&!wishes.isOpen&&!companions.mountSubject&&!shengbei?.isOpen&&!shengbei?.isAnimating;
      wenchang.update(dt,clock,player,started&&!paused&&!overview);
    hallMusic.update(player,audioEnvironment.active&&!flight.active);
      villa.update(dt,clock,player,freeVisit&&!motion?.busy&&(!onlineMode||network?.canRoam)&&!$('temple-menu')?.open);
      if(motion?.action==='sit'||player.root.userData.atTable)
        villa.showSeat(player,player.root,motion?.action,clock,motion?.diagnostics?.().blend??1);
      if(started&&!paused){
        companions.update(dt,clock,flight.active?flight.origin:player.root.position);
        companions.updateRide(dt,clock,player,isMoving,isMoving,(x,z)=>(!onlineMode||network?.canRoam)&&!blocked(x,z));
        if(!flight.active)pets.update(dt,player.root);
        care.update(dt,clock,camera,!isMoving&&readyToPet());
        herd.update(dt,clock,flight.active?flight.origin:player.root.position,flight.active?null:pets.companion?.anchor.position,
          camera.position,effectsLevel(),ambience?.state,overview===5,!!companions.mountSubject);
      }
      // Synced prayer tree visual update.
      uploadedProps?.update(started?clock:now/1000,dt,started&&!paused&&!chess?.isBusy?player.root.position:null,camera.position,effectsLevel());
      if (!paused || !started) world.update(started ? clock : now / 1000, dt, started ? player.root.position : null,camera.position,effectsLevel());
      shengbei?.update(dt);
      if(started&&!paused){rituals.updateIncense?.(dt);replacementStatue?.updateBlessing?.(dt);}
      playerRing.position.x = player.root.position.x; playerRing.position.z = player.root.position.z;
      playerRing.position.y = player.root.position.y+.017;
      playerRing.material.opacity = prayer ? .18 : .45;
      targetRing.material.opacity = .5 + Math.sin(clock * 2) * .14;
      chess?.update(started&&!paused?dt:0,clock,camera.position);
      motion?.render();
      rebirth.update(started&&!paused?dt:0,now,freeVisit);
      if(!flight.active)playerRing.visible=!rebirth.active&&!motorcycle.active();
      syncWing(dt,now);updateCamera(dt); updateLabels();
      if(rebirth.active)$('player-label').style.display='none';
      if(now>=nextPromptUpdate){updatePrompt();nextPromptUpdate=now+100;}
      exterior?.focusShadows(camera.position);
      world.landscape?.updateView(camera.position);
      for(const npc of npcs)npc.root.visible=camera.position.distanceToSquared(npc.root.position)<2025;
      camera.updateMatrixWorld();
      if(groveMeshes.length){
        let showTrees=!!overview||!!reviewCamera||!navigation.templeIndoorArea(player.root.position.x,player.root.position.z);
        if(!showTrees){
          groveView.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
          for(const bounds of groveBounds)if(groveView.intersectsBox(bounds)){showTrees=true;break;}
        }
        for(const mesh of groveMeshes)mesh.visible=showTrees;
      }
      chooseRemoteDetail(now);
      peerFlights.prepare(now);
      const refreshRemoteLabels=remotes.size<=6||now>=nextRemoteLabels;
      const hideNames=$('game').classList.contains('hide-player-text');
      if(refreshRemoteLabels)nextRemoteLabels=now+100;
      crowd?.begin();
      for(const r of remotes.values()){
        if(!vehicleAction(r))clearRemoteVehicle(r);
        if(r.ride){if(r.pathQueue)r.pathQueue.length=0;peerFlights.draw(r,dt,now,exterior);rebirth.drawPeer(r,dt,now);continue;}
        const root=r.anchor,position=root.position;
        const palaceVisible=r.palace?drawScenePeer(r,now):true;
        const q=r.pathQueue;
        if(q?.length){
          while(q.length>1&&q[1].t<=now)q.shift();
          const a=q[0],b=q[1]||a,u=a===b?1:Math.max(0,Math.min(1,(now-a.t)/(b.t-a.t)));
          position.x=a.x+(b.x-a.x)*u;position.z=a.z+(b.z-a.z)*u;
          position.y=groundHeight(position.x,position.z);
          root.rotation.y=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*u;
          if(q.length===1)q.length=0;
        }
        const lieStep=dt/navigation.PLAYER_MOTION.transitionSeconds;
        if(r.action==='lie')r.lieBlend=Math.min(1,(r.lieBlend||0)+lieStep);
        else r.lieBlend=r.action==='idle'?Math.max(0,(r.lieBlend||0)-lieStep):0;
        // Preserve the last visible grip across detail switches. Snapshot it
        // before either the skinned actor or instanced palms let go.
        const planting=r.action==='incense'&&r.progress>=.63&&!r.inserted;
        const carried=planting&&r.anchor.visible&&r.detail?.root.visible
          ?r.detail.root.getObjectByName('Held incense'):null;
        const hand=carried?.visible?carried.getWorldPosition(new T.Vector3()):r.incenseOrigin??null;
        if(planting||r.action!=='incense')r.incenseOrigin=null;
        if(planting){rituals.insertIncense(navigation.templeIndoorArea(r.target.x,r.target.z)==='wenchang'?world.rituals.wenchangIncense.burner:navigation.templeIndoorArea(r.target.x,r.target.z)==='tea'?world.rituals.wealthIncense.burner:undefined,hand);r.inserted=true;}if(r.action!=='incense')r.inserted=false;
        if(r.speech&&now>r.speech.expires){r.speech.element.remove();r.speech=null;}
        const visible=palaceVisible&&mayShowRemote(r), actor=r.detail;
        root.visible=visible;
        if(!visible){clearRemoteVehicle(r);if(actor)rebirth.drawPeer(r,dt,now);r.label.hidden=true;if(r.speech)r.speech.element.hidden=true;continue;}
        const jumpHeight=r.action==='jump'?navigation.templeJumpHeight(Math.min(1,r.progress+(clock-(r.receivedAt??clock))/navigation.PLAYER_MOTION.jumpSeconds)):0;
        const lounging=r.action==='read'||r.action==='tea';
        const seat=lounging?layout.seats.find(s=>Math.hypot(s.position[0]-r.target.x,s.position[2]-r.target.z)<.56):r.action==='sit'?stoneChessProps?.nearest(r.target,.38):null;
        // A freshly created scanned actor deliberately hides its procedural
        // meshes until textures arrive. Keep a colored figure on screen until
        // its actual drawable outfit is ready, including after a reconnect.
        const drawnDetail=actor&&!!(actor.root.userData.outfitAsset||(r.adult&&r.bodyState?.avatar));
        if(actor){
          actor.root.visible=!!drawnDetail;
          if(!drawnDetail&&now>=(r.pendingRetryAt??0)){r.pendingRetryAt=now+750;actor.pose(0,false);}
        }
        if(drawnDetail){
          actor.root.position.y=jumpHeight;actor.hideProps();
          if(drawRemoteVehicle(r,actor,dt)){}
          else if(villa.showSeat(actor,root,r.action,clock)){}
          else if(r.action==='woodfish'||r.action==='incense')actor.ritualPose(r.progress*(r.action==='woodfish'?7.2:5.8),r.action,r.progress);
          else if(r.action==='shengbei')actor.throwPose(Math.min(1,r.progress+(clock-(r.receivedAt??clock))/1.62));
          else if(lounging)actor.loungePose(clock,r.action,r.progress,{seatHeight:seat?.seatHeight??.16});
          else if(r.lieBlend>0)window.TemplePlayerMotion.applySupinePose(actor,clock,r.lieBlend);
          else if(r.action==='sit'&&seat)actor.loungePose(clock,'sit',0,{seatHeight:seat.seatHeight,blend:1,stoneStool:true});
          else if(['run','jump','sit','greet'].includes(r.action))actor.freePose(clock,r.action);
          else actor.pose(clock,r.action==='walk',r.action==='pray'?r.progress:null);
          rebirth.drawPeer(r,dt,now);
          actor.head.getWorldPosition(r.headWorld);
        }else{
          clearRemoteVehicle(r);if(!crowd){crowd=createRemoteCrowd();crowd.begin();}
          if(actor)rebirth.drawPeer(r,dt,now);
          crowd.draw(r,clock,seat?.seatHeight??.18,jumpHeight);
        }
        if(!refreshRemoteLabels)continue;
        if((hideNames&&!r.speech)||camera.position.distanceToSquared(position)>900){
          if(!r.label.hidden)r.label.hidden=true;
          if(r.speech)r.speech.element.hidden=true;
          continue;
        }
        const headPosition=remoteHead.copy(r.headWorld);projected.copy(headPosition);projected.y+=.48;projected.project(camera);headPosition.y+=.25;
        let labelVisible=projected.z<=1&&projected.z>=-1&&Math.abs(projected.x)<.96&&Math.abs(projected.y)<.76&&camera.position.distanceToSquared(headPosition)<676;
        if(labelVisible&&clock>=(r.nextVisibilityCheck||0)){r.nextVisibilityCheck=clock+.20;r.occluded=!!exterior?.state.ready&&exterior.clearDistance(camera.position,headPosition,.08)<camera.position.distanceTo(headPosition)-.12;}
        labelVisible=labelVisible&&!r.occluded;
        if(labelVisible){r.label.style.left=`${(projected.x*.5+.5)*innerWidth}px`;r.label.style.top=`${(-projected.y*.5+.5)*innerHeight}px`;}
        r.label.hidden=!labelVisible||!!r.speech;
        if(r.speech){r.speech.element.hidden=!labelVisible;r.speech.element.style.left=r.label.style.left;r.speech.element.style.top=r.label.style.top;}
      }
      crowd?.end();
      if (toastUntil && clock > toastUntil) { $('toast').classList.remove('visible'); toastUntil = 0; }
      beadReward.update(now);
      if(pageVisible&&!paused)profilePanel?.tick(dt);
      gate?.track?.(player.root.position,camera,started&&!paused&&!flight.active&&!overview,now);
      const shadowSource=renderer.shadowMap.enabled&&
        (world.lights.find(o=>o.isDirectionalLight&&o.castShadow)||
        world.scene.children.find(o=>o.isDirectionalLight&&o.castShadow&&!o.userData?.weatherManaged));
      scheduleShadows(renderer.shadowMap,now,shadowSource,camera.position,gate?.hd);
      if(!surface.present(world.scene,camera,detailScale,now))return;
      if(!firstFrameDrawn){
        firstFrameDrawn=true;
        const progress=$('entry-progress');
        if(progress)progress.value=3;
        document.dispatchEvent(new Event('temple:first-frame'));
        if(!$('temple-client')&&$('entry-loading'))$('entry-loading').hidden=true;
      }
      frameCount++;
      if (now - fpsTime > 1000) { measuredFPS = Math.round(frameCount * 1000 / (now - fpsTime)); frameCount = 0; fpsTime = now;
       lastFrameWindow={longestMs:Math.round(windowLongest),over50ms:windowOver50};
       windowLongest=0;windowOver50=0;
       if(gpuBudget.sample(measuredFPS,now,started&&!paused&&!gate?.eco&&!gate?.hd)){
        const settings=gpuBudget.settings;detailScale=settings.scale;surface.refresh();
        renderer.shadowMap.enabled=!gate?.software&&settings.shadows&&surface.pressure<2;renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
        ambience?.setQuality(settings.effects);
       }
      }
    }
    updateStats(); updateCamera(0, true); updatePrompt(); updateSoundButton();
    // Some loaders settle their Promise after reporting an error. Inspect their
    // real states instead of treating a settled Promise as successful loading.
    decorCoreReady.then(()=>{
      decorCoreLoaded=world.architecture.state.ready===true&&exterior?.state.ready===true&&replacementStatue?.state.ready===true&&replacementStatue.state.guanyinReady===true&&replacementStatue.state.leftStatueReady===true;
      requestHallDecor();
    }).catch(()=>{});
    addEventListener('online',()=>requestHallDecor(true));
    addEventListener('pagehide',event=>{if(!event.persisted){chess?.dispose();uploadedProps?.dispose();world.architecture?.decor?.dispose();rituals.dispose?.();shengbei?.dispose?.();replacementStatue?.disposeBlessing?.();herd.dispose();study.dispose();flight.dispose();for(const r of remotes.values()){rebirth.remove(r);peerFlights.clear(r);}care.dispose();voyage.dispose();pets.dispose();}});
    // Read-only diagnostics for reproducible acceptance checks; never alters game state.
    window.templeDiagnostics = () => ({
      motorcycle:motorcycle.diagnostics(),
      guide:guide.diagnostics?.()??null,shengbei:shengbei?.diagnostics?.()??null,motion:motion?.diagnostics(),version:layout.version,groundSource:"shared-mesh-and-structure",
      ready: true, started, paused, identity: { ...identity },floorY:world.floorY??0,
      rebirth:rebirth.state,
      player: { x: +player.root.position.x.toFixed(3), y:+player.root.position.y.toFixed(3), z: +player.root.position.z.toFixed(3), facing: +player.root.rotation.y.toFixed(3) },
      statue:replacementStatue?{...replacementStatue.state}:null,
      uploadedProps:uploadedProps?{...uploadedProps.state}:null,
      loading:{...TempleAssets.state}, companions:companions.diagnostics(), pets:pets.status(),petting:care.active,flight:flight.state(),voyage:voyage.state,herd:herd.diagnostics(),
      exterior:exterior?{...exterior.state}:null,
      stats: { ...stats }, saveAvailable,
      profile:latestProfile,profileUI:profilePanel?.diagnostics?.(),locale:window.TempleI18n?.locale,roomActivities:roomActivities?.diagnostics?.(),architecture:world.architecture?.state,garden:garden?.state,
      wenchang:{incense:study.incense,bow:study.bow,blessing:study.active,bookmark:study.stored},
      prayer: prayer ? { progress: +(prayer.time / PRAYER_DURATION).toFixed(3), mat: prayer.mat.id } : null,
      ritual:rituals.active?{kind:rituals.active.kind,stage:rituals.active.stage,progress:rituals.progress,strikes:rituals.active.strikes}:null,
      insertedIncense:rituals.inserted,
      network:network?{...network.status,crowd:{detailed:detailCount,...(crowd?.stats()||{figures:0,draws:0})},remotes:[...remotes].map(([id,r])=>({id,x:r.target.x,z:r.target.z,flight:r.ride?.state()||null,action:r.action,progress:r.progress,speech:r.speech?.element.textContent||null}))}:null,
      nearest: nearest ? { id: nearest.id, npc: nearest.npc } : null,
      mats: world.mats.map(m => ({ id: m.id, x: m.x, z: m.z, npc: m.npc })),
      obstacles: world.obstacles.map(o => ({ ...o })),
      npcCount: npcs.length, worshippers:npcs.map(n=>({mat:n.mat.id,x:n.mat.x,z:n.mat.z})), npcPoses: npcs.map(n => +n.body.rotation.x.toFixed(3)),
      speech: speech ? speech.text : null,
      ambience:ambience?.state,interior:navigation?.templeIndoorArea(player.root.position.x,player.root.position.z),sideRooms:world.sideRooms?.map(r=>r.id),
      camera: { view:['player','temple','island','coast','ceiling','elephants','meadow'][Number(overview)],mouseLook:dragging?.pointerType==='mouse',lockedPointer:document.pointerLockElement===renderer.domElement,yaw, pitch, distance,obstructed:cameraObstructed,avoidAngle:cameraAvoidAngle,position:camera.position.toArray() },
      audio: audio ? audio.status : null,
      render: { speedMode:'run-only',fps: measuredFPS, frameWindow:lastFrameWindow, pixelRatio:renderer.getPixelRatio(),surface:surface.status, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, revision: T.REVISION }
    });
    window.TempleI18n?.onChange(()=>{renderer.domElement.setAttribute('aria-label',t('scene.label'));$('toast').classList.remove('visible');toastUntil=0; refreshViewButton();$('identity').textContent=t('identity',{name:identity.name});updateStats();updatePrompt();updateSoundButton();const n=network?.status;$('save-status').textContent=t(n?.storageAvailable===false?'save.identityUnavailable':n?.pendingComplete?'save.pending':n?.connected?'save.saved':'save.connecting');if(latestProfile)profilePanel?.update(latestProfile,stats,identity); });
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    fatal(t('fatal.open',{message:error.message}));
  }
})();
;
(function(){'use strict';
 function setup(){
  const game=document.getElementById('game'),motion=document.getElementById('motion-controls');let menu=document.getElementById('temple-menu');
  if(!game||!motion||game.classList.contains('clean-hud'))return;
  const welcomeMode=document.getElementById('temple-mode-link');
  if(!menu){
   menu=document.createElement('details');menu.id='temple-menu';
   menu.innerHTML='<summary aria-label="游戏菜单">☰</summary><div></div>';
   if(welcomeMode){
    const link=document.createElement('a');link.className='temple-mode-switch';
    link.href=welcomeMode.href;link.target='_top';link.textContent=welcomeMode.textContent;
    menu.querySelector('div').append(link);
   }
   document.querySelector('.top-actions').append(menu);
  }
  game.classList.add('clean-hud');
  const input=window.TempleTouchInput={x:0,y:0},top=document.querySelector('.top-actions'),content=menu.querySelector(':scope > div');
  const names=document.createElement('button');names.id='player-text-toggle';names.className='icon-button';names.type='button';names.textContent='◉';
  let showText=false;try{showText=localStorage.getItem('qt_player_text')==='1';}catch{}
  const t=key=>window.TempleI18n?.t(key)||key;
  function renderNames(){game.classList.toggle('hide-player-text',!showText);names.setAttribute('aria-pressed',String(showText));names.setAttribute('aria-label',t(showText?'hud.names.hide':'hud.names.show'));names.title=names.getAttribute('aria-label');}
  names.addEventListener('click',()=>{showText=!showText;renderNames();try{localStorage.setItem('qt_player_text',showText?'1':'0');}catch{}});renderNames();window.TempleI18n?.onChange(renderNames);
  const utility=document.createElement('div');utility.className='clean-menu-utility';
  utility.prepend(names);for(const button of [...top.querySelectorAll(':scope > button')])if(button!==names)utility.append(button);
  const ritual=document.querySelector('.ritual-actions'),stats=document.querySelector('.merit-panel'),language=document.querySelector('.language-picker'),sky=document.querySelector('.ambience-controls');
  const statsDetails=document.createElement('details'),statsTitle=document.createElement('summary');statsTitle.textContent='功德记录';statsDetails.className='clean-menu-stats';statsDetails.append(statsTitle,stats);
  game.append(ritual);content.prepend(utility,statsDetails,language);
  if(sky)top.insertBefore(sky,menu);
  const petControls=top.querySelector('.pet-controls');if(petControls)top.insertBefore(petControls,menu);
  const chat=document.getElementById('chat-form'),chatToggle=document.createElement('button');chatToggle.id='chat-toggle';chatToggle.type='button';chatToggle.textContent='言';chatToggle.setAttribute('aria-label','打开聊天');game.append(chatToggle);
  const chatClose=document.createElement('button');chatClose.id='chat-close';chatClose.type='button';chatClose.textContent='×';chatClose.setAttribute('aria-label','收起聊天');chat.append(chatClose);
  function closeChat(){game.classList.remove('chat-open');document.getElementById('chat-input').blur();}
  chatToggle.addEventListener('click',()=>{document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'chat'}));game.classList.add('chat-open');document.getElementById('chat-input').focus();});chatClose.addEventListener('click',closeChat);chat.addEventListener('submit',()=>{if(!document.getElementById('chat-input').value.trim())closeChat();});
  const touch=document.getElementById('touch-controls');touch.replaceChildren();const stick=document.createElement('button');stick.id='touch-joystick';stick.type='button';stick.setAttribute('aria-label','拖动摇杆跑步，松手停止');stick.innerHTML='<span class="stick-up">⌃</span><span class="stick-down">⌄</span><span class="stick-left">‹</span><span class="stick-right">›</span><span class="stick-knob"></span>';touch.append(stick);
  let pointer=null;const reset=()=>{pointer=null;input.x=input.y=0;stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');};
  function move(event){const r=stick.getBoundingClientRect(),dx=event.clientX-r.left-r.width/2,dy=event.clientY-r.top-r.height/2,max=r.width*.30,length=Math.hypot(dx,dy),scale=Math.min(1,max/(length||1));stick.style.setProperty('--stick-x',dx*scale+'px');stick.style.setProperty('--stick-y',dy*scale+'px');input.x=length<max*.12?0:dx*scale/max;input.y=length<max*.12?0:dy*scale/max;}
  stick.addEventListener('pointerdown',event=>{if(pointer!==null||!document.getElementById('overlay').hidden)return;event.preventDefault();pointer=event.pointerId;stick.setPointerCapture(pointer);move(event);});
  stick.addEventListener('pointermove',event=>{if(event.pointerId===pointer){event.preventDefault();move(event);}});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,event=>{if(event.pointerId===pointer)reset();});
  addEventListener('blur',reset);addEventListener('resize',reset);document.addEventListener('temple-ui-open',reset);document.addEventListener('temple:render-suspended',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  const overlay=document.getElementById('overlay');function ready(){game.classList.toggle('hud-ready',overlay.hidden);if(!overlay.hidden){menu.open=false;reset();document.dispatchEvent(new Event('temple-hud-hidden'));}}
  new MutationObserver(ready).observe(overlay,{attributes:true,attributeFilter:['hidden']});ready();
  document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;},true);
  document.addEventListener('keydown',e=>{
   if(menu.open&&e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){
    menu.open=false;menu.querySelector('summary').focus();e.preventDefault();e.stopPropagation();
   }
  });
  menu.addEventListener('toggle',()=>{if(menu.open){reset();closeChat();document.exitPointerLock?.();document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'menu'}));}});
  function renderLabels(){
   const swap=menu.querySelector('.temple-mode-switch');if(swap&&welcomeMode)swap.textContent=welcomeMode.textContent;
   menu.querySelector(':scope > summary').setAttribute('aria-label',t('hud.menu'));const admin=menu.querySelector('a[href="/admin.html"]');if(admin)admin.textContent=t('hud.admin');statsTitle.textContent=t('hud.records');chatToggle.textContent=t('chat.icon');chatToggle.setAttribute('aria-label',t('hud.chat.open'));chatClose.setAttribute('aria-label',t('hud.chat.close'));stick.setAttribute('aria-label',t('hud.move'));document.getElementById('interact').dataset.label=t('hud.bow');}
  renderLabels();window.TempleI18n?.onChange(renderLabels);
 }
 if(document.readyState==='interactive'||document.readyState==='complete')setup();
 else document.addEventListener('DOMContentLoaded',setup,{once:true});
})();
