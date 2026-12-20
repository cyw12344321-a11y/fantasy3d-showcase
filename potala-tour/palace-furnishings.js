// The walkable palace has its own walls, doors, ceilings, windows and murals.
// Reuse the detailed fittings authored for the PTL1 studies, in local metres.
// This exact selection also feeds scripts/bake-palace-furniture.mjs.
(function(root){
 'use strict';
 // Self-contained because the game may send this function to the PTL worker.
 function filter(data,id,source){
   const exclude={
      1:/^(01 |05 |07 )/,
      2:/^(?:01 |增补\s*│\s*02 (?:南向中间正门|东侧原门) · )/,3:/^01 /,
      4:/^(08 |09 |12 )/,
      5:/^(?:01|02|09|10|11|旧廊局部 · |折廊地坪 · |无饰灰泥廊壁 |低天花 · |青蓝粗木梁 · |增补\s*│\s*05 · )/,
      6:/^(01 |07 |08 )/,
      7:/^(?:0[01]|增补\s*│\s*07 · )/,8:/^0[01]/,9:/^0[01]/,10:/^0[013]/,
      11:/[东西南北]壁|一日唐卡|南门廊|^(?:CAD48 |套门 11-)/,
      12:/[东西南北]壁|瓷像与壁挂|铜座钟|地面与椽梁|^(?:CAD47 |套门 12-)/,
      13:/[东西南北]壁|四壁故事画|花纹壁带|案前铜炉与茶具/,
      14:/[东西南北]壁|地面与椽梁|^(?!五层经师室|五层副经师室|四层侍从间)/,
      // The walkable palace already owns this moving door and its threshold.
      15:/^(?:01 |增补\s*│\s*15 南向殿门 · )/,16:/^(01 |03 )/,17:/^(01 |03 )/,18:/^(01 |04 )/,19:/^01 /,
      20:/^(01 |05 )/,21:/^(01 |08 )/,22:/^(?:01 |05 |CAD49 |CAD40 )/,
      23:/^(01 |05 |06 )/,24:/^01 /,
      25:/^0[12] /,26:/^0[127] /,27:/^0[1248] /,
      28:/^(01 |02 |04 |06 )/,29:/^0[12478] /,30:/^0[124] /,
      36:/^0[134]/,37:/^0[134]/,38:/^0[13]/,39:/^0[13]/
   };
   const {positions:p,colors:c,normals:n}=data;
   const reject=exclude[id];
   if(!reject)throw new RangeError('Uncatalogued palace study '+id);
   const selected=data.groups.filter(g=>!reject.test(g.name));
   const size=selected.reduce((sum,g)=>sum+g.count*3,0);
   const positions=new Float32Array(size), colors=new Float32Array(size), normals=new Float32Array(size);
   const groups=[];
   let offset=0;
   for(const g of selected){
     const first=g.start*3,end=first+g.count*3,start=offset;
     // The teachers' study is a section drawing. Lay three suites alongside
     // each other on one floor without hanging an upper storey in mid-air.
     const tag=parseInt(g.name,10);
     // Align rear shrines with the new inner wall. Leave a return aisle
     // around long banks of lamps, seats and the mandala, with the same
     // transforms on the table and its contents.
     const dx=id===14&&g.name.startsWith('四层')?5.70:id===24?2.42:0;
     const dz=id===5?-1.88:id===15&&tag===4?-.67:id===16&&tag===4?3.05:
        id===19&&tag===3?-.70:id===21?-1.66:id===26&&tag>=4&&tag<=6?-1.05:
        id===28&&tag===7?-.35:0;
     // R168: compress the spaces at the ends, never the figure or its base.
     let castOffset=null;
     if(id===16 && (/^0[678] · (P16 · (明妃|西侧)|东列传承祖师 · )/.test(g.name))){
       let lo=Infinity,hi=-Infinity;
       for(let k=first;k<end;k+=3){lo=Math.min(lo,p[k]);hi=Math.max(hi,p[k]);}
       const mid=(lo+hi)*.5;
       castOffset=-Math.sign(mid)*.071*Math.max(0,Math.abs(mid)-2.1);
     }
     const sx=castOffset!==null?1:id===16&&tag>=5 ? .94 :
        id===25&&(tag===4||tag===5) ? .87 : id===28&&tag===5 ? .91 :
        // P29 posts, three tables, hangings and all lamp anchors share one original walk transform.
        id===29&&(tag===3||tag===5||tag===6) ? .83 : 1;
     const sz=id===25&&(tag===4||tag===5) ? .87 : 1;
     // Keep the existing centre of each individual P28 or P29 vessel on its table.
     // Its local cross-section stays round. No change to the original study.
     let centre=null;
     if((id===29||id===28)&&tag===5&&g.name.includes(' · 供灯')&&g.count===3000){
       let lo=Infinity,hi=-Infinity;
       for(let i=first;i<end;i+=3){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);}
       centre=(lo+hi)*.5;
     }
     const dy=id===14&&g.name.startsWith('五层')?-3.47:0;
     const beamsOnly=g.name.includes('地面与椽梁');
     for(let i=first;i<end;i+=9){
       const bottom=Math.min(p[i+1],p[i+4],p[i+7])+dy;
       const top=Math.max(p[i+1],p[i+4],p[i+7])+dy;
       if(top<.0005||beamsOnly&&bottom<2.6)continue;
       // Keep a central aisle between both entrances in the Great West Hall.
       if(id===1&&tag===13&&Math.min(p[i],p[i+3],p[i+6])>-.50&&
          Math.max(p[i],p[i+3],p[i+6])<.76)continue;
       // Legacy pictures in these rooms were made of thin colour planes
       // mounted on partitions that no longer exist.
       if(id===11&&g.name.includes('床前小几')&&bottom>.8&&Math.max(p[i+2],p[i+5],p[i+8])< -7.3)continue;
       if(id===12&&bottom>.5){
          if(g.name.includes('织毯'))continue;
          if(g.name.includes('床前小几')&&Math.max(p[i+2],p[i+5],p[i+8])< -2.90)continue;
          if(g.name.startsWith('护法神殿')&&Math.min(Math.abs(p[i]),Math.abs(p[i+3]),Math.abs(p[i+6]))>2.32)continue;
       }
       if(id===14&&g.name.includes('简木书架')&&bottom>.65&&
           Math.max(p[i+2],p[i+5],p[i+8])< -2.61&&Math.max(p[i],p[i+3],p[i+6])<(g.name.startsWith('五层副')?-5.36:.34))continue;
       if(id===38&&tag===7&&Math.max(p[i+2],p[i+5],p[i+8])< -3.9)continue;
       // The last freestanding bank of niches in this study crosses the
       // new doorway. Keep both returns intact, to either side of it.
       if(id===7&&g.name.startsWith('02 ')&&Math.max(p[i+2],p[i+5],p[i+8])< -6.53&&top<4.4)continue;
       if(id===17&&g.name.startsWith('05 ')&&Math.min(p[i+2],p[i+5],p[i+8])>6.56&&
          Math.max(Math.abs(p[i]),Math.abs(p[i+3]),Math.abs(p[i+6]))<3.01)continue;
       // Remove the hanging rod above the guru shrine, the painted scroll
       // across the Maitreya west door and the old east-room partition
       // from the meditation study. Keep the side niches and their figures.
       if(id===23&&g.name.startsWith('08 ')&&top>4.1)continue;
       if(id===24&&g.name.startsWith('05 ')&&Math.max(p[i],p[i+3],p[i+6])< -3.96)continue;
       if(id===37&&g.name.startsWith('07')&&Math.min(p[i],p[i+3],p[i+6])>.38&&
           Math.max(p[i],p[i+3],p[i+6])<.74)continue;
       if(source)source.triangles[offset/9]=i/9;
       for(let k=i;k<i+9;k+=3){
         positions[offset]=centre===null?p[k]*sx+dx+(castOffset??0):p[k]+centre*(sx-1)+dx;
         positions[offset+1]=p[k+1]+dy;
         positions[offset+2]=p[k+2]*sz+dz;
         if(id===38&&tag===6){
           // The five paired cradles under each scroll have 92 cm wide
           // braces. Trim their tips along the grain to the binding radius
           // (518 mm), leaving the feet and all face normals in place.
           const x=p[k],y=p[k+1],z=p[k+2],rear=z< -1.1;
           const du=x-4*Math.round(x/4),dv=z+(rear?2.01:.22),dh=y-(rear?1.87:1.14);
           if(Math.abs(Math.abs(du)-.46)<.001&&dv*dv+dh*dh<.40*.40){
             positions[offset+1]-=.138;
             positions[offset+2]+=Math.sign(dv)*.09645;
           }
         }
         for(let axis=0;axis<3;axis++){
           colors[offset+axis]=c[k+axis];
           normals[offset+axis]=n[k+axis];
         }
         if(centre===null&&(sx!==1||sz!==1)){
           const x=n[k]/sx,y=n[k+1],z=n[k+2]/sz,len=Math.sqrt(x*x+y*y+z*z)||1;
           normals[offset]=x/len;normals[offset+1]=y/len;normals[offset+2]=z/len;
         }
         offset+=3;
       }
     }
     if(source&&offset>start)source.bands.push({first:start/9,end:offset/9,sx:centre===null?sx:1,sz,dx:centre===null?dx:dx+centre*(sx-1),dy,dz});
     if(offset>start)groups.push({name:g.name,start:start/3,count:(offset-start)/3});
   }
   return {name:data.name,positions:positions.subarray(0,offset),colors:colors.subarray(0,offset),normals:normals.subarray(0,offset),groups};
 }
 root.PalaceFurnishings=Object.freeze({filter});
})(typeof window==='undefined'?globalThis:window);
