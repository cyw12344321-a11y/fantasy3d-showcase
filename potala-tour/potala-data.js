/* Decoder for the PTL1 static Blender scene format. Pass uncompressed bytes.
   Returned positions and normals are Three.js right-handed, Y-up, metres.
   Colors are linear RGB with subtle occlusion and emissive highlights. */
(function(global) {
  'use strict';
  function parse(input) {
    const bytes = ArrayBuffer.isView(input)
      ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
      : new Uint8Array(input);
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const fail = () => { throw new Error('Invalid or incomplete PTL1 geometry'); };
    if (bytes.length < 8 || data.getUint32(0, false) !== 0x50544c31) fail();
    let start = 8 + data.getUint32(4, true);
    if (start > bytes.length) fail();
    const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(8,start)));
    const count = meta.meshes.reduce((n,m) => n + m.triangles, 0);
    if (count < 1 || count > 4e6 || !Number.isInteger(count)) fail();
    const positions = new Float32Array(count*9);
    const normals = new Float32Array(count*9);
    const colors = new Float32Array(count*9);
    const groups = [];
    let face = 0;
    for (const m of meta.meshes) {
      const n = m.vertices, t = m.triangles;
      const idxStart = start + 6*n, tagStart = idxStart + m.indexBytes, end = tagStart + 2*t;
      if (n<1 || t<1 || end>bytes.length || !Number.isSafeInteger(end)) fail();
      const v = new Float32Array(3*n), sums = new Float32Array(3*n);
      const idx = new Uint32Array(t*3);
      for (let axis=0;axis<3;axis++) {
        const lo = start + axis*2*n, hi=lo+n;
        const b = m.origin[axis], s=m.step[axis];
        let q=0;
        for(let i=0;i<n;i++) {
          q=(q+bytes[lo+i]+(bytes[hi+i]<<8))&65535;
          v[3*i+axis]=b+q*s;
        }
      }
      const exact=m.repair;
      if(exact) for(let k=0;k<exact.length;k+=4) {
        const offset=exact[k]*3;
        v[offset]=exact[k+1]; v[offset+1]=exact[k+2]; v[offset+2]=exact[k+3];
      }
      let prev=0, p=idxStart;
      for(let i=0;i<t*3;i++) {
        let code=0, shift=0, b;
        do {
          if (p>=tagStart || shift>28) fail();
          b=bytes[p++]; code|=(b&127)<<shift; shift+=7;
        } while(b&128);
        prev+=(code>>>1)^-(code&1);
        if (prev<0 || prev>=n) fail();
        idx[i]=3*prev;
      }
      if(p!==tagStart) fail();
      const palette=m.palette.map(q=>{
        const gain = 1+Math.min(2.8,Math.sqrt(Math.max(0,q[5]))*.82);
        return [gain*q[0],gain*q[1],gain*q[2]];
      });
      groups.push({name:m.name, start:3*face, count:3*t});
      for(let f=0;f<t;f++) {
        const tag=bytes[tagStart+f]|(bytes[tagStart+t+f]<<8);
        const col=palette[tag&4095], gain=1-.072*(tag>>>13);
        if(!col) fail();
        const a=idx[3*f], b=idx[3*f+1], c=idx[3*f+2];
        const ux=v[b]-v[a], uy=v[b+1]-v[a+1], uz=v[b+2]-v[a+2];
        const vx=v[c]-v[a], vy=v[c+1]-v[a+1], vz=v[c+2]-v[a+2];
        const x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx;
        const len=Math.sqrt(x*x+y*y+z*z)||1;
        const nx=x/len, ny=(x===0 && y===0 && z===0) ? 1 : y/len, nz=z/len;
        const smooth=tag&4096;
        let dest=9*(face+f);
        for(let k=0;k<3;k++,dest+=3) {
          const r=idx[3*f+k];
          positions[dest]=v[r]; positions[dest+1]=v[r+1]; positions[dest+2]=v[r+2];
          normals[dest]=nx; normals[dest+1]=ny; normals[dest+2]=nz;
          colors[dest]=gain*col[0]; colors[dest+1]=gain*col[1]; colors[dest+2]=gain*col[2];
          if(smooth) { sums[r]+=x; sums[r+1]+=y; sums[r+2]+=z; }
        }
      }
      for(let f=0;f<t;f++) {
        if(!(bytes[tagStart+t+f]&16)) continue;
        for(let k=0;k<3;k++) {
          const r=idx[3*f+k], dest=9*(face+f)+3*k;
          const x=sums[r],y=sums[r+1],z=sums[r+2],len=Math.sqrt(x*x+y*y+z*z);
          if(len>1e-12) {
            normals[dest]=x/len; normals[dest+1]=y/len; normals[dest+2]=z/len;
          }
        }
      }
      // Supplement for new in-room casts. Old studies stay on their original
      // face palette. Reject a malformed supplement as a unit, keeping the base.
      const rgb=m.vertexSRGB;
      if(Array.isArray(rgb)&&rgb.length===n&&rgb.every(v=>Number.isInteger(v)&&v>=0&&v<=0xffffff)){
        const linear=Float32Array.from({length:256},(_,i)=>{
          const s=i/255;return s<=.04045?s/12.92:Math.pow((s+.055)/1.055,2.4);
        });
        for(let j=0;j<3*t;j++){
          const color=rgb[idx[j]/3],p=face*9+3*j;
          const gain=1-.072*(bytes[tagStart+t+Math.floor(j/3)]>>>5);
          colors[p]=linear[color>>>16]*gain;
          colors[p+1]=linear[(color>>>8)&255]*gain;
          colors[p+2]=linear[color&255]*gain;
        }
      }
      face+=t; start=end;
    }
    if(start!==bytes.length) fail();
    return {name:meta.name,positions,normals,colors,groups,views:meta.views,lights:meta.lights};
  }
  global.PotalaData = Object.freeze({parse});
})(globalThis);
