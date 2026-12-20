// CPU rendering for the same island simulation on devices without WebGL 2.
// The two renderers share the camera, movement, streaming meshes and actors.
(function(){
 'use strict';
 function create(T,canvas){
  const raster=window.PalaceRaster.create(T,canvas);
  const slice=new T.Scene();
  let mountain,actor,ratio=1,last=0;
  // This path cannot run the WebGL ocean shader. Use the physical
  // sea level and a small mesh with shallow water colour at the piers.
  let foreshore,sea,palms;
  function coast(scene){
   if(!sea){
    const tile=new T.PlaneGeometry(2,2,104,112);tile.rotateX(-Math.PI/2);
    const pt=tile.attributes.position,col=[],tone=new T.Color(),deep=new T.Color(0x1f586c);
    for(let i=0;i<pt.count;i++){
     const u=pt.getX(i),v=pt.getZ(i),x=44*u+300*u**7,z=-166+46*v+340*v**7;
     const ripple=Math.sin(x*3.3+z*7.1)*Math.cos(z*2.7+x*.4);
     pt.setXYZ(i,x,window.TempleNavigation.islandLandscape.seaY+.026*ripple,z);
     const shade=Math.max(0,1-Math.abs(x+4+(z+148)/9)/7)*Math.max(0,1-Math.max(0,Math.abs(z+166)-18)/4);
     tone.setHex(0x66beb4).lerp(deep,Math.min(.98,.16+Math.max(0,-149-z)*.02+.28*shade)).multiplyScalar(.9+.095*ripple-.22*shade);
     col.push(tone.r,tone.g,tone.b);
    }
    tile.setAttribute('color',new T.Float32BufferAttribute(col,3));
    sea=new T.Mesh(tile,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
   }
   slice.children.push(sea);
   if(!foreshore){
    foreshore=scene.getObjectByName('Continuous coastal island terrain');
    palms=[];scene.traverse(m=>{if(m.name?.startsWith('Coconut grove •'))palms.push(m);});
   }
   if(foreshore){
    foreshore.updateWorldMatrix(true,false);slice.children.push(foreshore);
    for(const m of palms)if(m.visible){m.updateWorldMatrix(true,false);slice.children.push(m);}
   }
  }
  let oceanShell,shoreColor,waterColor,waterState='';
  function lookAtOcean(root){
   if(!root)return;
   if(!oceanShell){
    const raw=root.getObjectByName('Unbroken ocean horizon');
    if(!raw?.geometry?.attributes.coast||!raw.material?.uniforms?.sea?.value||!raw.material?.uniforms?.deep?.value)return;
    // Copy the real coast triangulation, not an approximate plane at the
    // wrong height. The hardware shader itself is still untouched.
    const geometry=raw.geometry.clone(),points=geometry.attributes.position;
    const colors=new T.BufferAttribute(new Float32Array(points.count*3),3);
    geometry.setAttribute('color',colors);
    oceanShell=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
    oceanShell.name='Software coast · original surface';oceanShell.frustumCulled=false;
    oceanShell.position.copy(raw.position);oceanShell.quaternion.copy(raw.quaternion);oceanShell.scale.copy(raw.scale);
    shoreColor=raw.material.uniforms.sea.value;waterColor=raw.material.uniforms.deep.value;
    root.add(oceanShell);
   }
   const state=shoreColor.getHexString()+waterColor.getHexString();
   if(waterState===state)return;
   waterState=state;
   const colors=oceanShell.geometry.attributes.color, coast=oceanShell.geometry.attributes.coast;
   const c=new T.Color();
   for(let i=0;i<colors.count;i++){
    const depth=Math.max(0,coast.getY(i)),off=Math.max(0,coast.getX(i));
    c.copy(shoreColor).lerp(waterColor,Math.min(1,.23+depth*.064+off*.008));
    colors.setXYZ(i,c.r,c.g,c.b);
   }
   colors.needsUpdate=true;
  }
  const info={render:{calls:0,triangles:0}};
  const tag=document.createElement('span');
  tag.textContent=({'zh-CN':'软件渲染','zh-TW':'軟體渲染','ja':'ソフトウェア描画','ko':'소프트웨어 렌더링'})[window.TempleI18n?.locale]||'Software 3D';
  tag.style.cssText='position:absolute;right:10px;bottom:4px;pointer-events:none;font:11px system-ui;color:#fff9e1;opacity:.75;text-shadow:0 1px 4px #1d0800;z-index:3';
  document.getElementById('game').append(tag);
  return {
   domElement:canvas,shadowMap:{enabled:false},info,
   getPixelRatio:()=>ratio,
   setDrawingBufferSize(w,h,dpr){
    const budget=window.TempleGate?.hd?920000:window.TempleGate?.eco?104000:188000;
    ratio=Math.min(dpr,Math.sqrt(budget/(w*h)));
    canvas.width=Math.max(2,Math.round(w*ratio));canvas.height=Math.max(2,Math.round(h*ratio));last=0;
   },
   focus(root,body){mountain=root;actor=body;},
   render(scene,camera){
    const now=performance.now();if(last&&now-last<28)return;last=now;
    const north=mountain&&actor&&camera.position.z< -124&&actor.position.z< -138;
    if(north){
     slice.background=scene.background;slice.children.length=0;
     slice.children.push(mountain,actor);
     if(actor.position.z> -310)coast(scene);
     for(const child of scene.children){
      if(child!==actor&&child!==mountain&&child.isGroup&&child.position.z< -118&&child.position.distanceToSquared(actor.position)<625)slice.children.push(child);
     }
    }
    if(!north)lookAtOcean(scene.getObjectByName('Sea sky and four seasons'));
   raster.render(north?slice:scene,camera);
   }
  };
 }
 window.PalaceSoftware={create};
})();
