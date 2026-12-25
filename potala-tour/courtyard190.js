export function connectCourt(T,scene,window,palaceLayout,lukhang){
 window.THREE=T; const {PotalaData}=window;
 const globalThis=window;
// Metres in the same east / north survey grid as the upper gallery.
// Navigation, PTL openings and timber construction share all dimensions.
// A roof can overlap an occupied room. Only the two gallery sills change
// layers, so crossing an overhang downstairs cannot put a walker on its roof.
const roofStairs=(()=>{
 const flights=[],cuts=[],links=[],routes=[
  [[8.8,-590],[8.8,-594.9],[-27,-594.9]],
  [[33.2,-590],[33.2,-594.9],[22.38,-594.9],[22.38,-580]]
 ];
 const sills=[[8.8,1.18],[33.2,.95]],gallery=130.037;
 // Each flight includes its half treads at either end. A flat turn is
 // constructed with the same primitive and rails on its closed edges only.
 function run(x,n,u,v,y,h,r,route=-1,rails='lr',room=false){
  const length=Math.hypot(u-x,v-n),a=(u-x)/length,b=(v-n)/length;
  const steps=Math.ceil(Math.abs(h-y)/.177);
  const f={x,n,u,v,y,h,r,route,rails,length,a,b,steps,
   west:Math.min(x,u)-Math.abs(b)*r,east:Math.max(x,u)+Math.abs(b)*r,
   south:Math.min(n,v)-Math.abs(a)*r,north:Math.max(n,v)+Math.abs(a)*r};
  // Rooms share real, horizontal floor/ceiling levels. A tall shaft
  // steps back in storeys below the roof landing. The last bay projects
  // only as far as necessary for headroom at the top of the stair.
  if(room){
   const levels=Math.ceil((h-y)/3.95)||1;
   const sections=f.sections=[];
   let from=0;
   for(let k=1;k<=levels;k++){
    const shelf=y+(h-y)*k/levels;
    const to=h===y?0:length*(shelf-2.57-y)/(h-y);
    if(to-from>.78){sections.push([from,to,shelf]);from=to;}
   }
   sections.push([from,length,h+2.74]);
  }
  flights.push(f);
  // Follow the pitch instead of removing the entire slab above a room.
  // Where a stair emerges through a roof, leave the roof beyond its tread.
  const slices=Math.max(1,Math.ceil(Math.abs(h-y)/1.25));
  for(let i=0;i<slices;i++){
   const p=i/slices,q=(i+1)/slices;
   const low=Math.min(y+(h-y)*p,y+(h-y)*q),high=Math.max(y+(h-y)*p,y+(h-y)*q);
   const pad=room?.024:.001;
   const w=Math.abs(b)*(r-.01)+pad,d=Math.abs(a)*(r-.01)+pad;
   cuts.push([Math.min(x+(u-x)*p,x+(u-x)*q)-w,Math.max(x+(u-x)*p,x+(u-x)*q)+w,
    low-.022,high+(room?2.46:3.24),-Math.max(n+(v-n)*p,n+(v-n)*q)-d,-Math.min(n+(v-n)*p,n+(v-n)*q)+d]);
  }
 }
 // Red Palace. The first length runs through the hillside; an intermediate
 // resting platform breaks the long climb before the skylight.
 hall(8.8,592,8.8,593.72,gallery,gallery,1.18,0);
 hall(8.8,593.72,8.8,596.08,gallery,gallery,1.18,0,'re');
 hall(7.62,594.9,-6.55,594.9,gallery,139.231,1.18,0);
 hall(-6.55,594.9,-8.55,594.9,139.231,139.231,1.18,0);
 hall(-8.55,594.9,-25.67,594.9,139.231,150.831,1.18,0);
 // The White Palace gallery has an east door to the north terrace.
 // It replaces the long diagonal over the courtyard. The intermediate
 // gallery and the roof both remain accessible at this same turn.
 function hall(x,n,u,v,y,h,r=.965,route=-1,rails='lr'){
  run(x,n,u,v,y,h,r,route,rails,true);
 }
 hall(33.2,592,33.2,593.95,gallery,gallery,.95,1);
 hall(33.2,593.95,33.2,595.85,gallery,gallery,.95,1,'e');
 hall(32.25,594.9,23.33,594.9,gallery,135.45,.95,1);
 hall(23.33,594.9,21.43,594.9,135.45,135.45,.95,1,'re');
 hall(22.38,593.95,22.38,586.45,135.45,135.45,.95,1);
 hall(22.38,586.45,22.38,581.25,135.45,138.732,.95,1);
 links.push([[38.15,-594.9],[33.2,-594.9]]);
 hall(37.15,594.9,34.15,594.9,128.541,gallery,.95);

 // Enter the west face of the White Palace from the narrow apron's
 // south end. The former twelve-metre timber ramp ran along the parapet.
 links.push([[22.38,-561],[22.38,-558.5],[34.5,-558.5]]);
 hall(22.38,560,22.38,559.41,138.732,138.732,.91);
 hall(22.38,559.41,22.38,557.59,138.732,138.732,.91,-1,'re');
 hall(23.29,558.5,33.5,558.5,138.732,145.721,.91);
 run(33.5,558.5,34.5,558.5,145.721,145.721,.91);

 // Low and high portals on the walkable plates. These positions are
 // gameplay connections within the building shells, not a survey.
 // Each approach retains a metre of level floor beyond the incline.
 function link(x,n,y,u,v,h){
  const d=Math.hypot(u-x,v-n),a=(u-x)/d,b=(v-n)/d;
  links.push([[x,-n],[u,-v]]);
  hall(x+a,n+b,u-a,v-b,y,h);
  run(u-a,v-b,u,v,h,h,.965);
 }
 link(-78.25,538.375,148.131,-68.125,538.375,153.301);
 // West residences and monastery.
 link(-105.625,572.875,137.821,-105.625,579.625,141.021);
 link(-167.625,526.625,118.921,-167.625,533.125,122.021);
 link(-126.875,550.375,130.621,-126.875,558.125,134.621);
 link(-76.125,573.875,152.041,-76.125,567.625,153.251);
 link(-95.125,576.375,141.021,-95.125,569.375,144.42);
 link(-151.875,522.375,118.921,-144.625,522.375,122.421);
 link(-110.625,542.375,137.821,-110.625,536.875,140.257);
 link(-118.125,550.875,130.621,-105.625,550.875,137.821);
 link(-94.625,585.125,141.021,-76.625,585.125,152.041);
 link(-118.375,597.625,124.121,-118.375,586.125,130.621);
 link(-68.625,614.125,130.681,-61.125,614.125,134.441);
 link(-124.375,586.25,130.621,-124.375,578.5,134.621);
 link(-70.25,512,118.797,-81.5,512,125.121);
 link(-97,512,125.121,-97,533.5,137.821);
 link(-139,561,122.421,-119.5,561,134.621);
 // Red Palace courtyards and skylight levels.
 link(-8.625,512.375,132.441,-14.875,512.375,135.361);
 link(-49.125,592.125,150.831,-56.375,592.125,152.041);
 link(4.625,540.125,145.401,-1.375,540.125,147.211);
 link(-17.875,588.875,150.831,-12.625,588.875,151.321);
 link(-28.375,578.375,142.151,-19.125,578.375,148.081);
 link(-19.375,539.375,153.301,-24.375,539.375,154.531);
 link(-5.125,517.625,132.441,-5.125,529.625,139.391);
 link(-19.625,558.375,142.151,-19.625,551.625,145.401);
 link(-13.625,533.125,147.211,-24.375,533.125,153.301);
 link(-17.875,579.625,148.081,-11.125,579.625,151.321);
 link(12.375,542.125,145.401,12.375,552.625,151.321);
 link(12.625,528.125,135.201,2.875,528.125,139.391);
 link(14.625,515.875,120.371,-4.875,515.875,132.441);
 link(5.125,612.875,130.441,-5.125,612.875,136.151);
 link(-43.125,618.375,134.441,-36.875,618.375,136.151);
 // White Palace and eastern outbuildings.
 link(39.5,578.25,145.721,47.7,578.25,146.34);
 link(128.125,571.625,122.901,128.125,577.875,125.841);
 link(83.875,507.625,120.071,83.875,512.625,120.831);
 link(28.625,515.375,120.001,23.625,515.375,120.371);
 link(85.375,531.875,123.861,78.625,531.875,125.301);
 link(99.125,600.625,124.551,107.125,600.625,128.581);
 link(137.625,567.875,118.361,128.875,567.875,122.901);
 link(87.125,523.125,120.831,87.125,529.625,123.861);
 link(125.375,578.125,125.841,119.375,578.125,128.581);
 link(59.625,595.875,125.231,52.875,595.875,128.541);
 link(26.625,538.125,135.201,9.875,538.125,145.401);
 link(51.375,528.125,120.001,63.125,528.125,125.301);
 link(67.125,606.875,124.551,62.875,606.875,125.231);
 link(25.625,600.125,128.541,19.875,600.125,130.441);
 link(99.375,588.375,123.94,108.125,588.375,128.581);
 link(40,600.5,128.541,40,607.75,132.121);
 // A covered return along the north ridge, with two open corner bays.
 links.push([[-35,-639],[-35,-632],[-14,-632],[-14,-621]]);
 hall(-35,638,-35,633,117.251,120.451,1);
 hall(-35,633,-35,631,120.451,120.451,1,-1,'re');
 hall(-34,632,-15,632,120.451,131.751,1);
 hall(-15,632,-13,632,131.751,131.751,1,-1,'le');
 hall(-14,631,-14,622,131.751,136.151,1);
 run(-14,622,-14,621,136.151,136.151,1);
 function portal(x,z){
  if(z< -593.45||z> -591.4)return -1;
  return sills.findIndex(([cx,r])=>Math.abs(x-cx)<=r-.36);
 }
 function nextLevel(x,z,level){
  return portal(x,z)>=0?z<=-592:level;
 }
 // A single lookup covers turns, shared edges and handrail clearances.
 const grid=new Map(),cell=v=>Math.floor(v/5),key=(x,n)=>x*512+n;
 for(const f of flights){
  for(let i=cell(f.west-.31);i<=cell(f.east+.31);i++)for(let j=cell(f.south-.31);j<=cell(f.north+.31);j++){
   const k=key(i,j);
   if(!grid.has(k))grid.set(k,[]);
   grid.get(k).push(f);
  }
 }
 function at(x,n){
  const list=grid.get(key(cell(x),cell(n)));
  if(list)for(const f of list)if(x>=f.west-1e-6&&x<=f.east+1e-6&&n>=f.south-1e-6&&n<=f.north+1e-6)return f;
  return null;
 }
 function indoors(x,z){
  const f=at(x,-z);
  if(!f?.sections)return false;
  const t=(x-f.x)*f.a+(-z-f.n)*f.b;
  return f.sections.some(([l,r,H])=>t>=l&&t<r&&H<=f.h+.001);
 }
 function stand(x,z,level){
  if(portal(x,z)>=0)return true;
  if(!level)return null;
  const f=at(x,-z);
  if(!f){
   // A roof beside a new stair room still has a walkable deck. Reserve
   // a shoulder's width outside the solid sides, leaving both portals free.
   const nearby=grid.get(key(cell(x),cell(-z)));
   if(nearby)for(const room of nearby){
    if(!room.sections)continue;
    const dx=x-room.x,dn=-z-room.n;
    const t=dx*room.a+dn*room.b,s=Math.abs(dn*room.a-dx*room.b);
    if(t>0&&t<room.length+(room.rails.includes('e')?.31:0)&&s<room.r+.31)return false;
   }
   return null;
  }
  const {a,b,r,rails}=f,side=a*(-z-f.n)-b*(x-f.x);
  if(rails.includes('e')&&a*(f.u-x)+b*(f.v+z)<.36)return false;
  return (!rails.includes('l')||side<=r-.49)&&(!rails.includes('r')||side>=.49-r);
 }
 function height(x,z,level,smooth=false){
  if(portal(x,z)>=0)return gallery;
  if(!level)return null;
  const f=at(x,-z);
  if(!f)return null;
  if(!f.steps)return f.y;
  const t=Math.max(0,Math.min(1,(f.a*(x-f.x)+f.b*(-z-f.n))/f.length));
  return f.y+(f.h-f.y)*(smooth?t:Math.round(t*f.steps)/f.steps);
 }
 function routeAt(x,z,level){
  if(level){
   const f=at(x,-z);
   if(f)return f.route;
  }
  return routes.findIndex(path=>{
   const [u,v]=level?path[path.length-1]:path[0];
   return Math.hypot(x-u,z-v)<(level?1.55:2.1);
  });
 }
 return {flights,cuts,routes,links,sills,indoors,stand,height,nextLevel,routeAt};
})();
// Shöl is measured in the exterior's PTL1 frame. The local northing is -worldZ.
// Keep paths, architecture and surface heights separate: a path guides the
// walker but never limits where they can go. Shared by server and browser.
const palacePlaza=(()=>{
 const base=47.897, floor=.016, r=.34;
 const solids=[], civic=[], colonnade=[];
 // [left,right,south,north,height] in metres. The masonry shell and its
 // projection (lantern bands, mouldings and door frames) share a footprint.
 const both=(l,h,a,b,y)=>{for(const s of [-1,1])solids.push(s>0?[l,h,a,b,y]:[-h,-l,a,b,y])};
 solids.push([-163,-16.50,333.8,338.2,5.94],[16.4,154,333.8,338.2,5.94],
  [-166.2,-161.8,343,413,6],[156.8,161.2,343,413,6],
  [-175.85,-148.15,327.5,346.5,10.72],[138.55,167.45,328.42,347.58,10.73],
  [-172.21,-155.79,384.91,407.69,11.7],
  [87.97,111.4,402.77,431.53,9.73],[111.57,140.03,405.17,438.53,16.24],
  [-3.47,3.47,355.35,356.65,3.56],[-11.0,-7.03,403.89,406.52,1.05],
  [-9.86,-8.16,404.85,405.55,6.52]);
 for(const x of [-11.46,-6.56])for(const n of [403.51,406.89])
  solids.push([x-.07,x+.07,n-.07,n+.07,.58]);
 both(3,17.52,325.55,346.45,5.53);
 both(18.85,45.55,332.28,332.76,2.49);
 // The bases, not the much narrower shafts, set the passage clearance.
 for(let i=0;i<7;i++)both(2.275,2.975,326.26+3.14*i,326.91+3.14*i,.75);
 // Real end walls between flights. No rails across the stair entrances.
 both(22.43,23.57,310,326,1.24);
 both(6.36,23.1,309.54,310.46,1.1);
 // Entry-side parapets end at the two outer corners of the approach apron.
 const rim=[[-162,-22.6,325.45,325.97,.99],[22.6,157,325.45,325.97,.99],
  [-162,-161.6,325.45,329,.99],[156.6,157,325.45,329,.99]];
 solids.push(...rim);
 const courts=[
  // wings, door return, centred entrance, rear arcade
  [-137.13,-114.87,357.92,395.13,-131.52,-120.48,386.45,-126,385,3,3],
  [-110.16,-50.84,378.92,409.16,-103.26,-57.74,400.48,-80.5,399.02,15,3.0525],
  [112.44,143.06,359.22,385.96,119.35,136.15,378.26,127.75,376.8,6,2.93]
 ];
 for(const [l,h,s,n,a,b,c,x,z,count,pitch] of courts){
  civic.push([l,a,s,c,4],[b,h,s,c,4],[l,h,c,n,8],
   [a,x-1.97,s,s+3.58,3.9],[x+1.97,b,s,s+3.58,3.9]);
  for(let i=0;i<count;i++){
   const px=x+pitch*(i-(count-1)/2);
   colonnade.push([px-.13,px+.13,z-.13,z+.13,4]);
  }
 }
 civic.push([38.24,45.76,347.16,356.84,3.4],[144.05,149.95,391.79,400.21,3.7]);
 const bins=new Map();
 for(const box of [...solids,...civic,...colonnade]){
  const [l,h,a,b]=box;
  for(let x=Math.floor((l-r-.1)/8);x<=Math.floor((h+r+.1)/8);x++)
   for(let n=Math.floor((a-r-.1)/8);n<=Math.floor((b+r+.1)/8);n++){
    const key=x+128*n;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(box);
   }
 }
 function obstructed(x,n,padding){
  const candidates=bins.get(Math.floor(x/8)+128*Math.floor(n/8));
  if(!candidates)return false;
  for(const [l,h,a,b] of candidates){
   const dx=Math.max(0,l-x,x-h),dn=Math.max(0,a-n,n-b);
   if(dx*dx+dn*dn<(r+padding)**2)return true;
  }
  return false;
 }
 // West flights follow the original PTL1 centrelines. The model's yellow
 // wall intersects steps 61–88 and solid switchback bases bury the upper
 // runs. The matching rendered cap above that masonry uses these risers.
 const west=[[-14,406,.09],[-109,444,26.54],[-86,470,45.22],[-130,502,59.4]];
 const flights=west.slice(1).map(([X,N,Y],i)=>{
  const [x,n,y]=west[i],length=Math.hypot(X-x,N-n);
  const start=i?4:0,end=length-4,dx=(X-x)/length,dn=(N-n)/length;
  const spans=i?[[start,y,end,Y]]:[[start,y,35,14.2],[35,14.2,53,19.05],[53,19.05,end,Y]];
  const steps=spans.map(([s,h,e,H])=>({s,h,e,H,count:Math.ceil((H-h)/.173)}));
  return {x,n,y,dx,dn,length,start,end,steps};
 });
 const westHeight=(x,n,smooth=false)=>{
  if(x> -12||n<403.5||n>505)return null;
  for(let k=1;k<west.length;k++){
   const [X,N,Y]=west[k];
   if((x-X)**2+(n-N)**2<=3.44**2&&(k!==3||n<=503.79||n<=504.15&&Math.abs(x-X)<1.46))return Y;
  }
  for(const f of flights){
   const a=x-f.x,b=n-f.n,s=a*f.dx+b*f.dn,c=Math.abs(a*f.dn-b*f.dx);
   if(c>1.46||s< (f.start?2.84:-.00001)||s>f.length-2.84)continue;
   if(s<f.start)return f.y;
   for(const q of f.steps)if(s<q.e){
    const u=(s-q.s)*q.count/(q.e-q.s);
    // A continuous grade across each change of pitch, level on the turns.
    const t=smooth?Math.min(q.count,u+Math.min(.5,u*.25)):1+Math.floor(u);
    return q.h+(q.H-q.h)*t/q.count;
   }
   return f.steps.at(-1).H;
  }
  return null;
 };
 function within(x,n,padding=0){
  if(n<310||n>411||x< -161.46||x>156.46)return false;
  if(n<325.45&&Math.abs(x)>22.1)return false;
  if(n<310.8&&Math.abs(x)>5.27)return false;
  if(obstructed(x,n,padding))return false;
  if(n>=402.7){
   // Non-axis-aligned bell mouths: allow merging from either side in front
   // of the first tread, never walk through the foot of either parapet.
   for(const [a,dx,dn,w,gap] of [[-4,.90328,.42906,3.48,1.88],[-14,-.928477,.371391,3.03,1.46]]){
    const s=(x-a)*dx+(n-406)*dn,side=Math.abs((x-a)*dn-(n-406)*dx);
    if(s>=-.37&&side<w&&(s>=0||side>gap))return false;
   }
  }
  return true;
 }
 function ground(x,n){
  const u=Math.abs(x);
  if(n<325.7&&u<23||n<346.27&&u<3)return .103;
  for(const [l,h,a,b] of courts)if(x>=l&&x<=h&&n>=a&&n<=b)return .28;
  if(n>=331.76&&n<=333.29&&u>=18.85&&u<=45.55)return .17;
  if(n>=403.66&&n<=406.74&&x>=-11.32&&x<=-6.71)return .17;
  if(n>=346.08&&n<=405.4&&Math.abs(x+4*Math.min(1,(n-346.08)/59.32))<3.98)return .108;
  if(n>=405.125&&n<=406.78&&Math.abs(x+4)<=2.3)return .098;
  // Existing narrow centre walkway and its supporting bed.
  if(n>=342&&n<=408&&Math.abs(x+2.85+11.3*(n-343.06)/64)<5.85)return .058;
  if(n>=346.2&&n<=404.9&&x>=-13.5&&x<=10.5)return .043;
  return floor;
 }
 return {base,floor,solids,rim,courts,colonnade,west,flights,westHeight,within,ground};
})();
// Shöl ground floors. x is east, n=-z is north, in island metres.
// Bases and court footprints come from the Red Hill exterior. Door cuts,
// interior partitions and placements of the PTL1 collections are interpretive.
const sholRooms=(()=>{
 const rooms=[],doors=[],walls=[],columns=[],props=[];
 const courtY=47.897+.298,detachedY=47.897+.075;
 function room(l,r,f,b,h=3.34,y=courtY){
  const a={id:rooms.length,l,r,f,b,h,y};rooms.push(a);return a;
 }
 // normal is positive X (side) or positive northing (front).
 function door(x,n,side=false,w=2.24,y=courtY,outer=true){
  doors.push({x,n,side,w,y,outer});
 }
 for(const [l,r,f,b,il,ir,back,c,span,offset,columnsEach] of [
  [-137.10,-114.9,357.95,395.13,-131.52,-120.48,386.45,-126,3,0,3],
  [-110.13,-50.87,378.96,409.13,-103.26,-57.74,400.48,-80.5,3.0525,0,9],
  [112.48,143.02,359.24,385.93,119.35,136.15,378.26,127.75,2.93,.5,4]
 ]){
  // Cross from each of the entrance lodges through the side galleries
  // directly into the main salon without walking back out into the court.
  const gateEnd=f+3.54;
  room(l,il,f,back);room(ir,r,f,back);
  room(il,c-1.97,f,gateEnd);room(c+1.97,ir,f,gateEnd);
  room(l,r,back,b,4.26);
  for(const s of [-1,1]){
   const side=s<0?il:ir;
   door(side, c===-126&&s===-1?372.18:(gateEnd+back)*.5,true,2.38);
   door(side, f+1.78,true,1.91,courtY,false);
   door((side+c+s*1.97)*.5,gateEnd,false,2.06);
   door(c+s*span*(columnsEach+offset-.5),back,false,2.05,courtY,false);
  }
  const center=c===-126?[-1.5]:c<0?[-13.737,-1.526,13.737]:[0];
  for(const dx of center)door(c+dx,back,false,2.22);
  for(let k=-columnsEach;k<=columnsEach-(offset?1:0);k++){
   const x=c+span*(k+offset);
   if(x<il||x>ir)columns.push([x,back-1.46]);
  }
 }
 room(38.24,45.76,347.16,356.84,3.08,detachedY);
 room(144.05,149.95,391.79,400.21,3.25,detachedY);
 door(38.24,352,true,2.37,detachedY);
 door(144.05,396,true,2.37,detachedY);
 // Lower guardrooms, three corner towers and the two ground-level
 // mint stores. The latter are built into the hill behind the court.
 const added=rooms.length,low=48.034;
 for(const s of [-1,1]){
  room(s<0?-17.43:3.07,s<0?-3.07:17.43,326,346,4.85,low);
  for(const v of [326,346])door(s*10.21,v,false,2.57,low);
 }
 room(-175.57,-148.42,327.8,346.25,4.54,low);
 room(138.81,167.17,328.7,347.31,4.55,low);
 room(-171.92,-156.07,385.18,407.4,4.67,low);
 door(-155.45,346.25,false,2.53,low);
 door(149.65,347.31,false,2.53,low);
 door(-156.07,396.2,true,2.49,low);
 room(88.22,111.12,403.01,431.28,4.42,low);
 room(111.84,139.76,405.42,438.25,4.65,low);
 door(99.67,403.01,false,2.62,low);
 door(125.8,405.42,false,2.62,low);
 // The three hillside lanes follow the actual slopes, separately from
 // the two main stairways. Each landing, turn and threshold has a fixed
 // datum. n increases towards the palace. No elevation is picked by zone.
 const hillside=rooms.length,roadWidth=1.29,lanes=[],pads=[],mountRoutes=new Map();
 const entries=[
  // west, east, south, north, doorway northing or easting, axis of approach
  [-143.16,-117.08,423.29,445.24,434.2,-1,0],
  [-151.2,-126.03,455.1,475.52,464.8,-1,0],
  [-146,-126.72,480.45,495.3,487.75,-1,0],
  [-50.18,-42.63,423.56,428.09,425.85,-1,0],
  [-61.37,-50.62,428.62,437.79,433.88,-1,0],
  [-42.71,-19.29,459.64,470.24,-31,0,1],
  [88.11,108.02,435.58,458.3,446.2,1,0],
  [130.48,152.31,482.57,501.16,141.4,0,1],
  [148.2,166.2,412.92,437.18,421.8,1,0]
 ];
 function branch(nodes,lead=[]){
  const path=lead.slice();
  let prev;
  for(const [x,n,y,id] of nodes){
   const a={x,n,y,open:[],path:[...path,[x,-n]]};
   pads.push(a);
   function link(b,c,entry=false){
    const dx=Math.sign(c.x-b.x),dn=Math.sign(c.n-b.n);
    const len=Math.hypot(c.x-b.x,c.n-b.n)-roadWidth*(entry?1:2);
    const steps=Math.max(1,Math.ceil((c.y-b.y)/.177));
    const X=b.x+dx*roadWidth,N=b.n+dn*roadWidth;
    lanes.push({x:X,n:N,y:b.y,h:c.y-b.y,dx,dn,len,steps,path:b.path,entry});
    b.open.push(dx+2*dn);
    if(!entry)c.open.push(-dx-2*dn);
   }
   if(prev)link(prev,a);
   else a.open.push(-2);
   prev=a;path.push([x,-n]);
   if(id==null)continue;
   const [l,r,f,b,axis,dx,dn]=entries[id-hillside];
   const X=dx?(dx>0?l:r):axis,N=dn?f:axis;
   room(l,r,f,b,Math.min(4.42,(id===27?61.5:id===28?66.3:200)-y-.49),y);
   door(X,N,!!dx,2.43,y);
   link(a,{x:X,n:N,y},true);
   mountRoutes.set(id,[...path,[X,-N],[X+dx*2.09,-N-dn*2.09]]);
  }
 }
 branch([[-114.65,410.68,47.96],[-114.65,434.2,62.05,24],[-114.65,451,71.83],
  [-121.65,451,72.15],[-121.65,464.8,79.08,25],[-121.65,487.75,92.36,26]]);
 branch([[-9,410.68,47.96],[-9,420.65,53.17],[-38,420.65,54.32],
  [-38,425.85,56.26,27],[-38,433.88,60.15,28],[-38,456.6,74.04],[-31,456.6,75.05,29]],
  [[-12.15,-402.12],[-12.15,-409.04],[-9,-409.04]]);
 branch([[83.6,410.68,47.96],[83.6,446.2,69.08,30],[83.6,469,81.8],
  [141.4,469,86.45],[141.4,479.86,91.08,31]]);
 // Northeast watchtower. Its elevated plinth starts 1.4 m above the
 // street. Run up the gap between the tower and the east mint store.
 branch([[144.33,410.68,47.96],[144.33,421.8,49.56,32]]);
 const destinations=[
  ['比喜宅','比喜宅','Bishi Residence','ビシ邸','비시 저택'],
  ['龙夏宅','龍夏宅','Lungshar Residence','ルンシャル邸','룽샤 저택'],
  ['雪奇惹西门房','雪奇惹西門房','West gate lodge','西門番所','서문 초소'],
  ['雪奇惹东门房','雪奇惹東門房','East gate lodge','東門番所','동문 초소'],
  ['西院白楼','西院白樓','West White Hall','西院・白い館','서원 백루'],
  ['雪城办事处','雪城辦事處','Shöl Office','ショル役所','쉘 행정실'],
  ['西院经库','西院經庫','West Repository','西院経蔵','서원 경장'],
  ['西院刻版房','西院刻版房','West carving room','西院彫版室','서원 판각실'],
  ['西院印经房','西院印經房','West press','西院印刷室','서원 인경실'],
  ['西院黄楼','西院黃樓','West Yellow Hall','西院・黄色い館','서원 황루'],
  ['东印经院','東印經院','East Printing House','東印経院','동 인경원'],
  ['东院住室','東院住室','East lodging','東院住室','동원 거처'],
  ['东院西门房','東院西門房','East court · West lodge','東院の西門房','동원 서문방'],
  ['东院东门房','東院東門房','East court · East lodge','東院の東門房','동원 동문방'],
  ['东院黄楼','東院黃樓','East Yellow Hall','東院・黄色い館','동원 황루'],
  ['羌仓','羌倉','Chang Storehouse','チャン醸造所','창 양조장'],
  ['东院客舍','東院客舍','East guesthouse','東院客舎','동원 객사'],
  ['南门西楼','南門西樓','South gate · West','南門西棟','남문 서관'],
  ['南门东楼','南門東樓','South gate · East','南門東棟','남문 동관'],
  ['西南角楼','西南角樓','Southwest tower','南西隅櫓','남서쪽 탑'],
  ['东南角楼','東南角樓','Southeast tower','南東隅櫓','남동쪽 탑'],
  ['西北角楼','西北角樓','Northwest tower','北西隅櫓','북서쪽 탑'],
  ['造币厂西库','造幣廠西庫','Mint · West store','造幣所西倉庫','조폐소 서고'],
  ['造币厂东库','造幣廠東庫','Mint · East store','造幣所東倉庫','조폐소 동고'],
  ['西印经院','西印經院','West Printing House','西印経院','서 인경원'],
  ['西印经楼','西印經樓','Printing Hall','印経楼','인경루'],
  ['西坡藏经殿','西坡藏經殿','Hillside Repository','西斜面経蔵','서쪽 경전각'],
  ['黄房前厅','黃房前廳','Yellow House · Antechamber','黄色い館・前室','황루 앞방'],
  ['黄房正厅','黃房正廳','Yellow House · Main hall','黄色い館・広間','황루 정청'],
  ['山腰黄房','山腰黃房','Upper Yellow House','山腹の黄色い館','산중턱 황루'],
  ['五座院','五座院','Five Courtyards','五座院','오좌원'],
  ['堪苏宅','堪蘇宅','Kansu Residence','カンス邸','칸수 저택'],
  ['东北角楼','東北角樓','Northeast tower','北東隅櫓','북동쪽 탑']
 ].map((names,id)=>({id,names}));
 for(const a of rooms){
  const {l,r,f,b}=a;
  for(const [side,at,from,to,sgn]of[[true,l,f,b,1],[true,r,f,b,-1],[false,f,l,r,1],[false,b,l,r,-1]]){
   const gates=doors.filter(q=>q.side===side&&Math.abs((side?q.x:q.n)-at)<.02)
    .map(q=>[side?q.n:q.x,q.w]).filter(([k])=>k>from&&k<to).sort((u,v)=>u[0]-v[0]);
   // Register only solid segments and their lintels, not the whole shell.
   const add=(start,end,bottom=0)=>{
    if(end-start<.001)return;
    const u=at+sgn*.12,v=(start+end)/2,dim=(end-start)/2;
    walls.push({i:a.id,x:side?u:v,n:side?v:u,hx:side?.12:dim,hn:side?dim:.12,side,sgn,bottom});
   };
   let h=from;
   for(const [k,w] of gates){add(h,k-w/2);add(k-w/2,k+w/2,2.83);h=k+w/2}
   add(h,to);
  }
 }
 // PTL1 scene, selected mesh groups (zero-based), centre in world X and N,
 // quarter turns, scales, and optional local x/z anchor.
 function set(scene,groups,x,n,q,sx,sy=sx,sz=sx,ax=0,az=0){
  props.push({scene,groups,x,n,q,sx,sy,sz,ax,az});
 }
 // Western domestic court, fittings from the old residential studies.
 set(33,[1,3],-134.05,367,1,.95,.95,.65);
 set(47,[1,2,3],-133.53,377,1,.95,.96,.60);
 set(48,[1,2],-117.87,367,-1,.91,.77,.56);
 set(50,[11],-118.15,378,-1,1,.95,.84,0,-7.50);
 set(46,[1,2,3],-126,390.85,0,1,.94,.73);
 // Western office and printing stores, open aisles between activity areas.
 set(32,[1,2,3],-106.09,388.9,1,.87,.89,.65);
 set(40,[4],-51.93,389.8,-1,.68,.81,.61,0,-8.96);
 set(41,[3,4],-98,404.9,0,.9,1,.92);
 set(45,null,-80.5,404.95,0,1,1,.91);
 set(46,[1,2,3],-63.1,404.8,0,1,1,.69);
 set(51,[4],-92.9,380,1,.85,.76,.89,-14.54,0);
 set(51,[5],-68.1,380,-1,.85,.76,.89,14.54,0);
 // Eastern printing court and living quarters.
 set(31,[2],115.28,369,1,.84,.83,.68,0,-5.4);
 set(48,[1,2],139.68,369,-1,.89,.77,.69);
 set(50,[11],122.6,360.49,2,.79,.95,.35,0,-7.5);
 set(50,[17],132.9,360.49,2,.64,.95,.35,-6.5,-7.5);
 set(51,[6],127.75,384.37,0,.96,.80,.75,0,-8.52);
 set(51,[8],127.75,381.94,0,1.1,.91,.40,0,1.55);
 // Freestanding houses along the ground-level thoroughfare.
 set(44,[5,6,8],42,352,-1,.87,.85,.79);
 set(50,[23],147,396,-1,1,.94,.94,6.5,-7.5);
 // Keep the visitor's line from front to rear clear in both gatehouses.
 set(40,[4],-16.15,336,1,.60,.93,.85,0,-9.05);
 set(40,[4],16.15,336,-1,.60,.93,.85,0,-9.05);
 set(47,[1,2,3],-164.53,335,0,1.12,1,1);
 set(46,[1,2,3],159.67,337,0,1.02,1,1);
 set(32,[1,2,3],-166.17,397,1,1.16,1,1);
 set(41,[3,4],99.5,425,0,1.3,1.2,1.24);
 set(41,[3],89.84,414,1,1.18,1.14,1,0,-2.74);
 set(41,[3,4],125.9,431,0,1.25,1.2,1.25);
 set(32,[1,2],134.2,416,-1,1.27,1.13,.96);
 set(32,[1,2],117.55,416,1,1.27,1.13,.96);
 // 1/6 m bins merged from the projected triangles of the fittings.
 // Each record contains west, south, east, north and top height.
 const furnishing=[[-134.83,364.67,-134.17,366.17,1.12],[-136.17,365.33,-135.67,365.5,1.82],[-136.17,365.5,-136,369,1.82],[-135.83,365.5,-135.67,369,1.82],[-135,367.67,-134.33,369.67,0.67],[-136.33,369,-135.67,370.5,1.82],[-135.67,372.83,-135,375.17,1.68],[-133.33,372.83,-132.67,373.17,1.06],[-134,373.17,-132.67,374.5,1.32],[-133.33,374.5,-132.67,374.67,1.18],[-135.33,375.83,-135,377.33,2.1],[-135.33,377.5,-135,378.17,1.02],[-135.67,378.83,-135,381.17,1.87],[-133.33,379.5,-132.83,380,1.04],[-134,379.67,-133.5,380,0.92],[-134,380,-132.83,380.5,1.04],[-134,380.5,-133.5,381,0.92],[-133.33,380.5,-132.83,380.83,1.04],[-119.17,363.33,-116.67,364.67,0.79],[-116.33,363.83,-115.83,365,2.35],[-116.83,365.5,-115.83,365.67,2.5],[-116.83,365.67,-115.67,369.17,2.61],[-116.83,369.17,-115.83,369.33,2.5],[-116.33,369.5,-115.83,370.67,2.35],[-116.83,375.33,-116.33,376.67,2.42],[-118.33,376.67,-117.67,377.33,1.02],[-118.33,377.33,-116.83,378.67,1.02],[-118.33,378.67,-117.67,379.33,0.85],[-118.83,379.5,-116.33,379.67,0.78],[-118.83,379.67,-116.17,380.67,2],[-117,380.67,-116.17,380.83,1.95],[-117,380.83,-116.33,381,0.78],[-131.83,387.67,-130.67,389.5,2.58],[-121.33,387.67,-120.17,389.5,2.58],[-128.17,389.67,-123.83,391.83,1.75],[-131.83,389.83,-130.67,391.67,2.58],[-121.33,389.83,-120.17,391.67,2.58],[-131.83,392,-130.67,393.83,2.58],[-121.33,392,-120.17,393.83,2.58],[-131,394,-121,394.17,2.18],[-131.5,394.17,-120.5,394.33,3.32],[-131.5,394.33,-131.33,394.5,3.32],[-120.67,394.33,-120.5,394.5,3.32],[-131.5,394.5,-120.5,394.67,3.32],[-108.83,384.17,-108.33,384.5,2.71],[-108.83,384.5,-108.17,384.67,1.85],[-106.67,384.5,-105.83,386.33,0.52],[-104.83,384.5,-104.17,386.33,0.52],[-108.83,384.67,-108.33,384.83,2.71],[-108.83,384.83,-108.17,385.17,1.85],[-108.83,385.17,-108.33,385.33,2.71],[-108.83,385.33,-108.17,385.67,1.85],[-108.83,385.67,-108.33,385.83,2.71],[-108.83,385.83,-108.17,386,1.85],[-108.83,386,-108.33,386.17,2.71],[-108.83,386.17,-108.17,386.5,1.85],[-108.83,386.5,-108.33,386.67,2.71],[-108,387.17,-107.17,387.83,0.61],[-108.67,387.83,-107.17,390,0.98],[-106.17,387.83,-105.33,390,1.51],[-108,390,-107.17,390.67,0.84],[-108.83,391,-108.33,391.33,2.71],[-108.83,391.33,-108.17,391.5,1.85],[-108.83,391.5,-108.33,391.67,2.71],[-108.83,391.67,-108.17,392,2.71],[-108.83,392,-108.33,392.17,2.71],[-108.83,392.17,-108.17,392.5,1.85],[-107.33,392.17,-106.83,392.83,0.75],[-106.67,392.17,-106.17,392.83,0.75],[-106,392.17,-105.33,392.83,0.75],[-105.17,392.17,-104.67,392.83,0.75],[-104.5,392.17,-104,392.83,0.75],[-108.83,392.5,-108.33,392.67,2.71],[-108.83,392.67,-108.17,392.83,1.85],[-108.83,392.83,-108.33,393.17,2.71],[-107,392.83,-106.5,393.5,0.75],[-106.33,392.83,-105,393.5,0.75],[-104.83,392.83,-104.33,393.5,0.75],[-108.83,393.17,-108.17,393.33,1.85],[-108.83,393.33,-108.33,393.67,2.71],[-52.17,380.5,-51.5,389,2.63],[-52,389,-51.5,390.5,2.29],[-52.17,390.5,-51.5,399.17,2.63],[-99.5,404,-96.5,405.33,1.84],[-102.5,406.5,-101.17,406.67,1.41],[-94.83,406.5,-93.5,406.67,1.41],[-102.67,406.67,-101.17,406.83,1.41],[-94.83,406.67,-93.33,406.83,1.41],[-102.83,406.83,-101,408,1.63],[-95,406.83,-93.17,408,1.63],[-100,407.17,-96,408.33,0.67],[-102.67,408,-101,408.17,1.41],[-95,408,-93.33,408.17,1.41],[-102.5,408.17,-101.17,408.33,1.41],[-94.83,408.17,-93.5,408.33,1.41],[-84.83,404.33,-82.67,405.5,1.85],[-81.33,404.33,-79.67,405.5,2.32],[-78.33,404.33,-76.17,405.5,1.85],[-84.83,407.67,-82.33,408.83,2.98],[-78.67,407.67,-76.17,408.83,2.98],[-81.5,408.5,-79.5,408.67,3.15],[-81.67,408.67,-79.33,408.83,3.26],[-69,401.83,-67.83,403.5,2.74],[-58.5,401.83,-57.17,403.5,2.74],[-65.33,403.67,-61,405.83,1.86],[-69,403.83,-67.83,405.67,2.74],[-58.5,403.83,-57.17,405.67,2.74],[-69,405.83,-67.83,407.67,2.74],[-58.5,405.83,-57.17,407.67,2.74],[-68.17,407.83,-58,408,3.4],[-68.67,408,-57.5,408.33,3.53],[-100.67,379.5,-85.17,380.5,2.84],[-75.83,379.5,-60.33,380.5,2.84],[113.83,363.17,114.67,367.83,2.64],[115.83,363.67,116.67,364.5,1.85],[115.83,364.5,116.83,364.67,1.8],[115.83,364.67,116.67,364.83,1.85],[115.83,364.83,116.83,365.33,1.8],[115.83,365.33,116.67,365.83,1.85],[115.83,365.83,116.83,366,1.8],[115.83,366,116.67,366.67,1.85],[115.83,366.67,116.83,367.17,1.8],[115.83,367.17,116.67,367.5,1.85],[113.83,368,114.67,370,2.11],[113.83,370.17,114.67,374.83,2.64],[115.83,370.5,116.67,371.33,1.85],[115.83,371.33,116.83,371.5,1.8],[115.83,371.5,116.67,372.17,1.85],[115.83,372.17,116.83,372.33,1.8],[115.83,372.33,116.67,372.67,1.85],[115.83,372.67,116.83,373.17,1.8],[115.83,373.17,116.67,373.33,1.85],[115.83,373.33,116.83,373.5,1.8],[115.83,373.5,116.67,373.83,1.8],[115.83,373.83,116.83,374,1.8],[115.83,374,116.67,374.33,1.85],[138.17,365.5,141.17,366.67,0.79],[141.5,365.83,142,367.17,2.35],[141.5,367.5,142.17,367.67,0.79],[141,367.67,142.33,371.17,2.61],[141,371.17,142.17,371.33,2.5],[141.5,371.33,142,372.67,2.35],[120.5,359.67,121.5,360,2.42],[123.67,359.67,125,360,2],[122.17,359.83,123,360.17,0.39],[123.83,360,124.83,360.17,0.92],[121.5,360.17,123.67,360.67,1.02],[123.83,360.17,124.67,360.83,0.79],[134,359.67,135,360,2.42],[132.5,359.83,133.33,360.17,0.39],[130.83,360,131.67,360.83,0.79],[132.33,360.17,133.5,360.67,1],[117.33,383.33,138.17,385.17,3.37],[115,385.17,140.5,385.33,3.31],[115.5,380,116.5,380.33,0.21],[119,380,120,380.33,0.21],[122.67,380,123.67,380.33,0.21],[130.33,380,131.33,380.33,0.21],[133.83,380,134.83,380.33,0.21],[137.5,380,138.5,380.33,0.21],[115.5,380.33,118,381,0.75],[119,380.33,121.67,381,0.75],[122.67,380.33,125.17,381,0.75],[130.33,380.33,132.83,381,0.75],[133.83,380.33,136.5,381,0.75],[137.5,380.33,140,381,0.75],[115.5,381.5,116.5,381.83,0.21],[119,381.5,120,381.83,0.21],[122.67,381.5,123.67,381.83,0.21],[130.33,381.5,131.33,381.83,0.21],[133.83,381.5,134.83,381.83,0.21],[137.5,381.5,138.5,381.83,0.21],[115.5,381.83,118,382.33,0.75],[119,381.83,121.67,382.33,0.75],[122.67,381.83,125.17,382.33,0.75],[130.33,381.83,132.83,382.33,0.75],[133.83,381.83,136.5,382.33,0.75],[137.5,381.83,140,382.33,0.75],[115.5,382.83,116.5,383.33,0.21],[119,382.83,120,383.33,0.21],[122.67,382.83,123.67,383.33,0.21],[130.33,382.83,131.33,383.33,0.21],[133.83,382.83,134.83,383.33,0.21],[137.5,382.83,138.5,383.33,0.21],[115.5,383.33,118,383.83,0.75],[119,383.33,121.67,383.83,0.75],[122.67,383.33,125.17,383.83,0.75],[130.33,383.33,132.83,383.83,0.75],[133.83,383.33,136.5,383.83,0.75],[137.5,383.33,140,383.83,0.75],[44.17,347.67,44.5,347.83,1.51],[41.17,347.83,41.83,348,0.65],[42,347.83,42.33,348,0.53],[42.67,347.83,43,348,0.32],[43.33,347.83,43.67,348,0.49],[44.17,347.83,45,351.17,2.28],[41.17,348,43.83,348.5,0.77],[41.17,348.5,41.83,348.67,0.65],[42,348.5,42.33,348.67,0.53],[43.33,348.5,43.67,348.67,0.49],[41.17,348.67,43.17,348.83,0.82],[43.33,348.67,43.83,348.83,0.5],[41.17,348.83,43.83,349.33,0.82],[41.33,349.33,41.83,349.5,0.66],[42,349.33,42.5,349.5,0.6],[43.5,352.83,45,353.33,2.56],[43,353.33,45,354,2.56],[43.5,354,45,354.83,2.56],[43,354.83,45,355.5,2.56],[43.5,355.5,45,356,2.56],[43.5,356,44.83,356.17,0.72],[148.5,392.83,149.17,394.17,2.4],[146.67,395,147.5,395.33,1.01],[146.67,395.33,148.33,396.67,1.01],[146.67,396.67,147.5,397,0.66],[146.17,398,148.33,399.17,0.78],[-16.5,327.67,-15.83,335.17,3.02],[-16.67,335.17,-15.83,335.33,3.02],[-16.67,335.33,-16.5,336.67,2.63],[-16.33,335.33,-16,336.67,2.63],[-16.67,336.67,-15.83,336.83,3.02],[-16.5,336.83,-15.83,344.33,3.02],[15.83,327.67,16.5,335.17,3.02],[15.83,335.17,16.67,335.33,3.02],[16,335.33,16.33,336.67,2.63],[16.5,335.33,16.67,336.67,2.63],[15.83,336.67,16.67,336.83,3.02],[15.83,336.83,16.5,344.33,3.02],[-169.33,333.5,-167.33,334.67,1.38],[-161.5,333.83,-160,334.67,1.08],[-169,334.83,-167.5,335.67,0.32],[-161.33,334.83,-160,335,0.91],[-161.33,335,-159.83,335.67,0.96],[-169.5,337.5,-166.67,338.33,1.75],[-165.83,337.5,-164.17,338,2.18],[-164,337.5,-163.17,338,1.06],[-162.33,337.5,-159.67,338.33,1.92],[153.67,332.67,154.83,335.17,2.74],[164.5,332.67,165.67,335.17,2.74],[157.5,335.5,161.83,338.5,1.86],[153.67,335.67,154.83,338.17,2.74],[164.5,335.67,165.67,338.17,2.74],[153.67,338.67,154.83,341.17,2.74],[164.5,338.67,165.67,341.17,2.74],[154.67,341.33,164.83,341.5,1.77],[154.5,341.5,164.83,341.67,3.4],[154,341.67,165.33,341.83,3.53],[154,341.83,154.17,342,3.53],[165.17,341.83,165.33,342,3.53],[154,342,165.33,342.17,3.53],[-170.5,390.83,-169.5,394.17,3.04],[-167,391.17,-165.83,393.67,0.58],[-164.17,391.17,-163.17,393.67,0.58],[-169,394.83,-167.83,395.67,0.7],[-166.17,395.5,-165.17,398.5,1.7],[-170,395.67,-167.83,398.33,1.1],[-169,398.33,-167.83,399.17,0.94],[-170.5,399.83,-169.5,403.17,3.04],[-168.17,401.33,-167.33,402.17,0.84],[-167,401.33,-166.17,402.17,0.84],[-165.83,401.33,-165.17,401.5,0.5],[-164.83,401.33,-164,402.17,0.84],[-163.67,401.33,-163,401.5,0.5],[-166,401.5,-165.17,402.17,0.84],[-163.67,401.5,-162.83,402.17,0.84],[-168,402.17,-163,402.33,0.76],[-167.67,402.33,-166.83,403,0.84],[-166.5,402.33,-165.67,403,0.84],[-165.33,402.33,-164.5,403,0.84],[-164.33,402.33,-163.5,403,0.84],[-167.5,403,-166.83,403.17,0.5],[-166.33,403,-165.83,403.17,0.5],[-165.33,403,-164.67,403.17,0.5],[-164.17,403,-163.5,403.17,0.5],[97.33,423.67,101.67,425.67,2.21],[93.17,427.17,94.67,427.33,1.61],[104.33,427.17,105.83,427.33,1.61],[92.83,427.33,95,427.5,1.69],[104,427.33,106.17,427.5,1.69],[92.67,427.5,95,427.67,1.69],[104,427.5,106.33,427.67,1.69],[92.67,427.67,95.17,427.83,1.69],[103.83,427.67,106.33,427.83,1.69],[92.5,427.83,95.17,428.83,1.9],[103.83,427.83,106.5,428.83,1.9],[96.67,428,102.33,429.5,0.8],[92.67,428.83,95.17,429.17,1.9],[103.83,428.83,106.33,429.17,1.9],[92.67,429.17,95,429.33,1.69],[104,429.17,106.33,429.33,1.69],[92.83,429.33,95,429.5,1.69],[104,429.33,106.17,429.5,1.69],[93.17,429.5,94.67,429.67,1.61],[104.33,429.5,105.83,429.67,1.61],[89.33,407.67,90.33,407.83,1.53],[89,407.83,90.67,408,1.61],[88.83,408,90.83,409.67,1.85],[89,409.67,90.67,409.83,1.61],[89.17,409.83,90.5,410,1.61],[89.17,418,90.5,418.17,1.61],[89,418.17,90.67,418.33,1.61],[88.83,418.33,90.83,420,1.85],[89,420,90.67,420.17,1.61],[89.33,420.17,90.33,420.33,1.53],[123.83,429.67,128,431.67,2.21],[119.83,433.17,121.17,433.33,1.61],[130.67,433.17,132,433.33,1.61],[119.5,433.33,121.5,433.5,1.69],[130.33,433.33,132.33,433.5,1.69],[119.33,433.5,121.67,434,1.9],[130.17,433.5,132.5,434,1.9],[119.17,434,121.67,435,1.9],[123.17,434,128.67,435.5,0.8],[130,434,132.5,435,1.9],[119.33,435,121.67,435.33,1.69],[130.17,435,132.5,435.33,1.69],[119.5,435.33,121.5,435.5,1.69],[130.33,435.33,132.33,435.5,1.69],[119.83,435.5,121.17,435.67,1.61],[130.67,435.5,132,435.67,1.61],[137.5,409.17,138.33,412.83,3.44],[135.83,413.5,136.83,414.5,1.06],[135.83,414.5,137.83,417.5,1.25],[135.83,417.5,136.83,418.5,0.79],[137.5,419.17,138.33,422.83,3.44],[113.5,409.17,114.33,412.83,3.44],[114.83,413.5,116,414.5,0.79],[113.83,414.5,116,417.5,1.25],[114.83,417.5,116,418.5,1.06],[113.5,419.17,114.33,422.83,3.44]]; // baked
 // Re-use measured mounts, rotating each matching collision footprint
 // together with the actual mesh. The tower entrances face south.
 const baked=furnishing.slice();
 function arrange(sourceX,x,n,turn=0,move=false){
  const p=props.find(p=>p.x===sourceX);
  const cells=baked.filter(([l,f,r,b])=>{
   const u=(l+r)/2,v=(f+b)/2;
   if(sourceX===-164.53)return u< -148&&v<347;
   if(sourceX===159.67)return u>138&&v<348;
   if(sourceX===-134.05)return u< -131&&v>=364&&v<371;
   if(sourceX===-80.5)return u> -85&&u< -76&&v>404;
   if(sourceX===-118.15)return u> -120&&u< -115&&v>375&&v<382;
   if(sourceX===42)return u>38&&u<46&&v<357;
   if(sourceX===134.2)return u>134&&u<139&&v>409&&v<423;
   if(sourceX===-98)return u> -103&&u< -93&&v>403&&v<409;
   return false;
  });
  for(const cell of cells){
   const [l,f,r,b,h]=cell,u=(l+r)/2-p.x,v=(f+b)/2-p.n;
   const X=x+[u,-v,-u,v][turn],N=n+[v,u,-v,-u][turn];
   const w=(turn%2?b-f:r-l)/2,d=(turn%2?r-l:b-f)/2;
   const rect=[X-w,N-d,X+w,N+d,h];
   if(move)cell.splice(0,5,...rect);else furnishing.push(rect);
  }
  const at={...p,x,n,q:p.q+turn};
  if(move)Object.assign(p,at);else props.push(at);
 }
 arrange(-164.53,-164.53,334,2,true);
 arrange(159.67,159.67,337,2,true);
 arrange(-134.05,-172,341);
 arrange(-118.15,-152.07,334);
 arrange(-80.5,146.25,335,2);
 arrange(-134.05,144.2,342);
 arrange(-118.15,-159.77,402);
 arrange(42,-160,390.95);
 arrange(134.2,104.65,414);
 arrange(-98,97,411.5,2);
 arrange(-80.5,125.8,416);
 arrange(-16.15,109.82,422,2);
 // Keep the walking lanes clear in front of each print block, case and shrine.
 arrange(134.2,-137.3,434,2);
 arrange(-98,-127.7,440.3);
 arrange(-80.5,-138.3,469.9);
 arrange(-118.15,-147,464.8,2);
 arrange(-118.15,-144,487.5,2);
 arrange(-134.05,-59.1,433.1);
 arrange(-80.5,-31,465.1);
 arrange(-98,99,453.1);
 arrange(134.2,103.3,445.1);
 arrange(-80.5,141.4,496.2);
 arrange(42,134.1,489.2,2);
 // Interpretive mezzanines inside the existing hall and tower envelopes.
 // Only the stairway changes the active walking surface. Its two sides
 // stay closed on both floors and the upper landing bridges the stair.
 const lofts=[
  [4,-116.49,388.18,393.12,52.08,21,.95,55.25],
  [9,-73,402.21,407.12,52.08,21,1.05,55.25],
  [14,141.73,379.84,384.03,52.08,20,.84,55.25],
  [17,-5.55,329.6,337.62,53.62,30,1.05,57.27],
  [18,5.55,329.6,337.62,53.62,30,1.05,57.27],
  // One gallery at the top row of windows. Keep the lower row open to
  // the tall room below. The slopes avoid the ground-floor displays.
  [19,-157.35,331.20,342.22,55,38,1.02,58.49],
  [20,152.40,332.80,343.82,55,38,.86,58.49],
  [21,-161.34,390.18,402.18,55.98,44,.92,59.47]
 ].map(([id,x,start,end,y,steps,half,top])=>{
  const a=rooms[id]; a.h=y-a.y-.16;
  return {id,x,start,end,y,steps,half,top};
 });
 // Each work area has a body, a usable front edge and one clear position
 // in front of the object. The same points serve touch, keyboard and path QA.
 const facilities=[],upperProps=new Map();
 const dimensions={
  tea:[1.72,.84,1.42],rest:[2.16,1.06,1.03],lamps:[1.46,.40,1.00],
  records:[1.76,.86,1.20],watch:[1.44,.74,1.22],read:[1.58,.75,1.03],
  archive:[2.08,.60,2.16],carve:[1.84,.82,1.09],print:[1.94,.86,1.08],
  dry:[2.35,.84,2.12],brew:[2.10,1.07,1.44],mill:[1.31,1.15,1.15],
  mint:[1.97,.91,1.78],weigh:[1.78,.94,1.69],drum:[1.59,.89,1.96]
 };
 // Clockwise quarter turns in X/Z, starting with the work side to the south.
 function fit(id,kind,x,n,q=0,upper=false,scale=1){
  const [width,depth,height]=dimensions[kind];
  const w=width*scale,d=depth*scale,h=height*scale;
  const hx=(q%2?d:w)/2,hz=(q%2?w:d)/2;
  const reach=d*.5+(id===7||id===8?.46:.70),ux=x+reach*[0,1,0,-1][q],uz=-n+reach*[1,0,-1,0][q];
  const y=upper?lofts.find(a=>a.id===id).y:rooms[id].y;
  const a={id,kind,x,y,z:-n,q,upper,ux,uz,w,d,h,hx,hz,scale};
  facilities.push(a);
  if(upper){
   if(!upperProps.has(id))upperProps.set(id,[]);
   upperProps.get(id).push(a);
  }else furnishing.push([x-hx,n-hz,x+hx,n+hz,h]);
 }
 // Court residences, printing rooms and the brewery.
 fit(0,'tea',-134.55,362,2);fit(0,'rest',-134.5,384.10);
 fit(1,'rest',-117.6,383.6);fit(1,'tea',-117.4,370.65,3);
 for(const {l,r,f,id} of rooms.slice(2,4))fit(id,'lamps',(l+r)/2,f+.49,2);
 fit(4,'read',-133.75,392.62);fit(4,'tea',-134.84,389.38,1);
 fit(5,'records',-106.4,396.92);fit(5,'archive',-106.2,381.28,2);
 fit(6,'archive',-54.2,385.3,1);fit(6,'read',-54.34,397.88);
 fit(7,'carve',-98,381.03,2,false,.82);fit(7,'carve',-87.87,381.03,2,false,.82);
 fit(8,'print',-63.56,381.04,2,false,.81);fit(8,'print',-73.12,381.04,2,false,.81);
 fit(9,'records',-88.52,405.04);fit(9,'tea',-104.8,404.85,1);fit(9,'read',-70.87,405.95,1);
 fit(10,'print',117.76,368.40,0,false,.83);fit(10,'dry',116.8,376.15);
 fit(11,'rest',139.67,375.48);fit(11,'tea',139.5,361.57,2);
 fit(12,'watch',124.92,361.51,3,false,.66);fit(13,'watch',130.49,361.99,1,false,.58);
 fit(14,'read',113.62,382.95,1,false,.80);
 fit(15,'brew',41.12,355.18);fit(15,'mill',39.72,349.15,2);
 fit(16,'rest',146.48,393.35,2);
 // Checkpoints and watch towers. Two separate working lines in the mint.
 fit(17,'watch',-13.64,331.52,1);fit(18,'watch',13.64,331.52,3);
 fit(17,'records',-13.64,341.5,1);fit(18,'tea',13.64,341.5,3);
 fit(19,'drum',-153.22,341.85,3);fit(19,'watch',-164.56,342.16);
 fit(20,'drum',146.41,341.99,1);fit(20,'watch',158.7,344.55);
 fit(21,'drum',-168.29,405.40,0);fit(21,'watch',-164.95,388.7,2);
 fit(22,'weigh',96.47,417.65,1);fit(22,'mint',102.69,421.4,3);fit(22,'records',94.02,406.49,2);
 fit(23,'mint',120.2,412.8,1);fit(23,'weigh',131.63,412.76,3);
 fit(23,'mint',120.2,419.76,3);fit(23,'records',131.63,419.72,3);
 // The hillside workrooms have separate engraving, inking, drying and storage bays.
 fit(24,'print',-123.12,429.51,1);fit(24,'carve',-129.45,429.51,1);
 fit(24,'print',-123.12,437.75,1);fit(24,'dry',-138.72,440.74);
 fit(25,'dry',-134.05,459.72,1);fit(25,'dry',-134.05,464.79,1);
 fit(25,'print',-142.96,460.57,1);fit(25,'print',-142.96,466.95,1);
 fit(26,'archive',-136.66,484.29,1);fit(26,'archive',-136.66,491.54,1);
 fit(26,'read',-131.11,490.1,3);fit(26,'read',-131.11,485.94,3);
 fit(27,'tea',-48.12,425.88,1);
 fit(28,'records',-55.16,435.88);fit(28,'tea',-55.16,430.47,2);
 fit(29,'rest',-38.65,466.4,1);fit(29,'tea',-23.18,466.4,3);
 fit(30,'records',94.27,449.33,1);fit(30,'archive',94.27,441.28,1);
 fit(30,'tea',99.83,440.51,3);
 fit(31,'tea',145.6,488.78,3);fit(31,'rest',148.57,489.14,3);
 fit(31,'records',135.2,496.36,1);
 fit(32,'watch',153.28,426.85,1);fit(32,'drum',160.48,426.85,3);
 fit(32,'archive',155.21,434.48);fit(32,'tea',161.67,415.95,2);
 // Work tables upstairs remain clear of the full stair landing and perimeter.
 fit(4,'read',-130.33,389,2,true);fit(9,'read',-93.55,402.97,2,true);
 fit(9,'read',-86.22,402.97,2,true);fit(9,'read',-64.37,402.97,2,true);
 fit(14,'read',124.03,380.75,2,true);fit(14,'read',131.47,380.75,2,true);
 fit(17,'watch',-12.32,332.6,1,true);fit(18,'watch',12.32,332.6,3,true);
 fit(19,'drum',-166.05,336.57,1,true);fit(20,'drum',161.34,336.57,3,true);
 fit(21,'drum',-167.2,395.27,1,true);
 // Index each mobile-size portion of an interior independently. Also used by
 // the optional guide, where a route can probe thousands of short segments.
 const {abs,max,min,hypot}=Math;
 const bins=new Map(),cell=(x,n)=>Math.floor(x/4)+128*Math.floor(n/4);
 for(const rect of furnishing){
  const [l,f,r,b]=rect;
  for(let i=Math.floor((l-.34)/4);i<=Math.floor((r+.34)/4);i++)
   for(let j=Math.floor((f-.34)/4);j<=Math.floor((b+.34)/4);j++){
    const k=i+128*j;
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(rect);
   }
 }
 function loftAt(x,z){
  if(z> -326||z< -409.14)return;
  return lofts.find(t=>{const a=rooms[t.id];return x>=a.l&&x<=a.r&&-z>=a.f&&-z<=a.b});
 }
 function nextUpper(x,z,upper=false){
  const t=loftAt(x,z);
  if(!t)return false;
  const n=-z;
  if(abs(x-t.x)<=t.half&&n>=t.start+.85&&n<=t.end+.24)return n>=t.end-.001;
  return !!upper;
 }
 function onStair(x,z){
  const t=loftAt(x,z);
  return t&&abs(x-t.x)<=t.half&&-z>=t.start&&-z<=t.end+.24?t:null;
 }
 const solids=rooms.map(r=>walls.filter(w=>w.i===r.id&&!w.bottom));
 function area(x,n){return rooms.find(r=>x>=r.l&&x<=r.r&&n>=r.f&&n<=r.b)}
 function entrance(x,n){return doors.find(d=>d.outer&&abs(d.side?x-d.x:n-d.n)<1.05&&abs(d.side?n-d.n:x-d.x)<d.w*.5-.34)}
 // The clear path includes the whole landing and its four run-outs.
 // Every branch stores its actual inbound route for direct return walks.
 function laneAt(x,n,padding=0){
  if(n<409.23||n>490)return;
  const edge=roadWidth-.46+padding;
  for(const p of pads){
   const u=x-p.x,v=n-p.n;
   if(abs(u)>roadWidth+.0001||abs(v)>roadWidth+.0001)continue;
   if(abs(u)>edge&&!p.open.includes(Math.sign(u)))continue;
   if(abs(v)>edge&&!p.open.includes(2*Math.sign(v)))continue;
   if(abs(u)>edge&&abs(v)>edge)continue;
   return p;
  }
  for(const p of lanes){
   const u=x-p.x,v=n-p.n,s=u*p.dx+v*p.dn;
   if(s>=0&&s<=p.len+.0001&&abs(v*p.dx-u*p.dn)<=edge)return p;
  }
 }
 function onSlope(x,z){
  return z<=-409.23&&(area(x,-z)?.id>=hillside||!!laneAt(x,-z));
 }
 function slopeHeight(x,z,smooth=false){
  if(z> -409.23)return null;
  const r=area(x,-z);
  if(r?.id>=hillside)return r.y;
  const p=laneAt(x,-z);
  if(!p)return null;
  if(!p.h)return p.y;
  const t=min(1,max(0,((x-p.x)*p.dx+(-z-p.n)*p.dn)/p.len));
  return p.y+p.h*(smooth?t:Math.ceil(t*p.steps-1e-7)/p.steps);
 }
 // Enter each room via a genuine exterior doorway and stop clear of the
 // moving leaves. The approach point lies on the existing open plaza.
 function approach(id){
  if(mountRoutes.has(id))return mountRoutes.get(id).slice();
  const a=rooms[id];if(!a)return null;
  const gates=doors.filter(d=>d.outer&&(d.side?d.n>a.f&&d.n<a.b&&(d.x===a.l||d.x===a.r):
   d.x>a.l&&d.x<a.r&&(d.n===a.f||d.n===a.b)));
  for(const d of gates){
   const dx=d.side?(d.x===a.l?1:-1):0,dn=d.side?0:d.n===a.f?1:-1;
   const ox=d.x-dx*1.88,oz=-d.n+dn*1.88;
   const lead=id===2||id===3?[[-126,-364.12]]:[];
   for(const dist of [2.06,1.74,1.44,.98]){
    const x=d.x+dx*dist,z=-d.n-dn*dist;
    if(!stand(x,z)||onStair(x,z))continue;
    let okay=true;
    for(let j=0;j<=30;j++){
     const u=(1.88+dist)*j/30;
     if(stand(ox+dx*u,oz-dn*u)===false||onStair(ox+dx*u,oz-dn*u)){okay=false;break}
    }
    if(okay)return [...lead,[ox,oz],[d.x,-d.n],[x,z]];
   }
  }
  return null;
 }
 function indoors(x,z){return z< -325&&z> -502&&!!area(x,-z)}
 function height(x,z,upper=false){
  if(z> -324||z< -502)return null;
  const t=loftAt(x,z);
  if(t){
   if(upper)return t.y;
   if(onStair(x,z)){
    const y=rooms[t.id].y;
    return y+(t.y-y)*min(1,(-z-t.start)/(t.end-t.start));
   }
  }
  return area(x,-z)?.y??entrance(x,-z)?.y??null;
 }
 function stand(x,z,upper=false){
  if(z> -324||z< -502||(x> -50&&x<37&&z< -347.1&&z> -409.23))return null;
  const n=-z,r=area(x,n);
  if(!r)return laneAt(x,n)||entrance(x,n)?true:null;
  const t=loftAt(x,z);
  if(t){
   const dx=abs(x-t.x);
   if(upper){
    for(const p of upperProps.get(r.id)||[]){
     const u=max(0,abs(x-p.x)-p.hx),v=max(0,abs(z-p.z)-p.hz);
     if(u*u+v*v<.34*.34)return false;
    }
    const tower=r.id>=19&&r.id<=21;
    if(tower?(x<r.l+.94||x>r.r-.94||n<r.f+.94||n>r.b-.96):
      (x<r.l+.68||x>r.r-.68||n<r.f+.70||n>r.b-.96))return false;
    if(n<t.start+.85)return n<t.start+.46||dx>t.half+.39;
    if(n<t.end+.39&&dx<t.half+.39)return dx<=t.half-.39&&n>=t.end-.001;
    return true;
   }
   if(dx<t.half+.39&&n>t.start-(r.id>=19?.32:.09)&&n<t.end+.39){
    if(dx>t.half-.39||n>t.end+.24)return false;
   }
  }
  for(const w of solids[r.id]){
   const u=max(0,abs(x-w.x)-w.hx),v=max(0,abs(n-w.n)-w.hn);
   if(u*u+v*v<.34*.34)return false;
  }
  for(const [cx,cn] of columns)if((x-cx)**2+(n-cn)**2<.51*.51)return false;
  const local=bins.get(cell(x,n));
  if(local)for(const [l,f,u,b] of local){
   if(x<l-.34||x>u+.34||n<f-.34||n>b+.34)continue;
   const p=max(0,l-x,x-u),q=max(0,f-n,n-b);
   if(p*p+q*q<.34*.34)return false;
  }
  return true;
 }
 // Find a path around the exhibits to a door opening into the court.
 // Only used for optional automatic guidance; manual movement remains free.
 function stairPath(x,z,upper=false){
  const t=loftAt(x,z);if(!t)return null;
  const a=rooms[t.id],dir=t.x<(a.l+a.r)/2?1:-1;
  const foot=[t.x,-t.start+.55],landing=[t.x,-t.end-.65];
  const aisle=[t.x+dir*(t.half+1.08),landing[1]];
  const on=onStair(x,z);
  if(upper){
   const path=walkInterior(x,z,landing,true);
   if(!path)return null;
   return [...path,[t.x,-t.end],[t.x,-t.start],foot];
  }
  const path=on?[[t.x,z]]:walkInterior(x,z,foot,false);
  if(!path)return null;
  return [...path,...(on?[]:[[t.x,-t.start]]),[t.x,-t.end],landing,aisle];
 }
 function routeHome(x,z,upper=false){
  if(z<=-409.23){
   const r=area(x,-z);
   if(r?.id>=hillside){
    const path=approach(r.id);path.pop();
    const exit=walkInterior(x,z,path.pop());
    return exit?[...exit,...path.reverse()]:null;
   }
   const lane=laneAt(x,-z);
   if(lane){
    const path=lane.path.slice().reverse();
    if(lane.len)path.unshift([lane.dx?x:lane.x,lane.dn?z:-lane.n]);
    return path;
   }
  }
  if(upper||onStair(x,z)){
   const t=loftAt(x,z);if(!t)return null;
   const exit=upper?stairPath(x,z,true):[[t.x,z],[t.x,-t.start],[t.x,-t.start+.55]];
   if(!exit)return null;
   return [...exit,...(walkInterior(...exit.at(-1))||[])];
  }
  return walkInterior(x,z);
 }
 function walkInterior(x,z,goal=null,upper=false){
  const n=-z,a=area(x,n);if(!a)return null;
  const exits=goal?[[goal[0],-goal[1],0,0]]:doors.filter(d=>d.outer&&(d.side?d.n>a.f&&d.n<a.b&&(d.x===a.l||d.x===a.r):d.x>a.l&&d.x<a.r&&(d.n===a.f||d.n===a.b)))
     .map(d=>[d.x,d.n,d.side?(d.x===a.l?-1:1):0,d.side?0:d.n===a.f?-1:1]);
  const available=(x,n)=>stand(x,-n,upper)&&(upper||!onStair(x,-n));
  const clear=(x,n,u,v)=>{
   const dist=hypot(u-x,v-n),k=Math.ceil(dist/.023);
   for(let j=1;j<k;j++)if(!available(x+(u-x)*j/k,n+(v-n)*j/k))return false;
   return true;
  };
  if(goal&&clear(x,n,goal[0],-goal[1]))return [goal];
  const q=[[x,n,-1]],seen=new Set(),step=goal?.24:.32;
  for(let i=0;i<q.length&&i<18000;i++){
   const [sx,sn]=q[i];
   for(const [u,v,dx,dn] of exits){
    if(hypot(sx-u,sn-v)>1.7||!clear(sx,sn,u,v))continue;
    const path=goal?[goal]:[[u+dx*1.88,-v-dn*1.88],[u,-v]];
    // In the narrow western vestibules the turn back towards the
    // courtyard entrance must clear the fully open hinge first.
    if(a.id===2||a.id===3)path.unshift([-126,-364.12]);
    for(let k=i;k>0;){
     path.push([q[k][0],-q[k][1]]);
     let j=q[k][2];
     while(j>0&&clear(q[k][0],q[k][1],q[q[j][2]][0],q[q[j][2]][1]))j=q[j][2];
     k=j;
    }
    return path.reverse();
   }
   for(const [dx,dn] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const u=sx+dx*step,v=sn+dn*step,k=Math.round((u-a.l)/step)*500+Math.round((v-a.f)/step);
    if(u<a.l||u>a.r||v<a.f||v>a.b||seen.has(k)||!available(u,v)||!clear(sx,sn,u,v))continue;
    seen.add(k);q.push([u,v,i]);
   }
  }
  return null;
 }
 return {facilities,hillside,roadWidth,pads,lanes,destinations,approach,onSlope,slopeHeight,stairPath,lofts,loftAt,nextUpper,onStair,added,rooms,doors,columns,walls,props,furnishing,stand,height,indoors,walkInterior,routeHome};
})();
const palaceBase=47.897;
const palaceFlats=[[73.331917,443.921377,26.584],[18.556983,470.346691,44.584]];
const palaceFlights=[[-4,406,.09,76,444,24,152,56],[76,444,24,16,470,42,115,57],[16,470,42,71.4,505.2,62,127,45]].map(([x,n,h,x1,n1,h1,risers,steps],i)=>{
 const L=Math.hypot(x1-x,n1-n),dx=(x1-x)/L,dn=(n1-n)/L,rise=h1-h;
 const cut=L-23,span=i===2?12:18,from=h+rise*cut/L+.078,to=h1+(i===2?.033:2.584);
 return {x,n,h,dx,dn,L,rise,risers,steps,cut,span,from,to};
});
const pilgrimageWaypoints=[
 [0,-317],[0,-324],[0,-336],[0,-348.5],[-5.8,-353.4],[-5.8,-359],[-3,-372],[-4.5,-394],
 [-4.4,-405.81],[-4,-406],[55.225,-434.132],[71.484,-441.855],[73,-442.25],[73,-445.5],
 [71.412,-445.988],[67.393,-447.73],[37.104,-460.855],[20.588,-468.012],[18.86,-468.38],[18.86,-472.18],
 [20.22,-472.681],[23.917,-475.03],[51.987,-492.865],[62.116,-499.301],[63.24,-499.675],[63.9,-501.25],
 [65.1,-504.4],[67.7,-507.93],[72.157,-507.93]
];
function palaceTrackX(n){
 for(let i=1;i<pilgrimageWaypoints.length;i++){
  const [x,z]=pilgrimageWaypoints[i], [a,b]=pilgrimageWaypoints[i-1];
  if(n<=-z&&z<b)return a+(x-a)*(n+b)/(b-z);
 }
 return 72.157;
}
function palaceCap(f,s,smooth){
 // The first landing starts halfway through the old penultimate step.
 // Keep that centreline height, but place two equal, straight treads
 // below it instead of cutting a square notch through both risers.
 const t=(s-f.cut+.002)*f.steps/f.span;
 const start=f.steps-3;
 if(smooth){
  const u=f===palaceFlights[0]&&t>start?start+(t-start)/.75:t;
  const top=f===palaceFlights[2]?62.024:f.to;
  return f.from+(top-f.from)*Math.min(1,(u+Math.min(.5,u*.25))/f.steps);
 }
 const step=f===palaceFlights[0]&&t>start?start+1+Math.floor((t-start)/.75):1+Math.floor(t);
 return f.from+(f.to-f.from)*Math.min(f.steps,step)/f.steps;
}
function palaceRise(x,n,stand,smooth=false){
 // The apron and the first few metres of the open vestibule overlap.
 if(x>=62.68&&x<=69.38&&n>=500.10&&n<=509.04
    ||x>=69.38&&x<=72.62&&n>=506.60&&n<=509.04)
  return smooth?62+.024*Math.min(1,Math.max(0,(69.71-x)/.45)):x>=69.71?62:62.024;
 for(let i=0;i<2;i++){
  const [cx,cn,cy]=palaceFlats[i],ox=(x-cx)*(i?-1:1);
  if(ox>=-2.285&&ox<=1.54&&Math.abs(n-cn)<(stand?2.75:3.22)){
   if(stand&&(ox< -1.04&&Math.abs(n-cn)<1.2||!i&&n<441.41&&ox< -1.35))return null;
   // Project onto the arrival flight at the shoulder of the return.
   // The rectangular walking boundary never overrides a lower tread.
   const f=palaceFlights[i],s=(x-f.x)*f.dx+(n-f.n)*f.dn;
   return !stand&&s<f.cut+f.span?palaceCap(f,s,smooth):cy;
  }
 }
 for(let i=0;i<3;i++){
  const f=palaceFlights[i],a=x-f.x,b=n-f.n,s=a*f.dx+b*f.dn,side=Math.abs(a*f.dn-b*f.dx);
  if(i===2&&stand&&(n>499.46&&x<62.44||s<5.03&&n>473.45))continue;
  if(s<(i?4.93:-.006)||s>f.cut+f.span+(i===2?2.0:.002))continue;
  const half=s>f.cut+f.span-2?.83:s>=f.cut-.65?1.40:i&&s<9.6?1.23:1.89;
  if(side>half)continue;
  if(s>=f.cut-.002)return palaceCap(f,s,smooth);
  if(smooth){
   // The lower run meets a raised return part way up the next flight.
   const grade=f.h+f.rise*(s+.002)/f.L+.078;
   return i?Math.max(palaceFlats[i-1][2],grade):.098+(f.from-.098)*(s+.006)/(f.cut+.004);
  }
  const tread=f.h+f.rise*(1+Math.floor((s+.006)*f.risers/f.L))/f.risers;
  return i?Math.max(palaceFlats[i-1][2],tread):tread;
 }
 return null;
}
// Local flagstone courses from the inner south gate to each side room
// and around the screen. These are surfaces, never movement boundaries.
// Share the exact trapezoids with the renderer and mirror across the gate.
const sholForks=[];
function sholCourse(a,b,l,r,L=l,R=r){
 sholForks.push({a,b,l,r,L,R,y:48.055});
}
sholCourse(346.28,347.25,9.19,11.23);
sholCourse(347.25,349.25,2.46,11.23);
for(let i=0;i<16;i++){
 const edge=j=>2.46+1.95*Math.sin(Math.PI*j/16)**2;
 sholCourse(349.25+i*.875,349.25+(i+1)*.875,edge(i),edge(i)+2.32,edge(i+1),edge(i+1)+2.32);
}
pilgrimageProfile.sholForks=sholForks;
function pilgrimageProfile(z,x,smooth=false){
 const n=-z;
 if(n>=503.45&&palaceLayout.inside(x??72.157,z))return {center:x??72.157,y:palaceLayout.ground(x??72.157,z,smooth),half:1.7};
 if(n<148||n>509.04)return null;
 // One level surface between the reshaped headland and the palace stair.
 if(n<184)return {center:-4+(n-148)/9,y:-9,half:3.2};
 if(n<310){
  const d=n-184,j=Math.min(14,Math.floor(d/8.4)),q=d-8.4*j;
  const t=q/.35;
  const level=smooth?t+Math.min(.5,t*.25):Math.ceil(Math.max(0,t-1e-9));
  return {center:0,half:6,y:-9+3.8*j+Math.min(20,level)*.19};
 }
 const center=n<346.27?0:n<404.7?-4*Math.min(1,(n-346.08)/59.32):palaceTrackX(n);
 const wx=x??center;
 if(n>=409.23){
  const y=sholRooms.slopeHeight(wx,z,smooth);
  if(y!==null)return {center:wx,y,half:sholRooms.roadWidth};
 }
 if(n>=346.28&&n<=363.25&&Math.abs(wx)<=11.23){
  for(const {a,b,l,r,L,R,y} of sholForks){
   if(n<a||n>b)continue;
   const t=(n-a)/(b-a),u=Math.abs(wx);
   if(u>=l+t*(L-l)&&u<=r+t*(R-r))return {center,y,half:156};
  }
 }
 if(n>=403&&wx>=87&&wx<=141&&n<=439){
  const y=sholRooms.height(wx,z);
  if(y!==null)return {center:wx,y,half:1.38};
 }
 if(n>=403.5&&wx< -12){
  const h=palacePlaza.westHeight(wx,n,smooth);
  if(h!==null)return {center:wx,y:palaceBase+h,half:1.46};
  // Side-looking cameras use the real western parapet sweep. Sampling
  // the eastern climb here would make a camera jump to the other stair.
  if(n>411)return {center:wx,y:palaceBase+palacePlaza.floor,half:0};
 }
 if(n>=404.7){
  const h=palaceRise(wx,n,false,smooth);
  if(h!==null||n>411)return {center,y:palaceBase+(h??palaceRise(center,n,false,smooth)??.10),half:1.4};
 }
 return {center,y:sholRooms.height(wx,z)??(palaceBase+palacePlaza.ground(wx,n)),half:n<325.45?23:n<346.5?2.275:156};
}
function pilgrimageStand(x,z){
 if(z<=-503.45&&palaceLayout.inside(x,z))return palaceLayout.stand(x,z);
 const u=Math.abs(x),n=-z;
 if(n<148||n>509.04)return false;
 if(n<184)return Math.abs(x-pilgrimageProfile(z).center)<2.72;
 if(n<310)return u<(n<184.4?2.72:5.24);
 if(n>=409.23&&sholRooms.onSlope(x,z))return !!sholRooms.stand(x,z);
 // The projecting door studs occupy only the ends of the central
 // passage. Along each wing use the stone foot at n=346.10/325.90,
 // preserving a body radius beside the jambs and the moving doors.
 if(u>4.48&&u<17.87&&Math.abs(u-10.21)>1.84&&
    (n>=346.46&&n<346.8||n>325.20&&n<=325.54))return true;
 if(n>=403.5&&x< -12&&palacePlaza.westHeight(x,n)!==null)return true;
 if(n>=404.7&&palaceRise(x,n,true)!==null)return true;
 return sholRooms.stand(x,z)??(n<=411&&palacePlaza.within(x,n));
}

 const height=(x,z)=>pilgrimageProfile(z,x,true)?.y??palaceLayout.ground(x,z,true);
 Object.assign(window.TempleNavigation,{palaceLayout,roofStairs,palacePlaza,sholRooms,lukhang,pilgrimageProfile,pilgrimageWaypoints,templeGroundHeight:height});
/* Collision for the Potala tour. Input is the unindexed, Y-up triangle soup
   from PotalaData.parse(). Distances are in metres. No renderer dependency. */
(function (root) {
  'use strict';

  const min = Math.min, max = Math.max, floor = Math.floor;
  const EPS = 2e-6; // stop a few micrometres short of a contact

  // Two levels of packed 3D bins. A long beam or a whole wall goes in a
  // coarser bin (or a short global list), never in thousands of small bins.
  function indexMesh(p) {
    let ox = Infinity, oy = Infinity, oz = Infinity;
    let rx = -Infinity, ry = -Infinity, rz = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      ox = min(ox,p[i]); oy = min(oy,p[i+1]); oz = min(oz,p[i+2]);
      rx = max(rx,p[i]); ry = max(ry,p[i+1]); rz = max(rz,p[i+2]);
    }
    const w = rx-ox, h = ry-oy, d = rz-oz;
    const pitch = max(.185, max(w,h,d)/128, Math.cbrt(w*h*d/275000));
    function grid(step) {
      const scale = 1/step;
      const nx = floor(w*scale)+1, ny = floor(h*scale)+1, nz = floor(d*scale)+1;
      return {
        nx, ny, nz, stride:nx*ny, scale,
        offsets:new Uint32Array(nx*ny*nz+1), faces:null
      };
    }
    const layers = [grid(pitch),grid(pitch*8)];
    const count = p.length/9;
    // Each cell coordinate is in [0,128]. This scratch space dies after build.
    const spans = new Uint8Array(count*7);
    const large = [];
    for (let i=0, j=0; i<p.length; i+=9, j+=7) {
      const s=layers[0].scale;
      let x0=floor((min(p[i],p[i+3],p[i+6])-ox)*s);
      let x1=floor((max(p[i],p[i+3],p[i+6])-ox)*s);
      let y0=floor((min(p[i+1],p[i+4],p[i+7])-oy)*s);
      let y1=floor((max(p[i+1],p[i+4],p[i+7])-oy)*s);
      let z0=floor((min(p[i+2],p[i+5],p[i+8])-oz)*s);
      let z1=floor((max(p[i+2],p[i+5],p[i+8])-oz)*s);
      let lev=0;
      if ((x1-x0+1)*(y1-y0+1)*(z1-z0+1)>12) {
        x0>>=3; x1>>=3; y0>>=3; y1>>=3; z0>>=3; z1>>=3; lev=1;
        if ((x1-x0+1)*(y1-y0+1)*(z1-z0+1)>48) {
          large.push(i); spans[j]=2; continue;
        }
      }
      spans[j]=lev; spans[j+1]=x0; spans[j+2]=x1;
      spans[j+3]=y0; spans[j+4]=y1; spans[j+5]=z0; spans[j+6]=z1;
      const g=layers[lev], offsets=g.offsets;
      for(let z=z0;z<=z1;z++) for(let y=y0;y<=y1;y++){
        const row=z*g.stride + y*g.nx;
        for(let x=x0;x<=x1;x++) offsets[row+x]++;
      }
    }
    for(const g of layers){
      const a=g.offsets;
      for(let k=1;k<a.length;k++) a[k]+=a[k-1];
      g.faces=new Uint32Array(a[a.length-1]);
    }
    for(let i=0,j=0;i<p.length;i+=9,j+=7) {
      if(spans[j]===2) continue;
      const g=layers[spans[j]], a=g.offsets, dest=g.faces;
      for(let z=spans[j+5];z<=spans[j+6];z++) for(let y=spans[j+3];y<=spans[j+4];y++){
        const row=z*g.stride + y*g.nx;
        for(let x=spans[j+1];x<=spans[j+2];x++) dest[--a[row+x]]=i;
      }
    }
    return {ox,oy,oz,rx,ry,rz,layers,large,seen:new Uint32Array(count)};
  }

  // Build the CPU index next to the decoded positions. No Three objects leave
  // the render thread. All large arrays are transferred, not cloned back.
  function workerIndexSource(){
    return 'const min=Math.min,max=Math.max,floor=Math.floor;'+indexMesh.toString()+';'+transferGrid.toString()+';';
  }
  function transferGrid(grid,out){
    if(!grid)return;
    out.push(grid.seen.buffer);
    for(const layer of grid.layers)out.push(layer.offsets.buffer,layer.faces.buffer);
  }
  // A draw-only index for dense sculpture groups. Each representative is an
  // existing vertex of its own source group. The canonical mesh and picking,
  // placement, light and collision arrays remain full resolution.
  // Keep the mountain, skyline and the large masonry. At a distant moving
  // viewpoint skip only very small details in the central palace block.
  function distantIndex(data){
    const p=data.positions, end=p.length/3;
    if(end<1500000)return [];
    const ids=new Uint32Array(end);
    let n=0;
    for(let i=0;i<end;i+=3){
      const j=3*i,x=p[j],y=p[j+1],z=p[j+2];
      if(Math.abs(x)<228&&Math.abs(z)<158&&y>-28&&y<158){
        const u=p[j+3]-x,v=p[j+4]-y,w=p[j+5]-z;
        const a=p[j+6]-x,b=p[j+7]-y,c=p[j+8]-z;
        if(u*u+v*v+w*w<4&&a*a+b*b+c*c<4){
          const dx=v*c-w*b,dy=w*a-u*c,dz=u*b-v*a;
          if(dx*dx+dy*dy+dz*dz<=.0009)continue;
        }
      }
      ids[n++]=i;ids[n++]=i+1;ids[n++]=i+2;
    }
    return n<.92*end?[{start:0,end,indices:ids.subarray(0,n),distant:true}]:[];
  }
  function motionIndex(data){
    const P=data.positions, spans=[];
    if(P.length<900000||!data.groups)return spans;
    const cells=new Int32Array(48*48*48);
    for(const g of data.groups){
      if(g.count<27000||!/用户|原位|实装|P(?:16|17|18|23|24|26|27) · |传承祖师|白度母/.test(g.name))continue;
      const start=g.start,end=g.start+g.count;
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(let i=start*3;i<end*3;i+=3){
        const x=P[i],y=P[i+1],z=P[i+2];
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);z0=Math.min(z,z0);z1=Math.max(z,z1);
      }
      const extent=Math.max(x1-x0,y1-y0,z1-z0);
      if(!(extent>.08&&extent<=5.5))continue;
      const scale=47.99/extent,ids=new Uint32Array(g.count);
      // Keep the central upper relief in the original topology, so a
      // changing camera does not erase facial features or alter their shading.
      const cx=(x0+x1)/2,half=(x1-x0)*.145,top=y0+.92*(y1-y0),base=y0+.60*(y1-y0);
      cells.fill(0);
      let length=0;
      for(let i=start;i<end;i++){
        const j=3*i, a=(P[j]-x0)*scale|0,b=(P[j+1]-y0)*scale|0,c=(P[j+2]-z0)*scale|0;
        const key=(a*48+b)*48+c;
        if(!cells[key])cells[key]=i+1;
        ids[length++]=P[j+1]>base&&P[j+1]<top&&Math.abs(P[j]-cx)<half?i:cells[key]-1;
        if(length%3===0&&(ids[length-1]===ids[length-2]||ids[length-1]===ids[length-3]||ids[length-2]===ids[length-3]))length-=3;
      }
      if(length>=1800&&length<.80*g.count)spans.push({start,end,indices:ids.slice(0,length)});
    }
    return spans;
  }

  // Merge only complete runs. A decoration may have removed a block of old
  // triangles asynchronously. Never restore a removed face, even for one draw.
  function bindMotion(T,mesh,spans){
    if(!spans?.length)return null;
    const geo=mesh.geometry;
    const distanceOnly=spans[0].distant;
    const block=distanceOnly&&new T.Box3(new T.Vector3(-230,-30,-160),new T.Vector3(230,160,160));
    let alt,original,version,checked=false,active=false;
    function clear(){
      if(active)restore();
      if(alt){alt.attributes={};alt.dispose();alt=null;}
    }
    geo.addEventListener('dispose',clear);
    function prepare(){
      if(checked&&original===geo.index&&version===geo.index?.version)return;
      clear();checked=true;original=geo.index;version=original?.version;
      const indices=original?.array,count=indices?.length??geo.attributes.position.count;
      if(distanceOnly){
        // Preserve any masks added later by another module.
        if(indices)return;
        alt=new T.BufferGeometry();
        alt.attributes=geo.attributes;
        alt.setIndex(new T.BufferAttribute(spans[0].indices,1));
        alt.boundingSphere=geo.boundingSphere;
        return;
      }
      const buffer=new Uint32Array(count);
      let from=0,to=0;
      function copy(end){
        if(indices){buffer.set(indices.subarray(from,end),to);to+=end-from;from=end;}
        else while(from<end)buffer[to++]=from++;
      }
      // Source index is a monotonically ordered exclusion mask. If a later
      // installer changes that contract, stay on the canonical mesh.
      if(indices)for(let i=1;i<count;i++)if(indices[i]<=indices[i-1])return;
      for(const span of spans){
        let a=from;
        if(indices){while(a<count&&indices[a]<span.start)a++;}
        else a=span.start;
        const b=a+span.end-span.start;
        if(b>count||indices&&(indices[a]!==span.start||indices[b-1]!==span.end-1))continue;
        copy(a);buffer.set(span.indices,to);to+=span.indices.length;from=b;
      }
      copy(count);
      if(to>=count)return;
      alt=new T.BufferGeometry();
      // Reuse the original GPU attributes. Detach them before releasing
      // this index so disposal cannot invalidate the canonical buffers.
      alt.attributes=geo.attributes;
      alt.setIndex(new T.BufferAttribute(buffer.slice(0,to),1));
      alt.boundingSphere=geo.boundingSphere;
      alt.boundingBox=geo.boundingBox;
    }
    function restore(){if(active)mesh.geometry=geo;active=false;}
    return {restore,prepare,draw(camera,height){
      if(distanceOnly&&(!camera||!height||block.distanceToPoint(camera.position)<
          .28*height*camera.projectionMatrix.elements[5]))return;
      if(active||mesh.geometry!==geo||!mesh.visible)return;
      prepare();
      if(alt){mesh.geometry=alt;active=true;}
    }};
  }

  function prepare(bytes,id,signal) {
    const cancelled=()=>new DOMException('Superseded scene','AbortError');
    if(signal?.aborted)return Promise.reject(cancelled());
    const parse=root.PotalaData.parse;
    const fallback=()=>{const d=parse(bytes);d.motion=motionIndex(d);return d;};
    if(!root.Worker||!root.Blob||!root.URL?.createObjectURL||bytes.byteLength<100000)
      return Promise.resolve().then(fallback);
    return new Promise((resolve,reject)=>{
      let worker,url,timer,settled=false;
      function cancel(){finish(null,cancelled());}
      function finish(data,err){
        if(settled)return;
        settled=true;
        signal?.removeEventListener('abort',cancel);
        clearTimeout(timer);worker?.terminate();
        if(url)root.URL.revokeObjectURL(url);
        if(err)return reject(err);
        if(signal?.aborted)return reject(cancelled());
        try{resolve(data||fallback());}catch(e){reject(e);}
      }
      try{
        const script=workerIndexSource()+motionIndex.toString()+distantIndex.toString()+'const parse='+parse.toString()+
          ';const detail='+(root.PotalaData.detailSpan?.toString()||'null')+
          ';onmessage=({data:b})=>{const d=parse(b.input);const out=[d.positions.buffer,d.normals.buffer,d.colors.buffer];'+
          'if(b.id){d.preparedGrid=indexMesh(d.positions);transferGrid(d.preparedGrid,out)}'+
          'else if(detail){d.preparedSpans=detail(d);out.push(d.preparedSpans.buffer)}'+
          'd.motion=b.id?motionIndex(d):distantIndex(d);for(const m of d.motion)out.push(m.indices.buffer);postMessage(d,out)}';
        url=root.URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
        worker=new Worker(url);
        signal?.addEventListener('abort',cancel,{once:true});
        worker.onmessage=e=>finish(e.data);
        worker.onerror=e=>{e.preventDefault?.();finish();};
        worker.onmessageerror=()=>finish();
        timer=setTimeout(()=>finish(),15000);
        // Keep the smaller PTL buffer for fallback on a blocked or failed worker.
        worker.postMessage({id,input:bytes});
      }catch(e){finish();}
    });
  }
  function build(data) {
    const prepared=data?.preparedGrid;
    let p=data && data.positions;
    data=null;
    let grid=p && p.length && p.length%9===0 ? (prepared || indexMesh(p)) : null;
    const T=root.THREE;
    const start=new T.Vector3(), delta=new T.Vector3(), axis=new T.Vector3();
    const triangle=new T.Triangle(), sample=new T.Vector3(), normal=new T.Vector3();
    let tick=0, best=1, radius=.055, len=0;
    let x0,y0,z0,x1,y1,z1;

    // Sweep a sphere continuously, including both sides, all edges and tips.
    // At each t, the closest point on a convex triangle gives a separating
    // plane. Its sphere contact time is a lower bound for the true first hit.
    // Advancing to that bound cannot skip even a zero-thickness textile.
    function test(i) {
      if (x0>max(p[i],p[i+3],p[i+6]) || x1<min(p[i],p[i+3],p[i+6]) ||
          y0>max(p[i+1],p[i+4],p[i+7]) || y1<min(p[i+1],p[i+4],p[i+7]) ||
          z0>max(p[i+2],p[i+5],p[i+8]) || z1<min(p[i+2],p[i+5],p[i+8])) return;
      triangle.a.fromArray(p,i); triangle.b.fromArray(p,i+3); triangle.c.fromArray(p,i+6);
      // Reject strictly separated planes and allow motion tangent to a wall,
      // including across internal triangle seams at exactly the safety radius.
      triangle.getNormal(axis);
      const da=axis.dot(start)-axis.dot(triangle.a), db=da+axis.dot(delta)*best;
      if(min(da,db)>=radius-1e-10 || max(da,db)<=-radius+1e-10) return;
      let t=0;
      for(let pass=0;pass<14;pass++){
        sample.copy(start).addScaledVector(delta,t);
        triangle.closestPointToPoint(sample,normal);
        normal.sub(sample);
        const dist=normal.length();
        // A preset authored directly on the surface has no preferred side.
        if (!(dist>1e-11)) return;
        const approach=normal.dot(delta)/dist;
        if (approach<=1e-10*len) return; // parallel, or leaving an overlap
        const gap=dist-radius;
        if(gap<=EPS) break;
        t+=gap/approach;
        if(t>=best) return;
      }
      best=max(0,t-EPS/len);
    }

    // Clip enumeration, never camera positions, to the bounds of the model.
    // This preserves exterior/cutaway presets and also bounds huge pointer drags.
    let enter, leave;
    function clip(a,dir,lo,hi) {
      if(dir===0) return a>=lo-radius && a<=hi+radius;
      const u=(lo-radius-a)/dir, v=(hi+radius-a)/dir;
      enter=max(enter,min(u,v)); leave=min(leave,max(u,v));
      return enter<=leave;
    }

    function visit(g) {
      const scale=g.scale;
      const sx=(start.x-grid.ox)*scale, sy=(start.y-grid.oy)*scale, sz=(start.z-grid.oz)*scale;
      const dx=delta.x*scale, dy=delta.y*scale, dz=delta.z*scale;
      const r=(radius+EPS)*scale;
      const until=min(leave,best);
      if(until<enter) return;
      // Enumerate narrow boxes along the segment, not the whole diagonal box.
      const n=max(1,Math.ceil((until-enter)*max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/max(2,r)));
      const step=(until-enter)/n, seen=grid.seen;
      for(let j=0;j<n;j++){
        const a=enter+j*step, b=min(a+step,best);
        if(a>b || !best) break;
        const lx=max(0,floor(sx+min(dx*a,dx*b)-r)), hx=min(g.nx-1,floor(sx+max(dx*a,dx*b)+r));
        const ly=max(0,floor(sy+min(dy*a,dy*b)-r)), hy=min(g.ny-1,floor(sy+max(dy*a,dy*b)+r));
        const lz=max(0,floor(sz+min(dz*a,dz*b)-r)), hz=min(g.nz-1,floor(sz+max(dz*a,dz*b)+r));
        if(lx>hx) continue;
        for(let z=lz;z<=hz;z++) for(let y=ly;y<=hy;y++) {
          const row=z*g.stride+y*g.nx, end=g.offsets[row+hx+1];
          for(let k=g.offsets[row+lx];k<end;k++) {
            const i=g.faces[k], id=i/9;
            if(seen[id]===tick) continue;
            seen[id]=tick;
            test(i);
            if(!best) return;
          }
        }
      }
    }

    function constrain(from,requested,r=.055) {
      const result=from.clone();
      start.copy(from); delta.subVectors(requested,from);
      len=delta.length();
      if(!Number.isFinite(len) || len<=1e-10) return result;
      if(!grid) return result.copy(requested);
      radius=Number.isFinite(r) ? max(.00001,r) : .055;
      enter=0; leave=1; best=1;
      if(!clip(from.x,delta.x,grid.ox,grid.rx) ||
         !clip(from.y,delta.y,grid.oy,grid.ry) ||
         !clip(from.z,delta.z,grid.oz,grid.rz)) return result.copy(requested);
      x0=min(from.x,requested.x)-radius; x1=max(from.x,requested.x)+radius;
      y0=min(from.y,requested.y)-radius; y1=max(from.y,requested.y)+radius;
      z0=min(from.z,requested.z)-radius; z1=max(from.z,requested.z)+radius;
      if(++tick>=0xffffffff){grid.seen.fill(0);tick=1}
      for(let i=0;i<grid.large.length && best;i++) test(grid.large[i]);
      if(best) visit(grid.layers[1]);
      if(best) visit(grid.layers[0]);
      return best===1 ? result.copy(requested) : result.addScaledVector(delta,best);
    }
    function clear(){grid=null; p=null}
    return Object.freeze({constrain,clear});
  }
  root.PotalaSafety=Object.freeze({build,prepare,workerIndexSource,bindMotion,motionIndex,distantIndex});
})(globalThis);

 const PotalaSafety=window.PotalaSafety;
// Compiled into the PTL decoder worker. Sculpt the actual north face before
// it is uploaded, so the streamed trees and the cliff share one surface.
window.NorthLandscape=function northLandscape(data,lean,spans){
 'use strict';
 const hill=data.groups.find(g=>g.name.includes('山脊与宫墙承台'));
 if(!hill&&!data.groups.some(g=>g.name.includes('北坡沟谷')))return [];
 const {min,max,abs,sin,cos,floor,imul,sqrt}=Math;
 const {positions:p,colors:c,normals:norm}=data;
 const sat=t=>max(0,min(1,t)),smooth=t=>t*t*(3-2*t),rise=(a,b,t)=>smooth(sat((t-a)/(b-a)));
 const mix=(a,b,t)=>a+(b-a)*t;
 function rand(i,j){
  let h=imul(i,0x53a3b391)^imul(j,0x9e3779b9);
  h=imul(h^(h>>>15),0x85ebca6b);
  return ((h^(h>>>13))>>>0)/4294967296;
 }
 function field(x,n){
  const a=floor(x),b=floor(n),s=smooth(x-a),t=smooth(n-b);
  return mix(mix(rand(a,b),rand(a+1,b),s),mix(rand(a,b+1),rand(a+1,b+1),s),t);
 }
 const shoulder=x=>mix(644,611,rise(83,105,abs(x+14)))-38*rise(144,175,-x);
 const route=n=>-3.1+min(70,max(0,n-661))*53.1/70;
 // Wide rock shoulders descend obliquely, with cross-cut ravines. Leave
 // the entire gallery, the stair cuts and every original footing untouched.
 function fold(x,n){
  const start=shoulder(x);
  const on=rise(start,start+34,n)*rise(775,706,n)*rise(287,211,abs(x+18))*rise(8,23,abs(x-route(n)));
  if(!on)return 0;
  const u=x+.35*(n-677)+18*field(x*.035,n*.023);
  const spur=field(u*.021,n*.012);
  const west=rise(110,170,-x)*rise(690,620,n);
  const ribs=abs(field(u*.036+.23,n*.013)-.5);
  return on*(18*(spur-.49)+7.7*(field(u*.066,n*.019)-.45)+2.8*(field(x*.19,n*.12)-.45)
    +(west+.5)*21*(.165-ribs)-west*4.5);
 }
 // Grow details from the deformed triangles, never from a second copy of
 // the height field. The seed is fixed across devices and room sessions.
 const scenery=[];
 let pos=[],rgb=[],idx=[];
 function vertex(x,y,n,r,g,b){
  pos.push(x+18,y-47.897,563-n);rgb.push(r,g,b);return pos.length/3-1;
 }
 function pack(name){
  if(!idx.length)return;
  const Index=pos.length/3<65536?Uint16Array:Uint32Array;
  scenery.push({name,p:new Float32Array(pos),c:new Float32Array(rgb),tri:new Index(idx)});
  pos=[];rgb=[];idx=[];
 }
 // Slightly leaning, irregular cross sections rather than identical cones.
 // Profiles specify height, radius and exposure from the shaded base up.
 function stack(x,y,n,w,d,h,leanX,leanN,seed,col,sides,profile){
  if(spans && n>603 && n<785 && abs(x-route(n))<36){
   const front=n-1.25*d-abs(leanN),back=n+1.25*d+abs(leanN);
   for(const s of spans){
    const a=max(s.a,front),b=min(s.b,back);
    if(a>b||s.dn<=0)continue;
    const u=s.x+(a-s.a)*s.dx/s.dn,v=s.x+(b-s.a)*s.dx/s.dn;
    const margin=3.24+1.25*w+abs(leanX);
    if(x>=min(u,v)-margin&&x<=max(u,v)+margin)return;
   }
  }
  const phase=rand(seed,1)*6.28;
  let last;
  for(const [t,r,l] of profile){
   const q=pos.length/3;
   for(let j=0;j<sides;j++){
    const a=phase+j*6.283185/sides,rad=r*(.76+.45*rand(seed,j+11));
    const light=l*(.74+.36*rand(seed,j+28));
    vertex(x+t*leanX+w*rad*cos(a),y+h*(t+.085*r*(rand(seed,j+42)-.5)),n+t*leanN+d*rad*sin(a),
     col[0]*light,col[1]*light,col[2]*light);
   }
   if(last!==undefined)for(let j=0;j<sides;j++){
    const a=(j+1)%sides;
    if(r)idx.push(last+j,last+a,q+a,q+a,q+j,last+j);
    else idx.push(last+j,last+a,q+j);
   }
   last=q;
  }
 }
 const conifer=[[.02,.3,.35],[.22,1,.59],[.46,.53,.72],[.51,.8,.85],[1,0,1.52]];
 const poplar=[[.07,.16,.34],[.35,.91,.65],[.67,1,1],[.88,.58,1.28],[1,0,1.52]];
 const stone=[[-1,.88,.46],[.29,1,.71],[.88,.78,1.03],[1,0,1.13]];
 function tree(x,y,n,h,s){
  const yellow=field(.032*x+4,n*.05)+.27*rand(s,3)>.74;
  const pine=(!yellow||n<718)&&rand(s,4)>.29;
  const col=pine?[.027,.101,.077]:yellow?[.44,.324,.044]:[.157,.254,.068];
  const w=h*(pine?.21:.15)*(.79+.35*rand(s,8)),tilt=w*(rand(s,5)-.5);
  stack(x,y,n,w*.17,w*.17,h,tilt*.27,0,s,[.1,.068,.037],3,[[-.26,1,.64],[.44,.77,.83]]);
  stack(x,y,n,w,w*.93,h,tilt,-tilt*.66,s,col,lean?4:5,pine?conifer:poplar);
 }
 // Carve short inlets into the original embankment. Always retreat towards
 // the water, leaving the trees on dry ground and the bridge mouth fixed.
 function lake(g){
  for(let i=3*g.start;i<3*(g.start+g.count);i+=3){
   const u=p[i]-68,v=-266-p[i+2],y=p[i+1]+47.897;
   const edge=rise(32,54,sqrt(u*u+v*v))*rise(6,34,abs(u));
   const k=1-edge*(.014+.123*field(u*.031,v*.035)+.05*field(u*.071,v*.068));
   p[i]=68+u*k;p[i+2]=-266-v*k;
   if(abs(y-48.05)<.02&&c[i]<.045){
    const q=rise(18,60,sqrt(u*u+v*v)),f=field(u*.043,v*.024);
    c[i]=.009+q*.032*f;c[i+1]=.115+q*(.081+.083*f);c[i+2]=.159+q*(.034+.043*f);
   }else if(edge&&y<48.4){
    c[i]*=.64;c[i+1]*=.77;c[i+2]*=.78;
   }
  }
 }
 for(const g of data.groups){
  if(g.name.includes('龙王潭与湖心岛')){lake(g);continue;}
  if(g!==hill&&!/风化石脊|北坡沟谷|高原杨树|林下矮灌/.test(g.name))continue;
  for(let i=g.start*3;i<(g.start+g.count)*3;i+=3){
   const n=563-p[i+2];if(n<568)continue;
   const x=p[i]-18;
   p[i+1]+=fold(x,n);
   if(g!==hill)continue;
   // The gravel shoulder follows each flight and each flat rest, below
   // the full width of the steps including the two mitred corners.
   const dx=abs(x-route(n));
   if(spans&&n>646&&n<771&&dx<13){
    const s=spans.find(s=>s.b>=n);
    if(s){
     const cap=mix(s.y,s.y1,(n-s.a)/(s.b-s.a))-47.897-1.36;
     p[i+1]=mix(min(cap,p[i+1]),p[i+1],rise(7,13,dx));
    }
   }
   const h=p[i+1]+47.897;
   // Meadow fingers follow the runnels. Ochre slate stays exposed on
   // steeper facets, grading to silver sage and sedges by the water.
   const f=field(x*.024,n*.027),m=field((x+.32*n)*.082,n*.043);
   const gravel=field(x*.33,n*.32),l=.68+.41*m+.28*gravel;
   const green=rise(.13,.78,.6*f+.38*m+.24*norm[i+1]+.25*rise(100,48,h)-.18);
   const shade=l*(.73+.29*rise(103,80,h)+.12*m),start=rise(564,613,n);
   const cool=field(x*.033,n*.03-7);
   const outer=max(rise(158,256,abs(x+18))*rise(642,737,n),rise(859,914,n));
   c[i]=mix(c[i],mix(.26+.079*cool,.098+.128*f,green)*shade,start);
   c[i+1]=mix(c[i+1],mix(.182+.04*cool,.187+.075*f,green)*shade,start);
   c[i+2]=mix(c[i+2],mix(.132+.057*cool,.061+.034*cool,green)*shade,start);
   c[i]=mix(c[i],.071*l,outer);c[i+1]=mix(c[i+1],.137*l,outer);c[i+2]=mix(c[i+2],.079*l,outer);
  }
 }
 if(!hill)return scenery;
 // PTL triangles are unindexed. Refresh normals on the sculpted band.
 for(let i=3*hill.start;i<3*(hill.start+hill.count);i+=9){
  const n=563-(p[i+2]+p[i+5]+p[i+8])/3;
  if(n<583||n>909)continue;
  const x=(p[i]+p[i+3]+p[i+6])/3-18,y=47.897+(p[i+1]+p[i+4]+p[i+7])/3;
  const a=p[i+3]-p[i],b=p[i+4]-p[i+1],d=p[i+5]-p[i+2],e=p[i+6]-p[i],f=p[i+7]-p[i+1],k=p[i+8]-p[i+2];
  let nx=b*k-d*f,ny=d*e-a*k,nz=a*f-b*e;
  const len=sqrt(nx*nx+ny*ny+nz*nz)||1;
  nx/=len;ny/=len;nz/=len;
  if(n>582&&n<789)for(let j=i;j<=i+6;j+=3){
   norm[j]=nx;norm[j+1]=ny;norm[j+2]=nz;
   // Pockets of slate where the spurs have eroded through the grass.
   const strata=rise(.96,.48,ny)*rise(.33,.77,field(.068*x+.021*n,n*.027));
   const light=.86-.31*nx+.15*ny;
   c[j]=mix(c[j],.262*light,strata);c[j+1]=mix(c[j+1],.19*light,strata);
   c[j+2]=mix(c[j+2],.136*light,strata);
  }
  if(n<shoulder(x)+8||abs(x-route(n))<11||y<46||abs(x+18)>263)continue;
  const seed=i/9,density=field(x*.047,n*.039),roll=rand(seed,17);
  const grove=rise(.48,.88,density)*(.31+.69*rise(108,68,y));
  const basin=((x-50)/111)**4+((n-829)/62)**4,shore=abs(basin-1);
  if(n>758&&basin<.96)continue;
  const seam=rise(.4,.8,field(.031*x+.013*n,.066*n))*rise(735,667,n);
  const treeChance=(.008+.22*grove+.076*seam+(n>760&&shore<.58?.16:0))*(lean?.44:1);
  if(ny>.62&&roll<treeChance){
   const h=(4.1+rand(seed,13)*6.1)*(.76+.28*density);
   tree(x,y,n,h,seed);
   // Cast soft contact shade into this patch of turf.
   for(let k=i;k<i+9;k++)c[k]*=.72;
  }else if(n<752&&roll>.994-(lean?.029:.063)*rise(.40,.86,field(.05*x+.014*n,.023*n))&&ny>.12){
   const w=1.6+4.7*rand(seed,11),h=w*(.26+.27*rand(seed,7));
   stack(x,y,n,w,w*.52,h,w*.55,-.37*w,seed,[.256,.19,.142],5,stone);
   if(seam>.43&&w>3&&ny>.47){
    stack(x-.24*w,y+.22*h,n+.18*w,w*1.17,w*.42,h*.65,.68*w,-.44*w,seed+9,[.19,.135,.096],5,stone);
   }
  }
 }
 pack('红山北麓 · 板岩与河谷林');
 // A continuous saddle runs under the perimeter of the lake plain, then
 // turns up into the glacial range. The two side spurs overlap the old
 // coast well below grade and feather out to sea beyond the flight area.
 const step=lean?10:7,cols=Math.ceil(1210/step),rows=Math.ceil(633/step);
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const x=-625+step*(i+.68*(rand(i,j)-.5)),n=515+step*(j+.69*(rand(-j,i)-.5));
  const u=x+44*field(x*.011,n*.017),v=n+32*field(x*.008+1,n*.009);
  const flank=abs(x+18);
  const side=rise(156,391,flank)*rise(550,750,n);
  const foot=rise(862,1089,n);
  const base=max(rise(156,242,flank)*rise(524,676,n),rise(855,912,n));
  const spur=field(u*.009,v*.008);
  const rock=1-abs(field(u*.032+v*.009,v*.015)-.5)*2;
  const cut=field(x*.057,n*.044),ribs=.54*spur+.31*rock+.15*cut;
  const valley=rise(550,750,n)*rise(130,300,flank);
  const aspect=.5+.5*sin(.015*u+.021*v);
  let y=-49+base*86+max(side,foot)*(.59+.41*aspect)*(24+115*ribs);
  y+=valley*14*cut+foot*26*field(.022*u,.01*v)+11*(cut-.5);
  // Keep the foot of the outer hills low until it clears the last alders.
  const bench=max(rise(210,285,flank)*rise(598,740,n),rise(875,910,n));
  y=max(y,bench*(91+8*rock)-45);
  // Loosely interlocking lobes, their toes hidden beneath the valley
  // floor. Leave a low saddle at the mouth of the hanging valley.
  const bank=max((flank-195+58*(spur-.5)+28*(cut-.5))*.78-1.1*max(0,706-n),
    n-893+35*(spur-.5)+12*(cut-.5)+.21*max(0,flank-129));
  const toes=rise(-35,28,bank);
  const terrace=30+toes*(24+14*spur+6*cut);
  y=max(y,mix(-47,terrace,rise(-64,-13,bank)));
  y+=6.5*(field((x+.52*n)*.039,n*.015)-.5)*rise(49,83,y);
  // The original lake coping remains continuous. Interpolate to the
  // next slope beyond the entire ring, including a coarse grid cell.
  const rim=max(abs(x-50)-117,abs(n-829)-70);
  y=min(y,46+max(0,rim)*1.14);
  const edge=rise(505,590,n)*rise(600,455,flank)*rise(1150,1100,n);
  y=-45+(y+45)*edge;
  const blue=rise(70,165,y)*.72+.23*rise(921,1115,n);
  const moss=rise(122,61,y)*(.59+.41*field(u*.033,v*.018));
  const groove=abs(field((x+.49*n)*.037,.016*n)-.5);
  const value=.30+.63*ribs+.3*cut+.62*(.17-groove)+.17*rise(93,54,y);
  const r=mix(mix(.195,.082,moss)*value,.149,blue);
  const g=mix(mix(.151,.148,moss)*value,.236,blue);
  const b=mix(mix(.133,.084,moss)*value,.322,blue);
  const a=vertex(x,y,n,r,g,b);
  if(!i||!j)continue;
  const l=a-1,t=a-cols-1,tl=t-1;
  const h=k=>pos[3*k+1];
  if(max(h(tl),h(l),h(t),h(a))< -67)continue;
  if(abs(h(tl)-h(a))<abs(h(t)-h(l)))idx.push(tl,t,a,tl,a,l);
  else idx.push(tl,t,l,l,t,a);
 }
 // Groups of dark juniper break up the tree line, fading out before
 // the higher saddles. Use the actual mesh, including jittered vertices.
 const faces=idx.length;
 const fir=[[-.28,.27,.36],[.18,1,.59],[.49,.77,.81],[1,0,1.35]];
 for(let i=0;i<faces;i+=3){
  const a=3*idx[i],b=3*idx[i+1],d=3*idx[i+2];
  const y=(pos[a+1]+pos[b+1]+pos[d+1])/3+47.897;
  if(y<48.25||y>98)continue;
  const x=(pos[a]+pos[b]+pos[d])/3-18,n=563-(pos[a+2]+pos[b+2]+pos[d+2])/3;
  if(n<652||n>1010||abs(x+18)>339||abs(pos[a+1]-pos[b+1])>6)continue;
  const cover=rise(.4,.83,field(.031*x,.021*n))*rise(98,62,y);
  if(rand(i,54)>.40*cover)continue;
  const h=3.7+rand(i,55)*7.3;
  stack(x,y,n,h*.24,h*.24,h,.43,-.17,i,[.029,.093,.076],4,fir);
 }
 pack('宗角禄康 · 湖谷与雪山前缘');
 return scenery;
};

// Glaciated skyline at the back of the pilgrimage. Coordinates in this file
// use positive north; convert to scene -Z once, on writing the vertex buffer.
(function () {
 'use strict';
 const {min,max,abs,sqrt,floor,imul}=Math;
 const sat=x=>min(1,max(0,x)), smooth=x=>x*x*(3-2*x);
 function hash(x,y){
  let h=imul(x,0x632be5ab)^imul(y,0x85157af5);
  h=imul(h^(h>>>16),0x7feb352d);h=imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
 }
 function noise(x,y,mask=-1){
  const a=floor(x),b=floor(y),fx=smooth(x-a),fy=smooth(y-b);
  const x0=a&mask,y0=b&mask,x1=(a+1)&mask,y1=(b+1)&mask;
  return (hash(x0,y0)*(1-fx)+hash(x1,y0)*fx)*(1-fy)
        +(hash(x0,y1)*(1-fx)+hash(x1,y1)*fx)*fy-.5;
 }
 // Hand-drawn divides, spurs and receding hanging valleys. Sample each
 // line as the upper envelope of cones along its *sloping* crest.
 const ribs=[];
 function divide(slope,...points){
  for(let i=1;i<points.length;i++){
   const [x,z,y]=points[i-1],[X,Z,Y]=points[i],dx=X-x,dz=Z-z,dy=Y-y;
   const len=Math.hypot(dx,dz),grade=dy/len;
   ribs.push({x,z,y,ux:dx/len,uz:dz/len,len,dy,grade,slope,
    shift:grade/sqrt(max(.0001,slope*slope-grade*grade)),
    spread:sqrt(max(0,slope*slope-grade*grade))});
  }
 }
 // The high saddle sits behind the red palace, with the highest horn
 // offset to the west so the gold rooflines read against a snowfield.
 divide(1.66,[-166,536,119],[-118,541,174],[-103,527,162],[-81,532,172],[-64,520,198],
  [-51,511,206],[-42,505,233],[-31,515,215],[-22,513,218],[-9,533,191],[9,528,170],[30,549,152]);
 divide(1.96,[-42,505,233],[-48,483,190],[-79,467,160],[-86,444,134],[-111,420,83],[-149,396,27]);
 divide(2.16,[-42,505,233],[-29,475,168],[-19,456,150],[-16,432,107],[8,400,43]);
 divide(2.08,[-22,513,218],[5,489,171],[13,480,149],[43,447,99],[54,422,66],[87,396,14]);
 divide(1.9,[-118,541,174],[-128,510,153],[-160,489,113],[-185,450,74],[-230,432,27]);
 divide(1.63,[-309,507,-4],[-257,503,53],[-232,517,82],[-211,521,96],[-182,549,132],[-166,531,119],[-136,534,124]);
 divide(1.86,[-256,605,66],[-207,595,138],[-188,609,132],[-153,582,167],[-123,598,160],[-75,633,123],[-45,639,114]);
 divide(1.55,[16,575,121],[43,541,154],[58,538,149],[80,552,169],[103,537,201],[126,541,173],
  [150,525,145],[160,530,150],[213,560,110],[230,548,87],[249,556,94],[307,500,-9]);
 divide(2.12,[103,537,201],[109,507,157],[83,476,150],[65,467,124],[69,430,72],[42,412,37]);
 divide(2.03,[83,476,150],[108,457,118],[123,448,98],[148,417,73],[190,406,2]);
 divide(1.9,[150,525,145],[169,491,125],[184,479,109],[207,480,105],[234,457,57],[282,464,14]);
 divide(1.36,[43,635,115],[104,634,163],[168,624,134],[201,601,154],[224,614,146],[259,591,90],[303,596,43]);
 function elevation(x,z){
  const coast=smooth(sat((z-363)/49))*smooth(sat((325-abs(x))/47))*smooth(sat((750-z)/90));
  if(!coast)return -33;
  const a=noise(x*.013+2,z*.014),b=noise(x*.017-8,z*.017+6);
  const u=x+26*a+10*noise(x*.046,z*.041)+3*noise(z*.117,x*.102);
  const v=z+30*b+10*noise(z*.039,x*.034)+3*noise(x*.127,z*.133);
  let h=-42;
  for(let i=0;i<ribs.length;i++){
   const r=ribs[i],dx=u-r.x,dz=v-r.z;
   const along=r.ux*dx+r.uz*dz,side=abs(dx*r.uz-dz*r.ux);
   const q=along+side*r.shift;
   if(q<=0)h=max(h,r.y-r.slope*sqrt(dx*dx+dz*dz));
   else if(q>=r.len)h=max(h,r.y+r.dy-r.slope*sqrt((along-r.len)**2+side**2));
   else h=max(h,r.y+r.grade*along-side*r.spread);
  }
  // Warp the fluting across the talus so gullies fork around the larger ribs.
  const fold=u+.39*v+v*.34*b+.17*x*a-150*b;
  const crag=17*(.164-abs(noise(fold*.052,v*.018)))+
    8*(.181-abs(noise((fold+u)*.066,v*.055)))+
    4.3*noise(u*.177,v*.169);
  return -33+(h+33+crag)*coast;
 }
 const nx=258,nz=152;
 function relief(T){
  const n=nx*nz;
  const p=new Float32Array(n*3),sky=new Uint8Array(n*2),cast=new Float32Array(n);
  const index=new Uint16Array((nx-1)*(nz-1)*6);
  let k=0;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const a=i+j*nx,x=-325+650*(i+.45*(hash(i,j)-.5))/(nx-1);
   const z=363+387*(j+.45*(hash(j,-i)-.5))/(nz-1);
   const h=elevation(x,z);
   p[3*a]=x;p[3*a+1]=h;p[3*a+2]=-z;
   // Horizon to the south-west light. Use a narrow penumbra so the
   // side of a buttress casts a soft shadow into the adjoining ravine.
   const horizon=i&&j?cast[a-nx-1]-1.94:h;
   sky[2*a]=Math.round(255*smooth(sat((h-horizon+6)/10)));
   cast[a]=max(h,horizon);
   if(i&&j){
    const b=a-1,c=a-nx,d=c-1;
    if(max(h,p[3*b+1],p[3*c+1],p[3*d+1])<-25)continue;
    // Follow the smaller height discontinuity instead of a grid diagonal.
    if(abs(p[3*d+1]-h)<abs(p[3*c+1]-p[3*b+1])){
     index[k++]=d;index[k++]=c;index[k++]=a;
     index[k++]=d;index[k++]=a;index[k++]=b;
    }else{
     index[k++]=d;index[k++]=c;index[k++]=b;
     index[k++]=b;index[k++]=c;index[k++]=a;
    }
   }
  }
  for(let j=4;j<nz-4;j++)for(let i=4;i<nx-4;i++){
   const a=j*nx+i,t=3*a+1;
   const level=.25*(p[t+12]+p[t-12]+p[t+12*nx]+p[t-12*nx]);
   sky[2*a+1]=Math.round(255*sat(.56+(p[t]-level)*.065));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('glacier',new T.BufferAttribute(sky,2,true));
  g.setIndex(new T.BufferAttribute(index.subarray(0,k),1));
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
 }
 // Seamless fractal rock field and its finite differences. Filtering at a
 // distance keeps the sunlit ice streaks from shimmering in flight.
 function makeGrain(T){
  const size=128,out=new Uint8Array(size*size*4),field=new Float32Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let f=0,r=0;
   for(let grid=4,w=.87;grid<=64;grid*=2,w*=.58){
    const value=noise(x*grid/size,y*grid/size,grid-1);
    f+=w*value;r+=w*(.175-abs(value));
   }
   const i=y*size+x;
   field[i]=f;out[4*i]=255*sat(f+.5);out[4*i+1]=255*sat(.5+1.54*r);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=y*size+x,dx=field[y*size+((x+1)%size)]-field[y*size+((x+size-1)%size)];
   const dy=field[(i+size)%field.length]-field[(i+field.length-size)%field.length];
   out[4*i+2]=255*sat(.5+2.55*dx);out[4*i+3]=255*sat(.5+2.55*dy);
  }
  const tex=new T.DataTexture(out,size,size,T.RGBAFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
 }
 const vertexShader=`
  attribute vec2 glacier;
  varying vec3 vRock,vN,vWorld;
  varying vec2 vLight;
  void main(){
   vWorld=(modelMatrix*vec4(position,1.)).xyz;vRock=position;vN=normal;vLight=glacier;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
 const fragmentShader=`
  varying vec3 vRock,vN,vWorld;
  varying vec2 vLight;
  uniform sampler2D scree;
  uniform vec3 airTint;
  uniform float nightfall,dusk,storm;
  void main(){
   vec3 p=vRock;
   vec4 granite=texture2D(scree,vec2(p.x-.24*p.z,p.z-p.y*.57)*.012);
   vec4 chute=texture2D(scree,vec2(p.x+.33*p.z+4.*granite.r,p.y*.49-.31*p.z)*.062);
   vec4 crags=texture2D(scree,vec2(p.x-.19*p.y,p.y+.19*p.x-.48*p.z)*vec2(.073,.193));
   vec3 n=normalize(vN+vec3(chute.b-.5,.43*(crags.a-.5),granite.a-.5)*.83);
   float scar=(granite.g-.5)*.68+(chute.g-.5)*.54+(crags.r-.5)*.39;
   float ledge=smoothstep(.28,.69,n.y+.4*scar);
   float mantle=smoothstep(47.,168.,p.y+granite.r*34.-14.+storm*34.);
   float ice=smoothstep(.15,.31,(n.y-.55)+mantle*.52+scar+(1.-vLight.y)*.082);
   ice*=smoothstep(.01,.35,mantle);
   float relief=mix(.61,1.12,vLight.y);
   float steepShade=max(0.,dot(n,normalize(vec3(-.82,.56,.52))));
   float sun=smoothstep(.02,.88,steepShade)*vLight.x;
   float light=(.48+.52*steepShade)*sun*(1.-storm*.89);
   vec3 rock=mix(vec3(.064,.082,.108),vec3(.238,.20,.172),granite.r);
   rock*=.68+crags.r*.55+chute.g*.25;
   rock*=mix(vec3(.54,.72,1.),vec3(1.38,1.23,1.05),light)*relief;
   vec3 shadow=vec3(.22,.387,.65)*(.77+ledge*.22);
   vec3 snow=shadow*relief+light*vec3(1.29,1.10,.80);
   snow=mix(snow,vec3(.15,.138,.305)*relief+light*vec3(1.68,.635,.25),dusk);
   snow=mix(snow,vec3(.028,.061,.126)*relief+light*vec3(.158,.22,.31),nightfall);
   rock*=mix(vec3(1.),vec3(.84,.61,.72),dusk);
   rock*=mix(vec3(1.),vec3(.085,.145,.25),nightfall);
   vec3 colour=mix(rock,snow,ice);
   float d=length(cameraPosition-vWorld);
   float valley=1.-smoothstep(-20.,142.,p.y);
   float depth=d*(.00051+.00037*valley+storm*.00145);
   float haze=1.-exp(-depth*depth);
   haze+=valley*(.18+.09*(granite.r-.5))*(1.-haze);
   gl_FragColor=vec4(mix(colour,airTint,haze),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`;
 // Software canvas has no shader stage. Sample the very same ridge grid
 // and its horizon map on first use, baking ice light into vertex colours.
 // This proxy is never attached to the WebGL scene.
 function snowCanvas(T,source,nx,nz){
  const {position:p,normal:n,glacier:g}=source.attributes;
  const pos=[],rgb=[],indices=[],stride=2,cols=Math.ceil(nx/stride);
  for(let j=0;j<nz;j+=stride)for(let i=0;i<nx;i+=stride){
   const k=j*nx+i,a=pos.length/3;
   const h=p.getY(k),l=n.getX(k),u=n.getY(k),v=n.getZ(k);
   pos.push(p.getX(k),h,p.getZ(k));
   const rock=.11+.064*hash(i,j);
   const sky=g.getX(k),relief=.61+.51*g.getY(k);
   const sun=smooth(sat((-.82*l+.56*u+.52*v-.02)/.86))*sky;
   const mantle=smooth(sat((h+noise(i*.073,j*.073)*36-49)/108));
   const vein=noise(i*.19+.32*noise(i*.31,j*.17),j*.085);
   const ice=smooth(sat((u+mantle*.61+.56*vein-.72)/.27))*smooth(sat(mantle/.32));
   const shade=relief*(.72+.35*u+.32*vein),haze=.11+.31*smooth(sat((138-h)/125));
   const channel=(base,glow,mist)=>(rock*shade*(.62+.62*sun)*(1-ice)+(base*shade+glow*sun)*ice)*(1-haze)+mist*haze;
   rgb.push(channel(.23,.89,.48),channel(.39,.77,.65),channel(.62,.57,.75));
   if(!i||!j)continue;
   const t=a-cols,b=a-1,d=t-1;
   if(max(h,pos[3*t+1],pos[3*b+1],pos[3*d+1])< -20)continue;
   if(abs(pos[3*d+1]-h)<abs(pos[3*t+1]-pos[3*b+1]))indices.push(d,t,a,d,a,b);
   else indices.push(d,t,b,b,t,a);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(indices);
  return {geometry,material:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})};
 }
 function create(T,parent,world){
  const uniforms={scree:{value:makeGrain(T)},airTint:{value:new T.Color(0xc3dadc)},
   nightfall:{value:0},dusk:{value:0},storm:{value:0}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,fog:false});
  const mountain=new T.Mesh(relief(T),material);
  mountain.name='North range · glacial ridges';
  mountain.layers.set(1);
  let atmosphere,proxy;
  mountain.userData.canvasProxy=()=>proxy||(proxy=snowCanvas(T,mountain.geometry,nx,nz));
  mountain.onBeforeRender=(_,scene)=>{
   if(!atmosphere)atmosphere=(world?.scene||scene).getObjectByName('Continuous horizon sky')?.material?.uniforms;
   if(atmosphere){
    uniforms.nightfall.value=atmosphere.night.value;
    uniforms.storm.value=atmosphere.overcast.value;
    uniforms.dusk.value=atmosphere.sunHeight.value<.2?1-atmosphere.overcast.value:0;
    uniforms.airTint.value.copy(atmosphere.horizon.value);
   }else if(scene.fog)uniforms.airTint.value.copy(scene.fog.color);
  };
  parent.add(mountain);
  return mountain;
 }
 window.SnowPeaks={create};
})();

/* Visual counterpart to the shared Shöl walk mesh. Nothing in this file
   changes the avatar position: the same scene and controller span all courts. */
(function(){
 'use strict';
 function create(T,root,cameraObstacles){
  const plan=window.TempleNavigation.palacePlaza;
  const {base,floor,flights,rim}=plan;
  const {abs,min,max,sin,cos,PI}=Math;
  const pack=()=>({p:[],c:[],uv:[],indices:[]}),paving=pack(),stone=pack(),timber=pack();
  let seed=8203;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  const color=new T.Color();
  // Points below are [east,north,elevation] in the survey space.
  function quad(b,a,d,e,f,h,gain=1){
   const first=b.p.length/3;
   color.set(h).multiplyScalar(gain);
   for(const [x,n,y] of [a,d,e,f]){
    b.p.push(x,y+base,-n);b.c.push(color.r,color.g,color.b);b.uv.push(x*.175+y*.19,n*.175+y*.14);
   }
   b.indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  function block(b,a,d,e,f,bottom,top,h){
   const low=typeof bottom==='number'?[bottom,bottom,bottom,bottom]:bottom;
   const high=typeof top==='number'?[top,top,top,top]:top;
   const pts=[a,d,e,f];
   const bot=pts.map(([x,n],i)=>[x,n,low[i]]);
   const cap=pts.map(([x,n],i)=>[x,n,high[i]]);
   quad(b,...cap,h);
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    quad(b,bot[j],bot[k],cap[k],cap[j],h,j%2?.78:.87);
   }
  }
  function camera(l,h,a,b,y0,y1){
   cameraObstacles.push({x:(l+h)/2,z:-(a+b)/2,y:base+(y0+y1)/2,hx:(h-l)/2,hz:(b-a)/2,hy:(y1-y0)/2});
  }
  // The rooms install their own cut wall pieces, so this list must never
  // include their bounding boxes.
  for(const [l,h,a,b,y] of [...plan.solids,...plan.colonnade]){
   const rooms=window.TempleNavigation.sholRooms;
   if(rooms&&rooms.indoors((l+h)/2,-(a+b)/2))continue;
   camera(l,h,a,b,-.035,y);
  }
  for(const [l,h,a,b,y] of rim){
   block(stone,[l,a],[h,a],[h,b],[l,b],-.42,y-.11,0xd8c1a6);
   block(timber,[l,a],[h,a],[h,b],[l,b],y-.11,y,0x893225);
  }
  // Stone skirts on the two exposed southern returns.
  for(const [l,h] of [[-162,-22.9],[22.9,157]]){
   quad(stone,[l,325.45,-35-base],[h,325.45,-35-base],[h,325.45,floor],[l,325.45,floor],0x948172);
  }
  // Continuous pale mortar base. A softly graded, low-contrast surface
  // fits under the original axial pavers and the separate courtyard slabs.
  // Divide the run into strips for texture stability and world culling.
  for(let n=325.45;n<411.5;n+=2.3){
   const end=min(411.5,n+2.3),w=2.86,advance=(n-325.45)/2.3;
   for(let k=0;k<113;k++){
    const x=-162+w*k;
    if(x>=157)break;
    const x2=min(157,x+w);
    const h=x< -22||x>22?0xcdb89c:0xd8c6ad;
    const shade=.90+.085*random()+.045*sin(x*.34+n*.13)+.035*sin(advance*.41);
    const ao=min(1,.63+.17*min(abs(n-338),abs(n-334),abs(x+162),abs(x-157),abs(n-411)));
    quad(paving,[x,n,floor],[x2,n,floor],[x2,end,floor],[x,end,floor],h,shade*ao);
   }
  }
  // Rebuild the two climbs from their walking profiles. Each flight stops
  // on a common cross section with its return. No second floor, coplanar
  // patch or closed box end sits under the player's feet at the seam.
  const stoneTints=[0xb8a48f,0xb59f88,0xbba992,0xb7a18c,0xb4a08d];
  const tint=()=>stoneTints[Math.floor(random()*stoneTints.length)];
  const add=([x,n],[u,v],s=1)=>[x+s*u,n+s*v];
  const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  const unit=([x,n])=>[x/Math.hypot(x,n),n/Math.hypot(x,n)];
  const pos=(p,y)=>[p[0],p[1],y];
  const wall=.365;
  // The four points of a cross section run from the outside of the
  // right-hand coping to the outside of the left-hand one.
  function section(center,normal,w){
   return [-w-wall,-w,w,w+wall].map(d=>add(center,normal,d));
  }
  // South elevation and the east ascent. The coping is built in level
  // masonry courses. Only the stair bed follows the slope. The inner edge
  // is shared with the full tread and the outside follows the same mitre.
  function rail([a,b],[c,d],y,Y,end=false,last=null){
   const stripe=(l,h,color,gain=1)=>{
    quad(stone,pos(a,y+l),pos(c,Y+l),pos(c,Y+h),pos(a,y+h),color,gain);
    quad(stone,pos(d,Y+l),pos(b,y+l),pos(b,y+h),pos(d,Y+h),color,gain);
   };
   quad(stone,pos(b,-1.94),pos(b,y-.45),pos(d,Y-.45),pos(d,-1.94),0xd4bb9f);
   stripe(-.45,.465,0xede1cc,.973+random()*.027);
   stripe(.465,.502,0xbaa186);
   stripe(.502,.799,0x852e22,.92+random()*.08);
   stripe(.799,.843,0x56241e);
   stripe(.843,.96,0xe3cfad);
   quad(timber,pos(a,y+.96),pos(b,y+.96),pos(d,Y+.96),pos(c,Y+.96),0xf1dfc4,.95+.05*random());
   if(last!==null&&Math.abs(last-y)>.0001){
    const hi=max(last,y),lo=min(last,y)+.96;
    const face=(l,h,col)=>{if(h>l)quad(stone,pos(a,l),pos(b,l),pos(b,h),pos(a,h),col)};
    face(lo,hi+.843,0x782a21);face(max(lo,hi+.843),hi+.96,0xe3cfad);
   }
   if(end)quad(stone,pos(a,y-.45),pos(a,y+.96),pos(b,y+.96),pos(b,y-.45),0xe9d7bb);
  }
  function rails(A,B,y,Y,end=false,last=null){
   rail([A[1],A[0]],[B[1],B[0]],y,Y,end,last);
   rail([A[2],A[3]],[B[2],B[3]],y,Y,end,last);
  }
  // All seams below split the surface itself. There are no floating decals.
  function pave([,a,b],[,c,d],y,split){
   let p=a,q=c;
   for(const t of [split,.5+split*.55,1]){
    const r=mix(a,b,t),s=mix(c,d,t);
    quad(stone,pos(p,y),pos(q,y),pos(s,y),pos(r,y),tint());p=r;q=s;
   }
  }
  // Split each convex stone once at a joint. The cut edge belongs to
  // both neighbours with the same coordinates, even on a curved return.
  function divide(poly,k,value,sign=1){
   const sides=[[],[]];
   let p=poly.at(-1);
   for(const q of poly){
    if((p[k]-value)*(q[k]-value)<0){
     const point=mix(p,q,(value-p[k])/(q[k]-p[k]));
     point[k]=value;
     for(const side of sides)side.push(point);
    }
    if((q[k]-value)*sign<=0)sides[0].push(q);
    if((q[k]-value)*sign>=0)sides[1].push(q);
    p=q;
   }
   return sides;
  }
  function slab(poly,y,h){
   if(poly.length<3)return;
   color.set(h);
   const first=stone.p.length/3;
   for(const [x,n] of poly){
    stone.p.push(x,y+base,-n);stone.c.push(color.r,color.g,color.b);stone.uv.push(x*.175,n*.175);
   }
   for(let i=2;i<poly.length;i++)stone.indices.push(first,first+i-1,first+i);
  }
  // Stagger the flagstones across the sweep, independent of how many
  // segments were used for the wall. No visible radial fan of triangles.
  function landing(poly,y){
   const row=Math.floor(min(...poly.map(p=>p[1]))/.74);
   for(let j=row;poly.length>=3;j++){
    let strip;
    [strip,poly]=divide(poly,1,(j+1)*.74);
    const col=Math.floor(min(...strip.map(p=>p[0]))/1.32-(j%2)*.5);
    for(let k=col;strip.length>=3;k++){
     let tile;
     [tile,strip]=divide(strip,0,(k+1+(j%2)*.5)*1.32);
     slab(tile,y,stoneTints[Math.abs((k*337+j*71)^(j*29+k))%stoneTints.length]);
    }
   }
  }
  function riser(a,b,y,Y){
   if(Y-y<.00001)return;
   const lip=Y-min(.034,(Y-y)*.45);
   quad(stone,pos(a,y),pos(b,y),pos(b,lip),pos(a,lip),0x8c7966);
   quad(stone,pos(a,lip),pos(b,lip),pos(b,Y),pos(a,Y),0xa89176);
  }
  // The surveyed east path changes pitch 23 m before each bend.
  // Discard the original buried steps below the two level returns.
  const east=[[-4,406,.09],[76,444,24],[16,470,42],[71.4,505.2,62]];
  const climb=east.slice(1).map(([X,N,H],i)=>{
   const [x,n,y]=east[i],length=Math.hypot(X-x,N-n),cut=length-23;
   const dx=(X-x)/length,dn=(N-n)/length,rise=H-y;
   const span=i===2?12:18,top=i===2?62.024:H+2.584;
   const start=i?5:0,end=cut+span,steps=[],count=[152,115,127][i];
   const from=y+rise*cut/length+.078,lip=i?y+2.584:y;
   let s=start,h=lip;
   for(let k=0;k<count&&s<cut-.002;k++){
    const e=min(cut-.002,length*(k+1)/count-.006);
    if(e<=start)continue;
    const Y=max(lip,y+rise*(k+1)/count);
    steps.push({s,h,e,H:Y,count:1});
    s=e;h=Y;
   }
   steps.push({s:cut-.002,h:from,e:end-.002,H:top,count:[56,57,45][i]});
   return {x,n,dx,dn,length,start,end,steps};
  });
  function run(f,main){
   const {x,n,dx,dn,start,end,steps}=f;
   const width=s=>main?min(2.26,1.79+.08*min(end-s,start?s-start:20)):1.865;
   const at=s=>section([x+dx*s,n+dn*s],[-dn,dx],width(s));
   let prev=steps[0].h,first=true,coping=prev;
   const top=steps.at(-1).H,tiers=max(1,Math.ceil((top-prev)/.43));
   const drop=(top-prev)/tiers,datum=prev;
   for(const q of steps){
    const depth=(q.e-q.s)/q.count,rise=(q.H-q.h)/q.count;
    // Match palaceCap: ease two equal treads into the longer first landing.
    const tail=f===climb[0]&&q===steps.at(-1)?q.count-3:q.count;
    const edge=j=>j===q.count?(q===steps.at(-1)?end:q.e):q.s+depth*(j>tail?tail+(j-tail)*.75:j);
    for(let j=0;j<q.count;j++){
     const A=at(edge(j)),B=at(edge(j+1)),y=q.h+rise*(j+1);
     riser(A[1],A[2],prev,y);
     pave(A,B,y,.235+.15*random());
     const lip=drop?datum+drop*Math.round(((prev+y)*.5-datum)/drop):datum;
     rails(A,B,lip,lip,first&&!start,coping);
     coping=lip;prev=y;first=false;
    }
   }
   return {a:at(start),b:at(end),h:prev,dir:[dx,dn],tip:[x+dx*f.length,n+dn*f.length]};
  }
  const flags=[];
  // The western route has round walkable pads. Trace their outside edges
  // with the pole/rail on the far side of the walkable disc. The first
  // wall clears the watchtower; the top one follows the lookout edge.
  function rimPoint(f,p,q,side,outer,t,lookout=false){
   const [x,n]=f.tip;
   const a=Math.atan2(p[1]-n,p[0]-x),b=Math.atan2(q[1]-n,q[0]-x);
   let span=b-a;
   if(span*side<0)span+=side*PI*2;
   const near=min(t,1-t),join=max(0,1-near*8);
   const theta=a+span*(t-.12*sin(t*2*PI));
   const m=outer?wall:0,r0=Math.hypot(p[0]-x,p[1]-n);
   const r=3.88+m+(r0-3.88-m)*join*join;
   const v=add(f.tip,[cos(theta),sin(theta)],r);
   if(x===-109)v[0]=max(v[0],x-3.54-m*.66);
   if(lookout)v[1]=min(v[1],n+2.15+m);
   return v;
  }
  function turn(f,g,main){
   // Surveyed endpoints stay fixed. A circular inner heel and a broader
   // tangent outer sweep form a single eased stone landing. Extend the
   // shoulder to cover the full walkable width even on the outer curve.
   const side=Math.sign(f.dir[0]*g.dir[1]-f.dir[1]*g.dir[0]);
   const u=unit(add(f.dir,g.dir,-1)),v=unit(add(f.dir,g.dir));
   const angle=Math.acos(f.dir[0]*g.dir[0]+f.dir[1]*g.dir[1]);
   const radius=(main?5:4)/Math.tan(angle/2),k=4/3*Math.tan(angle/8);
   const center=add(f.b[1],[-f.dir[1],f.dir[0]],side*radius+(main?1.79:1.865));
   const cubic=(a,b,c,d,t)=>mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t);
   const slice=t=>f.b.map((p,j)=>{
    const q=g.a[j],outer=side*(j-1.5)<0;
    const r=Math.hypot(p[0]-center[0],p[1]-center[1]);
    if(!main&&outer)return rimPoint(f,p,q,side,j===0||j===3,t);
    const stretch=outer?2.65:0;
    const m=add(center,u,r+stretch),l=r*k+stretch*.45,w=r*k+stretch*.56;
    return t<.5?cubic(p,add(p,f.dir,l),add(m,v,-w),m,t*2):cubic(m,add(m,v,w),add(q,g.dir,-l),q,t*2-1);
   });
   let A=f.b;
   for(let j=1;j<=24;j++){
    const B=j===24?g.a:slice(j/24);
    if(j===6)flags.push(side>0?mix(B[0],B[1],.5):mix(B[2],B[3],.5));
    landing([A[1],B[1],B[2],A[2]],f.h);
    rails(A,B,f.h,f.h);A=B;
   }
  }
  const right=climb.map(f=>run(f,true)),left=flights.map(f=>run(f,false));
  for(const group of [right,left])for(let j=1;j<group.length;j++)turn(group[j-1],group[j],group===right);
  window.PalacePlaza.switchbacks=flags;
  // East Gate apron. The final diagonal tread shares its full edge with
  // the landing, followed by the original timber threshold at x=69.71.
  {
   const {b:A,h}=right[2];
   // The two cheek walls used to pinch to different corners and stop
   // at an unguarded drop. Carry the splay onto a square landing, run a
   // true return to each jamb, and leave the full east threshold clear.
   const B=[[65.58,499.30],[65.47,499.665],[62.14,501.84],[61.775,502.01]];
   const SW=[62.14,501.84],NW=[62.14,509.53],NE=[69.71,509.53];
   const SE=[69.71,499.665];
   landing([A[1],B[1],SW,A[2]],h);
   landing([B[1],SE,NE,NW,SW],h);
   rails(A,B,h,h);
   const rim=[[B[1],B[0]],[SE,[70.075,499.30]],[[69.71,505.84],[70.075,505.84]]];
   const inner=[[SW,B[3]],[NW,[61.775,509.895]],[NE,[69.71,509.895]]];
   for(const line of [rim,inner]){
    for(let j=1;j<line.length;j++)rail(line[j-1],line[j],h,h);
    const [a,b]=line.at(-1);quad(stone,pos(a,h-.015),pos(b,h-.015),pos(b,h+.96),pos(a,h+.96),0xe4d8c1);
   }
   quad(stone,pos(SE,-1.94),pos(SE,h),pos(NE,h),pos(NE,-1.94),0xdac8a8);
  }
  // West lookout. Draw a rounded head with a flat facing along the
  // northern limit, leaving the entire arrival accessible.
  {
   const f=left[2],{b:A,h,tip:[x,n]}=f;
   const mid=mix(A[1],A[2],.5);
   let a=A[1],b=A[0];
   for(let j=1;j<=36;j++){
    const c=j===36?A[2]:rimPoint(f,A[1],A[2],1,false,j/36,true);
    const d=j===36?A[3]:rimPoint(f,A[0],A[3],1,true,j/36,true);
    landing([mid,a,c],h);
    // Split the old stone rail at the west gate. Keep its entire
    // curved landing and trim both inner and outer edges to the jambs.
    const gap=1.92;
    if((a[1]+c[1])*.5<n+1.68||Math.max(a[0],c[0])<=x-gap||Math.min(a[0],c[0])>=x+gap)rail([a,b],[c,d],h,h);
    else for(const w of [x-gap,x+gap]){
      if((a[0]-w)*(c[0]-w)>=0)continue;
      const t=(w-a[0])/(c[0]-a[0]),u=mix(a,c,t),v=[w,n+2.15+wall];
      if(Math.abs(a[0]-x)>gap)rail([a,b],[u,v],h,h);else rail([u,v],[c,d],h,h,true);
    }
    a=c;b=d;
   }
   for(const a of [-3.5,1.92])camera(x+a,x+a+1.58,n+2.16,n+2.49,h,h+.98);
  }
  function bake(b,name){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   g.setIndex(b.indices);g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   const mesh=new T.Mesh(g,m);mesh.name=name;mesh.layers.set(1);mesh.receiveShadow=true;root.add(mesh);
   return m;
  }
  // Sweep both new sets of stairs once, without any old cutouts. The
  // existing city camera index already owns the exterior and the courtyard.
  let barriers;
  function protect(eye,end){
   if(eye.z> -394||eye.z< -517||!window.PotalaSafety)return;
   if(!barriers){
    const positions=new Float32Array((stone.indices.length+timber.indices.length)*3);
    let k=0;
    for(const b of [stone,timber])for(const j of b.indices){
     positions[k++]=b.p[j*3];positions[k++]=b.p[j*3+1];positions[k++]=b.p[j*3+2];
    }
    barriers=window.PotalaSafety.build({positions});
   }
   end.copy(barriers.constrain(eye,end,.19));
  }
  const stoneGround=bake(paving,'Shöl · court paving');
  bake(stone,'Shöl · stone switchbacks');
  bake(timber,'Shöl · switchback coping');
  if(window.TempleAssets?.texture)window.TempleAssets.texture(T,'assets/entrance-step-paving.jpg').then(tex=>{
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
   stoneGround.map=tex;stoneGround.color.setScalar(2.82);stoneGround.needsUpdate=true;
  }).catch(()=>{});
  return {protect};
 }
 window.PalacePlaza={create};
})();

/* Ground-level rooms of Shöl share the player's terrain, renderer and camera.
   PTL1 furnishings stream only while approaching their building. */
(function(){
 'use strict';
 const L=window.TempleNavigation?.sholRooms;
 if(!L)return;
 const {sin,cos,abs,PI,min,max,hypot}=Math;
 // Cut the corresponding openings in BOTH original exterior detail levels
 // before the exterior gets its shared camera acceleration structure.
 globalThis.sholCuts=L.doors.map(({x,n,side,w,y})=>{
  const u=side?.88:w*.5+.018,v=side?w*.5+.018:.88;
  return [x-u,x+u,y-.012,y+2.85,-n-v,-n+v];
 });
 // The exported mountain and bastions overlap the foundations in this
 // part of the site. Excavate only the clear interior of each new store.
 globalThis.sholVoids=L.rooms.filter(a=>a.id>=L.added||L.lofts.some(t=>t.id===a.id)).map(({id,l,r,f,b,y,h})=>{
  // Leave the taper of all three corner towers intact at the upper
  // window row. The PTL shell recedes up to .34 m at roof level.
  const rim=id>=19&&id<=21?.402:id===17||id===18?.195:.158;
  return [l+rim,r-rim,y-.031,(L.lofts.find(t=>t.id===id)?.top??(y+h))+.042,-b+rim,-f-rim];
 });
 // Cut the rock along the paths only; retain unrelated buildings and the
 // existing switchbacks. The solid stone roadbed closes each excavation.
 const laneCuts=[];
 for(const {x,n,y} of L.pads){
  const r=L.roadWidth-.16;
  laneCuts.push([x-r,x+r,y-.16,y+5.1,-n-r,-n+r]);
 }
 const towerCuts=laneCuts.slice();
 for(const {x,n,y,dx,dn,len,h} of L.lanes){
  const X=x+dx*len,N=n+dn*len,r=L.roadWidth-.16;
  laneCuts.push([min(x,X)-abs(dn)*r-.17,max(x,X)+abs(dn)*r+.17,y-.16,y+h+5.1,
    -max(n,N)-abs(dx)*r-.17,-min(n,N)+abs(dx)*r+.17]);
  // Two paths cross the old switchback watchtowers. Follow the pitch
  // here so the passage leaves a lintel on both sides of each tower.
  const count=max(1,Math.ceil(h/.86)),a=abs(dn)*r+.17+abs(dx)*len/(2*count),
   b=abs(dx)*r+.17+abs(dn)*len/(2*count);
  for(let j=0;j<count;j++){
   const t=len*(j+.5)/count,X=x+t*dx,N=n+t*dn;
   towerCuts.push([X-a,X+a,y+h*j/count-.16,y+h*(j+1)/count+6.32,-N-b,-N+b]);
  }
 }
 globalThis.sholLanes=laneCuts;
 globalThis.sholTowerCuts=towerCuts;
 function create(T,parent,obstacles){
  const root=new T.Group();
  root.name='雪城 · 庭院与民居';parent.add(root);
  const cube=new T.BoxGeometry(1,1,1),material=new T.MeshLambertMaterial({emissive:0x15110d});
  const metal=0xcfa752,ink=0x332225,wood=0x673529,red=0x812a21,blue=0x295057;
  const temp=new T.Object3D(),color=new T.Color();
  const paintings=new Map(),cloth=new T.PlaneGeometry(1,1);
  // A few scrolls in the residential and printing rooms, in their original
  // proportions. Defer texture uploads until the player reaches this court.
  function scroll(group,key,x,y,z,angle,w,h){
   let record=paintings.get(key);
   if(!record){
    const mat=new T.MeshBasicMaterial({color:0xfff1de,toneMapped:false});mat.visible=false;
    record={mat,key,groups:[],pending:false,retry:0};
    paintings.set(key,record);
   }
   record.groups.push(group);
   const obj=new T.Mesh(cloth,record.mat);
   obj.layers.set(1);obj.name=key;
   obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.set(w,h,1);group.add(obj);
  }
  function batch(group){
   const pieces=[];
   function box(x,y,z,w,h,d,c,yaw=0,gx=0,gz=0){pieces.push([x,y,z,w,h,d,c,yaw,gx,gz])}
   function finish(){
    if(!pieces.length)return;
    const m=new T.InstancedMesh(cube,material,pieces.length);m.layers.set(1);
    pieces.forEach(([x,y,z,w,h,d,c,yaw,gx,gz],i)=>{
     temp.position.set(x,y,z);temp.rotation.y=yaw;temp.scale.set(w,h,d);temp.updateMatrix();
     if(gx)temp.matrix.elements[1]=w*gx;
     if(gz)temp.matrix.elements[9]=d*gz;
     m.setMatrixAt(i,temp.matrix);m.setColorAt(i,color.set(c));
    });
    m.computeBoundingSphere();group.add(m);
   }
   return {box,finish};
  }
  function solid(x,y,n,hx,hy,hn,dynamic=false){
   const o={x,y,z:-n,hx,hy,hz:hn,dynamic};obstacles.push(o);return o;
  }
  // Inclined footpaths. The same endpoints, riser counts and landing
  // dimensions are used by both the server and the renderer.
  // Seal the underside of the existing cut terrain with a second, recessed
  // rock surface. Limit it by the actual grades, landings and door floors.
  function bedrock(){
   const nx=174,nz=54,pos=[],rgb=[],tri=[];
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=-174+i*2,n=400+j*2;
    let cap=45.6+max(0,n-411)*.535;
    for(const v of L.lanes){
     const t=min(v.len,max(0,(x-v.x)*v.dx+(n-v.n)*v.dn));
     const d=hypot(x-v.x-t*v.dx,n-v.n-t*v.dn);
     cap=min(cap,v.y+v.h*t/v.len-3.45+max(0,d-3)*.48);
    }
    for(const r of L.rooms){
     const d=hypot(max(0,r.l-x,x-r.r),max(0,r.f-n,n-r.b));
     cap=min(cap,r.y-2.84+max(0,d-2)*.53);
    }
    const ripple=.53*sin(x*.47+n*.12)+.52*cos(n*.42-x*.11)+.31*sin(3*x-2*n);
    const rim=min(i,nx-i,j,nz-j);
    const Y=cap-1.38+ripple-max(0,4-rim)*9.5;
    pos.push(x,Y,-n);
    color.set(ripple<-.3?0x95765a:ripple<.35?0xa08564:0x93905b);
    rgb.push(color.r,color.g,color.b);
    if(i&&j){const k=j*(nx+1)+i;tri.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)}
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.setIndex(tri);geo.computeVertexNormals();
   const rock=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
   rock.name='雪城 · 山岩衬底';rock.layers.set(1);root.add(rock)
  }
  bedrock();
  const paths=[],stone=[0xc5ab8e,0xbd9f7f,0xd3b697,0xb6987c,0xbca186];
  const width=L.roadWidth;
  function segment(cx,cn,len){
   const g=new T.Group(),{box,finish}=batch(g);
   g.position.set(cx,0,-cn);g.name='雪城 · 山腰石径';root.add(g);
   paths.push({g,cx,cn,len});
   return {finish,part:(x,n,y,w,d,h,c,gx=0,gz=0)=>box(x-cx,y,cn-n,w,h,d,c,0,gx,gz)};
  }
  function border(part,x,n,y,across,len,foot){
   const band=(level,d,h,c)=>part(x,n,y+level,across?len-.005:d,across?d:len-.005,h,c);
   band((foot+.72)/2,.252,.72-foot,0xd8c4a3);
   band(.785,.264,.13,0x8b3425);
   band(.887,.292,.075,0xf1dfba);
  }
  for(const {x,n,y,open} of L.pads){
   const {part,finish}=segment(x,n,0);
   part(x,n,y-3.66,width*2-.027,width*2-.027,7.2,0xab8d6c);
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    part(x+(i-1.5)*width*.5,n+(j-1)*width*2/3,y-.036,width*.5-.004,width*2/3-.004,.072,stone[(i*3+j)%5]);
   }
   for(const [dx,dn] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(open.includes(dx+dn*2))continue;
    const X=x+dx*(width-.123),N=n+dn*(width-.123);
    border(part,X,N,y,!!dn,width*2,-.09);
    solid(X,y+.44,N,dx?.145:width,.47,dn?.145:width);
   }
   const west=abs(x+114.65)<.01&&abs(n-451)<.01;
   const vault=west||abs(x-83.6)<.01&&abs(n-446.2)<.01||x>144&&n>420;
   if(vault){
    part(x,n,y+3.202,2*width+.014,2*width+.014,.262,wood);
    for(const t of [-.97,0,.97])part(x,n+t,y+2.99,2*width,.166,.16,0x723526);
   }
   // Fill the exposed returns, leaving every opening at its original size.
   for(const [dx,dn]of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(open.includes(dx+2*dn))continue;
    const X=x+dx*(width-.078),N=n+dn*(width-.078);
    const backing=vault||x>144||n>449&&dn>0;
    if(!backing)continue;
    const span=width*2-.018,side=!!dx;
    const panel=(offset,u,q,w,d,h,c)=>part(X-dx*offset+dn*u,N-dn*offset+dx*u,y+q,side?d:w,side?w:d,h,c);
    panel(0,0,2.016,span,.159,2.275,0xe0bc90);
    panel(.03,0,3.12,span+.06,.239,.202,wood);
    panel(.038,0,2.948,span+.023,.177,.12,0x812f23);
    panel(.056,0,2.876,span-.051,.154,.04,metal);
    panel(.081,0,1.887,1.54,.076,1.412,wood);
    panel(.129,0,1.887,1.418,.036,1.276,0xe2bf84);
    for(let i=-2;i<=2;i++)panel(.166,.236*i,1.887,.036,.048,1.289,wood);
    for(let i=-1;i<=1;i++)panel(.166,0,1.887+i*.322,1.48,.048,.042,wood);
    panel(.148,0,1.141,1.69,.199,.103,red);
   }
   finish();
  }
  for(const {x,n,y,dx,dn,len,h,steps} of L.lanes){
   const {part,finish}=segment(x+dx*len/2,n+dn*len/2,len);
   const count=max(steps,Math.ceil(len/1.14)),tread=len/count;
   // Long level stretches are coursed as flagstones instead of a single box.
   for(let j=0;j<count;j++){
    const t=tread*(j+.5),X=x+dx*t,N=n+dn*t,H=y+h*Math.ceil((j+1)*steps/count)/steps;
    const s=dx?tread:width*2,v=dn?tread:width*2;
    part(X,N,H-4.146,s-.017,v-.017,8.18,0x8d765d);
    part(X,N,H-.062,s,v,.124,stone[(j+steps)%5]);
    if(h)part(X-dx*(tread*.5-.02),N-dn*(tread*.5-.02),H-.042,dx?.044:s-.025,dn?.044:v-.025,.044,0xe0cbac);
   }
   // One continuous inclined retaining wall and coping. The local Z axis
   // points south, so the northing component has the opposite sign.
   const pitch=h/len,upX=dx*pitch,upZ=-dn*pitch;
   function along(t,u,level,length,thick,height,color,grade=true){
    part(x+dx*t+dn*u,n+dn*t+dx*u,y+t*pitch+level,
      dx?length:thick,dx?thick:length,height,color,grade?upX:0,grade?upZ:0)
   }
   for(const side of [-1,1]){
    const u=(width-.123)*side;
    for(const [v,w,H,c]of [[-1.62,.254,4.68,0xd7c29e],[.737,.264,.034,0x643225],[.7983,.275,.088,0x8e3927],[.886,.294,.084,0xf4e1be]]){
     along(len/2,u,v,len+.006,w,H,c)
    }
   }
   // Stone facing and timber soffits where the western and eastern stairs
   // pass through the original towers. The remaining flights stay open.
   let a=0,b=0;
   if(dx===0&&abs(x+114.65)<.01&&n>435&&n<436){a=1.65;b=len}
   if(abs(x-83.6)<.01&&dn===1){
    a=max(0,436-n);b=min(len,455-n);
   }
   if(abs(n-446.2)<.01&&dx===1||x>143.9&&n<423){a=0;b=len}
   if(b>a+.01){
    const span=b-a,t=(a+b)/2;
    for(const side of [-1,1]){
     const u=side*(width-.081);
     along(t,u,1.992,span+.014,.172,2.237,0xe2c6a0);
     along(t,u-side*.081,2.811,span+.005,.093,.233,0x7f3426);
     along(t,u-side*.091,2.672,span-.015,.114,.038,0xe6ab56);
     along(t,u-side*.08,1.022,span,.11,.108,0x753224);
    }
    along(t,0,3.207,span+.02,width*2+.03,.274,0x563022);
    const beams=max(1,Math.ceil(span/2.28));
    for(let i=0;i<=beams;i++){
     const at=a+.09+(span-.18)*i/beams;
     along(at,0,2.974,.167,width*2-.15,.223,0x642d21,false);
     along(at,0,2.852,.147,width*2-.18,.044,0x1f6257,false);
     for(const s of [-1,1]){
      along(at,s*1.086,1.90,.133,.121,1.958,0x852e1b,false);
      along(at,s*1.069,2.617,.162,.156,.05,0xe9b55c,false);
     }
    }
   }
   // Break camera boxes into small lengths so their downhill ends do
   // not obscure the view on steep runs.
   const bites=max(1,Math.ceil(h/.58)),size=len/bites;
   for(const side of [-1,1])for(let j=0;j<bites;j++){
    const t=size*(j+.5),span=width-.123;
    solid(x+dx*t+dn*span*side,y+h*t/len+.45,n+dn*t+dx*span*side,
     dx?size/2:.146,.52+h/(2*bites),dn?size/2:.146);
   }
   finish();
  }
  // Each room has its own set of accessories. Stay within the wall's
  // existing clearance so the new shelves cannot obstruct a walking line.
  const rooms=[
   'tea cloth','cloth lamp','lamp','tea','cloth tea lamp','ledger ink',
   'block ledger','block ink','ink ledger','mint lamp ledger','block ink ledger',
   'lamp tea','cloth tea','cloth lamp','ink block lamp','copper tea','cloth tea lamp',
   'ledger lamp','tea ledger','cloth copper','lamp ledger cloth','ledger ink tea',
   'mint copper','copper mint ledger',
   'block ink ledger','ink ledger lamp','cloth block','tea lamp','ledger tea ink',
   'lamp tea cloth','mint ledger copper','cloth tea ledger','ledger lamp tea'
  ].map(s=>s.split(' '));
  const ivory=0xead1a3,copper=0xb96a3e,jade=0x447268;
  const palettes=[[red,blue,metal],[blue,red,ivory],[0x8e442d,jade,metal],
    [0x512c39,0xa8592a,ivory],[jade,ink,0xe2af59],[0x612820,0x405777,metal]];
  const glazed=new T.MeshLambertMaterial({vertexColors:true,emissive:0x16130e,side:T.DoubleSide});
  // Small objects use the same geometry and materials as the palace. Do not
  // request them until the visitor actually approaches their specific shelf.
  const votives=[];
  function closeDisplay(parent,object,x,y,z,radius){
   const lod=new T.LOD();lod.layers.set(1);lod.position.set(x,y,z);
   lod.addLevel(object,0);lod.addLevel(new T.Group(),radius,.12);parent.add(lod);
   return lod;
  }
  function details(group,id,cx,cn){
   const {box,finish}=batch(group),verts=[],colors=[],kinds=rooms[id];
   const [base,trim,thread]=palettes[id%palettes.length];
   let bay=0,placed=0;
   function shelf(x,z,side,sgn){
    const dx=side?.32:1.18,dn=side?1.18:.32;
    if(L.furnishing.some(([a,b,c,d,h])=>h>.76&&a<=cx+x+dx&&c>=cx+x-dx&&b<=cn-z+dn&&d>=cn-z-dn))return false;
    if((bay++)%3!==0||placed>=6)return false;
    const kind=kinds[placed++%kinds.length];
    // Include projecting shelf rails in the static camera sweep.
    const ax=side?.152:1.09,az=side?1.09:.152;
    solid(cx+x+(side?sgn*ax:0),L.rooms[id].y+1.578,cn-z+(side?0:sgn*az),ax,.829,az);
    const X=side?sgn:0,Z=side?0:-sgn;
    function plank(u,y,v,w,h,d,col){
     box(x+u*Z+v*X,y,z-u*X+v*Z,side?d:w,h,side?w:d,col);
    }
    // Revolve small profiles directly into one vertex-coloured mesh per
    // room. Inner rims and feet share the vessel's axis and contact plane.
    function turn(u,y,col,profile){
     const px=x+u*Z+.159*X,pz=z-u*X+.159*Z;
     color.set(col);
     function point(j,k){
      const r=profile[j],a=k*PI/5;
      verts.push(px+r*cos(a),y+profile[j+1],pz+r*sin(a));
      colors.push(color.r,color.g,color.b);
     }
     for(let j=0;j<profile.length-2;j+=2)for(let k=0;k<10;k++){
      if(profile[j]){point(j,k);point(j+2,k);point(j,k+1)}
      if(profile[j+2]){point(j,k+1);point(j+2,k);point(j+2,k+1)}
     }
    }
    function bowl(u,y,c){
     turn(u,y,c,[.042,0,.042,.013,.031,.025,.038,.035,.074,.058,.094,.083,.098,.106,
      .089,.109,.079,.084,.060,.064,.034,.054,0,.054]);
     turn(u,y,metal,[.0425,.004,.043,.011]);
     turn(u,y,metal,[.097,.093,.1,.105,.097,.111,.088,.111,.087,.106]);
    }
    function jar(u,y,c,h){
     turn(u,y,c,[.072,0,.073,h*.06,.099,h*.33,.1,h*.58,.094,h*.73,.07,h*.84,.054,h*.88,.056,h]);
     turn(u,y,metal,[.099,h*.69,.098,h*.733,.086,h*.78]);
     turn(u,y,metal,[.071,h-.008,.071,h+.012,.046,h+.023,.013,h+.026,.019,h+.038,.011,h+.047,0,h+.047]);
    }
    function books(u,y,num,c){
     for(let i=0;i<num;i++){
      const q=y+i*.095,w=.43+(i%2)*.026;
      plank(u,q+.0475,.153,w,.095,.175,i%2?wood:c);
      plank(u,q+.0475,.243,w-.014,.057,.012,ivory);
      plank(u,q+.046,.251,.114,.038,.008,base);
      plank(u,q+.046,.257,.066,.013,.005,metal);
      for(const j of [-1,1])plank(u+j*.143,q+.0475,.25,.024,.089,.018,trim);
     }
    }
    const textile=kind==='cloth',paper=['ledger','ink','block'].includes(kind);
    plank(0,1.58,.023,2.06,1.56,.045,wood);
    plank(0,1.58,.05,1.94,1.45,.015,ink);
    for(const j of [-1,1]){
     plank(j*.99,1.56,.15,.092,1.62,.233,wood);
     plank(j*.99,1.56,.272,.025,1.56,.012,metal);
    }
    for(const q of [.85,2.36]){
     plank(0,q,.149,2.18,.092,.28,base);
     plank(0,q+.01,.296,2.14,.021,.014,thread);
    }
    // Carved returns, inset coloured stones and a gilt drop beneath each
    // capital, all within the original 30.4 cm shelf projection.
    for(const j of [-1,1]){
     plank(j*.89,2.267,.188,.251,.087,.194,base);
     plank(j*.91,2.214,.202,.173,.039,.161,metal);
     plank(j*.99,1.488,.284,.081,.161,.02,metal);
     plank(j*.99,1.488,.297,.057,.083,.012,jade);
    }
    const low=.896,mid=1.617;
    if(textile){
     plank(0,2.22,.159,2.06,.052,.059,metal);
     for(let j=-1;j<=1;j++){
      const c=[trim,base,jade][j+1],span=1.08+.08*((id+j+2)%3);
      plank(.59*j,2.24-span/2,.153,.521,span,.05,c);
      for(const t of [-1,1]){
       plank(.59*j+t*.198,2.24-span/2,.183,.029,span-.009,.012,thread);
       plank(.59*j,2.24-span+.109+t*.04,.191,.517,.024,.013,metal);
      }
      for(let t=-3;t<=3;t++)plank(.59*j+t*.073,2.21-span,.15,.024,.065,.024,ivory);
      for(const s of [-1,1]){
       plank(.59*j+s*.138,2.24-span/2,.185,.01,span-.344,.013,metal);
       plank(.59*j+s*.062,2.24-span/2,.186,.063,.146,.015,thread);
      }
     }
     return true;
    }
    plank(0,mid-.035,.151,2.02,.07,.264,wood);
    plank(0,mid-.038,.29,1.95,.022,.015,metal);
    if(paper){
     for(let j=-1;j<=1;j++)books(j*.565,mid,2+((id+j+placed)%4),kind==='block'?ink:red);
     if(kind==='ink'){
      books(-.585,low,3,red);
      plank(.05,low+.022,.157,.64,.044,.198,wood);
      plank(.05,low+.05,.157,.56,.012,.17,ivory);
      bowl(.46,low,ink);
      turn(.746,low,jade,[.061,0,.066,.178,.075,.192,.061,.192,.061,.16,0,.16]);
      for(let j=-1;j<=1;j++){
       const h=.38+j*.059;
       plank(.746+j*.037,low+h/2,.159,.016,h,.016,metal);
       plank(.746+j*.037,low+h,.159,.018,.043,.018,ink);
      }
     }else if(kind==='block'){
      for(let j=-2;j<=2;j++){
       plank(j*.34,low+.26,.145,.31,.52,.156,wood);
       for(let i=0;i<6;i++)plank(j*.34,low+.052+i*.08,.236,.264,.039,.025,ink);
      }
     }else{
      for(let j=-2;j<=2;j++)for(let k=0;k<2;k++){
       plank(j*.36,low+.135+.274*k,.158,.339,.243,.195,k?wood:base);
       plank(j*.36,low+.135+.274*k,.266,.089,.06,.022,metal);
      }
     }
    }else if(kind==='mint'){
     for(let j=-2;j<=2;j++){
      const q=j*.332,c=j%2?copper:0xbdb5a2;
      jar(q,mid,c,.24+.072*(2-abs(j)));
      for(let i=0;i<3-abs(j);i++)plank(q,low+.047+.094*i,.152,.28-.049*i,.094,.17,i===1?metal:c);
     }
    }else if(kind==='lamp'){
     for(let j=-2;j<=2;j++){
      const q=j*.34,H=.21-.062*abs(j);
      turn(q,low,metal,[.082,0,.082,.023,.026,.058,.023,H,.054,H+.045]);
      bowl(q,low+H+.045,metal);
      turn(q,low+H+.12,0xffce63,[.018,0,.022,.046,0,.125]);
     }
     books(0,mid,4,red);
     for(const j of [-1,1])jar(j*.642,mid,copper,.36);
    }else{
     for(let j=-2;j<=2;j++){
      const q=j*.333;
      if(kind==='tea')bowl(q,mid,j%2?ivory:jade);
      else jar(q,mid,j%2?copper:ink,.18+abs(j)*.083);
      if(j%2)bowl(q,low,metal);
      else jar(q,low,kind==='tea'?jade:copper,j?.29:.438);
     }
    }
    return true;
   }
   return {shelf,finish(){
    finish();
    if(!verts.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const m=new T.Mesh(geo,glazed);m.layers.set(1);group.add(m);
   }};
  }
  // Upper galleries share the ground floor's origin and draw batch. World
  // east/north coordinates keep the opening and rails tied to the walk mesh.
  function makeLoft(a,g,box,loft){
   const {l,r,f,b,id}=a,{x,start,end,y,top,steps,half}=loft;
   const cx=(l+r)/2,cn=(f+b)/2,w=r-l,d=b-f,H=top-y;
   const cut=start+.85,left=x-half,right=x+half;
   const tower=id>=19&&id<=21,gate=id===17||id===18,oak=0x975439,dark=0x442521,honey=0xe0af62;
   const indigo=0x244557,ruby=0x922f26,ochre=0xe2bd7c,green=0x256860;
   const accent=id===14||id===19?indigo:id===4||id===20?ruby:id===18?0x824026:green;
   function part(X,N,Y,W,D,A,c,camera=false,yaw=0){
    box(X-cx,Y-a.y,cn-N,W,A,D,c,yaw);
    if(camera)solid(X,Y,N,W/2,A/2,D/2);
   }
   // Four contiguous joist panels. No geometry or camera box across the well.
   function deck(x0,x1,n0,n1){
    if(x1<=x0||n1<=n0)return;
    part((x0+x1)/2,(n0+n1)/2,y-.08,x1-x0,n1-n0,.16,0x86533b,true);
   }
   const rim=tower?.232:.16;
   deck(l+rim,left,f+rim,b-rim);deck(right,r-rim,f+rim,b-rim);
   deck(left,right,f+rim,cut);deck(left,right,end,b-rim);
   // Centre the treads on the movement slope, halving the maximum foot
   // displacement. Half-risers close off each end at the two landings.
   const run=end-start,lift=y-a.y,tread=run/steps,rise=lift/steps;
   const sw=half*2,rug=sw*.53;
   for(let k=0;k<steps;k++){
    const n=start+tread*(k+.5),t=a.y+rise*(k+.5),h=k?rise:rise*.5;
    // Recess the tower infill behind the original nosings. The panelling
    // occupies this rebate only. Keep the original camera sweep intact.
    const back=tower&&k===steps-1?.047:0,core=t-(tower?.058:0);
    part(x,n-back/2,(a.y+core-.012)/2,sw-(tower?.112:.022),tread-back,core-a.y+.012,k%2?oak:0x915033,!tower);
    if(tower){
     solid(x,(a.y+t-.012)/2,n,half-.011,(t-a.y+.012)/2,tread/2);
     part(x,n,t-.029,sw-.022,tread,.058,k%2?oak:0x915033);
    }
    part(x,n-tread/2-.011,t-.025,sw-.012,.046,.049,0xc48753);
    part(x,n,t+.005,rug,tread,.01,ruby);
    part(x,n-tread/2-.019,t-h*.5+.006,rug-.006,.041,h+.004,0x70231d);
    for(const s of [-1,1]){
     part(x+s*(rug/2-.048),n,t+.012,.024,tread,.005,honey);
     part(x+s*(rug/2-.048),n-tread/2-.042,t-h*.5+.01,.021,.006,h+.003,metal);
    }
   }
   // One continuous raking handrail per side. The regular batch uses
   // only yaw, so put all pitched members in one companion draw.
   const rails=new T.InstancedMesh(cube,material,tower?12:6);
   rails.layers.set(1);rails.name='雪城 · 二层木梯扶手';
   const slope=Math.atan2(lift,run),length=hypot(lift,run);
   let index=0;
   if(tower){
    // The landing end faces the two southern entrances. Recess a stack
    // of framed wooden panels between continuous stiles, beneath the deck.
    const cap=lift-.23,num=3,span=(cap-.24)/num;
    part(x,end-.04,a.y+cap/2,sw-.085,.029,cap-.027,dark);
    for(const side of [-1,1]){
     part(x+side*(half-.104),end-.029,a.y+cap/2,.109,.034,cap-.015,accent);
     part(x+side*(half-.102),end-.012,a.y+cap/2,.019,.014,cap-.049,honey);
    }
    for(let i=0;i<num;i++){
     const h=a.y+.165+span*(i+.5);
     part(x,end-.024,h,sw-.391,.018,span-.19,metal);
     part(x,end-.019,h,sw-.468,.016,span-.265,accent);
     part(x,end-.012,h,sw-.591,.012,span-.407,wood);
     for(const s of [-1,1]){
      part(x,end-.011,h+s*(span/2-.32),sw-.77,.008,.035,honey);
      part(x+s*(half-.395),end-.009,h,.033,.011,span-.64,honey);
     }
    }
    part(x,end-.023,a.y+.135,sw-.106,.04,.244,dark);
    part(x,end-.015,a.y+.267,sw-.128,.021,.038,metal);
   }
   for(const s of [-1,1]){
    const xx=x+s*(half-.077);
    if(tower){
     // Face each stringer in the same inclined batch as its handrail.
     // All strips stop below the tread soffit and inside the old side face.
     for(const [drop,deep,height,col] of [[.335,.043,.299,accent],[.228,.03,.038,honey],[.443,.028,.027,metal]]){
      const startAt=.949,finishAt=run-.177,mid=(startAt+finishAt)/2;
      temp.position.set(x-cx+s*(half-deep),lift*mid/run-drop,cn-start-mid);
      temp.rotation.set(slope,0,0);temp.scale.set(.022,height,length*(finishAt-startAt)/run-height*.11);temp.updateMatrix();
      rails.setMatrixAt(index,temp.matrix);rails.setColorAt(index++,color.set(col));
     }
     const stile=(n,h,width,height,tint,offset,depth)=>
      part(x+s*(half-offset),n,a.y+h,depth,width,height,tint);
     for(const [h,width,tint,offset] of [[.16,.237,dark,.039],[.293,.037,metal,.026],[.361,.086,accent,.034]])
      stile((start+end+.834)/2,h,run-.97-width*.14,width,tint,offset,.024);
     // Successive bays grow taller toward the landing. Low horizontal
     // gilded rails meet the posts without projecting into the aisle.
     for(let i=5;i<steps;i+=5){
      const n=start+i*tread,h=i*rise-.355;
      stile(n,h/2,.137,h-.022,wood,.032,.035);
      stile(n,h/2,.026,h-.041,honey,.017,.009);
      stile(n,h-.127,.177,.081,metal,.023,.019);
      if(i<10)continue;
      const mid=n-2.5*tread,W=5*tread-.206;
      const H=(i-5)*rise-.58;
      if(H<.75)continue;
      const center=.479+(H-.479)*.5;
      stile(mid,center,W,H-.479,dark,.045,.029);
      stile(mid,center,W-.096,H-.572,accent,.031,.02);
      stile(mid,center,W-.178,H-.656,oak,.022,.015);
      for(const sign of [-1,1]){
       stile(mid+sign*(W/2-.123),center,.024,H-.702,honey,.017,.011);
       stile(mid,center+sign*((H-.479)/2-.112),W-.233,.025,metal,.014,.008);
      }
     }
    }
    for(const [h,width,height,col] of [[.88,.122,.092,wood],[.951,.139,.048,honey],[.25,.106,.106,red]]){
     temp.position.set(xx-cx,lift/2+h,cn-(start+end)/2);
     temp.rotation.set(slope,0,0);temp.scale.set(width,height,length);temp.updateMatrix();
     rails.setMatrixAt(index,temp.matrix);rails.setColorAt(index++,color.set(col));
    }
    for(let i=2;i<=steps;i+=2){
     const n=start+i*tread,t=a.y+i*rise;
     part(xx,n,t+.46,.082,.081,.92,red);
     part(xx,n,t+.73,.097,.098,.058,metal);
    }
    // A box spanning two steps protrudes above the raking rail by up
    // to 36 cm. Follow the tower handrail in half-tread intervals so a
    // rotating view can pass above it while still covering the full cap.
    const stride=tower?.5:2;
    for(let k=0;k<steps;k+=stride){
     const count=min(steps-k,stride);
     solid(xx,a.y+(k+count/2)*rise+.5,start+(k+count/2)*tread,tower?.07:.069,.5+rise*count/2,tread*count/2);
    }
    part(xx,start,a.y+.517,.144,.146,1.046,wood);
    part(xx,start,a.y+1.047,.164,.16,.085,metal);
   }
   temp.rotation.set(0,0,0);
   rails.computeBoundingSphere();g.add(rails);
   // Return the gallery balustrade around three sides of the opening.
   // The fourth is the clear landing and has no invisible cross-piece.
   function guard(X,N,span,along){
    for(const [h,thick,wide,c] of [[.06,.122,.11,wood],[.785,.119,.102,accent],[.876,.06,.142,honey]])
     part(X,N,y+h,along?wide:span,along?span:wide,thick,c);
    solid(X,y+.45,N,along?.067:span/2,.45,along?span/2:.067);
    const count=Math.ceil(span/.39);
    for(let j=along?0:1;j<=(along?count:count-1);j++){
     const u=span*(j/count-.5),post=j===0||j===count,at=X+(along?0:u),an=N+(along?u:0);
     part(at,an,y+(post?.47:.42),post?.139:.067,post?.139:.067,post?.94:.74,red);
     part(at,an,y+(post?.96:.588),post?.155:.079,post?.155:.079,post?.064:.046,metal);
    }
   }
   for(const X of [left,right])guard(X,(cut+end)/2,end-cut,true);
   guard(x,cut,sw-.057,false);
   if(tower){
    // Axes and upper sash heights follow the two exterior PTL meshes.
    // The lining, paper lights and painted woodwork are interpretive.
    const [X,N,nx,nn,px,pn]=[
     [-162,337,8,5,3.175,3.34],
     [153,338,9,5,2.955,3.375],
     [-164,396.3,5,7,2.8075,2.9167]
    ][id-19];
    const sill=y+(id===20?.64:.63),head=sill+2.37,mid=(sill+head)/2;
    part(cx,cn,top+.047,w-.81,d-.81,.094,wood,true);
    // Keep all woodwork inside the exterior batter and the perimeter
    // setback. No shelves, pictures or supports in front of a window.
    for(const side of [false,true])for(const s of [-1,1]){
     const wall=side?cx+s*w/2:cn+s*d/2;
     const center=side?cn:cx,len=side?d:w;
     const count=side?nn:nx,pitch=side?pn:px,axis=side?N:X;
     const startAxis=axis-pitch*(count-1)/2;
     function band(at,h,offset,width,height,depth,tint,hard=false){
      const face=wall-s*offset;
      if(side)part(face,at,h,depth,width,height,tint,hard);
      else part(at,face,h,width,depth,height,tint,hard);
     }
     band(center,y+H/2,.421,len-(side?.88:.8),H+(side?.024:.016),.058,side?0xe0c092:0xf1d4a6,true);
     for(const [h,offset,thick,col] of [[.13,.453,.26,dark],[.284,.462,.045,metal],
       [H-.099,.458,.198,accent],[H-.221,.47,.044,honey]])
      band(center,y+h,offset,len-(side?.97:.919),thick,.042,col);
     for(let j=0;j<count;j++){
      const at=startAxis+j*pitch;
      // Recessed frame, silk lights, mullions, raised sill and transom.
      const shade=s>0?0xdccba7:j%3===id-19?0xf8dfaa:0xf4e8cb;
      band(at,mid,.459,2.08,2.825,.035,dark);
      band(at,mid,.48,1.578,2.37,.019,shade);
      for(const u of [-1,0,1])band(at+.394*u,mid,.496,.037,2.391,.024,wood);
      for(const h of [sill+.82,head-.53])band(at,h,.511,1.615,.046,.02,ink);
      for(const sign of [-1,1]){
       band(at+sign*.865,mid,.491,.132,2.56,.05,accent);
       band(at+sign*.865,head-.08,.519,.118,.161,.016,metal);
      }
      band(at,sill-.05,.49,2.184,.103,.129,oak);
      band(at,head+.055,.493,1.97,.118,.063,ruby);
      band(at,head+.127,.509,2.178,.035,.063,honey);
      if(id===20||id===21&&j%2){
       // Narrow striped valance under the eaves.
       for(const sign of [-1,1])band(at+sign*.61,head-.106,.529,.232,.217,.024,accent);
      }
     }
     // Exposed ties and corbels sit between the openings. Each tie
     // spans the room only once and clears the apron above the stair.
     for(let j=1;j<count;j++){
      const at=startAxis+(j-.5)*pitch;
      band(at,y+H/2,.472,.152,H-.01,.067,red);
      band(at,y+.201,.493,.24,.396,.089,wood);
      band(at,top-.374,.496,.298,.108,.093,accent);
      band(at,top-.305,.509,.417,.047,.076,honey);
      band(at,top-.22,.515,.54,.123,.08,oak);
      band(at,top-.223,.561,.198,.074,.019,accent);
      band(at,top-.223,.575,.092,.047,.015,honey);
      if(!side&&s<0){
       part(at,cn,top-.094,.21,d-.938,.195,dark);
       part(at,cn,top-.204,.135,d-1.146,.035,oak);
      }
     }
    }
    runner(l+.86,left);runner(right,r-.86);
    return;
   }
   // The original masonry recedes as it rises. Finish the inside faces,
   // not the outer render, with a continuous plaster and painted timber lining.
   const inset=gate?.206:.155;
   part(cx,cn,top+.055,w-2*inset-.027,d-2*inset,.11,0x73422a,true);
   for(const s of [-1,1]){
    const n=cn+s*d/2,u=cx+s*w/2;
    const center=(.241+inset)/2;
    part(cx,n-s*center,y+H/2,w-.426,.241-inset,H,0xe4c798,true);
    part(u-s*center,cn,y+H/2,.241-inset,d-.453,H+.008,0xd2ad7d,true);
    for(const [h,q,v,c] of [[.187,.386,.257,wood],[.402,.047,.275,honey],
       [H-.17,.34,.266,accent],[H-.344,.032,.28,metal],[H-.418,.107,.252,ruby]]){
     part(cx,n-s*v,y+h,w-.513-q*.084,.043,q,c);
     part(u-s*v,cn,y+h,.044,d-.558-q*.084,q,c);
    }
   }
   // Match the window axes on the south elevations of all five buildings.
   const count=gate?4:id===4?6:id===14?9:19;
   const pitch=gate?3.007:id===4?3.475:id===14?3.24:3.045;
   const axis=gate?Math.sign(cx)*10.525:cx;
   const head=top-.51,sill=y+.58,mid=(head+sill)/2;
   for(let i=0;i<count;i++){
    const X=axis+pitch*(i-(count-1)/2);
    part(X,f+.254,mid,1.81,.034,head-sill+.16,ink);
    part(X,f+.275,mid,1.61,.016,head-sill,i%3?0xdecda4:0xf3dfb0);
    for(let j=-2;j<=2;j++)part(X+.396*j,f+.293,mid,.043,.039,head-sill-.028,dark);
    for(const h of [sill,mid,head-.28,head])part(X,f+.305,h,1.68,.039,.046,wood);
    part(X,f+.299,sill-.058,1.909,.079,.092,ruby);
    part(X,f+.321,head+.027,1.904,.03,.053,honey);
   }
   // Painted half posts and corbels leave the full central aisle clear.
   const bays=Math.ceil((w-1)/3.8);
   for(let k=0;k<=bays;k++){
    const X=l+.49+(w-.98)*k/bays;
    part(X,cn,top-.118,.198,d-.501,.237,dark);
    part(X,cn,top-.241,.148,d-.614,.036,oak);
    for(const s of [-1,1]){
     const n=cn+s*(d/2-.306);
     part(X,n,top-.2,.71,.113,.23,ruby);
     part(X,n,top-.34,.48,.108,.072,honey);
     if(s<0)continue;
     part(X,n,y+H/2-.2,.192,.11,H-.37,ruby);
     part(X,n,y+.181,.225,.137,.366,dark);
     part(X,n,top-.434,.292,.14,.12,green);
     part(X,n,top-.519,.246,.134,.049,metal);
    }
   }
   // Inset end panels break up the long walls without projecting into
   // the stairs. Leave at least a player's radius to the nearest wall.
   for(const side of [-1,1]){
    const wall=cx+side*w/2;
    if(abs(x-wall)<half+1)continue;
    const [key,ratio]=id===9?(side<0?['pureland',747/1080]:['lotus',803/1176]):
     gate?(side<0?['west',947/1152]:['east',844/1152]):['gold',1344/893];
    const ph=min(H-1.3,2.14),pw=ph*ratio,center=y+H/2;
    part(wall-side*.26,cn,center,.069,pw+.42,ph+.35,wood);
    part(wall-side*.294,cn,center,.027,pw+.254,ph+.214,accent);
    part(wall-side*.314,cn,center,.016,pw+.066,ph+.066,metal);
    scroll(g,key,wall-cx-side*.333,center-a.y,0,-side*PI/2,pw,ph);
    for(const sign of [-1,1]){
     const u=cn+sign*(pw/2+.412);
     part(wall-side*.278,u,y+H*.5,.105,.17,H-.28,ruby);
     for(const h of [.36,H-.46])part(wall-side*.286,u,y+h,.107,.258,.092,honey);
    }
   }
   // One woven runner per unobstructed side of the stairwell. The low pile
   // and braid sit at distinct elevations to keep a moving eye free of shimmer.
   function runner(from,to){
    const len=to-from-.9;
    if(len<1.65)return;
    const center=(from+to)/2,width=min(2.82,d*.37);
    part(center,cn,y+.008,len,width,.016,accent);
    for(const s of [-1,1]){
     part(center,cn+s*(width/2-.119),y+.019,len-.136,.066,.006,honey);
     part(center,cn+s*(width/2-.216),y+.019,len-.23,.047,.006,ruby);
     part(center+s*(len/2-.11),cn,y+.022,.06,width-.119,.007,ochre);
    }
    const knots=max(1,Math.floor(len/2.44));
    for(let j=0;j<knots;j++){
     const X=center+len*((j+.5)/knots-.5);
     for(const [h,diam,c,angle] of [[.021,.84,honey,PI/4],[.026,.763,ruby,PI/4],
       [.031,.466,indigo,0],[.036,.28,ochre,PI/4]])part(X,cn,y+h,diam,diam,.005,c,false,angle);
     for(const s of [-1,1])part(X,cn+s*.805,y+.024,.13,.13,.009,ivory,false,PI/4);
    }
   }
   runner(l+.39,left);runner(right,r-.39);
   // A small offering alcove and banks of wrapped volumes along the back.
   // These are interpretive furnishings, kept inside the rear wall setback.
   const art=id===14?[['silk1',851/1080],['pureland',747/1080],['silk2',800/1080]]:
    id===9?[['gold',1344/893]]:id===4?[['lotus',803/1176]]:
    id===17?[['silk1',851/1080]]:[['silk2',800/1080]];
   const first=Math.floor((bays-art.length)/2),bay=(w-.98)/bays;
   for(let k=0;k<bays;k++){
    const X=l+.49+bay*(k+.5),picture=art[k-first];
    const landing=!gate&&abs(X-x)<bay/2+half+.3;
    if(landing){
     const key=id===14?'silk2':id===4?'pureland':X<x?'silk1':'silk2';
     const ratio=id===14?800/1080:id===4?747/1080:X<x?851/1080:800/1080;
     const ph=min(1.96,H-1.13),pw=ph*ratio,center=y+H/2;
     const clearance=(bay-pw)/2-.34;
     const at=id===9?X:max(X-clearance,min(X+clearance,x));
     part(at,b-.267,center,pw+.28,.064,ph+.26,accent);
     part(at,b-.31,center,pw+.055,.034,ph+.061,honey);
     scroll(g,key,at-cx,center-a.y,cn-b+.344,0,pw,ph);
     for(const s of [-1,1])part(at,b-.345,center+s*(ph/2+.14),pw+.41,.075,.066,wood);
     continue;
    }
    const width=bay-.43;
    if(picture){
     const [key,ratio]=picture;
     // One continuous counter supports both the bowls and the sculpture's
     // own lotus seat. Keep the lower scroll rod clear of the offering tray.
     const counter=.814,cabinet=counter-.08;
     const ph=min(H-counter-.79,(width-.34)/ratio),pw=ph*ratio,center=y+counter+.205+ph/2;
     part(X,b-.266,center,pw+.26,.065,ph+.24,wood);
     part(X,b-.302,center,pw+.194,.028,ph+.176,accent);
     part(X,b-.319,center,pw+.059,.022,ph+.059,metal);
     scroll(g,key,X-cx,center-a.y,cn-b+.34,0,pw,ph);
     for(const s of [-1,1])part(X,b-.347,center+s*(ph/2+.118),pw+.369,.065,.058,dark);
     part(X,b-.405,y+cabinet/2,width-.22,.318,cabinet,ruby,true);
     part(X,b-.41,y+counter-.04,width,.368,.08,oak);
     part(X,b-.575,y+cabinet-.075,width-.2,.026,.046,metal);
     for(let j=-1;j<=1;j++){
      part(X+j*width*.293,b-.57,y+.296,width*.265,.032,.368,wood);
      part(X+j*width*.293,b-.586,y+.298,width*.237,.009,.314,accent);
      part(X+j*width*.293,b-.593,y+.36,.129,.012,.082,honey);
      part(X+j*width*.293,b-.596,y+.31,.049,.008,.079,dark);
     }
     if(window.PalaceStatues?.offerings){
      const tray=window.PalaceStatues.offerings(T,key!=='silk2');
      tray.scale.setScalar(.86);
      closeDisplay(g,tray,X-cx+.209,lift+counter,cn-b+.446,13);
      // A small devotional figure on the left of the tray. Its widest
      // dimension fits inside the existing top, clear of both scroll rods.
      const at=X-width*.337;
      votives.push({g,x:at,n:b-.461,y:y+counter,kind:key==='silk1'?'crowned':key==='silk2'?'guanyin':'buddha'});
     }
     continue;
    }
    const height=1.92,books=[0xd9b354,0xbb4529,0x407f7a,0x9b3526,0x527190];
    part(X,b-.328,y+height/2-.002,width-.124,.19,height+.004,dark,true);
    part(X,b-.423,y+height,width+.098,.335,.084,wood);
    for(let j=0;j<3;j++){
     const h=y+.22+.564*j;
     part(X,b-.429,h,width-.122,.323,.078,oak);
     for(let i=0;i<4;i++){
      const q=X+(i-1.5)*width*.24,t=h+.039;
      const colour=books[(i+j+k+id)%books.length];
      part(q,b-.485,t+.202,width*.207,.185,.404,colour);
      part(q,b-.578,t+.209,width*.209,.017,.032,wood);
      part(q,b-.59,t+.217,.052,.012,.392,ivory);
      part(q,b-.596,t+.216,.21,.007,.086,dark);
      part(q,b-.599,t+.216,.163,.002,.049,honey);
     }
    }
    for(const s of [-1,1])part(X+s*(width/2-.05),b-.446,y+.937,.098,.292,1.887,wood);
    solid(X,y+.963,b-.505,width/2,.963,.095);
   }
  }
  // Work pieces use island dimensions from the walk mesh. Group the woodwork
  // into the room's existing instance buffer and all turned pieces into one
  // close-range draw, including the off-axis drum skins and weighing chains.
  function equip(a,g,box){
   const verts=[],colors=[];
   const cx=(a.l+a.r)/2,cn=(a.f+a.b)/2;
   for(const f of L.facilities){
    if(f.id!==a.id)continue;
    const {kind,q,scale:s}=f,W=f.w/s,D=f.d/s;
    const x=f.x-cx,z=f.z+cn,y=f.y-a.y;
    const C=[1,0,-1,0][q],S=[0,1,0,-1][q];
    const [paint,trim,piping]=palettes[(a.id+q)%palettes.length];
    const brown=0x4a2c25,oak=0x99542d,bronze=0xc58243,iron=0x444347;
    const page=0xf1dfb4,linen=0xe1be82,board=0x9f6139;
    if(f.upper)solid(f.x,f.y+f.h/2,-f.z,f.hx,f.h/2,f.hz);
    function part(u,b,v,w,h,d,col){
     box(x+s*(C*u+S*v),y+s*b,z+s*(C*v-S*u),(S?d:w)*s,h*s,(S?w:d)*s,col);
    }
    function point(p){
     verts.push(x+s*(C*p.x+S*p.z),y+s*p.y,z+s*(C*p.z-S*p.x));
     colors.push(color.r,color.g,color.b);
    }
    // Profiles are pairs of radius and height. Reuse a cross-section ring
    // to avoid repeated trigonometry for multi-course vessels.
    function lathe(u,b,v,col,profile,axis=null,count=12){
     const N=axis||new T.Vector3(0,1,0),U=new T.Vector3();
     U.crossVectors(N,abs(N.x)<.95?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).normalize();
     const V=new T.Vector3().crossVectors(N,U),o=new T.Vector3(u,b,v);
     color.set(col);
     let last=[];
     for(let j=0;j<profile.length;j+=2){
      const ring=[];
      for(let k=0;k<count;k++){
       const t=k*2*PI/count,r=profile[j];
       ring.push(o.clone().addScaledVector(N,profile[j+1]).addScaledVector(U,r*cos(t)).addScaledVector(V,r*sin(t)));
      }
      if(j)for(let k=0;k<count;k++){
       const i=(k+1)%count;
       if(profile[j-2]){point(last[k]);point(last[i]);point(ring[k])}
       if(profile[j]){point(last[i]);point(ring[i]);point(ring[k])}
      }
      last=ring;
     }
    }
    function rod(u,b,v,X,B,Z,r,col,segments=8){
     const a=new T.Vector3(X-u,B-b,Z-v),l=a.length();
     lathe(u,b,v,col,[0,0,r,0,r,l,0,l],a.normalize(),segments);
    }
    function cup(u,b,v,col){
     lathe(u,b,v,col,[.051,0,.051,.014,.039,.027,.078,.054,.097,.102,.093,.113,.084,.103,0,.103]);
     lathe(u,b,v,metal,[.096,.095,.10,.106,.093,.114,.085,.114]);
     lathe(u,b,v,0xc38e59,[.083,.106,0,.106]);
    }
    function book(u,b,v,w,col){
     part(u,b+.058,v,w-.038,.078,.237,page);
     for(const t of [b+.009,b+.107])part(u,t,v,w,.018,.25,col);
     for(const side of [-1,1])part(u+side*w*.29,b+.059,v,.033,.121,.264,piping);
     part(u,b+.058,v+.121,w*.23,.056,.008,ink);
     part(u,b+.06,v+.127,w*.14,.021,.009,metal);
    }
    function table(H){
     part(0,H-.045,0,W,.09,D,oak);
     part(0,H-.107,0,W-.028,.034,D-.024,metal);
     part(0,H-.18,0,W-.13,.119,D-.122,paint);
     for(const side of [-1,1]){
      part(0,H-.186,side*(D/2-.058),W-.4,.068,.011,brown);
      part(0,H-.182,side*(D/2-.049),W-.443,.015,.012,piping);
      for(const sign of [-1,1]){
       const u=side*(W/2-.113),v=sign*(D/2-.111);
       part(u,H*.5-.078,v,.121,H-.144,.113,wood);
       part(u,.075,v,.153,.083,.156,paint);
       part(u,.134,v,.137,.034,.141,metal);
       part(u,H-.26,v,.148,.055,.144,trim);
      }
     }
    }
    function printLines(u,b,v,w,col){
     for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
      part(u+j*w*.177,b,v+i*.038,w*(.099+.011*((j+i+5)%5)),.004,.014,col);
    }
    if(kind==='lamps'){
     // Low altar under the existing scroll. Retain the original offering
     // tray where available, including its custom bowls and burner.
     table(.627);
     if(window.PalaceStatues?.offerings){
      const tray=window.PalaceStatues.offerings(T,true);
      tray.position.set(x,y+.627,z);g.add(tray);
     }else for(let j=-2;j<=2;j++)cup(j*.231,.627,0,metal);
    }else if(kind==='rest'){
     table(.39);
     part(0,.47,0,2.13,.162,1.02,linen);
     part(.248,.59,0,1.58,.093,1.035,trim);
     part(-.814,.652,0,.379,.201,.765,page);
     for(const dir of [-1,1]){
      part(dir*1.034,.593,0,.085,.428,1.038,paint);
      part(dir*1.035,.8,0,.088,.043,1.048,metal);
      for(const offset of [.52,.621])
       part(.248+dir*offset,.641,0,.046,.016,1.015,offset>.55?metal:paint);
     }
     part(0,.683,-.478,2.11,.403,.068,wood);
     for(let j=-2;j<=2;j++){
      part(.396*j,.742,-.431,.34,.239,.045,paint);
      part(.396*j,.741,-.403,.169,.112,.021,piping);
     }
    }else if(kind==='archive'){
     part(0,1.038,-.236,1.99,2.044,.096,brown);
     for(const sign of [-1,1])part(.961*sign,1.022,0,.094,2.056,.526,wood);
     for(let i=0;i<5;i++){
      const H=.158+i*.476;
      part(0,H,0,2.072,.084,.586,paint);
      part(0,H,.291,2.04,.024,.015,metal);
      if(i===4)break;
      for(let j=-1;j<=1;j++)for(let k=0;k<3;k++)
       book(j*.602,H+.042+k*.123,.089,.553,[red,blue,jade,copper][(i+j+1+k)%4]);
     }
    }else if(kind==='dry'){
     for(const side of [-1,1]){
      part(side*1.056,1.088,0,.111,1.956,.115,wood);
      part(side*1.056,.07,0,.194,.152,.831,oak);
      part(side*1.056,1.932,0,.129,.056,.135,metal);
     }
     for(const H of [.438,1.10,1.802]){
      rod(-1.164,H,0,1.164,H,0,.034,brown);
      for(let j=-1;j<=1;j++){
       const u=j*.638;
       part(u,H-.263,.034,.588,.589,.015,page);
       part(u,H-.106,-.037,.588,.276,.012,linen);
       part(u,H+.028,0,.587,.01,.077,page);
       for(let i=0;i<9;i++)part(u,H-.068-i*.045,.045,.408+.059*(i%3),.011,.012,i?ink:red);
       part(u,H-.489,.052,.451,.013,.009,red);
      }
     }
    }else if(kind==='mill'){
     table(.394);
     lathe(0,.394,0,0x877763,[.47,0,.54,.032,.54,.129,.511,.134,.493,.087,.45,.087,.45,.175,0,.175],null,20);
     lathe(0,.572,0,0xbfaa8d,[.416,0,.428,.14,.402,.184,.109,.184,.082,.143,.081,0],null,20);
     for(let i=0;i<8;i++){
      const t=i*PI/4;
      rod(.152*cos(t),.756,.152*sin(t),.373*cos(t),.756,.373*sin(t),.005,0x776454,5);
     }
     rod(.291,.755,.149,.291,1.091,.149,.044,wood);
     rod(.291,1.05,.149,.291,1.095,.149,.049,metal);
    }else if(kind==='brew'){
     for(const side of [-1,1]){
      const X=side*.502;
      lathe(X,0,0,side<0?0x8b452b:0x5a3d32,[.273,0,.354,.067,.467,.492,.469,.716,.437,.864,.252,1.089,.266,1.156,.24,1.165,.216,1.103,0,1.103],null,18);
      for(const H of [.51,.666])lathe(X,H,0,copper,[.473,0,.474,.045]);
      lathe(X,1.084,0,side<0?linen:red,[.283,0,.294,.109,.244,.153,0,.153]);
      lathe(X,1.128,0,metal,[.294,0,.296,.026]);
     }
    }else if(kind==='drum'){
     // Two skin heads, brass nail rings, a pinned support and padded stick.
     const axis=new T.Vector3(0,0,1);
     for(const sign of [-1,1]){
      part(sign*.679,.837,0,.11,1.434,.118,wood);
      part(sign*.679,.075,0,.195,.162,.85,brown);
      part(sign*.679,1.424,0,.143,.083,.147,metal);
      rod(sign*.489,1.044,0,sign*.763,1.044,0,.078,metal);
      lathe(0,1.044,0,page,[0,.344*sign,.52,.344*sign,.534,.318*sign],axis,24);
      lathe(0,1.044,0,metal,[.537,.319*sign,.544,.246*sign],axis,24);
      for(let j=0;j<18;j++){
       const X=.462*cos(j*PI/9),H=1.044+.462*sin(j*PI/9);
       rod(X,H,sign*.342,X,H,sign*.36,.024,bronze,6);
      }
     }
     lathe(0,1.044,0,red,[.525,-.31,.588,-.104,.588,.104,.525,.31],axis,24);
     part(0,.323,0,1.33,.157,.135,paint);
     rod(-.44,.333,.106,.331,.333,.106,.025,oak);
     rod(.283,.332,.108,.447,.332,.108,.075,linen);
    }else if(kind==='tea'){
     table(.49);
     // Tall churn with bound staves, spindle and a pot with spout and bail.
     lathe(-.54,.49,0,oak,[.164,0,.146,.649,.158,.72,0,.72]);
     for(const H of [.028,.115,.581,.668])lathe(-.54,.49+H,0,bronze,[.17,0,.17,.036]);
     rod(-.54,1.179,0,-.54,1.379,0,.028,wood);
     rod(-.61,1.373,0,-.47,1.373,0,.033,brown);
     lathe(.015,.49,-.105,copper,[.109,0,.103,.05,.2,.122,.204,.198,.14,.29,.107,.326,.12,.349,0,.349]);
     lathe(.015,.834,-.105,metal,[.134,0,.089,.04,.023,.049,.028,.074,0,.089]);
     rod(.129,.614,-.105,.354,.843,-.105,.042,metal);
     for(let j=0;j<8;j++){
      const p=j*PI/8;
      rod(.011+.189*cos(p),.692+.338*sin(p),-.108,.011+.189*cos(p+PI/8),.692+.338*sin(p+PI/8),-.108,.014,metal);
     }
     for(let j=0;j<3;j++)cup(.052+.266*j,.49,.215,j===1?jade:ivory);
    }else if(kind==='weigh'||kind==='mint'){
     const H=.724;
     table(H);
     if(kind==='weigh'){
      lathe(0,H,0,wood,[.15,0,.13,.064,.048,.096,.048,.807,.083,.832,.04,.896,0,.924]);
      rod(-.69,H+.767,.063,.69,H+.767,.063,.031,metal);
      for(const sign of [-1,1]){
       const X=sign*.5;
       lathe(X,H+.235,.063,copper,[0,0,.137,.031,.201,.091,.181,.091,.13,.048,0,.018]);
       for(let k=0;k<3;k++)rod(X,H+.764,.063,X+.191*cos(k*PI*2/3),H+.323,.063+.191*sin(k*PI*2/3),.008,metal,5);
       for(let k=0;k<3;k++)
        lathe(sign*(.363+.153*k),H,-.285,bronze,[.056,0,.057,.098+.03*k,.027,.103+.03*k,0,.103+.03*k]);
      }
     }else{
      for(const sign of [-1,1]){
       part(sign*.37,H+.413,-.052,.118,.826,.143,iron);
       part(sign*.37,H+.132,-.052,.131,.057,.16,metal);
      }
      part(0,H+.783,-.052,1,.146,.242,iron);
      lathe(0,H,-.052,0x7c7470,[.269,0,.233,.072,.128,.098,.108,.213,0,.213]);
      lathe(0,H+.27,-.052,bronze,[.106,0,.106,.153,.056,.176,.056,.682,0,.683]);
      rod(-.635,H+.941,-.052,.635,H+.941,-.052,.034,brown);
      for(const dir of [-1,1])rod(.54*dir,H+.941,-.052,.688*dir,H+.941,-.052,.062,metal);
      for(let j=0;j<5;j++)for(let k=0;k<2+j%3;k++){
       const u=.335+j*.133;
       lathe(u,H+k*.024,.259,k%2?metal:bronze,[.058,0,.059,.019,.056,.024,0,.024]);
      }
     }
    }else{
     const reading=kind==='read',carving=kind==='carve',printing=kind==='print';
     const H=reading?.479:.737;
     table(H);
     if(printing||carving){
      part(-.143,H+.04,0,1.069,.08,.494,brown);
      part(-.143,H+.089,0,.983,.018,.41,carving?oak:ink);
      printLines(-.14,H+.10,.038,.974,carving?brown:linen);
      if(carving)for(let j=0;j<3;j++){
       const u=.54+.117*j;
       rod(u,H+.044,-.272,u,H+.044,.066,.043,oak);
       rod(u,H+.04,.066,u,H+.04,.18+.036*j,.014,iron);
      }else{
       lathe(.685,H,.097,ink,[.09,0,.15,.081,.16,.146,.132,.156,.104,.128,0,.118]);
       rod(-.32,H+.135,-.148,.025,H+.135,-.148,.04,bronze);
       rod(.025,H+.135,-.148,.187,H+.135,-.148,.051,oak);
      }
     }else{
      const u=reading?0:-.115;
      part(u,H+.025,.038,.723,.05,.347,reading?red:wood);
      part(u,H+.061,.04,.7,.022,.33,page);
      printLines(u,H+.074,.031,.665,ink);
      if(reading){
       for(const side of [-1,1]){
        lathe(.596*side,H,0,metal,[.129,0,.102,.057,.033,.09,.034,.194,.119,.227,.131,.303,0,.303]);
        lathe(.596*side,H+.302,0,0xffbd52,[.018,0,.032,.057,0,.154]);
       }
      }else{
       if(kind==='watch'){
        // Square signal lantern with a ringed copper roof.
        lathe(.493,H,-.104,bronze,[.137,0,.107,.067,.093,.086,.093,.308,.157,.329,.083,.421,.032,.425,.031,.47,0,.47]);
        lathe(.493,H+.085,-.104,0xffcb65,[.102,0,.102,.221]);
        for(const j of [-1,1])for(const k of [-1,1])part(.493+j*.078,H+.195,-.104+k*.078,.016,.243,.016,wood);
       }else{
        for(let j=0;j<3;j++)book(.517,H+j*.123,-.108,.52,[red,blue,wood][j]);
       }
       lathe(-.58,H,-.135,jade,[.077,0,.076,.181,.067,.191,.063,.161,0,.161]);
       for(let k=-1;k<=1;k++)rod(-.58,H,-.135,-.58+k*.084,H+.39+k*.029,-.148,.011,k?metal:ink,6);
       lathe(.37,H,.19,red,[.061,0,.057,.047,.04,.071,.025,.148,0,.151]);
      }
     }
    }
   }
   if(verts.length){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geom.computeVertexNormals();geom.computeBoundingSphere();
    const mesh=new T.Mesh(geom,glazed);mesh.name='雪城 · 作坊与生活器具';mesh.layers.set(1);g.add(mesh);
   }
  }
  const list=[],pivots=[];
  for(const a of L.rooms){
   const {l,r,f,b,h,y,id}=a,g=new T.Group(),{box,finish}=batch(g);
   const cx=(l+r)/2,cn=(f+b)/2,w=r-l,d=b-f;
   const nearby=new T.Group(),decor=details(nearby,id,cx,cn);
   nearby.name='雪城 · 陈设';g.add(nearby);
   root.add(g);g.name='雪城地面层 '+(id+1);g.position.set(cx,y,-cn);
   // Interior surfaces sit inside the original, slightly battered walls.
   box(0,-.046,0,w-.025,.092,d-.025,0x7f5240);
   const loft=L.lofts.find(t=>t.id===id);
   if(loft&&typeof makeLoft==='function')makeLoft(a,g,box,loft);
   else{
    box(0,h+.05,0,w-.16,.10,d-.16,0x6e4433);
    solid(cx,y+h+.05,cn,w/2,.05,d/2);
   }
   for(const o of L.walls){
    if(o.i!==id)continue;
    const {x,n,hx,hn,side,sgn,bottom}=o;
    solid(x,y+(h+bottom)/2,n,hx,(h-bottom)/2,hn);
    const offset=side?hx:hn,len=(side?hn:hx)*2;
    function strip(height,thick,depth,paint,delta=0,span=len){
     // Sink separate trim pieces by different amounts into the lining.
     // Coplanar backs used to shimmer at splayed windows and wall ends.
     const setback=(depth-.015)*.18;
     depth-=setback;
     const s=sgn*(offset+setback+depth*.5-.012);
     if(span===len)span-=Math.min(setback,len*.05);
     box(x-cx+(side?s:delta),height,cn-n-(side?delta:s),side?depth:span,thick,side?span:depth,paint);
    }
    // A lining with a wainscot, painted frieze, and paired gilt rails.
    strip((bottom+h)/2,h-bottom,.015,id%3===0?0xd2b38a:0xe5cb9e);
    if(!bottom){
     strip(.29,.57,.037,wood);
     strip(.575,.043,.048,metal);
     strip(.077,.151,.061,ink);
     if(len>3.4){
      const count=Math.max(1,Math.floor(len/4));
      for(let k=0;k<count;k++){
       const s=len*((k+.5)/count-.5);
       const hanging=!side&&sgn>0&&(id===2||id===3||id===4&&(k===0||k===count-1))||
          side&&sgn<0&&id===14&&k===0;
       if(hanging){
        const [key,ratio]=id===14?['lotus',803/1176]:id===2||id===4&&k===0?['silk1',851/1080]:['silk2',800/1080];
        const height=id===14?2.31:1.94,width=height*ratio,up=height*.5+.83;
        strip(up,height+.181,.055,wood,s,width+.153);
        strip(up,height+.082,.074,metal,s,width+.081);
        strip(up,height+.036,.089,blue,s,width+.045);
        for(const k of [-1,1])strip(up+k*(height*.5+.093),.071,.111,wood,s,width+.31);
        const a=sgn*(offset+.101);
        scroll(g,key,x-cx+(side?a:s),up,cn-n-(side?s:a),side?sgn*PI/2:PI,width,height);
        continue;
       }
       if(decor.shelf(x-cx+(side?sgn*hx:s),cn-n-(side?s:sgn*hn),side,sgn))continue;
       strip(1.78,1.55,.048,ink,s,1.64);
       strip(1.78,1.32,.064,(k+id)%2?0x93735b:0xb98c5d,s,1.42);
       for(let j=-2;j<=2;j++)strip(1.78,1.34,.09,wood,s+j*.26,.044);
       for(let j=-1;j<=1;j++)strip(1.78+j*.37,.04,.101,wood,s,1.45);
       strip(.987,.094,.126,red,s,1.83);
       strip(2.57,.119,.112,red,s,1.85);
       strip(2.62,.023,.128,metal,s,1.91);
      }
     }
    }
    strip(h-.143,.274,.081,blue);
    strip(h-.276,.032,.092,metal);
    strip(h-.325,.061,.071,red);
   }
   equip(a,nearby,box);
   const count=Math.ceil(max(w,d)/1.66);
   for(let j=0;j<count;j++){
    const u=(j+.5)/count-.5;
    if(loft&&(w>=d?abs(cx+w*u-loft.x)<loft.half+.1:cn-d*u>loft.start+.6&&cn-d*u<loft.end+.16))continue;
    box(w>=d?w*u:0,h-.089,w>=d?0:d*u,w>=d?.124:w-.46,.18,w>=d?d-.46:.124,wood);
   }
   // Knotted rugs. Deliberate vertical spacing keeps each woven stripe stable.
   const wide=w>d,sw=wide?w-1.62:w*.4,sd=wide?d*.35:d-1.83;
   const [base,trim,thread]=palettes[id%palettes.length];
   box(0,.009,0,sw,.018,sd,base);
   for(const s of [-1,1]){
    box(s*(sw/2-.083),.019,0,.064,.004,sd-.064,metal);
    box(0,.019,s*(sd/2-.083),sw-.24,.004,.064,metal);
   }
   const narrow=min(sw,sd),medallions=max(1,Math.floor(max(sw,sd)/2.05)),size=min(.65,narrow*.44);
   for(let i=0;i<medallions;i++){
    const u=(i+.5)/medallions-.5,rx=wide?sw*u:0,rz=wide?0:sd*u;
    box(rx,.021,rz,size,.005,size,thread,PI/4);
    box(rx,.025,rz,size*.79,.005,size*.79,trim,PI/4);
    box(rx,.029,rz,size*.43,.005,size*.43,thread,id%2?PI/4:0);
    box(rx,.033,rz,size*.24,.005,size*.24,base,id%2?0:PI/4);
    if(narrow>1.7)for(const j of [-1,1]){
     const v=j*(narrow*.5-.32);
     box(rx+(wide?0:v),.022,rz+(wide?v:0),.18,.006,.18,trim,PI/4);
     box(rx+(wide?0:v),.027,rz+(wide?v:0),.087,.006,.087,thread);
    }
   }
   finish();
   decor.finish();
   list.push({g,nearby,cx,cn,w,d,id});
  }
  for(const [l,f,r,b,h] of L.furnishing){
   const x=(l+r)/2,n=(f+b)/2,y=L.height(x,-n);
   if(y!==null)solid(x,y+h*.5,n,(r-l)*.5,h*.5,(b-f)*.5);
  }
  for(const [x,n] of L.columns)solid(x,49.84,n,.14,1.73,.14);
  for(const d of L.doors){
   const {x,n,side,w,y}=d,base=new T.Group(),parts=[],half=w/2;
   // The two gatehouses flank the landing court. Rebate these four
   // jambs so the folded leaf, including its studs, clears the masonry.
   const gate=!side&&L.rooms.some(a=>(a.id===17||a.id===18)&&x>a.l&&x<a.r&&(n===a.f||n===a.b));
   const frame=half+(gate?.032:0);
   const profile=gate?{plank:.045,pull:.047,turn:PI/2}:{plank:.076,pull:.150,turn:PI*.499};
   base.position.set(x,y,-n);base.rotation.y=side?PI/2:0;
   base.name='雪城 · 木门';root.add(base);
   const jamb=batch(base),f=jamb.box;
   // Full-depth jambs meet the clipped exterior even at the sloping sill.
   for(const sign of [-1,1]){
    f(sign*(frame+.071),1.424,0,.19,2.85,.644,wood);
    f(sign*(frame+.08),.125,0,.215,.25,.70,ink);
    f(sign*(frame+.08),2.605,0,.216,.123,.69,blue);
    for(const face of [-1,1])f(sign*(frame+.081),1.36,face*.327,.037,2.31,.016,metal);
   }
   f(0,2.903,0,w+.493,.202,.671,red);
   f(0,2.998,0,w+.551,.042,.702,metal);
   f(0,.010,0,w-.058,.016,.49,0x5c4132);
   jamb.finish();
   for(const sign of [-1,1]){
    const m=new T.Group(),{box,finish}=batch(m),s=half-(gate?.049:.026);
    base.add(m);m.position.x=sign*s;
    if(gate)m.scale.z=.5;
    box(-sign*s*.5,1.407,0,s-.01,2.758,.08,red);
    // Keep the boss and stiles offset from the face to avoid coincident
    // triangles on the door and its metal fittings while it swings.
    for(const t of [.055,.945])box(-sign*s*t,1.406,0,.087,2.766,.102,wood);
    for(const face of [-1,1]){
     for(const height of [.166,1.115,2.648])box(-sign*s*.5,height,face*.056,s-.014,.122,.039,ink);
     for(let j=1;j<5;j++)box(-sign*s*j/5,1.855,face*.043,.014,1.39,.009,wood);
     for(const height of [.166,1.115,2.648])for(const t of [.12,.5,.88])
      box(-sign*s*t,height,face*.081,.054,.054,.018,metal);
     if(gate){
      // 40 mm timber with a recessed brass pull. The ring lies flat
      // against its backing plate, within the 47 mm sweep each side.
      const u=-sign*(s-.155);
      box(u,1.43,face*.052,.219,.24,.026,ink);
      box(u,1.43,face*.070,.144,.158,.014,metal);
      for(const k of [-1,1])box(u+k*.05,1.33,face*.082,.021,.162,.020,metal);
      box(u,1.245,face*.083,.12,.027,.022,metal);
      continue;
     }
     box(-sign*(s-.155),1.43,face*.072,.219,.24,.043,ink);
     box(-sign*(s-.155),1.43,face*.113,.144,.158,.052,metal);
     for(const k of [-1,1])box(-sign*(s-.155)+k*.05,1.33,face*.137,.021,.162,.025,metal);
     box(-sign*(s-.155),1.245,face*.137,.12,.027,.028,metal);
    }
    finish();
    parts.push({m,sign,size:s,o:solid(x,y+1.4,n,.05,1.395,.05,true)});
   }
   pivots.push({base,d,parts,profile,amount:0,dir:1,hold:0});
  }
  const cache=new Map();
  function request(scene){
   if(cache.has(scene))return cache.get(scene);
   const job=window.TempleAssets.fetch('potala/'+scene+'.bin.gz').then(r=>{
    if(!r.ok)throw Error('Shöl '+scene);return r.arrayBuffer()
   }).then(bytes=>window.PotalaData.parse(bytes)).finally(()=>cache.delete(scene));
   cache.set(scene,job);return job;
  }
  const artMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x15100a});
  // The print hall's PTL1 group combines all seven bays and their canopies.
  // Retain the distinct poses of all four wing figures. Keep the complete
  // group until all three central textured assets can be shown together.
  async function printHall(obj,p){
   const art=window.PalaceStatues,geo=obj.geometry,pos=geo.attributes.position;
   if(!art?.display||pos.count!==219480)return;
   const bays=[['crowned',-3.09,1.91],['buddha',0,2.32],['guanyin',3.09,1.91]];
   // Triangle spans for 51.bin.gz group 6. Reject another mesh revision
   // if the lotus seats or canopy posts no longer match these boundaries.
   const spans=bays.map(([,x],i)=>{
    const offset=9246*i,start=(26472+offset)*3,end=(32740+offset)*3;
    return {halo:(25072+offset)*3,start,end,x};
   });
   for(const {start,end,x} of spans){
    if(abs(pos.getX(start)+p.ax-x-(x===0 ? .920 : .768))>.002||
       abs(pos.getY(start)-.987)>.002||abs(pos.getX(end)+p.ax-x+1.319)>.002||
       abs(pos.getZ(end)+p.az+7.668)>.002)return;
   }
   let scene=root;while(scene.parent)scene=scene.parent;
   const figures=await Promise.all(bays.map(([id,,h])=>art.display(T,scene,id,h)));
   if(!obj.parent||figures.some(m=>!m))return;
   const group=new T.Group(),lod=new T.LOD(),ornaments=new T.Group();
   lod.layers.set(1);lod.addLevel(ornaments,0);lod.addLevel(new T.Group(),13,.14);group.add(lod);
   group.name='雪城印经堂 · 三尊与供器 · 陈设推拟';group.layers.set(1);
   // Undo the PTL furniture fit so the supplied sculptures retain their proportions.
   group.scale.set(1/p.sx,1/p.sy,1/p.sz);
   const index=new Uint32Array(pos.count-spans.reduce((n,s)=>n+s.end-s.start,0));
   let from=0,cursor=0;
   for(const [i,{halo,start,end,x}] of spans.entries()){
    for(;from<start;from++)index[cursor++]=from;
    from=end;
    // Leave clear space behind the carved lotus seats, in front of the mural.
    for(let j=halo;j<start;j++)pos.setZ(j,pos.getZ(j)-.51);
    const m=figures[i];
    m.position.set((x-p.ax)*p.sx,.984*p.sy,(-8.388-p.az)*p.sz);
    group.add(m);
    const centre=x===0,relief=art.relief(T,centre),radius=centre?1.435:1.198;
    relief.position.set(m.position.x,(centre?2.498:2.242)*p.sy,((centre?-9.379:-9.299)-p.az)*p.sz);
    relief.scale.set(radius*p.sx,radius*p.sy,1);ornaments.add(relief);
   }
   for(;from<pos.count;from++)index[cursor++]=from;
   pos.needsUpdate=true;geo.setIndex(new T.BufferAttribute(index,1));
   // The four flanking discs have their own measured centres and aren't
   // repeats of the centre bays. Test the first vertex of each PTL annulus
   // before laying a close-range relief just forward of its raised border.
   for(const [tri,x] of [[4062,-9.27],[14772,-6.18],[52810,6.18],[62618,9.27]]){
    const j=tri*3,r=x-pos.getX(j)-p.ax;
    if(abs(r-(abs(x)>8?1.058:1.127))>.003||abs(pos.getZ(j)+p.az+8.79)>.028)continue;
    const rim=art.relief(T,false);
    rim.scale.set(r*.969*p.sx,r*.969*p.sy,.54);
    const z=(abs(x)>8?-8.627:-8.643)-p.az;
    closeDisplay(group,rim,(x-p.ax)*p.sx,pos.getY(j)*p.sy,z*p.sz,7.4);
   }
   const cups=art.offerings(T,false);
   cups.position.set(-p.ax*p.sx,.752*p.sy,(-7.413-p.az)*p.sz);
   ornaments.add(cups);obj.add(group);
   // Flank the central sculpture on the raised dais, well above the
   // printing tables that project over the lower shelves of the side bays.
   const burner=await art.display(T,scene,'burner',.39);
   if(!obj.parent||!burner)return;
   for(const side of [-1,1]){
    const vessel=side===1?burner:burner.clone();
    vessel.position.set(cups.position.x+side*1.052,.984*p.sy,(-7.91-p.az)*p.sz);
    ornaments.add(vessel);
   }
  }
  // The seven scans in scene 51 include their own feet or lotus seats.
  // Keep the shared carved altar and the offering ledge. In this PTL1
  // revision each bay has two extra boxes just before its backing disc.
  const printBays=[11682,16386,21090,30024,38958,47892,52596];
  const ledge=.752,discInset=.43;
  function fitPrintFigures(geo,from,figures,p){
   const pos=geo.attributes.position,normal=geo.attributes.normal;
   const index=new Uint32Array(pos.count-printBays.length*72);
   let k=0,src=0;
   for(const [j,g] of figures.entries()){
    const bay=printBays[j];
    for(;src<bay+432;src++)index[k++]=src;
    src=bay+504;
    // Leave clearance for the deepest lotus base and the close-up relief.
    for(let i=src;i<bay+4704;i++)pos.setZ(i,pos.getZ(i)-discInset);
    const end=from+g.count;
    let l=Infinity,r=-Infinity,foot=Infinity,tip=-Infinity,back=Infinity,front=-Infinity;
    for(let i=from;i<end;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
     l=min(l,x);r=max(r,x);foot=min(foot,y);tip=max(tip,y);back=min(back,z);front=max(front,z);
    }
    // Fit all axes with one world-space scale. Limit the central trio by
    // the canopy and all seven by the clear depth in front of the discs.
    const height=[1.52,1.52,1.96,2.32,1.96,1.52,1.52][j];
    const s=min(p.sy,height/(tip-foot),2.16*p.sx/(r-l),1.46*p.sz/(front-back));
    const cx=(j-3)*3.09-p.ax,cz=-8.95-p.az;
    for(let i=from;i<end;i++){
     pos.setXYZ(i,cx+(pos.getX(i)-(l+r)/2)*s/p.sx,ledge+(pos.getY(i)-foot)*s/p.sy,cz+(pos.getZ(i)-back)*s/p.sz);
     const x=normal.getX(i)*p.sx,y=normal.getY(i)*p.sy,z=normal.getZ(i)*p.sz,len=hypot(x,y,z)||1;
     normal.setXYZ(i,x/len,y/len,z/len);
    }
    from=end;
   }
   for(;src<pos.count;src++)index[k++]=src;
   geo.setIndex(new T.BufferAttribute(index,1));
  }
  function printOfferings(obj,p){
   const art=window.PalaceStatues;
   if(!art?.offerings||!art.relief)return;
   const group=new T.Group();
   group.name='雪城印经堂 · 三尊与供器 · 陈设推拟';group.layers.set(1);
   group.scale.set(1/p.sx,1/p.sy,1/p.sz);
   for(const x of [-9.27,-6.18,6.18,9.27]){
    const outer=abs(x)>8,rim=art.relief(T,false);
    const r=outer?1.048:1.064,y=outer?1.9423:2.0071,z=(outer?-8.627:-8.643)-discInset;
    rim.scale.set(r*p.sx,r*p.sy,.54);
    closeDisplay(group,rim,(x-p.ax)*p.sx,y*p.sy,(z-p.az)*p.sz,7.4);
   }
   closeDisplay(group,art.offerings(T,false),-p.ax*p.sx,ledge*p.sy,(-7.413-p.az)*p.sz,13);
   obj.add(group);
  }
  function mount(p,data){
   const {x,n,q,ax,az,sx,sy,sz,groups}=p;
   const geo=new T.BufferGeometry(),draw=data.groups.filter((_,i)=>groups?groups.includes(i):i!==0);
   const print=p.scene===51&&groups?.length===1&&groups[0]===6;
   const figures=print?data.groups.filter(g=>g.name.startsWith('后部须弥座')&&g.name.endsWith('用户FBX')):[];
   const uploads=figures.length===7&&draw[0]?.count===57300;
   if(uploads)draw.push(...figures);
   const size=draw.reduce((sum,g)=>sum+g.count,0);
   for(const [name,source] of [['position',data.positions],['normal',data.normals],['color',data.colors]]){
    const a=new Float32Array(size*3);let start=0;
    for(const g of draw){
     a.set(source.subarray(g.start*3,3*(g.start+g.count)),start);start+=3*g.count;
    }
    if(name==='position')for(let j=0;j<a.length;j+=3){a[j]-=ax;a[j+2]-=az}
    geo.setAttribute(name,new T.BufferAttribute(a,3));
   }
   if(uploads)fitPrintFigures(geo,draw[0].count,figures,p);
   const obj=new T.Mesh(geo,artMat);
   obj.layers.set(1);obj.name=draw.map(g=>g.name).join(' / ');
   obj.position.set(x,L.height(x,-n)+.013,-n);obj.rotation.y=q*PI/2;obj.scale.set(sx,sy,sz);
   root.add(obj);
   if(uploads)printOfferings(obj,p);
   else if(print)
    printHall(obj,p).catch(e=>console.warn('Shöl shrine:',e.message));
   return obj;
  }
  const items=L.props.map(p=>({p,pending:false,obj:null,retry:0}));
  let last=0,jobs=0;
  function pose(r){
   const {d:{side,x,n},amount,dir,profile}=r;
   const angle=amount*amount*(3-2*amount)*profile.turn;
   for(const leaf of r.parts){
    const {o,m,sign,size}=leaf;
    m.rotation.y=-dir*sign*angle;
    const a=sign*size*(1-.5*cos(angle)),b=-dir*size*.5*sin(angle);
    o.x=x+(side?b:a);o.z=-n+(side?-a:b);
    o.hx=.151+size*.5*(side?sin(angle):cos(angle));
    o.hz=.151+size*.5*(side?cos(angle):sin(angle));
   }
  }
  for(const r of pivots)pose(r);
  function update(t,eye,view,player,remotes){
   const dt=max(0,min(.09,t-last));last=t;
   root.visible=!!player&&player.z< -272&&player.z> -543;
   if(!root.visible)return;
   const x=player.x,n=-player.z;
   for(const {g,cx,cn,len} of paths)g.visible=max(abs(x-cx),abs(n-cn))<len/2+123;
   for(const {g,nearby,cx,cn,w,d} of list){
    const distance=max(abs(x-cx)-w/2,abs(n-cn)-d/2);
    g.visible=distance<32;
    nearby.visible=distance<13;
   }
   if(window.PalaceStatues?.display)for(const a of votives){
    if(a.loaded||t<(a.retry||0)||abs(player.y-a.y)>2.6||
       (x-a.x)**2+(n-a.n)**2>11**2)continue;
    let scene=root;while(scene.parent)scene=scene.parent;
    a.loaded=true;
    const retry=()=>{a.loaded=false;a.retry=t+12};
    window.PalaceStatues.display(T,scene,a.kind,.274).then(fig=>{
     if(!fig)return retry();
     // This is a tabletop miniature. Switch to the supplied lightweight
     // silhouette well before a full-size central figure would need to.
     if(fig.levels?.[1])fig.levels[1].distance=3.5;
     closeDisplay(a.g,fig,a.x-a.g.position.x,a.y-a.g.position.y,-a.n-a.g.position.z,8.5);
    }).catch(retry);
   }
   if(window.TempleAssets?.texture)for(const m of paintings.values()){
    if(m.pending||m.mat.visible||t<m.retry||!m.groups.some(g=>g.visible))continue;
    m.pending=true;
    window.TempleAssets.texture(T,'palace-art/'+m.key+'.webp').then(tex=>{
     tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
     m.mat.map=tex;m.mat.visible=true;m.mat.needsUpdate=true;
    }).catch(()=>{m.retry=t+5}).finally(()=>{m.pending=false});
   }
   const peers=[];
   if(remotes)for(const a of remotes){
    const p=a?.actor?.root?.position||a?.target||a;
    if(p&&p.z< -322&&p.z> -506)peers.push(p);
   }
   for(const r of pivots){
    const d=r.d,rx=x-d.x,rn=n-d.n;
    r.base.visible=abs(rx)<56&&abs(rn)<56;
    let dx=rx,dn=rn,dist=player.y>d.y+2.6?Infinity:rx*rx+rn*rn;
    if(r.base.visible)for(const p of peers){
     if(p.y>d.y+2.6)continue;
     const a=p.x-d.x,b=-p.z-d.n,k=a*a+b*b;
     if(k<dist){dist=k;dx=a;dn=b}
    }
    if(dist<3.34**2&&abs(d.side?dn:dx)<d.w*.5+1.13){
     // Keep the narrow transverse aisle inside the two-storey halls
     // clear of the leaves, even when the visitor turns immediately.
     if(!r.amount){
      const landing=L.loftAt(d.x,-d.n-.04);
      r.dir=landing&&L.rooms[landing.id].f===d.n?-1:(d.side?dx:-dn)<0?-1:1;
     }
     r.hold=t+.72;
    }
    const prior=r.amount;
    const open=(prior>0&&dist<4.08**2)||t<r.hold;
    r.amount=open?min(1,prior+dt/.38):max(0,prior-dt/.59);
    if(prior!==r.amount)pose(r);
   }
   for(const e of items){
    const {p}=e,a=abs(x-p.x),b=abs(n-p.n),dist=a*a+b*b;
    if(e.obj){
     e.obj.visible=dist<32**2;
     if(dist>76**2){root.remove(e.obj);e.obj.geometry.dispose();e.obj=null}
    }else if(dist<39**2&&!e.pending&&jobs<2&&t>=e.retry){
     e.pending=true;jobs++;
     request(p.scene).then(data=>{e.obj=mount(p,data)}).catch(()=>{e.retry=t+4}).finally(()=>{e.pending=false;jobs--});
    }
   }
  }
  function blocks(x,z){
   if(z> -324||z< -503)return false;
   for(const {d,parts,amount,dir,profile} of pivots){
    const rx=x-d.x,rn=-z-d.n;
    if(abs(rx)>d.w*.5+.50||abs(rn)>d.w*.5+.50)continue;
    const a=d.side?rn:rx,b=d.side?rx:-rn;
    const angle=amount*amount*(3-2*amount)*profile.turn;
    for(const {size,sign} of parts){
     const u=a-sign*size,v=b,dx=-sign*cos(angle),dz=-dir*sin(angle);
     // Swept player disk against the plank and its projecting brass pull.
     const along=u*dx+v*dz,normal=abs(v*dx-u*dz);
     const edge=max(0,-along,along-size);
     if(edge*edge+max(0,normal-profile.plank)**2<.34**2)return true;
     const pull=max(0,size-.22-along,along-size+.09);
     if(pull*pull+max(0,normal-profile.pull)**2<.34**2)return true;
    }
   }
   return false;
  }
  return {root,update,blocks};
 }
 window.SholRooms={create};
})();

// Open ground-storey doors below the two eastern window stacks. The
// timber lips use the very same rise, run and landings as shared navigation.
(function(){
 'use strict';
 function create(T,root,cameraObstacles){
  const layout=window.TempleNavigation?.palaceLayout;
  if(!layout?.whitePassages)return null;
  const {courtY,mainY}=layout,rise=mainY-courtY;
  const group=new T.Group();group.name='白宫 · 两侧门厅与内梯';root.add(group);
  const black=0x2d2021,indigo=0x263a4a,red=0x8b3021,teal=0x246256;
  const gold=0xd99a44,umber=0x49251b,ivory=0xe3cba5;
  const unit=new T.BoxGeometry(),matrix=new T.Object3D(),color=new T.Color();
  for(const a of layout.whitePassages){
   const batch=[],lamps=[];
   const {x,n,dir,start,stop,end,back,count,half}=a;
   const Z=u=>n+dir*u,length=Math.abs(stop-start),step=length/count,dh=rise/count;
   const runCentre=(start+stop)/2,slope=dir*Math.atan2(rise,length),span=Math.hypot(rise,length);
   function box(u,v,h,w,d,l,c,tilt=0,light=false){
    (light?lamps:batch).push([u,v,h,w,d,l,c,tilt]);
   }
   function beam(u,v,h,w,d,l,c){
    box(u,v,h,w,d,l,c);
    cameraObstacles.push({x:u,y:courtY+h,z:-v,hx:w*.5,hy:l*.5,hz:d*.5});
   }
   // Static open position only for the standalone architectural viewer.
   box(65.19,n,4.147,.82,3.92,.412,black);
   box(65.41,n,4.012,.28,3.7,.12,red);
   for(const sign of [-1,1]){
    box(65.21,n+sign*1.624,2,.75,.688,4,black);
    box(65.51,n+sign*1.335,2,.24,.106,4,red);
    box(65.58,n+sign*1.471,2,.08,.068,4,gold);
    if(window.PalaceGates&&layout.gates)continue;
    const side=n+sign*half;
    box(65.34,side,1.97,1.06,.10,3.93,0x28232a);
    for(const h of [.39,1.04,2.99,3.58]){
     box(65.32,side-sign*.055,h,1.02,.041,.088,0x774423);
     for(const u of [65,65.29,65.6])box(u,side-sign*.086,h,.064,.047,.057,gold);
    }
    box(65.691,side-sign*.102,1.74,.074,.052,.29,gold);
   }
   // Two thresholds, a level turn at the foot and an unobstructed upper
   // landing. Only the lower 4.39 m of the east wall need a new lining.
   const foot=(back+start)/2,depth=Math.abs(start-back);
   box(65.52,n,-.054,1.04,half*2+.04,.108,0x8c6b50);
   box(x,foot,-.10,2.5,depth,.20,0x6e4432);
   box(x,(end+stop)/2,rise-.085,2.50,Math.abs(end-stop),.17,0x743d23);
   beam(x,foot,4.114,2.5,depth,.195,umber);
   beam(x,(end+stop)/2,rise+4.00,2.5,Math.abs(end-stop)+.18,.206,umber);
   // The low plaster returns are flush with the high wall above.
   const from=n-dir*half,to=n+dir*half;
   box(64.975,(back+from)/2,rise/2,.24,Math.abs(back-from),rise,0xa65730);
   box(64.975,(end+to)/2,rise/2,.24,Math.abs(end-to),rise,0xa65730);
   box(64.975,n,(rise+3.93)/2,.24,half*2,rise-3.93,0x743419);
   box(62.56,(back+end)/2,rise/2,.22,Math.abs(end-back),rise,0xb46d37);
   box(x,back,2.145,2.49,.215,4.29,0xa55b2c);
   for(const z of [back+dir*.30,n,start-dir*.15]){
    for(const [y,w,d,c] of [[3.83,.233,.225,black],[3.69,.177,.066,teal],[3.634,.18,.033,gold]])
     box(x,z,y,2.34,w,d,c);
   }
   // A lamp in a timber grille marks the turn, also in software rendering.
   box(62.692,n,1.94,.104,1.91,2.34,umber);
   box(62.748,n,1.94,.038,1.62,2.035,0xffcc78,0,true);
   for(let j=-2;j<=2;j++){
    box(62.789,n+.298*j,1.94,.06,.045,2.07,red);
    box(62.802,n,1.94+.34*j,.078,1.66,.047,red);
   }
   for(const side of [-1,1])for(const [y,w,c]of [[.62,.078,red],[.714,.041,gold],[3.19,.152,teal]]){
    box(62.747,n+side*.889,y,.155,.123,w,c);
   }
   box(x,runCentre,rise/2+4.087,2.5,span+.14,.17,umber,slope);
   for(let i=0;i<8;i++){
    const h=(i+.5)/8*rise,z=start+dir*length*(i+.5)/8;
    beam(x,z,h+3.894,2.48,length/8+.01,.29,red);
    box(x,z,h+3.716,2.31,.12,.094,teal);
    box(x,z,h+3.645,2.30,.125,.042,gold);
   }
   for(const sign of [-1,1]){
    const u=x+sign*.992;
    box(u,runCentre,rise/2+1.018,.119,span+.07,.135,red,slope);
    box(u,runCentre,rise/2+1.104,.101,span+.087,.034,gold,slope);
    box(u,runCentre,rise/2+.216,.127,span+.055,.178,black,slope);
   }
   for(let i=0;i<count;i++){
    const z=start+dir*step*(i+.5),y=dh*(i+1);
    box(x,z,y-.112,2.49,step,.224,i%2?0x81462b:0x935234);
    box(x,z-dir*(step/2+.006),y-.049,1.89,.016,.04,0xc19259);
    if(i%3===0||i===count-1)for(const side of [-1,1]){
     const u=x+side*.992;
     box(u,z,y+.46,.086,.087,.934,umber);
     box(u,z,y+.736,.098,.098,.076,gold);
    }
   }
   // The static volumes are spatially grouped, so a camera in the court
   // can cull each staircase independently.
   for(const arr of [batch,lamps]){
    const mat=arr===batch?new T.MeshLambertMaterial({emissive:0x1c0e06}):new T.MeshBasicMaterial({toneMapped:false});
    const mesh=new T.InstancedMesh(unit,mat,arr.length);
    mesh.name=(dir>0?'南':'北')+(arr===batch?'副门 · 门厅与木梯':'副门 · 灯窗');
    arr.forEach(([u,v,h,w,d,l,c,tilt],i)=>{
     matrix.position.set(u,courtY+h,-v);matrix.rotation.set(tilt,0,0);
     matrix.scale.set(w,l,d);matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);
     mesh.setColorAt(i,color.set(c));
    });
    mesh.layers.set(1);mesh.computeBoundingSphere();group.add(mesh);
   }
  }
  return group;
 }
 window.WhitePassages={create};
})();

/* Read the exact chamber extents and unblocked portal spans used on the
   server. Build the interiors in the original hill scene, in metres. */
(function(){
 'use strict';
 function create(T,root,cameraObstacles){
  const L=window.TempleNavigation?.palaceLayout?.courtWings;
  if(!L)return;
  const wing=new T.Group();wing.name='德阳夏 · 僧校与南北廊';root.add(wing);
  const palette=[0x8a241d,0x386a65,0xbe7434,0x522c27,0x284658];
  const red=0x8f3222,dark=0x42211a,gold=0xe7af52,cream=0xe6c894;
  const rows=[],lights=[],geo=new T.BoxGeometry(),m=new T.Object3D(),color=new T.Color();
  const add=(x,n,h,w,d,t,col,lit=false)=>(lit?lights:rows).push([x,n,h,w,d,t,col]);
  // A single instanced batch per finish. Rotate only the plan convention,
  // never the direction of the running bond or the height axis.
  const oriented=(side,p,at,h,span,depth,t,col,lit)=>{
   if(side)add(p,at,h,depth,span,t,col,lit);
   else add(at,p,h,span,depth,t,col,lit);
  };
  for(const {l,r,s,n,f,h} of L.slabs){
   const x=(l+r)/2,a=(s+n)/2,w=r-l,d=n-s;
   add(x,a,f-.074,w+.13,d+.13,.148,0xb2845c);
   add(x,a,f+h+.04,w+.16,d+.16,.08,dark);
   // Bands of hand planed boards, cross beams and a woven aisle runner.
   const count=Math.ceil(d/.65);
   for(let i=0;i<count;i++){
    add(x,s+(i+.5)*d/count,f+.003,w,d/count-.011,.006,[0xb98252,0xbc8859,0xc48e5c,0xb78353][i%4]);
   }
   const beams=Math.ceil(w/2.56);
   for(let j=0;j<beams;j++){
    const u=l+(j+.5)*w/beams;
    add(u,a,f+h-.122,.245,d,.244,0x64331f);
    add(u,a,f+h-.247,.09,d,.017,0xba732f);
    for(const side of [-1,1]){
     add(u,a+side*(d*.5-.42),f+h-.327,.326,.72,.164,red);
     add(u,a+side*(d*.5-.42),f+h-.435,.338,.83,.067,gold);
    }
   }
   if(w>d||l>100){
    const side=l>100;
    const rug=(u,h,span,depth,col)=>oriented(side,(side?x:a)+u,side?a:x,f+h,span,depth,.007,col);
    const span=(side?d:w)-.82;
    rug(0,.011,span,1.62,0x6a211e);rug(0,.015,span-.13,1.48,0xa0442c);
    for(const flank of [-1,1]){
     rug(flank*.655,.019,span-.19,.059,gold);rug(flank*.568,.020,span-.21,.085,0x225052);
    }
    for(let k=-Math.floor(span/4.6);k<=Math.floor(span/4.6);k++){
     for(const z of [-1,1]){
      oriented(side,(side?x:a)+z*.405,(side?a:x)+2.17*k,f+.021,.15,.086,.006,cream);
     }
    }
   }
   if(f){
    // The upper room sits on a solid white masonry base, concealed
    // below the wooden floor. A timber lip leaves the final step level.
    add(x,a,f*.5-.133,w,d,f-.25,0xc68b52);
    add(x,a,f-.208,w+.17,d+.18,.184,dark);
    cameraObstacles.push({x,z:-a,y:L.y+f-.081,hx:w*.5,hz:d*.5,hy:.081});
   }
  }
  for(const {l,r,s,n,f,t,side} of L.walls){
   const x=(l+r)/2,a=(s+n)/2,length=side?n-s:r-l;
   const band=(y,h,d,col)=>oriented(side,side?x:a,side?a:x,y,length,d,h,col);
   add(x,a,(f+t)/2,r-l,n-s,t-f,side?0xd5ae7a:0xe0bc84);
   if(t-f>2.95){
    band(f+.242,.484,.285,0x612d22);
    band(f+.542,.116,.301,0x9c432c);
    band(f+.621,.044,.306,gold);
   }
   band(t-.366,.143,.284,0x355654);
   band(t-.252,.071,.292,gold);band(t-.103,.21,.329,dark);
  }
  for(const {side,p,at,w,f,clear} of L.doors){
   // Carved red jambs and a blue-green lintel are visible from both
   // directions. The whole walkable opening is unobstructed.
   const bar=(u,v,b,d,t,c)=>oriented(side,p,at+u,f+v,b,d,t,c);
   for(const k of [-1,1]){
    const u=k*(w/2+.121);
    bar(u,clear*.5,.242,.454,clear,dark);
    bar(u,clear*.5,.164,.496,clear-.16,red);
    for(const h of [.185,clear-.247])bar(u,h,.251,.544,.137,gold);
   }
   bar(0,clear+.091,w+.58,.544,.18,0x2f4e58);
   bar(0,clear+.214,w+.74,.586,.07,gold);
   bar(0,clear+.35,w+.86,.66,.19,0x631f17);
   for(let j=-3;j<=3;j++)bar(j*w/7,clear+.093,.097,.581,.093,cream);
  }
  // A flat woven threshold covers the old centre-post mortise. Its
  // hem ends before the recessed jambs and does not raise the sill.
  add(100.83,567.50,.005,2.65,1.93,.010,0x75291e);
  add(100.83,567.50,.012,2.51,1.79,.006,0xb97536);
  add(100.83,567.50,.017,2.46,1.73,.004,0x763229);
  for(const k of [-1,1]){
   add(100.83,567.5+.785*k,.021,2.42,.074,.004,0x255652);
   for(let i=-9;i<=9;i++)add(100.83+1.365*k,567.5+.094*i,.006,.085,.036,.008,cream);
  }
  // Painted shutters and twin bands of woven fabric on the school wall.
  for(const sign of [-1,1]){
   const n=567.5+sign*2.63;
   add(109.842,n,2.142,.08,1.33,2.34,dark);
   add(109.784,n,2.175,.061,1.151,2.10,0x284950);
   for(let j=-4;j<=4;j++)add(109.73,n+j*.121,2.18,.055,.05,1.88,j%2?0xb76b35:0x8b3b23);
   for(const h of [1.12,2.16,3.21])add(109.661,n,h,.117,1.31,.081,gold);
  }
  add(109.78,567.5,2.084,.208,1.97,2.86,0x541a19);
  add(109.628,567.5,2.084,.112,1.79,2.71,0xe0a949);
  add(109.551,567.5,2.084,.044,1.66,2.57,0x355654);
  if(window.TempleAssets?.texture){
   const panel=new T.Mesh(new T.PlaneGeometry(1.54,2.25),new T.MeshBasicMaterial({color:0xffecd2}));
   panel.rotation.y=-Math.PI/2;panel.position.set(109.519,L.y+2.084,-567.5);
   panel.visible=false;panel.layers.set(1);wing.add(panel);
   window.TempleAssets.texture(T,'palace-art/pureland.webp').then(map=>{
    map.colorSpace=T.SRGBColorSpace;panel.material.map=map;panel.material.needsUpdate=true;panel.visible=true;
   }).catch(()=>{});
  }
  for(const [x,n] of L.posts){
   add(x,n,1.89,.29,.29,3.78,0x943d27);
   for(const [h,w,d,t,c] of [[.16,.42,.42,.32,0x7e6956],[.425,.33,.33,.13,gold],[3.23,.36,.36,.21,0x215e5c],
      [3.38,.4,.4,.09,gold],[3.51,.58,.48,.18,red],[3.72,1.19,.49,.24,0x38464d],[3.93,1.61,.47,.14,gold]]){
    add(x,n,h,w,d,t,c);
   }
  }
  for(const [x,n,w,face,f=0] of L.shelves){
   const place=(u,v,h,a,b,d,c)=>add(x+u,n+v*face,h+f,a,b,d,c);
   place(0,0,1.31,w,.608,2.62,dark);
   place(0,.31,1.37,w-.12,.026,2.27,0x241519);
   place(0,0,2.61,w+.09,.703,.146,red);
   place(0,0,2.53,w+.12,.713,.041,gold);
   const bays=Math.max(3,Math.round(w/.782)),pitch=(w-.12)/bays;
   for(let j=0;j<=bays;j++){
    place((j-.5*bays)*pitch,.33,1.35,.069,.079,2.32,0x9b4722);
    if(j===bays)break;
    const a=(j+.5-.5*bays)*pitch;
    for(let k=0;k<4;k++){
     const y=.35+.54*k,thread=palette[(j*11+k)%5];
     place(a,.325,y+.094,pitch-.13,.045,.19,thread);
     place(a,.328,y+.243,pitch-.11,.037,.079,cream);
     place(a,.352,y+.127,.119,.015,.227,gold);
     place(a,.361,y+.131,.061,.012,.164,0xffde9b);
    }
   }
   for(let k=0;k<=4;k++)place(0,.329,.288+.54*k,w,.11,.066,0xa8562c);
  }
  for(const [x,n,w] of L.tables){
   for(const dx of [-1,1])for(const dn of [-1,1])add(x+dx*(w*.5-.11),n+dn*.218,.28,.134,.106,.56,0x842a24);
   add(x,n,.447,w-.045,.544,.18,0xa84420);
   add(x,n,.573,w,.6,.098,dark);
   add(x,n,.634,w+.01,.61,.033,gold);
   if(x>102)continue;
   for(const dx of [-1,1]){
    add(x+dx*w*.26,n,.687,.668,.314,.064,0xe2ba71);
    add(x+dx*w*.26,n,.74,.682,.342,.041,dx===1?0x215c59:0x883024);
    add(x+dx*w*.26,n,.767,.084,.348,.016,cream);
   }
  }
  // The desks, musical instruments and living quarters are read from the
  // same layout as the walking capsules. Batch each suite independently so
  // the distant wings do not submit all their small objects for every view.
  const lacquer=0x85251f,jade=0x23635e,blue=0x20435d,paper=0xf1d898,brass=0xd09038,
   silver=0xd9cabe,wood=0x87452b,ink=0x241c1d,thread=0xe3ae5b;
  const circle=new T.CylinderGeometry(.5,.5,1,24),round=new T.SphereGeometry(.5,16,10);
  const cast=new T.MeshLambertMaterial({emissive:0x110904});
  const furnitureBatches=new Map();
  function workshop(x,n,f,quarter=0){
   // Local units are right, toward the worktop, up. Rotate about the
   // centre of a cabinet, including the spindles and the tilted tools.
   const batch=x>102?'僧校学具与法鼓':n<550?'茶灶与织锦作坊':f?'阅经台':'僧房起居';
   if(!furnitureBatches.has(batch))furnitureBatches.set(batch,new Map());
   const pieces=furnitureBatches.get(batch),angle=quarter*Math.PI/2;
   const X=Math.cos(angle),N=Math.sin(angle);
   const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle);
   const place=(shape,u,v,h,w,d,b,c,rx=0,rz=0)=>{
    m.position.set(x+X*u-N*v,L.y+f+h,-n-X*v-N*u);
    m.scale.set(w,b,d);m.rotation.set(rx,0,rz);m.quaternion.premultiply(rot);m.updateMatrix();
    if(!pieces.has(shape))pieces.set(shape,[]);
    pieces.get(shape).push([m.matrix.clone(),c]);
   };
   const b=(...args)=>place(geo,...args),disk=(u,v,h,r,b,c)=>place(circle,u,v,h,r,r,b,c);
   const oval=(...args)=>place(round,...args);
   const spindle=(u,v,h,r,l,c)=>place(circle,u,v,h,r,r,l,c,0,Math.PI/2);
   const log=(u,v,h,r,l,c)=>place(circle,u,v,h,r,r,l,c,Math.PI/2);
   function table(w,d,t){
    for(const s of [-1,1]){
     for(const a of [-1,1]){
      b(s*(w/2-.106),a*(d/2-.107),t/2-.05,.118,.116,t-.1,wood);
      b(s*(w/2-.106),a*(d/2-.107),.082,.15,.15,.075,brass);
     }
     b(s*(w/2-.106),0,.154,.093,d-.15,.087,lacquer);
    }
    b(0,0,t-.159,w-.10,d-.105,.20,lacquer);
    b(0,0,t-.076,w,d,.046,brass);
    b(0,0,t-.027,w-.018,d-.015,.054,dark);
    b(0,-d/2+.043,t-.171,w-.30,.03,.104,jade);
    for(const s of [-1,0,1])b(s*(w*.5-.235),-d/2+.019,t-.171,.065,.017,.065,gold,0,.785);
   }
   function writing(u,v,h,shade){
    b(u,v,h+.025,.81,.333,.05,shade);
    b(u,v,h+.061,.753,.303,.026,paper);
    for(const s of [-1,1])b(u+s*.31,v,h+.077,.009,.269,.006,lacquer);
    for(let j=0;j<5;j++)for(const s of [-1,1])
     b(u+s*.14,v-.087+j*.043,h+.078,.22+.028*Math.sin(j+s),.009,.006,ink);
   }
   function brushes(u,v,h){
    disk(u,v,h+.09,.123,.18,jade);
    for(const dh of [.032,.163])disk(u,v,h+dh,.133,.023,brass);
    for(const s of [-1,0,1]){
     const v2=v+s*.018,t=h+.287+.033*Math.cos(s);
     place(circle,u+s*.048,v2,t,.017,.017,.315,thread,0,-s*.19);
     place(circle,u+s*.081,v2,t+.161,.023,.023,.04,dark,0,-s*.19);
     oval(u+s*.09,v2,t+.198,.023,.023,.066,ink);
    }
   }
   return {place,b,disk,oval,spindle,log,table,writing,brushes};
  }
  for(const [x,n] of L.tables){
   if(x<102)continue;
   const {disk,writing,brushes,b}=workshop(x,n,0,n<567.5?2:0);
   writing(-.29,0,.651,blue);
   brushes(.77,.11,.651);
   disk(.32,.02,.678,.22,.05,0x444046);disk(.32,.02,.705,.158,.009,ink);
   b(-.19,-.211,.66,.54,.025,.021,gold);
   b(-.49,-.211,.66,.067,.025,.021,dark);
   // A felt kneeling cushion under the edge of each desk.
   b(0,-.69,.049,1.16,.58,.083,lacquer);b(0,-.69,.103,1.09,.528,.031,thread);
   b(0,-.69,.125,1.02,.48,.018,jade);
  }
  for(const a of L.furniture){
   const {x,n,f,kind}=a;
   const {place,b,disk,oval,spindle,log,table,writing,brushes}=
    workshop(x,n,f,kind==='read'?-1:x>102?1:kind==='rest'?0:2);
   if(kind==='copy'){
    table(2.2,.84,.69);
    b(0,0,.706,1.17,.592,.032,blue);
    b(0,0,.728,1.09,.515,.018,paper);
    for(const s of [-1,1])log(.54*s,0,.762,.073,.58,thread);
    for(let j=0;j<7;j++)for(let k=0;k<3;k++)
     b(-.36+k*.346,.187-j*.058,.742,.272+.049*Math.cos(j+k),.008,.008,k===0&&j===0?red:ink);
    disk(.785,-.085,.722,.292,.064,0x474344);disk(.785,-.085,.761,.216,.015,ink);
    brushes(-.85,.17,.69);
    for(let i=0;i<4;i++)log(-.92+i*.075,-.188,.726,.07,.335,i%2?gold:cream);
   }else if(kind==='drum'){
    // Upright double-headed drum on a yoke. Attachments follow the rim.
    for(const s of [-1,1]){
     b(.692*s,0,.096,.206,.823,.186,dark);
     b(.692*s,0,1.09,.11,.156,2.05,lacquer);
     for(const h of [.245,1.932,2.064])b(.692*s,0,h,.165,.199,.055,brass);
    }
    b(0,0,2.134,1.575,.22,.127,dark);b(0,0,2.214,1.58,.255,.034,gold);
    b(0,0,.416,1.35,.12,.112,wood);spindle(0,0,1.274,.083,1.42,brass);
    log(0,0,1.274,1.244,.482,lacquer);log(0,0,1.274,1.251,.242,jade);
    for(const s of [-1,1]){
     log(0,s*.23,1.274,1.265,.09,brass);log(0,s*.276,1.274,1.175,.033,blue);
     log(0,s*.297,1.274,1.065,.031,0xe9ca8f);
     log(0,s*.314,1.274,.316,.008,red);log(0,s*.324,1.274,.149,.015,brass);
     for(let j=0;j<24;j++)oval(.562*Math.cos(j*Math.PI/12),s*.314,1.274+.562*Math.sin(j*Math.PI/12),.034,.028,.034,gold);
    }
    spindle(0,-.125,.479,.042,1.09,wood);oval(.47,-.125,.479,.19,.109,.125,red);
   }else if(kind==='tea'){
    // Hearth, copper kettle with bent spout and a staved butter churn.
    b(-.329,0,.402,1.239,1.028,.8,0x98462d);
    for(const h of [.097,.594,.788])b(-.329,0,h,1.263,1.06,.089,0x694033);
    b(-.329,-.532,.346,.56,.046,.367,ink);
    for(let i=-1;i<=1;i++)log(-.335+.143*i,-.457,.245,.128,.256,wood);
    for(const s of [-1,1])oval(-.319+.116*s,-.565,.347,.081,.039,.22,s===1?gold:0xd05222);
    disk(-.39,0,.855,.752,.082,ink);oval(-.39,0,1.125,.675,.69,.539,0xba633b);
    for(const h of [.971,1.213,1.342])disk(-.39,0,h,h===1.342?.472:.661,.034,brass);
    disk(-.39,0,1.395,.489,.086,dark);oval(-.39,0,1.455,.163,.153,.095,gold);
    for(const side of [-1,1])b(-.39+.24*side,0,1.504,.042,.047,.495,dark);
    spindle(-.39,0,1.749,.06,.536,dark);
    place(circle,-.026,0,1.236,.088,.088,.385,brass,0,-.573);
    disk(.678,0,.654,.463,1.25,wood);
    for(const h of [.084,.207,.971,1.204,1.283])disk(.678,0,h,.49,.059,brass);
    disk(.678,0,1.53,.066,.658,dark);spindle(.678,0,1.855,.067,.429,brass);
   }else if(kind==='weave'){
    // Warp threads pass between the cloth beam and a raised heddle.
    for(const s of [-1,1]){
     b(.711*s,0,.125,.16,1.634,.21,dark);
     b(.711*s,.565,.99,.128,.144,1.892,wood);
     b(.711*s,-.576,.538,.124,.134,.946,wood);
     b(.711*s,.023,.797,.092,1.425,.113,wood);
    }
    b(0,.565,1.892,1.539,.18,.101,dark);
    for(const s of [-1,1])spindle(0,.591*s,.849,.157,1.57,thread);
    spindle(0,-.59,.848,.233,1.191,jade);
    for(let i=-12;i<=12;i++){
     const c=i%5===0?gold:i%2?red:cream;
     b(i*.046,.397,1.344,.014,.011,.995,c,-.38);
     b(i*.046,-.203,.918,.044,.766,.025,i%5===0?gold:jade);
    }
    for(let i=0;i<4;i++){
     b(0,-.54+.149*i,.932,1.145,.029,.008,i%2?thread:lacquer);
     for(let k=-3;k<=3;k++)b(.16*k,-.47+.149*i,.935,.063,.064,.006,(k+i)%2?gold:red);
    }
    for(const h of [1.045,1.312])b(0,.104,h,1.245,.052,.057,dark);
    for(let j=-9;j<=9;j++)b(j*.064,.104,1.178,.014,.014,.215,brass);
    oval(.15,-.199,.987,.53,.112,.079,red);
   }else if(kind==='mount'){
    table(1.792,1.148,.71);
    b(-.13,.013,.749,.812,.926,.055,red);b(-.13,.013,.786,.753,.867,.019,thread);
    b(-.13,.013,.805,.652,.743,.019,blue);
    // Flat silk mounted below the eye line. Preserve the source scan's
    // aspect ratio. The visible cloth stays on the table as it streams.
    if(window.TempleAssets?.texture){
     const picture=new T.Mesh(new T.PlaneGeometry(.691*851/1080,.691),new T.MeshBasicMaterial({color:0xfff4dc}));
     picture.rotation.set(-Math.PI/2,0,Math.PI);
     picture.position.set(x+.13,L.y+f+.821,-n+.013);
     picture.layers.set(1);picture.visible=false;picture.name='东院 · 装裱案画心';wing.add(picture);
     window.TempleAssets.texture(T,'palace-art/silk1.webp').then(map=>{
      map.colorSpace=T.SRGBColorSpace;picture.material.map=map;
      picture.material.needsUpdate=true;picture.visible=true;
     }).catch(()=>{});
    }
    for(const s of [-1,1])spindle(-.13,.466*s,.818,.107,1.207,dark);
    for(let k=0;k<3;k++)log(.47+.135*k,.032,.781,.125,.912,[jade,red,cream][k]);
   }else if(kind==='rest'){
    // Painted bed frame with folded blankets, bolster and woven borders.
    for(const s of [-1,1])for(const q of [-1,1])b(s*.509,q*1.042,.241,.133,.136,.468,wood);
    b(0,0,.343,1.256,2.344,.169,wood);b(0,0,.419,1.27,2.366,.042,gold);
    b(0,0,.532,1.217,2.287,.194,cream);
    const cover=x>94?0x284456:x>80?0x7e2925:0x2b5952;
    b(0,-.335,.649,1.238,1.619,.049,cover);
    for(let i=0;i<6;i++)b(0,-1.067+i*.063,.679,1.246,.033,.025,i%2?gold:red);
    b(0,1.102,.686,1.237,.109,.496,wood);b(0,1.10,.961,1.267,.121,.058,gold);
    spindle(0,.838,.766,.262,.995,red);
    for(const dx of [-.421,.421])spindle(dx,.838,.766,.27,.068,brass);
    for(let k=0;k<3;k++)b(0,.329,.676+.069*k,1.08,.35,.073,k%2?thread:cover);
   }else if(kind==='read'){
    table(1.704,.803,.663);
    b(0,0,.723,.926,.49,.096,jade);writing(0,0,.771,lacquer);
    for(const s of [-1,1]){
     disk(.634*s,.146,.72,.257,.091,brass);
     disk(.634*s,.146,.798,.089,.095,dark);
     disk(.634*s,.146,.854,.182,.069,gold);
     oval(.634*s,.146,.954,.059,.054,.141,0xffde82);
    }
   }
  }
  for(const [suite,group] of furnitureBatches)for(const [shape,set] of group){
   const batch=new T.InstancedMesh(shape,cast,set.length);
   set.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color.setHex(c));});
   batch.computeBoundingSphere();batch.layers.set(1);batch.name='东院 · '+suite;wing.add(batch);
  }
  // Paper-shuttered windows behind the worktables, with dark reveals,
  // ochre mullions and a raised sill which clears the brush handles.
  for(const [x,n,f,sign] of [[109.842,558.48,0,-1],[66.478,584.58,L.top,1]]){
   add(x,n,f+2.153,.082,1.95,1.84,dark);
   add(x+sign*.053,n,f+2.153,.028,1.778,1.681,0xeeb374,true);
   for(let i=-3;i<=3;i++)add(x+sign*.079,n+i*.249,f+2.153,.043,.038,1.719,wood);
   for(const h of [1.55,2.15,2.75])add(x+sign*.1,n,f+h,.048,1.845,.059,red);
   add(x+sign*.049,n,f+1.233,.247,2.035,.089,dark);
   add(x+sign*.067,n,f+3.112,.264,2.162,.114,lacquer);
   add(x+sign*.067,n,f+3.189,.275,2.201,.047,gold);
  }
  // Warm shaded lamp in the centre of every suite. Emissive faces stay
  // visible indoors on both the software and the WebGL renderer.
  for(const [x,n,f=0] of [[106.24,557.6],[106.24,567.5],[106.24,577.4],[71.5,537.5],[89,537.5],[97,537.5],[75.8,587.33],[85.8,587.33],[96,587.33],[68.54,583.4,L.top]]){
   add(x,n,3.78+f,.036,.036,.58,dark);
   add(x,n,3.218+f,.365,.365,.464,0xffd380,true);
   for(const h of [2.956,3.487])add(x,n,f+h,.468,.468,.068,0xad5320);
   for(const dx of [-1,1])for(const dn of [-1,1])add(x+.178*dx,n+.178*dn,3.221+f,.048,.048,.48,red);
  }
  function emit(name,data,mat){
   m.rotation.set(0,0,0);
   const mesh=new T.InstancedMesh(geo,mat,data.length);
   data.forEach(([x,n,h,w,d,t,c],i)=>{
    m.position.set(x,L.y+h,-n);m.scale.set(w,t,d);m.updateMatrix();
    mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,color.setHex(c));
   });
   mesh.computeBoundingSphere();mesh.layers.set(1);mesh.name=name;wing.add(mesh);
  }
  emit('僧房与经室 · 房梁、门框与经架',rows,new T.MeshLambertMaterial({emissive:0x1b0e06}));
  emit('纱罩灯',lights,new T.MeshBasicMaterial({toneMapped:false}));
  return wing;
 }
 window.CourtWings={create};
})();

/* East vestibule → covered rise → Deyang Shar → the three timber flights.
   World coordinates in metres; n is northing (-world Z). The paving and the
   perimeter galleries follow the south and north PTL1 bays. */
(function(){
 'use strict';
 function create(T,root,cameraObstacles){
  const base=109.897,court=114.247,upper=118.637,mid=80.75,front=567.5;
  const rise=(court-base)/25;
  const {PI,atan,hypot,max,min}=Math;
  const gallery=new T.Group();gallery.name='德阳夏 · 穿堂石阶与三道木梯';root.add(gallery);
  const wood=[],plaster=[],glow=[],brass=[],dusk=0x362019,oxide=0x983127,burgundy=0x632218;
  const honey=0xdba654,jade=0x2b7165,indigo=0x1e3e54,ivory=0xe7d0a4;
  const raw=new T.BoxGeometry(),m=new T.Object3D(),colour=new T.Color();
  const box=(batch,x,n,y,w,d,h,paint,rx=0,rz=0,ry=0)=>batch.push([x,n,y,w,d,h,paint,rx,rz,ry]);
  function camera(x,n,y,w,d,h){
   cameraObstacles.push({x,z:-n,y,hx:w*.5,hz:d*.5,hy:h*.5});
  }
  // Each surface family is a single instanced draw. UVs remain on each
  // separate timber. The long axis of the grain follows the actual beam.
  function finish(batch,name,mat){
   const mesh=new T.InstancedMesh(raw,mat,batch.length);
   mesh.layers.set(1);mesh.name=name;
   batch.forEach(([x,n,y,w,d,h,col,rx,rz,ry],i)=>{
    m.position.set(x,y,-n);m.rotation.set(rx,ry,rz);m.scale.set(w,h,d);
    m.updateMatrix();mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,colour.set(col));
   });
   mesh.computeBoundingSphere();gallery.add(mesh);return mesh;
  }
  // Coarse wood figure dissolves to its mean before the lines are subpixel.
  const timber=new T.MeshLambertMaterial({emissive:0x150b05});
  timber.customProgramCacheKey=()=>'court-timber-v1';
  timber.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vCut;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vCut=vec3(uv,position.y);');
   shader.fragmentShader='varying vec3 vCut;\n'+shader.fragmentShader.replace('#include <color_fragment>',[
    '#include <color_fragment>',
    'float grainLine=48.*vCut.y+1.55*sin(vCut.x*5.6+vCut.y*4.2)+.48*sin(13.*vCut.x);',
    'float grainWeight=1.-smoothstep(.4,2.5,fwidth(grainLine));',
    'diffuseColor.rgb*=.97+.06*vCut.z+grainWeight*(.078*sin(grainLine)+.034*sin(grainLine*1.93));'
   ].join('\n'));
  };
  const datum=n=>base+min(1,max(0,(n-516)/10))*(court-base);
  // A rising lintel line follows the grade instead of cutting into heads
  // at the top of the stair. Clear space at the opening near x=82.8.
  for(const [a,b] of [[511.1,516],[516,526],[526,540.5]]){
   const n=(a+b)*.5,y=datum(n),angle=atan((datum(b)-datum(a))/(b-a));
   const length=hypot(b-a,datum(b)-datum(a)),lift=a===516?.18:0;
   box(wood,mid,n,y+4.61+lift,7.58,length,.126,0x482820,angle);
   for(let k=-6;k<=6;k++){
    const x=mid+k*.551;
    box(wood,x,n,y+4.509+lift,.104,length,.089,0x7b3925,angle);
    if(k%3===0)box(brass,x,n,y+4.458+lift,.022,length,.016,0xbf8342,angle);
   }
   for(const side of [-1,1]){
    const wall=mid+side*3.75;
    // The side walls have vertical ends where the stair changes grade.
    const lo=datum(a)-.24,hi=datum(b)+4.61+lift;
    box(plaster,wall,n,(lo+hi)/2,.17,b-a,hi-lo,side===1?0xc89666:0xbf865e);
    camera(wall,n,(lo+hi)/2,.20,b-a,hi-lo);
    for(const [v,h,t,c] of [[.285,.72,.069,dusk],[.601,.088,.098,oxide],[.672,.035,.107,honey],
      [3.77,.20,.059,burgundy],[3.93,.17,.086,jade],[4.04,.04,.103,honey],[4.22,.30,.11,dusk]]){
     box(wood,wall-side*(.082+t/2),n,y+v,t,length,h,c,angle);
    }
   }
   const k=a===516?10:1;
   for(let i=0;i<k;i++){
    const nc=a+(i+.5)*(b-a)/k;
    camera(mid,nc,datum(nc)+4.53+lift,7.5,(b-a)/k,.28);
   }
  }
  // Close the end of the taller vestibule and both changes in pitch.
  box(wood,mid,511.151,base+5.085,7.46,.099,1.031,burgundy);
  for(const n of [516,526])box(wood,mid,n,datum(n)+4.714,7.47,.176,.272,dusk);
  // Hand-set stone risers. The trim is on their vertical lip so the
  // surface under the avatar is at exactly the same elevation as navigation.
  const stones=[0xb89c7e,0xc9ae8c,0xc2aa8c,0xc1a481,0xb69474];
  for(const [s,n,count,stair] of [[511.1,516,5,false],[516,526,25,true],[526,540.5,13,false]]){
   const d=(n-s)/count;
   for(let j=0;j<count;j++){
    const a=s+d*j,z=a+d*.5,y=stair?base+rise*(j+1):datum(z);
    const trim=stair?.22:.13;
    box(plaster,mid,z,y-trim*.5-.019,7.50,d,trim,0x6a503a);
    const spans=stair?3:5;
    for(let q=0;q<spans;q++){
     const w=7.5/spans,x=77+(q+.5)*w;
     box(plaster,x,z,y-.024,w-.009,d-.007,.048,stones[(q*7+j*3+(j%3))%5]);
    }
    if(stair){
     box(wood,mid,a-.005,y-.055,7.32,.022,.057,0x70412b);
     box(brass,mid,a-.018,y-.039,7.24,.012,.013,honey);
    }
    for(const side of [-1,1]){
     const u=mid+side*2.92;
     box(plaster,u,z,y+.003,.235,d-.012,.009,0x714239);
     box(brass,u-side*.081,z,y+.01,.022,d-.017,.008,honey);
    }
   }
  }
  // Recessed wall lights, polychrome Tibetan beam ends and brackets.
  // Supports sit inside the wall clearance rather than in the walk lanes.
  function support(n,lantern){
   const y=datum(n),slope=n>516&&n<526?.20:0;
   box(wood,mid,n,y+4.567+slope,7.44,.34,.153,burgundy);
   box(wood,mid,n,y+4.46+slope,7.37,.362,.064,indigo);
   box(brass,mid,n,y+4.414+slope,7.32,.325,.024,honey);
   for(const side of [-1,1]){
    const x=mid+side*3.59;
    box(wood,x,n,y+1.997,.19,.274,4.22,oxide);
    box(wood,x-side*.099,n,y+1.91,.015,.115,3.43,0xb0432a);
    box(plaster,x,n,y+.126,.27,.47,.42,0x4e3a32);
    for(const [v,w,d,h,c] of [[.352,.27,.39,.06,honey],[3.39,.24,.36,.072,jade],[3.52,.28,.40,.16,indigo],
      [3.672,.48,.54,.14,oxide],[3.785,.80,.56,.09,honey],[3.92,1.1,.66,.19,jade],[4.04,1.29,.70,.069,dusk]]){
     box(wood,x-side*(w-.18)*.5,n,y+v,w,d,h,c);
    }
    box(wood,x-side*.514,n,y+4.265+slope/2,1.21,.44,.39+slope,oxide);
    box(wood,x-side*.49,n,y+4.228+slope/2,1.17,.469,.119,jade);
    for(let j=0;j<3;j++)for(const front of [-1,1])
     box(brass,x-side*(.17+.27*j),n+front*.338,y+3.924,.105,.023,.105,honey,0,PI*.25);
    if(lantern){
     const u=x-side*.175;
     box(wood,u,n,y+2.605,.34,.125,.087,dusk);
     box(brass,u,n,y+2.39,.13,.155,.304,0xb2763a);
     box(glow,u,n,y+2.12,.166,.207,.347,0xffbd65);
     for(const j of [-1,1]){
      box(brass,u,n,y+2.12+j*.197,.239,.263,.057,honey);
      box(wood,u-side*.089,n+.093*j,y+2.12,.017,.019,.383,burgundy);
     }
     box(brass,u,n,y+1.842,.097,.108,.107,honey,0,PI*.25);
    }
   }
  }
  [511.53,515.6,519.05,522.7,526.38,530.7,535,539.93].forEach((n,i)=>support(n,i%2===0));
  // Use the four existing credited collection images at the original
  // aspect ratio. Fetch only when a nearby player's camera sees the panel.
  function brocade(side,n,id,ratio){
   const x=mid+side*3.60,y=datum(n)+2.24,h=2.65,w=h*ratio;
   box(wood,x,n,y,.085,w+.20,h+.15,dusk);
   box(brass,x-side*.055,n,y,.04,w+.094,h+.076,honey);
   for(const k of [-1,1])box(wood,x-side*.075,n,y+k*(h/2+.095),.084,w+.401,.071,0x663322);
   const mat=new T.MeshBasicMaterial({color:0x8c3930,toneMapped:false});
   const panel=new T.Mesh(new T.PlaneGeometry(w,h),mat);
   panel.rotation.y=-side*PI*.5;panel.position.set(x-side*.082,y,-n);
   panel.layers.set(1);panel.name='藏画 · '+id;gallery.add(panel);
   let queued=false;
   panel.onBeforeRender=(_r,_s,camera)=>{
    if(queued||!window.TempleAssets?.texture||camera.position.distanceToSquared(panel.position)>4900)return;
    queued=true;
    window.TempleAssets.texture(T,'palace-art/'+id+'.webp').then(tex=>{
     tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
     mat.color.setHex(0xfff1d5);mat.map=tex;mat.needsUpdate=true;
    }).catch(()=>{queued=false;});
   };
  }
  brocade(-1,528.56,'silk1',851/1080);brocade(1,528.56,'silk2',800/1080);
  brocade(-1,537.48,'pureland',747/1080);brocade(1,537.48,'lotus',803/1176);
  for(const n of [513.57,532.85]){
   for(const side of [-1,1]){
    const x=mid+3.62*side,y=datum(n);
    box(wood,x,n,y+2.22,.104,2.31,2.33,dusk);
    box(glow,x-side*.063,n,y+2.22,.035,2.06,2.027,side<0?0xf1bf78:0xdda762);
    for(let k=-3;k<=3;k++)box(wood,x-side*.09,n+k*.331,y+2.22,.033,.041,2.04,burgundy);
    for(let k=-2;k<=2;k++)box(wood,x-side*.093,n,y+2.22+k*.385,.042,2.104,.041,dusk);
    for(const k of [-1,1]){
     box(wood,x-side*.081,n,y+2.22+k*1.193,.174,2.52,.102,oxide);
     box(brass,x-side*.175,n,y+2.22+k*1.193,.026,2.42,.026,honey);
    }
   }
  }
  // The skyline arrives asynchronously. Resample the six flat PTL1 earth
  // triangles for vertex shading only. All child vertices are barycentric
  // combinations of the source corners, preserving the exact entrance cut.
  // This surface pass changes only the material and vertex sampling.
  const hill=root.getObjectByName('布达拉宫 · 红山与雪城');
  function dressEarth(tier){
   if(!tier||tier.name!=='Potala · skyline')return;
   const plate=tier.children.find(o=>o.isMesh&&o.name.includes('德阳夏'));
   if(!plate||plate.geometry.index)return;
   const g=plate.geometry,{position:p,normal:n,color:c}=g.attributes;
   const index=[],faces=[];
   for(let j=0;j<p.count;j+=3){
    let flat=true;
    for(let k=j;k<j+3;k++){
     if(Math.abs(p.getY(k)+hill.position.y-court)>.001||Math.abs(c.getX(k)-.539)>.002||
       p.getX(k)+hill.position.x<62.95||p.getX(k)+hill.position.x>106.1||
       p.getZ(k)+hill.position.z> -538.5||p.getZ(k)+hill.position.z< -593.4){flat=false;break;}
    }
    if(flat)faces.push(j);else index.push(j,j+1,j+2);
   }
   if(!faces.length)return;
   const divisions=44,extra=faces.length*(divisions+1)*(divisions+2)/2;
   const arrays=[p,n,c].map(a=>{const out=new Float32Array(a.array.length+extra*3);out.set(a.array);return out;});
   const [P,N,C]=arrays;
   let next=p.count;
   const near=(d,w)=>1-min(1,max(0,d/w));
   for(const a of faces){
    for(let i=0;i<=divisions;i++){
     const count=divisions-i+1;
     for(let j=0;j<count;j++){
      const u=i/divisions,v=j/divisions,w=1-u-v,k=next*3;
      for(let d=0;d<3;d++){
       const r=a*3+d;
       P[k+d]=p.array[r]*w+p.array[r+3]*u+p.array[r+6]*v;
       N[k+d]=n.array[r]*w+n.array[r+3]*u+n.array[r+6]*v;
      }
      const x=P[k]+hill.position.x,z=-P[k+2]-hill.position.z;
      // Burnished arga has warm mineral inclusions, not regular tile joints.
      const wear=near(Math.abs(z-567.45),2.88)*near(Math.abs(x-74),10);
      const edge=min(x-65.31,103.1-x,z-540.53,591.23-z);
      const stair=hypot(max(0,x-71.62),max(0,Math.abs(z-567.5)-(x>=67.38?5.55:2.10)));
      const shade=.99-.29*near(edge,4.45)-.33*near(stair,1.15)+.10*wear;
      const grain=.052*Math.sin(x*3.2+z*.8)+.031*Math.sin(7.9*z-3.8*x)+.028*Math.sin(9.1*x+2*z);
      const stain=.057*Math.sin(.87*x-.72*z)*Math.cos(z*1.24+.4*x);
      C[k]=.495*(shade+grain+stain);C[k+1]=.349*(shade+grain+stain*.85);C[k+2]=.251*(shade+grain+stain*.62);
      if(j<count-1){
       index.push(next,next+count,next+1);
       if(j<count-2)index.push(next+1,next+count,next+count+1);
      }
      next++;
     }
    }
   }
   ['position','normal','color'].forEach((key,i)=>g.setAttribute(key,new T.BufferAttribute(arrays[i],3)));
   g.setIndex(index);
   // A subpixel-filtered close-up finish on the existing surface. Clone
   // this material only, so the remainder of the palace keeps its shader.
   const prior=plate.material,mat=prior.clone();
   mat.customProgramCacheKey=()=>prior.customProgramCacheKey()+'-arga-2';
   mat.onBeforeCompile=function(shader,renderer){
    prior.onBeforeCompile?.call(this,shader,renderer);
    const varying='varying vec3 courtPos;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n courtPos=vec3(position.x-18.,563.-position.z,position.y-66.35);');
    shader.fragmentShader=varying+`
     float argaHash(vec2 a){
      vec3 s=fract(vec3(a.xyx)*vec3(.1031,.11369,.13787));
      s+=dot(s,s.yzx+19.19);return fract((s.x+s.y)*s.z);
     }
     float arga(vec2 a){
      vec2 q=floor(a),h=fract(a);h=h*h*(3.-2.*h);
      return mix(mix(argaHash(q),argaHash(q+vec2(1.,0.)),h.x),
       mix(argaHash(q+vec2(0.,1.)),argaHash(q+vec2(1.)),h.x),h.y)-.5;
     }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {
     vec2 p=courtPos.xy;
     float fw=length(fwidth(p));
     if(p.x>62.9&&p.x<106.1&&p.y>538.5&&p.y<593.4&&abs(courtPos.z)<.003){
      float mineral=arga(p*3.9)*.14+arga(p*15.7)*.13*(1.-smoothstep(.035,.13,fw))
        +arga(p*66.)*.18*(1.-smoothstep(.007,.033,fw));
      vec2 gap=vec2(abs(p.x-72.68)-1.93,abs(p.y-567.5)-6.22);
      for(int i=-1;i<=1;i+=2){
       float d=length(p-vec2(74.85,567.5+float(i)*6.64));
       diffuseColor.rgb*=.52+.48*smoothstep(.18,.88,d);
      }
      float stepShade=smoothstep(.015,.41,length(max(gap,vec2(0.))));
      float roof=max(max(542.35-p.y,p.y-579.81),p.x-99.9);
      float ambient=.97-.32*smoothstep(-.75,.73,roof);
      diffuseColor.rgb*=ambient*(.75+.25*stepShade)*(1.+mineral);
     }else if(abs(p.x-65.3)<.24&&p.y>552.8&&p.y<591.5&&courtPos.z>0.&&diffuseColor.r>.52){
      vec2 wall=vec2(p.y,courtPos.z);
      diffuseColor.rgb*=.975+.095*arga(wall*3.1)+.13*arga(wall*19.)*(1.-smoothstep(.04,.14,fw));
     }
    }`);
   };
   plate.material=mat;
   // The decoder may split the palace wall off from the pavement.
   for(const part of tier.children)if(part.isMesh&&part.name.includes('07 白宫'))part.material=mat;
  }
  if(hill){
   const loaded=hill.getObjectByName('Potala · skyline');
   if(loaded)dressEarth(loaded);
   else {
    const ready=e=>{
     if(e.child.name!=='Potala · skyline')return;
     hill.removeEventListener('childadded',ready);dressEarth(e.child);
    };
    hill.addEventListener('childadded',ready);
   }
  }
  // The courtyard floor itself is the existing PTL1 polished earth slab.
  // Tighten the reveals of the four boundaries, leaving the existing gate
  // and the broad entrance opening unblocked. No duplicate opaque ground.
  const panel=(x,n,w,d)=>{
   const h=.73;
   box(plaster,x,n,court+h/2,w,d,h,ivory);
   box(wood,x,n,court+h+.04,w+.035,d+.035,.085,burgundy);
   box(brass,x,n,court+h+.101,w+.05,d+.05,.042,0xb9853e);
   camera(x,n,court+.48,w+.06,d+.06,.98);
  };
  const wings=window.CourtWings?.create(T,root,cameraObstacles);
  if(!wings){
   panel(71.12,540.63,11.72,.23);panel(93.78,540.63,18.56,.23);
   camera(71.12,540.45,court+2.16,11.72,.22,4.32);
   camera(93.78,540.45,court+2.16,18.56,.22,4.32);
   camera(102.98,572.12,court+2.12,.42,38.24,4.24);
  }else{
   panel(76.81,540.63,.3,.23);panel(84.7,540.63,.4,.23);
   camera(102.98,553.9,court+2.12,.42,1.86,4.24);
   camera(102.98,585.69,court+2.12,.42,11.06,4.24);
  }
  panel(84.08,591.2,37.9,.33);
  // The two secondary lintels line up with real openings all the way
  // through the skirting, handrails and the live camera's sweep volumes.
  const sideStairs=window.WhitePassages?.create(T,root,cameraObstacles);
  function strips(lo,hi,centre,write){
   if(!sideStairs)return write((lo+hi)/2,hi-lo);
   for(const [a,b] of [[lo,centre-1.34],[centre+1.34,hi]])write((a+b)/2,b-a);
  }
  for(const [lo,hi,n]of [[540.645,564.995,557.56],[570.02,591.12,577.44]]){
   strips(lo,hi,n,(at,w)=>panel(65.32,at,.18,w));
   strips(lo,hi,n,(at,w)=>camera(65.1,at,court+2.22,.22,w,4.44));
  }
  // Existing colonnade and east curtain. The two shafts at the mouth
  // have been removed with the exit cut, so do not collide with ghosts.
  for(const n of [541.07,581.04])for(let k=0;k<13;k++){
   if(n<560&&(k===4||k===5))continue;
   camera(67.25+k*2.85,n,court+2.08,.455,.455,4.16);
  }
  for(let k=0;k<11;k++)if(!wings||k!==5)camera(100.85,556.5+k*2.2,court+2.08,.42,.42,4.16);
  camera(84.28,591.64,court+3.61,38.5,.35,7.22);
  camera(84.5,539.68,court+4.57,38,4.62,.53);
  // Follow the real underside instead of closing the upper reading room.
  if(wings){
   camera(87.21,586.15,court+4.57,32.58,12.06,.53);
   camera(68.21,589.15,court+4.57,5.42,4.06,.53);
  }else camera(84.5,586.15,court+4.57,38,12.06,.53);
  camera(101.92,561.14,court+4.52,2.45,39.38,.47);
  // Keep the landing and north stair behind a recessed secondary roof.
  // The uncovered front of the return sits behind the north gallery.
  box(plaster,65.26,587.24,124.27,.15,10.62,20.90,0xe4dbcb);
  box(wood,65.21,587.24,134.99,.51,10.83,.45,burgundy);
  box(plaster,65.21,587.24,135.28,.54,10.87,.12,ivory);
  // Bridge the space to the original north wall, leaving the colonnade below open.
  if(wings){
   for(const [x,n,w,d]of [[87.19,587.8,32.52,7.74],[68.13,589.34,5.6,4.66]]){
    box(plaster,x,n,121.37,w,d,4.74,0xd3a368);
    camera(x,n,121.37,w,d,4.74);
   }
   box(plaster,68.13,583.2,123.214,5.6,7.62,1.055,0xd3a368);
  }else{
   box(plaster,84.39,587.80,121.37,38.12,7.74,4.74,0xd3a368);
   camera(84.39,585.62,121.56,38.12,11.96,5.03);
  }
  box(wood,84.39,587.80,123.70,38.20,7.83,.23,burgundy);
  box(plaster,84.39,587.80,123.87,38.31,7.87,.14,ivory);
  camera(83.64,538.14,121.56,36.4,4.65,5.03);
  // Retain the dark timber reveals, bronze fittings and stepped lintels.
  for(const s of [-1,1]){
   const n=567.5+s*9.94;
   if(!sideStairs){
    box(wood,65.41,n,court+2.16,.18,3.94,4.32,0x2c2423);
    box(wood,65.52,n,court+2.06,.08,2.57,4.1,0x714029);
   }
   for(const j of [-1,1]){
    if(!sideStairs){
     box(wood,65.59,n+j*.59,court+1.99,.10,1.14,3.91,0x25232b);
     for(const y of [1.04,2.99])box(wood,65.65,n+j*.58,court+y,.05,1.02,.07,0x593429);
     box(brass,65.69,n+j*.14,court+1.74,.066,.092,.29,honey);
    }
    box(wood,65.52,n+j*1.87,court+2.10,.23,.27,4.20,0x41362e);
   }
   box(wood,65.48,n,court+4.20,.72,4.50,.23,burgundy);
   box(wood,65.55,n,court+4.36,.89,4.94,.14,0x613221);
   box(plaster,65.62,n,court+4.49,1.52,5.60,.23,0xfbf6e4);
   for(let i=-7;i<=7;i++)box(wood,65.83,n+.285*i,court+4.08,.32,.135,.145,honey);
  }

  // In front elevation the south wing turns away at the battered white pier.
  // Two ochre bays run across the picture rather than towards the viewer.
  strips(540.74,559.50,557.56,(at,w)=>box(plaster,65.1,at,court+4.26,.28,w,8.52,0xeee6d7));
  if(sideStairs)box(plaster,65.1,557.56,court+6.26,.28,2.68,4.52,0xeee6d7);
  box(plaster,66.48,546.8,court+4.37,3.44,8.18,8.74,0xb57634);
  box(plaster,67.23,552.145,court+4.47,4.64,4.03,8.94,0xe7dbc6);
  for(const [h,dep,w,c] of [[8.76,.12,4.79,ivory],[8.96,.34,4.91,burgundy],[9.19,.09,5.01,honey],[9.37,.29,5.06,0x69231f],[9.56,.13,5.21,0xf6ecd7]]){
   box(plaster,67.23,552.145,court+h,w,w-.52,dep,c);
  }
  for(const h of [4.13,8.46]){
   box(wood,68.32,546.34,court+h,.65,8.61,.24,0x64301f);
   box(plaster,68.36,546.34,court+h+.18,.87,8.64,.13,0xefe7d6);
   for(let i=0;i<39;i++)box(wood,68.50,542.28+i*.214,court+h-.19,.32,.119,.17,0xa97e4b);
   for(let j=0;j<2;j++){
    const n=544.27+3.89*j;
    box(wood,68.25,n,court+h-1.59,.19,3.09,2.82,dusk);
    for(let i=-2;i<=2;i++)box(wood,68.39,n+i*.535,court+h-1.48,.09,.461,1.96,0x604339);
    box(wood,68.45,n,court+h-1.27,.07,2.89,.095,0x361b1a);
    box(plaster,68.37,n,court+h-3.01,.58,3.34,.144,ivory);
   }
  }
  for(const n of [542.45,546.21,549.98]){
   box(wood,68.42,n,court+1.98,.33,.24,3.96,0x6a2f1f);
   box(plaster,68.42,n,court+.17,.44,.42,.34,0x705140);
   box(wood,68.44,n,court+3.72,.43,.76,.29,oxide);
  }
  // Close the corner where the returned gallery fascia meets the school.
  box(plaster,102.12,540.20,118.84,2.27,.56,9.39,0xbc7c39);
  box(wood,102.11,540.36,123.37,2.58,.72,.25,burgundy);
  box(plaster,102.11,540.36,123.61,2.67,.91,.24,ivory);
  // Return wall at the entrance end of the yard.
  box(plaster,103.17,547.01,court+5.85,.38,12.98,11.7,0xe0c89e);
  for(let i=0;i<4;i++){
   const n=543.01+3.01*i;
   box(wood,102.87,n,court+6.62,.22,2.42,2.87,0x43271c);
   for(let k=-1;k<=1;k++)box(wood,102.71,n+k*.684,court+6.73,.12,.592,2.15,0x53474b);
   box(wood,102.73,n,court+8.12,.56,2.73,.18,0x883926);
  }
  // The north annex is closed on its outer surface only, clear of the upper stairs.
  for(let i=0;i<3;i++){
   const n=584.23+i*3.05;
   box(wood,65.36,n,131.76,.08,1.96,2.47,0x332728);
   box(wood,65.42,n,131.72,.07,1.53,2.04,0x47434a);
   for(let j=-1;j<=1;j++)box(wood,65.47,n+j*.39,131.72,.045,.05,2.04,dusk);
   box(wood,65.47,n,132.16,.045,1.51,.053,dusk);
   box(wood,65.48,n,133.09,.31,2.26,.16,burgundy);
   box(plaster,65.50,n,133.21,.37,2.36,.09,ivory);
  }

  // Deep jambs give the dark opening a shaded reveal. Leave all three lanes open.
  for(const s of [-1,1]){
   // A white masonry return and a thin lacquered reveal below each curtain.
   box(plaster,65.485,front+s*3.23,117.04,.42,1.54,5.60,0xeee4d5);
   box(plaster,65.403,front+s*2.31,117.04,.35,.42,5.60,0xe9e0d3);
   box(wood,65.55,front+s*2.39,120.27,.34,.28,4.27,0x381d14);
   box(wood,65.753,front+s*2.39,120.20,.146,.412,4.06,0x60201a);
   box(brass,65.846,front+s*2.39,120.14,.084,.05,4.19,0xb9853f);
  }
  box(wood,65.945,front,122.402,1.28,5.31,.318,0x291917);
  // Upper windows and apron of the south gallery, clear of the passage.
  box(plaster,84.53,540.27,119.36,37.49,.41,.92,0xd1a264);
  for(const [y,c,h] of [[119.71,burgundy,.21],[119.84,honey,.048],[123.10,burgundy,.17]])
   box(wood,84.53,540.48,y,37.66,.16,h,c);
  // South roof steps back behind the white corner. Sun screens above
  // the ochre rooms mirror the recessed red-and-gold eaves on the main block.
  for(const [n,x,l] of [[546.78,64.26,8.66],[552.46,64.42,2.71]]){
   box(plaster,x,n,court+10.93,1.32,l,4.32,0xeee3d4);
   box(wood,x+.06,n,court+12.15,1.37,l+.04,2.63,0x672020);
   for(const [y,d,c] of [[10.83,.107,ivory],[11.03,.09,honey],[13.36,.25,burgundy],[13.56,.14,ivory]]){
    box(wood,x+.14,n,court+y,1.56,l+.12,d,c);
   }
   const bays=l>3?3:1;
   for(let j=0;j<bays;j++){
    const u=n+(j-(bays-1)/2)*2.65;
    box(wood,x+.78,u,court+12.1,.18,2.31,1.78,0x31191a);
    for(const v of [-1,0,1])box(wood,x+.92,u+v*.589,court+12.09,.128,.51,1.22,0x614e40);
    box(wood,x+.927,u,court+13,.401,2.5,.18,0x9f5631);
    box(brass,x+1.124,u,court+12.92,.042,2.55,.042,honey);
   }
  }
  // The existing upper stair to the north sits underneath this cornice.
  for(const [top,h,c] of [[134.65,.68,0x6a2423],[134.94,.126,0x883428],[135.06,.057,honey],[135.19,.128,ivory]]){
   box(wood,65.42,587.125,top,.45,10.85,h,c);
  }
  for(let j=0;j<29;j++)box(brass,65.651,582.32+j*.348,134.71,.039,.074,.094,0xd1a665,PI/4);
  // Window uprights, saffron cloth and pleated fringe on the north side.
  for(let i=0;i<13;i++){
   const x=67.25+2.85*i;
   box(wood,x,579.429,121.31,.173,.184,4.01,0x592019);
   box(wood,x,579.305,121.36,.073,.069,3.93,0xaf592e);
   box(wood,x,579.377,123.41,2.86,.28,.27,0x874229);
   box(wood,x,579.312,123.225,2.865,.16,.135,0xbe792c);
   for(let j=-6;j<=6;j++)box(wood,x+j*.216,579.249,123.06,.122,.237,.19,0x7d3625);
   for(const y of [120.16,121.68,122.45]){
    const l=wings&&i===1?69.44:x-1.425,r=wings&&i===0?67.64:x+1.425;
    box(wood,(l+r)/2,579.419,y,r-l,.057,.072,0x501e1a);
   }
   for(const s of [-1,1])if(!wings||Math.abs(x+s*.71-68.54)>.9)
    box(wood,x+s*.71,579.411,121.59,.079,.069,2.89,0x361c1e);
   box(plaster,x,590.93,116.31,2.852,.26,4.13,0xbc762e);
   if(i%3===1){
    box(wood,x,590.71,115.95,2.48,.26,3.42,dusk);
    for(const s of [-1,1])box(wood,x+.533*s,590.54,115.93,1,.16,3.32,0x913725);
    box(wood,x,590.5,117.73,2.72,.40,.17,0x3e211c);
   }
  }
  // Keep the base of the stair clear of the White Palace side door.
  const railX=68.54,stepN=wings?window.TempleNavigation.palaceLayout.courtWings.foot+.081:577.39;
  for(let i=0;i<17;i++){
   const n=stepN+i*.162,y=court+.247*(i+1);
   box(wood,railX,n,y-.044,1.15,.162,.088,0x8b2c18);
   box(brass,railX,n-.076,y-.02,1.16,.009,.025,0xc48549);
  }
  for(const side of [-1,1]){
   const x=railX+side*.598;
   for(const [h,w,d,c] of [[-.041,.128,.214,0x8e261b],[.82,.117,.112,0xa32b1c],[.882,.129,.037,honey]])
    box(wood,x,stepN+1.296,court+2.22+h,w,5.03,d,c,atan(.247/.162));
   for(let j=0;j<5;j++)box(wood,x,stepN+j*.648,court+.64+.988*j,.099,.095,1.04,0x77231f);
  }
  if(wings){
   for(const s of [-1,1]){
    box(wood,railX+s*.934,579.343,118.94,.186,.37,4.9,0x6f2a18);
    box(wood,railX+s*.93,580.07,118.98,.112,1.41,4.86,0x602317);
    box(brass,railX+s*.934,579.336,120.831,.202,.4,.107,honey);
   }
   box(wood,railX,580.03,121.619,1.96,1.48,.219,dusk);
   box(wood,railX,579.318,121.54,2.27,.39,.227,burgundy);
   box(brass,railX,579.311,121.718,2.36,.438,.101,honey);
  }else{
  box(wood,railX,580.325,118.414,1.55,1.07,.144,0x68231c);
  for(const y of [119.574,120.51])box(wood,railX,579.317,y,1.55,.18,1.27,0x6b2619);
  for(const x of [railX-.38,railX+.38])box(wood,x,579.206,120.04,.68,.077,2.07,0x381d1c);
  for(const s of [-1,1])box(brass,railX+s*.12,579.15,119.847,.062,.066,.203,honey);
  }
  // Looking east from the steps: the ochre school facade, two shaded
  // galleries, the ceremonial roof wheel and a hanging drum in the entry.
  const school=567.5;
  // Keep the follow camera outside the canopy and the recessed school doors.
  camera(101.5,school,court+4.30,3.36,23.65,.66);
  camera(101.97,school,court+9.37,3.92,26.68,9.66);
  if(!wings)camera(102.6,school,court+2.14,.56,15.44,4.28);
  for(const [x,y,w,d,h,col] of [
   [102.35,9.22,2.97,26.1,9.44,0xc5863c],[102.38,13.26,3.02,26.23,1.31,0x68231e],
   [102.32,13.94,3.28,26.48,.18,ivory],[102.32,14.11,3.37,26.57,.18,0x673021],
   [101.85,14.24,2.88,26.7,.11,0xeadaaf]]){
   box(plaster,x,school,court+y,w,d,h,col);
  }
  if(!wings)box(plaster,102.76,school,court+2.14,.26,15.44,4.28,0x43221a);
  else{
   box(wood,100.85,school,court+3.896,.49,4.76,.32,0x652a18);
   box(brass,100.85,school,court+3.735,.52,4.76,.048,honey);
   for(const s of [-1,1]){
    box(wood,102.323,school+s*4.535,court+2.04,.07,6.37,4.03,0x43221a);
    box(wood,102.258,school+s*5.04,court+1.96,.067,4.91,3.78,0x632719);
   }
  }
  for(const s of [-1,1]){
   const n=school+s*5.04;
   box(wood,102.58,n,court+2,.129,5.04,4,0x632719);
   for(let j=0;j<11;j++)box(wood,wings?102.201:102.48,n-2.26+j*.45,court+2.07,.08,.075,3.94,0x311c18);
   for(const y of [1.32,2.69,3.84])box(wood,wings?102.149:102.39,n,court+y,.136,5,.135,0x9c562a);
   for(const sign of [-1,1]){
    const u=school+s*10.3+1.27*sign;
    for(const y of [6.35,10.24]){
     box(wood,100.73,u,court+y,.25,2.08,2.96,0x2c1919);
     box(wood,100.532,u,court+y,.18,1.44,2.36,0x702b1c);
     for(const k of [-1,0,1])box(wood,100.4,u+.36*k,court+y,.092,.255,2.18,0x462221);
     box(wood,100.49,u,court+y+1.565,.59,2.24,.176,0x783626);
     box(plaster,100.423,u,court+y+1.7,.65,2.38,.109,ivory);
    }
   }
  }
  for(const floor of [4.58,8.58]){
   box(wood,100.74,school,court+floor+1.85,.22,16.72,3.85,0x261919);
   for(let j=-4;j<=4;j++){
    const n=school+j*1.84;
    box(wood,100.59,n,court+floor+2.16,.084,1.75,2.7,0x342824);
    box(wood,100.39,n+.90,court+floor+1.91,.278,.162,3.88,0x793425);
    for(const s of [-1,1])box(wood,100.505,n+s*.335,court+floor+2.19,.097,.073,2.73,dusk);
    box(wood,100.36,n,court+floor+3.56,.325,1.82,.259,0x99411e);
    box(brass,100.167,n,court+floor+3.56,.087,.137,.137,honey,PI/4);
    box(wood,100.36,n,court+floor+.77,.122,1.84,.89,0x50261d);
    for(let k=-3;k<=3;k++)box(wood,100.23,n+k*.247,court+floor+.732,.125,.056,.895,0x9e5731);
   }
   for(const h of [.15,1.15,3.84]){
    box(wood,100.31,school,court+floor+h,.39,17.29,.183,0x802a18);
    box(brass,100.113,school,court+floor+h+.049,.041,17.34,.031,0xb77834);
   }
   for(const h of [.034,3.944])box(plaster,100.47,school,court+floor+h,.852,17.5,.088,ivory);
  }
  box(wood,100.65,school,court+13.27,.787,17.145,1.31,0x7e271d);
  for(let j=-12;j<=12;j++){
   box(wood,100.245,school+j*.664,court+13.365,.095,.61,.91,0x862716);
   box(brass,100.18,school+j*.664,court+13.365,.065,.189,.189,0xd89f42,PI/4);
  }
  // Canopy with a pleated white lambrequin and a layered, gilded rim.
  for(const [h,w,d,c] of [[4.19,2.98,.188,dusk],[4.33,3.07,.09,honey],[4.47,3.19,.19,burgundy],[4.61,3.37,.105,ivory]]){
   box(wood,101.49,school,court+h,w,23.65,d,c);
  }
  for(let j=0;j<106;j++){
   const n=school-11.55+j*.22,depth=.19+.116*Math.abs(Math.sin(PI*j/11));
   box(plaster,99.867,n,court+4.154-depth*.5,.087,.225,depth,j%2?0xe7d4b2:0xfff1db);
  }
  // Ring and radial spokes are viewed from the west, on the YZ plane.
  function rim(x,n,y,r,w,d,c,k=28){
   for(let j=0;j<k;j++){
    const a=j*2*PI/k;
    box(brass,x,n+r*Math.cos(a),y+r*Math.sin(a),d,w,2*r*Math.tan(PI/k)+.004,c,a);
   }
  }
  const cy=court+14.83;
  box(wood,101.22,school,court+14.42,.87,4.50,.36,0x9b5324);
  for(const radius of [.183,.84,.94])rim(101.14,school,cy,radius,.085,.196,0xe4aa40);
  for(let j=0;j<4;j++)box(brass,101.14,school,cy,.136,1.65,.092,0xe1a134,j*PI/4);
  // Sculpted bowl-like shoulders flank the wheel.
  for(const side of [-1,1]){
   const n=school+side*1.84;
   for(let j=0;j<6;j++)box(brass,101.23,n,court+14.64+j*.091,.55-j*.045,1.13-j*.109,.104,0xc78d30);
   box(brass,101.26,n,court+15.25,.133,.165,.43,0xe8ae40,PI/4);
  }
  const drumN=school+1.1,drumY=court+2.96;
  camera(101.47,drumN,drumY+.2,.76,1.24,1.66);
  for(const s of [-1,1])box(wood,101.47,drumN+s*.405,drumY+.879,.084,.072,.673,0x42211b);
  for(let i=0;i<8;i++)rim(101.47,drumN,drumY,.056+.071*i,.083,.615,i<7?0xb98348:0x683021);
  for(const r of [.243,.465,.591])rim(101.146,drumN,drumY,r,.049,.036,r>.5?0xd1a342:0x803327);
  for(let j=0;j<16;j++){
   const a=j*PI/8;
   box(brass,101.115,drumN+.52*Math.cos(a),drumY+.52*Math.sin(a),.045,.046,.046,0xf0c071,a);
  }
  // The white palace entrance has a black textile valance. Its central
  // wheel and two endless knots are visible in the Xinhua / Guangming
  // photograph of the eastern court, 2015-07-23 (c_128050192_4.htm).
  // The fabric is hung forward of the original cornice. Even the lower
  // hems clear the timber and all three walking lanes below.
  const curtainX=66.72,cream=0xe8ddc1;
  const fabric=[],pigment=[],indices=[];
  function clothQuad(a,b,c,d,col,gain=1){
   const at=fabric.length/3;
   colour.set(col).multiplyScalar(gain);
   for(const [x,n,y] of [a,b,c,d]){
    fabric.push(x,y,-n);pigment.push(colour.r,colour.g,colour.b);
   }
   indices.push(at,at+1,at+2,at,at+2,at+3);
  }
  function drape(n,y,off=0){
   const u=n-front;
   const fold=.023*Math.sin(u*19.3)+.012*Math.cos(u*11.6+.44*y);
   return [curtainX+.043+fold+off+.017*(126.48-y),n,y];
  }
  // Narrow strips follow the folds, including their turn around the hems.
  function line(a,b,c,d,width,depth=0,col=cream){
   const len=hypot(c-a,d-b),dx=(b-d)*width/(2*len),dy=(c-a)*width/(2*len);
   const count=max(1,Math.ceil(Math.abs(c-a)/.105));
   const pt=(j,s)=>drape(a+(c-a)*j/count+dx*s,b+(d-b)*j/count+dy*s,.022+depth);
   for(let j=0;j<count;j++)clothQuad(pt(j,-1),pt(j+1,-1),pt(j+1,1),pt(j,1),col);
  }
  const width=2.711,top=126.48;
  for(let k=-1;k<2;k++){
   const n=front+k*width,low=k?120.31:121.88;
   const pt=(i,j)=>drape(n+width*(i/48-.5),top+(low-top)*j-.037*j*Math.sin(i*PI/48));
   for(let i=0;i<48;i++){
    clothQuad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),0x281d1a,.91+.135*Math.sin(i*1.03));
   }
   for(const h of [top-.092,low+.057]){
    const y=h>124?h:h-.025;
    line(n-width/2,y,n+width/2,y,.09);
   }
   if(k)line(n-width/2,123.26,n+width/2,123.26,.076);
   line(n-width*.5+.025,low,n-width*.5+.025,top,.055,.005);
   line(n+width*.5-.025,low,n+width*.5-.025,top,.055,.005);
   const y=124.70;
   if(k){
    // Trace each edge of the interlocked lozenges only once.
    const d=.213,seen=new Set();
    for(let u=0;u<4;u++)for(let v=0;v<4;v++){
     const a=u+v-3,b=u-v;
     for(const s of [-1,1])for(const t of [-1,1]){
      const key=(a+s)+','+b+','+a+','+(b+t);
      const reverse=a+','+(b+t)+','+(a+s)+','+b;
      if(seen.has(key)||seen.has(reverse))continue;
      seen.add(key);
      line(n+(a+s)*d,y+b*d,n+a*d,y+(b+t)*d,.087);
     }
    }
   }else{
    for(let i=0;i<12;i++){
     const a=i*PI/6;
     line(n+.106*Math.cos(a),y+.106*Math.sin(a),n+.543*Math.cos(a),y+.543*Math.sin(a),.043);
    }
    for(let i=0;i<8;i++){
     const a=i*PI/4;
     line(n+.602*Math.cos(a),y+.602*Math.sin(a),n+.805*Math.cos(a),y+.805*Math.sin(a),.081);
    }
    for(const r of [.164,.483,.621]){
     for(let i=0;i<40;i++){
      const a=i*PI/20,b=a+PI/20;
      line(n+r*Math.cos(a),y+r*Math.sin(a),n+r*Math.cos(b),y+r*Math.sin(b),.073,.006);
     }
    }
   }
  }
  // Timber top and lining close the space above the older bronze roof.
  box(wood,65.995,front,126.49,1.55,8.28,.14,0x412822);
  box(wood,65.99,front,124.697,1.51,8.035,.14,0x311d19);
  // Return the ends of the cloth to the wall, closing the side view
  // beneath the projecting west cornice. The entrance stays entirely open.
  for(const s of [-1,1]){
   const n=front+1.5*width*s;
   const pt=(i,h)=>{
    const u=i/40,y=h-.04*Math.sin(PI*u);
    return [drape(n,y)[0]*(1-u)+65.31*u,n+.023*Math.sin(i*1.72),y];
   };
   for(let i=0;i<40;i++)for(const [a,b,c] of [
    [top,top-.12,cream],[top-.12,123.30,0x291e1a],[123.30,123.22,cream],
    [123.22,120.40,0x251b17],[120.40,120.31,cream]]){
    clothQuad(pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b),c,.92+.11*Math.sin(i*1.72));
   }
  }
  // A short ivory cloth fringe below the coping of each existing veranda.
  // No new supports or obstructions in the open court.
  for(const [x,n,dx,dn,bays] of [[65.84,542.136,2.85,0,13],[65.84,579.97,2.85,0,13],[99.83,554.73,0,2.29,11]]){
   for(let i=0;i<bays;i++){
    const point=(t,h)=>{
     const wave=.029*Math.sin(12*PI*t),r=i+t;
     return [x+dx*r-(dn?wave:0),n+dn*r+(dx?wave:0),118.29-h*(.20+.15*Math.sin(t*PI))];
    };
    for(let j=0;j<16;j++){
     const u=j/16,v=(j+1)/16;
     if(wings&&n===579.97&&point(u,0)[0]<69.44&&point(v,0)[0]>67.64)continue;
     clothQuad(point(u,0),point(v,0),point(v,1),point(u,1),0xe6d7bd,j%2?.87:1);
    }
   }
  }
  // White embroidered split valances sit in front of the actual lintels.
  // Each petal is a closed ribbon, so the ground still shows through it.
  function valance(x,n,top,w,h,count){
   const pitch=w/count,ink=0x21191a;
   const point=(u,v,d)=>[x+d+.021*Math.cos((u-n)*23.1),u,v];
   function stroke(u,v,a,b,t){
    const length=hypot(a-u,b-v),s=(b-v)*t/(2*length),q=(a-u)*t/(2*length);
    clothQuad(point(u-s,v+q,.034),point(u+s,v-q,.034),point(a+s,b-q,.034),point(a-s,b+q,.034),cream);
   }
   for(let j=0;j<count;j++){
    const u=n+(j-(count-1)/2)*pitch,v=top-.5*h;
    for(let k=0;k<14;k++){
     const a=u+pitch*(k/14-.5),b=a+pitch/14;
     clothQuad(point(a,top,0),point(a,top-h,0),point(b,top-h,0),point(b,top,0),ink,.98+.18*Math.cos(a*19.5));
    }
    for(const y of [top-.02,top-h+.02])stroke(u-pitch/2,y,u+pitch/2,y,.055);
    for(const s of [-1,1])stroke(u+s*pitch*.495,top,u+s*pitch*.495,top-h,.037);
    const unit=Math.min(h*.184,pitch*.13);
    for(const [i,k] of [[0,1],[0,-1],[1,0],[-1,0],[0,0]]){
     const a=u+i*unit,b=v+k*unit;
     for(const s of [-1,1])for(const t of [-1,1])stroke(a+s*unit*.79,b,a,b+t*unit*.79,.049);
    }
   }
  }
  for(const [x,h,sill] of [[66.32,136.62,133.15],[66.29,132.29,129.31]]){
   box(wood,x-.62,front,h-.17,1.19,8.12,.325,0x452724);
   box(wood,x-.68,front,sill,1.2,7.86,.19,0x62271b);
   box(plaster,x-.54,front,sill+.146,1.17,7.93,.118,0xe4d3b9);
   box(wood,x-.45,front,sill+1.2,.11,7.44,1.96,0x231e1f);
   for(let i=-3;i<=3;i++){
    const n=front+i*1.035;
    box(wood,x-.368,n,sill+1.25,.086,.952,1.81,[0x9d9180,0xb6aa94,0xb3a99a,0xada79a][(i+4)%4]);
    box(wood,x-.309,n,sill+1.65,.045,.99,.067,dusk);
   }
   box(brass,x-.06,front,sill+.256,.11,7.73,.078,honey);
   valance(x,front,h-.035,8.17,1.22,5);
  }
  for(const s of [-1,1]){
   const n=front+s*10.8;
   valance(66.16,n,136.51,3.79,.93,3);
   // deep red painted consoles supporting the two hanging side panels
   const u=front+s*2.81;
   for(const [h,w,d,c] of [[120.26,2.56,.14,burgundy],[120.12,2.41,.13,0xd6c4a4],[119.98,2.32,.17,0x602518]]){
    box(wood,66.08,u,h,1.47,w-.14,d,c);
   }
   for(let i=-2;i<=2;i++){
    box(wood,66.38,u+.415*i,119.81,.906,.228,.28,0x743627);
    box(brass,66.84,u+.415*i,119.80,.04,.153,.153,0xc99349,PI/4);
   }
   for(let j=0;j<4;j++){
    const x=65.54-.04*j,y=120.98+j*4.11;
    box(wood,x,n,y+1.462,.09,2.63,2.9,0x211e21);
    const w=j%2?2.08:1.61,panes=j%2?3:2;
    for(let k=0;k<panes;k++){
     const u=n+(k-(panes-1)/2)*w/panes;
     box(wood,x+.07,u,y+1.42,.089,w/panes-.066,2.31,0x777e8b);
     box(wood,x+.13,u,y+1.94,.036,w/panes,.081,dusk);
    }
    box(wood,x-.15,n,y+2.92,.94,3.15,.157,0x462224);
    box(plaster,x-.043,n,y+3.06,1.02,3.34,.13,0xe4d8bf);
    for(let k=-6;k<=6;k++)box(wood,x+.267,n+.22*k,y+2.78,.21,.133,.151,0x974c32);
   }
  }
  // Gold appliqué set into each ochre textile panel above the red band.
  for(const [n,w,k] of [[557.2,5.92,6],[567.5,9.55,7]]){
   for(let j=0;j<k;j++){
    const u=n+w*((j+.5)/k-.5);
    box(wood,66.545,u,144.8,.091,w/k-.032,1.018,0xf2a938);
    box(brass,66.62,u,144.8,.079,.384,.384,0x7b3721,PI/4);
    box(brass,66.68,u,144.8,.048,.206,.206,0xfacc59,PI/4);
    box(wood,66.44,u,143.424,.085,w/k-.026,1.664,j%2?0xdf832e:0xe79430);
    for(const h of [144.29,145.294])box(wood,66.603,u,h,.064,w/k,.074,0x7a4123);
   }
  }
  const textile=new T.BufferGeometry();
  textile.setAttribute('position',new T.Float32BufferAttribute(fabric,3));
  textile.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  textile.setIndex(indices);textile.computeVertexNormals();
  const hang=new T.Mesh(textile,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  hang.name='白宫 · 法轮盘长帘与廊檐';hang.layers.set(1);gallery.add(hang);
  box(wood,curtainX-.04,front,126.538,.255,8.23,.135,0x69321c);
  for(const s of [-1,1]){
   const n=front+s*2.72;
   // Lining follows the opening but ends outside both outer handrails.
   box(wood,65.508,n,120.53,.297,.397,4.28,0x351a19);
   box(wood,65.68,n,120.53,.084,.264,4.27,0x822e20);
   for(const v of [-1,1])box(wood,65.737,n+.102*v,120.54,.04,.036,4.19,0xb46832);
   for(const [h,depth,c] of [[118.76,.288,dusk],[122.08,.13,indigo],[122.245,.135,jade],[122.38,.064,honey]]){
    box(wood,65.60,n,h,.43,.431,depth,c);
   }
  }
  box(wood,65.545,front,122.584,.43,5.88,.286,burgundy);
  box(wood,65.785,front,122.58,.082,5.87,.113,0x205957);
  for(let i=-10;i<=10;i++)box(wood,65.85,front+i*.269,122.582,.053,.076,.076,0xcb9551,PI*.25);
  // Fig. 34. The stone landing wraps the timber stair on both sides.
  const {foot,landing:stoneEnd,wood:toe,wall,half,baseHalf,topHalf,stoneCount,woodCount,stoneRise}=window.TempleNavigation.palaceLayout.entry;
  const lane=2*half/3,dx=(toe-wall)/woodCount,landing=court+stoneRise;
  const tread=(upper-landing)/woodCount,angle=atan(tread/dx);
  const stoneTones=[0xac9482,0xbbab99,0xb6a188,0x9c8772,0xb9a28c,0xbaa490,0xb7a18a];
  for(let j=0;j<stoneCount;j++){
   const width=2*(baseHalf-j*(baseHalf-topHalf)/(stoneCount-1));
   const edge=foot-j*(foot-stoneEnd)/stoneCount,end=wall+.006,depth=edge-end;
   const pitch=stoneRise/stoneCount,h=court+j*pitch;
   box(plaster,(end+edge)/2,front,h+pitch*.45,depth-.018,width-.021,pitch-.02,0x645346);
   const count=6+j%3,x=(edge+end)*.5;
   for(let k=0;k<count;k++){
    const n=front+width*((k+.5)/count-.5);
    box(plaster,x,n,h+pitch*.45,depth,width/count-.009,pitch-.031,stoneTones[(k*4+j*5)%7]);
    box(plaster,x+.008,n,h+pitch-.018,depth+.023,width/count-.007,.036,stoneTones[(k+3*j)%3]);
   }
  }
  for(let k=0;k<3;k++){
   const n=front-half+(k+.5)*lane;
   for(let j=0;j<woodCount;j++){
    const x=toe-(j+.5)*dx,y=landing+(1+j)*tread;
    const swatch=[0x773a21,0x643120,0x6f351e,0x814324];
    box(wood,x,n,y-.046,dx+.009,lane-.018,.092,swatch[(j+2*k)%4]);
    box(wood,x+dx*.36,n,y-tread*.5-.025,.031,lane-.03,tread-.038,0x502219);
    box(wood,x+dx*.53,n,y-.035,.014,lane-.042,.018,0xc29461);
    for(const side of [-1,1])box(brass,x+.045,n+side*(lane*.5-.145),y+.002,.026,.034,.006,0xb28146,0,0,PI*.25);
   }
  }
  for(let j=0;j<4;j++){
   const n=front-half+j*lane;
   // Shallow strings over a continuous stone platform, not a solid box.
   for(const [offset,w,h,c] of [[-.062,.129,.193,0x54231b],[.056,.137,.049,0x8c5033],
     [.296,.07,.061,0x772f22],[.754,.081,.06,0x441c15],[.85,.102,.092,0x922819],[.922,.094,.024,0xd79947]]){
    box(wood,(toe+wall)/2,n,(landing+upper)*.5+offset,hypot(toe-wall,upper-landing),w,h,c,0,-angle);
   }
   for(let k=0;k<=6;k++){
    const x=toe-.067-k*(toe-wall-.134)/6,y=landing+(toe-x)*tread/dx;
    const major=k%3===0;
    box(wood,x,n,y+.46,major?.122:.064,major?.123:.069,major?1.08:.864,major?burgundy:oxide);
    if(major){
     box(brass,x,n,y+.966,.142,.142,.044,honey);
     box(wood,x,n,y+1.022,.11,.11,.092,jade,0,0,PI*.25);
     box(brass,x,n,y+1.095,.087,.087,.083,0xf0b74b,0,PI*.25);
    }else box(brass,x,n,y+.535,.096,.086,.096,honey,0,PI*.25);
   }
  }
  // Two clipped junipers and their flared clay pots, joined into one
  // geometry so a leaf cluster never needs its own draw call.
  const leafPos=[],leafPaint=[],leafIndex=[];
  function surface(geo,x,n,h,w,d,l,col,turn=0){
   const {position:p}=geo.attributes,off=leafPos.length/3;
   colour.set(col);
   for(let i=0;i<p.count;i++){
    const X=p.getX(i)*w,Z=p.getZ(i)*d;
    leafPos.push(x+X*Math.cos(turn)-Z*Math.sin(turn),court+h+p.getY(i)*l,-n+X*Math.sin(turn)+Z*Math.cos(turn));
    const f=.91+.13*p.getY(i);
    leafPaint.push(f*colour.r,f*colour.g,f*colour.b);
   }
   if(geo.index)for(const j of geo.index.array)leafIndex.push(off+j);
   else for(let i=0;i<p.count;i++)leafIndex.push(off+i);
   geo.dispose();
  }
  for(const n of [560.86,574.14]){
   const x=74.85;
   for(const [top,bottom,baseH,h,c] of [[.284,.26,0,.085,0x603020],[.38,.27,.085,.42,0x85432a],[.397,.397,.505,.085,0x9e5230],[.37,.37,.59,.015,0x39241c],[.07,.095,.6,.56,0x5e3727]]){
    surface(new T.CylinderGeometry(top,bottom,h,16),x,n,baseH+h/2,1,1,1,c);
   }
   surface(new T.IcosahedronGeometry(1,1),x,n,1.20,.356,.35,.5,0x354524);
   for(let i=0;i<51;i++){
    const u=i/51,theta=i*2.4+n,r=(.24+.08*Math.sin(31*u))*Math.sin(PI*(.22+.76*u));
    surface(new T.IcosahedronGeometry(1,0),x+r*Math.cos(theta),n+r*Math.sin(theta),.825+.68*u,.124,.117,.167+.046*Math.cos(i),
       [0x526128,0x263913,0x4a5621,0x31421e,0x374e21][i%5],theta);
   }
  }
  const foliage=new T.BufferGeometry();
  foliage.setAttribute('position',new T.Float32BufferAttribute(leafPos,3));
  foliage.setAttribute('color',new T.Float32BufferAttribute(leafPaint,3));
  foliage.setIndex(leafIndex);foliage.computeVertexNormals();
  const shrubs=new T.Mesh(foliage,new T.MeshLambertMaterial({vertexColors:true}));
  shrubs.layers.set(1);shrubs.name='白宫 · 阶前盆柏';gallery.add(shrubs);
  finish(plaster,'阿嘎地与穿堂 · 石阶',new T.MeshLambertMaterial({emissive:0x1c1008}));
  finish(wood,'宫廊 · 雕梁与三道木梯',timber);
  finish(brass,'鎏金铜钉与包边',new T.MeshLambertMaterial({emissive:0x4b2d0b}));
  finish(glow,'灯龛与格窗',new T.MeshBasicMaterial({toneMapped:false}));
  return gallery;
 }
 window.PalaceCourt={create};
})();

// The doors share their hinge lines with the guide. Each leaf rotates
// about its own pin. Both faces carry the same straps and ring pull.
(function(){
 'use strict';
 const {abs,min,max,cos,sin,PI}=Math;
 function panel(T,style,detail){
  const pos=[],normals=[],paint=[],indices=[],colour=new T.Color(),v=new T.Vector3(),m=new T.Matrix4();
  const cube=new T.BoxGeometry(),ring=detail&&new T.TorusGeometry(.076,.012,6,16);
  function part(g,x,y,z,w,h,d,c,a=0){
   const index=g.index,p=g.attributes.position,n=g.attributes.normal,offset=pos.length/3;
   colour.set(c);m.makeRotationZ(a);
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(m);
    pos.push(x+v.x*w,y+v.y*h,z+v.z*d);
    v.fromBufferAttribute(n,j).applyMatrix4(m);
    normals.push(v.x,v.y,v.z);paint.push(colour.r,colour.g,colour.b);
   }
   for(let j=0;j<index.count;j++)indices.push(offset+index.getX(j));
  }
  const gold=0xe6ab51,brass=0xb2682c,ink=0x2c2020;
  const [timber,rail,strap]=[
   [0x791f16,0x9a3624,0x3b2423],[0x623520,0x924526,0x322522],
   [0x472327,0x7b2f22,0x1d2629]
  ][style];
  part(cube,.5,.5,0,1,1,.072,timber);
  for(const u of [.044,.956])part(cube,u,.5,0,.084,.999,.094,rail);
  for(const t of [.064,.322,.696,.932]){
   part(cube,.49,t,0,.964,.037,.11,strap);
   if(detail)for(let i=0;i<5;i++){
    const x=.08+.205*i;
    part(cube,x,t,0,.033,.014,.135,gold,PI/4);
   }
  }
  if(detail){
   for(let i=1;i<6;i++)part(cube,.087+i*.137,.5,0,.006,.986,.075,ink);
   for(const t of [.094,.90])part(cube,.498,t,0,.827,.005,.079,brass);
   for(const k of [-1,1]){
    part(cube,.806,.485,k*.046,.182,.079,.021,brass,PI/4);
    part(cube,.806,.485,k*.058,.144,.062,.018,gold,PI/4);
    part(cube,.806,.485,k*.071,.095,.042,.022,ink,PI/4);
    part(cube,.806,.485,k*.087,.053,.024,.032,gold);
    part(ring,.806,.451,k*.089,1,.429,1,gold);
   }
  }else part(cube,.806,.48,0,.16,.07,.127,gold,PI/4);
  const g=new T.BufferGeometry();
  for(const [key,values] of [['position',pos],['normal',normals],['color',paint]])
   g.setAttribute(key,new T.Float32BufferAttribute(values,3));
  g.setIndex(indices);g.computeBoundingSphere();
  return g;
 }
 function create(T,root,state){
  const definitions=window.TempleNavigation?.palaceLayout?.gates;
  if(!definitions)return null;
  // Three sets of shared joinery. Only nearby leaves draw their studs,
  // mortises and ring pulls. The coarse boards have the same extents.
  const surfaces=[0,1,2].map(i=>[panel(T,i,false),panel(T,i,true)]);
  const material=new T.MeshLambertMaterial({vertexColors:true,emissive:0x110704});
  const moving=[],nearby=[],visitors=[];
  const gates=new T.Group();gates.name='红山 · 门扇与铜环';root.add(gates);
  for(const d of definitions){
   const alongZ=d.axis==='z',length=d.width*.5-.016;
   const palette=surfaces[d.z< -800||d.x< -115?2:d.x>85?1:0];
   const gate={...d,alongZ,length,parts:[],q:0,hold:-1,palette};
   for(const side of [-1,1]){
    const mesh=new T.Mesh(palette[0],material);
    mesh.name='彩木门 · '+(side<0?'左扇':'右扇');mesh.layers.set(1);
    mesh.position.set(d.x+(alongZ?0:side*length),d.y+.025,d.z+(alongZ?side*length:0));
    mesh.scale.set(length,d.height-.043,1);
    gates.add(mesh);
    gate.parts.push({mesh,side,x:mesh.position.x,z:mesh.position.z});
   }
   pose(gate,0);moving.push(gate);
  }
  function pose(g,q){
   g.q=q;
   const theta=q*q*(3-2*q)*PI/2;
   for(const p of g.parts){
    const u=-p.side*cos(theta),v=g.sign*sin(theta);
    p.dx=g.alongZ?v:u;p.dz=g.alongZ?u:v;
    p.mesh.rotation.y=Math.atan2(-p.dz,p.dx);
   }
  }
  function contact(g,x,z){
   for(const p of g.parts){
    const a=x-p.x,b=z-p.z,u=a*p.dx+b*p.dz,v=abs(a*p.dz-b*p.dx);
    const end=max(0,-u,u-g.length),off=max(0,v-(g.hiddenRoom?.14:.067));
    if(end*end+off*off<.34*.34)return true;
    const grip=max(0,abs(u-.806*g.length)-.082*g.length),gap=max(0,v-.103);
    if(grip*grip+gap*gap<.34*.34)return true;
   }
   return false;
  }
  // Reserve the arc while the panels move. A visitor joining inside the
  // arc gets an initially open doorway instead of a leaf through the torso.
  function inArc(g,x,z){
   const a=abs(g.alongZ?z-g.z:x-g.x),b=g.sign*(g.alongZ?x-g.x:z-g.z);
   return b>-.45&&a<g.length+.45&&(a-g.length)**2+b*b<(g.length+.45)**2;
  }
  function blocks(x,z){
   if(z> -505||z< -834)return false;
   for(const g of nearby){
    if(abs(x-g.x)>g.length+.52||abs(z-g.z)>g.length+.52)continue;
    if(contact(g,x,z)||g.q>0&&g.q<1&&inArc(g,x,z))return true;
   }
   return false;
  }
  let last;
  function update(t,eye,view,player,peers){
   const dt=last==null?0:min(.11,max(0,t-last));last=t;
   nearby.length=0;visitors.length=0;
   gates.visible=!!player&&player.z< -437;
   if(!gates.visible)return;
   visitors.push(player);
   if(peers)for(const r of peers){
    const p=r?.actor?.root?.position||r?.target||r;
    if(p&&p.z< -491)visitors.push(p);
   }
   for(const g of moving){
    const dist=max(abs(player.x-g.x),abs(player.z-g.z));
    const visible=dist<68||max(abs(eye.x-g.x),abs(eye.z-g.z))<65;
    for(const p of g.parts){
     p.mesh.visible=visible;
     if(visible)p.mesh.geometry=g.palette[dist<17?1:0];
    }
    if(!visible)continue;
    if(dist<15)nearby.push(g);
    let occupied=false;
    for(const p of visitors){
     if(abs(p.y-g.y)>5.1)continue;
     const u=abs(g.alongZ?p.z-g.z:p.x-g.x),v=abs(g.alongZ?p.x-g.x:p.z-g.z);
     // A bookcase should not swing when merely passing its far edge.
     // Approach its centre or enter the immediate arc from either side.
     const approach=g.hiddenRoom?(v<2?g.length+.52:.82):g.length+2.1;
     if(u<approach&&v<4.65){
      g.hold=t+1.05;
      if(g.q<1&&inArc(g,p.x,p.z))occupied=true;
     }
    }
    const q=occupied?1:t<g.hold?min(1,g.q+dt/.43):max(0,g.q-dt/.74);
    if(q!==g.q){
     pose(g,q);
     if(state)state.revision++;
    }
   }
  }
  // Clip the follow-camera in the leaf's rotating frame, which avoids
  // the empty triangular corners of an axis-aligned moving blocker.
  const ray=new T.Ray(),bounds=new T.Box3(),hit=new T.Vector3();
  function protect(eye,end){
   for(const g of nearby){
    if(abs(eye.x-g.x)>9||abs(eye.z-g.z)>9)continue;
    bounds.min.set(-.12,-.08,-.23);bounds.max.set(g.length+.12,g.height+.1,.23);
    for(const p of g.parts){
     const a=eye.x-p.x,b=eye.z-p.z,u=end.x-eye.x,v=end.z-eye.z;
     ray.origin.set(a*p.dx+b*p.dz,eye.y-g.y,b*p.dx-a*p.dz);
     ray.direction.set(u*p.dx+v*p.dz,end.y-eye.y,v*p.dx-u*p.dz);
     const length=ray.direction.length();
     if(length<.001||bounds.containsPoint(ray.origin))continue;
     ray.direction.divideScalar(length);
     if(!ray.intersectBox(bounds,hit))continue;
     const reach=ray.origin.distanceTo(hit);
     if(reach<length)end.lerpVectors(eye,end,max(0,reach-.02)/length);
    }
   }
  }
  return {moving,update,blocks,protect};
 }
 window.PalaceGates={create};
})();

// The stairs are part of the streamed palace. No transport trigger or
// substitute backdrop. The upper gallery remains open below both landings.
(function(){
 'use strict';
 function create(T,root,obstacles){
  const stairs=window.TempleNavigation.roofStairs;
  if(!stairs)return;
  const wood=0x632e20,deep=0x47251b,red=0x8f3022,teal=0x245b58,
   gold=0xdba447,plaster=0xe6cfaa,umber=0xaa6530;
  const batches=new Map(),unit=new T.BoxGeometry(),tmp=new T.Object3D(),color=new T.Color();
  function box(x,n,y,w,d,h,c,heading=0,grade=0){
   const k=Math.floor(x/35)+64*Math.floor(n/35);
   if(!batches.has(k))batches.set(k,[]);
   tmp.position.set(x,y,-n);
   tmp.rotation.set(0,heading,0);
   tmp.scale.set(w,h,d);tmp.updateMatrix();
   // Shear along the local run. The edges stay plumb where a pitched
   // cheek wall meets a flat landing or an upright at either end.
   if(grade)tmp.matrix.elements[1]=w*grade;
   batches.get(k).push([tmp.matrix.clone(),c]);
  }
  function wall(x,n,y,w,d,h){
   obstacles.push({x,y,z:-n,hx:w/2,hy:h/2,hz:d/2});
  }
  // High lintels and painted corbels frame the two exits of the gallery.
  for(const [x,r] of stairs.sills){
   const y=130.037;
   for(const side of [-1,1]){
    const p=x+side*(r-.041);
    box(p,592,y+1.54,.135,.38,3.08,red);
    box(p,592,y+.13,.184,.42,.26,deep);
    box(p,592,y+.29,.17,.395,.062,gold);
    box(p-side*.09,592,y+2.78,.32,.405,.22,teal);
    box(p-side*.165,592,y+2.918,.47,.46,.065,gold);
   }
   box(x,592,y+3.7,2*r,.28,1.45,plaster);
   wall(x,592,y+3.7,2*r,.28,1.45);
   box(x,592,y+3.08,2*r+.24,.44,.247,red);
   box(x,592,y+3.215,2*r+.32,.469,.06,gold);
   box(x,592,y+3.316,2*r+.5,.52,.144,deep);
   for(let j=-3;j<=3;j++)box(x+j*.26,591.764,y+3.085,.085,.022,.085,gold,0,.8);
   // Inlaid stair runners. Red turns left, white also has a right branch.
   const reach=x===8.8?0:r,vermilion=0x991d1b;
   const ribbon=(a,b,s,t,q,c)=>box(x+(a+b)/2,(s+t)/2,y+q,b-a,t-s,.003,c);
   ribbon(-.49,.49,592,594.41,.003,vermilion);
   ribbon(-r,Math.max(.49,reach),594.41,595.39,.003,vermilion);
   for(const [s,c] of [[.429,gold],[.379,teal]]){
    ribbon(-r,Math.max(s,reach),594.9+s-.014,594.9+s+.014,.006,c);
    for(const side of [-1,1]){
     const extended=side<0||reach>0;
     ribbon(s*side-.014,s*side+.014,592,594.9+(extended?-s:s)-.014,.006,c);
     if(extended)ribbon(side<0?-r:s-.014,side<0?-s+.014:r,594.9-s-.014,594.9-s+.014,.006,c);
    }
   }
   for(let i=-1;i<=1;i++){
    const size=.07+.042*(1-Math.abs(i));
    ribbon(-size,size,594.9+.1*i-.049,594.9+.1*i+.049,.006,gold);
   }
  }
  for(const f of stairs.flights){
   const {x,n,y,h,r,length:l,a,b,steps,rails,sections}=f;
   const rise=h-y,grade=rise/l,angle=Math.atan2(b,a);
   // Coordinates along the run, left of centre, and above the pitch line.
   function beam(t,s,q,w,d,H,c,sloped=false){
    box(x+a*t-b*s,n+b*t+a*s,y+t*grade+q,w,d,H,c,angle,sloped?grade:0);
   }
   function blocker(t,s,q,w,d,H){
    wall(x+a*t-b*s,n+b*t+a*s,y+t*grade+q,
     Math.abs(a)*w+Math.abs(b)*d,Math.abs(b)*w+Math.abs(a)*d,H);
   }
   // The inclined walking surface lives inside a staircase or a gallery.
   // Outside, only its level sill and an inset landing meet the roof.
   if(!sections){
    beam(l/2,0,-.122,l,2*r,.244,0xbd966c);
    for(const side of [-1,1])beam(l/2,side*(r-.055),.032,l,.11,.087,deep);
    continue;
   }
   const scarlet=x>-94&&x<19&&n>530&&n<609&&h>139;
   const render=scarlet?0x8d3026:0xeee0c9,band=scarlet?0x4f201a:0x74271f;
   const lip=0x39231a;
   // Heights in the building datum, not distances above a pitched beam.
   function block(t,s,Y,w,d,H,c,solid=false){
    beam(t,s,Y-y-t*grade,w,d,H,c);
    if(solid)blocker(t,s,Y-y-t*grade,w,d,H);
   }
   function open(side){return !rails.includes(side>0?'l':'r');}
   if(steps){
    for(let j=0;j<=steps;j++){
     const lo=l*Math.max(0,j-.5)/steps,hi=l*Math.min(steps,j+.5)/steps,t=(lo+hi)/2;
     const Y=y+j*rise/steps;
     block(t,0,Y-.134,hi-lo+.002,2*r,.268,j%2?0x91502d:0x9f5d34);
     if(j)block(lo+.019,0,Y-.024,.042,2*r-.24,.047,0xd39854);
    }
    // Mortised stringers and a continuous ironwood handrail inside.
    for(const side of [-1,1]){
     beam(l/2,side*(r-.123),.006,l,.106,.218,deep,true);
     beam(l/2,side*(r-.189),.886,l,.077,.074,wood,true);
     const count=Math.ceil(l/1.46);
     for(let j=0;j<count;j++)beam((j+.5)*l/count,side*(r-.147),.831,.047,.13,.102,umber,true);
    }
   }else block(l/2,0,y-.135,l,2*r,.27,0x986141);
   const ceiling=.136;
   for(const [j,[start,end,H]] of sections.entries()){
    const span=end-start,t=(start+end)*.5,base=y-.20;
    // These links were inferred for play. There is no measured room on
    // top of them. Keep the stair inside the building up to its last
    // head-clear point. The reveal is flush with the terrace at the exit.
    if(H>h+.001){
     for(const side of [-1,1]){
      if(open(side))continue;
      const s=side*(r-.065);
      if(steps){
       for(let i=0;i<=steps;i++){
        const lo=Math.max(start,l*(i-.5)/steps),hi=Math.min(end,l*(i+.5)/steps);
        if(hi<=lo)continue;
        const top=y+rise*i/steps;
        block((lo+hi)/2,s,(base+top)/2,hi-lo,.154,top-base,render);
       }
      }
      beam(t,s,.045,span,.17,.102,0xb89b76,true);
      if(!steps){
       beam(t,s,.36,span,.12,.72,render);
       beam(t,s,.737,span,.15,.062,wood);
       blocker(t,s,.39,span,.16,.78);
      }else{
       const count=Math.max(1,Math.ceil(span/.53));
       for(let i=0;i<count;i++){
        const at=start+span*(i+.5)/count;
        blocker(at,s,.43,span/count,.15,.86);
       }
      }
     }
     continue;
    }
    block(t,0,H-ceiling/2,span+.012,2*r+.065,ceiling,0x583124,true);
    block(t,0,H-.012,span+.026,2*r+.084,.032,0xc09164);
    for(const side of [-1,1])if(!open(side))
     block(t,side*(r+.012),H+.025,span,.096,.081,lip);
    if(j){
     const prior=sections[j-1][2];
     block(start+.065,0,(prior+H)/2-.015,.13,2*r,H-prior+.03,render,true);
     block(start-.016,0,H-.245,.05,2*r+.08,.37,band);
     block(start-.033,0,H-.118,.116,2*r+.2,.088,lip);
     block(start-.016,0,H-.447,.086,2*r+.095,.048,wood);
    }
    const count=Math.max(1,Math.floor(span/1.89));
    for(const side of [-1,1]){
     if(open(side))continue;
     const s=side*(r-.06);
     block(t,s,(H+base)/2-.06,span+.004,.154,H-base-.12,render,true);
     block(t,side*(r+.023),H-.26,span,.039,.37,band);
     block(t,side*(r+.04),H-.104,span+.03,.12,.095,lip);
     block(t,side*(r+.042),H-.451,span+.014,.062,.053,wood);
     block(t,side*(r+.047),H-.326,span,.05,.024,0xe3b760);
     block(t,side*(r-.156),H-.242,span,.067,.164,red);
     // Deeply framed windows and square mullions on the landing bays.
     for(let i=0;i<count;i++){
      if(span/count<1.31)continue;
      const mid=start+(i+.5)*span/count;
      const face=side*(r+.048),Y=H-1.43;
      block(mid,face,Y,.91,.096,1.34,0x2b231e);
      block(mid,face+side*.038,Y,.722,.043,1.141,0x4e6360);
      block(mid,face+side*.064,Y,.053,.042,1.15,0xb48758);
      block(mid,face+side*.065,Y+.147,.75,.038,.061,wood);
      block(mid,face+side*.049,Y+.708,1.115,.194,.091,lip);
      block(mid,face+side*.058,Y+.787,1.172,.203,.078,0xf2d9aa);
      block(mid,side*(r-.147),Y,.852,.052,1.28,deep);
      block(mid,side*(r-.158),Y,.71,.06,1.095,0xce9150);
      block(mid,side*(r-.193),Y,.049,.049,1.105,wood);
      block(mid,side*(r-.191),Y+.175,.73,.04,.054,red);
     }
    }
    for(let i=0;i<count;i++){
     const mid=start+(i+.5)*span/count;
     block(mid,0,H-.199,.157,2*r-.2,.14,deep);
     if(i===0)block(mid,0,H-.291,.183,.43,.056,teal);
    }
   }
   if(rails.includes('e')){
    block(l-.073,0,h+.36,.151,2*r,.72,render,true);
    block(l-.073,0,h+.737,.16,2*r,.062,wood);
   }
   // A dark timber portal announces both directions of the walk. At the
   // return landings the open side continues into the adjoining room.
   function portal(t,Y,top,sign){
    const c=t-sign*.095;
    if(top>Y+2.725){
     const bottom=Y+2.495;
     block(c,0,(bottom+top)/2,.149,2*r,top-bottom,render,true);
     if(top-bottom>1.22){
      // Recessed timber transom on a tall landing, with copper grille.
      const mid=(bottom+top-.24)/2,H=Math.min(.84,top-bottom-.63);
      block(t,0,mid,.08,1.09,H,deep);
      block(t+sign*.048,0,mid,.042,.918,H-.124,0x364b4d);
      for(let j=-2;j<=2;j++)block(t+sign*.079,.175*j,mid,.034,.033,H-.105,umber);
      block(t+sign*.082,0,mid,.035,.935,.04,0xd8bb84);
      block(t+sign*.07,0,mid+H/2,.178,1.23,.076,wood);
     }
    }
    block(t,0,top-.214,.19,2*r+.076,.268,band);
    block(t,0,top-.104,.21,2*r+.177,.095,lip);
    block(t+sign*.09,0,top-.337,.058,2*r+.116,.038,0xc59a51);
    block(c,0,Y+2.384,.205,2*r-.06,.201,red,true);
    block(c,0,Y+2.451,.219,2*r+.064,.055,0xd99e4e);
    block(c,0,Y+2.266,.179,2*r-.13,.044,teal);
    for(const dy of [-.47,0,.47]){
     block(c,dy,Y+2.365,.218,.116,.112,gold);
     block(c,dy,Y+2.365,.225,.063,.065,teal);
    }
    for(const side of [-1,1]){
     const s=side*(r-.162);
     block(c,s,Y+1.15,.171,.145,2.32,wood);
     block(c,s,Y+.117,.198,.183,.234,deep);
     block(c,s,Y+2.144,.194,.229,.156,red);
     block(c,s,Y+2.234,.205,.27,.056,gold);
    }
   }
   if(steps){
    if(sections[0][2]<=h+.001)portal(0,y,sections[0][2],-1);
    // Close the underside at an exit which crosses a gap between wings.
    block(l-.074,0,y+rise/2-.215,.146,2*r-.016,rise,render);
   }
  }
  const meshes=[],material=new T.MeshLambertMaterial({emissive:0x150b05});
  for(const batch of batches.values()){
   const mesh=new T.InstancedMesh(unit,material,batch.length);
   mesh.name='宫苑 · 内楼梯与回廊';mesh.layers.set(1);
   batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(c));});
   mesh.computeBoundingSphere();root.add(mesh);meshes.push(mesh);
  }
  return {update(t,eye,view,player){
   for(const m of meshes){
    const {center,radius}=m.boundingSphere;
    m.visible=!!view||Math.hypot(center.x-eye.x,center.z-eye.z)<radius+105||
     !!player&&Math.hypot(center.x-player.x,center.z-player.z)<radius+45;
   }
  }};
 }
 window.RoofStairs={create};
})();

// The physical openings, landings, furnishings and camera limits share one
// metre grid with the multiplayer walk mesh. No scene transitions.
(function(){
 'use strict';
 function create(T,root){
  const M=window.TempleNavigation.palaceLayout.ridgeLinks;
  const brick=0x922c21,gold=0xdb9d46,teal=0x206655,ink=0x342021,milk=0xe7cfaa;
  const timber=0x643324,ochre=0xc78446,paint=0x7c2f20;
  const unit=new T.BoxGeometry(),tmp=new T.Object3D(),color=new T.Color();
  const mat=new T.MeshLambertMaterial({emissive:0x160c06});
  const batches=new Map();
  function cube(x,n,y,w,d,h,c,rx=0,rz=0,ry=0){
   const key=Math.floor(x/30)+Math.floor(n/36)*64;
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push([x,n,y,w,d,h,c,rx,rz,ry]);
  }
  for(const b of M.bays){
   const {l,r,s,n,y,h,type,count,axis,end}=b;
   const cx=(l+r)/2,cn=(s+n)/2,w=r-l,d=n-s;
   const across=axis==='x',out=type==='terrace',porch=type==='porch';
   if(count){
    const run=across?w:d,step=run/count;
    for(let j=0;j<=count;j++){
     const u=(Math.max(0,j-.5)+Math.min(count,j+.5))*.5*step;
     const length=j===0||j===count?.5*step:step;
     const level=y+(end-y)*j/count;
     cube(across?l+u:cx,across?cn:s+u,level-.141,across?length:w,across?d:length,.28,j%2?0xa17b58:0xbb956d);
     cube(across?l+u:cx,across?cn:s+u,level+.008,across?length:1.83,across?1.83:length,.015,paint);
    }
    const angle=Math.atan2(end-y,run),len=Math.hypot(run,end-y);
    for(const [off,t,span,c] of [[h+.10,.2,across?d:w,timber],[h-.03,.07,.27,gold]]){
     cube(cx,cn,(y+end)/2+off,across?len:span,across?span:len,t,c,across?0:angle,across?angle:0);
    }
   }else{
    // Edge-to-edge floor segments share a physical elevation.
    const along=w>d,rows=Math.ceil((along?w:d)/(out?1.12:.64));
    const pitch=(along?w:d)/rows;
    for(let j=0;j<rows;j++){
     const x=along?l+pitch*(j+.5):cx,v=along?cn:s+pitch*(j+.5);
     cube(x,v,y-(out?.129:.09),along?pitch:w,along?d:pitch,out?.258:.18,(out?[0xb79979,0xc0a281,0xbe9f80]:[0x956347,0x946043,0x905f47,0x975e3f])[j%(out?3:4)]);
    }
    if(out)continue;
    cube(cx,cn,y+h+.10,w+.15,d+.15,.20,ink);
    for(let i=.7;i<(along?w:d);i+=1.65){
     const x=along?l+i:cx,v=along?cn:s+i;
     for(const [dh,t,c] of [[.088,.2,brick],[.201,.06,gold],[.25,.044,teal]])
      cube(x,v,y+h-dh,along?.147:w,along?d:.147,t,c);
    }
    if(!porch)for(const k of [-1,1]){
     const offset=k*(Math.min(w,d)*.5-.61);
     for(const [q,span,c] of [[0,.152,paint],[.11,.035,0xe0a24b]]){
      cube(cx+(along?0:offset-q*k),cn+(along?offset-q*k:0),y+.004,along?w:span,along?span:d,.008,c);
     }
    }
    if(porch)for(const [dh,t,c,width] of [[3.35,.3,paint,4.48],[3.59,.19,teal,4.67],[3.76,.16,gold,4.83],[4.01,.32,brick,5],[4.22,.13,milk,5.18]])
     cube(cx,s,y+dh,width,.8,t,c);
   }
  }
  for(const {line,a,c,side,y,end,h,type} of M.walls){
   const vertical=side>=2,out=type==='terrace',sign=side%2?-1:1;
   // Short stone courses on a pitch keep the ends plumb.
   const count=Math.max(1,Math.ceil(Math.abs(end-y)/.165));
   for(let j=0;j<count;j++){
    const m=a+(c-a)*(j+.5)/count,w=(c-a)/count;
    const level=y+(end-y)*(j+.5)/count;
    function stripe(v,t,d,col,off=0){
     // The opposite room can share this wall. Give each plaster face
     // a 7 mm reveal so the two paint finishes never fight for depth.
     const p=line+sign*(off+.007);
     cube(vertical?p:m,vertical?m:p,level+v,vertical?d:w,vertical?w:d,t,col);
    }
    stripe(h*.5-.03,h+.46,.199,out?milk:side%2?0xb65a37:0xd69d61);
    stripe(.251,.50,.226,out?milk:timber);
    stripe(.54,.072,.241,gold);
    stripe(.71,.16,.248,brick);
    stripe(h-.24,.29,.258,out?brick:teal);
    stripe(h-.42,.055,.263,gold);
    stripe(h-.035,out?.16:.11,.29,out?0xcbbb97:paint);
   }
   if(y!==end){
    const length=Math.hypot(c-a,end-y),t=Math.atan2(end-y,c-a),m=(a+c)/2;
    for(const [offset,dh,h,col] of [[.152,.99,.116,ink],[.16,1.065,.04,gold],[.118,3.14,.20,teal]]){
     const v=line+sign*offset;
     cube(vertical?v:m,vertical?m:v,(y+end)/2+dh,vertical?.136:length,vertical?length:.136,h,col,vertical?t:0,vertical?0:t);
    }
   }else if(!out&&c-a>3.15){
    const count=Math.max(1,Math.floor((c-a)/4.35));
    for(let j=0;j<count;j++){
     const u=a+(c-a)*(j+.5)/count;
     const shelf=!vertical&&M.fittings.some(f=>f.kind==='shelf'&&f.side===side&&
      Math.abs(f.n-line)<.6&&Math.abs(f.x-u)<2.61);
     if(shelf)continue;
     const scale=Math.min(1,(h-.09)/3.32);
     const trim=(q,dh,span,height,off,d,col)=>{
      const p=line+sign*off;
      cube(vertical?p:u+q,vertical?u+q:p,y+dh*scale,vertical?d:span,vertical?span:d,height*scale,col);
     };
     trim(0,2.12,2.16,2.04,.127,.082,ink);
     trim(0,2.12,1.91,1.74,.174,.037,vertical?0xd7a45a:0x9b4b2c);
     for(const a of [-1,0,1]){
      trim(a*.47,2.12,.056,1.76,.205,.038,ink);
      trim(0,2.12+a*.44,1.94,.051,.208,.036,timber);
     }
     trim(0,3.21,2.54,.14,.14,.23,paint);trim(0,3.29,2.63,.045,.15,.235,gold);
    }
   }
  }
  for(const {side,at,k,w,y,h} of M.openings){
   const vertical=side>=2,clear=Math.min(3.12,h-.31);
   function bar(q,dy,width,depth,height,col){
    cube(vertical?at:k+q,vertical?k+q:at,y+dy,vertical?depth:width,vertical?width:depth,height,col);
   }
   bar(0,(clear+h)/2,w+.19,.311,h-clear+.07,ink);
   for(const s of [-1,1]){
    const u=s*(w/2+.04);
    bar(u,clear*.5,.26,.31,clear,brick);
    for(const [off,t,d,c] of [[.24,.47,.41,ink],[.511,.08,.417,gold],[clear-.36,.16,.39,teal],[clear-.21,.094,.41,gold],[clear-.075,.16,.5,timber]])
     bar(u,off,d,.41,t,c);
   }
   for(const [dh,t,d,c] of [[0,.097,.368,gold],[.155,.177,.421,brick],[.265,.038,.451,gold]])
    bar(0,clear+dh,w+.59,d,t,c);
   for(let j=-3;j<=3;j++)bar(j*w*.135,clear+.152,.08,.443,.08,milk);
  }
  // Flat woven runners mark the clear aisle between the rows. The woven
  // edge, fringe and lozenges sit below the threshold of the next room.
  for(const st of M.facilities){
   if(st.kind!=='study'&&st.kind!=='chant'&&st.kind!=='offer')continue;
   const b=M.at(st.x,st.z);
   if(b.n-b.s<12)continue;
   const cx=(b.l+b.r)/2,cn=(b.s+b.n)/2,run=b.n-b.s-7.4,u=st.kind==='offer'?1.07:.797;
   cube(cx,cn,b.y+.004,2*u,run,.008,0x233846);
   cube(cx,cn,b.y+.009,2*u-.17,run-.172,.009,0x942e25);
   for(const k of [-1,1]){
    cube(cx+k*(u-.127),cn,b.y+.015,.031,run-.239,.006,gold);
    cube(cx,cn+k*(run*.5-.127),b.y+.015,2*u-.257,.031,.006,gold);
    for(let j=-9;j<=9;j++)cube(cx+j*u/9.7,cn+k*(run*.5+.044),b.y+.006,.061,.091,.012,0xcca467);
   }
   const total=Math.floor(run/1.75);
   for(let j=0;j<total;j++){
    const n=cn+run*((j+.5)/total-.5);
    for(const [w,h,c] of [[.434,.019,gold],[.341,.024,0x224d56],[.142,.029,0xe9bb6f]])
     cube(cx,n,b.y+h,w,w,.006,c,0,0,Math.PI/4);
   }
  }
  // Batch the working objects per room. The compact fittings, scrolls and
  // turned brass vessels are only submitted while the viewer is nearby.
  const rooms=new Map(),silks=new Map(),panel=new T.PlaneGeometry();
  const spindle=new T.CylinderGeometry(.5,.5,1,16);
  const cup=new T.CylinderGeometry(.5,.24,1,16);
  const dome=new T.SphereGeometry(.5,16,10);
  const blue=0x193954,cinnabar=0xa43829,bronze=0xa6672d,cream=0xf5d998;
  const white=0xf6e6be,leaf=0xeeba58,green=0x327267,rose=0x713329;
  const pi=Math.PI,half=pi/2;
  function furnish({kind,x,n,y,q}){
   const b=M.at(x,-n),theta=q*half,cs=Math.round(Math.cos(theta)),sn=Math.round(Math.sin(theta));
   if(!rooms.has(b)){
    const group=new T.Group();
    group.name='山脊 · '+M.destinations.find(d=>M.at(d.x,d.z)===b).names[0];
    root.add(group);
    rooms.set(b,{group,parts:new Map()});
   }
   const {group,parts}=rooms.get(b);
   function put(geometry,u,v,a,width,depth,height,c,roll=0,tilt=0){
    tmp.rotation.set(tilt,theta,roll,'YXZ');
    tmp.position.set(x+u*cs+v*sn,y+a,-n+v*cs-u*sn);
    tmp.scale.set(width,height,depth);
    tmp.updateMatrix();
    if(!parts.has(geometry))parts.set(geometry,[]);
    parts.get(geometry).push([tmp.matrix.clone(),c]);
   }
   const block=(...a)=>put(unit,...a);
   const turn=(u,v,a,r,h,c,g=spindle)=>put(g,u,v,a,r*2,r*2,h,c);
   const disc=(u,v,a,r,t,c)=>put(spindle,u,v,a,r*2,r*2,t,c,0,half);
   const shade=[blue,cinnabar,green,rose][Math.round(Math.abs(x+n*2))%4];
   function cloth(u,v,a,h,key){
    const w=h*({south:.75,north:891/1152,silk1:851/1080,silk2:800/1080,pureland:747/1080,lotus:803/1176})[key];
    // Backboard, silk borders, roller ends and a fine inner frame.
    block(u,v,a,w+.25,.054,h+.34,shade);
    block(u,v+.031,a,w+.115,.016,h+.14,gold);
    block(u,v+.043,a,w+.048,.013,h+.077,ink);
    for(const side of [-1,1]){
     const level=a+side*(h*.5+.16);
     put(spindle,u,v,level,.067,.067,w+.41,timber,half);
     for(const k of [-1,1])put(dome,u+k*(w*.5+.20),v,level,.09,.09,.102,leaf);
    }
    if(!silks.has(key)){
     const material=new T.MeshBasicMaterial({color:0xfff1df,toneMapped:false});
     material.visible=false;
     silks.set(key,{key,material,groups:new Set(),retry:0});
    }
    const record=silks.get(key);
    record.groups.add(group);
    const picture=new T.Mesh(panel,record.material);
    picture.layers.set(1);picture.name='山脊唐卡 · '+key;
    picture.rotation.y=theta;
    picture.position.set(x+u*cs+(v+.054)*sn,y+a,-n+(v+.054)*cs-u*sn);
    picture.scale.set(w,h,1);group.add(picture);
   }
   function lamp(u,v,a,r=.10){
    turn(u,v,a+.015,r*.73,.03,bronze);
    turn(u,v,a+.067,r*.31,.093,gold);
    turn(u,v,a+.135,r,.073,leaf,cup);
    turn(u,v,a+.173,r*.89,.008,0xea941c);
    put(dome,u,v,a+.22,.043,.043,.095,0xffe18b);
    put(dome,u,v+.013,a+.207,.026,.026,.062,0xfffadc);
   }
   function table(w,d,h,wood=paint){
    for(const k of [-1,1])for(const j of [-1,1]){
     const u=k*(w/2-.095),v=j*(d/2-.09);
     block(u,v,h*.49,.095,.095,h*.98,wood);
     block(u,v,.043,.128,.12,.086,ink);
     block(u,v,h-.138,.135,.139,.045,gold);
    }
    block(0,0,h-.13,w-.15,d-.12,.121,wood);
    block(0,0,h-.068,w-.05,d-.024,.034,leaf);
    block(0,0,h-.026,w,d,.052,timber);
    // Three carved bosses below the top rail.
    for(const k of [-1,0,1])block(k*w*.288,d/2-.053,h-.134,.046,.021,.046,leaf,pi/4);
   }
   // The bedding is made of a raised timber base, a woollen pad,
   // striped cover, bolster and a stack of folded cloth at the foot.
   if(kind==='rest'){
    table(2.17,1.02,.315);
    block(0,0,.382,2.09,.963,.137,cream);
    block(-.18,0,.485,1.65,.962,.073,shade);
    block(-.18,.484,.38,1.65,.034,.288,shade);
    for(const edge of [-.89,.48])for(const [du,w,c] of [[0,.038,leaf],[.062,.052,ochre],[.117,.019,cream]]){
     block(edge+du,.018,.525,w,.971,.013,c);
     block(edge+du,.50,.384,w,.012,.285,c);
    }
    for(let j=-2;j<=2;j++){
     block(-.187,.173*j,.527,.104,.104,.015,leaf,0,0);
     block(-.187,.173*j,.537,.069,.069,.009,rose);
    }
    put(dome,.792,0,.556,.464,.84,.225,white);
    for(let i=0;i<3;i++)block(-.755,0,.555+i*.069,.4,.705,.066,[cream,rose,ochre][i]);
   }else if(kind==='tea'){
    table(1.89,1,.67);
    const a=-.48,v=-.085;
    turn(a,v,.704,.142,.066,bronze);
    put(dome,a,v,.858,.397,.397,.348,0x966036);
    turn(a,v,.991,.132,.055,gold);
    turn(a,v,1.03,.108,.045,bronze);
    turn(a,v,1.081,.04,.061,gold);
    put(cup,a+.21,v,.914,.095,.095,.234,leaf,2.49);
    for(const side of [-1,1])block(a-.21,v,.864+side*.083,.13,.046,.043,bronze);
    block(a-.263,v,.864,.035,.042,.173,gold);
    block(.399,0,.702,.821,.655,.055,bronze);
    block(.399,0,.736,.768,.598,.024,rose);
    for(const u of [.212,.592])for(const k of [-1,1]){
     turn(u,.142*k,.804,.093,.115,cream,cup);
     turn(u,.142*k,.863,.079,.007,0xa1693e);
    }
   }else if(kind==='thangka'){
    // An outdoor hanging assembly. The lower roller is kept off the ground.
    for(const k of [-1,1]){
     const u=k*2.44;
     block(u,0,.11,.669,1.36,.22,0x927255);
     block(u,0,.283,.55,.881,.126,ink);
     block(u,0,2.094,.203,.218,3.736,cinnabar);
     for(const level of [.462,3.24,3.74])block(u,0,level,.245,.251,.099,gold);
     put(dome,u,0,4.015,.232,.232,.254,leaf);
    }
    block(0,0,3.568,5.64,.248,.216,timber);
    block(0,0,3.678,5.69,.261,.049,leaf);
    block(0,0,3.795,5.55,.267,.18,green);
    for(const k of [-1,1]){
     block(k*1.81,.06,2.04,.79,.074,2.85,cinnabar);
     for(const i of [-1,1])block(k*1.81+i*.251,.112,2.04,.064,.04,2.854,gold);
     for(let i=0;i<6;i++)block(k*1.81,.113,.911+i*.436,.217,.041,.217,cream,pi/4);
    }
    cloth(0,.143,1.977,2.647,'pureland');
   }else if(kind==='watch'||kind==='bell'){
    const bell=kind==='bell';
    for(const k of [-1,1]){
     const u=k*.785;
     block(u,0,.078,.294,.916,.156,timber);
     block(u,0,1.12,.13,.13,2.13,paint);
     for(const h of [.202,.423,1.93,2.053])
      block(u,0,h,.195,.195,.069,h===1.93?green:leaf);
    }
    block(0,0,2.108,1.86,.235,.155,ink);
    block(0,0,2.211,1.968,.293,.063,leaf);
    if(bell){
     turn(0,0,1.81,.05,.49,bronze);
     for(const [h,r,t,c] of [[1.712,.113,.12,leaf],[1.602,.231,.13,gold],[1.477,.29,.15,bronze],[1.243,.35,.374,bronze],[1.422,.363,.04,leaf],[1.032,.381,.076,gold],[.962,.404,.074,bronze],[.896,.439,.057,leaf],[.838,.476,.068,bronze],[.80,.486,.031,gold]])turn(0,0,h,r,t,c);
     turn(0,0,.661,.034,.258,ink);
     put(dome,0,0,.544,.149,.149,.127,timber);
     for(let j=0;j<12;j++){
      const a=j*pi/6;
      put(dome,.349*Math.cos(a),.349*Math.sin(a),1.219,.063,.063,.071,gold);
     }
    }else{
     // The metal axle supports both sides of the suspended signal drum.
     put(spindle,0,0,1.262,.09,.09,1.76,bronze,half);
     disc(0,0,1.262,.592,.513,green);
     for(const side of [-1,1]){
      disc(0,side*.264,1.262,.614,.058,cinnabar);
      disc(0,side*.295,1.262,.525,.018,cream);
      disc(0,side*.315,1.262,.129,.031,paint);
      for(let j=0;j<16;j++){
       const a=pi*j/8;
       disc(.559*Math.cos(a),side*.297,1.262+.559*Math.sin(a),.019,.018,gold);
      }
     }
     // The striker rests in a fork between the foot and the rim.
     block(-.687,.309,.381,.216,.098,.058,bronze);
     block(-.581,.357,.418,.054,.12,.119,gold);
     block(-.319,.388,.83,.049,.046,1.125,timber,-.582);
     put(dome,-.023,.388,1.287,.126,.129,.138,cinnabar);
    }
   }else if(kind==='offer'||kind==='chant'){
    const full=kind==='offer',w=full?3.732:2.546,d=full?1.36:.97,h=full?.885:.715;
    table(w,d,h,rose);
    // Lacquered offering chest under the shrine, with recessed panels.
    block(0,0,h*.41,w-.258,d-.179,h*.806,ink);
    for(let j=-1;j<=1;j++){
     const cx=j*(w-.341)/3,dz=(d-.179)/2,span=(w-.341)/3-.039;
     block(cx,dz+.009,h*.411,span,.031,h*.692,bronze);
     block(cx,dz+.031,h*.411,span-.048,.025,h*.589,paint);
     block(cx,dz+.048,h*.421,.226,.012,.226,leaf,pi/4);
     block(cx,dz+.054,h*.421,.147,.017,.147,green,pi/4);
     disc(cx,dz+.073,h*.421,.039,.031,leaf);
    }
    block(0,-d*.34,h+(full?1.256:.931),w-.34,.149,full?2.532:1.884,blue);
    for(const side of [-1,1]){
     const u=(w/2-.214)*side;
     block(u,-d*.34,full?1.684:1.302,.145,.206,full?3.368:2.604,cinnabar);
     for(const level of [h+.16,full?3.182:2.402])block(u,-d*.34,level,.211,.272,.074,leaf);
     block(side*w*.217,.035,h+.008,.313,d*.948,.011,green);
     block(side*w*.217,d*.505,h-.322,.313,.036,.654,green);
     block(side*w*.217,d*.505+.021,h-.33,.141,.018,.141,leaf,pi/4);
     lamp((w*.5-.222)*side,d*.226,h,.133);
    }
    const top=full?3.43:2.61;
    block(0,-d*.34,top,w,.394,.15,cinnabar);
    block(0,-d*.34,top+.1,w+.049,.439,.053,leaf);
    block(0,-d*.34,top+.188,w-.049,.36,.113,green);
    cloth(0,-d*.34+.12,full?2.166:1.659,full?1.994:1.392,full?'lotus':'silk2');
    if(full)for(const side of [-1,1])
     cloth(side*1.216,-d*.34+.12,2.169,.858,side===1?'south':'north');
    for(let j=-3;j<=3;j++){
     const u=j*(full?.337:.237);
     turn(u,d*.241,h+.021,.063,.043,bronze);
     turn(u,d*.241,h+.096,full?.122:.087,.116,leaf,cup);
     turn(u,d*.241,h+.156,full?.108:.075,.007,0x9bc6c1);
    }
   }else if(kind==='archive'){
    block(0,-.346,1.277,2.73,.145,2.476,ink);
    for(const side of [-1,1])block(1.362*side,0,1.249,.108,.81,2.498,rose);
    for(let j=0;j<=5;j++){
     const level=.125+j*.456;
     block(0,0,level,2.739,.811,.066,timber);
     block(0,.407,level,2.739,.041,.032,gold);
     if(j===5)break;
     for(let k=0;k<4;k++){
      const u=(k-1.5)*.64;
      block(u,0,level+.216,.585,.643,.351,[blue,cinnabar,green,ochre,rose][(j+k)%5]);
      block(u,.328,level+.215,.092,.024,.348,cream);
      block(u,.348,level+.205,.291,.023,.124,leaf);
      block(u,.363,level+.205,.242,.011,.077,white);
     }
    }
    block(0,0,2.488,2.951,.875,.122,green);
   }else{
    const paintTable=kind==='paint',low=kind==='mat',gate=kind==='gate';
    const w=low?1.17:paintTable?2.609:gate?2.239:1.842;
    const d=low?.442:paintTable?1.163:.839,h=low?.371:.733;
    const offset=low?-.169:0;
    if(low){
     block(0,.192,.074,1.089,.458,.148,cinnabar);
     block(0,.192,.158,1.038,.435,.022,ochre);
     block(0,offset,h-.041,w,d,.082,timber);
     for(const k of [-1,1])block(.497*k,offset,h*.41,.083,d*.881,h*.82,paint);
    }else table(w,d,h);
    // A loose folio between two boards with a cloth tie and bookmark.
    const u=paintTable?.576:0,v=offset+(low?0:.119);
    const size=low?.73:paintTable?.582:1.05;
    block(u,v,h+.018,size,.31,.036,shade);
    block(u,v,h+.067,size-.047,.286,.068,white);
    block(u-.239*size,v+.152,h+.082,.034,.114,.013,cinnabar);
    block(u-.239*size,v+.202,h+.034,.034,.015,.103,cinnabar);
    if(low)return;
    for(const k of [-1,1]){
     block(u+size*k*.359,v,h+.102,.004,.239,.005,bronze);
     for(let j=0;j<3;j++)block(u+size*k*.166,v+.064*(j-1),h+.103,size*.265,.009,.006,0x855136);
    }
    if(kind==='copy'||paintTable){
     // An inkstone, brushes and pigment bowls, never crossing the aisle.
     turn(.744,-.246,h+.111,.093,.223,green);
     for(let j=-1;j<=1;j++){
      put(spindle,.744+j*.034,-.246,h+.286,.017,.017,.353,ochre,-j*.128);
      put(cup,.744+j*.059,-.246,h+.462,.018,.018,.036,ink,-j*.128);
     }
     for(let j=0;j<3;j++){
      const u=paintTable?.049+j*.22:-.646;
      const v=paintTable?-.183:-.18+.176*j;
      turn(u,v,h+.036,.078,.071,bronze,cup);
      turn(u,v,h+.074,.069,.013,paintTable?[cinnabar,green,blue][j]:ink);
     }
     if(paintTable){
      for(const side of [-1,1])block(-.597+side*.493,-.193,h+.827,.062,.092,1.659,paint);
      cloth(-.597,-.107,h+.847,1.15,Math.round(Math.abs(x))%2?'silk1':'silk2');
     }
    }else{
     lamp(-.716,-.184,h);
     for(let j=0;j<3;j++)block(.687,-.204,h+.033+.062*j,.289,.286,.062,[rose,ochre,green][j]);
     if(gate){
      block(-.017,-.285,h+.127,1.362,.193,.251,rose);
      block(-.017,-.285,h+.263,1.387,.211,.033,gold);
      for(let i=0;i<4;i++){
       const a=-.574+i*.371;
       put(spindle,a,-.286,h+.296,.106,.106,.589,cream);
       turn(a,-.286,h+.39,.058,.079,cinnabar);
      }
     }
    }
   }
  }
  for(const fit of M.fittings){
   const {x,n,y,kind,h,side}=fit;
   if(fit.q!==undefined){furnish(fit);continue;}
   if(kind==='post'){
    cube(x,n,y+h/2,.276,.276,h,brick);
    for(const [off,thick,w,c] of [[.24,.48,.44,ink],[.52,.07,.385,gold],[h-.66,.132,.4,teal],[h-.54,.072,.478,gold],[h-.365,.206,.609,paint],[h-.19,.16,.69,teal]])
     cube(x,n,y+off,w,w,thick,c);
    continue;
   }
   cube(x,n,y+h*.5,3.1,.685,h,ink);
   const sign=side?-1:1;
   for(const s of [-1,1])cube(x+1.49*s,n,y+h*.5,.12,.737,h,brick);
   if(kind==='shelf'){
    for(let j=0;j<5;j++){
     const z=n+.207*sign;
     cube(x,n,y+j*.45+.16,3.07,.778,.082,0xaa6132);
     for(let k=0;k<4;k++){
      const tone=[0x983c2a,0xa26633,0x2c6866,0xbd8135,0x853026][(k+2*j)%5];
      cube(x+(k-1.5)*.694,z,y+j*.45+.373,.648,.307,.295,tone);
      cube(x+(k-1.5)*.694,z+.16*sign,y+j*.45+.38,.213,.031,.114,0xe4c080);
     }
    }
   }
   cube(x,n,y+h-.044,3.28,.802,.088,kind==='shelf'?0xb0632d:0xa0442a);
   cube(x,n,y+h-.104,3.19,.777,.041,gold);
  }
  for(const {group,parts} of rooms.values()){
   for(const [geometry,pieces] of parts){
    const mesh=new T.InstancedMesh(geometry,mat,pieces.length);
    mesh.layers.set(1);
    pieces.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c));});
    mesh.computeBoundingSphere();group.add(mesh);
   }
   parts.clear();
  }
  const list=[];
  for(const batch of batches.values()){
   const mesh=new T.InstancedMesh(unit,mat,batch.length);
   mesh.name='宫苑 · 山脊回廊与藏经楼';mesh.layers.set(1);
   batch.forEach(([x,n,y,w,d,h,c,rx,rz,ry],i)=>{
    tmp.position.set(x,y,-n);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.set(c));
   });
   mesh.computeBoundingSphere();root.add(mesh);list.push(mesh);
  }
  return {update(t,eye,view,p){
   for(const [b,{group}] of rooms){
    const reach=b.type==='terrace'?92:24;
    const near=v=>!!v&&v.x>=b.l-reach&&v.x<=b.r+reach&&-v.z>=b.s-reach&&-v.z<=b.n+reach;
    group.visible=near(eye)||near(p);
   }
   // Use the game's credited works in their native aspect ratios. The
   // cloth, wood and brass remain on screen while textures are in flight.
   if(window.TempleAssets?.texture)for(const art of silks.values()){
    if(art.pending||art.material.visible||t<art.retry)continue;
    if(![...art.groups].some(g=>g.visible))continue;
    art.pending=true;
    window.TempleAssets.texture(T,'palace-art/'+art.key+'.webp').then(tex=>{
     tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
     art.material.map=tex;art.material.visible=true;art.material.needsUpdate=true;
    }).catch(()=>{art.retry=t+5;}).finally(()=>{art.pending=false;});
   }
   for(const m of list){
    const {center,radius}=m.boundingSphere;
    m.visible=!!view||Math.hypot(center.x-eye.x,center.z-eye.z)<radius+84||
     !!p&&Math.hypot(center.x-p.x,center.z-p.z)<radius+48;
   }
  }};
 }
 window.RidgeLinks={create};
})();

// A fictional pair of staircases and three rooms linked by a vaulted passage.
// Coordinates use the same metre grid and wall openings as the walking surface.
(function(){
 'use strict';
 function create(T,root,gates){
  const L=window.TempleNavigation?.palaceLayout?.cellars;if(!L)return;
  const {low,upper,axes,mid,half,head,foot,count,rise,run}=L;
  const hall=new T.Group();hall.name='虚构场景 · 地下经库与密道';root.add(hall);
  const wood=0x5d241b,red=0x9d3423,gold=0xeab954,brass=0xbd7430,green=0x216265,
   dark=0x291b18,ink=0x1f2f40,cream=0xffdfa7,tiles=[0x795941,0x8a6750,0x906951,0x856149];
  const boxGeo=new T.BoxGeometry(),brassGeo=new T.CylinderGeometry(.5,.5,1,16);
  const lacquer=new T.MeshLambertMaterial({emissive:0x201107}),lit=new T.MeshBasicMaterial();
  const temp=new T.Object3D(),colour=new T.Color(),blocks=[],turned=[],glow=[],fire=[];
  function emit(parent,name,geometry,paint,rows){
   const m=new T.InstancedMesh(geometry,paint,rows.length);m.layers.set(1);m.name=name;
   rows.forEach(([x,y,z,w,h,d,c,pitch=0,roll=0,yaw=0],j)=>{
    temp.position.set(x,y,z);temp.rotation.set(pitch,yaw,roll);temp.scale.set(w,h,d);
    temp.updateMatrix();m.setMatrixAt(j,temp.matrix);m.setColorAt(j,colour.set(c));
   });
   parent.add(m);m.computeBoundingSphere();return m;
  }
  // On the approach side each moving panel carries a shallow shelf of
  // wrapped sutras. It inherits the actual hinge, including when reversing.
  for(const g of gates?.moving||[])if(g.hiddenRoom)for(const {mesh,side} of g.parts){
   const rows=[],f=side*g.sign;
   rows.push([.5,.50,.086*f,.988,.99,.05,dark]);
   for(let j=0;j<8;j++){
    const h=.052+.112*j;
    rows.push([.5,h,.122*f,.958,.019,.035,brass]);
    for(let k=0;k<2;k++){
     const u=.295+.413*k;
     rows.push([u,h+.054,.117*f,.386,.076,.026,[red,green,wood,ink][(j+2*k)%4]],
      [u,h+.054,.132*f,.167,.021,.012,cream],
      [u-.121,h+.054,.131*f,.017,.076,.012,gold],
      [u+.121,h+.054,.131*f,.017,.076,.012,gold]);
    }
   }
   for(const u of [.047,.953])rows.push([u,.5,.117*f,.063,.965,.04,red]);
   rows.push([.5,.95,.12*f,.957,.038,.036,brass]);
   emit(mesh,'暗门 · 经架',boxGeo,lacquer,rows);
  }
  const block=(x,n,h,w,d,t,c,pitch,roll,yaw)=>blocks.push([x,low+h,-n,w,t,d,c,pitch,roll,yaw]);
  const turn=(x,n,h,w,t,c)=>turned.push([x,low+h,-n,w,t,w,c]);
  const lamp=(x,n,h,size)=>{
   const s=size;
   turn(x,n,h+.035*s,.32*s,.07*s,brass);turn(x,n,h+.13*s,.1*s,.19*s,gold);
   turn(x,n,h+.21*s,.22*s,.085*s,brass);turn(x,n,h+.28*s,.33*s,.085*s,gold);
   turn(x,n,h+.335*s,.375*s,.04*s,brass);
   glow.push([x,low+h+.358*s,-n,.345*s,.027*s,.345*s,0xffaf28]);
   fire.push([x,low+h+.468*s,-n,.085*s,.237*s,.085*s,0xffed9b]);
  };
  const shelfLight=(x,n,h)=>{
   block(x,n,h-.048,.43,.39,.096,wood);block(x,n,h-.11,.36,.34,.038,brass);
   lamp(x,n,h,.89);
  };
  // The wall staves line the edges of the excavations, without filling
  // the two shelf doors or the transverse connecting tunnel.
  for(const [l,r,s,n,top] of L.walls){
   const x=(l+r)/2,a=(s+n)/2,w=r-l,d=n-s,h=top-low;
   block(x,a,h/2,w,d,h,0x9a7351);
   if(h<4)for(const [height,t,c] of [[.15,.3,wood],[.345,.072,brass],[3.42,.24,red],[3.26,.056,gold],[3.61,.15,wood]])
    block(x,a,height,w+.048,d+.048,t,c);
  }
  for(const [l,r,s,n] of L.flats){
   const x=(l+r)/2,a=(s+n)/2,w=r-l,d=n-s,cols=Math.ceil(w/1.22),rows=Math.ceil(d/.86);
   block(x,a,-.074,w,d,.13,0x483a32);
   block(x,a,3.88,w+.15,d+.13,.16,dark);
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    block(l+w*(i+.5)/cols,s+d*(j+.5)/rows,-.019,w/cols-.016,d/rows-.016,.038,tiles[(i*7+j*3)%4]);
   if(d<4)continue;
   for(let j=0;j<=3;j++){
    const b=s+(d-.54)*j/3+.27;
    block(x,b,3.675,w,.23,.25,wood);block(x,b,3.535,w,.20,.03,brass);
    for(const side of [-1,1]){
     block(x+side*(w*.5-.39),b,3.405,.72,.29,.21,green);
     block(x+side*(w*.5-.27),b,3.245,.5,.325,.115,red);
    }
   }
  }
  // Arched ribs along the lower link. The middle rib is held back from
  // the hidden opening so its doors can fully turn against the next bay.
  for(const dx of [-3.41,-1.65,1.65,3.41]){
   const x=mid+dx;
   for(const sign of [-1,1])block(x,513.7+sign*1.515,1.117,.19,.155,2.234,wood);
   for(let j=0;j<12;j++){
    const a=(j+.5)*Math.PI/12;
    block(x,513.7+1.514*Math.cos(a),2.21+1.514*Math.sin(a),.195,.41,.167,
     j===5||j===6?brass:wood,a-Math.PI/2);
   }
  }
  for(const x of [mid-2.47,mid+2.47])shelfLight(x,512.28,1.72);
  for(const {x,y,z,width,height} of L.gates){
   const a=-z,h=y-low,w=width;
   block(x,a,h+height+.65,w,.237,1.3,wood);
   for(const side of [-1,1]){
    const u=x+side*(w/2+.095);
    block(u,a,h+height/2,.19,.396,height,red);
    for(const f of [.12,.26,2.92])block(u,a,h+f,.21,.423,.064,gold);
   }
   block(x,a,h+height+.097,w+.58,.50,.194,brass);
   block(x,a,h+height+.24,w+.61,.495,.156,green);
   block(x,a,h+height+.366,w+.71,.53,.098,red);
   for(let k=-2;k<=2;k++)block(x+k*.48,a,h+height+.236,.095,.517,.095,gold,0,Math.PI/4);
  }
  const pitch=Math.atan2(rise,run),len=Math.hypot(head-foot,upper-low);
  for(const x of axes){
   const h=upper-low;
   for(let j=0;j<=count;j++){
    const a=foot+j*run;
    block(x,a,j*rise-.116,half*2,run+.008,.232,tiles[j%4]);
    if(j>0)block(x,a-run/2+.027,j*rise+.003,half*2-.17,.055,.009,0xd4a06f);
   }
   block(x,(530+head)/2+.07,h-.09,half*2,530-head-.14,.18,tiles[1]);
   block(x,(530+head)/2,h+3.88,half*2,530-head,.16,wood);
   block(x,(head+foot)/2,h/2+3.926,half*2+.08,len+.19,.24,dark,pitch);
   for(const sign of [-1,1]){
    const u=x+sign*(half-.17);
    block(u,(head+foot)/2,h/2+1.047,.136,len+.08,.136,wood,pitch);
    block(u,(head+foot)/2,h/2+1.133,.102,len+.08,.036,brass,pitch);
    for(let i=0;i<=count;i+=4){
     block(u,foot+i*run,i*rise+.52,.105,.12,1.04,red);
     block(u,foot+i*run,i*rise+.93,.13,.133,.068,gold);
    }
    for(const i of [4,20,36])shelfLight(u-sign*.058,foot+i*run,i*rise+1.92);
   }
   for(let i=1;i<count;i+=5){
    block(x,foot+i*run,i*rise+3.61,half*2,.245,.38,wood);
    block(x,foot+i*run,i*rise+3.414,half*2,.19,.042,green);
   }
  }
  const stand=(x,n,w,d,h)=>{
   block(x,n,h*.51,w-.13,d-.12,h*.95,wood);
   for(const [y,b,c] of [[.062,.12,dark],[.17,.065,brass],[h-.14,.082,red],[h-.076,.06,gold],[h-.026,.052,wood]])
    block(x,n,y,w,d,b,c);
   for(const sign of [-1,1])for(const k of [-2,-1,0,1,2]){
    block(x+k*w*.18,n+sign*(d/2-.05),h*.51,.245,.045,.245,green,0,Math.PI/4);
    block(x+k*w*.18,n+sign*(d/2-.046),h*.51,.144,.052,.144,gold,0,Math.PI/4);
   }
  };
  // Bound manuscripts, fluted copper butter lamps and a painted reliquary.
  for(const x of axes){
   const library=x===L.west;
   for(const side of [-1,1]){
    const u=x+side*1.29;
    block(u,510.34,1.49,1.96,.26,2.98,dark);
    for(const a of [-.925,0,.925])block(u+a,510.46,1.46,.086,.526,2.92,wood);
    for(let j=0;j<=5;j++){
     const h=.278+j*.52;
     block(u,510.46,h,1.97,.549,.079,j===5?gold:red);
     if(j===5)break;
     for(const sign of [-1,1]){
      const v=u+sign*.456;
      if(!library){lamp(v,510.56,h+.04,.86);continue;}
      for(let k=0;k<3;k++){
       const a=h+.122+k*.132;
       block(v,510.554,a,.748,.312,.113,[red,green,ink,0xb5681d][(j*2+k+(sign+1)/2)%4]);
       for(const f of [-1,1])block(v+f*.24,510.555,a,.032,.329,.124,cream);
       block(v,510.72,a,.213,.018,.055,gold);
      }
     }
    }
    shelfLight(x+side*2.57,511.77,1.68);
   }
   stand(x,511.13,2.66,.779,.842);
   if(library){
    block(x,511.11,.914,1.29,.526,.145,red);
    block(x,511.12,1.02,1.235,.495,.076,cream);
    for(let i=0;i<4;i++)for(let j=0;j<9;j++)
     block(x+(j-4)*.112,510.97+i*.091,1.061,.092-.009*((i+j)%3),.024,.005,ink);
    for(const sign of [-1,1])lamp(x+sign*.99,511.11,.842,1.152);
   }else for(let i=-3;i<=3;i++)lamp(x+i*.355,511.17,.842,1.18-.123*Math.abs(i));
  }
  stand(mid,523.35,2.38,.921,.571);
  block(mid,523.35,1.017,1.81,.854,.895,red);
  for(const h of [.657,1.187,1.423])block(mid,523.35,h,1.873,.91,.077,gold);
  for(const i of [-1,0,1]){
   const x=mid+i*.698;
   block(x,523.35,1.015,.089,.937,.888,brass);
   block(x,522.868,1.173,.182,.05,.182,gold,0,Math.PI/4);
  }
  for(const sign of [-1,1]){
   const u=mid+sign*2.32;
   block(u,520.28,1.41,.42,5.28,2.82,wood);
   for(const h of [.13,1.02,1.925,2.81])block(u,520.28,h,.494,5.285,.097,brass);
   for(let j=0;j<5;j++){
    const n=518.18+j*1.05;
    for(let k=0;k<3;k++){
     const h=.568+k*.897;
     block(u-sign*.22,n,h,.039,.917,.726,(j+k)%2?green:red);
     block(u-sign*.245,n,h,.04,.36,.36,brass,Math.PI/4);
     block(u-sign*.267,n,h,.027,.232,.232,ink,Math.PI/4);
    }
   }
   shelfLight(mid+sign*1.87,524.17,1.68);

   block(mid,524.19,2.26,1.48,.081,1.48,green,0,sign*Math.PI/8);
   block(mid,524.126,2.26,1.22,.092,1.22,gold,0,sign*Math.PI/8);
  }
  block(mid,524.28,2.13,2.92,.11,2.41,ink);
  block(mid,524.057,2.26,.91,.071,.91,red,0,Math.PI/4);
  block(mid,524.008,2.26,.59,.063,.59,gold,0,Math.PI/4);
  emit(hall,'石阶、拱廊与经柜',boxGeo,lacquer,blocks);
  emit(hall,'铜制灯盏',brassGeo,lacquer,turned);
  emit(hall,'灯芯',brassGeo,lit,glow);
  const flames=emit(hall,'灯焰',new T.SphereGeometry(.5,10,6),lit,fire);
  const light=new T.PointLight(0xffbc61,0,6.3,1.8);light.layers.set(1);hall.add(light);
  function update(t,eye,view,p){
   hall.visible=!!p&&Math.abs(p.x-mid)<41&&Math.abs(p.z+520)<38&&p.y<upper+5;
   if(!hall.visible)return;
   const on=L.inside(p.x,p.z);
   light.intensity=on?2.9+.125*Math.sin(t*5.3):0;
   if(!on)return;
   light.position.set(p.x,p.y+2.1,p.z-.7);
   fire.forEach(([x,y,z,w,h,d],i)=>{
    const f=1+.081*Math.sin(t*7+i*3.117)+.047*Math.sin(t*13+i);
    temp.position.set(x,y+(f-1)*h*.4,z);temp.rotation.set(0,0,.091*Math.sin(t*6+i));
    temp.scale.set(w,h*f,d);temp.updateMatrix();flames.setMatrixAt(i,temp.matrix);
   });
   flames.instanceMatrix.needsUpdate=true;
  }
  return {update,hall};
 }
 window.PalaceCellars={create};
})();

/* North gallery, red-hill stair and lake pavilion. Keep the original
   skyline mesh. The two sets of PTL temple furnishings stream independently. */
(function(){
 'use strict';
 function create(T,root,camera){
  const L=window.TempleNavigation.lukhang;
  const parent=new T.Group();parent.name='北廊 · 龙王潭与宗角禄康';root.add(parent);
  const {top,low,high}=L;
  const wood=0x5a2618,red=0x983626,dark=0x39251e,gold=0xe6ad51,green=0x346c5b,
   amber=0xd7933e,ivory=0xead8b4,brick=0x953f2b,earth=0x8e765c,blue=0x315566;
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const tone=new T.Color(),unit=new T.BoxGeometry(),p=unit.attributes.position;
  const points=[],colors=[],indices=[];
  // A few spatial batches, independently culled. Boxes along a bend are
  // mitred using the very same cross-sections as the movement calculation.
  function flush(name){
   if(!points.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,mat);m.name=name;m.layers.set(1);parent.add(m);
   points.length=colors.length=indices.length=0;
  }
  function box(x,n,y,w,d,h,color,segment=null,slope=0){
   const first=points.length/3;tone.setHex(color);
   for(let j=0;j<p.count;j++){
    const u=x+p.getX(j)*w,v=n-p.getZ(j)*d;
    let a=u,b=v;
    if(segment){
     const t=v+(v<1e-6?segment.turnIn*u:v>segment.len-1e-6?-segment.turnOut*u:0);
     a=segment.x+u*segment.dn+t*segment.dx;
     b=segment.a-u*segment.dx+t*segment.dn;
    }
    points.push(a,y+p.getY(j)*h+slope*(v-n),-b);
    colors.push(tone.r,tone.g,tone.b);
   }
   for(const i of unit.index.array)indices.push(first+i);
  }
  function blocker(x,n,y,w,d,h){
   camera.push({x,y,z:-n,hx:w/2,hz:d/2,hy:h/2});
  }
  function solid(x,n,y,w,d,h,color){
   box(x,n,y,w,d,h,color);blocker(x,n,y,w,d,h);
  }
  // Jambs, projecting capitals and a tied valance at the gate or a landing.
  function frame(x,n,y,width,h){
   for(const s of [-1,1]){
    const u=x+(width/2+.07)*s;
    solid(u,n,y+h/2,.14,.29,h,red);
    for(const [v,w,d,b,c] of [[.22,.21,.35,.44,wood],[.51,.18,.34,.05,gold],
      [h-.28,.18,.33,.2,green],[h-.14,.25,.39,.095,blue],[h-.05,.33,.42,.09,gold]])
      box(u,n,y+v,w,d,b,c);
   }
   for(const [v,w,d,b,c] of [[.07,.61,.43,.15,dark],[.16,.64,.47,.04,gold],
    [.26,.73,.51,.16,green],[.39,.86,.54,.1,red],[.46,.95,.58,.044,ivory]])
     box(x,n,y+h+v,width+w,d,b,c);
   for(let j=-3;j<=3;j++){
    box(x+j*width/7,n,y+h-.05,width/7-.012,.34,.139,ivory);
    box(x+j*width/7,n,y+h+.25,.061,.533,.061,gold);
   }
   blocker(x,n,y+h+.18,width+.8,.53,.59);
  }
  function sign(x,n,y,text,side=1){
   const panel=document.createElement('canvas');panel.width=512;panel.height=90;
   const c=panel.getContext('2d');if(!c?.fillRect)return;
   c.fillStyle='#381d16';c.fillRect(0,0,512,90);c.lineWidth=3;
   c.strokeStyle='#c69342';c.strokeRect(6,6,500,78);
   c.textAlign='center';c.textBaseline='middle';c.font='600 48px serif';
   c.fillStyle='#ffe8b7';c.fillText(text,256,47,472);
   const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(1.9,.334),new T.MeshBasicMaterial({map}));
   m.name=text;m.position.set(x,y,-n);if(side<0)m.rotation.y=Math.PI;
   m.layers.set(1);parent.add(m);
  }
  const names=[['龙王潭 · 湖心殿','底层坛城','湖心殿','红宫北廊'],['龍王潭 · 湖心殿','底層壇城','湖心殿','紅宮北廊'],
   ['Lukhang Lake','Mandala Hall','Island Temple','North Gallery'],['ルカンの湖','曼荼羅','湖心殿','北回廊'],
   ['루캉 호수','만다라','호심전','북쪽 회랑']][Math.max(0,['zh-CN','zh-TW','en','ja','ko'].indexOf(window.TempleI18n?.locale))];
  // The existing red palace ends at n=592. The cross passage turns out
  // through both sides at n=609. Nothing spans that doorway below its head.
  const cx=-3.1;
  box(cx,610,top-.102,3.55,36,.203,earth);
  solid(cx,610,top+3.89,3.58,36,.2,dark);
  for(let j=0;j<18;j++){
   const n=593+2*j;
   box(cx,n,top+3.67,3.42,.19,.25,wood);
   box(cx,n,top+3.53,3.38,.12,.04,amber);
   for(const side of [-1,1]){
    const u=cx+1.08*side;
    box(u,n,top,.076,2,.008,amber);
    if(Math.abs(n-609)<2)continue;
    box(cx+1.52*side,n,top+3.42,.39,.27,.22,green);
    box(cx+1.53*side,n,top+3.29,.28,.24,.06,gold);
    if(!(j%2)){
     box(cx+1.57*side,n,top+1.79,.085,1.32,1.94,dark);
     box(cx+1.51*side,n,top+1.79,.053,1.17,1.75,0xeebb6a);
     for(const d of [-.37,0,.37])box(cx+1.459*side,n+d,top+1.79,.05,.041,1.76,wood);
     for(const d of [-.58,-.28,.02,.32,.62])box(cx+1.455*side,n,top+1.79+d,.056,1.17,.042,wood);
    }
   }
  }
  for(const side of [-1,1]){
   const u=cx+side*1.65;
   for(const [a,b] of [[592,607.6],[610.4,628]]){
    const n=(a+b)/2;
    solid(u,n,top+1.91,.19,b-a,3.82,brick);
    for(const [y,h,c] of [[.27,.54,dark],[.58,.055,gold],[.68,.11,blue],[3.64,.28,wood]])
      box(u,n,top+y,.25,b-a,h,c);
   }
   solid(u,609,top+3.53,.225,2.80,.66,wood);
   for(const t of [-1,1])box(u,609+1.449*t,top+1.58,.29,.126,3.16,red);
  }
  frame(cx,592.36,top,2.83,3.02);frame(cx,627.64,top,2.83,3.02);
  sign(cx,592.038,top+3.224,names[0]);sign(cx,627.965,top+3.224,names[3],-1);
  flush('北廊 · 双向穿堂');
  const stones=[0xc2a985,0xcbb493,0xc6ae8a,0xc2a684,0xc7ab8e];
  for(const s of L.spans.slice(1)){
   const {len,y,y1,count,dx,dn}=s;
   const rise=y1-y,grade=rise/len,bridge=s.a>=765,mid=len/2,steps=count||Math.ceil(len/1.25);
   const depth=s.a<736?17:s.a<765?6:.54;
   box(0,mid,(y+y1)/2-depth/2-.21,3.36,len,depth,bridge?0xac9476:earth,s,grade);
   const splits=steps+(count?1:0);
   for(let j=0;j<splits;j++){
    const a=count?len*Math.max(0,j-.5)/count:len*j/steps;
    const b=count?len*Math.min(count,j+.5)/count:len*(j+1)/steps;
    const z=(a+b)/2,h=y+j*rise/steps;
    box(0,z,h-.164,3.39,b-a,.328,stones[(j*3)%5],s);
    box(0,a+.026,h-.022,3.39,.048,.045,0xaa8d72,s);
    if(bridge)for(const side of [-1,1])box(1.12*side,z,h+.002,.083,b-a,.012,0x86573f,s);
   }
   const posts=Math.ceil(len/2.25);
   for(const side of [-1,1]){
    const u=1.59*side;
    for(const [v,h,w,c] of [[.09,.21,.215,earth],[.23,.085,.235,ivory],
       [.48,.104,.104,bridge?red:wood],[.93,.143,.143,bridge?red:wood],[1.021,.042,.169,amber]])
     box(u,mid,(y+y1)*.5+v,w,len,h,c,s,grade);
    for(let i=0;i<posts;i++){
     const t=len*(i+.5)/posts,v=y+grade*t;
     box(u,t,v+.54,.172,.172,1.064,red,s);
     box(u,t,v+1.074,.206,.206,.102,bridge?gold:ivory,s);
     if(bridge){
      box(u,t,v+1.19,.142,.142,.133,gold,s);
      for(const k of [-2,-1,1,2])box(u,t+k*len/posts/5,v+.56,.059,.052,.71,wood,s);
     }
    }
    const n=Math.ceil(len/(dx?.56:1.7));
    for(let i=0;i<n;i++){
     const t=len*(i+.5)/n;
     blocker(s.x+u*dn+t*dx,s.a-u*dx+t*dn,y+t*grade+.53,.2+dx*len/n,.2+dn*len/n,1.17+Math.abs(rise/n));
    }
   }
   if(bridge){
    for(let i=0;i<6;i++){
     const t=4+i*7.8;
     box(0,t,y-1.84,3.08,1.18,2.72,earth,s);
     box(0,t,y-.99,3.44,1.54,.42,ivory,s);
     box(0,t,y-.85,3.47,1.56,.1,wood,s);
    }
   }
   flush(bridge?'龙王潭 · 跨水石桥':'北坡 · 折线磴道');
  }
  // Cantilever the bell over the lake side of the existing handrail. Its
  // lip and moving clapper remain outside the walking capsule at full swing.
  const bellSpot=L.facilities.find(a=>a.kind==='bell');
  const bx=bellSpot.tx,bn=-bellSpot.tz;
  for(const s of [-1,1]){
   solid(48.39,bn+s*.53,low+1.657,.113,.127,1.456,wood);
   for(const h of [1.24,2.21,2.304])box(48.39,bn+s*.53,low+h,.143,.161,.058,gold);
   box(48.32,bn+s*.53,low+2.36,.46,.176,.101,red);
  }
  for(const [h,w,d,b,c] of [[2.45,.49,1.34,.101,green],[2.525,.572,1.488,.05,gold],[2.59,.68,1.64,.087,red],
      [2.66,.746,1.701,.064,dark],[2.704,.471,1.41,.039,gold]])
   box(48.32,bn,low+h,w,d,b,c);
  for(let i=-3;i<=3;i++)box(48.58,bn+i*.159,low+2.444,.024,.053,.06,ivory);
  flush('石桥 · 铜铃架');
  const bell=new T.Group();bell.position.set(bx,low+2.406,-bn);bell.name='石桥 · 铜铃';parent.add(bell);
  function castBell(body,profile,col){
   const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32);
   const m=new T.Mesh(g,new T.MeshLambertMaterial({color:col,side:T.DoubleSide,emissive:0x170c04}));
   m.layers.set(1);body.add(m);
  }
  castBell(bell,[[.186,-.588],[.2,-.554],[.178,-.531],[.144,-.468],[.127,-.296],[.114,-.26],
    [.087,-.237],[.035,-.212],[.035,-.198],[.063,-.184],[.02,-.165],[.018,.002]],0xc17f32);
  castBell(bell,[[.19,-.587],[.207,-.56],[.201,-.548],[.181,-.518],[.172,-.512],[.151,-.47],
   [.15,-.451],[.144,-.445],[.142,-.449],[.133,-.315],[.124,-.302],[.134,-.276],[.112,-.26]],gold);
  castBell(bell,[[.151,-.444],[.146,-.418],[.138,-.344],[.133,-.316]],0x92632c);
  const clapper=new T.Group();bell.add(clapper);
  castBell(clapper,[[.001,-.69],[.034,-.675],[.055,-.633],[.035,-.603],[.014,-.594],[.01,-.21]],0x714025);
  let chimeStart=-100,nearBell=false;
  // Narrow high porch over the lake. At its end, the left portal
  // goes to the mandala and the right stair goes to the painted hall.
  box(52.225,815,low-.38,11.45,6,.76,0xbea584);
  for(const [x,w] of [[47.48,1.96],[54.745,6.41]])solid(x,812.08,low+.52,w,.16,1.06,red);
  for(const x of [46.58,57.87])solid(x,815.02,low+.52,.163,6,1.06,red);
  for(const [x,w] of [[47.51,2.02],[52.955,2.91]])solid(x,818,low+1.535,w,.21,3.07,red);
  box(50,819.15,low-.11,3.02,2.3,.22,wood);
  for(const x of [48.49,51.51])solid(x,819.15,low+1.48,.152,2.3,2.96,red);
  solid(50,819.15,low+2.936,3.19,2.3,.17,wood);
  frame(50,817.87,low,2.62,2.6);
  frame(56.19,817.87,low,2.82,2.6);
  sign(50,817.566,low+2.83,names[1]);sign(56.19,817.566,low+2.83,names[2]);
  box(53.04,828.3,high-.11,9.18,2.6,.22,wood);
  for(let i=0;i<=25;i++){
   const a=Math.max(0,i-.5),b=Math.min(25,i+.5);
   const h=low+i*(high-low)/25;
   box(56.19,818+(a+b)*.18,(low+h)*.5-.16,3.56,(b-a)*.36,.32+h-low,i%2?wood:0x683223);
   box(56.19,818+a*.36+.016,h-.017,3.54,.027,.035,amber);
  }
  for(const x of [54.48,57.9]){
   box(x,822.5,(high+low)/2+.53,.165,9,1.17,red,null,(high-low)/9);
   box(x,822.5,(high+low)/2+1.13,.185,9,.055,gold,null,(high-low)/9);
   for(let i=0;i<9;i++)blocker(x,818.5+i,low+(i+.5)*(high-low)/9+.5,.16,1,1.6);
  }
  // Enclose the exposed ends of the original cut roof beams with a
  // stair lantern and stepped timbers, leaving the full walking headroom.
  for(const x of [54.42,57.97]){
   const sg=x<56?1:-1;
   box(x,822.5,(high+low)/2+1.62,.18,9.07,3.31,brick,null,(high-low)/9);
   for(let j=0;j<6;j++){
    const n=818.75+j*1.5,level=low+(n-818)*(high-low)/9;
    box(x+sg*.113,n,level+1.89,.079,1.31,1.15,dark);
    box(x+sg*.163,n,level+1.89,.035,1.16,1.01,0xebc38e);
    box(x+sg*.19,n,level+1.89,.031,.041,1.03,wood);
    box(x+sg*.19,n,level+1.89,.031,1.19,.044,wood);
    blocker(x,n,level+1.92,.274,1.5,2.01);
   }
  }
  box(56.19,822.5,(high+low)/2+3.143,3.89,9.15,.216,dark,null,(high-low)/9);
  for(let j=0;j<9;j++){
   const level=low+(j+.5)*(high-low)/9;
   box(56.19,818.5+j,level+2.96,3.54,.143,.205,wood);
   box(56.19,818.5+j,level+2.845,3.54,.122,.025,amber);
   blocker(56.19,818.5+j,level+3.01,3.54,1,.52);
  }
  for(const [a,b] of [[46.58,48.48],[51.67,54.2]]){
   const x=(a+b)/2;
   box(x,817.76,low+1.44,1.36,.18,1.94,dark);
   box(x,817.63,low+1.44,1.09,.095,1.67,0xe5b16e);
   box(x,817.56,low+1.44,.081,.12,1.68,red);
   for(const d of [-.52,0,.52])box(x,817.56,low+1.44+d,1.11,.12,.067,red);
   box(x,817.57,low+2.49,1.65,.56,.147,ivory);
  }
  solid(51.44,827.07,high+.66,5.98,.14,1.32,red);
  for(let j=0;j<11;j++){
   const x=48.74+j*.537;
   box(x,827.07,high+2.10,.126,.21,1.66,wood);
   box(x,827.07,high+2.91,.249,.26,.134,gold);
  }
  box(51.44,827.07,high+1.28,5.98,.24,.163,wood);
  box(51.44,827.07,high+3.01,5.98,.24,.162,green);
  solid(48.49,828.32,high+1.5,.15,2.58,3,wood);
  solid(57.48,828.32,high+1.51,.2,2.54,3.02,wood);
  solid(54.21,829.63,high+1.51,6.52,.2,3.03,red);
  solid(53.05,828.28,high+3.18,9.25,2.7,.26,dark);
  frame(50,829.58,high,1.85,2.54);
  flush('宗角禄康 · 湖心岛门廊与楼梯');
  // The two original room studies are fitted into different halves of the
  // single octagon. Neither room lies on top of another walkable surface.
  for(const room of L.shrine){
   const {n,y,id}=room,lower=id===52,w=lower?3.47:3.61,d=lower?3.36:3.39;
   const h=lower?3.24:3.31,door=lower?.96:.87;
   box(50,n,y-.065,2*w+.2,d*2+.45,.135,wood);
   solid(50,n,y+h,2*w+.2,d*2+.45,.15,dark);
   for(const side of [-1,1]){
    solid(50+side*(w+.038),n,y+h/2,.154,d*2+.18,h,red);
    solid(50+side*(w+door)/2,n-d,y+h/2,w-door,.145,h,brick);
   }
   solid(50,n+d,y+h/2,2*w,.143,h,brick);
   solid(50,n-d,y+h-.43,door*2,.147,.86,red);
   if(lower)frame(50,n-d-.03,y,1.92,2.36);
   flush(lower?'宗角禄康 · 底层坛城':'宗角禄康 · 湖心殿');
  }
  for(const o of L.obstacles)blocker(o.x,o.n,o.y+o.h/2,o.hx*2,o.hn*2,o.h);
  // Begin loading at the lower landing. Only instantiate the ritual pieces
  // already authored for each room. Drop their old entrance leaves, the
  // standalone panorama, and displays belonging to the adjacent side studies.
  const models=new Map(),busy=new Set(),retry=new Map();
  async function load(r,t){
   if(!window.TempleAssets?.fetch||!window.PotalaData)return;
   busy.add(r.id);
   try{
    const res=await window.TempleAssets.fetch('potala/'+r.id+'.bin.gz');
    if(!res.ok)throw Error('Lukhang '+res.status);
    const data=window.PotalaData.parse(await res.arrayBuffer());
    const groups=data.groups.filter(g=>{
     if(r.id===35)return /^(0[1-5] |原位灯)/.test(g.name);
     if(g.name.startsWith('P52'))return Math.max(Math.abs(data.positions[g.start*3]),Math.abs(data.positions[g.start*3+2]))<4.2;
     return /中殿彩柱|四向坛座与宝瓶|中殿壁画与灯案/.test(g.name);
    });
    const count=groups.reduce((sum,g)=>sum+g.count,0);
    const geo=new T.BufferGeometry();
    for(const [attribute,source] of [['position',data.positions],['normal',data.normals],['color',data.colors]]){
     let start=0;
     const out=new Float32Array(count*3);
     for(const g of groups){
      out.set(source.subarray(3*g.start,3*(g.start+g.count)),start);start+=3*g.count;
     }
     geo.setAttribute(attribute,new T.BufferAttribute(out,3));
    }
    const m=new T.Mesh(geo,mat);
    m.name=r.id===35?'湖心殿 · 四柱厅与三壁山水':'底层坛城 · 四向宝瓶与供灯';
    m.position.set(r.x,r.y+.009,-r.n);m.scale.setScalar(r.k);m.layers.set(1);
    parent.add(m);models.set(r.id,m);
   }catch(e){retry.set(r.id,t+7);console.warn('Lukhang',r.id,e.message);}
   finally{busy.delete(r.id);}
  }
  function update(t,eye,view,player){
   const n=-Math.min(eye.z,player?.z??Infinity);
   const close=player&&Math.hypot(player.x-bx,player.z+bn)<(nearBell?2.4:1.86);
   if(close&&!nearBell)chimeStart=t;
   nearBell=close;
   const elapsed=t-chimeStart;
   const sway=.165*Math.exp(-1.37*elapsed);
   bell.rotation.x=sway*Math.sin(elapsed*6.8);
   clapper.rotation.x=-sway*1.15*Math.sin(elapsed*8.3);
   parent.visible=n>=354||view===7||view===8;
   for(const r of L.shrine){
    const m=models.get(r.id);
    if(m)m.visible=n>=803;
    else if(n>=755&&!busy.size&&!(t<retry.get(r.id)))load(r,t);
   }
  }
  return {parent,update,models};
 }
 window.Lukhang={create};
})();

/* The north passage and Blender tour share the same PTL1 geometry and metre.
   The origin of the southern gate is on the existing island centreline.
   Fetch the foothill and its skyline first, then detail only near the player. */
(function(){
 'use strict';
 const landscape=window.NorthLandscape;
 function leanDevice(){
  return (globalThis.navigator?.deviceMemory??8)<=4||(globalThis.navigator?.hardwareConcurrency??8)<=4;
 }
 const origin=[-18,47.897,-563];
 // This runs before both rendering and the swept-camera index are built.
 // Subtract room volumes from the solid exterior, preserving the outside
 // portions of long wall triangles and their interpolated normals and colours.
 function cutVolumes(){
  const layout=globalThis.TempleNavigation?.palaceLayout;
  // Use the movement contract itself. Taller chapels never carve the
  // overhead courtyard or adjoining corridors to their full height.
  const upper=[[75.1,76.5,109.905,114.874,-510.096,-505.844]];
  if(layout){
   for(const [l,r,s,n,h,y=layout.y] of layout.decks.concat(layout.rooms.map(v=>[v.l,v.r,v.s,v.n,v.h,v.y]))){
    upper.push([l===75.62?l:l-.01,r+.01,y-.032,y+h+.07,-n-.01,-s+.01]);
   }
   if(layout.extraCuts)upper.push(...layout.extraCuts);
   if(globalThis.TempleNavigation?.roofStairs?.cuts)upper.push(...globalThis.TempleNavigation.roofStairs.cuts);
  }
  return {slope:landscape&&globalThis.TempleNavigation?.lukhang?.spans,lean:leanDevice(),upper,switchbacks:globalThis.PalacePlaza?.switchbacks,lower:[...globalThis.sholCuts||[],...globalThis.sholVoids||[]],lanes:globalThis.sholLanes||[],towers:globalThis.sholTowerCuts||[],court:Number.isFinite(layout?.mainY),courtY:layout?.courtY};
 }
 function carve(data,cuts) {
  const worldToLocal=([x0,x1,y0,y1,z0,z1])=>[x0+18,x1+18,y0-47.897,y1-47.897,z0+563,z1+563];
  const upper=cuts.upper.map(worldToLocal),lower=cuts.lower.map(worldToLocal);
  const earth=upper.concat(lower,(cuts.lanes||[]).map(worldToLocal));
  const towers=upper.concat(lower,(cuts.towers||[]).map(worldToLocal));
  // The wall reveal at the stair exit extends 36 cm past the end of
  // the new flagstones. Start the original earthen floor at the threshold.
  const paving=cuts.court?cuts.upper.map(b=>worldToLocal(
   b[0]>75&&b[4]<-540.5&&b[5]>-540.5?[...b.slice(0,4),-540.5,b[5]]:b)):upper;
  const bounds=(boxes,i,op)=>op(...boxes.map(b=>b[i]));
  const minX=bounds(upper,0,Math.min),maxX=bounds(upper,1,Math.max);
  const minY=bounds(upper,2,Math.min),maxY=bounds(upper,3,Math.max);
  const minZ=bounds(upper,4,Math.min),maxZ=bounds(upper,5,Math.max);
  const {positions:p,normals:n,colors:c}=data;
  const panels=[[],[]],chunks=[];
  let cursor=0,written=0;
  const vertex=i=>[p[i],p[i+1],p[i+2],n[i],n[i+1],n[i+2],c[i],c[i+1],c[i+2]];
  // Keep whole spans of the source buffers. Only the cut boundaries need
  // new vertices; do not create JS arrays for every face of the mountain.
  function span(end) {
   if(end>cursor){chunks.push([cursor,end]);written+=end-cursor;}
   cursor=end;
  }
  function subtract(poly,box,output){
   let inside=poly;
   const start=output.length;
   for(let j=0;j<6;j++){
    const axis=j>>1,sign=j%2?-1:1,b=box[j];
    const keep=[],reject=[];
    let enters=false,prev=inside[inside.length-1],a=(prev[axis]-b)*sign;
    for(const point of inside){
     const d=(point[axis]-b)*sign;
     if((a<0&&d>0)||(d<0&&a>0)){
      const t=a/(a-d),v=prev.map((x,k)=>x+t*(point[k]-x));
      v[axis]=b;keep.push(v);reject.push(v);
     }
     if(d>0)enters=true;
     if(d>=0)keep.push(point);
     if(d<=0)reject.push(point);
     prev=point;a=d;
    }
    if(!enters||keep.length<3){
     // False positive on the broad phase; do not split uncut surfaces.
     output.length=start;output.push(poly);return;
    }
    if(reject.length>=3)output.push(reject);
    inside=keep;
   }
  }
  for(const g of data.groups){
   const end=(g.start+g.count)*3,source=g.start*3;
   g.start=written/3;
   const underSteps=cuts.slope&&g.name.includes('山脊与宫墙承台');
   const tower=g.name.includes('之字磴道与平台');
   const earthwork=tower||/山脊与宫墙承台|露岩、风化石脊|山坡灌木|山麓石芽|高原杨树/.test(g.name);
   const gate=g.name.includes('东大门'),snow=earthwork||!g.name.includes('宗角禄康')&&/印经院与印经楼|山前斜墙|雪奇惹|东印经院与堪苏宅|南宫门|雪城 · 南垣|女儿墙及泄水口|沿山城墙|角楼|宝藏局造币厂|山坡灌木/.test(g.name);
   const courtyard=cuts.court&&/德阳夏|阿嘎土地坪/.test(g.name);
   const guardians=g.name.includes('四天王彩绘意象');

   const boxes=tower?towers:earthwork?earth:snow?lower:upper;
   // The historical exterior tapers inwards at the upper storey. Ease that
   // taper only along the court-facing edge so the new stairwell sits
   // behind the existing window reveals instead of clipping through them.
   if(cuts.court&&g.name.includes('主楼与日光殿')){
    for(let j=source;j<end;j+=3){
     const blend=Math.min(1,Math.max(0,(p[j]-79.5)/1.9));
     if(!blend)continue;
     const shift=(p[j+1]-66.35)*.054+.035;
     p[j]+=blend*Math.min(1.3,shift);
     if(shift<1.3){
      n[j+1]-=.054*blend*n[j];
      const len=Math.hypot(n[j],n[j+1],n[j+2])||1;
      n[j]/=len;n[j+1]/=len;n[j+2]/=len;
     }
    }
   }
   // PTL1 packs the old staircase and its overlapping patch into the
   // skyline, with part of the west stair in the detail stream. Keep the
   // flagpoles, watchtowers and gate. Cut only the known source ranges
   // and only when the continuous replacement is active.
   if(cuts.switchbacks){
    let skip=0;
    // Re-seat the two original 82-face prayer standards on each new
    // parapet rather than leaving their poles hanging off the old corner.
    function standards(first,index,x1,x2){
     for(const [j,x] of [x1,x2].entries()){
      const [u,v]=cuts.switchbacks[index+j],a=source+(first+j*82)*9;
      for(let k=a;k<a+82*9;k+=3){
       p[k]+=u-x;p[k+2]+=440.8+26*j-v;
      }
     }
    }
    if(g.name.includes('补接石阶、转折平台'))skip=g.count/3;
    if(g.name.includes('东侧 · 之字磴道')&&g.count===10424*3){
     skip=10232;standards(10260,0,76,16);
     // Trim the remaining stone threshold to the end of the new apron.
     for(let j=source+10248*9;j<source+10260*9;j+=3)p[j]=Math.max(p[j],87.71);
    }
    if(g.name.includes('西侧 · 之字磴道')){
     if(g.count===6848*3)skip=6532;
     if(g.count===9970*3){skip=3092;standards(3092,2,-109,-86);}
    }
    if(guardians&&g.count===2832*3)skip=48;
    cursor+=skip*9;
   }
   for(let i=cursor;i<end&&boxes.length;i+=9){
    const y1=Math.max(p[i+1],p[i+4],p[i+7]);

    if(!snow&&!gate&&y1<minY)continue;
    const y0=Math.min(p[i+1],p[i+4],p[i+7]);
    if(!snow&&!gate&&y0>maxY)continue;
    const x0=Math.min(p[i],p[i+3],p[i+6]),x1=Math.max(p[i],p[i+3],p[i+6]);
    let z0=Math.min(p[i+2],p[i+5],p[i+8]),z1=Math.max(p[i+2],p[i+5],p[i+8]);
    // Keep the gilded frames and their solid backboards. Remove only the
    // four stacks of flat painted shapes, even before their photos arrive.
    if(guardians&&x0>89.55&&x1<92.72&&y0>62.34&&y1<66.30&&
       ((z0>51.99&&z1<52.06)||(z0>58&&z1<58.07))){
     span(i);cursor=i+9;continue;
    }
    // The static western door was exported in the East Gate batch. Its
    // former opening lies behind the replacement staircase to the north.
    if(cuts.court&&gate&&x0>82.94&&x1<84.12&&z0> -13.31&&z1< -5.19&&y0>71&&y1<76.15){
     span(i);cursor=i+9;continue;
    }
    if(courtyard){
     // Replace the disconnected model stair and its raised plinth, not
     // the surrounding palace or the inlaid court pavement. Move the
     // original canopy, brackets and coloured fascia onto the new landing.
     const l=x0-18,r=x1-18,s=563-z1,north=563-z0,bottom=y0+47.897,top=y1+47.897;
     if(l>=63.39&&r<=72.01&&s>=564.42&&north<=580.08&&s<578.75&&bottom>114.16&&top<124.55){
      if(bottom<122.62){span(i);cursor=i+9;continue;}
      for(let k=i;k<i+9;k+=3){
       // Retreat the four courses of the old canopy behind the black cloth.
       if(p[k]>83.35)p[k]=83.35+(p[k]-83.35)*.18;
       p[k+2]=-4.5+(p[k+2]+9.25)*.54;
       n[k+2]/=.54;
       const len=Math.hypot(n[k],n[k+1],n[k+2])||1;
       n[k]/=len;n[k+1]/=len;n[k+2]/=len;
      }
      z0=Math.min(p[i+2],p[i+5],p[i+8]);z1=Math.max(p[i+2],p[i+5],p[i+8]);
     }
     // Clear exactly the two columns across the south opening, including
     // feet, collars and capitals. The two outer posts carry the lintel.
     if(l>=77.68&&r<=82.47&&s>=540.77&&north<=541.37&&bottom>=114.23&&top<118.10){
      span(i);cursor=i+9;continue;
     }
    }
    if(!snow&&!gate&&(x0>maxX||x1<minX||z0>maxZ||z1<minZ))continue;
    // Retain the two sculpted leaves, including the fine gilded hardware
    // streamed with the second LOD. Their local origin is the hinge line.
    if(gate&&x0>=93.3&&x1<=93.77&&y0>=61.999&&y1<=66.971&&z0>=52.905&&z1<=57.156){
     span(i);cursor=i+9;
     const side=z1<55.03?0:1,hinge=side?57.153:52.908;
     for(let k=i;k<i+9;k+=3)panels[side].push(p[k]-93.62,p[k+1]-62,p[k+2]-hinge,n[k],n[k+1],n[k+2],c[k],c[k+1],c[k+2]);
     continue;
    }
    // The stair clearance boxes prune vegetation. Retain the rock sheet
    // itself here and bed it under the ramp to avoid holes on either side.
    if(underSteps&&z1< -80)continue;
    let pieces;
    const atFloor=courtyard&&y0+47.897>=cuts.courtY-.005&&y1+47.897<=cuts.courtY+.05;
    for(const box of atFloor?paving:boxes){
     if(x1<=box[0]||x0>=box[1]||y1<=box[2]||y0>=box[3]||z1<=box[4]||z0>=box[5])continue;
     if(x0>=box[0]&&x1<=box[1]&&y0>=box[2]&&y1<=box[3]&&z0>=box[4]&&z1<=box[5]){
      pieces=[];break;
     }
     if(!pieces)pieces=[[vertex(i),vertex(i+3),vertex(i+6)]];
     const next=[];
     for(const poly of pieces)subtract(poly,box,next);
     pieces=next;
     if(!pieces.length)break;
    }
    if(!pieces)continue;
    span(i);cursor=i+9;
    for(const poly of pieces){
     chunks.push(poly);written+=9*(poly.length-2);
    }
   }
   span(end);
   g.count=written/3-g.start;
  }
  data.panels=panels.map(v=>new Float32Array(v));
  if(written===p.length&&chunks.every(chunk=>chunk.length===2))return;
  const dst=[new Float32Array(written),new Float32Array(written),new Float32Array(written)];
  let off=0;
  for(const chunk of chunks){
   if(chunk.length===2){
    const [a,b]=chunk;
    dst[0].set(p.subarray(a,b),off);dst[1].set(n.subarray(a,b),off);dst[2].set(c.subarray(a,b),off);
    off+=b-a;
   }else{
    for(let i=2;i<chunk.length;i++){
     for(const point of [chunk[0],chunk[i-1],chunk[i]]){
      for(let j=0;j<3;j++){
       dst[j][off]=point[3*j];dst[j][off+1]=point[3*j+1];dst[j][off+2]=point[3*j+2];
      }
      off+=3;
     }
    }
   }
  }
  [data.positions,data.normals,data.colors]=dst;
 }
 function decodeLocal(bytes,cuts) {
  const data=PotalaData.parse(bytes);
  carve(data,cuts);
  if(PotalaData.detailSpan)data.spans=PotalaData.detailSpan(data);
  if(landscape)data.scenery=landscape(data,cuts.lean,cuts.slope);
  // Preallocate once. A JS array of all three positions on every
  // retained face briefly consumed several times the final byte size.
  const contactGroups=data.groups.filter(g=>/门廊|德阳夏|阿嘎土地坪|主楼与日光殿|南廊及堡墙|南垣|南宫门|穿堂|影壁|东侧|西侧|西翼|沿山城墙|角楼|石阶|东门前|无字碑|晒佛台|山前斜墙|红山 |石芽|转经筒/.test(g.name));
  const contact=new Float32Array(contactGroups.reduce((count,g)=>count+g.count*3,0));
  const p=data.positions;
  let off=0;
  for(const g of contactGroups){
   const end=(g.start+g.count)*3;
   for(let i=g.start*3;i<end;i+=9){
    if(Math.max(p[i],p[i+3],p[i+6])< -156||Math.min(p[i],p[i+3],p[i+6])>190||
       Math.min(p[i+2],p[i+5],p[i+8])>250||Math.max(p[i+2],p[i+5],p[i+8])< -44)continue;
    for(let k=0;k<9;k++)contact[off++]=p[i+k];
   }
  }
  data.contact=off===contact.length?contact:contact.slice(0,off);
  return data;
 }
 // Transfer the three unindexed attributes once. No network access in the worker.
 function decode(bytes) {
  const cuts=cutVolumes();
  if(typeof Worker==='undefined'||typeof Blob==='undefined')return Promise.resolve(decodeLocal(bytes,cuts));
  return new Promise(resolve=>{
   let worker,uri,timer,done=false;
   function finish(data){
    if(done)return;done=true;clearTimeout(timer);worker?.terminate();
    if(uri)URL.revokeObjectURL(uri);
    resolve(data||null);
   }
   try{
    const code=(window.PotalaSafety?.workerIndexSource?.()||'')+'const landscape='+(landscape?.toString()||'null')+';const PotalaData={parse:'+
      PotalaData.parse.toString()+',detailSpan:'+PotalaData.detailSpan.toString()+'};'+carve.toString()+decodeLocal.toString()+
     ';onmessage=e=>{const d=decodeLocal(e.data.bytes,e.data.cuts),out=[];if(d.contact.length&&typeof indexMesh==="function"){d.preparedGrid=indexMesh(d.contact);transferGrid(d.preparedGrid,out)}postMessage(d,[...out,d.positions.buffer,d.normals.buffer,d.colors.buffer,d.contact.buffer,d.spans.buffer,...(d.scenery||[]).flatMap(s=>[s.p.buffer,s.c.buffer,s.tri.buffer]),...d.panels.map(v=>v.buffer)])}';
    uri=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    worker=new Worker(uri);worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish();
    timer=setTimeout(()=>finish(),12000);worker.postMessage({bytes,cuts});
   }catch(_){finish()}
  }).then(d=>d||decodeLocal(bytes,cuts));
 }
 // Each level of detail uses the same hinges, even if its metalwork
 // arrives while the leaves are moving. All tests use world metres.
 // Shade the existing receiving surface rather than placing a second
 // translucent surface above the boards. Coordinates on the floor batch
 // are in island metres, measured from the finished floor level.
 const aperture={
  ptSwivel:{value:[0,1]},ptSky:{value:[1,.83,.58,1]},
  ptFoot:{value:[-100,0,0]},ptGrain:{value:null},ptHasGrain:{value:0}
 };
 function finishFloor(base){
  const mat=base.clone();
  mat.customProgramCacheKey=()=> 'potala-entrance-oil-1';
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,aperture);
   shader.vertexShader='varying vec3 ptBoard;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n ptBoard=position-vec3(75.62,0.,-507.97);');
   shader.fragmentShader=`varying vec3 ptBoard;
    uniform vec2 ptSwivel;
    uniform vec4 ptSky;
    uniform vec3 ptFoot;
    uniform sampler2D ptGrain;
    uniform float ptHasGrain;
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(abs(ptBoard.y)<.021){
     vec2 p=ptBoard.xz;
     // Seams in the oiled timber, with a different grain offset per plank.
     float board=p.y/.318, row=floor(board);
     vec2 st=vec2(p.y*.74,p.x*.42+.327*row);
     st=1.-abs(mod(st,2.)-1.);
     float grain=(texture2D(ptGrain,st).r-.21)*ptHasGrain;
     float gap=abs(fract(board)-.5);
     float aa=min(.22,.65*fwidth(board));
     float seam=smoothstep(.477-aa,.495+aa,gap);
     float plank=1.+grain*.84+.033*sin(row*9.1)-seam*.24;
     float edge=min(8.88-p.x,min(3.13+p.y,3.27-p.y));
     float ambient=.62+.38*smoothstep(.07,1.04,edge);
     // Trace back to the throat of the opening and the ends of the
     // two swinging leaves. The farther edge is softer on the floor.
     float sn=abs(ptSwivel.x), cs=ptSwivel.y;
     float reach=min(max(0.,p.x)/max(sn,.0001),2.095);
     float width=max(0.,2.122-.085-reach*cs);
     float shift=.36, beam=p.y+p.x*shift;
     float penumbra=.08+p.x*.115;
     float clearSide=1.-smoothstep(width-penumbra,width+penumbra,abs(beam-reach*sn*shift));
     float sky=1.-smoothstep(2.01-penumbra,2.01+penumbra,abs(beam));
     float space=1.-smoothstep(2.8,5.05,p.x);
     float spill=sky*clearSide*space*smoothstep(.02,.88,sn);
     float bounce=sn*sn*exp(-.39*p.x-.14*p.y*p.y);
     vec2 hinge=vec2(p.x,2.122-abs(p.y));
     float nearest=clamp(dot(hinge,ptSwivel),0.,2.095);
     float leaf=length(hinge-nearest*ptSwivel);
     float shade=.49+.51*smoothstep(.03,.42,leaf);
     // Contact and a diffuse cast shadow follow the player, including jumps.
     vec2 stepTo=p-ptFoot.xz;
     float lift=abs(ptFoot.y);
     vec2 castTo=vec2((stepTo.x-.53)*.49,stepTo.y+stepTo.x*shift);
     float person=(1.-smoothstep(.12,.59+.2*lift,length(castTo)))*spill*.48;
     person+=.29*(1.-smoothstep(.08,.57,length(stepTo)));
     shade*=1.-person*exp(-1.6*lift);
     float light=spill*ptSky.a;
     diffuseColor.rgb*=plank*shade*ambient*(vec3(.84)+ptSky.rgb*(light*.80+bounce*.29));
     totalEmissiveRadiance+=ptSky.rgb*ptSky.a*vec3(.067,.050,.032)*
       (spill+.42*bounce)*shade*ambient*plank;
    }
   `);
  };
  return mat;
 }
 function leafFinish(T,distant){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.55});
  mat.customProgramCacheKey=()=> 'potala-carved-timber-1';
  mat.onBeforeCompile=shader=>{
   if(distant)distant(shader);
   Object.assign(shader.uniforms,aperture);
   shader.vertexShader='varying vec3 ptTimber;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n ptTimber=position;');
   shader.fragmentShader=`varying vec3 ptTimber;
    uniform sampler2D ptGrain;
    uniform float ptHasGrain;
    uniform vec4 ptSky;
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 ptUV=ptTimber.zy*vec2(.82,.45);
    ptUV=1.-abs(mod(ptUV+.285,2.)-1.);
    float ptWood=(texture2D(ptGrain,ptUV).r-.21)*ptHasGrain;
    float ptBrass=step(.29,diffuseColor.r),ptIron=1.-step(.045,diffuseColor.r);
    float ptMetal=ptBrass+ptIron;
    float ptBottom=.72+.28*smoothstep(.015,.43,ptTimber.y);
    float ptWear=(1.-smoothstep(.05,.26,abs(ptTimber.y-1.52)))*
        (1.-smoothstep(.12,.46,abs(abs(ptTimber.z)-1.764)));
    vec3 ptStain=vec3(1.72,1.52,1.36)*(1.+ptWood*1.2+.15*ptWear);
    diffuseColor.rgb*=mix(ptStain,vec3(1.24,1.19,1.10),ptMetal)*ptBottom;
    totalEmissiveRadiance+=vec3(.04,.024,.006)*ptBrass*(.35+ptSky.a*.65);
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.52-.13*ptWood-.10*ptWear,.45-.13*ptBrass,ptMetal);
   `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=.045+.45*ptBrass+.32*ptIron;
   `);
  };
  return mat;
 }
 // Bake the rear straps, ring-pull, pintles and fasteners into one
 // vertex-coloured mesh per hinge. Front reliefs come from the PTL asset.
 function fittings(T,leaf,mat){
  const p=[],n=[],c=[],idx=[],sign=leaf.side;
  const cube=new T.BoxGeometry(),post=new T.CylinderGeometry(1,1,1,16);
  const cap=new T.SphereGeometry(1,10,6),ring=new T.TorusGeometry(.129,.019,8,26);
  const bronze=0xbb7735,gilt=0xe9ad51,iron=0x261d19,walnut=0x693325,patina=0x61371e;
  const pose=new T.Object3D(),normal=new T.Matrix3(),v=new T.Vector3(),color=new T.Color();
  const halfTurn=Math.PI*.5;
  function add(geo,col,x,h,z,w,d,t,rz=0,ry=0,rx=0){
   const start=p.length/3;
   color.setHex(col);pose.position.set(x,h,z*sign);
   pose.rotation.set(rx,ry,rz);pose.scale.set(w,d,t);
   pose.updateMatrix();normal.getNormalMatrix(pose.matrix);
   for(let i=0;i<geo.attributes.position.count;i++){
    v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(pose.matrix);p.push(v.x,v.y,v.z);
    v.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(normal);n.push(v.x,v.y,v.z);
    c.push(color.r,color.g,color.b);
   }
   for(const i of geo.index.array)idx.push(start+i);
  }
  const back=h=>.031*h-.007;
  // Tapered boards are raked slightly; put the straps on the inside face.
  for(let i=1;i<=5;i++)add(cube,iron,back(2.48)+.003,2.48,i*.349,.010,4.91,.013,-.031);
  for(const h of [.55,2.27,4.35]){
   const x=back(h);
   add(cube,walnut,x+.037,h,1.044,.082,.167,2.059,-.031);
   add(cube,iron,x+.096,h,.572,.041,.103,1.14,-.031);
   add(cube,bronze,x+.118,h,.57,.008,.061,1.115,-.031);
   add(cube,patina,(x+.115)*.5,h,.029,x+.122,.113,.111);
   add(post,bronze,0,h,0,.077,.39,.077);
   for(const s of [-1,1]){
    add(post,gilt,0,h+s*.151,0,.092,.042,.092);
    add(cap,bronze,0,h+s*.193,0,.076,.038,.076);
   }
   for(const u of [.14,.45,.76,1.08,1.55,1.94])
    add(cap,gilt,x+(u<1.15?.124:.08),h,u,.025,.03,.03);
  }
  const y=1.555,x=back(y),r=1.71;
  add(post,iron,x+.02,y,r,.189,.045,.189,-halfTurn);
  add(post,bronze,x+.049,y,r,.162,.026,.162,-halfTurn);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   add(cap,gilt,x+.061,y+Math.sin(a)*.105,r+Math.cos(a)*.105,.014,.023,.042,0,0,-sign*a);
  }
  add(post,patina,x+.067,y,r,.068,.043,.068,-halfTurn);
  add(cap,gilt,x+.095,y,r,.035,.051,.051);
  add(ring,bronze,x+.104,y-.127,r,1,1,1,0,halfTurn);
  const g=new T.BufferGeometry();
  for(const [k,list] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(list,3));
  g.setIndex(idx);
  const mesh=new T.Mesh(g,mat);mesh.layers.set(1);mesh.name='铜门枢与莲瓣铺首';
  return mesh;
 }
 function eastGate(T,state,root){
  const x=75.62,y=109.897,z=-507.97;
  const leaves=[{hinge:-510.092,side:1,meshes:[]},{hinge:-505.847,side:-1,meshes:[]}];
  const ray=new T.Ray(),impact=new T.Vector3();
  const box=new T.Box3(new T.Vector3(-.505,-.19,-.28),new T.Vector3(.46,5.16,2.36));
  let progress=0,hold=0,last=0,angle=0,s=0,c=1,swing=1;
  let finish=null,sun=null;
  function install(tier,panels,material){
   panels.forEach((vertices,j)=>{
    if(!vertices.length)return;
    const buffer=new T.InterleavedBuffer(vertices,9),geo=new T.BufferGeometry();
    for(const [name,off] of [['position',0],['normal',3],['color',6]])
     geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,3,off));
    if(!finish){
     finish=leafFinish(T,material.onBeforeCompile);
     window.TempleFinishes?.load?.(T,'timber').then(map=>{
      aperture.ptGrain.value=map;aperture.ptHasGrain.value=1;
     }).catch(()=>{});
    }
    const leaf=leaves[j],mesh=new T.Mesh(geo,finish);
    if(!leaf.meshes.length)mesh.add(fittings(T,leaf,finish));
    mesh.layers.set(1);mesh.position.set(x-origin[0],y-origin[1],leaf.hinge-origin[2]);
    mesh.rotation.y=leaf.side*angle;
    mesh.name='东大门 · '+(j?'南扇':'北扇');
    tier.add(mesh);leaf.meshes.push(mesh);
    // The original leaves had a 62 mm reveal filled by their static
    // backdrop. A narrow meeting stile now moves with the northern leaf.
    if(!j&&leaf.meshes.length===1){
     const shape=new T.BoxGeometry(.036,4.961,.128),v=shape.attributes.position;
     for(let i=0;i<v.count;i++)v.setX(i,v.getX(i)+v.getY(i)*.031);
     shape.computeVertexNormals();
     const stileFinish=new T.MeshLambertMaterial({color:0x683121});
     stileFinish.onBeforeCompile=material.onBeforeCompile;
     const stile=new T.Mesh(shape,stileFinish);
     stile.position.set(-.006,2.485,2.122);stile.layers.set(1);mesh.add(stile);
    }
   });
  }
  function blocks(px,pz){
   return against(px,pz,s,c);
  }
  function against(px,pz,s,c){
   if(Math.abs(px-x)>2.8||Math.abs(pz-z)>2.8)return false;
   const dx=px-x;
   for(const leaf of leaves){
    const dz=(pz-leaf.hinge)*leaf.side;
    const across=c*dx-s*dz,along=s*dx+c*dz;
    // The relief on the front extends beyond the timber by 23 cm.
    const a=Math.max(0,-.30-across,across-.22),b=Math.max(0,-.092-along,along-2.16);
    if(a*a+b*b<.34*.34)return true;
   }
   return false;
  }
  function protect(eye,end){
   if(!state.ready||Math.max(eye.x,end.x)<x-2.62||Math.min(eye.x,end.x)>x+2.62||
     Math.max(eye.z,end.z)<z-2.7||Math.min(eye.z,end.z)>z+2.7||
     Math.max(eye.y,end.y)<y-.2||Math.min(eye.y,end.y)>y+5.17)return;
   for(const leaf of leaves){
    const dx=eye.x-x,dz=(eye.z-leaf.hinge)*leaf.side;
    const vx=end.x-eye.x,vz=(end.z-eye.z)*leaf.side;
    ray.origin.set(c*dx-s*dz,eye.y-y,s*dx+c*dz);
    ray.direction.set(c*vx-s*vz,end.y-eye.y,s*vx+c*vz);
    const length=ray.direction.length();
    if(length<.001||box.containsPoint(ray.origin))continue;
    ray.direction.divideScalar(length);
    if(!ray.intersectBox(box,impact))continue;
    const safe=impact.distanceTo(ray.origin);
    if(safe<length)end.lerpVectors(eye,end,Math.max(0,safe-.005)/length);
   }
  }
  function near(p){
   return p&&Math.abs(p.z-z)<3.1&&Math.abs(p.x-x)<4.3&&(p.y==null||Math.abs(p.y-y)<4.4);
  }
  function update(clock,eye,player,remotes){
   const dt=Math.max(0,Math.min(.1,clock-last));last=clock;
   const foot=aperture.ptFoot.value;
   foot[0]=(player?.x??-100)-x;foot[1]=(player?.y??0)-y;foot[2]=(player?.z??0)-z;
   if(finish&&Math.abs(foot[0])<30&&Math.abs(foot[2])<30){
    if(!sun){
     let scene=root;
     while(scene.parent)scene=scene.parent;
     sun=scene.children.find(o=>o.isDirectionalLight&&o.layers.mask===2&&!o.userData.weatherManaged);
    }
    if(sun){
     const sky=aperture.ptSky.value;
     sky[0]=sun.color.r;sky[1]=sun.color.g;sky[2]=sun.color.b;
     sky[3]=Math.min(1.15,sun.intensity/1.94);
    }
   }
   let visitor=near(player)?player:null;
   const others=[];
   if(remotes)for(const r of remotes){
    if(r?.ride)continue;
    const other=r?.actor?.root?.position||r?.anchor?.position||r?.target;
    if(near(other)){others.push(other);visitor??=other;}
   }
   if(visitor)hold=1.25;
   else hold=Math.max(0,hold-dt);
   // Do not shut on a following camera still in the door swing.
   if(!hold&&progress>0&&near(eye))hold=.18;
   // Choose the free side only at rest, so reversing direction or a
   // second visitor cannot flip an already moving pair of leaves.
   if(!progress&&visitor)swing=visitor.x>x?-1:1;
   const resumed=!progress&&visitor&&against(visitor.x,visitor.z,0,1);
   const next=resumed?1:T.MathUtils.clamp(progress+(hold?dt/.38:-dt/.82),0,1);
   if(next===progress)return;
   const wanted=swing*Math.PI*.5*next*next*(3-2*next);
   if(hold&&!resumed){
    const steps=Math.ceil(Math.abs(wanted-angle)*2.16/.05);
    for(let i=1;i<=steps;i++){
     const a=angle+(wanted-angle)*i/steps,sa=Math.sin(a),ca=Math.cos(a);
     if(player&&against(player.x,player.z,sa,ca)||others.some(p=>against(p.x,p.z,sa,ca)))return;
    }
   }
   progress=next;angle=wanted;
   s=Math.sin(angle);c=Math.cos(angle);
   aperture.ptSwivel.value[0]=s;aperture.ptSwivel.value[1]=c;
   for(const leaf of leaves)for(const mesh of leaf.meshes)mesh.rotation.y=leaf.side*angle;
   state.revision++;
  }
  return {install,blocks,protect,update};
 }
 // At the exterior of the east entrance the original narrow frames are
 // nearly twice as tall as the photographed murals. Keep each complete
 // photograph upright, using the silk scroll's woven border for the mounts.
 function mountGuardians(T,tier){
  const p=[],uv=[],indices=[];
  function hang(geometry,id){
   const paint=new T.MeshBasicMaterial({color:0xfff6e8,toneMapped:false});
   const surface=new T.Mesh(geometry,paint);
   surface.layers.set(1);surface.name='东门外 · '+id;
   surface.visible=false;tier.add(surface);
   window.TempleAssets.texture(T,'palace-art/'+id+'.webp').then(t=>{
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    paint.map=t;paint.needsUpdate=true;surface.visible=true;
   }).catch(()=>{});
   return surface;
  }
  for(const [id,left,side,width]of [
   ['north',72.327,1,891],['west',73.949,1,947],
   ['south',72.327,-1,864],['east',73.949,-1,844]
  ]){
   const w=1.45,h=w*1152/width,x=left-origin[0],y=111.99-origin[1];
   // Twenty-five millimetres in front of the timber, outside the walk lane.
   const z=-507.97-origin[2]-3.018*side;
   const face=hang(new T.PlaneGeometry(w,h),id);
   face.position.set(x,y,z);if(side<0)face.rotation.y=Math.PI;
   // Meet the photo along its exact upper and lower edges. No second
   // wall-sized transparent plane, overlapping rows or depth bias.
   for(const dir of [-1,1]){
    const a=y+dir*h/2,b=(dir>0?114.14:110.286)-origin[1];
    const rows=Math.max(1,Math.round(Math.abs(b-a)/.15));
    for(let k=0;k<rows;k++){
     const i=p.length/3,l=x-side*w/2,r=x+side*w/2;
     const u=a+(b-a)*k/rows,v=a+(b-a)*(k+1)/rows;
     p.push(l,u,z,r,u,z,r,v,z,l,v,z);
     // Alternate the selvedge direction at seams; the first strip also
     // includes its raised gold thread next to the painted surface.
     const s=k===0?.166:k%2?.042:.111,t=k%2?.111:.042;
     uv.push(s,.053,s,.949,t,.949,t,.053);
     if(dir>0)indices.push(i,i+1,i+2,i,i+2,i+3);
     else indices.push(i,i+2,i+1,i,i+3,i+2);
    }
   }
  }
  const border=new T.BufferGeometry();
  border.setAttribute('position',new T.Float32BufferAttribute(p,3));
  border.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  border.setIndex(indices);hang(border,'silk1');
 }
 // The inner pillar at the foot of the stairs, not the inscribed outer
 // pillar. Profile and weathering follow Inhorw's front view, not a survey:
 // https://commons.wikimedia.org/wiki/File:Inner_stele_of_Potala.jpg
 function innerStele(T,tier,data,g,material){
  const p=data.positions,i=(g.start+2568*3)*3;
  // Replace only the shaft and cap of the known PTL mesh. Both the stone
  // plinth and rope line remain intact. Contact has already been extracted.
  if(g.count!==9180||Math.abs(p[i+1]-.993)>.015||Math.abs(p[i+2]-157.80)>.37||
    Math.abs(p[i]-8.99)>.87||Math.abs(p[i+50*9+1]-6.523)>.016)return false;
  const verts=[],cols=[],base=new T.Color(),PI=Math.PI;
  let seed=1693;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  function vert(x,y,z,gain=1){return [x,y,z,gain]}
  function face(a,b,c,d,paint){
   base.set(paint);
   for(const [x,y,z,k=1] of d?[a,b,d,b,c,d]:[a,b,c]){
    verts.push(x,y,z);cols.push(base.r*k,base.g*k,base.b*k);
   }
  }
  const stone=0xb59e83,pale=0xc6b398,edge=0x89725b;
  // Softly battered arrises. Large mineral patches are vertex colours so
  // even the software renderer retains staining without the fine stone map.
  const ring=(y,w,d,c)=>[[-w+c,y,d],[w-c,y,d],[w,y,d-c],[w,y,-d+c],
   [w-c,y,-d],[-w+c,y,-d],[-w,y,-d+c],[-w,y,d-c]];
  const span=(a,b,t)=>a+(b-a)*t;
  function strip(lo,hi,stone,shaft=false){
   for(let j=0;j<8;j++){
    const k=(j+1)%8,nu=shaft&&j%2===0?(j%4===0?16:10):1,nv=shaft?64:1;
    let last;
    for(let v=0;v<=nv;v++){
     const t=v/nv,row=[];
     for(let u=0;u<=nu;u++){
      const pos=lo[j].map((a,axis)=>span(span(a,lo[k][axis],u/nu),span(hi[j][axis],hi[k][axis],u/nu),t));
      const [x,y,z]=pos;
      let shade=.89+.19*random();
      if(shaft){
       shade*=.98+.07*Math.sin(11*x+3.3*y)+.037*Math.cos(5.8*y-19*z);
       shade*=1-.30*Math.exp(-t*22)-.38*Math.exp((t-1)*29);
       if(!j){
        const dx=x-.034*Math.sin(7*y)-.02*Math.sin(20*y);
        shade*=1-.42*Math.exp(-dx*dx*142)*Math.max(0,1-t*1.99);
       }
      }
      row.push([...pos,shade]);
      if(u&&v)face(last[u-1],last[u],row[u],row[u-1],stone);
     }
     last=row;
    }
   }
  }
  strip(ring(.997,.51,.355,.028),ring(5.58,.387,.276,.02),stone,true);
  const tiers=[[5.553,.431,.326,.027],[5.616,.465,.357,.026],[5.638,.655,.535,.029],
   [5.67,.696,.564,.031],[5.813,.698,.565,.036],[5.848,.664,.533,.028]];
  for(let k=1;k<tiers.length;k++)strip(ring(...tiers[k-1]),ring(...tiers[k]),k<3?edge:stone);
  const lid=ring(...tiers[tiers.length-1]);
  for(let j=0;j<8;j++)face(lid[j],lid[(j+1)%8],[0,5.848,0],null,pale);
  // Rounded standing stone finial, shallow relief on the south face only.
  function oval(x,y,rx,ry,z0,z1,tint){
   const point=(i,z,r)=>vert(x+rx*r*Math.cos(i*PI/20),y+ry*r*Math.sin(i*PI/20),z,.96+.06*random());
   for(let i=0;i<40;i++){
    face(point(i,z0,.9),point(i+1,z0,.9),[x,y,z0],null,tint);
    face(point(i,z0,.9),point(i,z0*.85+z1*.15,1),point(i+1,z0*.85+z1*.15,1),point(i+1,z0,.9),tint);
    face(point(i,z0*.85+z1*.15,1),point(i,z1-.012,1),point(i+1,z1-.012,1),point(i+1,z0*.85+z1*.15,1),tint);
    face(point(i,z1-.012,1),point(i,z1,.93),point(i+1,z1,.93),point(i+1,z1-.012,1),tint);
    face(point(i,z1,.93),point(i+1,z1,.93),[x,y,z1],null,tint);
   }
  }
  oval(0,6.142,.303,.381,-.127,.127,pale);
  for(const [x,y] of [[-.113,6.14],[.113,6.14],[0,6.32]]){
   oval(x,y,.109,.105,.123,.148,edge);
   oval(x,y,.092,.089,.146,.162,pale);
  }
  for(let j=0;j<26;j++){
   const mark=(i,w)=>{const x=(i/13-1)*.229;return vert(x,5.994+1.39*x*x+w,.131)};
   face(mark(j,0),mark(j+1,0),mark(j+1,.019),mark(j,.019),edge);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(verts),3));
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(cols),3));
  geo.computeVertexNormals();
  const m=new T.Mesh(geo,material);
  m.layers.set(1);m.name='雪城 · 无字碑 · 内碑';m.position.set(8.99,0,157.80);tier.add(m);
  return true;
 }
 function create(T,parent,distant){
  const group=new T.Group();parent.add(group);
  group.name='布达拉宫 · 红山与雪城';group.position.set(...origin);
  const mats=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mats.onBeforeCompile=distant;
  window.PotalaData?.limewash?.(mats);
  const from=new T.Vector3(),to=new T.Vector3(),safety=[],parts=new Map(),state={ready:false,busy:false,error:false,revision:0};
  const gate=eastGate(T,state,group);
  const lean=leanDevice();
  function install(key,data){
   const tier=new T.Group();tier.name=data.name;
   // Split the large buffers into contiguous draw ranges with independent
   // frustum bounds. No copies and no second model underneath the near LOD.
   let start=0,names=[];
   function emit(end){
    const geo=new T.BufferGeometry();
    for(const [name,v] of [['position',data.positions],['normal',data.normals],['color',data.colors]])
     geo.setAttribute(name,new T.BufferAttribute(v.subarray(3*start,3*end),3));
    if(data.spans)geo.setAttribute('ptSpan',new T.BufferAttribute(data.spans.subarray(start,end),1));
    geo.computeBoundingSphere();
    const m=new T.Mesh(geo,mats);m.layers.set(1);m.name=names.join(' / ');
    tier.add(m);start=end;names=[];
   }
   for(const g of data.groups){
    names.push(g.name);
    if(g.name.includes('石板与无字碑')&&innerStele(T,tier,data,g,mats)){
     emit(g.start+2568*3);
     start=g.start+2628*3;
     names.push(g.name);
    }
    if(g.start+g.count>start&&(g.start+g.count-start>33000||/影壁|东侧|穿堂|石阶/.test(g.name)))emit(g.start+g.count);
   }
   if(start<data.positions.length/3)emit(data.positions.length/3);
   for(const s of data.scenery||[]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(s.p,3));
    geo.setAttribute('color',new T.BufferAttribute(s.c,3));
    geo.setIndex(new T.BufferAttribute(s.tri,1));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mats);
    mesh.name=s.name;mesh.layers.set(1);tier.add(mesh);
   }
   gate.install(tier,data.panels,mats);
   if(data.contact.length)safety.push(PotalaSafety.build({positions:data.contact,preparedGrid:data.preparedGrid}));
   group.add(tier);parts.set(key,tier);state.revision++;
   if(key==='skyline')state.ready=true;
   return tier;
  }
  async function load(key){
   if(parts.has(key))return parts.get(key);
   const res=await window.TempleAssets.fetch('assets/redhill-'+key+'.bin.gz');
   if(!res.ok)throw Error('Red Hill: '+res.status);
   const data=await decode(await res.arrayBuffer());
   return install(key,data);
  }
  let due=0,near=false,detail=false,queued=false,mounted=false,previewChildren=null;
  const retry=new Map();
  function update(clock,eye,view,player,remotes,skylineOnly=false){
    if(skylineOnly){
     if(!previewChildren)previewChildren=new Map();
     for(const o of group.children)if(o!==parts.get('skyline')&&!previewChildren.has(o)){previewChildren.set(o,o.visible);o.visible=false;}
    }else{
     if(previewChildren){for(const [o,v] of previewChildren)o.visible=v;previewChildren=null;}
     gate.update(clock,eye,player,remotes);
    }
   const z=Math.min(eye.z,player?.z??Infinity),preview=view===7||view===8;
   const close=preview||z< -125;
   near=close||near&&z< -96;
   detail=preview||z< -264||detail&&z< -236;
   if(!skylineOnly&&!mounted&&detail&&parts.has('skyline')&&window.TempleAssets?.texture){
    mountGuardians(T,parts.get('skyline'));mounted=true;
   }
   const foliage=preview||z< -208;
   for(const [key,obj] of parts){
    obj.visible=key==='skyline'||!skylineOnly&&(key==='steps'?near:key==='grove'?foliage:detail);
   }
   if(state.busy||clock<due&&!preview)return;
   // Yield the first interactive frame to the temple. Entering the north
   // route or selecting either overview always takes priority.
   if(!queued&&!close&&clock<1.2)return;
   const needs=['skyline'];
   if(!skylineOnly){if(near)needs.push('steps');if(detail)needs.push('gilt');if(foliage&&!lean)needs.push('grove');}
   const key=needs.find(k=>!parts.has(k)&&!(retry.get(k)>clock));
   if(!key)return;
   queued=state.busy=true;
   load(key).then(()=>{if(key==='skyline')state.error=false;}).catch(err=>{
    if(key==='skyline')state.error=true;
    retry.set(key,clock+4);console.warn('Red Hill',key,err.message);
   }).finally(()=>{state.busy=false;due=clock+.07;});
  }
  function protect(eye,end){
   if(eye.z> -302||!safety.length)return;
   from.copy(eye).sub(group.position);to.copy(end).sub(group.position);
   for(const grid of safety)to.copy(grid.constrain(from,to,.205));
   end.copy(to).add(group.position);
   gate.protect(eye,end);
  }
  return {group,update,protect,state,blocks:gate.blocks};
 }
 window.RedHill={create,finishFloor};
})();

/* North shore to Shöl. Work in the walk mesh's world metres, with n = -z.
   Ornament on a walking surface is part of its shader, never a second floor. */
(function(){
 'use strict';
 const {PI,cos,sin,abs,min,max}=Math;
 const trim=0xd6a146, patina=0x2c635c, umber=0x58271d, ink=0x353238;
 function create(T,root){
  const nav=window.TempleNavigation,time={value:0};
  const stone=root.getObjectByName('Stone stairs and terraces');
  const flags=root.getObjectByName('Woven flags');
  const fog=stone?.material.onBeforeCompile;
  // Preserve the parent material's aerial perspective and any weather hooks.
  function patch(mesh,key,vs,fs,vertex,fragment){
   if(!mesh)return;
   const m=mesh.material,prior=m.onBeforeCompile,cache=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>cache+'-road-'+key;
   m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.roadTime=time;
    shader.vertexShader=vs+'\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex+'\n');
    shader.fragmentShader=fs+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment+'\n');
   };
   m.needsUpdate=true;
  }
  const vary='varying vec4 vRoadPoint;';
  const point='vRoadPoint=vec4(position.x,-position.z,position.y,normal.y);';
  patch(stone,'limestone',vary,vary,point,`
   {
    vec2 p=vRoadPoint.xy;
    float aa=max(.002,length(fwidth(p)));
    float u=abs(p.x);
    float nearCut=1.-smoothstep(.02,.13,aa);
    if(p.y>=183.995 && p.y<310. && u<5.56){
     float f=floor((p.y-184.)/8.4);
     float local=p.y-184.-8.4*f;
     float row=min(20.,floor(local/.35+.001));
     float q=p.x/1.33+.50*mod(row,2.)+.07*sin(31.*row+f);
     float cut=abs(fract(q+.5)-.5)*1.33;
     float joint=1.-smoothstep(.006,.012+aa,cut);
     float tile=floor(q);
     float age=.93+.07*sin(tile*11.88+row*41.3+f*29.);
     float side=1.-smoothstep(4.73,5.56,u);
     float polish=1.-smoothstep(.35,2.5,u);
     float lip=local>=7.?local-7.:mod(local,.35);
     float wear=1.-smoothstep(.0,.045+aa,lip);
     float band=1.-smoothstep(.032,.058+aa,abs(u-3.98));
     diffuseColor.rgb*=age*(.71+.29*side)*(.99+.115*polish+nearCut*(.12*wear-.45*joint));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.38,.34),band*nearCut);
     if(local>7. && vRoadPoint.w>.9 && u<.88){
      // Twin mountain peaks cut into the level landing point uphill.
      float line=abs(local-7.94+u*.61);
      float glyph=(1.-smoothstep(.03,.05+aa,line))*(1.-smoothstep(.62,.71,u));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.61,.42,.25),glyph*nearCut);
     }
    }
    if(p.y>=310. && p.y<326. && vRoadPoint.z>47.98 && vRoadPoint.w>.95){
     // A stone mosaic on the existing turning court, aligned with the arch.
     vec2 d=p-vec2(0.,317.45);
     float r=length(d);
     if(r<2.58){
      vec2 z=abs(d)/max(r,.0001);
      float w=abs(z.x*z.x-z.y*z.y);
      float ray=abs(2.*w*w-1.);
      float rim=abs(r-2.39);
      float ring=abs(r-2.15);
      float petal=abs(r-1.19)-.79*pow(ray,1.55);
      float brass=min(min(rim-.05,ring-.023),min(abs(r-.34)-.052,abs(petal)-.038));
      vec3 colour=mix(vec3(.18,.26,.235),vec3(.62,.31,.19),1.-smoothstep(-aa,aa,petal));
      colour=mix(colour,vec3(.96,.68,.29),1.-smoothstep(-aa,aa,brass));
      diffuseColor.rgb*=mix(vec3(1.),colour,.78*(1.-smoothstep(2.433,2.49+aa,r)));
     }
     float line=abs(u-(3.63-.095*(p.y-310.)));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.26,.18),1.-smoothstep(.038,.072+aa,line));
    }
   }`);
  // Move only the free hems of the original flags. Every stitch stays on
  // the pitched rope and position-driven phases keep separate flights in sync.
  patch(flags,'hems','uniform float roadTime; varying vec2 vHem;','varying vec2 vHem;',`
   {
    vHem=uv;
    float a=position.x*1.41+position.z*.24-roadTime*2.63;
    float f=(1.-uv.y)*(.56+.35*sin(roadTime*1.3+position.z*.1));
    transformed.z+=f*(.19*sin(a)+.065*cos(2.54*a));
    transformed.y+=f*(.086+.068*cos(a));
    transformed.x+=f*.046*cos(.7*a);
   }`,`
   {
    vec2 d=abs(vHem-.5);
    float aa=max(.009,length(fwidth(d)));
    float rule=abs(max(d.x,d.y)-.41);
    diffuseColor.rgb*=1.+.077*sin(vHem.x*18.)-.32*(1.-smoothstep(.008,.021+aa,rule))*(1.-smoothstep(.02,.13,aa));
   }`);
  if(flags)flags.geometry.boundingSphere.radius+=.4;
  let seed=0x106af;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tint=new T.Color();
  const common=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  if(fog)common.onBeforeCompile=fog;
  let P=[],C=[],I=[];
  function facet(col,gain,a,b,c,d){
   const j=P.length/3;
   tint.set(col).multiplyScalar(gain);
   const vertex=p=>{P.push(p[0],p[2],-p[1]);C.push(tint.r,tint.g,tint.b);};
   vertex(a);vertex(b);vertex(c);I.push(j,j+1,j+2);
   if(d){vertex(d);I.push(j,j+2,j+3);}
  }
  function finish(name,mat=common){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(P,3));
   g.setAttribute('color',new T.Float32BufferAttribute(C,3));
   g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,mat);m.layers.set(1);m.name='North path · '+name;
   m.receiveShadow=true;root.add(m);
   P=[];C=[];I=[];return m;
  }
  // Coordinates are [east,north,height]. Points on a cross section share
  // the local slope of the terrain.
  function beam(a,b,w,d,col){
   const points=p=>{
    const u=Math.hypot(b[1]-a[1],b[2]-a[2]),dn=(b[2]-a[2])*d/u,dy=(a[1]-b[1])*d/u;
    const corner=(i,j)=>[p[0]+i*w,p[1]+j*dn,p[2]+j*dy];
    return [corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)];
   };
   const low=points(a),high=points(b);
   for(let j=0;j<4;j++)facet(col,j===2?1:.82,low[j],high[j],high[(j+1)%4],low[(j+1)%4]);
   facet(col,1,...high);facet(col,.75,...low);
  }
  function taper(x,n,y,r,h,r2,col,count=6){
   const v=(a,k,top)=>[x+cos(a)*k,n+sin(a)*k,y+top];
   for(let j=0;j<count;j++){
    const a=2*PI*j/count,b=2*PI*(j+1)/count;
    facet(col,.88+.10*cos(a),v(a,r,0),v(b,r,0),v(b,r2,h),r2>0?v(a,r2,h):null);
    if(r2>0)facet(col,1.02,[x,n,y+h],v(a,r2,h),v(b,r2,h));
   }
  }
  // Weathered granite is built from two irregular rings. The base bites
  // into its terrain vertex or terrace, with a lichen-coloured upper facet.
  const granite=[0x8a7060,0xa08973,0x806a60,0x736457,0xa18e78];
  function rock(x,n,y,w,h,b=1){
   const col=granite[(random()*granite.length)|0];
   const crown=random()<.37?0x918957:col;
   const a=random()*PI,top=[x+w*.14,n-w*.09,y+h];
   const low=[],rim=[];
   for(let k=0;k<6;k++){
    const t=a+PI*k/3,dx=cos(t)*w*(.76+.28*random()),dn=sin(t)*w*b;
    low.push([x+dx,n+dn,y-h*.55]);
    rim.push([x+dx*.75,n+dn*.73,y+h*(.41+.44*random())]);
   }
   for(let k=0;k<6;k++){
    const j=(k+1)%6;
    facet(col,.63+.25*random(),low[k],low[j],rim[j],rim[k]);
    facet(crown,.94+.18*random(),rim[k],rim[j],top);
   }
  }
  function tuft(x,n,y,r,straw){
   const ink=straw?0x937342:0x324938,glint=straw?0xcaa65d:0x748155;
   const a=random()*PI;
   for(let j=0;j<7;j++){
    const t=a+j*2.4,u=cos(t)*r,v=sin(t)*r;
    const spread=.23+.61*random(),rise=r*(.42+random()*.75);
    const root=[x,n,y-.12*r],p=[x+u*.33-v*.12,n+v*.33+u*.12,y+rise*.55];
    const q=[x+u*.33+v*.12,n+v*.33-u*.12,y+rise*.55];
    facet(ink,.83,root,q,p);
    facet(glint,.68+.42*random(),p,q,[x+u*spread+r*.26,n+v*spread,y+rise]);
   }
  }
  // Layered sprays on sloping juniper limbs leave small openings between
  // successive tiers. Each group grows at a different pitch and height.
  function juniper(x,n,y,h){
   const tilt=(random()-.5)*.11,lean=random()*.13;
   beam([x,n,y-.19],[x+lean*h,n+tilt*h,y+h*.86],h*.029,h*.024,0x493327);
   const phase=random()*PI;
   const needle=[0x214237,0x315143,0x3e624b,0x517252];
   for(let j=0;j<21;j++){
    const u=j/21,t=j*2.4+phase,k=h*(.24+.64*u);
    const r=h*(.26-.155*u)*(.84+.46*random());
    const branch=(p,d,v)=>[x+lean*k+r*(p*cos(t)-d*sin(t)),n+tilt*k+r*(p*sin(t)+d*cos(t)),y+k+r*v];
    const c=needle[min(3,Math.floor(u*4))];
    const base=branch(0,0,-.1),tip=branch(.9,0,.67),ridge=branch(.48,0,.42);
    const l=branch(.62,-.46,-.22),d=branch(.70,.49,-.14);
    facet(c,.74,base,l,ridge);facet(c,.87,base,ridge,d);
    facet(c,1.05,ridge,l,tip);facet(c,1.13,ridge,tip,d);
    facet(c,.68,base,d,tip,l);
   }
  }
  const terrain=root.getObjectByName('Fluted rose granite of the headland')?.geometry.attributes.position;
  if(terrain){
   for(let j=0;j<terrain.count;j++){
    const x=terrain.getX(j),n=-terrain.getZ(j),y=terrain.getY(j);
    if(n<185||n>288||abs(x)<9.4||abs(x)>32||y< -18)continue;
    // Do not seed a second line of trees underneath the projecting masonry.
    const f=Math.floor((n-184)/8.4);
    const retained=f>1&&abs(x)<16.5+Math.floor(f/3)*3.7;
    if(retained&&y<-9+f*3.8-.25)continue;
    const weight=sin(n*.29+x*.23)+.55*cos(n*.61-x*.39);
    if(weight<-.6||random()>.22)continue;
    const w=.44+random()*1.33;
    rock(x,n,y,w,w*(.58+random()*.55),.78);
    if(weight>.1)tuft(x,n,y+w*.51,w*.7,random()<.58);
    if(weight>.54&&random()<.24&&abs(x)>12)juniper(x,n,y,2.9+random()*2.65);
   }
   finish('broken granite and alpine grasses');
  }
  for(let f=0;f<15;f++){
   const n=184+8.4*f,y=-9+f*3.8;
   for(const s of [-1,1]){
    // Side reveal below the real coping. Small gold-and-turquoise lozenges
    // mark the landings rather than adding another row of overhead flags.
    for(const [lo,hi,up,rise] of [[0,7,0,3.8],[7,8.4,3.8,0]]){
     const a=[s*5.543,n+lo,y+up+.815],b=[s*5.543,n+hi,y+up+rise+.815];
     const offset=(p,h)=>[p[0],p[1],p[2]+h];
     facet(0x815138,.86,a,b,offset(b,.12),offset(a,.12));
     facet(trim,.92,offset(a,.12),offset(b,.12),offset(b,.154),offset(a,.154));
    }
    const jewel=(r,at,col)=>{
     const v=(u,h)=>[s*at,n+7.68+r*u,y+4.34+r*h];
     facet(col,1,v(-1.7,0),v(0,.94),v(1.7,0),v(0,-.94));
    };
    jewel(.265,5.532,ink);jewel(.217,5.516,trim);jewel(.143,5.499,patina);
    if(f<2)continue;
    // The outer terrace is level for 8.4 m before the next wall rises.
    const level=y-.33;
    const x=s*(8.16+random()*1.9),q=n+1.3+random()*.8;
    rock(x,q,level,1.17,.56+random()*.46,.93);
    for(let k=0;k<5;k++){
     const u=s*(7.22+random()*3.44),v=n+.56+random()*1.35;
     rock(u,v,level,.16+.28*random(),.16+.24*random());
     tuft(u,v,level+.055,.38+random()*.64,random()<.46);
    }
    if((f+(s<0?1:0))%3!==0){
     juniper(x,q,level,3.1+random()*2.68);
     if(random()<.4)juniper(x+s*2.04,q+.9,level,2.23+random());
    }
    // Occasional low stacks of weathered flat stones on the outer shoulder.
    if((f+(s>0?2:0))%4===0){
     let by=level;
     for(let j=0;j<5;j++){
      const h=.29-j*.031;
      rock(s*(7.43+.065*random()),n+3.15,by,.55-j*.083,h,.74);
      by+=h*.74;
     }
    }
   }
   if(f===7||f===14)finish(f===7?'lower retaining gardens':'upper retaining gardens');
  }
  // Matched prayer standards on the two existing stone returns. Their silk
  // hangs over the parapet footprint, clear of the summit's landing pads.
  const cloth=[];
  for(const s of [-1,1]){
   const x=s*10.12,n=310,y=49.09;
   taper(x,n,y-.03,.37,.32,.28,ink,8);
   taper(x,n,y+.28,.287,.09,.245,trim,8);
   taper(x,n,y+.36,.18,.24,.137,umber,8);
   taper(x,n,y+.58,.102,4.78,.063,0x783925,8);
   taper(x,n,y+5.31,.16,.17,.1,trim,8);
   taper(x,n,y+5.47,.105,.23,0,trim,8);
   for(const h of [1.35,5.05]){
    const half=.64;
    for(let i=0;i<6;i++){
     const v=(j,d)=>[x+d*half,n+.053*cos(j*PI/3),y+h+.053*sin(j*PI/3)];
     facet(i%2?trim:0xb97835,1,v(i,-1),v(i,1),v(i+1,1),v(i+1,-1));
    }
   }
   cloth.push([x,n-.039,y+5.05]);
  }
  finish('Shöl court carved standards');
  // Subdivide fabric at the trim changes and along its folds. The top and
  // bottom rods remain fixed while the fabric breathes between them.
  for(const [x,n,y] of cloth){
   const colours=[0x284b80,0xede4c3,0xae3026,0x296752,0xd79c37];
   for(let i=0;i<24;i++){
    for(let j=0;j<10;j++){
     const pt=(a,b)=>[x+(b-5)*.109,n,y-a*3.7/24];
     const hem=i===0||i===23||j===0||j===9;
     const line=i===1||i===22||j===1||j===8;
     const jewel=abs(i-11.5)+abs(j-4.5)*1.54;
     const col=hem?colours[(Math.floor((i+j)/3))%5]:line?trim:
      jewel<1.65?trim:jewel<4.2?patina:i===5||i===18?0x97302b:0xe9d9ae;
     facet(col,.95+.05*cos(j*2.21),pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j));
    }
   }
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  if(fog)material.onBeforeCompile=fog;
  const silk=finish('brocade above the stair',material);
  silk.geometry.boundingSphere.radius+=.36;
  patch(silk,'brocade','uniform float roadTime;','',`
   {
    float u=clamp((54.14-position.y)/3.7,0.,1.);
    float w=sin(u*3.14159265);
    transformed.z+=w*(.17+.055*cos(position.x*16.+u*5.-roadTime*2.4)+.065*sin(roadTime*1.35+u*4.));
    transformed.x+=w*.055*sin(roadTime*1.82-3.7*u);
   }`,'');
  return {update(t,eye,view,player){
   if(view===7||view===8||min(eye.z,player?.z??0)<-60)time.value=t;
  }};
 }
 window.PalaceRoad={create};
})();

/* The island's northern approach. All distances match the original metre grid.
   The stair treads, flight path and avatar track share the same rise and landings. */
(function(){
 'use strict';
 const {min,max,sin,cos,abs,PI,pow}=Math;
 const sat=t=>min(1,max(t,0));
 const smooth=t=>sat(t)**2*(3-2*sat(t));
 function approach(T,parent){
  const root=new T.Group();root.name='Red Hill · pilgrimage road';parent.add(root);
  const nav=window.TempleNavigation, path=nav.pilgrimageProfile;
  let seed=530881;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const make=()=>({p:[],c:[],i:[],uv:[]}),rock=make(),slabs=make(),wood=make(),silk=make(),metal=make(),lamps=make();
  const c=new T.Color();
  function vertex(b,x,y,z,h,k,u,v){
   b.p.push(x,y,z);c.set(h).multiplyScalar(k);b.c.push(c.r,c.g,c.b);b.uv.push(u,v);
  }
  function face(b,a,e,f,g,h,k=1,uv=null){
   let i=b.p.length/3;
   // Project side walls on their actual plane. On an east/west wall
   // projecting on X collapses every course into a single diagonal stripe.
   const side=!uv&&a[0]===e[0]&&a[0]===f[0]&&a[0]===g[0];
   for(const [j,p] of [a,e,f,g].entries())vertex(b,...p,h,k,uv?uv[j][0]:(side?p[2]:p[0])*.38,uv?uv[j][1]:(side?p[1]:p[2]+p[1])*.38);
   b.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  function box(b,x,y,z,w,h,d,col){
   const l=x-w/2,r=x+w/2,F=z+d/2,B=z-d/2,t=y+h;
   face(b,[l,y,F],[r,y,F],[r,t,F],[l,t,F],col,.86);
   face(b,[r,y,B],[l,y,B],[l,t,B],[r,t,B],col,.74);
   face(b,[r,y,F],[r,y,B],[r,t,B],[r,t,F],col,.76);
   face(b,[l,y,B],[l,y,F],[l,t,F],[l,t,B],col,.86);
   face(b,[l,t,F],[r,t,F],[r,t,B],[l,t,B],col);
   if(b!==slabs)face(b,[r,y,F],[l,y,F],[l,y,B],[r,y,B],col,.65);
  }
  const limestone=0xece2d1,teak=0x6a231a,ochre=0xdb9632,slate=0x535359;
  function light(x,y,z,scale=1){
   for(const [w,a,h,col,b] of [[.73,0,.27,slate,wood],[.57,.27,.86,limestone,wood],[.7,1.13,.14,teak,wood],[.42,1.27,.55,0xffb647,lamps],[.66,1.82,.12,slate,wood],[.43,1.94,.09,ochre,metal],[.15,2.03,.21,ochre,metal]]){
    box(b,x,y+a*scale,z,w*scale,h*scale,w*scale,col);
   }
   for(let a of [-1,1])for(let d of [-1,1])box(wood,x+a*.215*scale,y+1.26*scale,z+d*.215*scale,.047*scale,.57*scale,.047*scale,teak);
  }
  // A triangulated, fluted rocky headland. Constrain the mesh at the stair
  // sides so no random vertex can grow through a tread or the main court.
  function height(x,n){
   const dx=abs(x),ridge=x+5*sin(.071*n)+2*sin(n*.141);
   const r=Math.hypot(ridge/174,(n-332)/159);
   const wave=sin(.14*x+.045*n)+.61*sin(.3*x-.09*n)+.35*sin(x*.7+.23*n);
   const folds=(.55+.45*sin(.065*x+.02*n))*10+abs(wave)*3.4+rand()*1.2;
   const ramp=-9+57*sat((n-184)/126);
   const mound=-28+(75+folds)*smooth((1.1-r)*1.31)+wave*3.3;
   const side=smooth((dx-7)/28);
   const core=max(mound,ramp-1.72-(1-smooth((n-170)/14))*24);
   let y=min(ramp-1.8+side*(4+folds*.78),core);
   y+=(mound-y)*smooth((dx-47)/82);
   y+=(max(17,mound)-y)*smooth((n-358)/30);
   if(n>312&&n<386&&dx<106)y=max(y,3+13*smooth((n-312)/7));
   if(n>=185&&n<=310&&dx<=8)y=min(y,ramp-1.74);
   y+=(-32-y)*max(smooth((dx-125)/51),smooth((n-410)/52),smooth((187-n)/6));
   // Grade the entire plinth, including a margin wider than a terrain cell.
   y-=(12+3*smooth((dx-35)/35))*smooth((dx-7)/25)*smooth((n-215)/85)*(1-smooth((n-350)/50));
   if(n>302&&n<365&&dx<30)y=min(y,46.35);
   const raw=y-(max(0,y+34)*smooth((n-287)/45));
   // Tuck a rock shoulder under the high end of the stair and apron.
   // Stay beneath every tread and fade out inside the existing hill.
   const foot=ramp-4.25-max(0,dx-6)*.63-abs(wave)*1.35;
   const blend=smooth((n-267)/29)*(1-smooth((n-326)/13))*(1-smooth((dx-27)/24));
   const shoulder=raw+max(0,foot-raw)*blend;
   // Allow for the length of an entire flat bay and one mesh cell. Rocks
   // may meet the outer flank, but must never break up the terrace caps.
   const inset=smooth((n-191)/7)*(1-smooth((n-310)/12))*(1-smooth((dx-26)/10));
   return shoulder-max(0,shoulder-(ramp-5.65))*inset;
  }
  const nx=133,nz=105;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const x=(i-66)*2.76+(rand()-.5)*1.81,n=170+j*2.85+(rand()-.5)*1.7,y=height(x,n);
   const k=(1+.15*sin(.46*x+n*.09)+.1*sin(n*.35+x*.82)+.05*rand())*(.72+.28*smooth((y+22)/26));
   const col=y<-17?0x605758:y>25&&rand()<.15?0x9e887a:rand()<.38?0x7d5f54:0x836858;
   vertex(rock,x,y,-n,col,k,(x+.5*y)/16,(n+y)/13);
   if(i&&j){const a=j*nx+i;rock.i.push(a-nx-1,a-nx,a,a-nx-1,a,a-1);}
  }
  function strip(b,lo,hi,w,y0,y1,x0,x1,h,col){
   const a=x0-w,d=x0+w,e=x1+w,f=x1-w;
   face(b,[a,y0,-lo],[d,y0,-lo],[e,y1,-hi],[f,y1,-hi],col);
   face(b,[a,y0-h,-lo],[d,y0-h,-lo],[d,y0,-lo],[a,y0,-lo],col,.7);
   face(b,[d,y0-h,-lo],[e,y1-h,-hi],[e,y1,-hi],[d,y0,-lo],col,.7);
   face(b,[f,y1-h,-hi],[a,y0-h,-lo],[a,y0,-lo],[f,y1,-hi],col,.88);
  }
  // Cividale-inspired two-span bridge fitted to the strait.
  const masonry=make();
  {
   let old=3761;
   const jitter=()=>((old=Math.imul(1664525,old)+1013904223>>>0)/4294967296);
   const grey=[0x9a8e7b,0x9a9384,0xb0a18a,0xbbad93,0x958878,0x968f80,0xae9f8e,0x827e74,0xc2b39b];
   const lightStone=[0xcaba9d,0xd7c5a7,0xb8a88f,0xd9c7aa,0xc0b198,0xafa695];
   const pick=palette=>palette[Math.floor(jitter()*palette.length)];
   // n is distance north. The centreline drifts east by four metres.
   const cx=n=>-4+(n-148)/9;
   const deck=(n,u=0)=>nav.templeGroundHeight(cx(n)+u,-n)+.006;
   const P=(u,n,h)=>[cx(n)+u,h,-n];
   const p=(u,n,dy=0)=>P(u,n,deck(n,u)+dy);
   function quad(a,b,c,d,color,light=1){
    const uv=[a,b,c,d].map(q=>[(q[0]-q[2])*.31,(q[1]-.32*q[0]-.11*q[2])*.37]);
    face(masonry,a,b,c,d,color,light,uv);
   }
   const H=3.48,seam=0x565149;
   // Bridge surface and the inner and outer faces of its parapets. Every
   // paving corner is sampled from the same floor as the networked avatar.
   for(let i=0;i<90;i++){
    const a=148+i*.4,b=148+(i+1)*.4;
    const panel=(u,v,y,col,k,l=a,r=b)=>quad(p(u,l,y),p(v,l,y),p(v,r,y),p(u,r,y),col,k);
    for(let j=0;j<8;j++)panel(-3.12+j*.78,-3.12+(j+1)*.78,-.009,seam,.88);
    let x=-3.08;
    while(x<3.075){
     let next=Math.min(3.08,x+.4+jitter()*.56);
     if(next>2.85)next=3.08;
     const k=.83+.15*Math.cos(x*.7)+.12*jitter();
     // The stone gutters own the edge strips. Do not overlay them on
     // paving at a 2 mm offset, which shimmers at grazing view angles.
     const l=max(-2.632,x+.008),r=min(2.632,next-.008),tone=pick(grey);
     if(r>l)panel(l,r,0,tone,k,a+.009,b-.009);
     x=next;
    }
    for(const side of [-1,1]){
     const u=3.085*side,w=3.48*side;
     for(const [l,r,h,col,k] of [[2.64,2.81,.002,0x7c7160,1],[2.82,3.09,.004,0x95866d,.96]])
      panel(l*side,r*side,h,col,k);
     for(const f of [u,w]){
      quad(p(f,a,-.24),p(f,b,-.24),p(f,b,.91),p(f,a,.91),seam,.95);
      for(let j=0;j<3;j++){
       const h=j*.296-.002,du=f+(f===u?-1:1)*side*.012;
       const mid=(i+j)%2,cut=mid?.54:1;
       for(const [lo,hi] of mid?[[a+.006,a+cut*.4-.006],[a+cut*.4+.006,b-.006]]:[[a+.005,b-.005]]){
        quad(p(du,lo,h),p(du,hi,h),p(du,hi,h+.278),p(du,lo,h+.278),pick(grey),.69+j*.11);
       }
      }
     }
     const cap=(v,h,l,r,hh,col)=>{
      quad(p(v,l,h),p(v,r,h),p(v,r,hh),p(v,l,hh),col,.88);
     };
     const u1=3.035*side,w1=3.54*side;
     const col=lightStone[(Math.floor(i/2)*13)%lightStone.length],q=a+(i%2?0:.007),e=b-(i%2?.007:0);
     panel(u1,w1,.9,0x63584c,.9);
     panel(u1,w1,1.043,col,1,q,e);
     for(const dx of [u1,w1])cap(dx,.89,q,e,1.043,col);
     for(const end of [q,e])if(end!==a&&end!==b)
      quad(p(u1,end,.89),p(w1,end,.89),p(w1,end,1.043),p(u1,end,1.043),col,.77);
     const edge=side*3.52;
     cap(edge,-.27,a,b,-.103,0x88765e);
     panel(w,edge,-.103,0xb4a48b,.92);
     for(const end of i===0?[a]:i===89?[b]:[])
      quad(p(u,end,-.23),p(w,end,-.23),p(w,end,.9),p(u,end,.9),0x988673);
    }
   }
   // Both spring lines are level. Neither vault changes the road profile.
   const arches=[[157.25,6.85,-18.36,.56,37],[174.1,7.6,-18.36,.61,41]];
   const bed=-27.75;
   for(const [m,r,h,t,count]of arches){
    const ring=(w,a,k)=>P(w,m-k*Math.cos(a),h+k*Math.sin(a));
    const theta=j=>PI*j/count;
    for(let j=0;j<count;j++){
     const a=theta(j),b=theta(j+1);
     // Staggered intrados blocks under the arch, shaded towards the centre.
     for(let k=0;k<8;k++){
      const u=H*(k/4-1),v=H*((k+1)/4-1);
      quad(ring(u,a,r),ring(v,a,r),ring(v,b,r),ring(u,b,r),pick(grey),.39+.22*Math.abs(k-3.5)/3.5);
     }
     for(const s of [-1,1]){
      const q=s*H,A=m-r*cos(a),B=m-r*cos(b);
      quad(ring(q,a,r),ring(q,b,r),p(q,B,-.17),p(q,A,-.17),seam,.94);
      // Each voussoir has its own face, exposed bevel and darker soffit.
      const key=j===(count-1)/2,R=r+t*(key?1.31:1),w=q+s*(key?.19:.103);
      const gap=.010/r,l=a+(j?gap:0),e=b-(j===count-1?0:gap);
      const col=key?0xdbc497:pick(lightStone);
      quad(ring(w,l,r),ring(w,e,r),ring(w,e,R),ring(w,l,R),col,1.04);
      for(const angle of [l,e])quad(ring(q,angle,r),ring(w,angle,r),ring(w,angle,R),ring(q,angle,R),col,.63);
      for(const off of [r,R])quad(ring(q,l,off),ring(w,l,off),ring(w,e,off),ring(q,e,off),col,off===r?.46:.88);
     }
    }
    for(const side of [-1,1]){
     const n=m+side*r;
     // Recessed mortar behind staggered courses at the springing.
     // The finished stones stop at the exact aperture, even at high water.
     const back=n+side*.022;
     quad(P(-H,back,bed),P(H,back,bed),P(H,back,h),P(-H,back,h),0x423e36);
     for(let row=0;h-row*.376>max(bed,-23.45);row++){
      const top=h-row*.376,low=top-.36;
      const shade=.60+.40*smooth((top+22.8)/1.45);
      for(let j=0;j<10;j++){
       const a=max(-H,-H+(j-(row%2)*.5)*.79),b=min(H,-H+(j+1-(row%2)*.5)*.79);
       if(b-a<.025)continue;
       const stone=grey[(row*7+j*5+count)%grey.length];
       const light=.41+.32*abs(a+b)/(2*H),dry=shade*light;
       const damp=top< -22.29&&((j+row+count)%4!==0);
       quad(P(a+.009,n,low),P(b-.009,n,low),P(b-.009,n,top-.004),P(a+.009,n,top-.004),damp?0x727360:stone,dry);
      }
     }
     for(const dir of [-1,1]){
      const w=dir*(H+.103);
      for(let top=h;top>bed;top-=.376){
       const n1=n+side*t;
       quad(P(w,n,top-.363),P(w,n1,top-.363),P(w,n1,top),P(w,n,top),pick(lightStone),.88);
       quad(P(w,n,top-.37),P(dir*H,n,top-.37),P(dir*H,n,top),P(w,n,top),0x665f53);
      }
     }
    }
   }
   const piers=[[148,150.4],[164.1,166.5],[181.7,184]];
   for(const [lo,hi]of piers){
    for(const side of [-1,1]){
     const w=side*H;
     quad(P(w,lo,bed),P(w,hi,bed),p(w,hi,-.18),p(w,lo,-.18),seam);
     if(lo>148&&hi<184){
      // Tapered triangular cutwater, stepped flashing and projecting cap.
      const m=(hi+lo)*.5,H0=-17.85;
      for(let y=bed;y<H0;y+=.34){
       const top=min(H0,y+.33),outer=side*(H+.83-.034*(y-bed));
       for(const q of [lo+.01,hi-.01])quad(P(w,q,y),P(outer,m,y),P(outer,m,top),P(w,q,top),pick(grey),.84);
      }
      const last=side*(H+.86-.034*(H0-bed));
      quad(P(w,lo,H0),P(last,m,H0),P(w,hi,H0),P(w,m,H0+.63),0xb8a788);
      for(const q of [lo,hi])quad(P(w,q,H0),P(last,m,H0),P(w,m,H0+.63),P(w,q,H0),0x9f917b);
     }
    }
   }
   // Bedrock beneath the cutwater. Separate irregular weathering bands
   // widen below water and step back under the centre pier.
   const rockTone=[0x6f695f,0x878276,0x9a9282,0x9f9988,0xaca491,0x766f63];
   const outline=Array.from({length:22},(_,j)=>{
    const a=(j+.31*jitter())*2*PI/22;
    return [Math.cos(a)*(5.7+.42*jitter()),Math.sin(a)*(2.22+.5*jitter()),jitter()];
   });
   let prev;
   for(const [scale,y,k] of [[1.19,-24,.56],[1.08,-22.64,.64],[1.06,-22.23,.71],[.96,-21.03,.91],[.88,-20.59,.99],[.68,-20.13,1],[.43,-19.88,1.06]]){
    const ring=outline.map(([u,n,q])=>P(u*scale+.16*jitter(),165.3+n*scale+.15*jitter(),y+.23*q+.12*jitter()));
    if(prev)for(let i=0;i<ring.length;i++){
     const j=(i+1)%ring.length;
     quad(prev[i],prev[j],ring[j],ring[i],pick(rockTone),k);
    }
    prev=ring;
   }
   const cap=P(0,165.3,-19.7);
   for(let j=0;j<prev.length;j++)quad(prev[j],prev[(j+1)%prev.length],cap,cap,0xaea38c);
   for(const a of [148,184])quad(P(-H,a,bed),P(H,a,bed),p(H,a,-.018),p(-H,a,-.018),0x867666);
   // Split the spandrels into hand-sized ashlar. Trim courses around the
   // voussoirs and against the level deck, keeping the openings clear.
   const lower=n=>{
    for(const [m,r,h,t]of arches){
     const d=Math.abs(n-m);
     if(d<=r+t*.82)return h+Math.sqrt(Math.max(0,(r+.82*t)**2-d*d));
    }return bed;
   };
   for(const dir of [-1,1]){
    for(let j=0;j<51;j++){
     const lo=-23.5+j*.34;
     let n=148;
     while(n<183.999){
      const next=min(184,n+.36+.53*jitter()),u=dir*(H+.012+.013*jitter());
      const col=pick(grey),damp=.63+.37*smooth((lo+22.8)/2.1);
      const end=next-.011,begin=n+.011;
      const kn=[begin,(begin+end)/2,end];
      for(const [m,r,h,t]of arches)for(const e of [m-r-.82*t,m+r+.82*t])if(e>begin&&e<end)kn.push(e);
      kn.sort((a,b)=>a-b);
      for(let i=1;i<kn.length;i++){
       const a=kn[i-1],b=kn[i],A=min(lo+.324,deck(a,u)-.24),B=min(lo+.324,deck(b,u)-.24);
       const ca=max(lo,lower(a+1e-6)),cb=max(lo,lower(b-1e-6));
       if((ca>=A&&cb>=B)||b<=a)continue;
       quad(P(u,a,min(ca,A)),P(u,b,min(cb,B)),P(u,b,B),P(u,a,A),col,damp);
      }
      n=next;
     }
    }
   }
  }
  // 15 flights, each 20 risers (190 mm), tread 350 mm, landing 1400 mm.
  const cloth=[0x2857ae,0xece7d9,0xbc3223,0x238059,0xe8ae34];
  function banners(n,y){
   const w=6.45;
   for(const s of [-1,1]){
    box(wood,s*w,y-1.3,-n,.127,8.55,.127,teak);
    box(metal,s*w,y+7.25,-n,.2,.29,.2,ochre);
   }
   const count=32;
   const line=i=>[-w+2*w*i/count,y+7.07-1.37*sin(i*PI/count),-n+.26*sin(i*PI/count)];
   for(let i=0;i<count;i++){
    const a=line(i),d=line(i+1),h=.48+rand()*.18,f=.09+.2*rand(),col=cloth[i%5];
    face(wood,a,d,[d[0],d[1]+.027,d[2]],[a[0],a[1]+.027,a[2]],slate);
    face(silk,[a[0]+.06,a[1]-h,a[2]+f],[d[0]+.035,d[1]-h+.043,d[2]+f+.055],d,[a[0]+.024,a[1],a[2]],col,1,[[0,0],[1,0],[1,1],[0,1]]);
   }
  }
  // All visible masonry continues into bedrock, even where the two
  // hillside meshes meet. The apron and final landing share the n=310 edge.
  const footing=-35;
  function stairSpine(a,d,b,c1){
   const w=6.5,u=b-.21,v=c1-.21;
   face(slabs,[-w,u,-a],[w,u,-a],[w,v,-d],[-w,v,-d],0x847466);
   if(a===184)face(slabs,[-w,footing,-a],[w,footing,-a],[w,u,-a],[-w,u,-a],0x948474,.8);
   face(slabs,[w,footing,-a],[w,footing,-d],[w,v,-d],[w,u,-a],0xa89b8a,.83);
   face(slabs,[-w,footing,-d],[-w,footing,-a],[-w,u,-a],[-w,v,-d],0xa89b8a,.94);
  }
  function buttress(s,f,n,y){
   // One tread group per terrace. Adjacent wall bays meet edge to edge.
   const outside=i=>i<2?6.5:12.3+.8*i;
   const last=outside(f-1),edge=outside(f),back=n+8.4;
   const cap=y-.33;
   const point=(x,h,k)=>[s*x,h,-k];
   function band(b,low,high,col,l=6.5){
    const front=[point(l,low,n),point(edge,low,n),point(edge,high,n),point(l,high,n)];
    const side=[point(edge,low,n),point(edge,low,back),point(edge,high,back),point(edge,high,n)];
    face(b,...(s>0?front:front.reverse()),col,.92);
    face(b,...(s>0?side:side.reverse()),col,s>0?.8:.88);
   }
   // Narrow forward return below the previous course. No internal end
   // quads sharing a face with the next bay or the central spine.
   const base=cap-3.8;
   const corners=[point(last,footing,n),point(edge,footing,n),point(edge,base,n),point(last,base,n)];
   face(slabs,...(s>0?corners:corners.reverse()),0x9d8876,.85);
   const outer=[point(edge,footing,n),point(edge,footing,back),point(edge,base,back),point(edge,base,n)];
   face(slabs,...(s>0?outer:outer.reverse()),0x9d8876,s>0?.79:.88);
   band(slabs,base,base+.34,0xb29b81);
   band(slabs,base+.34,cap-.53,f%2?0xe5d5bd:0xe6dbc8);
   band(wood,cap-.53,cap-.42,0x572b22);
   band(wood,cap-.42,cap-.19,0x893126);
   band(slabs,cap-.19,cap,0xbca58d);
   const lid=[point(6.5,cap,n),point(edge,cap,n),point(edge,cap,back),point(6.5,cap,back)];
   face(slabs,...(s>0?lid:lid.reverse()),0xc5b298);
  }
  for(let f=0;f<15;f++){
   let n=184+f*8.4,y=-9+3.8*f;
   for(let i=0;i<20;i++){
    const h=y+(i+1)*.19,a=n+i*.35;
    strip(slabs,a,a+.35,6,h,h,0,0,.215,[0xddd0bd,0xd8cbb7,0xcec3b1,0xe3d6bf][(rand()*4)|0]);
    // Shaded reveal under the projecting nosing.
    face(wood,[-6,h-.05,-a+.001],[6,h-.05,-a+.001],[6,h-.025,-a+.001],[-6,h-.025,-a+.001],0x766559);
   }
   // Flush paving picks out the level rest between flights. The seams
   // are in the paving, so there is no coplanar decal or raised collider.
   for(const [a,d,c] of [[7,7.12,0xbca482],[7.12,8.28,limestone],[8.28,8.4,0xbca482]])
    strip(slabs,n+a,n+d,6,y+3.8,y+3.8,0,0,.52,c);
   for(const s of [-1,1]){
    const x=s*6.03;
    for(const [a,d,b,c1] of [[n,n+7,y,y+3.8],[n+7,n+8.4,y+3.8,y+3.8]]){
     if(s===1)stairSpine(a,d,b,c1);
     strip(slabs,a,d,.48,b+1.04,c1+1.04,x,x,1.38,limestone);
     strip(wood,a,d,.53,b+1.17,c1+1.17,x,x,.14,teak);
     strip(metal,a,d,.53,b+1.19,c1+1.19,x,x,.035,ochre);
    }
    light(x,y+4.91,-n-7.65,.9);
    if(f>1)buttress(s,f,n,y);
   }
   if(f%4===0)banners(n+.1,y);
  }
  // Full-size landing apron, decorative floor joints, raised retaining walls.
  box(slabs,0,footing,-317.85,47,47.95-footing,15.7,limestone);
  // Four of the five crane pads lie on joints. Fit the grout flush to
  // the paving rather than exposing the bed 5 cm below the walking plane.
  // Neighbouring rectangles share edges, never overlapping top faces.
  const halfTileX=1.983/2,halfTileZ=1.982/2;
  function grout(l,r,s,n){
   face(slabs,[l,48,-s],[r,48,-s],[r,48,-n],[l,48,-n],0xb5a68f);
  }
  for(let i=-11;i<=11;i++)for(let j=0;j<8;j++){
   const mid=abs(i)<=2,x=i*2,n=311+j*2;
   const l=x-halfTileX,r=x+halfTileX,s=n-halfTileZ,b=n+halfTileZ;
   box(slabs,x,47.934,-n,2*halfTileX,.066,2*halfTileZ,mid?0xe0c8a7:rand()<.5?0xd7c7b0:0xd3c2aa);
   if(i<11)grout(r,x+2-halfTileX,s,b);
   if(j<7)grout(l,i<11?x+2-halfTileX:r,b,n+2-halfTileZ);
  }
  for(let s of [-1,1]){
   box(wood,s*5,48,-317.65,.135,.009,15.3,teak);
   box(metal,s*4.84,48,-317.65,.058,.01,15.3,ochre);
   box(slabs,s*23,47.95,-318,1,1.1,16,limestone);
   box(wood,s*23,49.05,-318,1.14,.18,16,teak);
   box(slabs,s*14.75,47.95,-310,16.7,1,.78,limestone);
   box(wood,s*14.75,48.93,-310,16.7,.16,.92,teak);
   for(const x of [6.7,14.7,23])light(s*x,49.08,-310,.87);
   for(const z of [-318,-325])light(s*23,49.22,z);
  }
  // Edge of the old landing, new south wall and paved court inside it.
  box(slabs,0,47.44,-326.44,46,.533,1.56,limestone);
  box(slabs,-1.5,47.39,-375.55,24,.55,58.7,0xb29e84);
  box(slabs,-4,47.805,-405.95,4.6,.19,1.65,limestone);
  // Pick out both open routes around the screen and the side doors.
  // The edge stones replace portions of each course rather than layering
  // a stripe on a coplanar surface. The tiles meet the room sills with a 21 mm rise.
  for(const sign of [-1,1])for(const {a,b,l,r,L,R,y} of path.sholForks||[]){
   const point=(u,n,h=y)=>[sign*u,h,-n];
   const ribbons=r-l>3?2:1;
   for(let j=0;j<ribbons;j++){
    const start=a+(b-a)*j/ribbons,end=a+(b-a)*(j+1)/ribbons;
    const count=Math.ceil((r-l)/1.63),border=.143/(r-l);
    let s=l,t=L;
    for(const v of [border,...Array.from({length:count-1},(_,i)=>(i+1)/count),1-border,1]){
     const u=l+(r-l)*v,w=L+(R-L)*v;
     const edge=v===border||v===1;
     const tile=[point(s,start),point(u,start),point(w,end),point(t,end)];
     face(slabs,...(sign===1?tile:tile.reverse()),edge?0x9d7c52:0xc4b298,.946+.043*cos(u*5.1+start*6.3));
     s=u;t=w;
    }
   }
   const close=(n,x,X)=>face(slabs,point(x,n),point(X,n),point(X,n,47.89),point(x,n,47.89),0x92795e);
   if(a===346.28)close(a,l,r);
   if(a===347.25){close(a,l,9.19);close(b,4.78,R);}
   if(b===363.25)close(b,L,R);
   for(const [x,X] of [[l,L],[r,R]])
    face(slabs,point(x,a),point(X,b),point(X,b,47.89),point(x,a,47.89),0x92795e);
  }
  // Small groves follow the actual terrain vertices. Stay out of the
  // arched flight approach and taper away before reaching the walled court.
  function juniper(x,y,z,h){
   const r=h*.22,rot=rand()*PI/3;
   box(wood,x,y-1.25,z,h*.085,h*.57+1.25,h*.085,0x463629);
   for(let tier=0;tier<3;tier++){
    const level=y+h*(.2+.19*tier),crown=level+h*(.45-tier*.007);
    const col=[0x233f36,0x2d5040,0x3a5d4a][tier],radius=r*(1.14-.235*tier);
    const start=rot+.54*tier;
    const q=i=>[x+radius*cos(start+i*PI/3),level,z+radius*sin(start+i*PI/3)];
    for(let i=0;i<6;i++){
     const k=wood.p.length/3;
     for(const p of [q(i+1),q(i),[x,crown,z]])vertex(wood,...p,col,.83+.28*rand(),0,0);
     wood.i.push(k,k+1,k+2);
    }
   }
  }
  for(let i=0;i<rock.p.length;i+=3){
   const x=rock.p[i],y=rock.p[i+1],z=rock.p[i+2];
   if(z>-208||z< -307||abs(x)<34||abs(x)>120||y< -13||y>40)continue;
   const cluster=sin(.091*x+.052*z)+.55*sin(.15*x-.121*z)+.4*cos(.39*x);
   if(cluster>.12&&rand()<.255)juniper(x,y-.4,z,2.4+rand()*4.8);
  }
  function bake(data,mat,name){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
   geo.setIndex(data.i);geo.computeVertexNormals();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.layers.set(1);mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  const common={vertexColors:true,side:T.DoubleSide};
  const span=bake(masonry,new T.MeshStandardMaterial({...common,roughness:.91}),'Cividale · masonry bridge');
  span.castShadow=true;
  const hill=bake(rock,new T.MeshStandardMaterial({...common,roughness:1,flatShading:true}),'Fluted rose granite of the headland');
  const floor=bake(slabs,new T.MeshStandardMaterial({...common,roughness:.95}),'Stone stairs and terraces');
  bake(wood,new T.MeshLambertMaterial(common),'Cedar balustrade');
  bake(metal,new T.MeshStandardMaterial({...common,metalness:.32,roughness:.37}),'Brass caps');
  bake(lamps,new T.MeshBasicMaterial({...common,toneMapped:false}),'Pilgrimage lamps');
  const flags=bake(silk,new T.MeshLambertMaterial(common),'Woven flags');
  if(window.TempleAssets?.texture)window.TempleAssets.texture(T,'assets/entrance-step-paving.jpg').then(tex=>{
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
   for(const m of [floor.material,hill.material,span.material]){
    if(m===floor.material){m.map=tex;m.color.setScalar(3.1);}
    m.bumpMap=tex;m.bumpScale=m===floor.material?.024:.085;m.needsUpdate=true;
   }
  }).catch(()=>{});
  return root;
 }
 // Share the island's origin. The uploaded temple has a 3.2 m art offset
 // which would incorrectly raise the summit, bridge and courtyard together.
 function create(T,world){
  const root=new T.Group();root.name='North passage · snow mountain';world.scene.add(root);
  const peaks=window.SnowPeaks.create(T,root,world);
  const trail=approach(T,root);
  // Keep the island's distant range behind Red Hill, clear of its north face.
  peaks.position.set(0,0,-585);peaks.scale.set(1.83,1.57,1);
  const palace=window.RedHill.create(T,root,distant);
  // Preserve existing sea mist next to the player. Give distant architecture
  // its own aerial perspective, retaining time of day and storm transitions.
  function distant(shader){
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
     T.ShaderChunk.fog_fragment.replace(/\bvFogDepth\b/g,'(vFogDepth * 0.42)'));
  }
  trail.traverse(o=>{if(o.isMesh)o.material.onBeforeCompile=distant;});
  const cameraObstacles=[];
  function wall(x,y,z,hx,hy,hz){cameraObstacles.push({x,y,z,hx,hy,hz});}
  for(const side of [-1,1]){
   wall(23*side,48.6,-318,.5,.66,8);
   wall(14.7*side,48.55,-310,8.35,.55,.42);
   if(!window.SholRooms)wall(10.24*side,50.25,-336,7.24,2.25,10.4);
  }
  wall(0,53.3,-336,window.SholRooms?3.07:17.5,.84,10.4);
  wall(0,49.67,-356,3.47,1.89,.65);
  window.PalaceCourt?.create(T,root,cameraObstacles);
  const roof=window.RoofStairs?.create(T,root,cameraObstacles);
  const ridge=window.RidgeLinks?.create(T,root,cameraObstacles);
  const lake=window.Lukhang?.create(T,root,cameraObstacles);
  const gates=window.PalaceGates?.create(T,root,palace.state);
  const cellar=window.PalaceCellars?.create(T,root,gates);
  const road=window.PalaceRoad?.create(T,root);
  const cityWalls=[];
  const plaza=window.PalacePlaza?.create(T,root,cityWalls);
  // The four curtain walls originally extended through the corner towers.
  // Their solid camera boxes must stop at each room's own masonry, just
  // like the rendered PTL cutouts. Preserve both returns outside a tower.
  const towers=window.SholRooms?window.TempleNavigation.sholRooms.rooms.filter(a=>a.id>=19&&a.id<=21):[];
  for(const o of cityWalls){
   const along=o.hx>o.hz;
   let spans=[[along?o.x-o.hx:-o.z-o.hz,along?o.x+o.hx:-o.z+o.hz]];
   for(const {l,r,f,b} of towers){
    if(along?(-o.z-o.hz<f||-o.z+o.hz>b):(o.x-o.hx<l||o.x+o.hx>r))continue;
    const a=along?l:f,c=along?r:b;
    spans=spans.flatMap(([u,v])=>v<=a||u>=c?[[u,v]]:[[u,a],[c,v]].filter(([x,y])=>y>x));
   }
   for(const [u,v] of spans){
    const center=(u+v)/2,half=(v-u)/2;
    wall(along?center:o.x,o.y,along?o.z:-center,along?half:o.hx,o.hy,along?o.hz:half);
   }
  }
  const shol=window.SholRooms?.create(T,root,cameraObstacles);
  const walk=window.PalaceWalk?.create(T,root,cameraObstacles,palace.state);
  function blocks(x,z){
   return z< -310&&(palace.blocks(x,z)||walk?.blocks(x,z)||shol?.blocks(x,z)||gates?.blocks(x,z));
  }
  function update(t,eye,view,player,remotes){
   const peers=remotes&&player?.z<-300?[...remotes]:[];
   palace.update(t,eye,view,player,peers);
   shol?.update(t,eye,view,player,peers);
   roof?.update(t,eye,view,player);
   ridge?.update(t,eye,view,player);
   gates?.update(t,eye,view,player,peers);
   cellar?.update(t,eye,view,player);
   lake?.update(t,eye,view,player,peers);
   road?.update(t,eye,view,player);
   walk?.update(t,eye,view,player,peers);
   peaks.visible=!(eye.z< -326&&eye.z> -346&&abs(eye.x)<2.9&&eye.y>48&&eye.y<52.2);
  }
  let exteriorPreview=false,hiddenPreviewChildren=null;
   function preview(enable,t,eye,player){
    if(enable){
     if(!exteriorPreview){hiddenPreviewChildren=new Map(root.children.filter(o=>o!==palace.group).map(o=>[o,o.visible]));for(const o of hiddenPreviewChildren.keys())o.visible=false;exteriorPreview=true;}
     root.visible=true;palace.group.visible=true;
     palace.update(t,eye,0,player,[],true);
    }else if(exteriorPreview){
     for(const [o,v] of hiddenPreviewChildren)o.visible=v;hiddenPreviewChildren=null;exteriorPreview=false;
    }
   }
   return {root,cameraObstacles,update,preview,blocks,walk,shol,gates,protect(eye,end){palace.protect(eye,end);plaza?.protect(eye,end);walk?.protect(eye,end);gates?.protect(eye,end);},state:palace.state};
 }
 window.TempleMountain={approach,create};
})();

 const mountain=window.TempleMountain.create(T,{scene,lights:[]});
 mountain.root.visible=false;
 const stand=(x,z)=>z<=-310&&pilgrimageStand(x,z)&&!mountain.blocks(x,z);
 return {mountain,walk:mountain.walk,layout:palaceLayout,stand,height};
}
