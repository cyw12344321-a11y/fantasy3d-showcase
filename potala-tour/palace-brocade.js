// The long shrines in P15, P16 and P18. Coordinates are measured from the
// individual lotus plinths in the filtered Blender studies. The cloth and
// implements are interpretations, not casts of the original works.
// https://rubinmuseum.org/collection/c2006-60-2/ (bowl and myrobalan).
(function(){
 'use strict';
 const row=(a,step)=>Array.from({length:8},(_,j)=>[a+j*step,step]);
 // P16 includes three taller, raised-hand castings with a separate vessel.
 const rows={
  15:row(44662,1654).concat(row(57894,1530)),
  16:[[36540,1530],[38070,1530],[39600,1654],[41254,1530],
      [42784,1530],[44314,1530],[45844,1654],[47498,1530],
      [49028,1906],[50934,1654],[52588,1530],[54118,1906],
      [56024,1530],[57554,1654],[59208,1530],[60738,1906]],
  18:row(37948,1654)
 };
 // Garment swatches from the original Vidyadhara Chapel, east to west.
 const silks=[0x15367c,0x8a231e,0xd25116,0xda8535,0xeca52a];
 const tau=Math.PI*2,resources=new WeakMap();
 const gold=0xefb44c,edge=0xffdf87,bronze=0x935028,ink=0x4e1914;
 // Cross sections taken through the lap, waist, clavicle and neck.
 const contour=[[.162,.193,.118],[.208,.190,.117],[.267,.168,.109],
  [.332,.141,.099],[.368,.136,.097],[.402,.144,.103],[.466,.178,.114],
  [.494,.186,.112],[.513,.179,.105],[.534,.154,.094],[.552,.123,.079],
  [.572,.086,.065],[.585,.061,.055],[.592,.052,.049]];
 function radii(y){
  let j=1;
  while(j<contour.length-1&&contour[j][0]<y)j++;
  const lo=contour[j-1],hi=contour[j],t=(y-lo[0])/(hi[0]-lo[0]);
  return [lo[1]+(hi[1]-lo[1])*t,lo[2]+(hi[2]-lo[2])*t];
 }
 function install(T,obj,id,data){
  if(!rows[id]||obj.userData.brocadeCuts)return;
  const p=data.positions;
  if(p.length!==({15:85062,16:83850,18:78214})[id]*9)return;
  const east=id===16,face=east?-1:1,width=east ? .94 : 1;
  const bounds=(a,b)=>{
   const box=new T.Box3();
   const v=new T.Vector3();
   for(let j=9*a;j<9*b;j+=3)box.expandByPoint(v.fromArray(p,j));
   return [box.getCenter(new T.Vector3()),box.getSize(new T.Vector3())];
  };
  // Fail the whole pass on a changed source. Both hands and the torso
  // must belong to the same scale, posture and direction as the plinth.
  const batches=new Map(),cuts=[];
  for(const [j,[a,step]]of rows[id].entries()){
   const [o,d]=bounds(a,a+140),s=d.x/(.682*width);
   o.y-=d.y/2;
   const [body,extent]=bounds(a+344,a+484);
   const [l]=bounds(a+1084,a+1132),[r]=bounds(a+872,a+920);
   const local=v=>v.sub(o).divideScalar(s).multiply(new T.Vector3(face/width,1,face));
   const target=step===1654?new T.Vector3(-.217,.179,.146):
    step===1906?new T.Vector3(-.046,.463,.17):new T.Vector3(-.056,.292,.166);
   if(!(s>1.4&&s<2.0&&Math.abs(d.y/s-.115)<.001&&
     local(body).distanceTo(new T.Vector3(0,.378,0))<.001&&Math.abs(extent.x/(s*width)-.408)<.001&&
     local(l).distanceTo(new T.Vector3(.056,.292,.166))<.001&&
     local(r).distanceTo(target)<.001))return;
   const teacher=step!==1654;
   const silk=east?silks[(j<8?j:j-6)%5]:null;
   const pale=east&&(j%8)%3===0;
   const key=[id,teacher,silk,pale].join('-');
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push({o,s,l,r,a,teacher,silk,pale});
   cuts.push([a+140,a+484],[a+508,a+568]);
   if(id===18)cuts.push([a+1084,a+1132]);
  }
  if(!resources.has(T))resources.set(T,{geometry:new Map(),metal:new T.MeshPhongMaterial({
   vertexColors:true,specular:0x754424,shininess:32,side:T.DoubleSide
  })});
  const cache=resources.get(T),root=new T.Group(),matrix=new T.Matrix4(),tone=new T.Color();
  root.name=id===18?'药王殿 · 织金袈裟、药钵与诃子':east?'持明佛殿 · 传承织锦':'观音本生殿 · 织金袈裟';
  for(const [key,seats]of batches){
   const row=seats[0];
   if(!cache.geometry.has(key))cache.geometry.set(key,cast(T,id,row));
   const mesh=new T.InstancedMesh(cache.geometry.get(key).clone(),cache.metal,seats.length);
   mesh.userData.castStarts=seats.map(q=>q.a);
   mesh.name=row.teacher?'传承袈裟':'单肩袈裟';mesh.layers.set(1);
   for(let k=0;k<seats.length;k++){
    const {o,s}=seats[k];
    mesh.setMatrixAt(k,matrix.makeScale(s*face*width,s,s*face).setPosition(o));
    mesh.setColorAt(k,tone.setRGB(.97+.03*Math.cos(k*1.4),.95+.05*Math.sin(k*1.9),.91+.09*Math.cos(k*2.2)));
   }
   mesh.computeBoundingSphere();
   mesh.geometry.addEventListener('dispose',()=>mesh.dispose());
   root.add(mesh);
  }
  obj.add(root);obj.userData.brocadeCuts=cuts;
  return root;
 }
 function cast(T,id,{l,r,teacher,silk,pale}){
  const pos=[],rgb=[],ix=[],color=new T.Color();
  // Each strip returns to its first column. The gold borders are woven into
  // the same surface so they cannot separate when viewed at a grazing angle.
  function turn(n,count,fn){
   const start=pos.length/3;
   for(let i=0;i<count;i++)for(let j=0;j<n;j++){
    fn(tau*j/n,i,j);
    if(!i)continue;
    const k=start+(i-1)*n+j,b=start+(i-1)*n+(j+1)%n;
    ix.push(k,b,k+n,b,b+n,k+n);
   }
   const end=start+n*(count-1);
   for(let j=1;j<n-1;j++)ix.push(start,start+j+1,start+j,end,end+j,end+j+1);
  }
  function emit(x,y,z,c,k=1){
   pos.push(x,y,z);color.setHex(c);
   rgb.push(k*color.r,k*color.g,k*color.b);
  }
  const cloth=silk||(teacher?0xb03921:id===18?0xab301f:0xc77d25);
  const flesh=pale?0xefce88:teacher?0xe9a537:0xe6a44d;
  // The kasaya passes over the left shoulder. Wider folds gather into
  // a narrow ridge at the selvedge. Drapes continue across the back.
  const folds=[
   [0,0,cloth,.54],[.24,.004,cloth,.86],[.36,.006,cloth,.95],
   [.39,.001,cloth,.58],[.43,.011,cloth,1.11],[.49,.008,cloth,.92],
   [.57,.001,cloth,.60],[.61,.013,cloth,1.14],[.69,.008,cloth,.87],
   [.75,.002,cloth,.59],[.78,.015,cloth,1.12],[.83,.008,cloth,.85],
   [.87,.004,cloth,.68],[.89,.015,cloth,1.06],[.903,.018,edge,1],
   [.914,.016,bronze,1],[.93,.015,ink,1],[.945,.019,gold,1],
   [.962,.016,ink,1],[.972,.019,edge,1],[.983,.017,gold,1],
   [.996,.009,bronze,1],[1,.002,ink,1]
  ];
  const shoulder=id===18?[.019,.12,.238,.36,.48,.58,.68,.795,.918,1]:[.019,.093,.192,.308,.421,.515,.602,.673,.741,.819,.887,.952,1];
  turn(id===18?28:32,folds.length+shoulder.length,(a,i,k)=>{
   const ca=Math.cos(a),sa=Math.sin(a),hem=.45+.112*sa-.035*ca+.005*Math.sin(3*a);
   const upper=i>=folds.length;
   const [t,relief,pigment,gain]=upper?[shoulder[i-folds.length],0,silk||flesh,1]:folds[i];
   const y=upper?hem+(.592-hem)*t:.162+(hem-.162)*t-.013*Math.sin(Math.PI*t)*Math.cos(a+.4*t);
   const [w,d]=radii(y),piping=i===17;
   const pleat=upper?0:relief*(.91+.18*Math.sin(3*a+t*4)+.07*Math.cos(11*a+t*6));
   const c=piping&&k%2?(k%4===1?0x177e76:0xde572a):pigment;
   const light=upper ? .83+.23*Math.sin(Math.PI*t)-.05*ca*Math.cos(a*5) : gain;
   const depth=(d+pleat)*ca;
   emit((w+pleat)*sa,y,depth,c,light);
  });
  // A single pair of rounded, folded knees bears the inner robe. A
  // recessed crease down the centre avoids the hard join of two spheres.
  const lap=[[.110,.74,ink],[.114,.876,bronze],[.119,.935,edge],[.122,.956,gold],
   [.126,.958,ink],[.132,.966,cloth],[.14,.954,cloth],[.149,.995,cloth],
   [.166,1,cloth],[.187,.99,cloth],[.206,.954,cloth],[.224,.895,cloth],
   [.234,.768,cloth],[.236,.58,cloth],[.233,.36,cloth]];
  turn(32,lap.length,(a,i)=>{
   const [h,u,c]=lap[i],sa=Math.sin(a),ca=Math.cos(a),k=Math.abs(sa);
   const x=.332*u*sa,split=Math.exp(-9*k*k),w=.179-.048*split;
   const r=Math.max(0,Math.min(1,(h-.134)/.06));
   const pleat=Math.cos(26*k+r*2.5),lift=pleat*.005*r;
   const y=h+.011*r*(1-split)+lift+.0034*Math.cos(6*a);
   emit(x,y,.006+(w+lift)*u*ca,c,(i===6 ? .68 : 1)-.10*split+.19*r*pleat);
  });
  // Curved insteps rise from the crossed robes. The two feet have
  // different heights, directions and lengths to preserve the hand poses.
  for(const dir of [-1,1]){
   const len=dir===-1&&!teacher ? .143 : .184;
   const foot=[[0,.015,.011],[.19,.024,.018],[.38,.025,.026],[.49,.023,.032],
    [.61,.024,.034],[.75,.025,.034],[.87,.027,.035],[.94,.025,.032],[1,.018,.021]];
   const toeY=dir===1 ? .241 : .233;
   turn(id===18?9:10,foot.length,(a,i)=>{
    const [t,h,w]=foot[i];
    const y=.174+(toeY-.174)*t+.002*Math.sin(Math.PI*t);
    const z=.154-.030*t+.003*Math.sin(Math.PI*t);
    emit(dir*(.014+(len-.014)*t),y-h*dir*Math.sin(a),z+w*Math.cos(a),
     i===1?gold:flesh,.87+.14*t);
   });
   for(let k=0;k<5;k++){
    const size=.0101-.001*k,dx=.0165-.0016*k,y=toeY+.021-.0106*k;
    const z=.142-.0073*k;
    turn(6,5,(a,i)=>{
     const t=(i-2)/2,r=size*Math.sqrt(1-.97*t*t);
     emit(dir*(len-.004+t*dx-.0014*k),y-dir*r*Math.sin(a)+t*.003,z+r*.93*Math.cos(a),i===3?0xf0be67:flesh,1-.052*k);
    });
   }
  }
  // Narrow central fan. The selvedge turns into the cloth at both ends.
  const fan=[[.107,.170,.079],[.112,.183,.084],[.118,.184,.080],
   [.122,.182,.076],[.128,.179,.072],[.153,.174,.057],[.181,.172,.046],
   [.201,.164,.035],[.216,.137,.020]];
  turn(20,fan.length,(a,i,k)=>{
   const [y,z,w]=fan[i],sa=Math.sin(a),ca=Math.cos(a),ridge=Math.cos(6*Math.PI*sa);
   const fringe=k===4||k===16||i===1||i===3;
   emit(w*sa,y+.004*sa*sa,z-.014+(.017+.006*ridge)*ca+.008*sa*sa,
     fringe?gold:i===2?bronze:cloth,.86+.18*ridge);
  });
  if(id===18){
   // The left palm is higher than the near fingers. Its top bears the
   // turned foot of the lapis bowl. The lip returns to a recessed pool.
   const x=l.x-.034,y=l.y+.023,z=l.z+.016;
   const cup=[[.019,0,bronze],[.020,.003,gold],[.015,.007,bronze],
     [.028,.011,0x163954],[.040,.018,0x245477],[.05,.030,0x336c82],
     [.053,.04,0x0c2a45],[.052,.043,gold],[.053,.046,edge],
     [.052,.049,bronze],[.049,.049,gold],[.048,.042,0x122d40],
     [.047,.041,0x5c9b9b],[.039,.041,0xb8d5bd]];
   turn(16,cup.length,(a,i,k)=>{
    const [w,h,c]=cup[i],flute=(1-Math.cos(a*10))*.5;
    const q=w+(i===5 ? .0022*flute : 0);
    emit(x+q*Math.sin(a),y+h,z+q*Math.cos(a),i===5&&k%2?0x348c89:c);
   });
   // A short, curving stem passes between thumb and index finger. The
   // fruit has five longitudinal lobes and a pair of tapered leaves.
   const stem=[[.020,-.014,.018,.0024],[.022,.003,.031,.0026],
    [.028,.021,.043,.0024],[.032,.030,.050,.002]];
   turn(7,stem.length,(a,i)=>{
    const [dx,dy,dz,q]=stem[i];
    emit(r.x+dx+q*Math.sin(a),r.y+dy,r.z+dz+q*Math.cos(a),0x889348);
   });
   const fruit=[[.002,.028],[.011,.033],[.015,.045],[.014,.056],[.009,.066],[.002,.072]];
   turn(10,fruit.length,(a,i,k)=>{
    const [w,h]=fruit[i],q=w*(k%2 ? .86 : 1);
    emit(r.x+.032+.15*(h-.03)+q*Math.sin(a),r.y+h,r.z+.050+q*Math.cos(a),
     i===0?0x576427:k%2?0xb98d2e:0xf3c15b);
   });
   for(const dir of [-1,1]){
    turn(6,5,(a,i)=>{
     const t=i/4,w=.0008+.009*Math.sin(Math.PI*t);
     emit(r.x+.03+dir*.041*t+.24*w*Math.sin(a),r.y+.025+.019*t+.045*Math.sin(Math.PI*t)*.27,
       r.z+.047+.012*t+w*Math.cos(a),i===2?0x54976a:0x275f47);
    });
   }

   // A concave, upward-facing palm runs from the original wrist to the
   // knuckles. Each finger curls round the foot, the thumb rests outside.
   const palm=[[.078,.292,.155,.012,.017],[.065,.292,.164,.026,.027],
    [.055,.291,.175,.025,.032],[.040,.293,.181,.024,.036],
    [.022,.295,.182,.022,.033],[.008,.296,.181,.018,.032],
    [-.004,.299,.182,.011,.028],[-.008,.301,.182,.006,.021]];
   turn(12,palm.length,(a,i)=>{
    const [x,y,z,h,d]=palm[i];
    emit(x,y+Math.cos(a)*h,z+Math.sin(a)*d,flesh,.92+.1*Math.cos(a));
   });
   for(let j=0;j<4;j++){
    const len=[.045,.055,.052,.044][j],q=.0088-.00044*j;
    turn(7,8,(a,i)=>{
     const t=i/7,r=q*[.68,1.04,1,.91,.88,.77,.61,.17][i];
     const x=.013-len*t,y=.296+.007*Math.sin(Math.PI*t)+(.029-.002*j)*t*t;
     const z=.156+.016*j+(.008-.005*j)*t;
     emit(x+r*Math.sin(a)*t*.54,y+r*Math.sin(a),z+r*Math.cos(a),i===6?0xf3ba62:flesh,1-.03*j);
    });
   }
   const thumb=[[.065,.286,.184,.008],[.061,.296,.196,.015],[.058,.304,.203,.014],
    [.055,.315,.204,.012],[.05,.321,.205,.010],[.045,.327,.206,.008],[.044,.329,.206,.003]];
   turn(8,thumb.length,(a,i)=>{
    const [x,y,z,r]=thumb[i];
    emit(x+r*Math.sin(a),y,z+r*Math.cos(a),i===5?0xf3bd6a:flesh);
   });
  }
  const g=new T.BufferGeometry();
  for(const [name,values]of [['position',pos],['color',rgb]])
   g.setAttribute(name,new T.Float32BufferAttribute(values,3));
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
 }
 window.PalaceBrocade={install};
})();
