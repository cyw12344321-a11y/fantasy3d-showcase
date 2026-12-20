/* Content-versioned model cache. Player saves and API responses never enter it. */
(function () {
 'use strict';
 const revisions=window.TEMPLE_ASSET_REVISIONS||{},parts=window.TEMPLE_ASSET_PARTS||{};
 const pieceSizes=new Map(Object.values(parts).flatMap(p=>p.pieces.map(p=>[p.path,p.bytes])));
 const pending=new Map(),writing=new Map(),recent=new Set(),queue=[],fileStatus=new Map();
 const files={requested:0,ready:0,cached:0,failed:0,active:0};
 const state={hits:0,downloads:0,errors:0,cacheAvailable:true,active:0,peak:0,retries:0,files,wholeFallbacks:0,cacheErrors:0};
 const cacheName='quiet-temple-models-v1';
 let cachePromise,indexPromise,writeDisabled=false,wholeDisabled=false;
 function url(path){const u=new URL(path,location.href),revision=revisions[u.pathname];if(u.origin===location.origin&&revision)u.searchParams.set('v',revision);return u.href;}
 function progress(target,status,cached=false){
  const previous=fileStatus.get(target);
  if(previous===status||previous==='ready')return;
  if(previous)files[previous]--;else files.requested++;
  files[status]++;if(cached)files.cached++;
  fileStatus.set(target,status);
  if(typeof CustomEvent==='function'&&typeof document!=='undefined')
   document.dispatchEvent(new CustomEvent('temple:asset-progress',{detail:{...files}}));
 }
 // A stuck disk or private browsing mode must not block network fallback.
 async function bounded(operation,ms=1500){
  let timer;
  try{return await Promise.race([operation,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('Asset cache timed out')),ms);
  })]);}finally{clearTimeout(timer);}
 }
 async function cache(){
  try{
   const c=await(cachePromise??=(window.isSecureContext&&window.caches?bounded(caches.open(cacheName)):Promise.resolve(null)));
   if(!c)state.cacheAvailable=false;
   return c;
  }catch(_){state.cacheAvailable=false;return null;}
 }
 // Inspect the manifest once for legacy partial downloads. The active catalog
 // exceeds 160 keys, so a fixed FIFO cap would evict the first scene on revisit.
 async function index(c){
  if(!c)return new Set();
  if(!indexPromise)indexPromise=(async()=>{
   const valid=new Set(),stale=[];
   try{
    for(const key of await bounded(c.keys())){
     const u=new URL(typeof key==='string'?key:key.url);
     if(u.origin!==location.origin||!u.pathname.startsWith('/assets/')||!u.searchParams.has('v'))continue;
     if(revisions[u.pathname]===u.searchParams.get('v'))valid.add(u.href);
     else stale.push(key);
    }
   }catch(_){return null;}
   if(stale.length){
    const prune=async()=>{for(const key of stale)try{await c.delete(key);}catch(_){break;}};
    if(window.requestIdleCallback)window.requestIdleCallback(prune,{timeout:15000});else setTimeout(prune,0);
   }
   return valid;
  })();
  return indexPromise;
 }
 // Preserve immutable bytes across overlapping readers and failed writes
 // without retaining the entire scene in RAM on quota-limited devices.
 const spare=new Map();let spareBytes=0;
 function remember(target,item){
  const size=item.bytes.byteLength;
  if(size>6*1024*1024||spare.has(target))return;
  spare.set(target,item);spareBytes+=size;
  while(spareBytes>6*1024*1024||spare.size>36){
   const oldest=spare.keys().next().value;
   spareBytes-=spare.get(oldest).bytes.byteLength;spare.delete(oldest);
  }
 }
 function responseFor(item){return new Response(item.bytes,{headers:item.headers});}
 function persist(c,target,item){
  if(!c||writeDisabled){remember(target,item);return;}
  writing.set(target,item);
  // Delivery to the renderer does not depend on persistent storage.
  (async()=>{
   try{await bounded(c.put(target,responseFor(item)),8000);recent.add(target);}
   catch(error){
    state.cacheErrors++;state.cacheAvailable=false;
    if(error?.name==='QuotaExceededError')writeDisabled=true;
    remember(target,item);
   }finally{writing.delete(target);}
  })();
 }
 function usable(response){
  return response?.status===200&&!/text\/html/i.test(response.headers.get('content-type')||'');
 }
 async function lookup(c,target,expected){
  const live=writing.get(target)||spare.get(target);
  if(live)return live;
  if(c)try{
   const hit=await bounded(c.match(target));
   if(usable(hit)){
    const bytes=new Uint8Array(await bounded(hit.arrayBuffer()));
    if(bytes.length&&(!expected||bytes.length===expected)){
     state.hits++;return {bytes,headers:hit.headers,cached:true};
    }
   }
  }catch(_){state.cacheErrors++;state.cacheAvailable=false;}
  return null;
 }
 function priority(path){
  if(/^\/assets\/(?:lotus-outfit|buddha-statue|temple-shell)/.test(path))return 0;
  if(/^\/assets\/(?:guanyin-statue|left-altar-statue|buddha-blessing|incense-burner|altar-|surface-(?:stone|timber|brocade))/.test(path))return 1;
  return 2;
 }
 function drain(){
  while(state.active<4&&queue.length){
   const job=queue.shift();state.active++;state.peak=Math.max(state.peak,state.active);
   job.run().then(job.resolve,job.reject).finally(()=>{state.active--;drain();});
  }
 }
 function scheduled(path,run){
  return new Promise((resolve,reject)=>{
   const rank=priority(path),job={rank,run,resolve,reject};
   const before=queue.findIndex(item=>item.rank>rank);
   if(before<0)queue.push(job);else queue.splice(before,0,job);
   drain();
  });
 }
 async function download(target,path,expected,whole){
  const attempts=whole?1:3;
  for(let attempt=0;attempt<attempts;attempt++){
   const controller=new AbortController();let timer;
   const tick=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(new Error('Resource stalled: '+path)),whole?6000:[30000,45000,60000][attempt]);};
   const retryURL=new URL(target);
   if(attempt){state.retries++;retryURL.searchParams.set('templeRetry',Date.now().toString(36)+'-'+attempt);}
   try{
    tick();
    const response=await fetch(retryURL.href,{signal:controller.signal,...(attempt?{cache:'reload'}:{})});
    if(!usable(response)){
     const error=Error('Resource '+path+' unavailable ('+response.status+')');
     error.permanent=response.status<500;throw error;
    }
    let bytes;
    if(response.body){
     const reader=response.body.getReader(),chunks=[];let size=0;
     if(expected)bytes=new Uint8Array(expected);
     for(;;){
      const part=await reader.read();if(part.done)break;
      if(expected){
       if(size+part.value.byteLength>expected){controller.abort();throw Error('Oversized model: '+path);}
       bytes.set(part.value,size);
      }else chunks.push(part.value);
      size+=part.value.byteLength;tick();
     }
     if(!expected){
      bytes=new Uint8Array(size);let offset=0;
      for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
     }else if(size!==expected)throw Error('Incomplete model piece: '+path);
    }else bytes=new Uint8Array(await response.arrayBuffer());
    if(!bytes.length||(expected&&bytes.byteLength!==expected))throw Error('Incomplete model piece: '+path);
    const headers=new Headers(response.headers);headers.delete('content-encoding');headers.delete('content-length');
    state.downloads++;
    return {bytes,headers,cached:false};
   }catch(error){if(error.permanent||attempt+1===attempts)throw error;}
   finally{clearTimeout(timer);}
  }
 }
 async function load(target,path){
  const c=await cache(),spec=parts[path],expected=spec?.bytes||pieceSizes.get(path);
  const hit=await lookup(c,target,expected);
  if(hit)return hit;
  if(spec){
   const connection=window.navigator?.connection;
   const slow=connection?.saveData||/^(slow-2g|2g|3g)$/.test(connection?.effectiveType||'');
   // Keep all previous partial downloads. A complete, cold asset may instead
   // take one HTTP round trip. Some proxies only decode the first gzip member.
   // The two shared GLBs are served uncompressed for cross-site clients.
   // Their compressed segments save about 2 MB for a wardrobe visit.
   const sharedModel=/^\/assets\/temple-(?:man|woman)-118\.glb$/.test(path);
   const keys=slow||wholeDisabled||sharedModel?null:await index(c);
   if(keys&&!spec.pieces.some(p=>{
    const key=url(p.path);
    return !revisions[p.path]||keys.has(key)||recent.has(key)||pending.has(key)||writing.has(key)||spare.has(key);
   })){
    const whole=await scheduled(path,()=>wholeDisabled?Promise.resolve(null):download(target,path,expected,true)).catch(()=>{
     state.wholeFallbacks++;wholeDisabled=true;return null;
    });
    if(whole){persist(c,target,whole);return whole;}
   }
   const pieces=await Promise.all(spec.pieces.map(p=>get(url(p.path),p.path)));
   const bytes=new Uint8Array(spec.bytes);let offset=0;
   for(let i=0;i<pieces.length;i++){
    if(pieces[i].bytes.length!==spec.pieces[i].bytes)throw Error('Incomplete model piece');
    bytes.set(pieces[i].bytes,offset);offset+=pieces[i].bytes.length;
   }
   if(offset!==spec.bytes)throw Error('Incomplete model');
   return {bytes,headers:{'Content-Type':'application/octet-stream'},cached:pieces.every(p=>p.cached)};
  }
  const item=await scheduled(path,()=>download(target,path,expected,false));
  persist(c,target,item);return item;
 }
 function get(target,path){
  if(pending.has(target))return pending.get(target);
  const job=load(target,path).finally(()=>pending.delete(target));
  pending.set(target,job);return job;
 }
 const firstView=window.TEMPLE_ENTRY_MANIFESTS||{},warming=new Map();
 let warmed=false;
 function warmEntry(){
  if(warmed)return;
  warmed=true;
  // Hold only these single-use responses. Once handed off, the normal cache owns them.
  for(const text of Object.values(firstView)){
   const manifest=JSON.parse(text);
   for(const file of [manifest.file,manifest.texture,manifest.normalTexture]){
    if(!file||!revisions['/assets/'+file])continue;
    const path='assets/'+file,target=url(path);
    if(!warming.has(target))warming.set(target,fetchAsset(path).catch(()=>null));
   }
  }
  if(warming.size)setTimeout(()=>warming.clear(),30000);
 }
 async function fetchAsset(path){
  if(path.endsWith('.gz')){
   const r=await fetch(url(path));if(!r.ok)return r;
   const bytes=new Uint8Array(await r.arrayBuffer());
   return bytes[0]===31&&bytes[1]===139?new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(bytes);
  }
  const target=url(path),u=new URL(target);
  if(u.origin!==location.origin||!u.pathname.startsWith('/assets/')||!revisions[u.pathname])return fetch(target);
  const manifest=firstView[u.pathname];
  if(manifest)return new Response(manifest,{headers:{'Content-Type':'application/json'}});
  if(warming.has(target)){
   const ready=warming.get(target);warming.delete(target);
   const response=await ready;
   if(response)return response;
  }
  const report=!pieceSizes.has(u.pathname)&&!pending.has(target);
  if(report)progress(target,'active');
  try{
   const item=await get(target,u.pathname);
   if(report)progress(target,'ready',item.cached);
   return responseFor(item);
  }catch(error){
   if(report){state.errors++;progress(target,'failed');}
   else if(pieceSizes.has(u.pathname))state.errors++;
   throw error;
  }
 }
 async function texture(T,path){const response=await fetchAsset(path);if(!response.ok)throw Error('Texture unavailable: '+path);const blob=URL.createObjectURL(await response.blob());try{return await new T.TextureLoader().loadAsync(blob);}finally{URL.revokeObjectURL(blob);}}
 const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
 window.TempleAssets={url,warmEntry,fetch:fetchAsset,texture,yieldFrame,state};
})();
