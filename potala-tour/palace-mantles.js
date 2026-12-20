// P7–P12. Recast bodies using the seated poses and pigments of the
// original figures. The hems and woven bindings are interpretations.
// Offsets refer to filtered PTL triangles at the start of each head.
(function(){
 'use strict';
 const rows={
  7:[54298,14087,16040,17993,19946,21899,40175],
  8:[58765,9977,11930,13883,15836,17789,19742,21695,34245,43929],
  9:[55057,9805,11758,13791,32881,42565],
  10:[83321,26299,28252,30093,31701,44231,53915],
  11:[65018,17922,28018,29540,31062,38590,40112,41634],
  12:[35021,1970,3492,5014,14488,16010,17532]
 };
 const materials=new WeakMap(),tau=2*Math.PI;
 function install(T,obj,id,data){
  const record=rows[id];
  if(!record||obj.userData.mantleCuts||data.positions.length!==record[0]*9)return;
  const white=id>=11,east=id===7,headY=white?.883:.768;
  const p=data.positions,c=data.colors,figures=[],cuts=[],probe=new T.Vector3();
  function bounds(a,b){
   const box=new T.Box3();
   for(let j=a*9;j<b*9;j+=3)box.expandByPoint(probe.fromArray(p,j));
   return [box.getCenter(new T.Vector3()),box.getSize(new T.Vector3())];
  }
  // Verify the head, both knees and both palms independently before
  // removing any source faces. Two ear lobes interrupt the tower ranges.
  for(const h of record.slice(1)){
   const [o,head]=bounds(h,h+(white?144:48)),scale=head.y/(white?.366:.338);
   if(!(scale>.5&&scale<2&&Math.abs(head.x/scale-(white?.3042:east?.27:.274))<.002))return;
   o.y-=scale*headY;
   for(const s of [-1,1]){
    const start=h-(white?412:484)+(s===1?(white?184:48):0);
    const palm=h-(white?276:232)+(s===1?(white?184:136):0);
    const knee=bounds(start,start+(white?80:48))[0],hand=bounds(palm,palm+48)[0];
    function matches(v,x,y,z){
     return v.sub(o).divideScalar(scale).distanceTo(probe.set(east?z:x,y,east?-x:z))<.002;
    }
    if(!matches(knee,s*(white?.138:.17),white?.286:.23,white?.086:.042)||
       !matches(hand,s*(white?.048:.038),white?.446:.473,white?.228:.241))return;
   }
   if(white)cuts.push([h-412,h]);
   else cuts.push([h-484,h-184],[h-136,h-48]);
   figures.push({o,scale,h});
  }
  const xyz=[],rgb=[],idx=[],gold=new T.Color(0xe6aa45),bright=new T.Color(0xffdf90),
   shadow=new T.Color(0x652014),red=new T.Color(0x9d2e22),stone=new T.Color(0x2da696);
  function pigment(h){
   const color=new T.Color(0,0,0);
   for(let j=h*9;j<(h+8)*9;j+=3){color.r+=c[j];color.g+=c[j+1];color.b+=c[j+2];}
   return color.multiplyScalar(1/24);
  }
  for(const {o,scale,h}of figures){
   const robe=pigment(h-(white?44:388)),skirt=pigment(h-(white?412:484));
   const skin=pigment(h),brocade=robe.clone().lerp(gold,.37);
   function add(x,y,z,col,light=1){
    xyz.push(o.x+scale*(east?z:x),o.y+scale*y,o.z+scale*(east?-x:z));
    rgb.push(col.r*light,col.g*light,col.b*light);
   }
   // Closed circular sections. A shared pole makes the ends of a finger
   // or the underside of a fold watertight without zero-area triangles.
   function surface(n,rows,emit){
    let prev;
    for(let i=0;i<rows.length;i++){
     const count=i===0||i===rows.length-1?1:n;
     const ring=[];
     for(let j=0;j<count;j++){
      const a=tau*j/n;
      ring.push(xyz.length/3);
      emit(rows[i],Math.sin(a),Math.cos(a),a,i);
     }
     if(prev)for(let j=0;j<n;j++){
      const a=prev[j%prev.length],b=prev[(j+1)%prev.length];
      const q=ring[j%count],r=ring[(j+1)%count];
      if(a!==b)idx.push(a,b,q);
      if(q!==r)idx.push(b,r,q);
     }
     prev=ring;
    }
   }
   // Parallel transport a frame along a curved centreline, with oval
   // rather than circular sections at the palm, cuff and inner elbow.
   function tube(n,path,pigment){
    let u,v;
    const dir=new T.Vector3(),q=new T.Vector3();
    surface(n,path,([x,y,z,w,t=w,col=pigment,light=1],a,b,angle,i)=>{
     if(angle===0){
      const A=path[Math.max(i-1,0)],B=path[Math.min(i+1,path.length-1)];
      dir.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]).normalize();
      if(!u)u=Math.abs(dir.z)>.9?new T.Vector3(1,0,0):new T.Vector3(0,0,1);
      u.addScaledVector(dir,-u.dot(dir)).normalize();
      v=q.crossVectors(dir,u).normalize();
     }
     add(x+a*w*v.x+b*t*u.x,y+a*w*v.y+b*t*u.y,z+a*w*v.z+b*t*u.z,col,light);
    });
   }
   const knee=white?.371:.406,seat=white?.189:.154;
   // Crossed lower legs. Bias the stack of hems towards one knee and
   // pull the pleats up where the foot tucks into the opposite thigh.
   surface(36,[
    [0,0,skirt],[.003,.79,shadow],[.011,.89,gold],[.019,.91,bright],
    [.026,.92,shadow],[.041,.97,skirt],[.058,1,skirt],[.068,.986,brocade],
    [.077,.957,skirt],[.096,.989,skirt],[.116,.958,skirt],[.13,.895,skirt],
    [.148,.878,brocade],[.161,.795,skirt],[.177,.617,skirt],[.18,0,skirt]
   ],([y,w,col],a,b,t,i)=>{
    const across=Math.max(0,b)*Math.min(1,12*y);
    const notch=Math.exp(-38*a*a),crease=across*Math.cos(5.2*a+.22*i);
    const hem=.005*Math.sin(17*t)*Math.sin(y*18);
    add(knee*w*a,seat+y*(white?1.18:1)+.019*crease+.015*a*across,
     .043+(.204*w+hem)*b-.06*notch*across,col,
     .91+.11*crease+.06*Math.cos(17*t)-.19*notch*across);
   });
   // Folded shins disappear under the opposite knee. The gold-edged
   // hems meet in the lap, at slightly different elevations.
   for(const s of [-1,1]){
    const base=seat+(white?.132:.115)+s*.012;
    const calf=[];
    for(let i=0;i<=14;i++){
     const t=i/14;
     const x=s*knee*(.882-1.29*t);
     const y=base-.042*Math.sin(Math.PI*t)+.035*t;
     const z=.131+.092*Math.sin(t*Math.PI*.81)+.005*s;
     const radius=i===0||i===14?0:.052*Math.pow(Math.sin(Math.PI*t),.43)*(1+.084*Math.sin(6*Math.PI*t));
     const shade=i===11?gold:i===12?brocade:i===10?shadow:i===5?brocade:skirt;
     calf.push([x,y,z,radius,radius*.84,shade]);
    }
    tube(12,calf,skirt);
   }
   // Transverse sections from lap to clavicles and neck. Carry each
   // pleat around the back. The two lapped collars sit on this surface.
   const dy=white?.102:0;
   const chest=[
    [.237,0,0,robe],[.264,.208,.162,robe],[.29,.225,.17,robe],
    [.323,.218,.165,robe],[.34,.216,.16,brocade],[.346,.206,.154,shadow],
    [.357,.213,.162,robe],[.377,.195,.153,robe],[.401,.187,.145,robe],
    [.421,.177,.142,robe],[.457,.18,.146,robe],[.49,.188,.158,robe],
    [.542,.211,.172,robe],[.579,.221,.164,robe],[.61,.194,.14,robe],
    [.631,.145,.123,robe],[.639,.119,.106,brocade],[.644,.108,.104,gold],[.65,.097,.093,skin],[.68,.093,.088,skin],
    [.708,0,0,skin]
   ];
   function rise(y){return y+dy*Math.min(1,Math.max(0,(y-.38)/.27));}
   function ribs(a,y){return .007*Math.sin(11*a+14*y)*Math.max(0,1-50*(y-.416)**2);}
   surface(32,chest,([y,w,d,col],a,b,t)=>{
    const tuck=ribs(t,y),bias=b>0&&y>.41&&y<.639?.018*b*Math.sin(12*y+2*t):0;
    add((w+tuck)*a,rise(y)+bias,(d+tuck)*b,col,.95+tuck*19);
   });
   // Each layer is a continuous curved casting, with gold piping pressed
   // into the garment. Drape direction follows the old diagonal sash.
   function seam(side,shift,width,paint){
    const path=[];
    for(let j=0;j<=18;j++){
     const t=j/18,y=.634-(side>0?.288:.127)*t;
     const theta=side*(1.08-(side>0?1.97:1.31)*t+.135*Math.sin(t*Math.PI)+shift);
     let r=1;
     while(chest[r][0]<y)r++;
     const a=chest[r-1],b=chest[r],k=(y-a[0])/(b[0]-a[0]),rib=ribs(theta,y);
     const x=(a[1]+k*(b[1]-a[1])+rib)*Math.sin(theta);
     const z=(a[2]+k*(b[2]-a[2])+rib)*Math.cos(theta);
     const bias=.018*Math.cos(theta)*Math.sin(12*y+2*theta);
     const tip=j===0||j===18;
     path.push([x,rise(y)+(y>.41?bias:0),z+(tip?-.008:.001),
      tip?0:width,tip?0:width*.41+.003]);
    }
    tube(6,path,paint);
   }
   seam(-1,0,.027,brocade);seam(-1,.13,.005,bright);seam(-1,.26,.012,gold);
   seam(1,0,.029,brocade);seam(1,-.132,.007,bright);seam(1,.139,.008,gold);
   seam(1,.243,.012,robe);seam(1,.362,.007,gold);seam(1,.479,.012,robe);
   for(const s of [-1,1]){
    const elbow=white?.192:.229,ey=white?.417:.357,ez=white?.096:.112;
    const hand=white?.446:.473,hz=white?.228:.241;
    const sleeve=[
     [.124,.643+dy,0,0],[.137,.635+dy,.002,.037],
     [.163,.602+dy,.008,.07],[.177,.568+dy,.014,.081],
     [.185,.553+dy,.021,.083,.083,gold],[.185,.546+dy,.022,.076,.077,brocade],
     [.19,.524+dy,.031,.079],[.195,.505+dy,.043,.074],
     [.201,.486+dy,.057,.079,.079,brocade],[.202,.477+dy,.063,.072,.07,robe],
     [elbow,.44+dy*.81,.073,.073],[elbow,ey+.048,ez-.021,.075,.071,robe],
     [elbow,ey+.039,ez-.018,.079,.074,gold],[elbow,ey+.031,ez-.013,.079,.074,bright],
     [elbow,ey+.027,ez-.011,.071,.07,red],[elbow,ey+.018,ez-.007,.071,.068,robe],
     [elbow,ey,ez,.068],[elbow-.014,ey-.03,ez+.009,.051],
     [elbow-.025,ey-.057,ez+.02,0]
    ];
    function mirror(n,path,col){
     tube(n,path.map(([x,...q])=>[s*x,...q]),col);
    }
    mirror(14,sleeve,robe);
    mirror(12,[
     [elbow+.039,ey-.027,ez-.024,0],[elbow+.006,ey,ez,.049],
     [elbow-.037,ey+.006,ez+.034,.052,.048],
     [.127,hand-(white?.024:.062),.186,.046,.043],[.102,hand-(white?.035:.052),.202,.04,.041],
     [.088,hand-.047,.213,.042,.041,gold],[.08,hand-.044,.218,.043,.04,bright],
     [.074,hand-.041,.221,.036,.032,skin],[.039,hand-.021,hz,.031,.032],
     [.018,hand-.004,hz,0]
    ],skin);
    // Cupped palms rise from the original wrists. Paired little fingers
    // face the viewer, with the thumbs curved in towards the chest.
    mirror(12,[
     [.071,hand-.054,hz-.025,0],[.054,hand-.039,hz-.01,.027,.034],
     [.033,hand-.019,hz,.03,.042],[.024,hand+.006,hz,.024,.04],
     [.02,hand+.018,hz,.021,.034],[.018,hand+.026,hz,0]
    ],skin);
    for(let j=0;j<4;j++){
     const z=hz-.026+.0176*j,top=hand+[.069,.077,.071,.057][j];
     const r=[.0097,.0102,.0094,.0083][j];
     mirror(7,[[.033,hand-.003,z,0],[.022,hand+.01,z,r*1.32],
      [.016,hand+.026,z,r*1.1],[.011,top-.024,z,r],[.009,top-.019,z,r*1.04],
      [.007,top-.009,z-.002,r*.87],[.006,top-.003,z-.004,r*.68],[.005,top,z-.005,0]],skin);
    }
    mirror(8,[[.047,hand-.022,hz-.012,0],[.035,hand-.015,hz-.029,.015],
     [.023,hand-.002,hz-.046,.014],[.014,hand+.011,hz-.053,.012],
     [.01,hand+.025,hz-.054,.01],[.008,hand+.031,hz-.054,0]],skin);
    // Small turquoise cabochons are seated directly on the bracelet.
    mirror(8,[[.09,hand-.05,.239,0],[.09,hand-.049,.248,.007],
     [.09,hand-.048,.255,.007],[.09,hand-.047,.26,0]],stone);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
  g.computeVertexNormals();g.computeBoundingSphere();
  if(!materials.has(T))materials.set(T,new T.MeshPhongMaterial({
   side:T.DoubleSide,vertexColors:true,shininess:31,specular:0x714c2b,emissive:0x080302
  }));
  const m=new T.Mesh(g,materials.get(T));
  m.name='交领织金袈裟与合掌 · 推拟';m.layers.set(1);obj.add(m);
  obj.userData.mantleCuts=cuts;obj.userData.mantleCount=figures.length;
  return m;
 }
 window.PalaceMantles=Object.freeze({install});
})();
