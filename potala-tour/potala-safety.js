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
