// Refit the votives on the existing PTL shelves. Their original discs and the
// coloured teaching caps are retained. Each batch spans a short section of
// shelving so the curved eyelids and incised hems are drawn only up close.
(function(){
 'use strict';
 const shelves={
  // filtered triangle count, followed by [first face, number of seats]
  17:[41216,[[5090,5],[6834,5],[8816,7],[11248,7],[13870,5],[15614,5],
              [17546,5],[19290,5],[21200,4],[22600,4]]],
  21:[51194,[[3098,18],[8834,12],[14664,18],[20400,12],[26194,5]]],
  22:[47047,[[20906,6]]],
  24:[90020,[[14830,24],[33176,24]]]
 };
 const kits=new WeakMap();
 const gold=0xe5a347,light=0xffda8c,bronze=0x874015,skin=0xf9c977,
       ink=0x38221a,blue=0x172f4e,red=0xa22b1d,green=0x22857d;
 const tau=Math.PI*2;
 function studio(T){
  const pos=[],color=[],ix=[],hue=new T.Color();
  function point(x,y,z,c,k=1){
   hue.setHex(c);pos.push(x,y,z);color.push(hue.r*k,hue.g*k,hue.b*k);
  }
  function grid(rows,n,closed=true){
   const first=pos.length/3;
   for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
    rows[i](j/(closed?n:n-1),j);
    if(i&& (closed||j<n-1)){
     const a=first+(i-1)*n+j,b=first+(i-1)*n+(j+1)%n;
     ix.push(a,b,a+n,b,b+n,a+n);
    }
   }
  }
  // Elliptical horizontal sections with optional fluting on robes and lotus.
  function turn(rows,n,x=0){
   grid(rows.map(([y,w,d,z,c,flute=0])=>t=>{
    const a=tau*t,fold=.5-.5*Math.cos((flute>0?14:8)*a+.9*y);
    const scale=1+Math.abs(flute)*fold;
    point(x+w*Math.sin(a)*scale,y,z+d*Math.cos(a)*scale,c,1-Math.min(.4,Math.abs(flute)*4)*(1-fold));
   }),n);
  }
  // A varying-width ribbon on a curved surface. The crease and ridges have
  // separate depths. Useful for borders, brows and the line of the mouth.
  function strip(path,w,c,shade=bronze){
   grid([-1,0,1].map(side=>(t,j)=>{
    const [x,y,z,s=1]=path[j],l=path[Math.max(j-1,0)],r=path[Math.min(j+1,path.length-1)];
    const dx=r[0]-l[0],dy=r[1]-l[1],q=side*w*s/(Math.hypot(dx,dy)||1);
    point(x-q*dy,y+q*dx,z+(side===0?.45:-.35)*w,side<0?shade:c);
   }),path.length,false);
  }
  function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(color,3));
   g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  return {point,grid,strip,turn,finish};
 }
 function casting(T,kind,near){
  const {turn,grid,strip,point,finish}=studio(T),cap=kind!==0;
  const n=near?16:8;
  // Two rows of shallow lotus petals. The undercut rim rests on the shelf.
  turn(near?[[0,.345,.136,.044,bronze],[.012,.358,.141,.044,light],
   [.024,.351,.138,.044,gold],[.036,.316,.127,.044,bronze],
   [.057,.318,.125,.044,gold,.091],[.074,.285,.118,.044,light,.071],
   [.080,.294,.123,.044,bronze],[.105,.326,.131,.044,gold,.075],
   [.123,.35,.138,.044,light],[.135,.345,.132,.044,bronze],[.137,.02,.009,.044,red]]:
   [[0,.345,.136,.044,bronze],[.062,.313,.128,.044,gold],[.128,.356,.14,.044,light],[.133,.02,.01,.044,red]],near?42:10);
  // The torso flows into the narrow waist and the high collar. Never grow
  // into the rim behind the ears or through the neighbouring cubicle.
  turn(near?[[.164,.247,.114,.02,bronze],[.254,.217,.121,.021,gold,-.055],
   [.289,.163,.109,.018,bronze,-.092],[.361,.135,.095,.013,gold,-.052],
   [.448,.157,.102,.011,gold,-.029],[.51,.192,.111,.008,gold],
   [.55,.185,.102,.006,light],[.595,.097,.081,.006,gold],
   [.605,.074,.068,.006,bronze],[.669,.066,.059,.006,skin]]:
   [[.168,.233,.117,.02,bronze],[.343,.14,.104,.012,gold],[.523,.209,.107,.007,gold],
    [.606,.077,.069,.006,light],[.675,.064,.06,.005,skin]],n);
  for(const s of [-1,1]){
   // Seated robe with crossed hems and an uninterrupted knee silhouette.
   turn([[.119,.111,.081,.052,bronze],[.143,.169,.122,.054,gold],
     [.188,.185,.135,.054,gold],[.223,.154,.119,.048,light],[.263,.039,.052,.036,gold]],near?14:7,s*.16);
   if(near){
    for(const j of [0,1,2]){
     const path=[];
     for(let i=0;i<=8;i++){
      const a=i*Math.PI/9+.1;
      path.push([s*(.16+.18*Math.cos(a)),.152+.021*j+.008*Math.cos(2*a),
       .055+(.138-.005*j)*Math.sin(a),Math.sin(a)]);
     }
     strip(path,.006,j===1?light:gold);
    }
   }
   // Cast the curved sleeve through shoulder, elbow and wrist. The two
   // different hand heights follow the opposing gestures in the PTL file.
   const palm=kind===2?.392:.315;
   const axis=near?[[.133,.537,.011,.01],[.155,.526,.013,.04],[.169,.519,.015,.054],[.18,.504,.019,.061],
     [.195,.462,.033,.057],[.207,.411,.044,.052],[.215,.367,.065,.056],[.211,.342,.089,.057],
     [.19,.332,.12,.055],[.13,.334+(palm-.317)*.56,.145,.051],
     [.115,.337+(palm-.317)*.71,.15,.053],[.109,.337+(palm-.317)*.74,.151,.053],[.106,.337+(palm-.317)*.77,.152,.043],
     [.099,.337+(palm-.317)*.8,.153,.036],[.066,palm+.002,.165,.037],[.034,palm-.004,.173,.032],
     [.008,palm+.001,.176,.021],[0,palm+.004,.176,.006]]:
    [[.15,.54,.01,.056],[.215,.353,.066,.062],[.155,.331+(palm-.317)*.4,.138,.049],[.028,palm,.167,.034]];
   const u=new T.Vector3(),v=new T.Vector3(),dir=new T.Vector3();
   grid(axis.map(([x,y,z,r],j)=>t=>{
    const a=axis[Math.max(0,j-1)],b=axis[Math.min(axis.length-1,j+1)];
    dir.set(s*(b[0]-a[0]),b[1]-a[1],b[2]-a[2]).normalize();
    u.set(-dir.y,dir.x,0).normalize();v.crossVectors(dir,u);
    const theta=t*tau,vec=u.multiplyScalar(Math.cos(theta)*r).addScaledVector(v,Math.sin(theta)*r);
    const c=near?(j>=axis.length-5?skin:j>=axis.length-7?light:j===axis.length-8?bronze:gold):j===3?skin:gold;
    point(s*x+vec.x,y+vec.y,z+vec.z,c);
   }),near?10:5);
   if(near){
    for(let j=0;j<4;j++){
     const y=palm-.018+j*.011;
     strip([[s*.004,y,.197,.12],[s*.036,y+.002,.208],[s*.073,y+.011,.201],[s*.085,y+.016,.186,.25]],.0054,skin,gold);
    }
    strip([[s*.017,palm+.018,.189,.2],[s*.035,palm+.03,.199],[s*.069,palm+.03,.195],[s*.087,palm+.014,.179,.1]],.009,skin,gold);
    // Overlapping mantle with a folded border on the left shoulder.
    const c=s===1?light:red;
    const path=s===1?[[.135,.556,.051,.22],[.106,.558,.10],[.064,.505,.12],[.032,.472,.122],[-.016,.435,.125],[-.081,.405,.1],[-.138,.394,.068,.25]]:
    [[-.131,.557,.056,.22],[-.099,.556,.105],[-.063,.533,.121],[-.026,.511,.126],[.014,.49,.129,.31]];
    strip(path,.018,c);
    strip(path.map(([a,b,d,k])=>[a,b+.013,d+.005,k]),.0036,light,gold);
    for(let j=0;j<3;j++){
     const f=.027*j;
     strip([[s*.096,.447-f,.073,.06],[s*.112,.458-f,.083],[s*.132,.47-f,.067],[s*.165,.482-f,.06,.05]],.004,j===1?light:gold);
     strip([[s*.161,.434-f,.066,.1],[s*.182,.442-f,.093],[s*.202,.449-f,.092],[s*.224,.446-f,.081],[s*.239,.439-f,.053,.16]],.004,gold);
     strip([[s*.119,.318-f,.103,.05],[s*.076,.304-f,.134],[s*.028,.298-f,.148],[0,.3-f,.15,.22]],.005,gold);
    }
   }
  }
  if(near){
   // Tuck the end of the crossed mantle between the knees.
   grid([[.123,.09,.175,bronze],[.138,.086,.18,light],[.148,.08,.18,red],
    [.207,.056,.17,gold],[.25,.035,.153,gold],[.275,.024,.125,bronze]].map(([y,w,z,c])=>
    t=>point((2*t-1)*w,y+.007*Math.cos(3*tau*t),z+.01*Math.cos(3*tau*t)-.026*(2*t-1)**2,c)),14,false);
  }
  // Raised ears and a face shaped through chin, cheeks and temples.
  turn(near?[[.597,.022,.03,.058,gold],[.615,.066,.068,.048,skin],[.652,.101,.096,.027,skin],
    [.695,.122,.109,.021,skin],[.749,.13,.114,.016,skin],[.794,.123,.109,.011,skin],
    [.835,.106,.093,.006,gold],[.866,.04,.04,.004,gold]]:
    [[.598,.048,.05,.046,gold],[.701,.129,.116,.019,skin],[.795,.126,.11,.01,skin],[.848,.076,.077,0,gold]],near?22:9);
  if(near){
   for(const s of [-1,1]){
    turn([[.609,.008,.009,.025,gold],[.644,.02,.023,.018,skin],[.717,.027,.027,.016,skin],
      [.745,.013,.014,.011,gold]],7,.128*s);
    strip([[s*.019,.719,.132,.1],[s*.042,.712,.128],[s*.064,.713,.119],[s*.091,.727,.099,.08]],.0057,ink,gold);
    strip([[s*.015,.743,.132,.18],[s*.041,.753,.126],[s*.066,.757,.116],[s*.093,.751,.096,.15]],.0049,ink,ink);
    strip([[0,.653,.128],[s*.015,.651,.128],[s*.035,.658,.122,.09]],.006,red,bronze);
   }
   turn([[.67,.012,.008,.123,gold],[.679,.019,.017,.129,skin],[.699,.011,.015,.126,skin],
    [.744,.008,.007,.124,skin]],8);
   turn([[.76,.003,.003,.129,light],[.767,.008,.007,.131,light],[.775,.002,.002,.126,gold]],7);
  }
  if(!cap){
   if(near){
    // Inset a chain of leaf tips just inside each original blue halo.
    grid([[.83,-.012,bronze],[.857,.011,light],[.887,.012,gold],[.909,.006,bronze],
      [.934,.011,light],[.942,-.012,gold]].map(([rad,lift,c],i)=>t=>{
     const a=tau*t,k=.5+.5*Math.cos(20*a);
     const r=rad-(i===2?.061*k:0);
     point(.453*r*Math.sin(a),.479+.524*r*Math.cos(a),-.187+lift,c,i===2?.52+.55*k:1);
    }),80);
    // The partial coils turn over the temples and follow the hairline.
    for(let j=0;j<3;j++)for(let k=0;k<9-j;k++){
     const a=(k-4+j*.5)*.322,rad=.118-.01*j,v=.808+j*.031;
     const x=rad*Math.sin(a),z=.012+rad*.97*Math.cos(a);
     turn([[v-.021,.005,.005,z,blue],[v-.005,.02,.021,z,0x203a56],
      [v+.012,.018,.018,z,0x365679],[v+.02,.005,.005,z,blue]],6,x);
    }
   }
   turn([[.79,.125,.114,.011,blue],[.835,.132,.118,.01,blue],[.892,.088,.083,.009,blue],
    [.917,.053,.051,.009,blue],[.964,.042,.042,.01,gold],[.993,.007,.007,.01,light]],n);
   // The red jewel rests within the hands, as on the original.
   turn([[.316,.027,.029,.185,bronze],[.324,.055,.05,.183,light],[.333,.057,.051,.183,gold],
    [.347,.052,.045,.182,red],[.369,.05,.041,.181,0xc74521],[.39,.034,.032,.181,red],[.425,.004,.004,.174,light]],near?10:6);
  }else{
   turn([[.814,.126,.117,.001,bronze],[.824,.144,.118,.004,light],[.828,.147,.118,.004,gold],[.832,.142,.117,.003,bronze],[.835,.104,.101,.001,gold]],n);
  }
  return finish();
 }
 // In the walkable hall the wall cabinets were omitted to avoid protrusions.
 // Restore the documented array as shallow sculpted plaques on the plaster.
 // The relief and the six banks are interpretations, not a survey.
 function plaque(T,near){
  const {point,grid,strip,turn,finish}=studio(T);
  // Recessed enamel, raised gilded rim and inner nimbus. The outside edge
  // keys into the plaster. The front is at most 26 mm from the surface.
  const border=near?[[.001,.08,blue],[.8,.08,blue],[.87,.11,green],
   [.89,.14,gold],[.93,.14,light],[.97,.06,bronze],[1,-.035,bronze]]:
   [[.001,.08,blue],[.87,.09,blue],[1,-.035,gold]];
  grid(border.map(([r,d,c])=>t=>point(.49*r*Math.sin(tau*t),.5+.495*r*Math.cos(tau*t),d,c)),near?24:9);
  if(near){
   grid([[.001,.16,red],[.91,.14,red],[.95,.18,light],[1,.072,bronze]].map(([r,d,c])=>
    t=>point(.212*r*Math.sin(tau*t),.731+.189*r*Math.cos(tau*t),d,c)),18);
   turn([[.141,.24,.05,.19,bronze],[.178,.31,.07,.205,light],
    [.201,.275,.063,.205,gold,.08],[.233,.302,.063,.211,light],
    [.288,.251,.068,.191,gold],[.322,.148,.066,.174,bronze],
    [.42,.119,.061,.164,gold],[.53,.177,.071,.146,light],
    [.584,.157,.078,.143,gold],[.64,.067,.056,.143,light]],14);
   turn([[.602,.027,.045,.196,gold],[.641,.08,.077,.186,skin],
    [.713,.11,.078,.192,light],[.778,.101,.081,.181,gold],
    [.79,.109,.087,.171,blue],[.843,.087,.077,.168,blue],
    [.872,.042,.044,.161,gold],[.928,.012,.025,.16,light]],12);
   for(const s of [-1,1]){
    strip([[s*.105,.552,.19,.25],[s*.154,.53,.205],[s*.176,.49,.209],[s*.199,.422,.211],[s*.206,.387,.214],[s*.186,.358,.221],[s*.12,.334,.227],[s*.021,.343,.244,.43]],.033,light,gold);
    strip([[s*.101,.351,.241,.22],[s*.07,.339,.271],[s*.034,.344,.272,.1]],.017,light,gold);
    strip([[s*.083,.733,.19],[s*.109,.703,.202],[s*.098,.643,.21,.2]],.019,skin,gold);
    strip([[s*.013,.731,.274,.19],[s*.044,.743,.27],[s*.079,.739,.245,.15]],.0058,ink,bronze);
    strip([[s*.08,.566,.212],[s*.05,.515,.23],[-s*.116,.392,.218]],.011,light,bronze);
    strip([[s*.011,.709,.269,.11],[s*.041,.699,.267],[s*.08,.716,.249,.1]],.008,ink,ink);
    strip([[0,.651,.265],[s*.031,.656,.261,.2]],.006,red,bronze);
    strip([[s*.033,.285,.25],[s*.15,.276,.26],[s*.246,.249,.24]],.023,light);
   }
   strip([[0,.725,.273,.3],[0,.685,.288],[0,.678,.273]],.011,light,gold);
   // Long-life vessel rests between the open hands.
   turn([[.31,.047,.019,.247,gold],[.35,.064,.032,.264,light],[.393,.041,.027,.256,red],
    [.412,.017,.02,.244,bronze],[.432,.038,.021,.246,light],[.465,.004,.006,.245,red]],7);
  }else{
   // A continuous raised contour, never a sprite or a blank at distance.
   grid([[.138,.23,bronze],[.218,.295,light],[.327,.168,gold],[.535,.184,light],
    [.613,.074,gold],[.706,.115,skin],[.803,.102,blue],[.918,.019,light]]
      .map(([y,w,c])=>t=>point((t*2-1)*w,y,t===.5?.266:.063,c)),3,false);
  }
  return finish();
 }
 function kit(T){
  if(!kits.has(T)){
   const shapes=new Map();
   kits.set(T,{material:new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
    shininess:31,specular:0x846236,emissive:0x100802}),
    get(kind,near){
     const code=2*kind+Number(near);
     if(!shapes.has(code))shapes.set(code,kind===3?plaque(T,near):casting(T,kind,near));
     return shapes.get(code);
    }});
  }
  return kits.get(T);
 }
 function seats(data,id,add,cuts){
  const [expected,rows]=shelves[id],p=data.positions,c=data.colors,cap=id===17;
  // Identify the actual shelf, not the total size after an unrelated re-export.
  // P24 now contains 48 individual casts, so never stamp another row over them.
  const anchors={
    17:[[4900,12458,'左龛'],[17358,6642,'右龛']],
    21:[[2954,24800,'佛龛群']],
    22:[[20786,2826,'东壁造像']]
  };
  if(id===24 && data.groups?.some(g=>g.name.includes('P24 龛')))return false;
  if(p.length!==9*expected && !anchors[id]?.every(([a,n,tag])=>
     data.groups?.some(g=>g.start===3*a && g.count===3*n && g.name.includes(tag))))return false;
  function bounds(k,n){
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,f=Infinity,d=-Infinity;
   for(let i=9*k;i<9*(k+n);i+=3){
    l=Math.min(l,p[i]);r=Math.max(r,p[i]);b=Math.min(b,p[i+1]);t=Math.max(t,p[i+1]);
    f=Math.min(f,p[i+2]);d=Math.max(d,p[i+2]);
   }
   return {x:(l+r)*.5,z:(f+d)*.5,y:b,top:t};
  }
  for(const [first,count]of rows)for(let i=0;i<count;i++){
   const k=first+i*(cap?344:312),front=k+(cap?0:22);
   const foot=bounds(front,cap?168:42),medal=bounds(k+(cap?224:0),cap?44:11);
   const h=(foot.top-foot.y)/(cap?.999:.176);
   const dx=foot.x-medal.x,dz=foot.z-medal.z;
   if(!(h>.36&&h<1.01&&Math.abs(Math.hypot(dx,dz)/h-(cap?.1505:.195))<.019&&
    Math.abs((medal.top+medal.y)*.5-foot.y-h*(cap?.706:.479))<.005))return false;
   const angle=Math.round(Math.atan2(dx,dz)/(Math.PI/2));
   // Centre on the backplate. The heptagonal casting's bounds are slightly
   // asymmetrical. Register the feet on the actual top of the shelf.
   const x=cap?foot.x:p[9*front],z=cap?foot.z:p[9*front+2];
   const y=cap?foot.y+.0015:foot.y+.0115-h*.021;
   const raised=cap&&bounds(k+178,10).top-foot.y>h*.40;
   const pigment=9*(k+(cap?74:70));
   cuts.push(cap?[k,k+224]:[k+22,k+312]);
   add(cap?(raised?2:1):0,x,y,z,angle,h,h,h,
     [.74+.34*c[pigment],.72+.48*c[pigment+1],.77+.65*c[pigment+2]],first);
  }
  return true;
 }
 function thousand(obj,add){
  const room=window.TempleNavigation?.palaceLayout?.rooms.find(r=>r.id===20);
  if(!room||room.yaw!==0||Math.abs(room.r-room.l-17)>.001||Math.abs(room.n-room.s-15)>.001||
    Math.abs(obj.scale.x-room.scale)>.001||room.doors.length!==1||Math.abs(room.doors[0].x-room.x)>.001)return false;
  const unit=1/room.scale,iw=(room.r-room.l)*.5-.13,iz=(room.n-room.s)*.5-.13;
  function field(x,z,yaw,rows,cols,span,tag){
   const pitch=span/cols,rise=2.40/rows;
   for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    const q=(k+.5-cols*.5)*pitch;
    const dx=yaw%2?0:q,dz=yaw%2?q:0;
    const tone=1-.07*((j+2*k)%3);
    add(3,(x+dx)*unit,(.84+rise*j)*unit,(z+dz)*unit,yaw,.278*unit,.28*unit,.08*unit,
      [tone,.99*tone,.92*tone],tag);
   }
  }
  // Match the distribution in summit.py. Keep a wide gap at the entrance
  // and around the canopied throne opposite it. Stay below the blue band.
  for(const s of [-1,1]){
   field(s*iw,0,-s,8,40,13.48,10*s);
   field(s*4.998,-iz,0,8,12,4.57,20*s);
   field(s*4.998,iz,2,7,12,4.57,30*s);
  }
  return true;
 }
 function install(T,obj,id,data){
  if(!(shelves[id]||id===20)||obj.userData.nicheCount)return;
  const cuts=[],banks=new Map();
  let count=0;
  function add(kind,x,y,z,yaw,sx,sy,sz,rgb,tag){
   const key=(id===17?yaw:tag)+'/'+kind+'/'+Math.floor((yaw%2?z:x)/(kind===3?1.89:2.94));
   if(!banks.has(key))banks.set(key,[]);
   banks.get(key).push({kind,x,y,z,yaw,sx,sy,sz,rgb});count++;
  }
  if(id===20?!thousand(obj,add):!seats(data,id,add,cuts))return;
  if(!count)return;
  const pack=kit(T),custom=new Map(),root=new T.Group();
  root.name=id===20?'乐集旋宫 · 千佛壁浅浮雕（推拟）':'龛内坐像 · 衣纹与莲座';
  const matrix=new T.Matrix4(),size=new T.Vector3(),tint=new T.Color();
  for(const bank of banks.values()){
   const kind=bank[0].kind,lod=new T.LOD(),mid=lod.position;
   for(const a of bank){mid.x+=a.x;mid.y+=a.y+.5*a.sy;mid.z+=a.z;}
   mid.divideScalar(bank.length);
   for(const near of [true,false]){
    const code=kind*2+Number(near);
    if(!custom.has(code)){
     const geometry=pack.get(kind,near).clone(),meshes=[];
     geometry.addEventListener('dispose',()=>{for(const m of meshes)m.dispose();meshes.length=0;});
     custom.set(code,{geometry,meshes});
    }
    const part=custom.get(code),mesh=new T.InstancedMesh(part.geometry,pack.material,bank.length);
    part.meshes.push(mesh);
    bank.forEach(({x,y,z,yaw,sx,sy,sz,rgb},i)=>{
     matrix.makeRotationY(yaw*Math.PI/2).scale(size.set(sx,sy,sz)).setPosition(x-mid.x,y-mid.y,z-mid.z);
     mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.fromArray(rgb));
    });
    mesh.computeBoundingSphere();
    lod.addLevel(mesh,near?0:kind===3?2.31:4.73,.1);
   }
   root.add(lod);
  }
  // Preserve earlier removals and the original PTL face order. The source
  // arrays still supply collision and all later installers' anchor tests.
  if(cuts.length){
   const g=obj.geometry,prev=g.index?.array,hidden=new Uint8Array(data.positions.length/9);
   for(const [a,b] of cuts)hidden.fill(1,a,b);
   const length=prev?prev.length:data.positions.length/3,keep=new Uint32Array(length);
   let used=0;
   for(let j=0;j<length;j++){
    const v=prev?prev[j]:j;
    if(!hidden[Math.floor(v/3)])keep[used++]=v;
   }
   g.setIndex(new T.BufferAttribute(keep.subarray(0,used),1));
  }
  root.traverse(o=>o.layers.set(1));
  obj.add(root);obj.userData.nicheCount=count;obj.userData.nicheCuts=cuts;
  return root;
 }
 window.PalaceNiches=Object.freeze({install});
})();
