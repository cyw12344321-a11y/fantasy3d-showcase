import {createX01Mechanisms} from './mechanisms.js';
import {advance,pointAt,routeLength} from './walk.js';
const $=id=>document.getElementById(id);
const code=new URL(location.href).searchParams.get('lang')||document.documentElement.lang;
const zh=code.startsWith('zh'), cn=zh&&!/tw|hk|hant/i.test(code);
const s=(t,c,e)=>zh?(cn?c:t):e;
const phrase={
 title:s('夾壁暗廊','夹壁暗廊','Hidden gallery'),subtitle:s('一念佛堂 · 虛構遊戲支線','一念佛堂 · 虚构游戏支线','Quiet Temple · Fictional side scene'),
 back:s('返回宮殿導覽','返回宫殿导览','Back to palace gallery'), forward:s('前進','前进','Forward'),backward:s('後退','后退','Back up'),
 loading:s('正在讀取暗廊','正在读取暗廊','Loading the gallery'),start:s('按住前進或後退，靠近暗門時使用機關','按住前进或后退，靠近暗门时使用机关','Hold Forward or Back up to explore; W/S also work'),
 end:s('已到回返室，可以原路折返','已到回返室，可以原路折返','You reached the return room. Walk back the same way.'), error:s('暗廊暫時無法讀取，可返回宮殿導覽','暗廊暂时无法读取，可返回宫殿导览','Unable to load the gallery. You can go back to the palace gallery.'),
 stone:[s('推開石壁暗門','推开石壁暗门','Open stone panel'),s('關上石壁暗門','关上石壁暗门','Close stone panel')],
 bookcase:[s('打開經櫃暗門','打开经柜暗门','Open bookcase door'),s('關上經櫃暗門','关上经柜暗门','Close bookcase door')],
 drawer:[s('打開日用抽屜','打开日用抽屉','Open ordinary drawer'),s('收回日用抽屜','收回日用抽屉','Close ordinary drawer')]
};
for(const id of ['title','subtitle','back','forward','backward'])$(id).textContent=phrase[id];
document.documentElement.lang=code; $('status').textContent=phrase.loading;
const back=new URL($('back').getAttribute('href'),location.href);back.searchParams.set('lang',code);$('back').href=back.href;
try{
 const T=THREE,scene=new T.Scene();scene.background=new T.Color(0x18120e);
 const lamp=new T.DirectionalLight(0xffd9ae,2.0);lamp.position.set(3,7,4);scene.add(lamp,new T.HemisphereLight(0xffe5c7,0x88756e,1.18));
 const camera=new T.PerspectiveCamera(66,1,.036,42), view=$('view');
 // Keep the identical authored geometry on modest devices without WebGL2.
 const renderer=PalaceRaster.create(T,view);
 const url='./fictional-x01-r90.glb', asset=async path=>{const response=await fetch(path);if(!response.ok)throw Error('Unreadable gallery asset');return response};
 const [data,model]=await Promise.all([(await asset('./fictional-x01-r90.json')).json(),new TempleGLTFLoader().parseAsync(await (await asset(url)).arrayBuffer(),new URL('.',location.href).href)]);
 scene.add(model.scene);
 const actions=createX01Mechanisms(T,model.scene,data);
 const pressed=new Set(), aim=new T.Vector3();
 const keys={KeyW:1,ArrowUp:1,KeyS:-1,ArrowDown:-1};
 let held=0,distance=0,heading=1,last=performance.now(),changed=true,sign=1,turn=Math.PI/2,labels='';
 function clear(){held=0;pressed.clear();}
 addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 addEventListener('keydown',e=>{if(keys[e.code]&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();pressed.add(e.code)}});
 addEventListener('keyup',e=>pressed.delete(e.code));
 for(const [id,dir] of [['forward',1],['backward',-1]]){
  const button=$(id);button.disabled=false;
  button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);held=dir;});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(ev,()=>{held=0;});
  // Native keyboard/assistive clicks can move a discrete step.
  button.addEventListener('click',e=>{if(e.detail===0&&!held){distance=advance(distance,dir,.10,actions.blocked);heading=dir;changed=true;}});
 }
 const panel=$('mechanisms');const buttons=new Map();
 for(const name of ['stone','bookcase','drawer']){
  const btn=document.createElement('button');btn.hidden=true;btn.type='button';panel.append(btn);buttons.set(name,btn);
  btn.addEventListener('click',()=>{if(actions.activate(name,pointAt(distance)))changed=true;});
 }
 const refresh=()=>{const w=Math.max(200,Math.min(view.clientWidth,940)), h=Math.max(150,Math.round(view.clientHeight*w/Math.max(1,view.clientWidth)));view.width=w;view.height=h;camera.aspect=w/h;camera.updateProjectionMatrix();changed=true;};
 addEventListener('resize',refresh);refresh();
 let lastDraw=0;
 const loop=time=>{
  const dt=Math.min(.10,Math.max(0,(time-last)/1000));last=time;const p=pointAt(distance);
  actions.tick(dt,p);
  const dir=held||[...pressed].reduce((v,k)=>v+keys[k],0);
  if(dir){const next=advance(distance,dir,dt,actions.blocked);if(next!==distance){distance=next;changed=true;}heading=Math.sign(dir);}
  const pos=pointAt(distance),end=distance>routeLength-.30;
  const q=pointAt(distance+(heading>0?1.04:-1.04));
  const opposite=pointAt(distance+(heading>0?-.48:.48));
  const x=q.x-pos.x,z=q.z-pos.z;
  const target=Math.abs(x)+Math.abs(z)>.01?Math.atan2(x,z):Math.atan2(pos.x-opposite.x,pos.z-opposite.z);
  const prev=turn;turn+=Math.atan2(Math.sin(target-turn),Math.cos(target-turn))*(1-Math.exp(-8*dt));
  if(Math.abs(turn-prev)>.001||sign!==heading) changed=true;sign=heading;
  camera.position.set(pos.x,pos.y+1.59,pos.z);aim.set(pos.x+Math.sin(turn),pos.y+1.43,pos.z+Math.cos(turn));camera.lookAt(aim);
  const opts=actions.options(pos);const nowLabels=JSON.stringify(opts);
  if(labels!==nowLabels){
   changed=true;
   for(const [name,btn] of buttons){
    const data=opts.find(o=>o.name===name);btn.hidden=!data;
    if(data){btn.textContent=phrase[name][+data.opened];btn.disabled=data.busy;}
   }
   labels=nowLabels;
  }
  const gate=opts.find(o=>o.name!=='drawer'&&!o.opened);
  const text=gate&&!gate.busy?s('靠近暗門，請先打開機關','靠近暗门，请先打开机关','Use the nearby switch to open the door'):end?phrase.end:phrase.start;if($('status').textContent!==text)$('status').textContent=text;
  if((changed||opts.some(o=>o.busy))&&time-lastDraw>=32){renderer.render(scene,camera);lastDraw=time;changed=false;}
  requestAnimationFrame(loop);
 };
 requestAnimationFrame(loop);
}catch(error){console.error('X01 scene initialization failed',error);$('status').textContent=phrase.error;}
