/* Standalone, on-demand tour. Coordinates and cameras use the same metre grid as Blender. */
(function(){
'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const code=params.get('lang')||'zh';
const locale=/^zh-(TW|HK|Hant|MO)/i.test(code)?1:({ja:2,en:3,ko:4}[code.split('-')[0]]||0);
const lang=['zh-CN','zh-TW','ja','en','ko'][locale];
document.documentElement.lang=lang;
const fictionalLink=$('fictional-side-gallery');
if(fictionalLink){
 fictionalLink.textContent=['夹壁暗廊（虚构支线）','夾壁暗廊（虛構支線）','隠し回廊（創作）','Hidden gallery (fictional side scene)','숨은 회랑 (창작)'][locale];
 const href=new URL(fictionalLink.href,location.href);href.searchParams.set('lang',lang);fictionalLink.href=href.href;
}
const {entries,groups,order,one,matchPlace}=window.PotalaIndex;
const names=entries.map(e=>e.name),tabs=names;
const caption=one('参观目录','參觀目錄','見学案内','Explore','관람 안내');
const ascLabel=one('登宫','登宮','登宮','Ascent','등궁');
const frontLabel=one('回到全景','回到全景','全景に戻る','Panorama','전경으로');
const nextLabel=one('下一处','下一處','次の場所','Next place','다음 장소');
const prevLabel=one('上一处','上一處','前の場所','Previous place','이전 장소');
const journal=new Set();
try{for(const n of JSON.parse(localStorage.getItem('potala-visits-1')||'[]'))if(Number.isInteger(n)&&entries[n])journal.add(n)}catch{}
const remember=i=>{
 journal.add(i);
 try{localStorage.setItem('potala-visits-1',JSON.stringify([...journal]))}catch{}
 $('visited').textContent=journal.size+' / '+entries.length;
};
const words=[
'返回佛堂|实渲|资料|隐藏界面|显示界面|放大|缩小|上一机位|下一机位|复位|机位|场景|拉萨|红宫|白宫|文献推拟|拖动旋转 · 右键平移 · 滚轮缩放 · 双击聚焦 · WASD 移动|单指旋转 · 双指缩放或平移 · 双击聚焦|读取模型|展开网格|绘制场景|模型载入失败|请检查网络后重试|重新载入|三维画面不可用|请开启硬件加速或使用支持 WebGL 2 的浏览器|三维漫游',
'返回佛堂|實渲|資料|隱藏介面|顯示介面|放大|縮小|上一機位|下一機位|復位|機位|場景|拉薩|紅宮|白宮|文獻推擬|拖曳旋轉 · 右鍵平移 · 滾輪縮放 · 雙擊聚焦 · WASD 移動|單指旋轉 · 雙指縮放或平移 · 點兩下聚焦|讀取模型|展開網格|繪製場景|模型載入失敗|請檢查網路後重試|重新載入|三維畫面無法使用|請開啟硬體加速或使用支援 WebGL 2 的瀏覽器|三維漫遊',
'仏堂に戻る|レンダリング|資料|表示を隠す|表示を戻す|拡大|縮小|前の視点|次の視点|リセット|視点|場所|ラサ|紅宮|白宮|資料に基づく復元案|ドラッグで回転 · 右ドラッグで移動 · ホイールで拡大縮小 · ダブルクリックで注視 · WASDで移動|指1本で回転 · 指2本で移動と拡大縮小 · ダブルタップで注視|モデルを読み込み中|形状を展開中|描画中|読み込みに失敗しました|接続を確認して再試行してください|再読み込み|3D表示を利用できません|ハードウェアアクセラレーションまたはWebGL 2対応のブラウザが必要です|3D散策',
'Back to temple|Gallery|Sources|Hide controls|Show controls|Zoom in|Zoom out|Previous view|Next view|Reset view|View|Scenes|Lhasa|Red Palace|White Palace|Interpretive model|Drag to orbit · Right-drag to pan · Scroll to zoom · Double-click to focus · WASD to move|Drag to orbit · Pinch to zoom · Two fingers to pan · Double-tap to focus|Loading model|Unpacking geometry|Rendering scene|Unable to open this model|Check your connection and try again|Retry|3D view unavailable|Enable hardware acceleration or use a browser with WebGL 2|3D tour',
'불당으로 돌아가기|렌더링|자료|화면 숨기기|화면 표시|확대|축소|이전 시점|다음 시점|초기화|시점|장소|라싸|홍궁|백궁|문헌 기반 추정 복원|드래그로 회전 · 우클릭 드래그로 이동 · 휠로 확대 및 축소 · 두 번 클릭으로 초점 · WASD 이동|한 손가락으로 회전 · 두 손가락으로 확대 및 이동 · 두 번 탭으로 초점|모델 불러오는 중|구조 준비 중|화면 그리는 중|모델을 불러올 수 없습니다|연결을 확인하고 다시 시도해 주세요|다시 시도|3D 화면을 사용할 수 없습니다|하드웨어 가속을 켜거나 WebGL 2 지원 브라우저를 사용하세요|3D 둘러보기'
][locale].split('|');
function label(id,k){
 const e=$(id);e.setAttribute('aria-label',words[k]);e.title=words[k];
 const t=e.querySelector('span');if(t)t.textContent=words[k];
}
['back','beauty','credits','clean',null,'closer','farther','older','newer','reset','stepWord','switch'].forEach((id,i)=>{if(id)label(id,i)});
$('stepWord').textContent=words[10];$('rail').setAttribute('aria-label',words[11]);
$('mouse').textContent=words[16];$('touch').textContent=words[17];$('retry').textContent=words[23];
const getIndex=(s,n)=>Number.isInteger(+s)&&+s>=0&&+s<n?+s:0;
let index=getIndex(params.get('scene'),entries.length),view=getIndex(params.get('view'),100),views=[];
let scene,mesh,cam,renderer,sun,loading=true,token=0,abort,canvas=$('scene'),contextLost=false;
let raf=0,changed=true,prevTS=0,quietTimer,lastTap,fit=1;
const keys=new Set(),points=new Map(),T=window.THREE,low=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
const coarse=matchMedia('(pointer:coarse)').matches;
const nav=$('directory'),row=$('places'),filter=$('filter'),sections=$('sections');
const route={start:10,cuts:[33]};
const milestones=[
 [10,one('雪城南门','雪城南門','ショル南門','South gate of Shöl','쉘 남문')],
 [13,one('南门影壁','南門影壁','南門の目隠し壁','Gate screen wall','남문 가림벽')],
 [15,one('无字碑','無字碑','無字碑','Uninscribed stele','무자비')],
 [17,one('东侧磴道','東側磴道','東の石段','Eastern stairs','동쪽 돌계단')],
 [20,one('东折台','東折台','東の踊り場','East landing','동쪽 층계참')],
 [22,one('第二段石阶','第二段石階','第二の石段','Second flight','두 번째 계단')],
 [25,one('西折台','西折台','西の踊り場','West landing','서쪽 층계참')],
 [27,one('第三段石阶','第三段石階','第三の石段','Third flight','세 번째 계단')],
 [30,one('东大门','東大門','東大門','East gate','동문')],
 [33,one('东庭院','東庭院','東の中庭','East courtyard','동쪽 안뜰')],
 [35,one('白宫木阶','白宮木階','白宮の木段','White Palace steps','백궁 나무계단')],
 [37,one('白宫门廊','白宮門廊','白宮の玄関','White Palace entrance','백궁 입구')]
];
let tour=null,paused=null,safety=null,groupIndex=-1;
const showIndex=$('showIndex');
$('directoryTitle').textContent=caption;
$('hideIndex').setAttribute('aria-label',one('关闭','關閉','閉じる','Close','닫기'));
$('prevPlace').setAttribute('aria-label',prevLabel);$('nextPlace').setAttribute('aria-label',nextLabel);
$('placeLabel').textContent=caption;showIndex.setAttribute('aria-label',caption);
filter.placeholder=one('搜索殿堂、宅院或编号','搜尋殿堂、宅院或編號','殿堂・番号を検索','Find a place or number','장소 또는 번호 검색');
filter.setAttribute('aria-label',filter.placeholder);
// Two surface intersections in the world coordinate system. Distances are
// model geometry, never a claim of field-survey accuracy.
const ruleButton=$('measure'),guide=$('metric'),svg=$('measureLine');
const ruleLabel=one('测距','測距','計測','Measure','거리 측정');
const modelOnly=one('模型距离','模型距離','模型内の距離','Model distance','모형 거리');
const startHint=one('在模型上点选起点','在模型上點選起點','模型の始点を選択','Pick the first point','시작점 선택');
const endHint=one('点选终点','點選終點','終点を選択','Pick the end point','끝점 선택');
const retryHint=one('请点在实体表面','請點在實體表面','表面を選択','Select a surface','표면을 선택하세요');
let measuring=false,marks=[];
ruleButton.title=ruleLabel;ruleButton.setAttribute('aria-label',ruleLabel);$('measureLabel').textContent=ruleLabel;
function measureMode(active){
 measuring=active;marks=[];lastTap=null;guide.hidden=!active;guide.textContent=startHint;
 svg.style.display='none';ruleButton.setAttribute('aria-pressed',String(active));
 canvas.classList.toggle('ranging',active);
 if(active){unmask(false);stopTour();keys.clear();points.clear();schedule()}
}
ruleButton.onclick=()=>{if(!loading&&mesh)measureMode(!measuring)};
function projectMarks(){
 if(!measuring||!marks.length||!cam)return;
 const xy=marks.map(p=>p.clone().project(cam));
 if(xy.some(p=>p.z< -1||p.z>1||!Number.isFinite(p.x+p.y+p.z))){svg.style.display='none';return}
 svg.style.display='block';
 const a=xy[0],b=xy[1]||xy[0];
 const x=p=>(50+p.x*50)+'%',y=p=>(50-p.y*50)+'%';
 for(const [id,p] of [['ma',a],['mb',b]]){
  $(id).setAttribute('cx',x(p));$(id).setAttribute('cy',y(p));
 }
 const line=$('ml');
 for(const [k,u] of Object.entries({x1:x(a),y1:y(a),x2:x(b),y2:y(b)}))line.setAttribute(k,u);
}
function pickSurface(px,py){
 const r=canvas.getBoundingClientRect(),cast=new T.Raycaster();
 cam.updateMatrixWorld();cast.near=cam.near;cast.far=cam.far;
 cast.setFromCamera({x:2*(px-r.left)/r.width-1,y:1-2*(py-r.top)/r.height},cam);
 const hit=cast.intersectObject(mesh,true)[0];
 if(!hit){guide.textContent=retryHint;return}
 if(marks.length===2)marks=[];
 marks.push(hit.point.clone());
 if(marks.length===1)guide.textContent=endHint;
 else {
  const d=marks[0].distanceTo(marks[1]);
  guide.textContent=modelOnly+'   '+(d<1?(100*d).toFixed(1)+' cm':d.toFixed(2)+' m');
 }
 projectMarks();
}

function updateList(){
 const q=filter.value.trim().toLowerCase();
 const ids=groupIndex<0?order:groups[groupIndex][1];
 let n=0;const frag=document.createDocumentFragment();
 for(const i of ids){
  const e=entries[i],number=String(i).padStart(2,'0');
  if(!matchPlace(i,q))continue;
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-current',i===index?'true':'false');b.setAttribute('aria-label',e.name);
  const art=document.createElement('img');art.loading='lazy';art.decoding='async';art.alt='';art.src=e.thumb;
  const d=document.createElement('span'),c=document.createElement('small'),u=document.createElement('strong');
  c.textContent=number+'  ·  '+e.group+(journal.has(i)?'  ✓':'');u.textContent=e.name;d.append(c,u);b.append(art,d);
  b.dataset.placeId=String(i);
  b.onclick=()=>{nav.close();if(index!==i)load(i,0)};
  frag.append(b);n++;
 }
 row.replaceChildren(frag);
 if(!n){const empty=document.createElement('p');empty.textContent=one('未找到匹配地点','未找到符合地點','該当する場所がありません','No matches','검색 결과 없음');row.append(empty)}
 row.scrollTop=0;
}
const all=one('全部','全部','すべて','All','전체');
const categories=[all,...groups.map(g=>g[0])].map((name,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(i===0));
 b.onclick=()=>{groupIndex=i-1;for(const item of categories)item.setAttribute('aria-pressed',String(item===b));filter.value='';updateList()};
 sections.append(b);return b;
});
filter.oninput=()=>{if(filter.value){groupIndex=-1;categories.forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)))}updateList()};
filter.onkeydown=e=>{
 if(e.key!=='Enter'||e.isComposing||e.keyCode===229||!filter.value.trim())return;
 const hits=row.querySelectorAll('button[data-place-id]');
 if(hits.length===1){e.preventDefault();hits[0].click();}
};
function openDirectory(){
 stopTour();keys.clear();points.clear();filter.value='';
 groupIndex=-1;categories.forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)));
 nav.showModal();updateList();$('hideIndex').focus();
 row.querySelector('[aria-current=true]')?.scrollIntoView({block:'center'});
}
showIndex.onclick=openDirectory;
$('hideIndex').onclick=()=>nav.close();
nav.onclick=e=>{if(e.target===nav)nav.close()};
function stepRoom(delta){const i=order[(order.indexOf(index)+delta+order.length)%order.length];load(i,0)}
$('prevPlace').onclick=()=>stepRoom(-1);
$('nextPlace').onclick=()=>stepRoom(1);
const buttons=names.map((name,i)=>{$('switch').add(new Option(name,i));return $('switch').options[i]});
$('switch').onchange=e=>load(+e.target.value,0);
$('climb').onclick=()=>{
 if(index){load(0,0);return}
 if(!renderer||!T||!window.PotalaData){window.openBeauty?.(0);return}
 if(loading||views.length<=route.start)return;
 if(tour){stopTour();return}
 measureMode(false);
 if(view===views.length-1){load(2,0);return}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){setView(view<route.start||view===views.length-1?route.start:view+1);return}
 const start=view>=route.start?view:route.start;
 if(paused&&paused.at===view){
  tour=paused;paused=null;
  if(tour.fov)fit*=Math.tan(views[view].fov*Math.PI/360)/Math.tan(tour.fov*Math.PI/360);
 }else {setView(start);tour={at:start,elapsed:0}}
 $('climb').textContent=one('暂停','暫停','一時停止','Pause','일시 정지');
 keys.clear();points.clear();schedule();
};
function ascentLabel(){
 if(index)return frontLabel;
 if(!renderer)return ascLabel;
 if(!loading&&view===views.length-1)return one('进入白宫','進入白宮','白宮へ','White Palace','백궁 입장');
 if(view>=route.start)return one('继续登宫','繼續登宮','登宮再開','Continue','계속');
 return ascLabel;
}
function stopTour(){
 if(tour)paused=tour;
 if(tour?.fov&&views[view])fit*=Math.tan(tour.fov*Math.PI/360)/Math.tan(views[view].fov*Math.PI/360);
 tour=null;canvas.style.opacity='';
 $('climb').textContent=ascentLabel();
}
function advanceTour(dt){
 const a=views[tour.at],b=views[tour.at+1];
 if(!b){stopTour();setView(views.length-1);return}
 const at=tour.at+1;
 const A=new T.Vector3().fromArray(a.eye),B=new T.Vector3().fromArray(b.eye);
 const gap=route.cuts.includes(at);
 const duration=gap?1.15:clamp(A.distanceTo(B)/5.8,1.0,6.2);
 const t=Math.min(1,(tour.elapsed+=dt)/duration);
 const f=t*t*(3-2*t);
 if(gap)canvas.style.opacity=String(Math.abs(t*2-1));
 else canvas.style.opacity='';
 const alpha=gap?(t<.5?0:1):f;
 tour.fov=a.fov+(b.fov-a.fov)*alpha;
 const orient=(v,pt)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(pt,new T.Vector3().fromArray(v.target),cam.up));
 cam.quaternion.copy(orient(a,A)).slerp(orient(b,B),alpha);
 cam.position.lerpVectors(A,B,alpha);cam.near=.115;
 orbit.set(0,0,-12).applyQuaternion(cam.quaternion).add(cam.position);
 if(t===1) {tour.at=at;tour.elapsed=0;view=at;buttonState()}
 schedule();
}
for(const event of ['pointerdown','wheel'])canvas.addEventListener(event,()=>{if(tour)stopTour()},{passive:true});
$('back').onclick=()=>{
 const keep=new URLSearchParams({lang});
 if(params.get('mode')==='solo')keep.set('mode','solo');
 for(const key of ['decor','music']){const v=params.get(key);if(v&&/^[a-zA-Z0-9_.-]{1,70}$/.test(v))keep.set(key,v)}
 location.href='../play.html'+'?'+keep.toString()
};
$('beauty').onclick=()=>{stopTour();window.openBeauty?.(index)};
$('credits').onclick=()=>{stopTour();window.potalaInfo?.(index)};
function extras(){
 $('beauty').hidden=typeof window.openBeauty!=='function';$('credits').hidden=typeof window.potalaInfo!=='function';
 $('credits').parentNode.hidden=$('beauty').hidden&&$('credits').hidden;
}
document.addEventListener('DOMContentLoaded',extras);
function unmask(hide){
 $('tour').classList.toggle('clear',hide);label('clean',hide?4:3);
 $('clean').querySelector('use').setAttribute('href',hide?'#shrink':'#expand');
}
$('clean').onclick=()=>unmask(!$('tour').classList.contains('clear'));
function showRenders(){
 loading=true;keys.clear();points.clear();unmask(false);
 $('kicker').textContent='Blender Cycles · '+words[1];
 for(const id of ['steps','help','zoom','clean'])$(id).hidden=true;
 canvas.hidden=true;remember(index);
 const panel=$('viewport')||canvas.parentElement;
 palacePicture(panel,entries[index].image,true);
 $('loading').classList.add('done');extras();
}
function showError(network){
 loading=true;unmask(false);keys.clear();points.clear();
 $('loading').classList.remove('done');$('status').textContent=words[network?21:24];$('phase').textContent=words[network?22:25];$('progress').hidden=true;$('retry').hidden=false;
 extras();
}
$('retry').onclick=()=>{if(!renderer||contextLost||!T||!window.PotalaData)location.reload();else load(index,view)};
function buttonState(){
 if(!tour)$('climb').textContent=ascentLabel();
 let info=entries[index].group+'  ·  '+words[15];
 if(!loading&&views[view]){
  if(!index&&view>=route.start){
   const who=milestones.filter(([at])=>view>=at).pop()[1];
   info=who+'   '+(view+1-route.start)+' / '+(views.length-route.start);
  }else if(view&&locale===0){
   const title=(views[view].name||entries[index].group).replace(/^\d+\s*·\s*/, '').replace(/\.\d{3}$/,'');
   info=title+'  ·  '+words[15];
  }
 }
 $('kicker').textContent=info;
 for(const id of ['older','newer'])$(id).disabled=loading||views.length<2;
 for(const id of ['closer','farther','reset','clean'])$(id).disabled=loading;
 $('counter').textContent=loading?'– / –':(view+1)+' / '+views.length;
}
function present(i){
 measureMode(false);ruleButton.hidden=true;
 $('kicker').textContent=entries[i].group+'  ·  '+words[15];
 $('name').textContent=names[i];$('miniLabel').textContent=tabs[i];$('switch').value=String(i);
 buttons.forEach((b,j)=>b.setAttribute('aria-current',i===j?'true':'false'));
 canvas.setAttribute('aria-label',names[i]+' · '+words[26]);document.title=names[i]+' · '+words[26];
 buttonState();extras();unmask(false);
}
const onPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
// Private close inspection. Loading is explicit; normal gallery visits fetch no collection assets.
const showList=[["knUL2-", "药师佛", "Medicine Buddha", "knUL2--47a3562722.bin.gz"], ["TxxjEa", "释迦牟尼佛", "Shakyamuni", "TxxjEa-cbce5ddc3a.bin.gz"], ["BZZ_Hy", "红身持钵阿弥陀佛", "Amitabha with bowl", "BZZ_Hy-4601b96e4b.bin.gz"], ["YOIkBI", "强巴佛", "Maitreya", "YOIkBI-b58d4b7f37.bin.gz"], ["uurGzV", "无量寿佛", "Amitayus", "uurGzV-29a4ecba64.bin.gz"], ["xAQJsY", "背光无量寿佛", "Amitayus with aureole", "xAQJsY-3d2052777b.bin.gz"], ["_ONes-", "金身持钵佛", "Gilt Buddha with bowl", "_ONes--74cc6c6547.bin.gz"], ["CH6LqY", "素面禅定佛", "Meditating Buddha", "CH6LqY-d6b3c3ed07.bin.gz"], ["T9797G", "十一面观音", "Eleven-faced Avalokiteshvara", "T9797G-dde03f0312.bin.gz"], ["8PHFMj", "持莲观音立像", "Avalokiteshvara with lotus", "8PHFMj-3162985f4b.bin.gz"], ["g78BO6", "多面多臂观音", "Multi-armed Avalokiteshvara", "g78BO6-3323359ae4.bin.gz"], ["osbpnE", "三面八臂坐像", "Eight-armed figure", "osbpnE-736af7f76b.bin.gz"], ["fBix1m", "白身四臂坐像", "Four-armed figure in white", "fBix1m-f89dcf8159.bin.gz"], ["ps67wY", "金身四臂坐像", "Gilt four-armed figure", "ps67wY-08208b0c46.bin.gz"], ["kjOxE1", "白度母", "White Tara", "kjOxE1-b613627bc4.bin.gz"], ["CqwtK7", "绿度母", "Green Tara", "CqwtK7-b08ae97b2d.bin.gz"], ["-iDjHM", "金身度母", "Gilt Tara", "-iDjHM-70ae4e7c7f.bin.gz"], ["x1QsrG", "白身度母", "Tara in white", "x1QsrG-5ae6596eb5.bin.gz"], ["Fuw4VO", "文殊菩萨", "Manjushri", "Fuw4VO-44d176807a.bin.gz"], ["dRzWaK", "普贤菩萨", "Samantabhadra", "dRzWaK-b4279dfc20.bin.gz"], ["GhExsx", "金刚持立像", "Standing Vajradhara", "GhExsx-7fc600931e.bin.gz"], ["J9_Ijn", "蓝身金刚持坐像", "Seated Vajradhara", "J9_Ijn-c0fabfab09.bin.gz"], ["koPvWn", "持瓶坐像", "Figure with vase", "koPvWn-c8dc2b0bcd.bin.gz"], ["dqYtjN", "持莲立像", "Figure with lotus", "dqYtjN-8622882a91.bin.gz"], ["IjeBgO", "冠饰立像", "Crowned figure", "IjeBgO-5c43300509.bin.gz"], ["w6dost", "持杖立像", "Figure with staff", "w6dost-69a2d353f8.bin.gz"], ["4Rz53N", "持鼓冠饰坐像", "Crowned figure with drum", "4Rz53N-2cf8205da6.bin.gz"], ["sIxhHb", "持鼓持碗坐像", "Figure with drum and bowl", "sIxhHb-9d2ddc7ce5.bin.gz"], ["VYu92b", "举剑护法", "Protector with sword", "VYu92b-fb66e3f143.bin.gz"], ["Qw0h0J", "蓝面持杵护法", "Protector with vajra", "Qw0h0J-4571915c2d.bin.gz"], ["m0o72H", "踏兽护法", "Protector on beast", "m0o72H-1c123580b1.bin.gz"], ["nixQ1n", "蓝身立姿护法", "Standing blue protector", "nixQ1n-a0a2344f08.bin.gz"], ["0UzsTQ", "持杵踏兽护法", "Protector over beast with vajra", "0UzsTQ-8624f44c0d.bin.gz"], ["8PHM39", "蓝身双尊", "Paired blue figures", "8PHM39-46cffbb5cf.bin.gz"], ["BxMKEJ", "宗喀巴", "Tsongkhapa", "BxMKEJ-47bf550be5.bin.gz"], ["fwefr1", "五世达赖喇嘛", "Fifth Dalai Lama", "fwefr1-ef5f244f54.bin.gz"], ["7L9M9k", "六世达赖喇嘛", "Sixth Dalai Lama", "7L9M9k-6693391880.bin.gz"], ["8Nhrbb", "红袍持轮祖师", "Master with wheel", "8Nhrbb-cf7c8d4388.bin.gz"], ["S7eKDh", "黄帽披衣祖师", "Robed master", "S7eKDh-5674d6bfcc.bin.gz"], ["CmyfAH", "素面黄帽祖师", "Yellow-hat master", "CmyfAH-103522b6b2.bin.gz"], ["ZPQUgH", "金身祖师", "Gilt master", "ZPQUgH-29674d02fe.bin.gz"], ["YSFFt4", "红帽持钵祖师", "Master with bowl", "YSFFt4-861f5bf1ca.bin.gz"], ["f7ef09", "莲花生大士·素模", "Padmasambhava study", "f7ef09-3c809b0677.bin.gz"], ["BuMY2H", "双座祖师", "Two masters", "BuMY2H-04160fe110.bin.gz"], ["IwYWPx", "黄帽双尊", "Two yellow-hat masters", "IwYWPx-ef275da9d4.bin.gz"], ["XzrFjj", "红帽双祖师", "Two red-hat masters", "XzrFjj-d8ad914e19.bin.gz"], ["oIt3XU", "米白双坐像", "Pale seated pair", "oIt3XU-25b14b4820.bin.gz"], ["6keZUH", "金铜坐像三尊", "Three gilded figures", "6keZUH-b0e4cfeeb9.bin.gz"], ["I_xJux", "金色三尊", "Gilt triad", "I_xJux-f08a6307da.bin.gz"], ["NBQydv", "金身立像三尊", "Standing triad", "NBQydv-2ff09863ec.bin.gz"], ["QA9Nk0", "三尊坐像", "Seated triad", "QA9Nk0-54e8b5bcce.bin.gz"], ["dukhUk", "三身坐佛", "Three Buddhas", "dukhUk-7a581341aa.bin.gz"], ["wROR3n", "持钵三佛", "Three Buddhas with bowls", "wROR3n-ef8349b421.bin.gz"], ["c60219", "文昌帝君", "Wenchang", "c60219-ce9a7a9ba6.bin.gz"], ["Nc0VN7", "金色坛城", "Gilt mandala", "Nc0VN7-b41c4c5d84.bin.gz"], ["qL6Na5", "彩绘圆基坛城", "Painted mandala", "qL6Na5-86af597330.bin.gz"], ["zAJ7Ng", "金刚铃", "Ritual bell", "zAJ7Ng-f1f6b00650.bin.gz"], ["hHywAI", "嘎巴拉碗", "Kapala", "hHywAI-26b81e8331.bin.gz"], ["0466cf", "金色长嘴壶", "Gilt ewer", "0466cf-fdfa5d0115.bin.gz"], ["rU6Hbp", "白法螺", "White conch", "rU6Hbp-d8dac8e7a5.bin.gz"], ["ot7fuQ", "男角色", "Male figure", "ot7fuQ-eb23220327.bin.gz"], ["YhtNwS", "女角色", "Female figure", "YhtNwS-9f68e2f8a9.bin.gz"], ["W-OeLo", "黑底红云袍·甲", "Red cloud robe I", "W-OeLo-d141f76832.bin.gz"], ["bQOs4u", "黑底红云袍·乙", "Red cloud robe II", "bQOs4u-84fcad992e.bin.gz"], ["x7G4JL", "白色摩托", "Scooter", "x7G4JL-3e2eb1137a.bin.gz"]];
async function readPiece(T,url,signal){
 const response=await palaceRead(window.PotalaIndex.asset(url),{signal});
 if(!response.ok)throw Error('Collection HTTP '+response.status);
 let bytes=await response.arrayBuffer();
 const sig=new Uint8Array(bytes,0,2);
 if(sig[0]===31&&sig[1]===139)
  bytes=await new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(signal.aborted)throw Error('Cancelled');
 const [magic,n,m,t]=new Uint32Array(bytes,0,4);
 const Index=n<65536?Uint16Array:Uint32Array,end=16+16*n+m*Index.BYTES_PER_ELEMENT;
 if(magic!==0x31304e59||!n||!m||m%3||end+t!==bytes.byteLength||n>150000||m>450000)throw Error('Invalid sculpture');
 const v=new Int16Array(bytes,16,8*n),p=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2);
 let radius=0,height=0,width=0;
 for(let i=0,j=0;i<n;i++,j+=8){
  const x=v[j]/32766,y=v[j+1]/32766,z=v[j+2]/32766;
  p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;
  radius=Math.max(radius,x*x+z*z);height=Math.max(height,y);width=Math.max(width,Math.abs(x)*2);
  for(let k=0;k<3;k++)normal[i*3+k]=v[j+3+k]/32766;
  uv[i*2]=(v[j+6]&65535)/65535;uv[i*2+1]=(v[j+7]&65535)/65535;
 }
 const idx=new Index(bytes,16+16*n,m);
 if(!(radius>0&&height>0))throw Error('Empty sculpture');
 for(let j=0;j<m;j++)if(idx[j]>=n)throw Error('Bad sculpture triangles');
 let map=null;
 if(t){
  const img=new Image(),path=URL.createObjectURL(new Blob([new Uint8Array(bytes,end,t)],{type:'image/jpeg'}));
  try{img.src=path;await img.decode()}finally{URL.revokeObjectURL(path)}
  if(signal.aborted)throw Error('Cancelled');
  map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;
 }
 const g=new T.BufferGeometry();
 for(const [key,a,size] of [['position',p,3],['normal',normal,3],['uv',uv,2]])g.setAttribute(key,new T.BufferAttribute(a,size));
 g.setIndex(new T.BufferAttribute(idx,1));
 const mat=new T.MeshLambertMaterial({map,color:map?0xffffff:0xe4b978,side:T.DoubleSide});
 const piece=new T.Mesh(g,mat);
 piece.userData.size={radius:Math.sqrt(radius),height,width};
 return piece;
}
function discardPiece(o){
 if(!o)return;
 o.removeFromParent();o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
}
// The local origin is computed separately after walkable-room furniture offsets.
// Retain one detailed figure per camera. A neutral room or a failure keeps PTL intact.
const nearSeats={"16": [["08 · P16 · 西侧 W01 · 莲花生僧相 · 用户FBX", 12499, 2, "YSFFt4", "YSFFt4-861f5bf1ca.bin.gz"], ["08 · P16 · 西侧 W02 · 释迦狮子 · 用户FBX", 12500, 2, "_ONes-", "_ONes--74cc6c6547.bin.gz"], ["08 · P16 · 西侧 W03 · 莲花王 · 用户FBX", 12500, 2, "4Rz53N", "4Rz53N-2cf8205da6.bin.gz"], ["08 · P16 · 西侧 W04 · 狮子吼 · 用户FBX", 12499, 2, "Qw0h0J", "Qw0h0J-4571915c2d.bin.gz"], ["08 · P16 · 西侧 W05 · 日光 · 用户FBX", 12499, 2, "w6dost", "w6dost-69a2d353f8.bin.gz"], ["08 · P16 · 西侧 W06 · 金刚卓洛 · 用户FBX", 12500, 2, "0UzsTQ", "0UzsTQ-8624f44c0d.bin.gz"], ["08 · P16 · 西侧 W07 · 洛登却色 · 用户FBX", 12499, 2, "sIxhHb", "sIxhHb-9d2ddc7ce5.bin.gz"], ["08 · P16 · 西侧 W08 · 邬金金刚持 · 用户FBX", 12499, 2, "8PHM39", "8PHM39-46cffbb5cf.bin.gz"]], "18": [["P18 · 正中释迦牟尼佛 · 用户确认版", 49922, 0, "TxxjEa", "TxxjEa-cbce5ddc3a.bin.gz"], ["P18 · 药师佛", 102012, 0, "knUL2-", "knUL2--47a3562722.bin.gz"], ["07 · P18 · 绿度母 · 西侧灯案", 19500, 0, "CqwtK7", "CqwtK7-b08ae97b2d.bin.gz"]], "19": [["03 · P19 · 六臂观音 · 用户版替换无名陈列件", 12499, 0, "ps67wY", "ps67wY-08208b0c46.bin.gz"]], "22": [["新传实装 · 22 · 十一面观音", 49886, 1, "T9797G", "T9797G-dde03f0312.bin.gz"]], "23": [["P23 · 五世达赖喇嘛 · 正面左侧大座", 49028, 1, "fwefr1", "fwefr1-ef5f244f54.bin.gz"], ["P23 · 六世达赖喇嘛 · 正面右侧大座", 49890, 1, "7L9M9k", "7L9M9k-6693391880.bin.gz"], ["07 · P23 · 宗喀巴 · 黄帽宝剑经函", 19500, 1, "BxMKEJ", "BxMKEJ-47bf550be5.bin.gz"]], "26": [["05 · 用户上传造像 · 26 · 普贤", 49966, 0, "dRzWaK", "dRzWaK-b4279dfc20.bin.gz"], ["05 · 用户上传造像 · 26 · 文殊", 49926, 0, "Fuw4VO", "Fuw4VO-44d176807a.bin.gz"], ["05 · 新传实装 · 26 · 持莲观音", 49960, 0, "8PHFMj", "8PHFMj-3162985f4b.bin.gz"], ["05 · 新传实装 · 26 · 释迦牟尼佛", 49922, 0, "TxxjEa", "TxxjEa-cbce5ddc3a.bin.gz"], ["05 · 用户上传造像 · 26 · 金刚持", 49798, 0, "GhExsx", "GhExsx-7fc600931e.bin.gz"], ["05 · P26 · 强巴佛 · 弥勒原龛", 19500, 0, "YOIkBI", "YOIkBI-b58d4b7f37.bin.gz"]], "27": [["05 · 七眼白度母 · 原白像旧座", 49712, 0, "kjOxE1", "kjOxE1-b613627bc4.bin.gz"], ["05 · P27 · 无量寿佛 · 原件自带背光", 19499, 0, "uurGzV", "uurGzV-29a4ecba64.bin.gz"], ["05 · P27 · 绿度母 · 青绿衣原位", 19500, 0, "CqwtK7", "CqwtK7-b08ae97b2d.bin.gz"]], "8": [["P08 · 三面八臂坐像 · 用户FBX", 3899, 0, "osbpnE", "osbpnE-736af7f76b.bin.gz"]], "17": [["06 · P17 · 宗喀巴 · 黄帽宝剑经函", 19500, 3, "BxMKEJ", "BxMKEJ-47bf550be5.bin.gz"]], "20": [["用户 #14 · 南墙东段下层千佛龛 · 托瓶无量寿佛", 49962, 2, "uurGzV", "uurGzV-29a4ecba64.bin.gz"], ["用户 #14 · 双手托长寿瓶无量寿佛", 49962, 2, "uurGzV", "uurGzV-29a4ecba64.bin.gz"]], "21": [["P21 · 圣自在观音 · 用户上传原位", 12499, 0, "IjeBgO", "IjeBgO-5c43300509.bin.gz"]], "30": [["P30 · 金色长嘴壶", 3900, 0, "0466cf", "0466cf-fdfa5d0115.bin.gz"], ["P30 · 白法螺", 3900, 0, "rU6Hbp", "rU6Hbp-d8dac8e7a5.bin.gz"]], "36": [["P36 · 嘎巴拉碗", 3899, 0, "hHywAI", "hHywAI-26b81e8331.bin.gz"]]};
function watchSeats(T,owner,id,data,invalidate){
 const spec=nearSeats[id];
 if(!spec||typeof fetch!=='function'||typeof Image!=='function'||typeof setTimeout!=='function'||typeof AbortController!=='function')return null;
 const original=owner.geometry,p=original.attributes.position.array,items=[];
 for(const [name,count,yaw,key,file] of spec){
  const group=data.groups.find(g=>g.name===name&&g.count===count*3);
  if(!group)continue;
  const a=group.start,b=a+group.count;
  const box=new T.Box3(),v=new T.Vector3();
  for(let j=a;j<b;j++)box.expandByPoint(v.fromArray(p,j*3));
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  items.push({a,b,name,key,file,box,size,center,yaw:yaw*Math.PI/2,cooldown:0});
 }
 if(!items.length)return null;
 const toOwner=new T.Matrix4(),local=new T.Vector3(),dir=new T.Vector3(),offset=new T.Vector3();
 let current=null,live=null,job=null,alt=null,target=null,due=0,closed=false;
 function restore(){
  if(alt){
   if(owner.geometry===alt)owner.geometry=original;
   alt.attributes={};alt.dispose();alt=null;
  }
  if(live){discardPiece(live);live=null;current=null;invalidate()}
 }
 function clear(){
  target=null;job?.abort();job=null;restore();
 }
 function stop(){closed=true;clear();original.removeEventListener('dispose',stop)}
 original.addEventListener('dispose',stop);
 async function mount(item){
  const task=job=new AbortController(),timer=setTimeout(()=>task.abort(),23000);
  let next;
  try{
   next=await readPiece(T,'potala/collection/'+item.file,task.signal);
   if(task!==job||target!==item||task.signal.aborted||!owner.parent||closed)return;
   const {a,b,box,size}=item;
   next.rotation.y=item.yaw;
   const measured=new T.Box3().setFromObject(next),extent=measured.getSize(new T.Vector3());
   const tight=item.key==='osbpnE'||item.key==='rU6Hbp';
   const s=tight?Math.min(size.y/extent.y,size.x/extent.x,size.z/extent.z):size.y/extent.y;
   if(!Number.isFinite(s)||s<=0||Math.max(Math.abs(extent.x*s-size.x),Math.abs(extent.z*s-size.z),Math.abs(extent.y*s-size.y))>(tight ? .04 : .015)*size.y)
    throw Error('Figure envelope changed');
   // Never re-enable a source range already replaced by another module.
   const idx=original.index?.array,n=idx?.length??original.attributes.position.count;
   const save=new Uint32Array(n-(b-a));let at=0;
   if(idx){
    for(let j=0;j<n;j++){const k=idx[j];if(k<a||k>=b)save[at++]=k}
   }else{
    for(let j=0;j<a;j++)save[at++]=j;
    for(let j=b;j<n;j++)save[at++]=j;
   }
   if(at!==save.length||(!alt&&owner.geometry!==original)||(alt&&owner.geometry!==alt))throw Error('Source already masked');
   next.position.set(item.center.x,box.min.y,item.center.z);
   next.scale.setScalar(s);next.layers.mask=owner.layers.mask;next.name=item.name+' · 近观';
   restore();
   alt=new T.BufferGeometry();alt.attributes={...original.attributes};
   alt.setIndex(new T.BufferAttribute(save,1));alt.boundingSphere=original.boundingSphere;
   owner.geometry=alt;owner.add(next);live=next;current=item;next=null;invalidate();
  }catch(e){
   if(job===task){item.cooldown=performance.now()+30000;target=null;console.warn('Keeping original sculpture',item.key,e.message)}
  }finally{
   clearTimeout(timer);discardPiece(next);if(job===task)job=null;
  }
 }
 function update(eye,forward,now=performance.now()){
  if(closed||!eye||!owner.parent||!owner.visible){if(target||live)clear();return}
  owner.updateWorldMatrix(true,false);
  toOwner.copy(owner.matrixWorld).invert();local.copy(eye).applyMatrix4(toOwner);
  if(forward)dir.copy(forward).transformDirection(toOwner);
  let best=null,limit=Infinity;
  for(const o of items){
   if(o.cooldown>now)continue;
   const dist=offset.subVectors(o.center,local).length();
   const dot=forward&&dist>.001?offset.dot(dir)/dist:1;
   if(dot<.40||dist>Math.max(2.4,Math.min(5.7,o.size.y*3.7))+(o===current ? .65 : 0))continue;
   const cost=dist*(2.7-1.7*dot)*(o===current ? .82 : 1);
   if(cost<limit){best=o;limit=cost}
  }
  if(target!==best){
   job?.abort();job=null;target=best;due=now+145;
  }
  if(now<due)return due;
  if(!target){restore();return}
  if(target!==current&&!job)mount(target);
 }
 return {update,clear,items,stop};
}

