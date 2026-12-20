// Fictional X01. This controller belongs to an isolated game side scene;
// it does not manage characters or collision in the palace's true rooms.
export function createX01Mechanisms(THREE,root,data){
 if(!data.fictional)throw Error('Refusing to mount a non-fictional X01 scene');
 const actuators=data.actuators.map(name=>root.getObjectByName(name));
 if(actuators.some(n=>!n))throw Error('Missing authored actuator');
 const settings=[
  {name:'stone',from:12,to:36,switches:['USE_PANEL_SWITCH'],plane:.18,lane:0,half:1.2},
  {name:'bookcase',from:60,to:90,switches:['USE_TAIL_SWITCH','USE_TAIL_RETURN_SWITCH'],plane:14.405,lane:-3.76,half:1.22},
  {name:'drawer',from:32,to:50,switches:['X01_DAILY_CABINET_SEARCH']}
 ];
 const matrix=new THREE.Matrix4();
 const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),pB=new THREE.Vector3(),sB=new THREE.Vector3();
 const state=settings.map(d=>({frame:d.from,target:d.from}));
 const near=(point,place,r)=>Math.hypot(point.x-place[0],point.z-place[2])<=r;
 const across=(p,d,margin)=>Number.isFinite(d.plane)&&Math.abs(p.x-d.plane)<margin&&Math.abs(p.z-d.lane)<d.half+margin;
 function options(p){
  // Mirror the game-only release on the stair side. Both approaches can
  // unlock the stone panel, even after deliberately shutting it from inside.
  return settings.flatMap((d,i)=>(d.switches.some(k=>near(p,data.markers[k],d.name==='drawer'?1.52:1.28))||
    (d.name==='stone'&&p.x>=d.plane&&near(p,[1.04,0,.92],1.28)))?
    [{name:d.name,opened:state[i].target===d.to,busy:state[i].frame!==state[i].target}]:[]);
 }
 function activate(name,p){
  const i=settings.findIndex(d=>d.name===name);if(i<0)return false;
  const d=settings[i],s=state[i];if(!options(p).some(o=>o.name===name&&!o.busy))return false;
  // Never close a door on the player at either side of the threshold.
  if(s.target===d.to&&across(p,d,.48))return false;
  s.target=s.target===d.to?d.from:d.to;
  return true;
 }
 function tick(dt,p){
  const delta=Math.max(0,Math.min(.15,dt))*data.fps;
  actuators.forEach((node,i)=>{
   const d=settings[i],s=state[i];
   if(s.target===d.from&&s.frame!==s.target&&p&&across(p,d,.48))s.target=d.to;
   s.frame+=Math.max(-delta,Math.min(delta,s.target-s.frame));
   const f=Math.floor(s.frame),k=s.frame-f;
   matrix.fromArray(data.frames[f][i]).decompose(node.position,qA,node.scale);
   matrix.fromArray(data.frames[Math.ceil(s.frame)][i]).decompose(pB,qB,sB);
   node.position.lerp(pB,k);node.quaternion.copy(qA).slerp(qB,k);node.scale.lerp(sB,k);
  });
  root.updateMatrixWorld(true);
 }
 function blocked(a,b,radius=.34){
  // Keep the collider in place until a door has fully completed its open
  // motion and restore the threshold as soon as it starts closing.
  for(let i=0;i<2;i++){
   const d=settings[i],s=state[i];if(s.frame>=d.to&&s.target===d.to)continue;
   if(Math.min(a.x,b.x)-radius>d.plane||Math.max(a.x,b.x)+radius<d.plane)continue;
   const f=b.x===a.x?.5:Math.max(0,Math.min(1,(d.plane-a.x)/(b.x-a.x)));
   const z=a.z+(b.z-a.z)*f;
   if(Math.abs(z-d.lane)<d.half+radius)return true;
  }
  return false;
 }
 return {options,activate,tick,blocked};
}
