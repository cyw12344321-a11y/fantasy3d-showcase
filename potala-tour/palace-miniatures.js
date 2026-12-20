// Sculpted replacements for the miniature rows only. Retain the original
// plinths, metal colours, footprints and the complete source PTL arrays.
(function(){
 'use strict';
 // Triangle offset, rows, figures per shelf, shelf stride, quarter turn.
 const shelves={
  18:[[6684,5,62,5170,0]],
  19:[[2194,8,68,5668,0],[47704,8,16,1352,1],[58686,8,16,1352,-1]]
 };
 const shared=new WeakMap();
 function cast(T,detail){
  const p=[],c=[],idx=[],tint=new T.Color(),pi=Math.PI;
  const gold=0xffe3a2,edge=0xffefbe,umber=0x89442d,shadow=0x602a21,skin=0xffeab9;
  const robe=0xe9aa5c,hair=0x252643,ink=0x361d19,lapis=0x393855;
  const fine=detail===2,mid=detail>0;
  function point(x,y,z,paint,k=1){
   p.push(x,y,z);tint.setHex(paint);
   c.push(tint.r*k,tint.g*k,tint.b*k);
  }
  // Axis is Y, front is +Z. Rings are specified by elevation, half-width,
  // front surface, rear surface and pigment. The poles use a single vertex.
  function shell(n,rows,shape){
   let last=null;
   for(const [i,[y,w,f,b,col]] of rows.entries()){
    const ring=[];
    for(let j=0;j<n;j++){
     const a=2*pi*j/n,u=Math.sin(a),v=Math.cos(a);
     ring.push(p.length/3);
     if(!w&&j){ring[j]=ring[0];continue;}
     const x=w*u,z=(f+b+(f-b)*v)*.5;
     if(shape)shape(x,y,z,col,u,v,i,a);
     else point(x,y,z,col);
    }
    if(last)for(let j=0;j<n;j++){
     const k=(j+1)%n;
     if(last[j]!==last[k])idx.push(last[j],last[k],ring[j]);
     if(ring[j]!==ring[k])idx.push(last[k],ring[k],ring[j]);
    }
    last=ring;
   }
  }
  // A curved relief ribbon, tapered at both ends. Width follows the
  // tangent in elevation. Fold lines use the same topology as eyelids.
  function band(path,w,r,col,base=col){
   const first=p.length/3;
   for(const [i,[x,y,z,width=1]]of path.entries()){
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],scale=w*width/Math.hypot(dx,dy);
    point(x+dy*scale,y-dx*scale,z-r*.64,base);
    point(x,y,z+r*width,col);
    point(x-dy*scale,y+dx*scale,z-r*.64,base);
    if(i)for(let j=0;j<2;j++){
     const k=first+3*(i-1)+j;
     idx.push(k,k+3,k+1,k+1,k+3,k+4);
    }
   }
  }
  // A fitted cap closes the original five-sided foot at y = 0.126.
  const pentagon=[[0,.5],[.5,.118],[.309017,-.5],[-.309017,-.5],[-.5,.118]];
  const start=p.length/3;
  point(0,.126,0,umber);
  for(const [x,z]of pentagon)point(x,.126,z,gold);
  for(let j=0;j<5;j++)idx.push(start,start+1+j,start+1+(j+1)%5);
  if(!mid){
   // At this distance the tiny icon occupies only a few dozen pixels.
   // One continuous silhouette includes the knees, sleeves and head.
   shell(6,[[.121,0,0,0,shadow],[.125,.454,.386,-.371,umber],
    [.176,.491,.464,-.401,gold],[.239,.478,.469,-.402,robe],
    [.305,.311,.373,-.323,umber],[.354,.374,.413,-.31,skin],
    [.405,.389,.264,-.282,robe],[.534,.364,.288,-.294,robe],
    [.603,.296,.253,-.278,gold],[.648,.112,.158,-.171,umber],
    [.687,.127,.282,-.161,skin],[.766,.151,.296,-.222,skin],
    [.821,.157,.304,-.247,skin],[.831,.165,.308,-.248,hair],
    [.90,.133,.221,-.195,hair],[.924,.065,.128,-.117,lapis],
    [.995,0,0,0,gold]]);
   return finish();
  }
  if(fine){
   // Emboss the two forward facets of the retained pentagonal foot.
   // Its radius grows slightly from the ground up to the turned ledge.
   for(const s of [-1,1]){
    for(const y of [.021,.104]){
     band([[0,y,.454+.34*y],[s*.239,y,.288+.26*y],[s*.483,y,.099+.21*y]],.006,.009,gold,umber);
    }
    for(let i=0;i<5;i++){
     const x=(i+.5)*.093,z=.47-.762*x;
     band([[s*x,.029,z-.011,.15],[s*x,.052,z,1],[s*x,.074,z+.011,.8],[s*x,.094,z+.018,.03]],
      .032,.022,edge,umber);
    }
   }
  }
  // The hem is a folded surface. Each raised fold runs continuously
  // around the knees, and converges below the fingers at the centre.
  shell(fine?28:8,[
   [.119,0,0,0,umber],[.122,.434,.362,-.367,shadow],
   [.145,.477,.428,-.402,gold],
   [.16,.473,.447,-.402,umber],[.186,.49,.465,-.421,robe],
   ...(fine?[[.199,.489,.47,-.42,gold],[.206,.477,.443,-.405,umber],
    [.219,.482,.462,-.41,robe]]:[]),
   [.235,.477,.464,-.4,gold],
   ...(fine?[[.242,.456,.422,-.392,umber],[.26,.445,.437,-.39,robe]]:[]),
   [.283,.39,.402,-.36,robe],[.316,.248,.296,-.316,umber],[.332,0,.013,.013,shadow]
  ],(x,y,z,col,u,v,i)=>{
   const crease=v>0&&y>.159?Math.exp(-u*u*33):0;
   const fold=v>0&&y>.159&&y<.31?.023*v*(Math.cos(1.63*pi*u+.19*i+.25)+.16):0;
   point(x,y-.009*crease+fold,z-.103*crease,col,.98-.43*crease);
  });
  // The profile below also determines the positions of the triangular
  // robe flap, raised breast seam and cascade of parallel folds.
  const torso=[
   [.232,0,0,0,shadow],[.264,.27,.298,-.315,umber],
   [.34,.234,.319,-.306,robe],[.426,.22,.271,-.304,umber],
   [.54,.282,.293,-.321,robe],[.595,.295,.256,-.294,gold],
   [.63,.227,.21,-.255,robe],[.659,.116,.163,-.216,skin],
   [.713,.094,.166,-.165,skin],[.718,0,0,0,skin]
  ];
  function front(rows,x,y){
   for(let i=1;i<rows.length;i++){
    if(y>rows[i][0])continue;
    const a=rows[i-1],b=rows[i],t=(y-a[0])/(b[0]-a[0]);
    const mix=k=>a[k]+t*(b[k]-a[k]),f=mix(2),r=mix(3);
    return .5*(f+r+(f-r)*Math.sqrt(Math.max(0,1-(x/mix(1))**2)));
   }
  }
  shell(fine?18:8,torso,
   (x,y,z,col,u,v,i,a)=>{
    const rib=fine?.007*Math.sin(11*a+4*y)*Math.max(0,1-39*(y-.445)**2):0;
    point(x,y,z+rib,col,.9+5.8*rib);
   });
  function trace(rows,path,w,r,col,base){
   band(path.map(([x,y,t])=>[x,y,front(rows,x,y)+.004,t]),w,r,col,base);
  }
  {
   for(let j=0;j<(fine?4:1);j++){
    const d=j*.026;
    trace(torso,[[.132+d*.5,.646-d*.19,.32],[.141+d*.72,.611-d*.15],
     [.121+d*.9,.575],[.068+d,.523],[-.019+d,.474],[-.091+d,.443],
     [-.15+d,.431-d*.45],[-.19+d,.43-d*.8,.22]],
     j?.009:.019,j?.012:.019,j?gold:edge,umber);
   }
   trace(torso,[[-.151,.64,.38],[-.132,.604],[-.098,.554],[-.049,.509],[-.005,.478,.36]],.013,.012,gold,umber);
  }
  // Horizontal courses for the forearms. Axes are permuted so that the
  // sleeves actually turn in towards the lap and enclose the wrist.
  function along(side,rows,n){
   shell(n,rows,(y,x,z,col)=>point(side*x,.335+y+.43*(x-.15)**2,z,col));
  }
  // Sleeves taper to the wrists, with overlapping hands in the lap.
  for(const s of [-1,1]){
   shell(fine?12:5,[
    [.289,0,.13,.13,shadow],[.324,.081,.255,-.03,umber],
    [.379,.105,.272,-.123,robe],
    ...(fine?[[.409,.094,.226,-.147,umber],[.423,.102,.233,-.17,gold]]:[]),
    [.461,.095,.197,-.201,robe],[.521,.105,.16,-.23,robe],
    [.584,.081,.127,-.174,gold],[.62,0,0,0,gold]
   ],(x,y,z,col)=>point(x+s*(.302-.087*((y-.414)*5)**2),y-.114*s*x,z,col));

   along(s,[[.081,0,.31,.31,shadow],[.118,.041,.398,.218,robe],
    [.134,.045,.413,.213,edge],[.145,.045,.419,.204,edge],
    ...(fine?[[.154,.041,.404,.194,umber],[.173,.049,.413,.179,robe],
      [.192,.05,.404,.154,gold],[.204,.046,.381,.145,umber]]:[]),
    [.234,.054,.377,.081,robe],[.287,.06,.336,.031,gold],
    [.341,.053,.272,.019,robe],[.389,0,.133,.133,robe]],
    fine?12:5);
  }
  {
   for(const s of [-1,1]){
    // Each palm is a closed, curved casting. The fingers taper towards
    // the opposite wrist. Only the thumbs meet above the cupped palms.
    shell(fine?10:6,[[-.091,0,.395,.395,skin],[-.06,.014,.446,.351,gold],
     [.019,.018,.455,.333,skin],[.093,.021,.425,.287,skin],
     [.139,.019,.366,.254,skin],[.161,0,.291,.291,umber]],
     (y,x,z,col)=>point(s*x,.34+s*.015+y+.5*x*x,z,col));
    band([[s*.12,.35,.315,.69],[s*.091,.357,.374],[s*.051,.377,.401],[s*.024,.381,.404],
     [0,.38,.403,.55]],.012,.02,skin,umber);
    if(fine)for(let j=0;j<2;j++)band([[-s*.063,.347+.015*s+.009*j,.431,.09],
     [-s*.042,.335+.015*s+.009*j,.449],[s*.015,.335+.015*s+.009*j,.455],
     [s*.077,.338+.015*s+.009*j,.419,.13]],.0047,.004,edge,robe);
   }
  }
  // Rounded jaw, cheekbones, temples and forehead. The eyes and mouth
  // follow this exact surface in profile instead of floating in front.
  const face=[
   [.649,0,.133,.133,umber],[.662,.067,.238,-.035,skin],
   [.691,.111,.276,-.157,skin],[.732,.14,.292,-.201,skin],
   [.77,.147,.286,-.22,skin],[.813,.151,.301,-.227,skin],
   [.844,.14,.267,-.195,skin],[.876,0,.018,.018,skin]
  ];
  shell(fine?24:10,face);
  for(const s of [-1,1]){

   shell(fine?8:5,[[.66,0,.028,.028,umber],[.674,.021,.072,-.016,gold],
    [.722,.02,.081,-.046,skin],[.764,.032,.116,-.048,skin],[.79,0,.035,.035,skin]],
   (x,y,z,col)=>point(s*(.15+(y-.71)*.15)+x,y,z,col));
   if(fine)trace(face,[[s*.021,.768,.22],[s*.049,.772],[s*.081,.77],[s*.111,.765,.14]],.009,.01,gold,umber);
   trace(face,[[s*.017,.784,.45],[s*.043,.793],[s*.066,.796],[s*.09,.793,.81],[s*.122,.781,.1]],.0054,.007,ink);
   trace(face,[[s*.022,.757,.22],[s*.048,.751],[s*.068,.75],[s*.09,.754,.81],[s*.11,.762,.06]],.0044,.007,ink);
   if(fine){
    trace(face,[[s*.019,.759,.08],[s*.046,.756],[s*.079,.757],[s*.11,.762,.05]],.0026,.007,0xfff7df);
    band([[s*.153,.68,.075,.26],[s*.159,.729,.09],[s*.172,.754,.112,.17]],.006,.005,umber);
   }
  }
  {
   shell(fine?10:6,[[.717,0,.291,.291,umber],[.722,.022,.328,.266,skin],
    [.734,.021,.348,.274,skin],[.747,.015,.319,.263,skin],[.787,0,.292,.292,skin]]);
   trace(face,[[-.048,.708,.15],[-.021,.705],[0,.706],[.021,.705],[.048,.708,.15]],.005,.009,0xa5392b);
   if(fine){
    trace(face,[[-.04,.703,.08],[0,.696],[.04,.703,.08]],.006,.009,0xb04d37,0x7c231b);
    trace(face,[[0,.792,.1],[0,.795,.84],[0,.8,.84],[0,.803,.1]],.008,.006,0xc12e21);
   }
  }
  // Dark curls form a single fluted cap. The crown terminates within
  // the old pointed crest so it cannot cross into a higher shelf.
  shell(fine?30:8,[
   [.756,0,-.148,-.148,hair],[.788,.16,.291,-.25,hair],
   [.808,.166,.305,-.254,lapis],[.84,.167,.304,-.264,hair],[.868,.158,.283,-.25,lapis],
   [.899,.12,.223,-.21,hair],[.922,.073,.134,-.12,lapis],
   [.96,.061,.116,-.111,hair],[.995,0,.003,.003,gold]
  ],(x,y,z,col,u,v,i,a)=>{
   const fold=fine&&i>0?.064*Math.cos(10*a+pi*i):0;
   point(x*(1+fold),y+Math.max(0,.87-y)*.5*v,z*(1+fold),col,1+fold*12);
  });
  return finish();
  function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);
  g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
 }
 function install(T,obj,id,data){
  const spec=shelves[id];
  if(!spec||obj.userData.miniatures||!T.InstancedMesh)return;
  const {positions:p,colors:c}=data;
  // A revised central figure can change the room total, but not the shelves.
  // Validate every shelf span and then each individual casting below.
  const spans=id===18?[[5380,28126,'尊医者']]:
    [[1716,45739,'铜像藏架'],[47455,10982,'西侧藏架'],[58437,10982,'东侧藏架']];
  const catalogued=spans.every(([a,n,tag])=>
     data.groups?.some(g=>g.start===a*3 && g.count===n*3 && g.name.includes(tag)));
  if(p.length!==(id===18?78214:86778)*9 && !catalogued)return;
  // P19: a separate six-armed Avalokiteshvara occupies one original seat.
  // The fourth tier has 67 generic casts. All later offsets shift by 83 faces.
  const ownCast=id===19 && catalogued;
  if(ownCast&&!data.groups.some(g=>g.name.includes('P19 · 六臂观音')&&[3900,12499].includes(g.count/3)))return;
  const banks=ownCast?[[2194,3,68,5668,0],[19198,1,67,0,0],[24783,4,68,5668,0],
                       [47621,8,16,1352,1],[58603,8,16,1352,-1]]:spec;
  const bins=new Map(),cuts=[];
  let count=0;
  for(const [first,rows,columns,stride,turn]of banks){
   for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const k=(first+stride*j+83*i)*9;
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,f=Infinity,n=-Infinity;
    for(let a=k;a<k+83*9;a+=3){
     l=Math.min(l,p[a]);r=Math.max(r,p[a]);b=Math.min(b,p[a+1]);t=Math.max(t,p[a+1]);
     f=Math.min(f,p[a+2]);n=Math.max(n,p[a+2]);
    }
    const w=turn?n-f:r-l,h=t-b,d=turn?r-l:n-f;
    if(!(h>.12&&h<.42&&Math.abs(w/h-.69)<.02&&Math.abs(d/h-.362)<.02))return;
    const x=(l+r)/2,z=(f+n)/2;
    const key=first+Math.floor((turn?z:x)/1.28);
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push({x,y:b,z,w,h,d,turn,k});
    cuts.push([k/9+10,k/9+83]);
    count++;
   }
  }
  if(!count)return;
  let kit=shared.get(T);
  if(!kit){
   kit={geometry:[2,1,0].map(level=>cast(T,level)),
    material:new T.MeshPhongMaterial({vertexColors:true,emissive:0x0f0702,
     shininess:23,specular:0x755935,side:T.DoubleSide})};
   shared.set(T,kit);
  }
  // One set of instance transforms and tints per bank, reused by all
  // levels. The low level replaces, rather than overlaps, the near cast.
  const forms=kit.geometry.map(g=>g.clone()),matrix=new T.Matrix4(),size=new T.Vector3(),color=new T.Color();
  const root=new T.Group();root.name=id===18?'药王殿 · 医者小像':'响铜佛殿 · 铜像藏架';
  const meshes=[];
  for(const figures of bins.values()){
   const lod=new T.LOD(),mesh=new T.InstancedMesh(forms[0],kit.material,figures.length);
   lod.layers.set(1);
   const mid=lod.position;
   for(const a of figures){mid.x+=a.x;mid.y+=a.y+.5*a.h;mid.z+=a.z;}
   mid.divideScalar(figures.length);
   figures.forEach(({x,y,z,w,h,d,turn,k},i)=>{
    matrix.makeRotationY(turn*Math.PI/2).scale(size.set(w,h,d));
    mesh.setMatrixAt(i,matrix.setPosition(x-mid.x,y-mid.y,z-mid.z));
    const a=k+30*9;
    color.setRGB(.47+.62*c[a],.35+.81*c[a+1],.24+.95*c[a+2]);
    mesh.setColorAt(i,color);
   });
   for(const [j,distance]of [0,1.91,3.48].entries()){
    const level=j?new T.InstancedMesh(forms[j],kit.material,0):mesh;
    level.visible=!j;
    level.count=mesh.count;level.instanceMatrix=mesh.instanceMatrix;level.instanceColor=mesh.instanceColor;
    level.layers.set(1);level.computeBoundingSphere();meshes.push(level);
    lod.addLevel(level,distance,.11);
   }
   root.add(lod);
  }
  // Commit only after every bank is ready. The central shrine merges
  // these cuts when its asynchronous replacement succeeds.
  cuts.sort((a,b)=>a[0]-b[0]);
  const keep=new Uint32Array(p.length/3-count*73*3);
  let pos=0,next=0;
  for(const [a,b]of cuts){
   for(;pos<3*a;pos++)keep[next++]=pos;
   pos=3*b;
  }
  for(;pos<p.length/3;pos++)keep[next++]=pos;
  function release(){
   forms[0].removeEventListener('dispose',release);
   for(const mesh of meshes)mesh.dispose();
  }
  forms[0].addEventListener('dispose',release);
  if(obj.geometry.attributes.position)obj.geometry.setIndex(new T.BufferAttribute(keep,1));
  obj.userData.miniatureCuts=cuts;
  obj.userData.miniatures=count;obj.add(root);
  return root;
 }
 // The full medicine chapel keeps its original walls. Retain the painted
 // borders, individual backings, lotus fields and small side emblems. Only
 // the blank oval faces and block silhouettes become shallow reliefs.
 function murals(T,root,study,hidden){
  const kit=shared.get(T),p=study.positions;
  if(!kit||p.length!==88586*9)return 0;
  const panels=[],v=new T.Vector3(),box=new T.Box3();
  for(const [first,count,q]of [[7884,12,0],[9182,12,0],[10482,7,-1],[11240,7,-1],
    [12000,7,1],[12758,7,1],[13518,5,2],[14060,5,2],[14604,5,2],[15146,5,2]]){
   for(let i=0;i<count;i++){
    const a=first+i*108;
    box.makeEmpty();
    for(let j=a*9;j<(a+10)*9;j+=3)box.expandByPoint(v.fromArray(p,j));
    const size=box.getSize(new T.Vector3()),w=Math.max(size.x,size.z);
    if(w<1.05||w>1.21||Math.abs(size.y-1.893)>.002||Math.min(size.x,size.z)>.0002)return 0;
    const center=box.getCenter(new T.Vector3()),angle=q*Math.PI/2;
    center.x+=Math.sin(angle)*.026;center.z+=Math.cos(angle)*.026;
    center.y=box.min.y+.19;
    panels.push({a,angle,center,w});
   }
  }
  const g=kit.geometry[1].clone(),m=new T.InstancedMesh(g,kit.material,panels.length);
  m.name='药王殿 · 四壁药师题材浅浮雕';
  const matrix=new T.Matrix4(),size=new T.Vector3(),tint=new T.Color();
  panels.forEach(({a,angle,center,w},i)=>{
   matrix.makeRotationY(angle).scale(size.set(.79*w,1.396,.054)).setPosition(center);
   m.setMatrixAt(i,matrix);
   const c=(a+40)*9;
   m.setColorAt(i,tint.setRGB(.37+.36*study.colors[c],.46+.5*study.colors[c+1],.46+.45*study.colors[c+2]));
   hidden.fill(1,a+40,a+92);
  });
  m.computeBoundingSphere();g.addEventListener('dispose',()=>m.dispose());root.add(m);
  return panels.length*52;
 }
 window.PalaceMiniatures={install,murals};
})();
