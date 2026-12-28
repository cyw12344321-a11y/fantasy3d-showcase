// CPU path for browsers without WebGL 2. Draw the same live Three meshes,
// including the swinging leaves, into a perspective-correct Z buffer.
(function(){
 'use strict';
 function create(T,canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const textures=new WeakMap(),batches=new WeakMap();
  const mat4=new T.Matrix4(),model=new T.Matrix4(),viewModel=new T.Matrix4();
  const norm=new T.Matrix3(),frustum=new T.Frustum(),instanceColor=new T.Color();
  const jobs=[],pool=[],transforms=[],clip=new Float64Array(32),tri=new Float64Array(24);
  let w,h,hw,hh,fx,fy,near,far,image,pixels,depth,tiles,nx,ny,count,api;
  const rgb=new Uint8ClampedArray(4),word=new Uint32Array(rgb.buffer);rgb[3]=255;
  function pack(r,g,b){rgb[0]=r;rgb[1]=g;rgb[2]=b;return word[0];}
  const clamp=(v,max)=>v<0?0:v>max?max:v;

  // The source may be a loaded image, an ImageBitmap or a translated
  // nameboard canvas. Read it only when the Three texture version changes.
  function texture(t){
   const src=t.image;if(!src||!src.width||!src.height)return null;
   const old=textures.get(t);if(old&&old.version===t.version)return old.data;
   let data=null;
   try{
    const c=document.createElement('canvas'),s=Math.min(1,1024/Math.max(src.width,src.height));
    c.width=Math.max(1,Math.round(src.width*s));c.height=Math.max(1,Math.round(src.height*s));
    const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(src,0,0,c.width,c.height);
    const raw=g.getImageData(0,0,c.width,c.height);
    data={p:raw.data,w:c.width,h:c.height,repeat:t.wrapS===T.RepeatWrapping&&t.wrapT===T.RepeatWrapping};
   }catch(_){/* An unreadable image still has a material tint. */}
   textures.set(t,{version:t.version,data});return data;
  }

  // Build lower-resolution copies of distant paintings on demand. Averaging
  // the texels before shrinking avoids bright speckle as the camera walks.
  function half(src){
   if(src.small)return src.small;
   const w=src.w>>1,h=src.h>>1,a=src.p,out=new Uint8ClampedArray(4*w*h),stride=4*src.w;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=2*y*stride+8*x;
    for(let i=k;i<k+4;i++)out[4*(y*w+x)+i-k]=(a[i]+a[i+4]+a[i+stride]+a[i+stride+4]+2)>>2;
   }
   src.small={p:out,w,h,repeat:src.repeat};return src.small;
  }

  // PTL1 batches are spatially coherent. A chunk stays in mesh coordinates
  // so a rotating door never invalidates it and every instance can reuse it.
  function parts(g){
   const p=g.attributes.position,index=g.index,indices=index?.array;
   const old=batches.get(g);
   if(old&&old.p===p&&old.version===p.version&&old.index===index&&old.iv===index?.version)return old.list;
   const list=[],len=indices?indices.length:p.count;
   const stride=p.isInterleavedBufferAttribute?p.data.stride:p.itemSize,offset=p.offset||0,v=p.array;
   for(let a=0;a<len;a+=288){
    const end=Math.min(a+288,len);
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,f=Infinity,n=-Infinity;
    for(let i=a;i<end;i++){
     const j=(indices?indices[i]:i)*stride+offset,x=v[j],y=v[j+1],z=v[j+2];
     if(x<l)l=x;if(x>r)r=x;if(y<b)b=y;if(y>t)t=y;if(z<f)f=z;if(z>n)n=z;
    }
    list.push({a,end,x:(l+r)*.5,y:(b+t)*.5,z:(f+n)*.5,u:(r-l)*.5,v:(t-b)*.5,w:(n-f)*.5});
   }
   batches.set(g,{list,p,version:p.version,index,iv:index?.version});return list;
  }
  const poses=new WeakMap(),skinnedPoint=new T.Vector3();
  function posed(o){
   // Three evaluates the same bind matrices and live skeleton as the GPU.
   // Leave shared wardrobe geometry untouched when multiple actors wear it.
   const g=o.geometry,p=g.attributes.position;
   if(!o.skeleton||!g.attributes.skinWeight||!g.attributes.skinIndex)return g;
   let entry=poses.get(o);
   if(!entry||entry.source!==g){
    const position=new T.BufferAttribute(new Float32Array(3*p.count),3);
    entry={source:g,attributes:{...g.attributes,position},index:g.index,drawRange:g.drawRange};
    poses.set(o,entry);
   }
   const dst=entry.attributes.position;
   const bones=o.skeleton.bones,inv=o.skeleton.boneInverses;
   const weights=g.attributes.skinWeight,joints=g.attributes.skinIndex;
   if(!p.isInterleavedBufferAttribute&&!weights.isInterleavedBufferAttribute&&!joints.isInterleavedBufferAttribute&&weights.array instanceof Uint8Array&&weights.normalized){
    // Compose the inverse bind once per joint, then accumulate only the
    // influences actually present in the packed monk outfit.
    const M=entry.bones||(entry.bones=new Float64Array(bones.length*16));
    for(let i=0;i<bones.length;i++)mat4.multiplyMatrices(o.bindMatrixInverse,bones[i].matrixWorld).multiply(inv[i]).multiply(o.bindMatrix).toArray(M,16*i);
    const morph=g.morphAttributes.position||[],influences=o.morphTargetInfluences;
    const v=p.array,j=joints.array,w=weights.array,q=dst.array;
    for(let i=0,k=0;i<v.length;i+=3,k+=4){
     let x=v[i],y=v[i+1],z=v[i+2];
     for(let a=0;a<morph.length;a++)if(influences[a]){
      const f=influences[a],d=morph[a].array;
      if(g.morphTargetsRelative){x+=f*d[i];y+=f*d[i+1];z+=f*d[i+2];}
      else{x+=f*(d[i]-v[i]);y+=f*(d[i+1]-v[i+1]);z+=f*(d[i+2]-v[i+2]);}
     }
     let u=0,r=0,t=0;
     for(let l=k;l<k+4;l++)if(w[l]){
      const m=16*j[l],a=w[l]/255;
      u+=a*(x*M[m]+y*M[m+4]+z*M[m+8]+M[m+12]);
      r+=a*(x*M[m+1]+y*M[m+5]+z*M[m+9]+M[m+13]);
      t+=a*(x*M[m+2]+y*M[m+6]+z*M[m+10]+M[m+14]);
     }
     q[i]=u;q[i+1]=r;q[i+2]=t;
    }
   }else{
    for(let i=0;i<p.count;i++){
     o.getVertexPosition(i,skinnedPoint);dst.setXYZ(i,skinnedPoint.x,skinnedPoint.y,skinnedPoint.z);
    }
   }
   dst.needsUpdate=true;return entry;
  }
  function queue(g,m,world,list,col){
   const e=viewModel.multiplyMatrices(view,world).elements;
   const start=Math.max(0,g.drawRange.start),stop=start+g.drawRange.count;
   let tr;
   for(let k=0;k<list.length;k++){
    const s=list[k],a=Math.max(s.a,start),end=Math.min(s.end,stop);if(a>=end)continue;
    const z=-(e[2]*s.x+e[6]*s.y+e[10]*s.z+e[14]);
    const dz=Math.abs(e[2])*s.u+Math.abs(e[6])*s.v+Math.abs(e[10])*s.w;
    const z1=z+dz,z0=Math.max(near,z-dz);if(z1<near||z0>far)continue;
    const x=e[0]*s.x+e[4]*s.y+e[8]*s.z+e[12];
    const dx=Math.abs(e[0])*s.u+Math.abs(e[4])*s.v+Math.abs(e[8])*s.w;
    if((Math.abs(x)-dx)*fx>hw*z1)continue;
    const y=e[1]*s.x+e[5]*s.y+e[9]*s.z+e[13];
    const dy=Math.abs(e[1])*s.u+Math.abs(e[5])*s.v+Math.abs(e[9])*s.w;
    if((Math.abs(y)-dy)*fy>hh*z1)continue;
    if(!tr){
     tr=transforms[count]||(transforms[count]={e:new Float64Array(16),n:new Float64Array(9)});
     count++;tr.e.set(e);tr.n.set(norm.getNormalMatrix(world).elements);
     tr.g=g;tr.m=m;tr.im=undefined;
     tr.r=(m.color?.r??1)*(col?col.r:1);tr.gn=(m.color?.g??1)*(col?col.g:1);tr.b=(m.color?.b??1)*(col?col.b:1);
     tr.side=m.side===T.DoubleSide?0:(m.side===T.BackSide?-1:1)*(world.determinant()<0?-1:1);
    }
    const i=jobs.length,j=pool[i]||(pool[i]={});
    j.tr=tr;j.a=a;j.end=end;j.z=z0;
    j.l=clamp((hw+fx*(x-dx)/(x<dx?z0:z1))>>3,nx-1);
    j.r=clamp((hw+fx*(x+dx)/(x>-dx?z0:z1))>>3,nx-1);
    j.t=clamp((hh-fy*(y+dy)/(y>-dy?z0:z1))>>3,ny-1);
    j.b=clamp((hh-fy*(y-dy)/(y<dy?z0:z1))>>3,ny-1);
    jobs.push(j);
   }
  }
  // Store the farthest already drawn pixel in each 8x8 tile. The test is
  // conservative even if nearer geometry was added since the last update.
  function hidden(j){
   const d=1/j.z;
   for(let y=j.t;y<=j.b;y++)for(let x=j.l;x<=j.r;x++)if(tiles[y*nx+x]<=d)return false;
   return true;
  }
  function refresh(){
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const key=y*nx+x;if(tiles[key]>0)continue;
    const end=Math.min((y+1)*8,h),right=Math.min(8,w-x*8);
    let d=Infinity;
    for(let v=y*8;v<end&&d;v++){
     const i=v*w+x*8;
     for(let k=0;k<right;k++)d=Math.min(d,depth[i+k]);
    }
    tiles[key]=d;
   }
  }
  function draw(v,i0,i1,i2,side,im){
   const w0=1/v[i0+2],w1=1/v[i1+2],w2=1/v[i2+2];
   const u0=hw+v[i0]*w0,u1=hw+v[i1]*w1,u2=hw+v[i2]*w2;
   const v0=hh+v[i0+1]*w0,v1=hh+v[i1+1]*w1,v2=hh+v[i2+1]*w2;
   const dx=u1-u0,dy=v1-v0,ax=u2-u0,ay=v2-v0,den=dx*ay-dy*ax;
   if(side*den>0||Math.abs(den)<.035)return;
   const l=Math.max(0,Math.ceil(Math.min(u0,u1,u2))),r=Math.min(w-1,Math.floor(Math.max(u0,u1,u2)));
   const t=Math.max(0,Math.ceil(Math.min(v0,v1,v2))),b=Math.min(h-1,Math.floor(Math.max(v0,v1,v2)));
   if(l>r||t>b)return;
   const m0=ay/den,m1=-ax/den,m2=-dy/den,m3=dx/den;
   const red=v[i0+5],green=v[i0+6],blue=v[i0+7];
   const r1=v[i1+5]-red,r2=v[i2+5]-red,g1=v[i1+6]-green,g2=v[i2+6]-green,b1=v[i1+7]-blue,b2=v[i2+7]-blue;
   // Long stair trims and clipped floors can span the full viewport even
   // when their actual area is just a few pixels. Visit only covered spans.
   const flat=!im&&r1===0&&r2===0&&g1===0&&g2===0&&b1===0&&b2===0;
   const packed=flat?pack(red*255,green*255,blue*255):0;
   if(im){
    const a=v[i0+3],b=v[i0+4];
    const area=Math.abs(((v[i1+3]-a)*(v[i2+4]-b)-(v[i2+3]-a)*(v[i1+4]-b))/den);
    while(im.w>16&&im.h>16&&area*im.w*im.h>3.7)im=half(im);
   }
   const wide=r-l>8;
   let xa=u0,xb=u1,xc=u2,ya=v0,yb=v1,yc=v2;
   if(wide){
    if(ya>yb){let k=ya;ya=yb;yb=k;k=xa;xa=xb;xb=k;}
    if(yb>yc){let k=yb;yb=yc;yc=k;k=xb;xb=xc;xc=k;}
    if(ya>yb){let k=ya;ya=yb;yb=k;k=xa;xa=xb;xb=k;}
   }
   const slope=(xc-xa)/(yc-ya),top=yb===ya?0:(xb-xa)/(yb-ya),bottom=yc===yb?0:(xc-xb)/(yc-yb);
   for(let y=t;y<=b;y++){
    let left=l,right=r;
    if(wide){
     const x1=xa+slope*(y-ya),x2=y<yb||yb===yc?xa+top*(y-ya):xb+bottom*(y-yb);
     left=Math.max(l,Math.ceil(Math.min(x1,x2)-1e-7));
     right=Math.min(r,Math.floor(Math.max(x1,x2)+1e-7));
    }
    let p=(left-u0)*m0+(y-v0)*m1,q=(left-u0)*m2+(y-v0)*m3;
    if(flat&&wide){
     let z=w0+p*(w1-w0)+q*(w2-w0);
     const dz=m0*(w1-w0)+m2*(w2-w0);
     for(let idx=y*w+left,end=y*w+right;idx<=end;idx++,z+=dz)if(depth[idx]<z){depth[idx]=z;pixels[idx]=packed;}
     continue;
    }
    for(let x=left,idx=y*w+left;x<=right;x++,idx++,p+=m0,q+=m2){
     if(!wide&&(p<-.0000001||q<-.0000001||p+q>1.0000001))continue;
     const z=w0+p*(w1-w0)+q*(w2-w0);
     if(depth[idx]>=z)continue;
     let cr=255,cg=255,cb=255;
     if(im){
      const a=(1-p-q)*w0,d=p*w1,e=q*w2;
      let u=(a*v[i0+3]+d*v[i1+3]+e*v[i2+3])/z,vv=(a*v[i0+4]+d*v[i1+4]+e*v[i2+4])/z;
      if(im.repeat){u-=Math.floor(u);vv-=Math.floor(vv);}
      // Use the four samples around each texel centre. Single-sample
      // lookups made the gold threads on scrolls sparkle during turns.
      const xx=clamp(u*im.w-.5,im.w-1),yy=clamp(vv*im.h-.5,im.h-1);
      const tx=xx|0,ty=yy|0,U=xx-tx,V=yy-ty;
      const A=4*(ty*im.w+tx),B=A+(tx+1<im.w?4:0),step=ty+1<im.h?4*im.w:0,C=A+step,D=B+step,m=im.p;
      const aa=(1-U)*(1-V),ab=U*(1-V),ac=(1-U)*V,ad=U*V;
      if(m[A+3]*aa+m[B+3]*ab+m[C+3]*ac+m[D+3]*ad<100)continue;
      cr=m[A]*aa+m[B]*ab+m[C]*ac+m[D]*ad;
      cg=m[A+1]*aa+m[B+1]*ab+m[C+1]*ac+m[D+1]*ad;
      cb=m[A+2]*aa+m[B+2]*ab+m[C+2]*ac+m[D+2]*ad;
     }
     depth[idx]=z;
     pixels[idx]=flat?packed:pack(cr*(red+r1*p+r2*q),cg*(green+g1*p+g2*q),cb*(blue+b1*p+b2*q));
    }
   }
  }
  function clipped(side,im){
   let n=0,prev=16;
   for(let i=0;i<24;i+=8){
    if((tri[i+2]>=near)!==(tri[prev+2]>=near)){
     const ratio=(near-tri[i+2])/(tri[prev+2]-tri[i+2]);
     for(let k=0;k<8;k++)clip[n++]=tri[i+k]+ratio*(tri[prev+k]-tri[i+k]);
    }
    if(tri[i+2]>=near)for(let k=0;k<8;k++)clip[n++]=tri[i+k];
    prev=i;
   }
   for(let j=16;j<n;j+=8)draw(clip,0,j-8,j,side,im);
  }
  // Cut wardrobe boundary triangles at the bind-pose cloth mask,
  // not at whole-triangle boundaries. Clip both pieces; no surface overlap.
  const clothOriginal=new Float64Array(24),clothPaint=new Float64Array(32),clothBase=new Float64Array(32);
  const clothDistances=new Float64Array(3),clothLights=new Float64Array(3);
  function clothBoundary(mask,fields,i0,i1,i2,side,im,dyes,underDye){
   const k=mask-1;
   clothDistances[0]=fields[i0*3+k];clothDistances[1]=fields[i1*3+k];clothDistances[2]=fields[i2*3+k];
   let a=0,b=0,prev=2;
   clothOriginal.set(tri);
   for(let i=0;i<3;i++){
    const u=clothDistances[prev],v=clothDistances[i],f=v>=0;
    if((u>=0)!==f){
     const t=u/(u-v),start=prev*8,end=i*8;
     for(let k=0;k<8;k++)clothBase[b+k]=clothPaint[a+k]=clothOriginal[start+k]+t*(clothOriginal[end+k]-clothOriginal[start+k]);
     const light=clothLights[prev]+t*(clothLights[i]-clothLights[prev]);
     for(let k=0;k<3;k++){clothPaint[a+5+k]=Math.sqrt(dyes[k]*light);if(underDye)clothBase[b+5+k]=Math.sqrt(underDye[k]*light);}
     a+=8;b+=8;
    }
    if(f){
     for(let k=0;k<5;k++)clothPaint[a+k]=clothOriginal[i*8+k];
     for(let k=0;k<3;k++)clothPaint[a+5+k]=Math.sqrt(dyes[k]*clothLights[i]);
     a+=8;
    }else{
     for(let k=0;k<8;k++)clothBase[b+k]=clothOriginal[i*8+k];
     if(underDye)for(let k=0;k<3;k++)clothBase[b+5+k]=Math.sqrt(underDye[k]*clothLights[i]);
     b+=8;
    }
    prev=i;
   }
   const face=(buf,n,tex)=>{
    for(let j=16;j<n;j+=8){
     if(buf[2]>=near&&buf[j-6]>=near&&buf[j+2]>=near)draw(buf,0,j-8,j,side,tex);
     else{
      for(let k=0;k<8;k++){tri[k]=buf[k];tri[k+8]=buf[j-8+k];tri[k+16]=buf[j+k];}
      clipped(side,tex);
     }
    }
   };
   face(clothPaint,a,null);face(clothBase,b,underDye?null:im);
  }
  function renderPart(j){
   const tr=j.tr,m=tr.m,g=tr.g,e=tr.e,mn=tr.n;
   const {position,normal,uv,color}=g.attributes,idx=g.index?.array,P=position.array;
   const stride=position.isInterleavedBufferAttribute?position.data.stride:position.itemSize,off=position.offset||0;
   const C=m.vertexColors&&color,lit=normal&&!m.isMeshBasicMaterial;
   const ei=m.emissiveIntensity??1,er=(m.emissive?.r||0)*ei,eg=(m.emissive?.g||0)*ei,eb=(m.emissive?.b||0)*ei;
   if(tr.im===undefined)tr.im=uv&&m.map?texture(m.map):null;
   const im=tr.im,tm=im&&m.map.matrix.elements;
   const wardrobe=m.userData?.softwareCloth;
   const pattern=wardrobe?.regions((g.source?.attributes||g.attributes).position),region=pattern?.region;
   const vertex=i=>idx?idx[i]:i;
   for(let i=j.a;i+2<j.end;i+=3){
    let flags=63;
    for(let k=0;k<3;k++){
     const pos=(idx?idx[i+k]:i+k)*stride+off,x=P[pos],y=P[pos+1],z=P[pos+2],a=k*8;
     const X=tri[a]=fx*(x*e[0]+y*e[4]+z*e[8]+e[12]);
     const Y=tri[a+1]=-fy*(x*e[1]+y*e[5]+z*e[9]+e[13]);
     const D=tri[a+2]=-(x*e[2]+y*e[6]+z*e[10]+e[14]);
     flags&=(D<near?1:0)|(D>far?2:0)|(X< -hw*D?4:0)|(X>hw*D?8:0)|(Y< -hh*D?16:0)|(Y>hh*D?32:0);
    }
    if(flags)continue;
    // In a distant relief most faces miss every pixel centre. Reject them
    // before fetching normalised vertex normals and textured UVs.
    const inside=tri[2]>=near&&tri[10]>=near&&tri[18]>=near;
    if(inside){
     const x0=hw+tri[0]/tri[2],x1=hw+tri[8]/tri[10],x2=hw+tri[16]/tri[18];
     if(Math.ceil(Math.min(x0,x1,x2))>Math.max(x0,x1,x2))continue;
     const y0=hh+tri[1]/tri[2],y1=hh+tri[9]/tri[10],y2=hh+tri[17]/tri[18];
     if(Math.ceil(Math.min(y0,y1,y2))>Math.max(y0,y1,y2))continue;
     const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
     if(tr.side*area>0||Math.abs(area)<.035)continue;
    }
    const i0=vertex(i),i1=vertex(i+1),i2=vertex(i+2);
    const r0=region?.[i0]||0,r1=region?.[i1]||0,r2=region?.[i2]||0;
    const garment=Math.max(r0,r1,r2),dye=r0===r1&&r1===r2&&garment?wardrobe.dyes[garment]:null;
    const border=garment&&!dye,under=border?Math.min(r0,r1,r2):0;
    for(let k=0;k<3;k++){
     const at=vertex(i+k),a=8*k;
     let light=1;
     if(lit){
      const l=normal.getX(at),h=normal.getY(at),r=normal.getZ(at);
      const x=l*mn[0]+h*mn[3]+r*mn[6],y=l*mn[1]+h*mn[4]+r*mn[7],z=l*mn[2]+h*mn[5]+r*mn[8];
      light=.64+(.2*y+.58*Math.max(0,-.32*x+.5*y+.78*z)+.2*Math.max(0,.6*x+.55*y-.55*z))/(Math.sqrt(x*x+y*y+z*z)||1);
     }
     if(border)clothLights[k]=light;
     tri[a+5]=Math.sqrt(dye?dye[0]*light:(C?C.getX(at):1)*tr.r*light+er);
     tri[a+6]=Math.sqrt(dye?dye[1]*light:(C?C.getY(at):1)*tr.gn*light+eg);
     tri[a+7]=Math.sqrt(dye?dye[2]*light:(C?C.getZ(at):1)*tr.b*light+eb);
     if(im&&!dye){
      const u=uv.getX(at),v=uv.getY(at),s=tm[1]*u+tm[4]*v+tm[7];
      tri[a+3]=tm[0]*u+tm[3]*v+tm[6];tri[a+4]=m.map.flipY?1-s:s;
     }
    }
    if(border)clothBoundary(garment,pattern.fields,i0,i1,i2,tr.side,im,wardrobe.dyes[garment],under?wardrobe.dyes[under]:null);
    else if(inside)draw(tri,0,8,16,tr.side,dye?null:im);
    else clipped(tr.side,dye?null:im);
   }
  }

  let view;
  const exit=new T.Box3(new T.Vector3(64.7,118.3,-570.15),new T.Vector3(65.3,123,-564.85));
  // The opaque raster pass has no transparent material blending. Reproject
  // only the small contact discs onto visible ground in its inverse-Z buffer.
  const shadows=[];
  function shadeGround(o){
   const rgba=image.data;
   mat4.multiplyMatrices(view,o.matrixWorld);
   for(let j=0;j<o.count;j++){
    o.getMatrixAt(j,model);
    const e=viewModel.multiplyMatrices(mat4,model).elements,x=e[12],y=e[13],z=-e[14];
    const r=Math.hypot(e[0],e[1],e[2]);
    if(z<=r||z>32||r<.001)continue;
    const u=hw+fx*x/z,v=hh-fy*y/z,half=Math.ceil(r*Math.max(fx,fy)/(z-r)*(1+Math.max(Math.abs(x),Math.abs(y))/z));
    const a=Math.max(0,Math.floor(u-half)),b=Math.min(w-1,Math.ceil(u+half));
    const top=Math.max(0,Math.floor(v-half)),end=Math.min(h-1,Math.ceil(v+half));
    for(let py=top;py<=end;py++)for(let px=a,i=py*w+a;px<=b;px++,i++){
     if(!depth[i])continue;
     const d=1/depth[i],dz=z-d;
     if(Math.abs(dz)>=r)continue;
     const dx=(px-hw)*d/fx-x,dy=(hh-py)*d/fy-y;
     const q=1-(dx*dx+dy*dy+dz*dz)/(r*r);
     if(q<=0||Math.abs(dx*e[4]+dy*e[5]+dz*e[6])>.085)continue;
     const k=1-o.material.opacity*q*q,index=i*4;
     rgba[index]*=k;rgba[index+1]*=k;rgba[index+2]*=k;
    }
   }
  }
  function render(scene,camera){
   if(!canvas.width||!canvas.height)return;
   if(canvas.width!==w||canvas.height!==h){
    w=canvas.width;h=canvas.height;hw=w*.5;hh=h*.5;
    image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);depth=new Float32Array(w*h);
    nx=Math.ceil(w/8);ny=Math.ceil(h/8);tiles=new Float32Array(nx*ny);
   }
   const bg=scene.background;
   const r=bg?.isColor?Math.sqrt(bg.r)*255:156,g=bg?.isColor?Math.sqrt(bg.g)*255:196,b=bg?.isColor?Math.sqrt(bg.b)*255:218;
   pixels.fill(pack(r,g,b));
   depth.fill(0);tiles.fill(0);jobs.length=0;shadows.length=0;count=0;
   scene.updateMatrixWorld();camera.updateWorldMatrix(true,false);
   near=Math.max(.01,camera.near);far=camera.far;view=camera.matrixWorldInverse;
   fx=hw*camera.projectionMatrix.elements[0];fy=hh*camera.projectionMatrix.elements[5];
   frustum.setFromProjectionMatrix(mat4.multiplyMatrices(camera.projectionMatrix,view));
   // The court is visible obliquely from the Sunlight stairs and the upper
   // landing. Only cull it once the whole opening leaves the field of view.
   const eye=camera.matrixWorld.elements,x=eye[12],y=eye[13],z=eye[14];
   const palace=window.TempleNavigation?.palaceLayout;
   const enclosed=palace&&x<64.7&&y>=palace.mainY&&y<palace.upperY+4.4&&palace.inside(x,z)
    &&!frustum.intersectsBox(exit);
   scene.traverseVisible(o=>{
    if(o.isLOD&&o.autoUpdate)o.update(camera);
    if(!o.isMesh||!o.material?.visible||o.material.isShaderMaterial||!o.geometry?.attributes?.position)return;
    if(enclosed&&(o.parent?.parent?.name==='布达拉宫 · 红山与雪城'||o.parent?.name==='德阳夏 · 穿堂石阶与三道木梯'))return;
    if(o.material.opacity===0||o.material.colorWrite===false)return;
    if(o.frustumCulled&&!frustum.intersectsObject(o))return;
    if(o.userData.groundShadows){shadows.push(o);return;}
    const proxy=o.userData.canvasProxy?.();
    const g=proxy?.geometry||(o.isSkinnedMesh?posed(o):o.geometry),m=proxy?.material||o.material;
    if(o.name.startsWith('藏画')&&typeof o.onBeforeRender==='function')o.onBeforeRender(api,scene,camera,g,m,null);
    if(m.map?.matrixAutoUpdate)m.map.updateMatrix();
    const list=parts(g);
    if(o.isInstancedMesh){
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,mat4);model.multiplyMatrices(o.matrixWorld,mat4);
      if(o.instanceColor)o.getColorAt(i,instanceColor);
      queue(g,m,model,list,o.instanceColor?instanceColor:null);
     }
    }else queue(g,m,o.matrixWorld,list,null);
   });
   jobs.sort((a,b)=>a.z-b.z);
   let due=0;
   for(let i=0;i<jobs.length;i++){
    const j=jobs[i];
    if(i>=due){if(i)refresh();due=i+Math.min(512,64+(i>>2));}
    if(!hidden(j))renderPart(j);
   }
   // Keep reusable numeric scratch arrays, not references to unloaded rooms.
   for(let i=0;i<count;i++)transforms[i].g=transforms[i].m=transforms[i].im=null;
   for(const mesh of shadows)shadeGround(mesh);
   shadows.length=0;
   ctx.putImageData(image,0,0);
  }
  api={render};return api;
 }
 window.PalaceRaster={create};
})();
