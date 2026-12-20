/* Freestanding interpretive shrines. The figures are the game's three
 * supplied sculptures. They are not scans of the Potala's original objects.
 * Seven stemmed bowls and the stepped throne are modelled in the round.
 * Reference collection https://rubinmuseum.org/collection/
 * c2005-16-62a-c: gilt throne back and three jewels behind each shoulder.
 * sc2012-7-6-1-7: silver bowls with lotus stems and four medallions.
 * c2008-27: metal and silver butter lamp, 11 by 7 inches.
 * c2005-16-67a-b: openwork incense cover with a finial.
 * No collection photographs are used as sculpture textures. */
(function(){
 'use strict';
 const library=new WeakMap();
 const figures={
  buddha:['buddha-statue','Uploaded seated Buddha','center','释迦坐佛'],
  crowned:['left-altar-statue','Uploaded crowned statue at left altar','left','戴冠菩萨'],
  guanyin:['guanyin-statue','Uploaded Guanyin at right altar','guanyin','观音']
 };
 const items={...figures,burner:['incense-burner','上传的香炉',null,'铜香炉']};
 const TAU=2*Math.PI;
 const WIDTH=.72,DEPTH=.59,FIG=.754;

 // All the chased metal, carved rails and vessels share one indexed draw.
 function cast(T,build){
  const p=[],normal=[],colors=[],indices=[];
  const mat=new T.Matrix4(),orient=new T.Quaternion(),v=new T.Vector3(),nm=new T.Matrix3();
  const tint=new T.Color(),at=new T.Vector3(),scale=new T.Vector3(),turn=new T.Euler();
  function add(g,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
   const base=p.length/3,a=g.attributes;
   mat.compose(at.set(x,y,z),orient.setFromEuler(turn.set(rx,ry,rz)),scale.set(sx,sy,sz));
   nm.getNormalMatrix(mat);tint.setHex(color);
   for(let i=0;i<a.position.count;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(mat);p.push(v.x,v.y,v.z);
    v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);normal.push(v.x,v.y,v.z);
    colors.push(tint.r,tint.g,tint.b);
   }
   if(g.index)for(const i of g.index.array)indices.push(base+i);
   else for(let i=0;i<a.position.count;i++)indices.push(base+i);
  }
  build(add);
  const g=new T.BufferGeometry();
  for(const [key,data] of [['position',p],['normal',normal],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
  g.setIndex(indices);g.computeBoundingSphere();return g;
 }
 function mountGeometry(T,detail){return cast(T,add=>{
  const brass=0xd7a353,gold=0xffda88,copper=0xb46030,dark=0x481a19,red=0xa92c20;
  const jade=0x229a8b,lapis=0x174062,ivory=0xffeed2;
  const box=new T.BoxGeometry(),gem=new T.SphereGeometry(1,7,4),round=new T.CylinderGeometry(1,1,1,detail?48:20);
  const ring=(r,w,z,color)=>add(new T.TorusGeometry(r,w,5,52),color,0,.742,z);
  // The front and back are finished, including the underside of each lip.
  add(box,dark,0,.011,0,WIDTH,.022,DEPTH);
  add(box,red,0,.074,0,.68,.11,.55);
  add(box,brass,0,.027,0,.706,.013,.575);
  add(box,dark,0,.125,0,.698,.02,.572);
  add(box,brass,0,.137,0,WIDTH,.014,DEPTH);
  add(box,0x681e16,0,.145,-.007,.691,.002,.554);
  add(box,dark,0,.366,-.25,.302,.444,.022);
  for(const s of [-1,1]){
   add(box,brass,s*.152,.375,-.25,.019,.46,.024);
   if(detail)for(const y of [.176,.491,.559])add(box,gold,s*.152,y,-.25,.03,.012,.031);
   add(box,lapis,0,.353,-.25+s*.011,.264,.394,.004);
  }
  // Deep lapis and thin metal rims keep the nimbus legible from behind.
  add(round,brass,0,.742,-.25,.217,.028,.217,Math.PI/2);
  add(round,lapis,0,.742,-.25,.202,.034,.202,Math.PI/2);
  if(detail){
   for(const s of [-1,1]){
    for(const [y,w] of [[.045,.005],[.104,.004]]){
     add(box,brass,0,y,s*.275,.677,w,.003);
     add(box,brass,s*.34,y,0,.003,w,.55);
    }
    for(let i=-2;i<=2;i++){
     const x=i*.13;
     add(box,dark,x,.074,s*.275,.115,.049,.006);
     add(box,brass,x,.074,s*.278,.032,.032,.005,0,0,TAU/8);
     add(gem,(i&1)?red:jade,x,.074,s*.281,.012,.012,.005);
     for(const side of [-1,1])add(gem,copper,x+side*.039,.074,s*.278,.013,.007,.005);
    }
    for(let i=-2;i<=2;i++){
     const z=i*.103;
     add(box,dark,s*.34,.074,z,.008,.05,.093);
     add(box,gold,s*.345,.074,z,.003,.027,.027,TAU/8);
     add(gem,jade,s*.347,.074,z,.006,.011,.011);
    }
    ring(.206,.005,-.25+s*.015,gold);
    ring(.178,.003,-.25+s*.017,brass);
    ring(.154,.002,-.25+s*.017,gold);
    ring(.129,.002,-.25+s*.017,copper);
   }
   // Cast lobes taper into a point. The beads stand proud on both faces.
   const petal=new T.LatheGeometry([[.001,0],[.014,.013],[.016,.022],[.009,.036],[0,.053]].map(q=>new T.Vector2(...q)),8);
   for(let i=0;i<36;i++){
    const angle=TAU*i/36,dx=-Math.sin(angle),dy=Math.cos(angle);
    if(dy>-.73)add(petal,i%2?brass:gold,.202*dx,.742+.202*dy,-.25,1,i%2 ? .76 : 1,.66,0,0,angle);
    for(const side of [-1,1]){
     add(gem,i%3?gold:jade,.19*dx,.742+.19*dy,-.25+side*.016,.006,.009,.005,0,0,angle);
     if(i%2===0)add(gem,copper,.14*dx,.742+.14*dy,-.25+side*.017,.003,.009,.003,0,0,angle);
    }
   }
   // Silver cups have a flared foot, a short stem, a hollow bowl and lip.
   const vessel=new T.LatheGeometry([[0,0],[.013,0],[.013,.002],[.006,.005],
    [.004,.008],[.008,.01],[.008,.013],[.004,.015],[.013,.017],[.022,.023],
    [.027,.03],[.028,.036],[.027,.037],[.025,.036],[.023,.03],[.019,.025],[0,.022]].map(q=>new T.Vector2(...q)),14);
   const meniscus=new T.CircleGeometry(.0245,14);
   for(let i=-3;i<=3;i++){
    const x=i*.061,cup=.56;
    add(vessel,ivory,x,.146,.236,cup,cup,cup);
    add(meniscus,0xb9d8d5,x,.146+cup*.035,.236,cup,cup,cup,-Math.PI/2);
   }
  }
 });}

 // Keep all the fine work in a pair of small, shared meshes. These are
 // interpretive fittings. The censer has a hollow ribbed lid, paired ears,
 // cast feet, inset stones and a stepped finial. Dimensions in metres.
 const trays=new WeakMap();
 function offerings(T,censer){
  if(!trays.has(T))trays.set(T,{metal:new T.MeshPhongMaterial({
   vertexColors:true,specular:0x715039,shininess:35,emissive:0x110b05})});
  const cache=trays.get(T),key=censer?'censer':'cups';
  if(!cache[key])cache[key]=cast(T,add=>{
   const gold=0xefbd62,copper=0x9f4726,bronze=0x673326,jade=0x138d85,silver=0xe1dac9;
   const gem=new T.SphereGeometry(1,8,5);
   const turn=(profile,n=20)=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
   const rim=(r,y,w,c,x=0)=>add(new T.TorusGeometry(r,w,5,24),c,x,y,0,1,1,1,Math.PI/2);
   if(censer){
    // Three low feet, rolled lip and a dark well visible between the ribs.
    for(let j=0;j<3;j++){
     const a=TAU*j/3;
     add(gem,bronze,.059*Math.sin(a),.027,.059*Math.cos(a),.019,.030,.018,-.40*Math.cos(a),0,.40*Math.sin(a));
     add(gem,gold,.067*Math.sin(a),.007,.067*Math.cos(a),.02,.007,.014,0,a);
    }
    add(turn([[0,.031],[.043,.031],[.075,.045],[.094,.068],[.099,.095],[.090,.119],
     [.078,.129],[.078,.144],[.092,.148],[.085,.153],[0,.153]],28),copper,0,0,0);
    for(const [r,y,w] of [[.068,.042,.005],[.099,.078,.003],[.099,.103,.003],[.081,.131,.004],[.09,.15,.005]])rim(r,y,w,gold);
    add(turn([[.081,.154],[.058,.164],[0,.166]]),0x391914,0,0,0);
    const rib=new T.TorusGeometry(.069,.004,5,8,Math.PI/2);
    for(let j=0;j<12;j++){
     const a=TAU*j/12,x=Math.sin(a),z=Math.cos(a);
     add(gem,gold,.099*x,.091,.099*z,.010,.012,.004,0,a);
     add(gem,jade,.102*x,.091,.102*z,.006,.008,.003,0,a);
     add(rib,gold,.012*x,.154,.012*z,1,.79,1,0,a-Math.PI/2);
    }
    rim(.068,.184,.003,copper);rim(.042,.202,.003,gold);
    add(turn([[0,.2],[.027,.2],[.024,.212],[.013,.216],[.021,.230],[.018,.243],
      [.007,.253],[0,.268]],16),gold,0,0,0);
    for(const s of [-1,1]){
     add(new T.TorusGeometry(.037,.007,6,20),gold,s*.104,.124,0,.93,1.24,1,0,0,-s*.62);
     add(gem,copper,s*.09,.105,0,.017,.020,.02);
     add(gem,jade,s*.132,.16,0,.01,.011,.011);
    }
   }
   const cup=turn([[0,0],[.034,0],[.035,.007],[.016,.018],[.012,.026],[.018,.034],
    [.011,.041],[.023,.048],[.047,.058],[.063,.078],[.067,.093],[.061,.093],
    [.056,.079],[.041,.064],[0,.058]],16),water=new T.CircleGeometry(.059,16);
   for(let j=-3;j<=3;j++){
    if(censer&&Math.abs(j)<2)continue;
    const x=j*(censer ? .164 : .190);
    add(cup,censer&&j%2?gold:silver,x,0,0);
    add(water,0xaabfc3,x,.088,0,1,1,1,-Math.PI/2);
    rim(.065,.091,.0036,gold,x);
    rim(.018,.033,.003,copper,x);
    // Lotus lobes and four raised medallions, with no invented script.
    for(let i=0;i<8;i++){
     const a=i*TAU/8,dx=Math.sin(a),dz=Math.cos(a);
     add(gem,silver,x+.022*dx,.017,.022*dz,.008,.013,.005,-.55*dz,0,.55*dx);
     if(i%2)continue;
     add(gem,gold,x+.06*dx,.074,.06*dz,.012,.011,.012);
     add(gem,copper,x+.068*dx,.074,.068*dz,.005,.005,.005);
    }
   }
   if(!censer){
    // Tibet, C2008.27. Match the 28 x 18 cm profile and turned stem.
    const lamp=turn([[0,0],[.068,0],[.069,.009],[.054,.023],[.031,.044],[.025,.06],
     [.041,.079],[.031,.091],[.019,.105],[.017,.141],[.037,.152],[.036,.164],
     [.023,.177],[.056,.202],[.078,.231],[.09,.275],[.087,.279],[.081,.269],
     [.073,.234],[.046,.213],[0,.202]],24);
    const wick=turn([[0,0],[.008,0],[.016,.023],[.012,.051],[0,.095]],9);
    for(const x of [-.819,.819]){
     add(lamp,silver,x,0,0);
     for(const [r,y] of [[.066,.011],[.04,.079],[.036,.156],[.081,.242],[.088,.274]])rim(r,y,.004,gold,x);
     add(water,0xfbb02b,x,.263,0,1.36,1.36,1,-Math.PI/2);
     add(wick,0xffdb66,x,.261,0);
     for(let i=0;i<10;i++){
      const a=i*TAU/10;
      add(gem,jade,x+.084*Math.sin(a),.257,.084*Math.cos(a),.009,.009,.009);
     }
    }
   }
  });
  const m=new T.Mesh(cache[key],cache.metal);
  m.layers.set(1);m.name=censer?'铜香炉与供碗 · 推拟':'银酥油灯与七供碗 · 推拟';return m;
 }
 // A separate chased relief fits the original backing discs. In the
 // centre bay the paired three-jewel ornaments rise above lotus cups.
 function relief(T,centre){
  const pack=assets(T),key=centre?'centreRelief':'sideRelief';
  if(!pack[key])pack[key]=cast(T,add=>{
   const brass=0xbe793c,gold=0xffdb83,coral=0xc23a27,jade=0x3cbeb8;
   const gem=new T.SphereGeometry(1,8,5);
   const leaf=new T.LatheGeometry([[0,0],[.04,.038],[.039,.084],[0,.153]].map(p=>new T.Vector2(...p)),8);
   for(const [r,w,c] of [[.945,.013,brass],[.919,.008,gold],[.773,.01,gold],[.754,.006,brass]])
    add(new T.TorusGeometry(r,w,5,80),c,0,0,.004);
   for(let j=0;j<40;j++){
    const a=TAU*j/40,x=-Math.sin(a),y=Math.cos(a);
    add(leaf,j%2?brass:gold,.773*x,.773*y,.006,1,.92,.42,0,0,a);
    add(gem,j%4?coral:jade,.837*x,.837*y,.023,.014,.025,.009,0,0,a);
   }
   if(!centre)return;
   for(const side of [-1,1]){
    const x=side*.536;
    for(let j=-2;j<=2;j++)
     add(leaf,j%2?brass:gold,x,.053,.01,1.1,1.21,.5,0,0,j*.582);
    for(const [dx,dy,color] of [[-.057,.216,coral],[.057,.216,jade],[0,.325,gold]]){
     add(gem,brass,x+dx,dy,.009,.074,.085,.025);
     add(gem,gold,x+dx,dy,.028,.064,.073,.019);
     add(gem,color,x+dx,dy,.042,.049,.056,.018);
    }
   }
  });
  const m=new T.Mesh(pack[key],pack.metal);m.layers.set(1);
  m.name=centre?'鎏金宝座背光与三宝饰 · 推拟':'莲瓣背光 · 推拟';return m;
 }
 function assets(T){
  if(library.has(T))return library.get(T);
  const mounts=[mountGeometry(T,false),mountGeometry(T,true)];
  const metal=new T.MeshPhongMaterial({vertexColors:true,specular:0x755638,shininess:42});
  const jobs=new Map(),previews=new Map();
  function preview(id){
   const [asset,,key]=figures[id];
   if(!previews.has(id)&&window.TempleStatuePreview){
    const root=new T.Group();
    window.TempleStatuePreview.create(T,{statue:root,interiorRoot:root},[{asset,position:[0,0,0],height:1}]);
    const m=root.getObjectByName('Loading statue '+key);
    if(m){m.geometry.computeBoundingBox();previews.set(id,{geometry:m.geometry,material:m.material});}
   }
   return previews.get(id);
  }
  // Use the same texture and static meshes as the main hall. Its central
  // figure has a dynamic blessing rig, so take the unposed original instead.
  async function read(id,source){
   const a=window.TempleAssets,file=items[id][0];
   let geometry=source?.geometry;
   if(!geometry||geometry.attributes.aBlessingHand){
    const r=await a.fetch('assets/'+file+'.json');
    if(!r.ok)throw Error('Missing statue manifest');
    const meta=await r.json(),m=meta.attributes;
    const res=await a.fetch('assets/'+meta.file);
    if(!res.ok)throw Error('Missing statue mesh');
    const bytes=await res.arrayBuffer();
    if(bytes.byteLength!==meta.byteLength)throw Error('Truncated statue mesh');
    geometry=new T.BufferGeometry();
    for(const key of ['position','uv']){
     const attr=m[key],s=key==='uv'?2:3;
     const packed=new Uint16Array(bytes,attr.byteOffset,attr.length),values=new Float32Array(packed.length);
     for(let k=0;k<packed.length;k++)values[k]=attr.min[k%s]+packed[k]*attr.scale[k%s]/65535;
     geometry.setAttribute(key,new T.BufferAttribute(values,s));
    }
    geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes,m.normal.byteOffset,m.normal.length),3,true));
    geometry.setIndex(new T.BufferAttribute(new Uint32Array(bytes,m.index.byteOffset,m.index.length),1));
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
   }
   const map=source?.material.map||await a.texture(T,'assets/'+file+'.jpg');
   if(!source?.material.map){map.colorSpace=T.SRGBColorSpace;map.flipY=true;map.anisotropy=4;}
   const envMap=source?.material.envMap||null;
   const material=new T.MeshStandardMaterial({map,envMap,envMapIntensity:.7,
    metalness:envMap ? .36 : .12,roughness:.41,emissiveMap:map,emissive:0xffdda9,emissiveIntensity:.22,side:T.DoubleSide});
   return {geometry,material};
  }
  function load(id,root){
   if(!jobs.has(id)){
    const source=root.getObjectByName(items[id][1]);
    jobs.set(id,read(id,source).catch(e=>{jobs.delete(id);console.warn('Palace shrine:',e.message);return null;}));
   }
   return jobs.get(id);
  }
  const pack={mounts,metal,load,preview};library.set(T,pack);return pack;
 }
 // For a shrine whose canopy, halo and base already exist, retain its
 // architecture and fit only the sculpture, without stretching it to fit.
 async function display(T,scene,id,height){
  const pack=assets(T),full=await pack.load(id,scene);
  if(!full)return null; // Retain the existing PTL figures on network failure.
  const low=id==='burner'?null:pack.preview(id);
  const lod=new T.LOD();lod.layers.set(1);
  lod.name=items[id][3]+' · 陈设推拟';
  for(const [spec,distance] of [[full,0],[low,12]]){
   if(!spec)continue;
   const b=spec.geometry.boundingBox,scale=height/(b.max.y-b.min.y);
   const m=new T.Mesh(spec.geometry,spec.material);m.layers.set(1);
   m.scale.setScalar(scale);
   m.position.set(-scale*(b.min.x+b.max.x)/2,-scale*b.min.y,-scale*(b.min.z+b.max.z)/2);
   if(id==='burner'){
    // Same ash line as the original uploaded prop. Three slender sticks
    // are static set dressing, independent of the main altar's rituals.
    if(!pack.ash)pack.ash=cast(T,add=>{
     add(new T.CylinderGeometry(.3075,.3075,.018,32),0xb5afa0,0,.80,0);
     const stick=new T.CylinderGeometry(.009,.009,.54,7);
     for(const j of [-1,0,1])add(stick,0x862321,j*.08,1.07,0,1,1,1,0,0,-j*.075);
    });
    const ash=new T.Mesh(pack.ash,pack.metal);ash.layers.set(1);m.add(ash);
   }
   lod.addLevel(m,distance,.15);
  }
  return lod;
 }
 // Full-size ritual fittings for the ledges of the three sculpture stands.
 // Dimensions follow Rubin SC2022.3.2.2, SC2022.3.2.1 and SC2012.7.1a-e.
 // The embroidered cushions and lotus jewel are original interpretations.
 function ritualSet(T,pack,kind){
  const key='ritual-'+kind;
  if(!pack[key])pack[key]=cast(T,add=>{
   const gold=0xf1bc57,bright=0xffdf94,bronze=0x865535,silver=0xb7ada0,
    ruby=0xb8311c,turquoise=0x0a9c94,blue=0x213e66;
   const sphere=new T.SphereGeometry(1,8,5),box=new T.BoxGeometry();
   const lathe=(profile,n=20)=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
   const turn=(profile,c,x=0)=>add(lathe(profile),c,x,0,0);
   const band=(r,y,c,w=.0015,x=0)=>add(new T.TorusGeometry(r,w,5,20),c,x,y,0,1,1,1,Math.PI/2);
   const arc=(points,r,c,x=0)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(
    points.map(v=>new T.Vector3(...v))),9,r,5,false),c,x,0,0);
   // A cloth pad rests on the lacquer infill. Its upper face is y=0.
   const w=kind==='pair' ? .242 : .189;
   add(box,0x69201e,0,-.0045,0,w,.007,.17);
   add(box,blue,0,-.002,0,w-.012,.004,.158);
   for(const s of [-1,1]){
    add(box,gold,0,.0003,s*.074,w-.017,.0006,.003);
    add(box,gold,s*(w/2-.01),.0003,0,.003,.0006,.15);
   }
   if(kind==='pair'){
    // Hollow 14.9 cm bell. Inscribed bands are abstract floral relief.
    const x=-.054;
    turn([[.039,.003],[.043,0],[.043,.005],[.039,.009],[.035,.023],[.029,.052],
     [.024,.064],[.015,.072],[.006,.074],[.006,.067],[.018,.061],[.025,.049],
     [.031,.022],[.039,.003]],silver,x);
    for(const [r,y] of [[.041,.005],[.036,.018],[.035,.024],[.029,.051],[.022,.065]])
     band(r,y,bronze,.0014,x);
    const petal=lathe([[0,0],[.003,.004],[.004,.01],[.003,.014],[0,.021]],7);
    for(let k=0;k<14;k++){
     const a=k*TAU/14,dx=Math.sin(a),dz=Math.cos(a);
     add(petal,bronze,x+.034*dx,.026,.034*dz,1,1,1,-.19*dz,0,.19*dx);
     add(petal,gold,x+.036*dx,.028,.036*dz,.70,.8,.70,-.19*dz,0,.19*dx);
     add(sphere,bright,x+.038*dx,.012,.038*dz,.002,.002,.002);
    }
    for(let i=0;i<2;i++)band(.038-.001*i,.009+.006*i,gold,.00075,x);
    turn([[0,.07],[.012,.07],[.014,.076],[.008,.08],[.006,.085],[.009,.094],
     [.007,.103],[.013,.108],[.006,.112],[.003,.118],[.003,.145],[0,.149]],gold,x);
    // Cast face and crown below the four curved prongs.
    add(sphere,bright,x,.095,.004,.008,.011,.007);
    for(const s of [-1,1])add(sphere,bronze,x+.003*s,.096,.0103,.0018,.0007,.0008);
    add(sphere,gold,x,.094,.011,.001,.002,.001);
    for(let j=0;j<4;j++){
     const a=j*TAU/4,point=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
     arc([point(.004,.111),point(.014,.121),point(.012,.134),point(.002,.145)],.002,gold,x);
    }
    // Horizontal 10.2 cm vajra. Both sets of prongs touch the pad.
    const u=.05,y=.0125;
    add(sphere,bronze,u,y,0,.007,.007,.007);
    add(new T.TorusGeometry(.007,.0012,5,16),gold,u,y,0,1,1,1,0,Math.PI/2);
    for(const s of [-1,1]){
     const shaft=lathe([[.003,.002],[.004,.011],[.008,.014],[.008,.018],
      [.003,.022],[.002,.046],[0,.051]],10);
     add(shaft,gold,u,y,0,1,1,1,0,0,-s*Math.PI/2);
     add(new T.TorusGeometry(.008,.001,4,12),bronze,u+s*.015,y,0,1,1,1,0,Math.PI/2);
     for(let j=0;j<4;j++){
      const a=j*TAU/4,point=(d,r)=>[u+s*d,y+r*Math.cos(a),r*Math.sin(a)];
      arc([point(.017,.005),point(.025,.0104),point(.037,.0095),point(.048,.001)],.002,gold);
     }
    }
   }else if(kind==='mandala'){
    // Foot, three removable rings with grain and cabochons, then finial.
    turn([[0,0],[.058,0],[.062,.008],[.046,.022],[.045,.037],[.0698,.049],
      [.0698,.062],[.059,.066],[0,.066]],gold);
    band(.0698,.052,bronze,.0017);band(.0698,.062,bright,.0017);
    for(let j=0;j<3;j++){
     const r=.061-j*.011,y=.065+j*.036;
     turn([[0,y],[r,y],[r,y+.029],[r-.006,y+.031],[0,y+.031]],gold);
     band(r,y+.005,bright);band(r,y+.027,bronze);
     for(let k=0;k<12;k++){
      const a=k*TAU/12,dx=Math.sin(a),dz=Math.cos(a);
      add(sphere,bronze,r*dx,y+.016,r*dz,.009,.01,.003,0,a);
      add(sphere,k%2?turquoise:ruby,(r+.002)*dx,y+.016,(r+.002)*dz,.006,.008,.003,0,a);
      add(sphere,0xeee2c3,(r-.007)*dx,y+.031,(r-.007)*dz,.008,.007,.008);
     }
    }
    turn([[0,.165],[.028,.165],[.031,.179],[.019,.19],[.018,.2],[.024,.211],
      [.011,.222],[.009,.23],[0,.235]],gold);
    band(.029,.181,bright);band(.023,.21,bronze);
    add(lathe([[0,0],[.014,.016],[.013,.026],[0,.042]],10),turquoise,0,.2247,0);
   }else{
    // A pointed wish-fulfilling jewel inside a flame, on a gilt lotus.
    turn([[0,0],[.061,0],[.064,.008],[.043,.022],[.048,.038],[.064,.053],
     [.059,.065],[0,.065]],gold);
    band(.059,.011,bronze);band(.059,.064,bright);
    const leaf=lathe([[0,0],[.014,.017],[.013,.029],[0,.046]],7);
    for(let j=0;j<12;j++){
     const a=j*TAU/12,dx=Math.sin(a),dz=Math.cos(a);
     add(leaf,j%2?gold:bright,.047*dx,.028,.047*dz,1,1,1,.55*dz,0,-.55*dx);
    }
    add(lathe([[0,0],[.029,.01],[.047,.037],[.043,.066],[.026,.083],[0,.126]],14),
     turquoise,0,.064,0);
    for(const s of [-1,1]){
     arc([[.022*s,.063,-.01],[.067*s,.107,-.01],[.053*s,.151,-.01],
      [.057*s,.174,-.01],[.017*s,.2,-.01],[0,.242,-.01]],.007,gold);
     arc([[.045*s,.087,-.01],[.053*s,.115,-.01],[.04*s,.143,-.01],[0,.22,-.01]],.004,ruby);
    }
   }
  });
  const mesh=new T.Mesh(pack[key],pack.metal);mesh.layers.set(1);
  mesh.name=({pair:'金刚铃与金刚杵',mandala:'三层曼扎供盘',jewel:'莲座如意宝'})[kind]+' · 陈设推拟';
  return mesh;
 }
 function create(T,parent){
  const roots=new Set();
  function place(id,x,y,z,yaw=0,width=1.8,height=2.5){
   if(!Object.hasOwn(figures,id))throw Error('Unknown shrine: '+id);
   const pack=assets(T),size=Math.min(height,width/WIDTH);
   const root=new T.Group(),lod=new T.LOD(),near=new T.Group(),mid=new T.Group();
   root.name='布达拉宫 · '+figures[id][3]+' · 陈设推拟';
   root.position.set(x,y,z);root.rotation.y=yaw;
   root.userData.shrine={id,width:size*WIDTH,depth:size*DEPTH,height:size};
   root.add(lod);lod.scale.setScalar(size);
   lod.addLevel(near,0);lod.addLevel(mid,Math.max(14,9*size),.13);
   lod.addLevel(new T.Group(),Math.max(35,17*size),.12);
   parent.add(root);roots.add(root);
   let scene=parent;while(scene.parent)scene=scene.parent;
   function insert(group,spec){
    const g=spec.geometry,m=new T.Mesh(g,spec.material);
    const b=g.boundingBox,s=FIG/(b.max.y-b.min.y);
    m.scale.setScalar(s);m.position.set(-s*(b.min.x+b.max.x)/2,.145-s*b.min.y,-.012-s*(b.min.z+b.max.z)/2);
    m.name=figures[id][3];m.layers.set(1);group.add(m);return m;
   }
   const low=pack.preview(id);
   let previewMesh;
   for(const [i,group] of [mid,near].entries()){
    const m=new T.Mesh(pack.mounts[i],pack.metal);m.name='鎏金背光与供台';group.add(m);
    if(low){
     const initial=insert(group,low);
     if(group===near)previewMesh=initial;
    }
   }
   // Preserve life-size metalwork regardless of the shrine's overall scale.
   if(size>=3.2){
    const details=new T.LOD(),set=new T.Group();
    details.scale.setScalar(1/size);details.addLevel(set,0);details.addLevel(new T.Group(),10,.15);
    near.add(details);
    const placements=id==='buddha'?[['pair',-1],['mandala',1]]:[['jewel',id==='crowned'?1:-1]];
    for(const [kind,side] of placements){
     const m=ritualSet(T,pack,kind);
     m.position.set(side*.30*size,.146*size+.008,.218*size);set.add(m);
    }
   }
   root.traverse(o=>o.layers.set(1));
   root.ready=pack.load(id,scene).then(data=>{
    if(!data||!roots.has(root))return false;
    if(previewMesh)near.remove(previewMesh);
    insert(near,data);if(!low)insert(mid,data);
    return true;
   });
   return root;
  }
  // Geometry, texture and material lifetimes are shared across loaded rooms.
  function dispose(){for(const r of roots)r.removeFromParent();roots.clear();}
  return {place,dispose};
 }
 // Separate finishes on the existing Buddha. The original mesh and texture
 // are shared with the temple. Keep its live blessing rig entirely untouched.
 function finishFigure(T,lod,id){
  const roomTints={
   15:[1.32,.45,.39],18:[1.46,.91,.39],26:[1.28,1.21,1.01],28:[1.06,.31,.38]
  };
  const cloth=roomTints[id],pack=assets(T);
  if(!cloth||!lod?.levels)return;
  for(const [l,{object:m}] of lod.levels.entries()){
   const original=m.geometry,p=original.attributes.position;
   if(!p||p.count<800||Math.abs(original.boundingBox.max.y-4)>.03)continue;
   const key='patina-'+id+'-'+l;
   if(!pack[key]){
    const rgb=new Uint8Array(p.count*3),base=original.attributes.color;
    function ramp(x){return Math.min(1,Math.max(0,x));}
    for(let j=0;j<p.count;j++){
     const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
     // Match the diagonal neckline, bare arm, cupped hand and bowl. The
     // soft falloff also covers folds crossing the nominal seam.
     const inner=ramp(8*(x-.68*(y-2.06)+.08));
     const sleeve=ramp(12*(x+.42))*ramp(18*(2.71-y));
     const skirt=ramp(11*(y-.74))*ramp(10*(1.38-y));
     const palm=ramp((z+.089)*7)*ramp(11*(1.85-y))*ramp(10*(.56-x))*ramp(13*(x+.3));
     const right=ramp(8*(-x-.54))*ramp((z-.21)*8);
     const mask=Math.max(skirt,sleeve*inner)*ramp(10*(y-.72))*(1-palm)*(1-right);
     for(let k=0;k<3;k++){
      const channel=base?[base.getX(j),base.getY(j),base.getZ(j)][k]:1;
      rgb[j*3+k]=Math.round(160*channel*(1+mask*(cloth[k]-1)));
     }
    }
    const g=new T.BufferGeometry();
    for(const [name,a]of Object.entries(original.attributes))g.setAttribute(name,a);
    g.setIndex(original.index);g.boundingBox=original.boundingBox;g.boundingSphere=original.boundingSphere;
    g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
    const material=m.material.clone();material.vertexColors=true;material.color.multiplyScalar(255/160);
    if(material.emissiveMap)material.emissiveIntensity=.15;
    pack[key]={geometry:g,material};
   }
   Object.assign(m,pack[key]);
  }
 }
 window.PalaceStatues={create,display,offerings,relief,finishFigure};
})();
