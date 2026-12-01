(() => {
  'use strict';
  window.TempleShengbei={create(options){
  const T=options.THREE;
  const ROOM_API='https://yinian-temple-rooms.higgsfield.app';
  const VISITOR_KEY='quiet-temple-visitor-v1';
  const TOKEN_KEY='quiet-temple-fortune-key-v1';
  const PAGE_SIZE=10;
  const labels={
    'zh-CN':{
      title:'圣杯问事',subtitle:'心有所问，可静心一问。',hint:'请先安住片刻，再选择所问之事。',
      categories:{wealth:'财运',career:'事业',love:'感情',study:'学业',family:'家庭',travel:'出行',wish:'心愿',peace:'平安',custom:'自定义'},
      question:'想问的事情',placeholder:'写下你心中的疑问（最多60字）',draw:'开始掷杯',throwAgain:'再掷一次',
      askTab:'问事',historyTab:'历史记录',close:'返回大殿',loading:'正在请示…',rolling:'圣杯正在掷出…',
      noQuestion:'请先写下想问的事情。',failed:'暂时无法完成，请检查网络后重试。',
      result:{sheng:'圣杯',xiao:'笑杯',yin:'阴杯'},
      meaning:{sheng:'此问得应，宜顺势而行。',xiao:'此问未明，静心再思。',yin:'此时不宜，宜缓一步。'},
      convex:'凸面朝上',flat:'平面朝上',left:'左杯',right:'右杯',
      count:n=>'第 '+n+' 次掷杯',throwCount:n=>'本次已掷 '+n+' 次',
      continue:'笑杯未明，可再掷一次。',ended:'本次问事已结束。',
      note:'圣杯问事是传统民俗文化体验，仅供休闲参考，不预测真实命运，也不替代专业意见。',
      emptyHistory:'还没有问事记录。静心一问，记录会留在这里。',
      page:(a,b)=>'第 '+a+' / '+b+' 页',previous:'上一页',next:'下一页',again:'再问一事',
      historyEmpty:'暂无记录',customNeeded:'请先写下问题。',network:'佛堂服务暂时不可用，请稍后重试。',
      status:'问事已记录',historyQuestion:'所问之事',throws:'掷杯过程'
    },
    'zh-TW':{
      title:'聖杯問事',subtitle:'心有所問，可靜心一問。',hint:'請先安住片刻，再選擇所問之事。',
      categories:{wealth:'財運',career:'事業',love:'感情',study:'學業',family:'家庭',travel:'出行',wish:'心願',peace:'平安',custom:'自訂'},
      question:'想問的事情',placeholder:'寫下心中的疑問（最多60字）',draw:'開始擲杯',throwAgain:'再擲一次',
      askTab:'問事',historyTab:'歷史記錄',close:'返回大殿',loading:'正在請示…',rolling:'聖杯正在擲出…',
      noQuestion:'請先寫下想問的事情。',failed:'暫時無法完成，請檢查網路後再試。',
      result:{sheng:'聖杯',xiao:'笑杯',yin:'陰杯'},
      meaning:{sheng:'此問得應，宜順勢而行。',xiao:'此問未明，靜心再思。',yin:'此時不宜，宜緩一步。'},
      convex:'凸面朝上',flat:'平面朝上',left:'左杯',right:'右杯',
      count:n=>'第 '+n+' 次擲杯',throwCount:n=>'本次已擲 '+n+' 次',
      continue:'笑杯未明，可再擲一次。',ended:'本次問事已結束。',
      note:'聖杯問事是傳統民俗文化體驗，僅供休閒參考，不預測真實命運，也不取代專業意見。',
      emptyHistory:'還沒有問事記錄。靜心一問，記錄會留在這裡。',
      page:(a,b)=>'第 '+a+' / '+b+' 頁',previous:'上一頁',next:'下一頁',again:'再問一事',
      historyEmpty:'暫無記錄',customNeeded:'請先寫下問題。',network:'佛堂服務暫時無法使用，請稍後再試。',
      status:'問事已記錄',historyQuestion:'所問之事',throws:'擲杯過程'
    },
    en:{
      title:'Moon-Block Divination',subtitle:'Pause, settle your mind, and ask.',hint:'Take a quiet moment before choosing a question.',
      categories:{wealth:'Fortune',career:'Work',love:'Relationships',study:'Study',family:'Family',travel:'Travel',wish:'Wish',peace:'Well-being',custom:'Custom'},
      question:'Your question',placeholder:'Write a question (up to 60 characters)',draw:'Cast the blocks',throwAgain:'Cast again',
      askTab:'Ask',historyTab:'History',close:'Return to the hall',loading:'Preparing the reading…',rolling:'The blocks are being cast…',
      noQuestion:'Please write your question first.',failed:'Could not complete the request. Check your connection and retry.',
      result:{sheng:'Sacred Pair',xiao:'Laughing Pair',yin:'Negative Pair'},
      meaning:{sheng:'A favorable response. Proceed with care and steady steps.',xiao:'The answer is unclear. Pause and reflect.',yin:'The timing is not right. Consider waiting.'},
      convex:'Rounded side up',flat:'Flat side up',left:'Left block',right:'Right block',
      count:n=>'Cast '+n,countThrow:n=>n+' casts so far',throwCount:n=>n+' casts so far',
      continue:'The answer is unclear. You may cast again.',ended:'This reading is complete.',
      note:'A traditional cultural experience for reflection only. It does not predict fate or replace professional advice.',
      emptyHistory:'No readings yet. Your readings will be kept here.',
      page:(a,b)=>'Page '+a+' of '+b,previous:'Previous',next:'Next',again:'Ask another question',
      historyEmpty:'No records',customNeeded:'Please write a question.',network:'The temple service is temporarily unavailable.',
      status:'Reading saved',historyQuestion:'Question',throws:'Casts'
    },
    ja:{
      title:'聖杯占い',subtitle:'心を静めて、ひとつ問いかけましょう。',hint:'少し心を落ち着けてから、質問を選んでください。',
      categories:{wealth:'金運',career:'仕事',love:'恋愛',study:'学業',family:'家庭',travel:'旅行',wish:'願い',peace:'平安',custom:'自由質問'},
      question:'質問',placeholder:'質問を入力してください（60文字まで）',draw:'聖杯を投げる',throwAgain:'もう一度投げる',
      askTab:'質問',historyTab:'履歴',close:'本堂へ戻る',loading:'お伺いしています…',rolling:'聖杯を投げています…',
      noQuestion:'質問を入力してください。',failed:'通信できませんでした。接続を確認してください。',
      result:{sheng:'聖杯',xiao:'笑杯',yin:'陰杯'},
      meaning:{sheng:'良い兆しです。落ち着いて一歩ずつ進みましょう。',xiao:'答えはまだ明らかではありません。心を整えましょう。',yin:'今は控え、時機を待つのがよさそうです。'},
      convex:'丸い面が上',flat:'平らな面が上',left:'左の杯',right:'右の杯',
      count:n=>'第'+n+'回',throwCount:n=>n+'回投げました',
      continue:'笑杯です。もう一度投げることができます。',ended:'今回の問いは終了しました。',
      note:'伝統文化を楽しむための体験です。運命を予言するものではなく、専門的な助言に代わるものでもありません。',
      emptyHistory:'まだ記録はありません。問いの記録はここに残ります。',
      page:(a,b)=>a+' / '+b+'ページ',previous:'前へ',next:'次へ',again:'別の質問をする',
      historyEmpty:'記録なし',customNeeded:'質問を入力してください。',network:'お寺のサービスは一時的に利用できません。',
      status:'記録しました',historyQuestion:'質問',throws:'投げた結果'
    },
    ko:{
      title:'성배 점괘',subtitle:'잠시 마음을 가라앉히고 물어보세요.',hint:'차분히 숨을 고른 뒤 질문을 선택하세요.',
      categories:{wealth:'재물',career:'일',love:'인연',study:'학업',family:'가족',travel:'여행',wish:'소원',peace:'평안',custom:'직접 질문'},
      question:'질문',placeholder:'질문을 입력하세요 (최대 60자)',draw:'성배 던지기',throwAgain:'다시 던지기',
      askTab:'질문',historyTab:'기록',close:'법당으로 돌아가기',loading:'답을 기다리는 중…',rolling:'성배를 던지는 중…',
      noQuestion:'질문을 먼저 입력하세요.',failed:'요청을 완료할 수 없습니다. 연결을 확인해 주세요.',
      result:{sheng:'성배',xiao:'소배',yin:'음배'},
      meaning:{sheng:'좋은 응답입니다. 차분하고 꾸준하게 나아가세요.',xiao:'아직 답이 분명하지 않습니다. 마음을 가라앉히세요.',yin:'지금은 서두르지 말고 때를 기다리세요.'},
      convex:'둥근 면이 위',flat:'평평한 면이 위',left:'왼쪽 잔',right:'오른쪽 잔',
      count:n=>n+'번째 던지기',throwCount:n=>n+'회 던짐',
      continue:'소배입니다. 한 번 더 던질 수 있습니다.',ended:'이번 질문이 끝났습니다.',
      note:'전통 민속 문화를 체험하는 콘텐츠입니다. 운명을 예언하거나 전문적인 조언을 대신하지 않습니다.',
      emptyHistory:'아직 기록이 없습니다. 질문 기록이 여기에 보관됩니다.',
      page:(a,b)=>a+'/'+b+' 페이지',previous:'이전',next:'다음',again:'다른 질문하기',
      historyEmpty:'기록 없음',customNeeded:'질문을 입력하세요.',network:'법당 서비스를 일시적으로 사용할 수 없습니다.',
      status:'기록 저장됨',historyQuestion:'질문',throws:'던진 결과'
    }
  };
  const copy={
    wealth:{
      sheng:['财路渐明，经营之事可按计划稳步推进。','眼前有可把握的机会，宜先核实条件与细节。','积累已有所成，适合把准备落实为行动。','合作与往来有继续发展的空间，重在诚信。'],
      xiao:['财事仍有变化，当前信息尚不足以定论。','先厘清收支、成本与风险，再作决定。','机会与条件尚未完全吻合，不妨多观察。','不要只听一时消息，核实来源更为重要。'],
      yin:['眼下不宜冒进，尤其避免超出能力的投入。','先守住已有成果，重新检查计划与风险。','若条件不成熟，暂缓决定并无不可。','不要因急于求成而承担不必要的负担。']
    },
    career:{
      sheng:['所谋之事有推进空间，适合按步骤落实。','新的机会值得认真评估，先做好准备。','已有努力正在积累，宜持续打磨能力。','合作沟通有望打开局面，保持务实态度。'],
      xiao:['事业方向尚需厘清，先确认真正的目标。','资源、时间与责任尚未完全明确。','不妨多听取可靠意见，再决定下一步。','眼下仍有变化，适合先观察而非仓促承诺。'],
      yin:['当前条件不足，重大决定宜暂缓。','先补足准备与资源，再重新评估计划。','不要因压力而仓促接受不合适的安排。','调整节奏，避免把短期困难看成最终结论。']
    },
    love:{
      sheng:['情意贵在真诚，双方愿意沟通便有经营空间。','关系可望向前，宜多表达理解与尊重。','珍惜眼前的信任，以行动回应彼此心意。','若有误会，坦诚沟通有助于化解隔阂。'],
      xiao:['彼此心意尚未明朗，不妨多听、多理解。','关系仍在变化，暂时不必急于下结论。','先确认双方真正的期待，再谈未来安排。','给彼此一点空间，让沟通自然发生。'],
      yin:['眼下不宜勉强，尊重双方真实感受。','若沟通带来压力，先暂停争执与追问。','关系需要双方共同经营，不必独自承担。','先照顾好自己，再判断是否继续投入。']
    },
    study:{
      sheng:['积累已有所成，保持规律学习会有收获。','当前方向值得继续，宜把大目标拆成小步骤。','专注基础与复习，成果来自持续努力。','适合整理知识体系，逐步补齐薄弱环节。'],
      xiao:['学习方法或目标仍需调整，先找出薄弱处。','进度尚未稳定，宜重新安排时间。','不妨换一种方法验证理解是否扎实。','先明确重点，避免同时追逐太多目标。'],
      yin:['当前安排可能不够合理，宜调整节奏。','不必急于求成，先保证休息与专注。','遇到困难时寻求老师或同伴帮助。','暂缓无效的重复练习，重新规划学习方法。']
    },
    family:{
      sheng:['家和贵在沟通，多一分理解便多一分安稳。','适合主动关心家人，把心意落实在日常。','家庭事务有望逐步理顺，耐心商量。','彼此支持是最大的力量，珍惜相处时光。'],
      xiao:['家庭事务尚有未说清之处，宜耐心沟通。','每个人的想法不同，先听完再回应。','不必急着分出对错，先弄清彼此需要。','若有安排未定，可先把事实与责任列清楚。'],
      yin:['暂时不要激化矛盾，先冷静下来。','给彼此空间，避免在情绪中作重大决定。','先处理眼前最实际的问题，再谈长远安排。','必要时寻求可信赖的第三方协助沟通。']
    },
    travel:{
      sheng:['行程可以继续准备，出发前做好核对。','路线安排有可行之处，宜留足时间。','同行沟通顺畅，提前确认细节更安心。','出行重在稳妥，按计划逐项落实。'],
      xiao:['时间或安排尚有变化，出发前再次确认。','交通与天气信息仍需核实。','行程细节未完全确定，宜准备备用方案。','先确认同行者、票务与住宿信息。'],
      yin:['当前条件不理想，可考虑延期或调整路线。','不要赶时间，安全应放在首位。','若天气或交通有风险，及时改变安排。','避免在信息不明时匆忙出发。']
    },
    wish:{
      sheng:['心愿有可努力之处，贵在坚持与实际行动。','目标逐渐清楚，适合从最小的一步开始。','愿望若有具体计划，便更容易靠近。','保持善意与耐心，持续行动比空等更重要。'],
      xiao:['愿望仍需进一步明确，先分清真正重要的目标。','条件尚在变化，不妨把计划再整理一次。','把愿望拆成可执行的小步骤，会更清晰。','若有多个选择，先确定最在意的那一个。'],
      yin:['目前条件尚未成熟，先积累力量。','暂缓强求，给计划留出调整空间。','若方向不合适，改变路径不代表放弃。','先做好能掌握的部分，再等待下一步。']
    },
    peace:{
      sheng:['愿你心安身安，照顾好自己与身边的人。','日常安排渐趋平稳，继续保持良好习惯。','平安来自细心与准备，记得适时休息。','多留意身边的人与事，平常心最珍贵。'],
      xiao:['近期宜保持平常心，留意生活节奏。','有些事情尚不明朗，先照顾好日常起居。','若感到疲惫，不妨放慢脚步并寻求支持。','把注意力放回当下可做的小事。'],
      yin:['提醒自己放慢脚步，留意现实风险。','避免勉强自己，身体不适应及时就医。','出行与日常活动注意安全，别冒险逞强。','遇到困难时及时向可信赖的人求助。']
    },
    custom:{
      sheng:['所问之事已有可行之机，宜把目标化为具体行动。','眼前存在可尝试的方向，先从可控的一步开始。','若条件经过核实，可稳步推进并持续复盘。','把诚意、准备与耐心放在一起，事情更易向前。'],
      xiao:['问题可能还有未尽之处，先把真正关心的部分说清。','当前信息不足，宜多核实事实再作判断。','可以把问题拆成几个具体环节，逐一观察。','暂缓下结论，待条件更清楚时再评估。'],
      yin:['当前不宜强求，先检查风险与现实条件。','若行动代价过高，可先暂停并寻找替代方案。','为自己留出余地，避免仓促作出不可逆决定。','先处理能够掌握的部分，再考虑后续安排。']
    }
  };
  const endings={
    sheng:['宜稳步推进，先核实条件，再付诸行动。','机会虽有，仍须量力而行，不可急于求成。','以诚意和耐心为本，踏实经营方能长久。'],
    xiao:['可先把问题拆开，厘清真正需要决定的部分。','待信息更完整、心念更清楚后再作判断。','不妨暂缓片刻，听取可靠意见，再看下一步。'],
    yin:['先暂停高风险或不可逆的决定，重新检查条件。','不必强求，调整计划并为自己留出余地。','把安全、现实条件与长远影响放在首位。']
  };
  const audio=options.audio;
  const state={dialog:null,mode:'ask',category:'wealth',session:null,lastThrow:null,message:'',history:[],historyPage:0,historyPages:1,historyTotal:0,loading:false,animating:false,error:'',auth:false,csrf:'',visitorId:'',visitorToken:'',refs:null};
  let root=null,cups=[],shadows=[],animation=null,disposed=false;
  const originalFetch=window.fetch.bind(window);
  const locale=()=>{const value=window.TempleI18n?.locale||document.documentElement.lang||'zh-CN';return labels[value]?value:(String(value).startsWith('zh')?'zh-CN':'en');};
  const L=()=>labels[locale()];
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  function randomHex(bytes){return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),n=>n.toString(16).padStart(2,'0')).join('');}
  function identity(){
    try{
      let id=localStorage.getItem(VISITOR_KEY);
      if(!id||!/^[a-zA-Z0-9_-]{16,80}$/.test(id)){id=typeof crypto.randomUUID==='function'?crypto.randomUUID():randomHex(24);localStorage.setItem(VISITOR_KEY,id);}
      let token=localStorage.getItem(TOKEN_KEY);
      if(!token||!/^[\da-f]{64}$/i.test(token)){token=randomHex(32);localStorage.setItem(TOKEN_KEY,token);}
      state.visitorId=id;state.visitorToken=token;
    }catch(_){state.visitorId=typeof crypto.randomUUID==='function'?crypto.randomUUID():randomHex(24);state.visitorToken=randomHex(32);}
  }
  function url(path){return new URL(path,ROOM_API);}
  async function api(path,options={}){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await originalFetch(url(path),{cache:'no-store',credentials:'include',...options,signal:controller.signal});
      const raw=await response.text();let data={};
      try{data=raw?JSON.parse(raw):{};}catch(_){throw new Error(L().failed);}
      if(!response.ok)throw new Error(data.message||L().failed);
      return data;
    }catch(error){if(error?.name==='AbortError')throw new Error(L().failed);throw error;}
    finally{clearTimeout(timer);}
  }
  async function refreshAuth(){
    try{
      const data=await api('/api/auth/me');
      state.auth=!!data.authenticated;state.csrf=state.auth?(data.csrfToken||''):'';
    }catch(_){state.auth=false;state.csrf='';}
  }
  function ownerPayload(){
    const value={visitorId:state.visitorId,visitorToken:state.visitorToken};
    return value;
  }
  function headers(){
    const value={'Content-Type':'application/json'};
    if(state.auth&&state.csrf)value['X-CSRF-Token']=state.csrf;
    return value;
  }
  function resultText(result){return L().result[result]||result;}
  function meaning(result,category,id){
    const group=copy[category]||copy.custom,base=group[result]||group.xiao;
    let seed=0;for(const ch of String(id||''))seed=(seed+ch.charCodeAt(0))%997;
    const index=seed%12;
    return base[index%4]+endings[result][Math.floor(index/4)];
  }
  function faceName(face){return face==='convex'?L().convex:L().flat;}
  function buildModel(T,layout,world,audio){
    const tx=-13.2,tz=-4.95,topY=.025,rootGroup=new T.Group();
    rootGroup.name='Ksitigarbha Shengbei throwing mat';rootGroup.position.set(tx,topY,tz);world.interiorRoot.add(rootGroup);
    const grain=document.createElement('canvas');grain.width=512;grain.height=128;const ctx=grain.getContext('2d');
    const gradient=ctx.createLinearGradient(0,0,0,128);gradient.addColorStop(0,'#71302a');gradient.addColorStop(.45,'#8a4033');gradient.addColorStop(1,'#57251f');ctx.fillStyle=gradient;ctx.fillRect(0,0,512,128);
    let seed=4217;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<78;i++){const y=rnd()*128;ctx.strokeStyle=i%5===0?'rgba(238,184,125,.16)':'rgba(35,12,9,'+(0.05+rnd()*.13)+')';ctx.lineWidth=.5+rnd()*2;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(120,y-7+rnd()*14,350,y-6+rnd()*12,512,y-5+rnd()*10);ctx.stroke();}
    for(let i=0;i<4;i++){const x=35+rnd()*440,y=15+rnd()*98;ctx.strokeStyle='rgba(43,17,12,.2)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,8+rnd()*9,2+rnd()*4,rnd(),0,Math.PI*2);ctx.stroke();}
    const texture=new T.CanvasTexture(grain);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const wood=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.72,metalness:.015});
    const edge=new T.MeshStandardMaterial({color:0x4c211d,roughness:.82});
    const shape=new T.Shape();shape.moveTo(-.235,-.085);shape.quadraticCurveTo(-.16,-.075,0,-.075);shape.quadraticCurveTo(.16,-.075,.235,-.085);shape.quadraticCurveTo(.205,.075,0,.087);shape.quadraticCurveTo(-.205,.075,-.235,-.085);
    // The crescent footprint lies flat on the altar. The lower face is flat;
    // a separate half-dome makes the upper face convex, so flipping the block
    // visibly distinguishes the traditional convex and flat faces.
    const geometry=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.006,bevelThickness:.006,curveSegments:28});
    geometry.rotateX(-Math.PI/2);
    const plaqueCanvas=document.createElement('canvas');plaqueCanvas.width=512;plaqueCanvas.height=96;const pc=plaqueCanvas.getContext('2d');
    pc.fillStyle='#38251e';pc.fillRect(0,0,512,96);pc.strokeStyle='#c7a36a';pc.lineWidth=4;pc.strokeRect(7,7,498,82);pc.fillStyle='#e4cc9d';pc.textAlign='center';pc.textBaseline='middle';pc.font='bold 46px serif';pc.fillText('圣 杯 问 事',256,48);
    const plaqueMap=new T.CanvasTexture(plaqueCanvas);plaqueMap.colorSpace=T.SRGBColorSpace;
    const plaqueMat=new T.MeshStandardMaterial({map:plaqueMap,roughness:.8});
    const matBase=new T.Mesh(new T.BoxGeometry(1.45,.035,.92),edge);matBase.position.set(0,.015,0);rootGroup.add(matBase);
    const matTop=new T.Mesh(new T.PlaneGeometry(1.38,.85),new T.MeshStandardMaterial({color:0x75463a,roughness:.96}));matTop.rotation.x=-Math.PI/2;matTop.position.set(0,.034,0);rootGroup.add(matTop);
    const plaque=new T.Mesh(new T.BoxGeometry(.92,.16,.035),edge);plaque.position.set(0,.18,-.48);rootGroup.add(plaque);
    const plaqueFace=new T.Mesh(new T.PlaneGeometry(.85,.11),plaqueMat);plaqueFace.position.set(0,.18,-.459);rootGroup.add(plaqueFace);
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sc=shadowCanvas.getContext('2d');
    const sg=sc.createRadialGradient(32,32,2,32,32,31);sg.addColorStop(0,'rgba(20,12,8,.30)');sg.addColorStop(.55,'rgba(20,12,8,.13)');sg.addColorStop(1,'rgba(20,12,8,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);
    const shadowMap=new T.CanvasTexture(shadowCanvas);
    const shadowMat=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.85,polygonOffset:true,polygonOffsetFactor:-1});
    for(let i=0;i<2;i++){
      const group=new T.Group();group.name=(i===0?'Left':'Right')+' traditional moon block';
      const mesh=new T.Mesh(geometry,wood);mesh.name=group.name+' flat-bottom redwood body';mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
      const domeGeometry=new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2);
      const dome=new T.Mesh(domeGeometry,wood);dome.name=group.name+' rounded convex face';dome.scale.set(.235,.043,.085);dome.position.y=.075;dome.castShadow=dome.receiveShadow=true;group.add(dome);
      const line=new T.Mesh(new T.TorusGeometry(.045,.0022,5,24),new T.MeshStandardMaterial({color:0x5d2a24,roughness:.7}));
      line.rotation.x=-Math.PI/2;line.scale.set(1.5,1,1);line.position.set(0,.076,0);group.add(line);
      group.position.set(i===0?-.255:.255,.0715,-.015);group.rotation.y=i===0?-.08:.08;rootGroup.add(group);
      const shadow=new T.Mesh(new T.PlaneGeometry(.57,.28),shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.set(group.position.x,.008,group.position.z);shadow.renderOrder=2;rootGroup.add(shadow);
      cups.push({group,mesh,shadow,baseX:group.position.x,baseZ:group.position.z,baseY:group.position.y,targetFace:'convex'});
      shadows.push(shadow);
    }
    return {root:rootGroup,table:{x:tx,z:tz,topY,halfWidth:.72,halfDepth:.46},dispose(){
      rootGroup.traverse(o=>{if(o.isMesh&&o!==cups[0]?.mesh&&o!==cups[1]?.mesh)o.geometry?.dispose();});
      geometry.dispose();texture.dispose();plaqueMap.dispose();shadowMap.dispose();wood.dispose();edge.dispose();plaqueMat.dispose();shadowMat.dispose();
      rootGroup.removeFromParent();
    }};
  }
  function startAnimation(thrown){
    const player=options.player,faces=[thrown.leftFace,thrown.rightFace];
    if(player?.root){
      // Face the left Dizang altar and sample the monk's real palm transforms
      // at the completed two-hand hold pose. The blocks remain on the mat
      // while the hands reach, then follow the palms until the release.
      player.root.rotation.y=Math.PI;
      player.throwPose?.(.48);
      player.root.updateMatrixWorld(true);
      scene.root.updateMatrixWorld(true);
    }
    const hands=player?.palmWorldPosition?[
      player.palmWorldPosition(-1,new T.Vector3()),
      player.palmWorldPosition(1,new T.Vector3())
    ]:null;
    if(player?.throwPose)player.throwPose(0);
    if(player?.root)player.root.updateMatrixWorld(true);
    scene.root.updateMatrixWorld(true);
    cups.forEach((cup,i)=>{
      cup.targetFace=faces[i];
      cup.pickupFrom=cup.group.position.clone();
      cup.holdPoint=hands?.[i]?scene.root.worldToLocal(hands[i].clone()):cup.pickupFrom.clone();
      cup.launchPoint=new T.Vector3(cup.baseX+(i===0?-.14:.14),cup.baseY,cup.baseZ+.11);
      cup.velocity=new T.Vector3();
      cup.angular=new T.Vector3((Math.random()-.5)*13,(Math.random()-.5)*10,(Math.random()-.5)*13);
      cup.bounces=0;cup.settleElapsed=0;cup.phase='pickup';
    });
    animation={elapsed:0,duration:1.62,pickupEnd:.48,flightDuration:.62,settleDuration:.22};
    state.animating=true;state.lastThrow=thrown;state.dialog?.classList.add('is-throwing');render();
  }
  function update(dt){
    if(disposed||!animation)return;
    const step=Math.max(0,Math.min(.033,dt));
    animation.elapsed+=step;
    const progress=Math.min(1,animation.elapsed/animation.duration);
    options.player?.throwPose?.(progress);
    if(options.player?.root)options.player.root.updateMatrixWorld(true);
    scene.root.updateMatrixWorld(true);
    const handWorld=options.player?.palmWorldPosition?[
      options.player.palmWorldPosition(-1,new T.Vector3()),
      options.player.palmWorldPosition(1,new T.Vector3())
    ]:null;
    const handLocal=handWorld?.map(p=>scene.root.worldToLocal(p.clone()));
    if(progress<animation.pickupEnd){
      const p=Math.min(1,progress/animation.pickupEnd),ease=p*p*(3-2*p);
      for(let i=0;i<cups.length;i++){
        const cup=cups[i],target=handLocal?.[i]||cup.holdPoint;
        cup.group.position.lerpVectors(cup.pickupFrom,target,ease);
        cup.group.rotation.x=-.14*Math.sin(Math.PI*p);
        cup.group.rotation.z=(i===0?-.10:.10)*Math.sin(Math.PI*p);
        cup.shadow.position.x=cup.group.position.x;cup.shadow.position.z=cup.group.position.z;
        cup.shadow.material.opacity=.82-.18*p;
      }
      return;
    }
    if(!animation.released){
      animation.released=true;
      for(const cup of cups){
        cup.group.position.copy(handLocal?.[cups.indexOf(cup)]||cup.holdPoint);
        const duration=animation.flightDuration;
        cup.velocity.set(
          (cup.launchPoint.x-cup.group.position.x)/duration,
          (cup.launchPoint.y-cup.group.position.y+.5*9.81*duration*duration)/duration,
          (cup.launchPoint.z-cup.group.position.z)/duration
        );
        cup.phase='flight';
      }
    }
    animation.flightElapsed=(animation.flightElapsed||0)+step;
    for(const cup of cups){
      if(cup.phase==='flight'){
        cup.velocity.y-=9.81*step;
        cup.group.position.addScaledVector(cup.velocity,step);
        const spin=cup.angular.length();
        if(spin>.0001){
          const dq=new T.Quaternion().setFromAxisAngle(cup.angular.clone().normalize(),spin*step);
          cup.group.quaternion.premultiply(dq);
        }
        cup.angular.multiplyScalar(Math.pow(.986,step*60));
        // The group origin is calibrated so its flat underside rests on the
        // mat surface. Clamp there to avoid tunnelling on low frame-rate phones.
        const floor=cup.baseY;
        if(cup.group.position.y<floor){
          cup.group.position.y=floor;
          if(cup.velocity.y<0){cup.velocity.y=-cup.velocity.y*.24;cup.bounces++;}
          cup.velocity.x*=.62;cup.velocity.z*=.62;cup.angular.multiplyScalar(.62);
          if(cup.bounces>=2||Math.abs(cup.velocity.y)<.42){
            cup.phase='settling';cup.settleElapsed=0;
            cup.settleFrom=cup.group.quaternion.clone();
            cup.settleTo=new T.Quaternion().setFromEuler(new T.Euler(cup.targetFace==='convex'?0:Math.PI,cup.group.rotation.y,0));
          }
        }
      }else if(cup.phase==='settling'){
        cup.settleElapsed+=step;
        const p=Math.min(1,cup.settleElapsed/animation.settleDuration),ease=p*p*(3-2*p);
        cup.group.quaternion.slerpQuaternions(cup.settleFrom,cup.settleTo,ease);
        cup.group.position.y=cup.baseY+.006*(1-ease);
        cup.group.position.x=T.MathUtils.lerp(cup.group.position.x,cup.launchPoint.x,ease*.16);
        cup.group.position.z=T.MathUtils.lerp(cup.group.position.z,cup.launchPoint.z,ease*.16);
        if(p>=1)cup.phase='done';
      }
      cup.shadow.position.x=cup.group.position.x;cup.shadow.position.z=cup.group.position.z;
      cup.shadow.material.opacity=.82;
    }
    if(cups.every(c=>c.phase==='done')||animation.flightElapsed>1.30){
      for(const cup of cups){
        cup.group.position.copy(cup.launchPoint);
        cup.group.position.y=cup.baseY;
        cup.group.rotation.set(cup.targetFace==='convex'?0:Math.PI,cup.group.rotation.y,0);
        cup.shadow.position.x=cup.group.position.x;cup.shadow.position.z=cup.group.position.z;cup.shadow.material.opacity=.82;
      }
      animation=null;state.animating=false;state.dialog?.classList.remove('is-throwing');render();
      options.player?.pose?.(0,false);audio?.step?.();audio?.bell?.('complete');
    }
  }
  function renderThrow(thrown){
    if(!state.refs)return;
    const l=L(),faces=state.refs.faces;faces.replaceChildren();
    for(const [index,face] of [[0,thrown.leftFace],[1,thrown.rightFace]]){
      const item=make('div','shengbei-face'),name=make('strong','',index===0?l.left:l.right),value=make('span','',faceName(face));
      item.append(name,value);faces.append(item);
    }
  }
  function render(){
    if(!state.refs)return;
    const l=L(),r=state.refs;
    r.title.textContent=l.title;r.subtitle.textContent=l.subtitle;r.hint.textContent=l.hint;
    r.askTab.textContent=l.askTab;r.historyTab.textContent=l.historyTab;r.close.textContent=l.close;
    r.askTab.classList.toggle('is-active',state.mode==='ask');r.historyTab.classList.toggle('is-active',state.mode==='history');
    r.askView.hidden=state.mode!=='ask';r.historyView.hidden=state.mode!=='history';
    r.category.replaceChildren();
    for(const [key,name] of Object.entries(l.categories)){
      const button=make('button','shengbei-category',name);button.type='button';button.classList.toggle('is-selected',state.category===key);
      button.setAttribute('aria-pressed',String(state.category===key));button.addEventListener('click',()=>{state.category=key;render();});r.category.append(button);
    }
    r.questionLabel.textContent=l.question;r.question.placeholder=l.placeholder;r.question.maxLength=60;
    r.question.hidden=state.category!=='custom';r.questionLabel.hidden=state.category!=='custom';
    r.hint.textContent=l.hint;r.draw.textContent=state.loading?l.loading:l.draw;r.draw.disabled=state.loading||state.animating;
    r.draw.hidden=!!state.session;
    r.question.value=state.questionValue||r.question.value;
    r.note.textContent=l.note;r.error.textContent=state.error||'';r.status.textContent=state.loading?l.loading:state.animating?l.rolling:'';
    r.resultView.hidden=!state.session||state.animating;
    if(state.session){
      const current=state.lastThrow||state.session.throws?.at(-1);
      r.resultTitle.textContent=resultText(state.session.finalResult||current?.result||'xiao');
      r.resultMeaning.textContent=state.session.finalResult?meaning(state.session.finalResult,state.session.category,state.session.id):l.continue;
      r.resultCount.textContent=l.throwCount(state.session.throwCount);
      if(current)renderThrow(current);
      r.continue.hidden=state.session.state!=='open'||state.session.throwCount>=3;
      r.continue.textContent=state.loading?l.loading:l.throwAgain;r.continue.disabled=state.loading||state.animating;
      r.again.hidden=state.session.state!=='complete';r.again.textContent=l.again;
      r.resultMeaning.dataset.result=state.session.finalResult||current?.result||'xiao';
    }
    r.historyTitle.textContent=l.historyTab;r.historyList.replaceChildren();
    if(state.history.length===0)r.historyList.append(make('p','shengbei-empty',l.emptyHistory));
    for(const item of state.history){
      const card=make('article','shengbei-history-card'),head=make('div','shengbei-history-head');
      const title=make('strong','',l.categories[item.category]||item.category),date=make('time','',new Date(item.created*1000).toLocaleString(locale(),{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}));
      head.append(title,date);card.append(head);
      if(item.question)card.append(make('p','shengbei-history-question',item.question));
      const last=item.finalResult||item.throws?.at(-1)?.result||'xiao';
      card.append(make('strong','shengbei-history-result',resultText(last)));
      card.append(make('p','shengbei-history-meaning',meaning(last,item.category,item.id)));
      const detail=make('p','shengbei-history-detail',l.throwCount(item.throwCount));card.append(detail);
      r.historyList.append(card);
    }
    r.historyPage.textContent=l.page(state.historyPage+1,state.historyPages);
    r.historyPrevious.textContent=l.previous;r.historyNext.textContent=l.next;
    r.historyPrevious.disabled=state.loading||state.historyPage<=0;r.historyNext.disabled=state.loading||state.historyPage>=state.historyPages-1;
  }
  async function loadHistory(page=0){
    if(state.loading)return;state.loading=true;state.error='';state.mode='history';render();
    try{
      await refreshAuth();
      const proof=state.auth?{}:{headers:{'X-Fortune-Visitor':state.visitorId+':'+state.visitorToken}};
      const data=await api('/api/fortune/history?page='+page,proof);
      state.history=data.sessions||[];state.historyTotal=Number(data.total)||0;state.historyPage=Number(data.page)||0;state.historyPages=Math.max(1,Number(data.pages)||1);
    }catch(error){state.error=error.message||L().network;state.history=[];state.historyTotal=0;state.historyPages=1;state.historyPage=0;}
    finally{state.loading=false;render();}
  }
  async function draw(){
    if(state.loading||state.animating||state.session)return;
    const question=state.category==='custom'?state.refs.question.value.trim():'';
    if(state.category==='custom'&&!question){state.error=L().customNeeded;render();return;}
    state.questionValue=question;state.loading=true;state.error='';render();
    try{
      await refreshAuth();
      const data=await api('/api/fortune/draw',{method:'POST',headers:headers(),body:JSON.stringify({...ownerPayload(),category:state.category,question,opId:crypto.randomUUID()})});
      state.session=data.session;state.lastThrow=data.throw;state.message=meaning(data.session.finalResult||data.throw.result,state.category,data.session.id);
      state.loading=false;startAnimation(data.throw);
    }catch(error){state.loading=false;state.error=error.message||L().network;render();}
  }
  async function throwAgain(){
    if(state.loading||state.animating||!state.session||state.session.state!=='open')return;
    state.loading=true;state.error='';render();
    try{
      await refreshAuth();
      const data=await api('/api/fortune/throw',{method:'POST',headers:headers(),body:JSON.stringify({...ownerPayload(),sessionId:state.session.id,opId:crypto.randomUUID()})});
      state.session=data.session;state.lastThrow=data.throw;state.loading=false;startAnimation(data.throw);
    }catch(error){state.loading=false;state.error=error.message||L().network;render();}
  }
  function resetQuestion(){
    state.session=null;state.lastThrow=null;state.message='';state.error='';state.mode='ask';state.category='wealth';state.questionValue='';
    render();
  }
  function buildUI(){
    const dialog=make('dialog','shengbei-dialog');dialog.id='shengbei-dialog';
    const shell=make('section','shengbei-shell'),header=make('header','shengbei-header'),title=make('h2','',L().title),close=make('button','shengbei-close','×');
    close.type='button';close.setAttribute('aria-label',L().close);close.addEventListener('click',()=>dialog.close());header.append(title,close);
    const subtitle=make('p','shengbei-subtitle',L().subtitle),hint=make('p','shengbei-hint',L().hint);
    const tabs=make('nav','shengbei-tabs'),askTab=make('button','is-active',L().askTab),historyTab=make('button','',L().historyTab);
    askTab.type=historyTab.type='button';askTab.addEventListener('click',()=>{state.mode='ask';render();});historyTab.addEventListener('click',()=>loadHistory(0));tabs.append(askTab,historyTab);
    const askView=make('div','shengbei-ask-view'),category=make('div','shengbei-categories'),questionLabel=make('label','shengbei-question-label',L().question),question=make('textarea','shengbei-question');
    question.rows=2;question.addEventListener('input',()=>{state.questionValue=question.value;});
    const drawButton=make('button','shengbei-primary',L().draw);drawButton.type='button';drawButton.addEventListener('click',draw);
    const status=make('p','shengbei-status'),error=make('p','shengbei-error');
    const resultView=make('section','shengbei-result');resultView.hidden=true;
    const resultTitle=make('h3','shengbei-result-title'),resultMeaning=make('p','shengbei-result-meaning'),resultCount=make('p','shengbei-result-count'),faces=make('div','shengbei-faces');
    const continueButton=make('button','shengbei-primary',L().throwAgain);continueButton.type='button';continueButton.addEventListener('click',throwAgain);
    const againButton=make('button','shengbei-secondary',L().again);againButton.type='button';againButton.hidden=true;againButton.addEventListener('click',resetQuestion);
    resultView.append(resultTitle,resultMeaning,resultCount,faces,continueButton,againButton);
    const note=make('p','shengbei-note',L().note);
    askView.append(category,questionLabel,question,drawButton,status,error,resultView,note);
    const historyView=make('section','shengbei-history-view');historyView.hidden=true;
    const historyTitle=make('h3','shengbei-history-title',L().historyTab),historyList=make('div','shengbei-history-list');
    const historyPager=make('div','shengbei-history-pager'),historyPrevious=make('button','shengbei-secondary',L().previous),historyPage=make('span','shengbei-history-page'),historyNext=make('button','shengbei-secondary',L().next);
    historyPrevious.type=historyNext.type='button';historyPrevious.addEventListener('click',()=>loadHistory(Math.max(0,state.historyPage-1)));historyNext.addEventListener('click',()=>loadHistory(Math.min(state.historyPages-1,state.historyPage+1)));
    historyPager.append(historyPrevious,historyPage,historyNext);historyView.append(historyTitle,historyList,historyPager);
    shell.append(header,subtitle,hint,tabs,askView,historyView);dialog.append(shell);document.body.append(dialog);
    state.dialog=dialog;state.refs={title,subtitle,hint,askTab,historyTab,close,askView,category,questionLabel,question,draw:drawButton,status,error,resultView,resultTitle,resultMeaning,resultCount,faces,continue:continueButton,again:againButton,note,historyView,historyTitle,historyList,historyPage,historyPrevious,historyNext};
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{options.onClose?.();});
    render();
  }
  function open(){
    if(disposed||state.dialog?.open||!options.canStart?.())return false;
    state.error='';state.mode='ask';
    document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'shengbei'}));
    options.onOpen?.();
    if(!state.dialog.open)state.dialog.showModal();
    refreshAuth().then(()=>{if(state.dialog.open)render();});
    render();return true;
  }
  function near(position){
    if(!position||disposed||!options.canStart?.())return false;
    const p=position,table=scene.table;
    return Math.hypot(p.x-table.x,p.z-(table.z+.55))<2.8&&p.z>table.z+.15;
  }
  function dispose(){
    disposed=true;animation=null;state.dialog?.close();scene.dispose();
  }
  const scene=buildModel(options.THREE,options.layout,options.world,options.audio);
  buildUI();identity();
  window.TempleI18n?.onChange?.(()=>{if(state.refs)render();});
  return {open,near,update,dispose,get isOpen(){return !!state.dialog?.open;},get isAnimating(){return state.animating;},get progress(){return animation?Math.min(1,animation.elapsed/animation.duration):0;},diagnostics(){return {ready:true,near:!!state.dialog?.open,session:state.session?.id||null,throwCount:state.session?.throwCount||0,animating:state.animating,progress:animation?Math.min(1,animation.elapsed/animation.duration):0};}};
  function update(dt){
    if(disposed||!animation)return;
    animation.elapsed=Math.min(animation.duration,animation.elapsed+Math.max(0,Math.min(.05,dt)));
    const t=animation.elapsed/animation.duration,ease=t*t*(3-2*t),flight=Math.min(1,t/.76),flightEase=flight*flight*(3-2*flight),arc=Math.sin(Math.PI*flight)*.62,bounce=t>.76?Math.abs(Math.sin((t-.76)*Math.PI*5))*.055*(1-(t-.76)/.24):0;
    options.player?.throwPose?.(Math.min(1,t/.92));
    for(let i=0;i<cups.length;i++){
      const cup=cups[i],targetX=cup.targetFace==='convex'?0:Math.PI;
      cup.group.position.x=T.MathUtils.lerp(cup.startX,cup.baseX+cup.driftX,flightEase);
      cup.group.position.z=T.MathUtils.lerp(cup.startZ,cup.baseZ+cup.driftZ,flightEase);
      cup.group.position.y=T.MathUtils.lerp(cup.startY,cup.baseY,flightEase)+arc+bounce;
      cup.group.rotation.x=cup.startRotX+cup.spinX*(1-flightEase)+(targetX-cup.startRotX)*flightEase;
      cup.group.rotation.y=cup.startRotY+cup.spinY*(1-flightEase);
      cup.group.rotation.z=cup.startRotZ+cup.spinZ*(1-flightEase)+(i===0?-.035:.035)*flightEase;
      cup.shadow.position.x=cup.group.position.x;cup.shadow.position.z=cup.group.position.z;cup.shadow.material.opacity=.82-lift*.82;
    }
    if(animation.elapsed>=animation.duration){
      for(const cup of cups){cup.group.position.set(cup.baseX,cup.baseY,cup.baseZ);cup.group.rotation.set(cup.targetFace==='convex'?0:Math.PI,cup.startRotY,0);cup.shadow.position.x=cup.baseX;cup.shadow.position.z=cup.baseZ;cup.shadow.material.opacity=.82;}
      animation=null;state.animating=false;render();audio?.bell?.('complete');
    }
  }
  }};
})();