let closeStudy=null,nearTimer=0;const studyDir=T&&new T.Vector3();
function updateStudy(){
 if(!closeStudy)return;
 clearTimeout(nearTimer);
 const due=closeStudy.update(cam.position,cam.getWorldDirection(studyDir));
 if(due)nearTimer=setTimeout(schedule,Math.max(1,due-performance.now()+2));
}
function endStudy(){clearTimeout(nearTimer);closeStudy?.stop();closeStudy=null}
function cabinetShell(T,original,groups){
 if(!groups||!groups[2]?.name?.includes('八瓣莲花')||!groups[12]?.name?.includes('莲心')||!groups[13]?.name?.includes('独立展柜'))
  throw Error('P45 cabinet revision changed');
 const start=groups[2].start,end=groups[13].start;
 const incoming=original.index?.array,n=incoming?.length??original.attributes.position.count;
 const buffer=new Uint32Array(n);let count=0;
 for(let j=0;j<n;j++){
  const x=incoming?incoming[j]:j;
  if(x<start||x>=end)buffer[count++]=x;
 }
 if(!count||count%3||count===n)throw Error('P45 case mask failed');
 const g=new T.BufferGeometry();g.attributes={...original.attributes};
 g.setIndex(new T.BufferAttribute(buffer.subarray(0,count),1));
 return g;
}
function fitPiece(o,studio){
 const {radius,height,width}=o.userData.size;
 // Measure the swept cylinder, including staves, nimbus and integral bases.
 const s=studio?1.16/Math.max(width,height):Math.min(1.126/height,.497/radius);
 o.scale.setScalar(s);o.position.set(0,1.0264,0);
 return {h:height*s,r:radius*s,w:width*s};
}
const collection=(()=>{
 let host,groups,original,shell,current,job,studio=false,mode=false,slot=0,previous,dim;
 const local=(a,b)=>locale<=1?a:b;
 const title=one('造像轮展','造像輪展','仏像展示','Sculptures','불상 전시');
 const lab=one('人物、衣装与载具','人物、衣裝與載具','人形と衣装','Model studio','캐릭터와 의상');
 function element(type,parent,label=''){
  const e=document.createElement(type);e.textContent=label;
  if(type==='button')e.type='button';parent.append(e);return e;
 }
 const tray=element('div',document.body);tray.id='yn-tray';tray.hidden=true;
 const panel=element('div',tray);panel.className='glass';
 const make=(text,aria,func,parent=panel)=>{
  const b=element('button',parent,text);b.setAttribute('aria-label',aria);b.title=aria;b.onclick=func;return b;
 };
 const entry=make(title,title,()=>open(false),tray);
 const shelf=element('div',nav.querySelector('.layout'));shelf.id='yn-choices';
 sections.before(shelf);
 make(title,title,()=>open(false),shelf);make(lab,lab,()=>open(true),shelf);
 const note=element('output',tray);note.setAttribute('aria-live','polite');
 make('‹',local('上一件','Previous'),()=>pick(slot-1));
 const select=element('select',panel);select.onchange=()=>pick(select.selectedIndex);
 make('›',local('下一件','Next'),()=>pick(slot+1));
 make('↻',local('转动四十五度','Rotate 45°'),()=>{if(current){current.rotation.y+=Math.PI/4;schedule()}});
 make('◎',local('近看','Focus'),()=>focusPiece());
 make('×',local('恢复原展','Restore gallery'),()=>reset(true));
 const style=element('style',document.head);
 style.textContent=`
 #yn-choices{display:flex;gap:8px;padding:2px 18px 8px;flex:none}
 #yn-choices button,#yn-tray>button{background:#34271eee;border:1px solid #caa76788;border-radius:28px;color:#ffde9b;font-size:14px;min-height:34px;padding:4px 16px}
 #yn-tray{position:fixed;bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:4;text-align:center;max-width:98vw}
 #yn-tray[hidden],#yn-tray [hidden],body.yn-open #dock,body.yn-open #measure,body.yn-open #zoom,body:has(main.clear) #yn-tray{display:none!important}
 #yn-tray:not(.expanded){bottom:auto;top:calc(max(12px,env(safe-area-inset-top)) + 62px)}
 #yn-tray .glass{display:flex;align-items:center;justify-content:center;max-width:96vw;border-radius:28px;padding:2px 5px;background:#211c18ed;border:1px solid #bb986885}
 #yn-tray .glass button{font:22px/1 system-ui;min-width:32px;padding:0 11px;height:42px;color:#ffdfa1}
 #yn-tray button:hover{background:#72502e}
 #yn-tray select{position:static;opacity:1;color:#ffedcc;font:500 15px system-ui;background:#362b20;padding:4px;border:0;border-radius:6px;max-width:calc(95vw - 200px);height:34px;cursor:pointer}
 #yn-tray output:not(:empty){display:block;color:#ffdfa1;font-size:13px;margin:4px auto;padding:5px 14px;background:#211c18ed;border-radius:16px}
 @media(max-width:560px){#yn-tray .glass button{padding:0 5px;height:38px}#yn-tray select{max-width:calc(95vw - 175px);font-size:13px}}
 @media(max-height:470px){#yn-tray{bottom:max(6px,env(safe-area-inset-bottom))}#yn-choices button{min-height:26px;font-size:12px}#yn-choices{padding:0 10px 5px}}
 `;
 function focusPiece(){
  if(!current||!dim)return;
  measureMode(false);stopTour();paused=null;keys.clear();
  const {r,h,w}=dim,aspect=Math.max(.25,canvas.clientWidth/Math.max(canvas.clientHeight,1));
  const extent=Math.max(h,Math.min(2*r,1.3*w)/Math.max(.38,Math.min(1.62,aspect)))*Math.max(1,Math.min(1.24,420/canvas.clientHeight));
  orbit.set(0,1.0264+h*.52,0);
  cam.position.set(0,orbit.y+h*.097,r+extent*1.88);
  cam.lookAt(orbit);fit=Math.tan(Math.PI/9)/Math.tan(views[view].fov*Math.PI/360);schedule();
 }
 function begin(isStudio,key){
  reset(false);
  studio=isStudio;mode=true;previous=view;measureMode(false);stopTour();
  tray.hidden=false;tray.classList.add('expanded');entry.hidden=true;panel.hidden=false;
  document.body.classList.add('yn-open');select.replaceChildren();select.setAttribute('aria-label',studio?lab:title);
  const items=studio?showList.slice(60):showList.slice(0,60);
  items.forEach((row,i)=>element('option',select,String(i+1).padStart(2,'0')+' / '+items.length+'   '+local(row[1],row[2])));
  pick(Math.max(0,items.findIndex(row=>row[0]===key)));
 }
 function open(isStudio,key){
  if(nav.open)nav.close();
  if(index===45&&host===mesh&&host&&!loading)begin(isStudio,key);
  else load(45,0,{isStudio,key});
 }
 async function pick(n){
  const length=studio?5:60;slot=(n+length)%length;select.selectedIndex=slot;
  const [tag,cn,en,file]=showList[slot+(studio?60:0)];
  job?.abort();const task=job=new AbortController(),owner=host;
  note.textContent=local('载入中…','Loading…');const timer=setTimeout(()=>task.abort(),26000);
  let next;
  try{
   next=await readPiece(T,'potala/collection/'+file,task.signal);
   if(task!==job||owner!==mesh||owner!==host||task.signal.aborted||!mode)return;
   next.name=tag+' '+cn;
   if(!studio&&!shell)shell=cabinetShell(T,original,groups);
   dim=fitPiece(next,studio);
   if(studio){
    host.visible=false;$('name').textContent=lab;$('kicker').textContent=local('原始模型预览','Source models');
   }else host.geometry=shell;
   scene.add(next);discardPiece(current);current=next;next=null;
   note.textContent='';
   focusPiece();
  }catch(e){
   if(task===job){
    note.textContent=local('未载入，保留原画面 · 点此重试','Could not load · Retry');
    console.warn('Collection',tag,e.message);
   }
  }finally{clearTimeout(timer);discardPiece(next)}
 }
 note.onclick=()=>{if(mode&&note.textContent)pick(slot)};
 function reset(restore){
  job?.abort();job=null;discardPiece(current);current=null;
  if(host){host.visible=true;host.geometry=original}
  if(shell){shell.attributes={};shell.dispose();shell=null}
  tray.classList.remove('expanded');note.textContent='';panel.hidden=true;entry.hidden=false;
  document.body.classList.remove('yn-open');
  if(restore&&mode&&!loading){$('name').textContent=names[index];setView(previous)}
  mode=false;studio=false;schedule();
 }
 function clear(){
  reset(false);host=null;groups=null;original=null;tray.hidden=true;
 }
 function bind(obj,data,choice){
  host=obj;groups=data.groups;original=obj.geometry;tray.hidden=false;panel.hidden=true;
  if(choice)begin(choice.isStudio,choice.key);
 }
 return {bind,clear,open,active:()=>mode,focus:focusPiece};
})();

