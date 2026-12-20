(function(){
'use strict';
const $=id=>document.getElementById(id),lng=document.documentElement.lang;
const k=Math.max(0,['zh-CN','zh-TW','ja','en','ko'].indexOf(lng)),t=(...a)=>a[k];
const close=t('关闭','關閉','閉じる','Close','닫기');
const title=t('模型与资料','模型與資料','模型と資料','The model and its sources','모형과 자료');
const note=t('模型按米建造。宫墙、远近山势和各处室内参考公开尺寸、照片和高程数据。红山基座经过整形，殿室分开展示。造像、壁画、陈设和部分结构依资料推拟，尚未逐件测绘。',
'模型以公尺建造。宮牆、山勢和各處室內參考公開尺寸、照片和高程資料。紅山基座經過整形，殿室分開展示。造像、壁畫、陳設和部分結構依資料推擬，尚未逐件測繪。',
'公開寸法、写真、標高データをもとにメートル単位で制作しました。紅山の建物周辺は整地し、室内は個別に展示しています。像や壁画、調度品、構造の一部は資料に基づく推定です。',
'This metre-scale model uses published dimensions, photographs and elevation data. The hillside under the palace is adapted to the architecture. Interiors are shown separately. Sculptures, paintings, furnishings and parts of the structure are interpretations.',
'공개 치수와 사진, 고도 자료를 토대로 미터 단위로 제작했습니다. 건물 주변의 지형을 일부 다듬었으며 실내는 따로 전시합니다. 조각과 벽화, 집기, 구조 일부는 추정 복원입니다.');
const entries=window.PotalaIndex.entries;
const records={
 50:t('二层天井四周有九间住室，可切换视角逐间查看。院落按占地面积拟为方形，各房间尺寸和陈设为推定。','二層天井四周有九間住室，可切換視角逐間查看。院落依占地面積擬為方形，各房間尺寸與陳設為推定。','二階の中庭を囲む九つの居室。視点を切り替えて各室をご覧ください。各室の寸法や調度は推定です。','Switch viewpoints to visit all nine rooms around the light well. The square footprint, room dimensions and furnishings are inferred.','시점을 전환해 중정을 둘러싼 아홉 개의 방을 둘러보세요. 평면과 각 방의 치수, 가구 배치는 추정입니다.'),
 51:t('按历史记载复原东西两壁经版架、殿后三尊铜像及两侧造像。这里呈现造像损毁前的设想，尺寸及位置为推定。','依史料重現東西兩壁經版架、殿後三尊銅像及兩側造像。此處呈現造像損毀前的設想，尺寸及位置為推定。','東西に版木棚、奥に三尊の銅像を配した往時の姿を文献から再構成。寸法と配置は推定です。','A historical interpretation of the printing hall before the sculptures were lost. The racks on the east and west walls and three bronze figures at the rear follow written accounts. Positions and sizes are estimates.','기록을 바탕으로 동서 양쪽의 경판 선반과 뒤쪽 청동상 세 점을 소실 전 모습으로 재구성했습니다. 크기와 위치는 추정입니다.'),
 52:t('底层按坛城布局，中央殿与四面各一间小殿相通。尺度、彩绘和供具位置为推定。','底層按壇城布局，中央殿與四面各一間小殿相通。尺度、彩繪和供具位置為推定。','曼荼羅形の一階。中央の堂と東西南北の四つの小堂がつながります。彩色や寸法、仏具の位置は推定です。','Four smaller chapels open onto the central hall in a mandala plan. Dimensions, painted decoration and offering placements are inferred.','만다라 배치로 중앙 법당이 동서남북의 작은 전각 네 곳과 연결됩니다. 크기와 채색, 공양구 위치는 추정입니다.'),
 0:t('115.703 米是五世灵塔金顶相对山脚水准点的记录值。此处将该基点高程暂设为局部零面。雪城墙身高 6 米，底宽 4.4 米，顶宽 2.8 米，另设女儿墙。','115.703 公尺為五世靈塔金頂相對山腳水準點的記錄值，基點高程暫設為局部零面。雪城牆身高 6 公尺，底寬 4.4 公尺，頂寬 2.8 公尺，另設女兒牆。','五世霊塔の金頂と山麓の水準点との比高を使用。水準点の高さを仮に 0 m としています。ショル城壁は胸壁を除き高さ 6 m、下幅 4.4 m、上幅 2.8 m。','The reported rise to the Fifth Dalai Lama’s gilded roof uses a foothill benchmark, provisionally set to local zero. The Shöl wall is 6 m high below the parapet and narrows from 4.4 m to 2.8 m.','5대 영탑 금정과 산기슭 수준점의 높이 차입니다. 수준점을 임시 기준면으로 사용했습니다. 쉘 성벽은 여장을 제외한 높이 6 m, 하폭 4.4 m, 상폭 2.8 m입니다.'),
 1:t('西侧宝座宽 1.80 米，进深 1.49 米，高 1.57 米。银质尊胜塔在其西南，间距推定。','西側寶座寬 1.80 公尺，進深 1.49 公尺，高 1.57 公尺。西南銀塔間距推定。','西側の玉座は幅 1.80 m、奥行 1.49 m、高さ 1.57 m。南西の銀塔までの距離は推定です。','The western throne measures 1.80 × 1.49 × 1.57 m. The silver stupa is southwest of it at an estimated distance.','서쪽 보좌는 폭 1.80 m, 깊이 1.49 m, 높이 1.57 m입니다. 남서쪽 은탑과의 거리는 추정값입니다.'),
 4:t('五世主塔采用 14.85 米，另有 12.60 米的记载。十世、十二世灵塔通高分别取 7 米、7.25 米。','五世主塔採用 14.85 公尺，另見 12.60 公尺。十世、十二世塔通高 7 公尺、7.25 公尺。','五世の塔は 14.85 m を採用。別記録では 12.60 m。十世は 7 m、十二世は 7.25 m。','The central stupa uses 14.85 m. A second account gives 12.60 m. The Tenth and Twelfth stupas stand 7 m and 7.25 m tall.','5대 영탑은 14.85 m를 적용했으며 12.60 m 기록도 있습니다. 10대와 12대 영탑은 7 m, 7.25 m입니다.'),
 5:t('法王洞刊载平面图的北、西壁读数为 5.592 和 4.481 米，西白塔高 2.48 米。角度和双塔位置为推定。','北、西壁圖面讀數為 5.592 和 4.481 公尺，西白塔高 2.48 公尺。夾角與雙塔位置為推定。','図面の北壁は 5.592 m、西壁は 4.481 m。西の白塔は 2.48 m。角度や塔の位置は推定。','Plan readings are 5.592 m north and 4.481 m west. The western white stupa is 2.48 m high. Corner angles and stupa locations are inferred.','도면상 북벽 5.592 m, 서벽 4.481 m, 서쪽 백탑 높이 2.48 m입니다. 벽 각도와 탑 위치는 추정값입니다.'),
 19:t('北魏弥勒像通高 30 厘米，底宽 13.5 厘米，展台位置推定。','北魏彌勒像通高 30 公分，底寬 13.5 公分，展臺位置推定。','北魏の弥勒像は高さ 30 cm、底幅 13.5 cm。展示位置は推定。','The Northern Wei Maitreya stands 30 cm tall on a 13.5 cm wide base. Its display position is inferred.','북위 미륵상 높이 30 cm, 밑면 폭 13.5 cm입니다. 전시 위치는 추정값입니다.'),
 40:t('文献只给出室内面积和四壁十余层经架。长宽按模型原比例分配，书架取十一层。','文獻記載室內面積及四壁十餘層經架。長寬比例推定，書架取十一層。','記録を基に床面積と四面の経架を再現。縦横比は推定で、経架は 11 段としました。','The source gives the floor area and more than ten tiers of shelves on four walls. The aspect ratio is inferred, with eleven tiers modeled.','기록은 바닥 면적과 사방의 10여 단 경판장을 명시합니다. 가로세로 비율은 추정했으며 11단으로 구성했습니다.')
};

const dims=entries.map(e=>e.measure);
const gaps=t('采用独立视角展示。登宫路线在东门处切换到庭院。殿间距和内部陈设含推拟，未覆盖全宫。','採用獨立視角展示。登宮路線在東門處切換到庭院。殿間距和內部陳設含推擬，未涵蓋全宮。','東門で中庭の視点に切り替わります。殿堂の間隔と調度品は推定を含み、全室の復元ではありません。','The ascent cuts from the East Gate to the courtyard. Room spacing and furnishings are inferred. This selection covers part of the palace.','동문에서 안뜰로 시점이 바뀝니다. 전각 간격과 집기는 추정한 부분이 있으며 궁전 일부만 구현했습니다.');
const dlg=document.createElement('dialog');dlg.id='pt-detail';document.body.append(dlg);
const css=document.createElement('style');css.textContent=`
#pt-detail{background:#191d20;color:#f6f1e5;border:1px solid #d6b77775;padding:0;max-height:90dvh;width:min(92vw,614px);max-width:none;border-radius:16px;box-shadow:0 14px 60px #0008;overflow:auto;margin:auto}
#pt-detail::backdrop{background:#07080bd6}
#pt-detail .cap{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 10px 10px 22px;background:#191d20f0;position:sticky;top:0}
#pt-detail strong{font:600 19px/1.3 var(--serif);color:var(--gold)}
#pt-detail p{margin:0 24px 18px;font-size:16px;line-height:1.7}
#pt-detail a{color:var(--gold);display:inline-block;margin:0 15px 4px 0}
#pt-detail small{display:block;font-size:13px;line-height:1.55;color:#c0bab0;padding:0 24px 24px}
#pt-detail.big{background:#0d0f12;width:min(97vw,1800px);max-height:98dvh;border-radius:9px}
#pt-detail.big .cap{padding-block:4px}
#pt-detail img{object-fit:contain;width:100%;height:min(calc(98dvh - 52px),54.5vw);display:block;cursor:zoom-in}
#pt-detail img.zoom{object-fit:unset;height:auto;width:max(160%,1350px);cursor:zoom-out}
#pt-detail .photo{overflow:auto;max-height:calc(98dvh - 52px)}
#pt-detail .cap span{white-space:nowrap;font-variant-numeric:tabular-nums;font-size:14px}
#pt-detail .cap button{font-size:26px;line-height:1}
#pt-detail .cap :nth-child(2){margin-left:auto}
@media(max-width:520px){#pt-detail strong{font-size:15px}#pt-detail .cap{padding-left:12px;gap:1px}}
`;document.head.append(css);
function add(to,kind,txt,cls){
 const el=document.createElement(kind);el.textContent=txt||'';if(cls)el.className=cls;to.append(el);return el;
}
function button(to,txt,label,cb){
 const b=add(to,'button',txt);b.type='button';b.onclick=cb;b.setAttribute('aria-label',label);b.title=label;return b;
}
function topBar(heading,photo){
 dlg.replaceChildren();dlg.className=photo?'big':'';dlg.setAttribute('aria-label',heading);
 const bar=add(dlg,'div','','cap');add(bar,'strong',heading);return bar;
}
function reveal(bar){button(bar,'×',close,()=>dlg.close());dlg.showModal()}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
window.potalaInfo=i=>{
 const bar=topBar(title);dlg.onkeydown=null;
 add(dlg,'p',$('name').textContent+'　'+dims[i]);if(records[i])add(dlg,'p',records[i]);add(dlg,'p',note);add(dlg,'p',gaps);
 const links=add(dlg,'p');
 for(const [label,url] of [
 [t('金顶记录','金頂記錄','金頂の比高','Roof height','금정 높이'),'https://wlt.xizang.gov.cn/xwzx_69/jdxw/201801/t20180131_114985.html'],
 [t('城墙截面','城牆截面','城壁断面','Wall section','성벽 단면'),'https://www.xzxw.com/lyrw/2015-03/21/content_1285780.html'],
 [t('弥勒像','彌勒像','弥勒像','Maitreya','미륵상'),'https://www.chinanews.com.cn/dxw/2026/08-07/10673624.shtml'],
 [t('佛塔尺寸','佛塔尺寸','仏塔の寸法','Stupa dimensions','불탑 치수'),'https://www.fjdh.cn/wumin/2009/10/06560792120.html'],
 [t('殿堂尺寸','殿堂尺寸','殿堂の寸法','Hall dimensions','전당 치수'),'https://www.tibetol.cn/2013/04/19/b7f65069ba8e11eeb3d00c42a1e8003a.html'],
 [t('法王洞平面','法王洞平面','法王洞平面図','Cave plan','법왕동 평면도'),'https://www.zangx.com/uploads/ueditor/file/20220525/1653468774.pdf'],
 [t('造像与灵塔','造像與靈塔','仏像と霊塔','Sculpture and stupas','조각 및 영탑'),'https://www.tibetol.cn/2013/07/04/b7f65804ba8e11eeb3d00c42a1e8003a.html'],
 [t('珍宝馆','珍寶館','珍宝館','Treasury','보물관'),'https://www.tibetology.ac.cn/2025-01/07/content_43005890.htm'],
 [t('木构试件','木構試件','木造の試験体','Timber specimen','목조 시험체'),'https://pubs.cstam.org.cn/data/article/em/preview/pdf/2023-0593.pdf#page=4'],
 [t('雪城','雪城','ショル','Shöl','쉘'),'https://wlt.xizang.gov.cn/xccx/lytg/202609/t20260916_559291.html'],
 ['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'],
 ['Copernicus DEM GLO-30','https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM']]){
  const a=add(links,'a',label+' ↗');a.target='_blank';a.rel='noopener noreferrer';a.href=url;
 }
 add(dlg,'small','produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.');
 reveal(bar);
};
window.openBeauty=i=>{
 const bar=topBar($('name').textContent+'  ·  Cycles',true),album=i?[entries[i].image,window.PotalaIndex.asset('potala/d'+i+'.webp'),...(i===5?[window.PotalaIndex.asset('potala/cave.webp')]:[])]:[0,14,15,16,17,12,7,8,13,9,10,11].map(n=>window.PotalaIndex.asset('potala/'+n+'.webp'));
 const countByRoom={50:10,51:5,52:6};
 for(let n=2;n<countByRoom[i];n++)album.push(window.PotalaIndex.asset('potala/v'+i+'-'+n+'.webp'));
 const photo=add(dlg,'div','','photo'),image=add(photo,'img');let pos=0,count;
 const change=step=>{pos=(pos+step+album.length)%album.length;image.className='';palacePicture(image,album[pos]);image.alt=$('name').textContent+' · '+(pos+1);if(count)count.textContent=(pos+1)+' / '+album.length};
 image.onclick=()=>image.classList.toggle('zoom');
 if(album.length>1){
  button(bar,'‹',$('older').title,()=>change(-1));count=add(bar,'span');button(bar,'›',$('newer').title,()=>change(1));
 }
 dlg.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){change(e.key==='ArrowRight'?1:-1);e.preventDefault()}};
 change(0);reveal(bar);
};
for(const id of ['beauty','credits']){$(id).hidden=false;$(id).parentNode.hidden=false}
})();
