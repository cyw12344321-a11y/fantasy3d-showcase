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
})();;
/* A round trip on the island's red-crowned crane. Movement remains local to
   this ride; the room keeps the player's original, valid ground position. */
(function(){
 'use strict';
 const strings={
  'zh-CN':['骑鹤飞行','登鹤','展翅','环岛巡游','自由飞行','正在归航','落地','归航','上升','下降','悬停','巡游','先结束当前动作，再骑鹤。','摇杆掌舵 · 右侧升降','W 加速 · S 减速 · A D 转向 · 空格升高 · C 降低','临近海域边界，已转回岛内','返回出发处','继续飞行'],
  'zh-TW':['騎鶴飛行','登鶴','展翅','環島巡遊','自由飛行','正在歸航','落地','歸航','上升','下降','懸停','巡遊','先結束目前動作，再騎鶴。','搖桿掌舵 · 右側升降','W 加速 · S 減速 · A D 轉向 · 空白鍵升高 · C 降低','臨近海域邊界，已轉回島內','返回出發處','繼續飛行'],
  en:['Ride the crane','Mounting','Takeoff','Island tour','Free flight','Flying home','Landing','Return','Up','Down','Hover','Tour','Finish your current action before flying.','Steer with the stick · Hold Up or Down','W / S speed · A / D turn · Space up · C down','Turning back toward the island','Back at the starting point','Resume'],
  ja:['鶴に乗る','搭乗','離陸','島巡り','自由飛行','帰還中','着陸','戻る','上昇','下降','停止','島巡り','今の動作を終えてから乗ってください。','左で操縦 · 右で昇降','W / S 速度 · A / D 旋回 · Space 上昇 · C 下降','島に向かって旋回します','出発地点に戻りました','再開'],
  ko:['학 타기','탑승','이륙','섬 일주','자유 비행','귀환 중','착륙','귀환','상승','하강','정지','섬 일주','현재 동작을 마친 후 탑승하세요.','왼쪽 조종 · 오른쪽 높이 조절','W / S 속도 · A / D 회전 · Space 상승 · C 하강','섬 방향으로 돌아갑니다','출발 지점으로 돌아왔습니다','계속']
 };
 const words=()=>strings[window.TempleI18n?.locale]||strings['zh-CN'];
 const {sin,cos,min,max,hypot,atan2,PI}=Math,clamp=(v,a=0,b=1)=>max(a,min(v,b));
 const smooth=x=>(x=clamp(x),x*x*(3-2*x)),angle=x=>atan2(sin(x),cos(x));
 const css=`
 #game #pet-panel #crane-summon{display:flex;justify-content:center;align-items:center;gap:9px;min-height:40px;width:100%;border:1px solid #e4c88d99;border-radius:9px;font-family:inherit;font-size:14px;font-weight:600;line-height:1.3;background:linear-gradient(115deg,#bda16a22,#ffe9ae16),#165149;color:#ffebbd;cursor:pointer;margin:8px 0 4px;letter-spacing:.04em}
 #crane-summon svg{width:24px;height:19px}
 #game.crane-flight :is(.topbar,.top-actions,.bottom-bar,.interaction,.ritual-actions,#chat-toggle,#run-control,#motion-controls,#player-label,#first-visit,#speech-layer,#room-actions,.room-actions,#stone-chess-open,#stone-chess-toggle,#toast,.merit-panel,#shengbei-open,#online-status){display:none!important}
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
 #crane-hud .sky-controls{position:absolute;right:var(--side);bottom:var(--edge);display:flex;align-items:end;gap:8px}
 #crane-hud .sky-lift{position:absolute;right:var(--side);bottom:calc(var(--edge) + 57px);display:grid;gap:8px}
 #crane-hud .sky-lift button{border-radius:17px;padding:0 11px;min-width:72px;min-height:50px}
 #crane-hud .sky-lift button::before{content:"↑";font:18px/1 sans-serif;color:#ffdda5;margin-right:4px}
 #crane-hud .sky-lift button+button::before{content:"↓"}
 #game.crane-flight :is(.stone-chess-near,.shengbei-near){display:none!important}
 #crane-hud .sky-home{background:#854827eb;color:#fff3cc}
 #crane-hud .sky-hint{position:absolute;bottom:var(--edge);left:max(16px,env(safe-area-inset-left));font-size:12px;padding:8px 15px;transition:opacity .3s}
 @media(pointer:coarse),(max-width:800px){#crane-hud .sky-hint{bottom:auto;top:calc(max(14px,env(safe-area-inset-top)) + 45px);left:50%;transform:translateX(-50%);padding:5px 10px}}
 @media(max-width:520px),(max-height:480px){#crane-hud button{font-size:13px;min-width:54px;padding:0 11px;height:42px}#crane-hud .sky-lift{bottom:calc(var(--edge) + 50px)}#crane-hud .sky-lift button{min-height:44px;min-width:62px}#crane-hud .sky-controls{gap:5px}#crane-hud .sky-status{font-size:13px;padding:7px 11px}}
 @media(max-width:520px){#crane-hud .sky-controls{flex-direction:column}#crane-hud .sky-lift{bottom:calc(var(--edge) + 146px)}#crane-hud button{min-width:66px}}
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
  const hint=add('div',hud,'sky-hint'),lift=add('div',hud,'sky-lift'),buttons=add('div',hud,'sky-controls');
  const up=add('button',lift),down=add('button',lift),hold=add('button',buttons),tour=add('button',buttons),home=add('button',buttons,'sky-home');
  up.id="crane-up";down.id="crane-down";home.id="crane-home";hold.id="crane-hold";tour.id="crane-tour";
  const coarse=window.matchMedia?.('(pointer: coarse)').matches;
  const pressed=new Set();
  for(const [button,sign] of [[up,1],[down,-1]]){
   button.type='button';
   let lastPress=0;
   button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);pressed.add(sign);lastPress=e.timeStamp;});
   button.addEventListener('pointerup',e=>{if(pressed.has(sign)&&e.timeStamp-lastPress<150)commands.nudge(sign)});
   for(const type of ['lostpointercapture','pointerup','pointercancel'])button.addEventListener(type,()=>pressed.delete(sign));
   button.addEventListener('click',e=>{if(!e.detail)commands.nudge(sign)});
  }
  for(const [b,action] of [[hold,commands.hover],[tour,commands.tour],[home,commands.back]]){
   b.type='button';b.addEventListener('click',()=>{b.blur();action()});
  }
  const show=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  const reset=()=>pressed.clear();
  window.addEventListener('blur',reset);
  return {fade,reset,get vertical(){return Number(pressed.has(1))-Number(pressed.has(-1))},
   draw(stage,auto,hover,alt,t,edge){
    const w=words(),flying=stage==='fly';
    show(label,w[{board:1,lift:2,fly:auto?3:hover?10:4,return:5,land:6,exit:6}[stage]]);
    show(height,Math.round(max(0,alt))+' m');show(up,w[8]);show(down,w[9]);show(hold,w[hover?17:10]);show(tour,w[11]);show(home,w[7]);
    for(const b of [up,down,hold,tour])b.disabled=!flying;
    home.disabled=stage==='return'||stage==='land'||stage==='exit';
    tour.setAttribute('aria-pressed',String(auto));hold.setAttribute('aria-pressed',String(hover));
    show(hint,w[edge?15:coarse?13:14]);hint.style.opacity=edge||t<9?'1':'0';
   },dispose(){window.removeEventListener('blur',reset);hud.remove();fade.remove();style.remove();}
  };
 }
 // Steering uses a yaw measured from +Z. The chase camera may orbit
 // independently without rotating the original ground camera on return.
 function create(T,{world,nav,player,pets,companions,voyage,host,keys,toast,onEnd}){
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
   if(stage!=='fly')return;
   change('return');auto=false;hover=false;edge=0;ui.reset();keys.clear();
   orbit=0;linger=0;tilt=.32;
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
  const ui=display(host,{back,hover:hold,tour,nudge});
  function reset(){ui.reset();linger=0;}
  function valid(x,z,yaw){
   if(!air.launch(x,z,ship))return false;
   const sx=x+cos(yaw)*1.19,sz=z-sin(yaw)*1.19;
   if(!nav.templeCanStand(sx,sz,'')||!companions.canOccupy(sx,sz,null))return false;
   return Math.abs(nav.templeGroundHeight(x,z)-nav.templeGroundHeight(sx,sz))<.16;
  }
  function begin(){
   if(stage)return false;
   air??=window.TempleAirspace.create(nav);
   const root=player.root,p=root.position;
   origin.copy(p);
   Object.assign(home,{x:p.x,z:p.z,yaw:root.rotation.y});
   // Enclosed rooms cannot accommodate a 4.7 m wingspan. In that case
   // use the open approach to the hall as the embarkation point.
   base=null;
   for(const [x,z] of [[p.x,p.z],[0,38],[5,39],[-6,40],[0,45]]){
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
   launchYaw=heading;
   age=0;roll=nose=0;cameraYaw=heading;orbit=linger=edge=0;tilt=.30;
   launchLevel=max(base.y+18,air.floor(pos.x,pos.z,ship)+4,35);
   level=launchLevel;throttle=0;speed=0;auto=true;hover=earlyReturn=raised=false;
   ui.reset();ui.fade.style.opacity='1';keys.clear();host.classList.add('crane-flight');
   change('board');player.hideProps();update(0,0);return true;
  }
  function finish(){
   if(!stage)return;
   rig.removeFromParent();change('');
   if(hiddenPet)hiddenPet.visible=true;
   hiddenPet=null;
   host.classList.remove('crane-flight');ui.reset();keys.clear();
   player.root.position.copy(origin);player.root.rotation.set(0,home.yaw,0,'YXZ');
   player.pose(age,false);player.root.userData.craneBlend=0;
   onEnd();
  }
  const dir=(a,b)=>Number(keys.has(a)||keys.has(b));
  function fly(dt){
   const returning=stage==='return',stick=window.TempleTouchInput;
   const steer=clamp(dir('KeyD','ArrowRight')-dir('KeyA','ArrowLeft')+(stick?.x||0),-1,1);
   const gas=clamp(dir('KeyW','ArrowUp')-dir('KeyS','ArrowDown')-(stick?.y||0),-1,1);
   const vertical=clamp(ui.vertical+dir('Space','KeyR')-dir('KeyC','ShiftLeft'),-1,1);
   const dx=base.x-pos.x,dz=base.z-pos.z,dist=hypot(dx,dz);
   if(returning&&dist<.16){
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
    speed=min(speed,dist/dt,dist*2.5)*clamp(avg*3);
    if(dist<6){vx=dx/dist;vz=dz/dist;}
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
   age+=dt;timer+=dt;
   let f=1,blend=1,growth=1,fade=0;
   if(stage==='board'||stage==='exit'){
    const board=stage==='board',u=clamp(timer/1.76),k=board?u:1-u;
    fade=1-smooth(k/.22);growth=smooth(k/.55);
    blend=smooth((k-.30)/.67);f=0;
    if(u>=1){
     if(!board){finish();return;}
     change('lift');
    }
   }else if(stage==='lift'){
    const u=clamp(timer/2.72);
    f=smooth(u/.32);pos.y=base.y+(launchLevel-base.y)*smooth((u-.05)/.95);
    nose=-.14*sin(PI*u);
    if(u>=1){change('fly');if(earlyReturn)back();}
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
   crane.update(dt,{flight:f,time:age,growth,speed:0});
   crane.getSeat(seat);
   // Lift before crossing the saddle rim, then settle both feet. The
   // anatomical pose and rider position use the same world-space socket.
   const root=player.root;
   root.position.copy(foot).lerp(seat,smooth((blend-.20)/.8));
   root.position.y=foot.y+(seat.y-foot.y)*smooth(blend/.78)+.40*sin(PI*blend);
   root.quaternion.copy(rig.quaternion);
   player.cranePose(age,{flight:f,speed,bank:roll,blend});
   linger=max(0,linger-dt);if(!linger)orbit*=Math.exp(-dt*2.3);
   cameraYaw+=angle(heading-cameraYaw)*(1-Math.exp(-dt*4.8));
   clearance=pos.y-terrain(pos.x,pos.z);
   ui.draw(stage,auto,hover,clearance,age,edge>0);
  }
  function drag(x,y){
   orbit-=x*.005;linger=2.2;tilt=clamp(tilt+y*.003,.02,1.14);
  }
  function cameraView(camera,dt){
   const ground=stage==='board'||stage==='exit'?1:stage==='lift'?1-smooth(timer/2.5):stage==='land'?smooth(timer/3.15):0;
   const theta=cameraYaw+orbit+ground*(reduced?0:1.24);
   const pitch=tilt*(1-ground)+.115*ground;
   const dist=max(7.65+.05*speed-2*ground,4.45/camera.aspect);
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
  return {begin,update,cameraView,drag,back,hold,tour,reset,finish,home,
   get origin(){return origin;},get active(){return !!stage;},state:()=>({active:!!stage,stage,x:pos.x,y:pos.y,z:pos.z,speed,auto,hover,heading,clearance}),
   dispose(){finish();crane?.dispose();ui.dispose();}};
 }
 window.TempleFlight={create,rideButton,words};
})();;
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
      const lift=.005*sin(t*2.1)-pace*.013*cos(step*TAU*2)*(1-f)-bow*.031+f*.027*sin(phase-.48);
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
  window.TempleCrane={create};
})();
;
/* A three-masted merchant junk on the open-water side of the west headland. */
(function(){
 'use strict';
 // A mipmapped silk print: a lotus inside a double sun disk and a pair of
 // receding cloud scrolls. Use a small local raster so the ship needs no fetch.
 function silk(T){
  const n=256,data=new Uint8Array(n*n*4);
  const dyer=[202,42,26],gilt=[255,213,119],light=[255,245,184],red=[152,25,22];
  const pixel=(x,y,rgb,k=1)=>{
   if(x<0||x>=n||y<0||y>=n)return;
   const q=4*(x+y*n);
   data[q]=Math.min(255,rgb[0]*k);data[q+1]=Math.min(255,rgb[1]*k);data[q+2]=Math.min(255,rgb[2]*k);
   data[q+3]=255;
  };
  // Horizontal battens keep their spacing even under the rake of the mast.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const edge=Math.min(x,n-1-x,y,n-1-y);
   const grain=(((x*12251^y*701^x*y*7)&31)-16)*.0017;
   const wave=Math.sin(x*.34+y*.014)+Math.sin(x*.19-y*.04);
   const slat=Math.min(31-y%32,y%32);
   const col=edge<3?red:edge<6||edge===10?gilt:slat===0?[100,28,20]:slat===1?[233,132,65]:dyer;
   pixel(x,y,col,1+grain+.024*wave-.16*Math.exp(-slat*.24)+.09*Math.sin(.0123*x));
  }
  const stamp=(x,y,r,c)=>{
   for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++)
    if((i-x)**2+(j-y)**2<=r*r)pixel(i,j,c);
  };
  function curve(points,r,c,mirror=1){
   const [x,y,a,b,h,k,u,v]=points;
   for(let i=0;i<=120;i++){
    const t=i/120,l=1-t;
    stamp(128+mirror*(x*l**3+3*a*l*l*t+3*h*l*t*t+u*t**3),y*l**3+3*b*l*l*t+3*k*l*t*t+v*t**3,r,c);
   }
  }
  for(let a=0;a<6.29;a+=.007){
   for(const [r,thickness] of [[70,1.4],[65,2.8]])stamp(128+r*Math.cos(a),130+r*.735*Math.sin(a),thickness,gilt);
  }
  // Three tiers of lotus petals, outlined in reserved crimson silk.
  for(const [dx,dy,width] of [[80,-5,12],[66,16,15],[54,41,18],[29,58,17],[0,74,19]]){
   for(const s of dx?[1,-1]:[1])for(let i=0;i<128;i++){
    const t=i/127,span=Math.sin(t*Math.PI)*width,mag=Math.hypot(dx,dy);
    for(let j=-span;j<=span;j+=.75){
     const x=128+s*(dx*t-dy/mag*j),y=103+(dy*t+dx/mag*j)*.76;
     stamp(x,y,.8,Math.abs(j)>span-2.4?red:j<-.1?gilt:light);
    }
   }
  }
  for(const s of [-1,1]){
   curve([0,95,20,91,42,100,50,95],2.8,gilt,s);
   curve([0,88,13,84,23,92,28,88],1.5,light,s);
   curve([94,202,57,194,35,223,20,211],2.3,gilt,s);
   curve([20,211,9,201,25,196,29,206],2.2,gilt,s);
   curve([35,214,31,232,60,235,57,217],2.3,gilt,s);
   curve([57,217,56,209,45,211,47,217],2,gilt,s);
   curve([95,209,69,201,65,218,68,220],1.4,light,s);
   curve([96,40,53,31,29,60,17,46],2.3,gilt,s);
   curve([17,46,7,35,31,33,27,42],2.2,gilt,s);
   curve([82,32,59,26,44,42,45,33],1.5,light,s);
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
 }
 function create(T,world,navigation,ambience){
  const root=new T.Group(),vessel=new T.Group(),sea=navigation.islandLandscape.seaY;
  root.name='Lotus · western sea passage';vessel.name='Three-masted junk';world.scene.add(root);root.add(vessel);
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const state={seaLevel:sea,angle:0,draws:0,triangles:0,position:root.position},clock={value:0};
  const colors=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z),tau=Math.PI*2;
  const pine=0x754026,teak=0x9c5429,rail=0x512915,umber=0x2f1b18,iron=0x332629;
  const jade=0x175453,verm=0xbd351c,gold=0xeeae4d,sun=0xffde89,rope=0x462c23;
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
     mat.customProgramCacheKey=()=>'lotus-junk-wind-1';
    }
    const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.layers.set(1);parent.add(mesh);
    if(foam)mesh.renderOrder=1;
    resources.push(mesh);state.draws++;state.triangles+=index.length/3;
    return mat;
   }
   return {rod,box,push,quad,face,finish};
  }
  const wood=batch(vessel,'Camphor hull, deckhouses and rigging'),windows=batch(vessel,'Amber cabin lights',{lit:true});
  const panels=batch(vessel,'Hand-printed lotus sails',{print:true}),wake=batch(root,'Bow wave and feathered wake',{foam:true});
  const {rod,box,quad}=wood;
  // Cross-sections from broad stern transom to the raked bow. Heights are
  // measured from the moving waterline and widths from the keel.
  const stations=[[-23,4.05,6.4],[-21,4.75,5.6],[-18,5.3,4.9],[-14,5.62,4.55],[-9,5.8,4.2],[-3,5.92,4.05],[4,5.83,4.08],[10,5.5,4.29],[15,4.65,4.66],[19,3.22,5.15],[22,1.75,5.8],[24.5,.19,6.8]];
  function point([x,w,h],f,s){
   const flare=f<0?.65+.27*f:.85+.15*Math.sqrt(f);
   return V(x-(1-f)*(x>15?(x-15)*.28:x<-18?(x+18)*.34:0),f*h,s*w*flare);
  }
  const courses=[[-.41,0x3e241b],[0,0x7f291d],[.09,0xd0a04f],[.13,umber],[.25,rail],[.37,pine],[.49,0x673a28],[.61,pine],[.74,teak],[.78,gold],[.85,verm],[.935,jade],[.97,sun],[1,0]];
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
  for(let i=0;i+1<stations.length;i++)for(let j=-6;j<=6;j++){
   const seam=site=>V(site[0],site[2]+.018,site[1]*j/7);
   rod(seam(stations[i]),seam(stations[i+1]),.025,pine);
  }
  for(const x of [-4.3,8.2]){
   const y=x>0?4.2:4.05;
   box(x,y+.19,0,3.5,.5,4.28,rail);
   for(let j=-4;j<=4;j++)box(x+j*.36,y+.48,0,.29,.13,4.05,teak);
  }
  for(const s of [-1,1])for(const x of [-6.7,-4.9,.7]){
   const y=4.65,z=s*3.86;
   box(x,y,z,1.62,1.12,1.31,x<0?pine:teak);
   for(const dx of [-.49,.49])box(x+dx,y,z,.12,1.17,1.37,gold);
  }
  // Two curling tiled canopies, lattice windows and painted balustrades.
  function pavilion(x,y,w,h,d){
   box(x,y+h*.5,0,w,h,d,rail);
   for(const s of [-1,1]){
    const z=s*(d*.5+.04);
    for(let j=0;j<6;j++){
     const xx=x+w*((j+.5)/6-.5);
     windows.box(xx,y+h*.54,z,w/6-.23,h*.52,.07,0xffb448);
     box(xx,y+h*.54,z+s*.06,.056,h*.55,.07,umber);
     box(xx-w/12,y+h*.5,z+s*.12,.16,h,.19,verm);
    }
    for(const dy of [.22,.5,.84])box(x,y+h*dy,z+s*.09,w+.15,.105,.1,dy===.5?rail:gold);
    for(const dx of [-1,1])box(x+dx*w*.5,y+.5*h,s*d*.49,.28,h,.32,verm);
   }
   for(const s of [-1,1]){
    const end=x+s*(w*.5+.041);
    for(let j=-1;j<=1;j++){
     const center=j*d*.27;
     windows.box(end,y+h*.53,center,.09,h*.58,d*.21,0xffa536);
     box(end+s*.06,y+h*.53,center,.1,h*.58,.08,pine);
     box(end+s*.064,y+h*.51,center,.11,.1,d*.22,rail);
    }
    box(end,y+h*.86,0,.15,.13,d,gold);
    for(let j=0;j<14;j++){
     const eave=(k,t)=>V(x+(k/14-.5)*(w+1.9-t*.9),y+h+.12+t*1.02+.66*Math.pow(Math.abs(k/7-1),4)*(1-.5*t),s*(1-t)*(d*.5+.94));
     quad(eave(j,0),eave(j+1,0),eave(j+1,1),eave(j,1),jade,j%2?.93:.73);
     rod(eave(j,0),eave(j+1,0),.15,gold);
     if(s===1)rod(eave(j,1),eave(j+1,1),.17,pine);
    }
   }
  }
  box(-16.65,5.63,0,13.4,1.17,9.48,teak);
  pavilion(-16.65,6.14,11.63,2.52,8.21);
  pavilion(-18,9.54,6.84,1.63,5.95);
  box(15,4.92,0,9,.84,6.5,pine);
  pavilion(14.75,5.26,5.6,1.77,5.5);
  rod(V(19.2,5.7,0),V(29.1,8.38,0),.32,rail,8,.18);
  rod(V(22.12,2.6,0),V(29,8.3,0),.065,rope);
  for(const s of [-1,1])rod(V(18,5.2,3*s),V(29,8.3,0),.057,rope);
  function lantern(x,y,z){
   const point=V(x,y,z);
   rod(point.clone().add(V(0,.41,0)),point.clone().add(V(0,1.48,0)),.075,gold);
   const a=V(x,y-.52,z),b=V(x,y+.52,z);
   windows.rod(a,point,.34,0xff5222,8,.57);windows.rod(point,b,.57,0xff7824,8,.34);
   rod(a,b,.13,gold);rod(a,V(x,y-1.45,z),.14,verm,5,.035);
  }
  for(const s of [-1,1]){
   for(const x of [-21.9,-11.55])lantern(x,7.32,5.13*s);
   lantern(17.08,5.72,3.65*s);
  }
  // Each batten is a hard line in a wind-filled patch. The two sides share
  // one sail, so the lotus reads naturally from either beam of the ship.
  function rig(x,base,top,width,rake,draft){
   const peak=V(x,top,0);
   rod(V(x,3.9,0),peak,.34,pine,8,.17);
   rod(V(x,top-.75,0),peak,.22,gold,8);rod(peak,V(x,top+.72,0),.23,gold,8,.045);
   for(const s of [-1,1]){
    const z=(x>10?3.12:4.91)*s;
    const pin=V(x-1.45,4.72,z),cap=V(x,top-1.34,0);
    rod(pin,cap,.053,rope);rod(V(x+1.34,4.72,z),cap,.049,rope);
    rod(pin,V(x,base-.64,0),.062,rope);
   }
   const cloth=(u,v)=>{
    const span=width*(.84+.19*Math.sin(v*2.74)-.23*v*v);
    const far=1-u,belly=Math.sin(Math.PI*u);
    const flute=Math.sin(Math.PI*(v*8%1));
    return V(x+width*.14-span*far-rake*v,
     base+(top-base-1.65)*v+far*(.11-v*.30)*(top-base)-.33*belly,
     draft*(.82*belly+.12+far*.67+flute*.15));
   };
   const N=10,M=32;
   for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
    const u=i/N,v=j/M,a=cloth(u,v),bow=Math.sin(u*Math.PI);
    const shade=.69+.34*u+.19*Math.sin(Math.PI*(j%4)/4)+.07*v;
    const id=panels.push(a,0xffffff,shade,[u,v],.24*bow*(.1+.9*Math.sin(v*8*Math.PI)**2));
    if(i&&j)panels.face(id-N-2,id-N-1,id,id-1);
   }
   for(const v of [0,1]){
    for(let k=0;k<10;k++)rod(cloth(k/10,v),cloth((k+1)/10,v),.112,rail);
   }
   const lift=V(x,top-.74,0);
   rod(lift,cloth(0,1),.064,gold);rod(lift,cloth(0,.5),.037,rope);
   rod(cloth(0,0),V(x-width*.54,5.08,4.34),.055,rope);
   // Forked ribbon streamers. The large cloth moves more slowly than the tips.
   for(const s of [-1,1]){
    for(let i=0;i<=10;i++){
     const f=i*.1,k=x-f*width*.46,y=top-.26+Math.sin(f*5)*.33+s*(.19+.28*f);
     const id=wood.push(V(k,y-.32*(1-f*.73),.18),s<0?gold:verm,1,undefined,f*.85);
     wood.push(V(k,y+.32*(1-f*.73),.18),s<0?gold:verm,1,undefined,f*.85);
     if(i)wood.face(id-2,id-1,id+1,id);
    }
   }
  }
  rig(-9.5,12.54,26,11.45,1.24,1.07);
  rig(4.68,8.24,35.95,14.96,1.58,1.62);
  rig(16.26,9.05,26.85,10.82,.96,1.08);
  for(const [ax,ay,bx,by] of [[-23.2,6.61,-9.5,25.6],[-9.5,25.6,4.68,35.7],[4.68,35.7,16.26,26.5],[16.26,26.5,29,8.3]]){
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
  let disposed=false,prior='';
  function update(dt,time,cameraPosition,effects=1){
   if(disposed)return;
   const t=Number.isFinite(time)?time:0;
   const phase=t*(reduced?.015:.049)-.31,si=Math.sin(phase),cs=Math.cos(phase);
   // A complete orbit stays at least 17 m offshore. The tangent gives each
   // course its own heading and avoids a discontinuity at the end of a lap.
   const x=-249-.755*37*si+.656*57*cs,z=213-.656*37*si-.755*57*cs;
   const dx=-.755*37*cs-.656*57*si,dz=-.656*37*cs+.755*57*si;
   state.angle=phase;root.position.set(x,sea,z);root.rotation.y=-Math.atan2(dz,dx);
   const visible=!cameraPosition||root.position.distanceToSquared(cameraPosition)<650*650;
   root.visible=visible;if(!visible)return;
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
   clock.value=swell;
   froth.opacity=effects<.55?.66:.91;
  }
  function dispose(){
   if(disposed)return;disposed=true;root.removeFromParent();
   for(const mesh of resources){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}
  }
  update(0,0);
  return {state,update,dispose};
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
    return {setActive, update, status, dispose, wait,name:idName,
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
  let slow=0,steady=0,nextChange=0;
  return {get level(){return level;},get settings(){return levels[level];},
   sample(fps,now,active=true){
    if(!active||!Number.isFinite(fps)||fps<=0){slow=steady=0;return false;}
    slow=fps<40?slow+1:0;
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
 function playerLabel(name,action,distance,locale='zh-CN'){
  const table=actions[locale]||actions.en,unit=locale==='zh-CN'||locale==='zh-TW'?'米':'m';
  return name+' · '+(table[action]||table.idle)+' · '+Math.round(Math.max(0,distance))+unit;
 }
 // Canvas writes discard the current image, including writes of the same size.
 // Commit a pending change only when a new frame is about to replace it.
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
   const cap=pressure===2?1024000:pressure?1728000:budget;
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
  function present(scene,camera,detailScale,now){
   if(lost)return false;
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
 window.TemplePerformance={createSurface,createBudget,direction,poseInterval,playerLabel,levels};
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
    const initialGL=canvas?.getContext('webgl2');
    const reuse=initialGL&&!initialGL.isContextLost?.();
    const renderer = new T.WebGLRenderer({ ...(reuse?{canvas}:{}), antialias: gpuBudget.level!==2, powerPreference: 'high-performance' });
    if(canvas&&!reuse)gate.canvas=renderer.domElement;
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
      renderer.shadowMap.enabled=surface.pressure<2&&(!!gate?.hd||(gpuBudget.settings.shadows&&!gate?.eco));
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
    const scriptureBounds=layout.sideHalls.find(h=>h.id==='scripture').bounds;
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
      onEnd(){playerRing.visible=true;isMoving=false;releaseLook();nextPromptUpdate=0;}});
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
    function blocked(x, z, checkTravel=true,ignoreSeatId=chess?.seatId||roomActivities?.active?.seat?.id||null,checkNetwork=true) {
      // Shared terrain and collision are built synchronously. Decorative model
      // downloads must never freeze an otherwise navigable position.
      if(checkTravel?!companions.canTravel(player.root.position.x,player.root.position.z,x,z):!companions.canOccupy(x,z))return true;
      if (!navigation?.templeCanStand(x,z,ignoreSeatId)) return true;
      if(checkTravel&&world.architecture.pavilionDoors.some(door=>door.blocksStep(x,z)))return true;
      if(checkTravel&&!navigation.templeCanTravel(player.root.position.x,player.root.position.z,x,z,ignoreSeatId))return true;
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
    const remotes = new Map();
    const insideRitualHall=()=>navigation.templeIndoorArea(player.root.position.x,player.root.position.z)==='hall';
    const insideWealthHall=()=>navigation.templeIndoorArea(player.root.position.x,player.root.position.z)==='tea';
    const rituals = TempleRituals.create({ THREE:T,world,player,audio,blocked:(x,z)=>blocked(x,z,false),canMove:(x,z)=>!blocked(x,z),isAwaitingMovementAck:awaitingMovementAck,
      canStart:(kind)=>!flight.active&&!companions.mountSubject&&started&&!paused&&!profileOpen&&!prayer&&!motion?.busy&&!roomActivities?.isBusy&&!chess?.isBusy&&(kind==='woodfish'?insideRitualHall():insideRitualHall()||insideWealthHall())&&(!onlineMode||network?.status.connected),
      onStart:kind=>{keys.clear();yaw=kind==='woodfish'?-.28:-.35;pitch=.24;toast(kind==='woodfish'?t('慢慢走向木鱼，静心修行'):t('慢慢走到佛前，敬香合掌'));},
      onComplete:kind=>{
        if(onlineMode){network?.complete(kind);toast(t('仪式圆满，正在记下这一份善念'));}
        else {if(kind==='woodfish'){stats.practice++;stats.merit+=8;}else{stats.offerings++;stats.incense++;stats.merit+=5;}persist();updateStats();toast(kind==='woodfish'?t('木鱼修行圆满 · 功德 +8'):t('敬香圆满 · 香火 +1 · 功德 +5'));}
        audio&&audio.bell('complete');$('prayer-status').hidden=true;
      },onNotice:message=>toast(t(message)) });
    // Crowd figures share geometry and draw calls. The nearest visible guests keep their
    // original scanned outfits; the remaining figures keep their own colors, motion and gear.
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
      batch('legs',100,[[cylinder(.089,.084,1),white,0,0,0,1,1,1]]);
      batch('shoes',100,[ball(white,0,0,0,.103,.065,.17)]);
      batch('round',160,[ball(white,0,0,0,1,1,1)]);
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
      const cloudTrim=new T.Color('#f5dfa0');
      const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
      let figures=0;
      return {
        begin(){figures=0;for(const mesh of batches.values())mesh.count=0;},
        draw(r,clock,seatHeight,jumpHeight){
          figures++;const a=r.action,c=r.colors,phase=r.phase,wave=Math.sin((clock+phase)*(a==='run'?13.2:8.8));
          const t=a==='pray'?r.progress:0;
          const throwP=a==='shengbei'?Math.min(1,r.progress+(clock-(r.receivedAt??clock))/1.62):0;
          const throwGather=smooth(throwP/.22),throwDraw=smooth((throwP-.20)/.28),throwRelease=smooth((throwP-.48)/.18),throwRecover=smooth((throwP-.68)/.28);
          const kneel=a==='woodfish'?1:smooth((t-.18)/.18)*(1-smooth((t-.70)/.18));
          const bow=smooth((t-.30)/.18)*(1-smooth((t-.65)/.20));
          const join=a==='greet'?1:a==='incense'?.9:smooth(t/.16)*(1-smooth((t-.87)/.13));
          const sitting=['sit','read','tea'].includes(a),stride=a==='walk'||a==='run'?wave:0;
          const hip=sitting?seatHeight:.46-.215*kneel+Math.abs(stride)*.024;
          const lean=bow*1.18+(a==='run'?.12:a==='woodfish'?.10:join*.03)+(a==='shengbei'?.04*throwDraw-.10*throwRelease+.025*throwRecover:0);
          transform.position.copy(r.anchor.position);transform.position.y+=jumpHeight;transform.quaternion.copy(r.anchor.quaternion);
          if(r.lieBlend){transform.rotateX(-Math.PI*.5*smooth(r.lieBlend));transform.position.y+=.34*smooth(r.lieBlend);}
          transform.scale.setScalar(1);transform.updateMatrix();worldMatrix.copy(transform.matrix);
          transform.position.set(0,hip,0);transform.rotation.set(lean,0,stride*.025);transform.updateMatrix();
          torsoMatrix.multiplyMatrices(worldMatrix,transform.matrix);
          put('robe',c.robe,torsoMatrix,0,0,0);put('sash',c.sash,torsoMatrix,0,0,0);
          if(r.appearance.outfitId==='cloud'||r.appearance.outfitId==='golden')put('box',cloudTrim,torsoMatrix,-.103,.38,.274,.035,.42,.038,0,0,-.44);
          put('head',c.skin||skinDefault,torsoMatrix,0,.974,0,1,1,1,join*.07);
          r.headWorld.set(0,.974,0).applyMatrix4(torsoMatrix);
          const gear=r.appearance.gear||{};
          if(gear.neck==='gold'||r.appearance.goldBeads||gear.neck==='sandal')put('round',gear.neck==='gold'||r.appearance.goldBeads?gold:wood,torsoMatrix,0,.54,.222,.21,.066,.048);
          if(gear.waist==='pouch'||gear.waist==='jade')put('round',gear.waist==='jade'?jade:wood,torsoMatrix,.20,.13,.220,.078,.10,.046);
          for(const side of [-1,1]){
            const swing=side*stride;
            armTop.set(side*.25,.55,.01);
            elbow.set(side*(.31-.09*join),.30+.06*join,.015+.21*join+.07*swing);
            palm.set(side*(.32-.286*join),.12+.395*join,.032+.30*join+.16*swing);
            if(a==='shengbei'){
              elbow.set(side*.30,.31,.10).lerp(new T.Vector3(side*.25,.35,.34),throwGather).lerp(new T.Vector3(side*.30,.43,-.015),throwDraw).lerp(new T.Vector3(side*.28,.39,.39),throwRelease);
              palm.set(side*.32,.18,.05).lerp(new T.Vector3(side*.12,.59,.24),throwGather).lerp(new T.Vector3(side*.15,.66,.035),throwDraw).lerp(new T.Vector3(side*.20,.48,.59),throwRelease).lerp(new T.Vector3(side*.30,.23,.13),throwRecover);
            }
            if(bow){palm.y-=.18*bow;palm.z+=.26*bow;}
            if(sitting){elbow.set(side*.26,.29,.17);palm.set(side*(a==='sit'?.22:.15),a==='sit'?.14:.39,.32);}
            if(a==='tea'&&side===1){palm.y+=.13*(1+Math.sin(clock*1.8));}
            if(a==='woodfish'&&side===1){palm.set(.2,.50+.17*Math.cos(clock*7),.44);}
            segment('sleeve',c.robe,torsoMatrix,armTop,elbow);segment('sleeve',c.robe,torsoMatrix,elbow,palm,.86);
            put('hands',c.skin,torsoMatrix,palm.x,palm.y,palm.z,.058-.026*join,.077,.049);
            if(a==='woodfish'&&side===1){put('stick',wood,torsoMatrix,palm.x,palm.y,palm.z+.17,.018,.34,.018,Math.PI/2);put('round',wood,torsoMatrix,palm.x,palm.y,palm.z+.33,.072,.065,.075);}
            if(a==='tea'&&side===1)put('round',jade,torsoMatrix,palm.x,palm.y+.032,palm.z+.035,.054,.058,.054);
            if(a==='incense'&&side===1&&r.progress<.63)put('stick',gold,torsoMatrix,.015,palm.y+.23,palm.z,.012,.52,.012);
            const angle=sitting?-1.04:kneel*1.05+swing*(a==='run'?.69:.42)-(a==='jump'?.28:0);
            armTop.set(side*.135,hip+.015,0);
            palm.set(side*.135,Math.max(.07,hip-.39*Math.cos(angle)),.045-.36*Math.sin(angle));
            segment('legs',c.robe,worldMatrix,armTop,palm);put('shoes',gear.feet==='indigo'?shoeIndigo:shoeBrown,worldMatrix,palm.x,palm.y,palm.z+.032);
          }
          if(a==='read')put('box',paper,torsoMatrix,0,.40,.38,.38,.028,.24,-.22);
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
    function setRemoteDetail(r,detailed){
      if(detailed===!!r.detail)return;
      if(detailed){
        r.detail=TempleActors.create(T,{...r.appearance,gear:{...r.appearance.gear}});
        r.anchor.add(r.detail.root);
      }else{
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
      detailCount=selected.size;
      for(const r of people)setRemoteDetail(r,selected.has(r));
    }
    function updateRemoteAppearance(r,p){
      const a=r.appearance,colors=r.colors;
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
      remotes.set(p.id,r);nextDetailCheck=0;
    }
    function removeRemote(id){
      const r=remotes.get(id);if(!r)return;
      setRemoteDetail(r,false);r.anchor.removeFromParent();r.label.remove();r.speech?.element.remove();remotes.delete(id);nextDetailCheck=0;
      if(!remotes.size&&crowd){crowd.dispose();crowd=null;}
    }
    let remoteRoom=null;
    function updateRemote(r,p,now,realtime=false){
      r.missingSince=null;
      updateRemoteAppearance(r,p);
      const name=p.name||t('guest');if(r.label.textContent!==name)r.label.textContent=name;
      if(p.x!==r.target.x||p.z!==r.target.z||p.yaw!==r.yaw){
        // Blend from the last displayed transform. Repeated snapshots at the
        // same destination must never rewind or restart an ongoing stride.
        r.from.copy(r.anchor.position);r.fromYaw=r.anchor.rotation.y;
        const elapsed=now-(r.lastPacket??(now-300));
        r.target.set(p.x,groundHeight(p.x,p.z),p.z);r.yaw=p.yaw;r.motionStart=now;
        r.motionMs=realtime?Math.min(120,Math.max(85,elapsed)):Math.min(500,Math.max(120,elapsed));
        if(Math.hypot(r.from.x-p.x,r.from.z-p.z)>6||
           !navigation.templeCanTravel(r.from.x,r.from.z,p.x,p.z))r.motionMs=0;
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
        const r=remotes.get(p.id);if(r){if(now-(r.streamAt||0)<1200){updateRemoteAppearance(r,p);const name=p.name||t('guest');if(r.label.textContent!==name)r.label.textContent=name;}else updateRemote(r,p,now);}
      }
    }
    function reconcilePosition(confirmed,preserve){
      if(flight.active&&confirmed)flight.finish();
      if(!confirmed||![confirmed.x,confirmed.z,confirmed.yaw].every(Number.isFinite))return;
      const position=player.root.position;
      // The local movement journal permits up to 55 metres without acknowledgement.
      const nearby=Math.hypot(confirmed.x-position.x,confirmed.z-position.z)<=55.01;
      position.set(confirmed.x,groundHeight(confirmed.x,confirmed.z),confirmed.z);
      player.root.rotation.y=confirmed.yaw;
      if(companions.mountSubject)companions.reconcileRide(player,preserve&&nearby);
    }
    if(window.TempleNetwork&&onlineMode){
      network=new TempleNetwork({
        onWelcome:msg=>{
          // A network welcome resets server-owned activities, not the keyboard.
          // Keyup, blur and pause remain authoritative for physical input.
          prayer=null;rituals.cancel();roomActivities?.reset({notifyStop:false});chess?.reset();motion?.reset({keepRun:msg.resumedPosition});$('prayer-status').hidden=true;document.body.classList.remove('praying');
          const own=msg.players.find(p=>p.id===msg.id);reconcilePosition(own,msg.resumedPosition);
          if(msg.stats){stats={...stats,...msg.stats};persist();updateStats();}
          syncRemoteRoster(msg.players,msg.room,msg.id);
          $('save-status').textContent=t('累计功德已保存');
          if(msg.reconnected)toast(t('已恢复连接，累计功德已保留'),5);
        },
        onSnapshot:msg=>syncRemoteRoster(msg.players,network.status.room,network.status.id),
        onMotion:msg=>{if(!msg||msg.id===network?.status.id)return;const r=remotes.get(msg.id);if(!r)return;const now=performance.now();if(msg.type==='pose'){r.action=msg.lying?'lie':'idle';r.progress=0;r.receivedAt=clock;r.lastPacket=now;r.streamAt=now;return;}updateRemote(r,{...r.appearance,id:msg.id,x:msg.x,z:msg.z,yaw:msg.yaw,action:msg.action,progress:0},now,true);r.streamAt=now;},
        onChat:msg=>{if(msg.id===network.status.id)return;const r=remotes.get(msg.id);if(!r)return;r.speech?.element.remove();const el=document.createElement('div');el.className='speech remote-speech';el.textContent=msg.text;$('speech-layer').appendChild(el);r.speech={element:el,expires:performance.now()+8000};},
        onPresence:()=>{},
        onSeats:seats=>{roomActivities?.setOccupancy(seats.filter(s=>s.sessionId!==network?.status.id));if(!roomActivities?.active&&!network?.status.seatReleasePending&&seats.some(s=>s.sessionId===network?.status.id))network?.releaseSeat();},
        onProfile:msg=>applyProfile(msg.profile,msg.appearance),
        onReward:msg=>{stats={...stats,...msg.stats};persist();updateStats();$('save-status').textContent=t('累计功德已保存');if(!msg.silent)toast(t('notice.saved',{action:msg.action==='woodfish'?t('修行圆满'):msg.action==='incense'?t('敬香圆满'):t('礼拜圆满')}));},
        onStatus:status=>{
          $('save-status').textContent=status.storageAvailable===false?t('当前浏览器无法保留身份，下次可能无法找回'):status.pendingComplete?t('正在保存这份善念…'):status.connected?t('累计功德已保存'):t('正在连接累计存档…');
          if(entryPending)updateEntry(status);
        },
        onError:msg=>{const key='error.'+msg.code;const message=t(key)!==key?t(key):(t(msg.message)||t('error.generic'));toast(message);profilePanel?.setError(message);if((msg.code==='speed'||msg.code==='invalid_state')&&msg.confirmed){roomActivities?.reset({notifyStop:false});chess?.reset();motion?.reset({keepRun:true});reconcilePosition(msg.confirmed,true);}if(msg.code==='busy'||msg.code==='action_position'||msg.code==='speed'||(msg.code==='invalid_state'&&msg.confirmed)){prayer=null;rituals.cancel();$('prayer-status').hidden=true;document.body.classList.remove('praying');}}
      });
    }
    function applyProfile(profile,appearance){
      if(!profile)return;latestProfile=profile;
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
    motion=window.TemplePlayerMotion.create({player,navigation,isMounted:()=>!!companions.mountSubject,canStart:kind=>!flight.active&&(!companions.mountSubject||(kind==='run'&&!companions.transitioning))&&started&&!paused&&!profileOpen&&!shengbei?.isOpen&&!shengbei?.isAnimating&&!rituals.active&&!roomActivities?.isBusy&&!chess?.isBusy&&!network?.status.pendingComplete&&(!onlineMode||network?.canRoam),onRequest:stopPrayer,notice:toast});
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
      if(flight.active){
        roomActivities?.setEnabled(false);
        $('interact').disabled=$('practice').disabled=$('offer-incense').disabled=true;
        targetRing.visible=false;return;
      }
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
      profilePanel?.setStarted(started&&!paused);profilePanel?.setBusy(busy||!network?.status.connected);
      const disconnected=onlineMode&&!network?.status.connected;
      const animal=companions.mountSubject||(!nearest&&!motion?.busy?care.select(atWishTree()):null);
      const petText=animal?care.describe(animal):null;
      $('interact').dataset.label=petText?.button||t('hud.bow');
      const guideNear=atFortuneGuide();
      const shengbeiNear=!!shengbei?.near(player.root.position);
      $('interact').disabled = !started || paused || profileOpen || busy || companions.transitioning || (animal?.spec.kind==='alpaca' && onlineMode && !network?.canRoam) || (!animal && !guideNear && !shengbeiNear && (!nearest || nearest.npc || disconnected));
      const ritualBlocked=!!companions.mountSubject||!started||paused||profileOpen||!!shengbei?.isOpen||!!shengbei?.isAnimating||!!rituals.active||!!roomActivities?.isBusy||!!chess?.isBusy||network?.status.pendingComplete||disconnected;
      $('practice').disabled=ritualBlocked||!insideRitualHall();
      $('offer-incense').disabled=ritualBlocked||!(insideRitualHall()||insideWealthHall());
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
      else if(['scripture','tea'].includes(navigation?.templeIndoorArea(player.root.position.x,player.root.position.z))){$('interaction-label').textContent=t(player.root.position.x<0?'room.scripture':'room.tea');$('interaction-note').textContent=t('room.return');}
      else if(!navigation?.templeIndoorArea(player.root.position.x,player.root.position.z)&&(player.root.position.z>11||Math.abs(player.root.position.x)>8)){$('interaction-label').textContent=t('exterior.explore');const p=player.root.position;$('interaction-note').textContent=t(Math.abs(p.x)<7&&p.z<74?'exterior.ramp':p.x>=0&&p.x<78&&p.z>73&&p.z<88?'exterior.path':'exterior.shore');}
      else { $('interaction-label').textContent = t('走近一方空拜垫'); $('interaction-note').textContent = t('中央一列的空拜垫正在等你'); }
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
      if (blocked(mat.x, mat.z)) return false;
      keys.clear();
      prayer = { time: 0, alignTime: 0, aligning: true, mat, from: player.root.position.clone() };
      $('prayer-status').hidden = false; document.body.classList.add('praying');
      audio && audio.bell('start'); updatePrompt(); return true;
    }
    function stopPrayer() {
      if (!prayer) return;
      prayer = null;
      $('prayer-status').hidden = true;
      document.body.classList.remove('praying');
      updatePrompt();
    }
    function finishPrayer() {
      if(onlineMode)network?.complete('pray');
      else{stats.count++; stats.merit += 10; stats.incense++; persist(); updateStats();}
      prayer.time = 0;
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
    function finishEntry() {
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
      if(flight.active){flight.back();return;}
      if(!readyToPet()||care.active){toast(window.TempleFlight.words()[12]);return;}
      if(!flight.begin())return;
      releaseLook();keys.clear();motion.reset();setOverview(0);
      $('temple-menu')?.removeAttribute('open');
      if($('game').classList.contains('chat-open'))$('chat-close')?.click();
      document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'flight'}));
      playerRing.visible=targetRing.visible=isMoving=false;
      updatePrompt();
    }
    function readyToPet(){
      return !flight.active&&started&&!paused&&!profileOpen&&!prayer&&!motion?.busy&&!chess?.isBusy&&!rituals.active&&!roomActivities?.isBusy&&!network?.status.pendingComplete&&!companions.mountSubject&&!guide.isOpen&&!wishes.isOpen&&!shengbei?.isOpen&&!shengbei?.isAnimating&&(!onlineMode||network?.canRoam);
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
    $('interact').addEventListener('click', () => {
      unlockAudio();
      if(atFortuneGuide()){guide.open(player.root.position);return;}
      if(shengbei?.near(player.root.position)){shengbei.open();return;}
      if(!petNearby()){if(atWishTree())wishes.open();else startPrayer();}
    });
    $('practice').addEventListener('click',()=>{stopPrayer();unlockAudio();rituals.start('woodfish');});
    $('offer-incense').addEventListener('click',()=>{stopPrayer();unlockAudio();rituals.start('incense',insideWealthHall()?'wealth':'hall');});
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
      if(event.defaultPrevented||event.isComposing||event.keyCode===229||shengbei?.isOpen||shengbei?.isAnimating||chess?.isBusy||wishes.isOpen||profileOpen||guide.isOpen||document.querySelector('dialog[open]')||roomActivities?.panelOpen||gate?.inLite)return;
      if((event.code==='Space'||event.code==='Enter')&&event.target?.closest?.('button:focus-visible,summary:focus-visible,a:focus-visible'))return;
      const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||'');
      if(entryPending&&!typing&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(event.code)){
        event.preventDefault();keys.add(event.code);return;
      }
      if (event.code === 'Escape') {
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
        }else if(!event.repeat&&event.code==='KeyH')flight.hold();
        else if(!event.repeat&&event.code==='KeyT')flight.tour();
        return;
      }
      if (prayer && !event.repeat && event.code !== 'KeyE') stopPrayer();
      if (event.code === 'Enter') { event.preventDefault(); releaseLook();keys.clear(); if($('chat-toggle'))$('chat-toggle').click();else $('chat-input').focus(); return; }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE'].includes(event.code)) event.preventDefault();
      if (event.repeat && ['KeyE','Space','KeyC','KeyZ','KeyG'].includes(event.code)) return;
      if(['Space','KeyC','KeyZ','KeyG'].includes(event.code)){event.preventDefault();motion.request({Space:'jump',KeyC:'sit',KeyZ:'lie',KeyG:'greet'}[event.code]);return;}
      if (event.code === 'KeyE') { if(atFortuneGuide()){unlockAudio();guide.open(player.root.position);return;} if(shengbei?.near(player.root.position)){unlockAudio();shengbei.open();return;} if(motion?.busy){motion.stand();return;}unlockAudio();if(!companions.mountSubject&&locateMat()&&!roomActivities?.isBusy&&!chess?.isBusy){startPrayer();return;}if(petNearby())return;if(atWishTree()){wishes.open();return;}if(roomActivities?.interact())return; startPrayer(); return; }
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
    const roomCameraBoxes=(garden?.cameraObstacles ?? navigation.roomColliders.cameraObstacles).map(b=>new T.Box3(new T.Vector3(b.x-b.hx,b.y-b.hy,b.z-b.hz),new T.Vector3(b.x+b.hx,b.y+b.hy,b.z+b.hz)));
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
      const p = player.root.position;
      const lookingUp=overview===4,exteriorView=flight.active||overview>0&&!lookingUp;
      const indoor=lookingUp||!!navigation?.templeIndoorArea(reviewCamera?.position[0]??p.x,reviewCamera?.position[2]??p.z);
      const outside=!indoor&&(p.z>10||Math.abs(p.x)>8);
      world.scene.fog.density=lookingUp?.006:overview===2?.0006:exteriorView?.001:outside?.0015:.010;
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
      const availableDistance=distance-foyer*Math.max(0,distance-5.45);
      const cameraDistance=roomActivities?.isBusy?Math.min(availableDistance,4.8):availableDistance;
      const aimHeight=motion?.action==='sit'||motion?.action==='lie'?.65:indoor&&!['scripture','tea'].includes(navigation.templeIndoorArea(p.x,p.z))&&!roomActivities?.isBusy&&!chess?.isBusy?(layout.camera.hallTargetHeight??2.7):layout.camera.targetHeight;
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
      protectCamera(eye,desiredCamera,predictedView);
      if(exteriorCameraReady){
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
      if(immediate||snapAfterVisit){camera.position.copy(desiredCamera);snapAfterVisit=false;} else camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * 7));
      protectCamera(eye,camera.position,renderedView);
      if(eye.distanceTo(camera.position)<2.2&&eye.distanceTo(desiredCamera)>3.2)camera.position.copy(desiredCamera);
      const finalFloor=groundHeight(camera.position.x,camera.position.z);if(Number.isFinite(finalFloor))camera.position.y=Math.max(camera.position.y,finalFloor+.5);
      target.set(p.x - Math.sin(yaw) * .8, p.y+aimHeight, p.z - Math.cos(yaw) * .8); if(care.zoom>.001)target.lerp(care.focus,care.zoom);camera.lookAt(target);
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
      player.root.position.y=groundHeight(player.root.position.x,player.root.position.z);
      const stick = window.TempleTouchInput;
      if (prayer && (stick?.x || stick?.y)) stopPrayer();
      if(onlineMode&&!network?.canRoam){isMoving=false;return;}
      if(companions.transitioning){isMoving=false;return;}
      if(chess?.isBusy){isMoving=false;return;}
      if(roomActivities?.isBusy){isMoving=false;roomActivities.update(dt,clock);return;}
      if(wishes.isOpen||profileOpen||guide.isOpen||shengbei?.isOpen){isMoving=false;player.pose(clock,false);return;}
      if(shengbei?.isAnimating){isMoving=false;return;}
      if(prayer&&network?.status.pendingComplete){isMoving=false;player.hideProps();player.pose(clock,false);return;}
      if(rituals.active){rituals.update(dt,clock);$('prayer-status').hidden=rituals.active?.stage!=='acting';if(rituals.active?.stage==='acting'){$('prayer-word').textContent=rituals.active.kind==='woodfish'?t('木鱼静心'):t('敬香合掌');$('prayer-progress').style.width=`${rituals.progress*100}%`;}return;}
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
        if (!blocked(position.x + vx, position.z) && companions.canRideTo(position.x+vx,position.z,player.root.rotation.y)) position.x += vx;
        if (!blocked(position.x, position.z + vz) && companions.canRideTo(position.x,position.z+vz,player.root.rotation.y)) position.z += vz;
        const facing = Math.atan2(vx, vz);
        const difference = Math.atan2(Math.sin(facing - player.root.rotation.y), Math.cos(facing - player.root.rotation.y));
        const nextYaw=player.root.rotation.y+difference*Math.min(1,dt*12);
        if(companions.canRideTo(position.x,position.z,nextYaw))player.root.rotation.y=nextYaw;
        isMoving=Math.hypot(position.x-fromX,position.z-fromZ)>1e-7;
        if(isMoving&&!companions.mountSubject&&motion.action!=='jump')world.landscape?.trackWalk(fromX,fromZ,position.x,position.z,clock);
        if(isMoving)footsteps += dt;
        if (footsteps > .40) { footsteps = 0; audio && audio.step(); }
      }
      player.root.position.y=groundHeight(player.root.position.x,player.root.position.z);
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
        clock += dt; updatePlayer(dt);
      }
      audioEnvironment.position=player.root.position;audioEnvironment.indoors=!flight.active&&!!navigation.templeIndoorArea(player.root.position.x,player.root.position.z);audioEnvironment.active=started&&!paused;audioEnvironment.weather=ambience?.state.weather||'clear';
      audio?.update(dt,audioEnvironment.active&&!flight.active&&insideRitualHall(),audioEnvironment);
      if(network?.canRoam){network.sendState(flight.active?flight.home:{x:player.root.position.x,z:player.root.position.z,yaw:player.root.rotation.y,action:chess?.isBusy?chess.action:prayer?(prayer.aligning?'walk':'pray'):rituals.active?rituals.action:roomActivities?.active?roomActivities.action:shengbei?.isAnimating?'shengbei':motion?.action||(isMoving&&!paused?'run':'idle'),progress:prayer?Math.min(1,prayer.time/PRAYER_DURATION):roomActivities?.active?roomActivities.progress:shengbei?.isAnimating?shengbei.progress:motion?.action?motion.progress:rituals.progress});}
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
      if(started&&!paused){
        companions.update(dt,clock,flight.active?flight.origin:player.root.position);
        companions.updateRide(dt,clock,player,isMoving,isMoving,(x,z)=>(!onlineMode||network?.canRoam)&&!blocked(x,z));
        if(!flight.active)pets.update(dt,player.root);
        care.update(dt,clock,camera,!isMoving&&readyToPet());
        voyage.update(dt,clock,camera.position,effectsLevel());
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
      motion?.render();updateCamera(dt); updateLabels();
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
      const refreshRemoteLabels=remotes.size<=6||now>=nextRemoteLabels;
      const hideNames=$('game').classList.contains('hide-player-text');
      if(refreshRemoteLabels)nextRemoteLabels=now+100;
      crowd?.begin();
      for(const r of remotes.values()){
        const root=r.anchor,position=root.position;
        const motionT=r.motionMs?Math.min(1,Math.max(0,(now-r.motionStart)/r.motionMs)):1;
        if(position.x!==r.target.x||position.z!==r.target.z){
          position.lerpVectors(r.from,r.target,motionT);
          position.y=groundHeight(position.x,position.z);
        }
        root.rotation.y=r.fromYaw+Math.atan2(Math.sin(r.yaw-r.fromYaw),Math.cos(r.yaw-r.fromYaw))*motionT;
        const lieStep=dt/navigation.PLAYER_MOTION.transitionSeconds;
        if(r.action==='lie')r.lieBlend=Math.min(1,(r.lieBlend||0)+lieStep);
        else r.lieBlend=r.action==='idle'?Math.max(0,(r.lieBlend||0)-lieStep):0;
        if(r.action==='incense'&&r.progress>.63&&!r.inserted){rituals.insertIncense(navigation.templeIndoorArea(r.target.x,r.target.z)==='tea'?world.rituals.wealthIncense.burner:undefined);r.inserted=true;}if(r.action!=='incense')r.inserted=false;
        if(r.speech&&now>r.speech.expires){r.speech.element.remove();r.speech=null;}
        const visible=mayShowRemote(r), actor=r.detail;
        root.visible=visible;
        if(!visible){r.label.hidden=true;if(r.speech)r.speech.element.hidden=true;continue;}
        const jumpHeight=r.action==='jump'?navigation.templeJumpHeight(Math.min(1,r.progress+(clock-(r.receivedAt??clock))/navigation.PLAYER_MOTION.jumpSeconds)):0;
        const lounging=r.action==='read'||r.action==='tea';
        const seat=lounging?layout.seats.find(s=>Math.hypot(s.position[0]-r.target.x,s.position[2]-r.target.z)<.56):r.action==='sit'?stoneChessProps?.nearest(r.target,.38):null;
        // A freshly created scanned actor deliberately hides its procedural
        // meshes until textures arrive. Keep a colored figure on screen until
        // its actual drawable outfit is ready, including after a reconnect.
        const drawnDetail=actor&&!!actor.root.userData.outfitAsset;
        if(actor){
          actor.root.visible=!!drawnDetail;
          if(!drawnDetail&&now>=(r.pendingRetryAt??0)){r.pendingRetryAt=now+750;actor.pose(0,false);}
        }
        if(drawnDetail){
          actor.root.position.y=jumpHeight;actor.hideProps();
          if(r.action==='woodfish'||r.action==='incense')actor.ritualPose(r.progress*(r.action==='woodfish'?7.2:5.8),r.action,r.progress);
          else if(r.action==='shengbei')actor.throwPose(Math.min(1,r.progress+(clock-(r.receivedAt??clock))/1.62));
          else if(lounging)actor.loungePose(clock,r.action,r.progress,{seatHeight:seat?.seatHeight??.16});
          else if(r.lieBlend>0)window.TemplePlayerMotion.applySupinePose(actor,clock,r.lieBlend);
          else if(r.action==='sit'&&seat)actor.loungePose(clock,'sit',0,{seatHeight:seat.seatHeight,blend:1,stoneStool:true});
          else if(['run','jump','sit','greet'].includes(r.action))actor.freePose(clock,r.action);
          else actor.pose(clock,r.action==='walk',r.action==='pray'?r.progress:null);
          actor.head.getWorldPosition(r.headWorld);
        }else{
          if(!crowd){crowd=createRemoteCrowd();crowd.begin();}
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
        renderer.shadowMap.enabled=settings.shadows&&surface.pressure<2;renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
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
    addEventListener('pagehide',event=>{if(!event.persisted){chess?.dispose();uploadedProps?.dispose();world.architecture?.decor?.dispose();rituals.dispose?.();shengbei?.dispose?.();replacementStatue?.disposeBlessing?.();herd.dispose();flight.dispose();care.dispose();voyage.dispose();pets.dispose();}});
    // Read-only diagnostics for reproducible acceptance checks; never alters game state.
    window.templeDiagnostics = () => ({
      guide:guide.diagnostics?.()??null,shengbei:shengbei?.diagnostics?.()??null,motion:motion?.diagnostics(),version:layout.version,groundSource:"shared-mesh-and-structure",
      ready: true, started, paused, identity: { ...identity },floorY:world.floorY??0,
      player: { x: +player.root.position.x.toFixed(3), y:+player.root.position.y.toFixed(3), z: +player.root.position.z.toFixed(3), facing: +player.root.rotation.y.toFixed(3) },
      statue:replacementStatue?{...replacementStatue.state}:null,
      uploadedProps:uploadedProps?{...uploadedProps.state}:null,
      loading:{...TempleAssets.state}, companions:companions.diagnostics(), pets:pets.status(),petting:care.active,flight:flight.state(),voyage:voyage.state,herd:herd.diagnostics(),
      exterior:exterior?{...exterior.state}:null,
      stats: { ...stats }, saveAvailable,
      profile:latestProfile,profileUI:profilePanel?.diagnostics?.(),locale:window.TempleI18n?.locale,roomActivities:roomActivities?.diagnostics?.(),architecture:world.architecture?.state,garden:garden?.state,
      prayer: prayer ? { progress: +(prayer.time / PRAYER_DURATION).toFixed(3), mat: prayer.mat.id } : null,
      ritual:rituals.active?{kind:rituals.active.kind,stage:rituals.active.stage,progress:rituals.progress,strikes:rituals.active.strikes}:null,
      insertedIncense:rituals.inserted,
      network:network?{...network.status,crowd:{detailed:detailCount,...(crowd?.stats()||{figures:0,draws:0})},remotes:[...remotes].map(([id,r])=>({id,x:r.target.x,z:r.target.z,action:r.action,progress:r.progress,speech:r.speech?.element.textContent||null}))}:null,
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