async function load(i,v,choice){
 collection.clear();endStudy();
 stopTour();paused=null;const ticket=++token;abort?.abort();abort=new AbortController();
 const signal=abort.signal;loading=true;keys.clear();points.clear();lastTap=null;
 index=i;stopTour();view=v;present(i);$('progress').hidden=false;$('retry').hidden=true;
 $('status').textContent=names[i];$('phase').textContent=words[18];$('loading').classList.remove('done');
 if(!T||!renderer||!window.PotalaData){showRenders();return}
 if(contextLost){showError(false);return}
 let timer;
 try{
  const src=window.PotalaIndex.asset('potala/'+i+'.bin.gz');
  timer=setTimeout(()=>abort.abort(),45000);
  const response=await palaceRead(src,{signal});
  if(!response.ok)throw Error('Asset HTTP '+response.status);
  let input=await response.arrayBuffer();clearTimeout(timer);
  const sig=new Uint8Array(input,0,2);
  if(sig[0]===31&&sig[1]===139){
   input=await new Response(new Response(input).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if(ticket!==token||contextLost)return;
  $('phase').textContent=words[19];
  await onPaint();if(ticket!==token||contextLost)return;
  freeModel();
  const data=window.PotalaSafety?.prepare?await PotalaSafety.prepare(input,i,signal):window.PotalaData.parse(input);
  input=null;
  if(ticket!==token||contextLost||signal.aborted)return;
  if(!data.views.length)throw Error('No viewpoint');
  $('phase').textContent=words[20];
  await onPaint();if(ticket!==token||contextLost)return;
  makeScene(data,i);delete data.preparedGrid;delete data.preparedSpans;views=data.views;
  if(i===18)views=[...views,{name:'04 · 药王坐像近观',eye:[-1.48,2.666,-1.92],target:[-1.53,2.634,-3.694],fov:54}];
  if(!i&&views.length===1)views=[...views,
    {eye:[297,164,339],target:[-19,68,-10],fov:34},
    {eye:[-190,309,-257],target:[0,64,-3],fov:41},
    {eye:[44,540,68],target:[0,38,0],fov:31}];
  loading=false;ruleButton.hidden=false;remember(i);setView(getIndex(v,views.length));draw();$('loading').classList.add('done');
  if(i===45)collection.bind(mesh,data,choice);
  closeStudy=watchSeats(T,mesh,i,data,schedule);updateStudy();
  clearTimeout(quietTimer);$('help').classList.remove('quiet');
  const mounted=mesh;
  onPaint().then(()=>window.PotalaDecorationLoader?.load(i,()=>ticket===token&&mesh===mounted&&!contextLost))
   .then(decoration=>decoration?.install(T,mounted,i,data))
   .then(changed=>{if(changed&&ticket===token&&mesh===mounted)schedule();})
   .catch(err=>console.warn('Retaining the original tour cast',err.message));
 }catch(err){
  if(ticket===token&&!contextLost){showError(true);buttonState();console.warn('Tour:',err.message)}
 }finally{clearTimeout(timer)}
}
let motion=null,dragUntil=0,settleTimer=0,underLoad=false,slowFrames=0;
function freeModel(){
 endStudy();collection.clear();
 clearTimeout(settleTimer);motion=null;underLoad=false;slowFrames=0;dragUntil=0;
 safety?.clear();safety=null;
 if(!scene)return;
 scene.traverse(o=>{if(!o.userData.palaceShared)o.geometry?.dispose();o.shadow?.dispose()});
 for(const child of scene.children)child.material?.dispose();
 scene.clear();scene=mesh=sun=null;
 renderer.renderLists?.dispose();
}
function makeScene(data,i){
 if(i&&window.PotalaSafety)safety=window.PotalaSafety.build(data);
 scene=new T.Scene();
 const g=new T.BufferGeometry();
 for(const [k,a] of [['position',data.positions],['normal',data.normals],['color',data.colors]])g.setAttribute(k,new T.BufferAttribute(a,3));
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh);
 motion=window.PotalaSafety?.bindMotion?.(T,mesh,data.motion);
 if(i){
  const mounted=mesh,inlay=window.PalaceAltars?.install(T,mounted,i,data,false);
  inlay?.userData.deerReady?.then(count=>{if(count&&mesh===mounted)schedule();});
 }
 if(i===0){
  const sky=new T.Mesh(new T.SphereGeometry(22000,38,22),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;
   void main(){vec3 n=normalize(dir);float t=clamp(n.y,0.,1.);
    vec3 c=mix(vec3(.84,.90,.94),vec3(.12,.41,.70),1.-exp(-3.9*t));
    c=mix(c,vec3(.025,.14,.37),pow(t,.9));
    c+=vec3(1.,.91,.74)*pow(max(dot(n,normalize(vec3(-.64,.42,.47))),0.),10.)*.38;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
  }));sky.renderOrder=-2;sky.frustumCulled=false;
  sky.onBeforeRender=()=>{sky.position.copy(cam.position);sky.updateMatrixWorld()};
  scene.add(sky);scene.background=new T.Color(0xc0d2df);scene.fog=new T.FogExp2(0xcddde6,.000156);
  sun=new T.DirectionalLight(0xffefcf,3.21);
  const sunDir=data.lights?.find(l=>l.type==='SUN')?.direction||[.538,-.673,-.507];
  sun.position.fromArray(sunDir).normalize().multiplyScalar(-590);sun.target.position.y=49;sun.position.y+=49;
  scene.add(sun,sun.target,new T.HemisphereLight(0xe5efff,0xd9b395,1.43));
  sun.castShadow=true;mesh.receiveShadow=mesh.castShadow=true;
  const s=sun.shadow;
  Object.assign(s.camera,{left:-243,right:243,bottom:-213,top:213,near:100,far:1160});s.camera.updateProjectionMatrix();
  s.mapSize.setScalar(low?1024:2048);s.normalBias=.166;s.bias=-.000145;
  renderer.toneMappingExposure=1.005;
 }else{
  scene.background=new T.Color(0x372324);
  scene.add(new T.HemisphereLight(0xfff1dc,0xffdace,1.12));
  const lamps=(data.lights||[]).filter(l=>l.power>0&&l.type!=='SUN').sort((a,b)=>b.power-a.power).slice(0,low?4:7);
  for(const l of lamps){
   const lamp=new T.PointLight(new T.Color(...l.color),Math.min(113,l.power*.063),0,1.96);lamp.position.fromArray(l.position);
   if(l.type==='AREA')lamp.position.addScaledVector(new T.Vector3().fromArray(l.direction),-.3);
   scene.add(lamp);
  }
  renderer.toneMappingExposure=1.18;
 }
 renderer.shadowMap.enabled=!i;renderer.shadowMap.needsUpdate=!i;
}
const orbit=T?new T.Vector3():null;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function setView(id){
 measureMode(false);
 stopTour();paused=null;
 if(loading)return;
 view=(id+views.length)%views.length;fit=1;
 const v=views[view];cam.position.fromArray(v.eye);orbit.fromArray(v.target);
 cam.near=v.near||(index?.025:.35);cam.far=v.far||(index?400:36000);
 cam.lookAt(orbit);buttonState();schedule();
}
function draw(){
 if(loading||contextLost||!scene)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const now=performance.now();
 const input=points.size||keys.size||tour;
 const moving=input||now<dragUntil;
 if(input)dragUntil=now+140;
 if(moving&&!input){
  clearTimeout(settleTimer);settleTimer=setTimeout(schedule,Math.max(1,dragUntil-now+8));
 }
 // A dedicated close-up or zoomed-in inspection always keeps the cast.
 const inspecting=index&&index!==49&&(fit<.92||view>0||cam.position?.distanceTo(orbit)<2.4);
 const cap=renderer.software?(moving?(underLoad?116640:210000):1250000):
   low?(moving?(inspecting?540000:underLoad?324000:420000):(inspecting?1450000:1000000)):
   (moving?(inspecting?1450000:underLoad?810000:1450000):3400000);
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(cap/(w*h)));
 if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w*ratio,h*ratio,false);
 cam.aspect=w/h;
 const scale=Math.min(index?1.35:3.1,Math.max(1,1.43/cam.aspect));
 cam.fov=clamp(Math.atan(Math.tan((tour?.fov??views[view].fov)*Math.PI/360)*scale*fit)*360/Math.PI,8,115);
 if(index)cam.near=Math.min(views[view].near||.025,.044/Math.hypot(1,Math.tan(cam.fov*Math.PI/360)*Math.hypot(1,cam.aspect)));
 cam.updateProjectionMatrix();
 const start=performance.now();
 updateStudy();
 if(!collection.active()&&moving&&!inspecting&&(renderer.software||low||underLoad))motion?.draw(cam,canvas.height);
 try{renderer.render(scene,cam);}finally{motion?.restore();}
 if(moving&&!underLoad){
  slowFrames=performance.now()-start>25?slowFrames+1:Math.max(0,slowFrames-1);
  if(slowFrames>=3)underLoad=true;
 }
 projectMarks();
}
function schedule(){
 if(!raf&&!loading&&!contextLost&&!document.hidden)raf=requestAnimationFrame(tick);
}
function tick(now){
 raf=0;if(loading||contextLost)return;
 const dt=clamp((now-prevTS)*.001,.004,.045);prevTS=now;
 if(tour)advanceTour(dt);
 if(keys.size){
  const d=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  const x=d('d','a'),z=d('s','w'),y=d('e','q');
  const speed=(index?2.7:clamp(cam.position.distanceTo(orbit)*.45,7,160))*dt;
  translate(x*speed,y*speed,z*speed);
  const h=d('ArrowLeft','ArrowRight'),v=d('ArrowUp','ArrowDown');
  if(h||v)rotate(h*dt*164,v*dt*164);
  schedule();
 }
 draw();
}
function translate(x,y,z){
 const move=new T.Vector3(x,0,z).applyQuaternion(cam.quaternion);move.y+=y;
 if(!index)move.y=Math.max(1.5-cam.position.y,move.y);
 if(safety)move.copy(safety.constrain(cam.position,cam.position.clone().add(move))).sub(cam.position);
 cam.position.add(move);orbit.add(move);
}
function pan(dx,dy){
 const m=2*Math.min(cam.position.distanceTo(orbit),index?6:900)*Math.tan(cam.fov*Math.PI/360)/canvas.clientHeight;
 const delta=new T.Vector3(-dx*m,dy*m,0).applyQuaternion(cam.quaternion);
 if(!index)delta.y=Math.max(1.5-cam.position.y,delta.y);
 if(safety)delta.copy(safety.constrain(cam.position,cam.position.clone().add(delta))).sub(cam.position);
 orbit.add(delta);cam.position.add(delta);
}
function rotate(dx,dy){
 const v=cam.position.clone().sub(orbit),s=new T.Spherical().setFromVector3(v);
 const factor=index?cam.fov*Math.PI/180/canvas.clientHeight:3.5/Math.max(475,canvas.clientHeight);
 s.theta-=dx*factor;s.phi=clamp(s.phi-dy*factor,.022,index?Math.PI-.022:Math.PI/2+.08);
 v.setFromSpherical(s);
 if(index||view>=route.start)orbit.copy(cam.position).sub(v);
 else {cam.position.copy(orbit).add(v);cam.position.y=Math.max(cam.position.y,1.5)}
 cam.lookAt(orbit);
}
function zoom(factor){
 dragUntil=performance.now()+140;
 if(tour)stopTour();
 if(loading)return;
 if(index||view>=route.start)fit=clamp(fit*factor,.19,1.62);
 else {
  const v=cam.position.clone().sub(orbit);v.setLength(clamp(v.length()*factor,2.4,2400));
  cam.position.copy(orbit).add(v);cam.position.y=Math.max(cam.position.y,1.5);cam.lookAt(orbit);
 }
 schedule();
}
function focus(x,y){
 const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},cam);
 const hit=ray.intersectObject(mesh,true)[0];
 if(hit&&hit.distance>cam.near*2){orbit.copy(hit.point);cam.lookAt(orbit);zoom(.73)}
}
$('older').onclick=()=>setView(view-1);$('newer').onclick=()=>setView(view+1);
$('reset').onclick=()=>setView(view);
$('closer').onclick=()=>zoom(.79);$('farther').onclick=()=>zoom(1/.79);
function quiet(){clearTimeout(quietTimer);quietTimer=setTimeout(()=>$('help').classList.add('quiet'),1400)}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{
 if(loading)return;e.preventDefault();quiet();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0013,-.42,.42)));
},{passive:false});
canvas.onpointerdown=e=>{
 if(loading||points.size>1)return;
 canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);canvas.classList.add('hold');
 points.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey,moved:0});
 if(points.size===2){lastTap=null;points.forEach(p=>p.moved=20)}
};
canvas.onpointermove=e=>{
 const p=points.get(e.pointerId);if(!p||loading)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 p.moved+=Math.hypot(dx,dy);
 if(points.size===2){
  const q=[...points.values()].find(q=>q!==p);
  const d=Math.hypot(q.x-p.x,q.y-p.y),n=Math.hypot(q.x-e.clientX,q.y-e.clientY);
  if(d>5&&n>5)zoom(d/n);
  pan(dx*.5,dy*.5);
 }else if(p.pan||e.shiftKey)pan(dx,dy);else rotate(dx,dy);
 p.x=e.clientX;p.y=e.clientY;quiet();schedule();
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 const p=points.get(e.pointerId);if(!p)return;
 points.delete(e.pointerId);if(!points.size)canvas.classList.remove('hold');
 if(!loading&&e.type==='pointerup'&&!p.pan&&p.moved<9){
  if(measuring){pickSurface(e.clientX,e.clientY);schedule();return}
  const now=performance.now();
  if(lastTap&&now-lastTap.t<360&&Math.hypot(lastTap.x-p.x,lastTap.y-p.y)<28){focus(p.x,p.y);lastTap=null}
  else lastTap={x:p.x,y:p.y,t:now};
 }else lastTap=null;
 schedule();
};
const keyOf=e=>e.key.length===1?e.key.toLowerCase():e.key;
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,select,textarea,[contenteditable]')||document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])'))return;
 const k=keyOf(e);if(loading&&!['m','PageUp','PageDown'].includes(k))return;if(tour)stopTour();
 if(collection.active()&&k==='Escape'){collection.clear();load(45,view);return}
 if(collection.active()&&k==='r'){collection.focus();return}
 if(['a','w','s','d','q','e','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)){keys.add(k);quiet();schedule()}
 else if(k==='m')openDirectory();
 else if(k==='PageDown'||k==='PageUp')stepRoom(k==='PageDown'?1:-1);
 else if(k==='r')setView(view);
 else if(k==='-'||k==='='||k==='+')zoom(k==='-'?1.16:1/1.16);
 else if(k==='Escape'){if(measuring)measureMode(false);else unmask(false)}
 else if(k==='['||k===']')setView(view+(k==='['?-1:1));
 else if(/^[1-7]$/.test(k)&&+k!==index+1)load(+k-1,0);
 else return;e.preventDefault();
});
window.addEventListener('keyup',e=>{if(keys.delete(keyOf(e)))schedule()});
function release(){stopTour();keys.clear();points.clear();canvas.classList.remove('hold');schedule()}
window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
window.addEventListener('resize',schedule);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;abort?.abort();showError(false);buttonState()});
canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;load(index,view)});
try{
 renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:'high-performance'});
 cam=new T.PerspectiveCamera();renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
}catch(err){
 renderer=null;
 // Reuse the game's CPU renderer on devices without WebGL 2. The original
 // gallery is the final fallback if a 2D drawing context also fails.
 if(T&&window.PalaceRaster&&canvas.getContext('2d',{alpha:false})){
  cam=new T.PerspectiveCamera();
  renderer=Object.assign(PalaceRaster.create(T,canvas),{
   software:true,shadowMap:{},setSize(w,h){canvas.width=Math.floor(w);canvas.height=Math.floor(h);}
  });
 }
}
const ynStart=showList.findIndex(row=>row[0]===params.get('piece'));
 if(ynStart===-1)load(index,view);else load(45,0,{isStudio:ynStart>=60,key:showList[ynStart][0]});
})();
