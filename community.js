(() => {
  'use strict';
  const ROOM_API = 'https://yinian-temple-rooms.higgsfield.app';
  const VISITOR_KEY = 'quiet-temple-visitor-v1';
  const ACCOUNT_BOUND_KEY = 'quiet-temple-account-bound-v1';
  const AUTH_WARNING_KEY = 'quiet-temple-auth-warning-v1';
  const labels = {
    'zh-CN': {
      guestButtonText:'留言板',guestLabel:'留言板',accountIcon:'账号',accountLabel:'账号 / 登录',
      boardTitle:'佛堂留言板',boardHint:'留下此刻的一句话，与来访的人分享平静。',
      count:n=>'留言 '+n+' / 999 条',capacity:'最多保存999条；满额后最早的留言会自动移除。',
      loading:'正在读取留言…',empty:'这里还没有留言，写下第一句祝福吧。',
      previous:'上一页',next:'下一页',page:(n,total)=>'第 '+n+' / '+total+' 页',
      composer:'写下你的留言',placeholder:'愿每一次相逢，都有一份平静。',post:'发布留言',
      loginToPost:'登录或注册后即可留言',login:'登录',register:'注册',close:'关闭',
      accountTitle:'佛堂账号',username:'用户名',displayName:'留言昵称（可选）',
      password:'密码',confirm:'确认密码',registerSubmit:'创建账号',loginSubmit:'登录账号',
      accountNote:'用户名支持汉字、字母、数字和下划线；密码至少8位。无需填写邮箱。忘记密码目前暂不支持自助找回，请妥善保管。',
      loggedAs:'当前账号',bound:'游戏进度已绑定到此账号。',logout:'退出登录',
      passwordMismatch:'两次输入的密码不一致。',usernameInvalid:'用户名需为2至20位汉字、字母、数字或下划线。',
      genericError:'暂时无法完成，请稍后重试。',authChecking:'正在检查账号状态…',registering:'正在创建账号…',loggingIn:'正在登录…',requestTimeout:'请求等待超时，请检查网络后重试。',loginSuccess:'登录成功，正在载入账号存档…',
      registerSuccess:'注册成功，当前游戏进度已绑定。',cookieBlocked:'浏览器没有保存登录状态。请允许此站点使用跨站 Cookie 后再试。',
      guestbookError:'留言板暂时不可用，请稍后重试。',loginRequired:'请先登录后再发布留言。',warning:'登录状态已过期，已切换到新的访客存档。'
    },
    'zh-TW': {
      guestButtonText:'留言板',guestLabel:'留言板',accountIcon:'帳號',accountLabel:'帳號 / 登入',
      boardTitle:'佛堂留言板',boardHint:'留下一句此刻的心情，與來訪的人分享平靜。',
      count:n=>'留言 '+n+' / 999 則',capacity:'最多保存999則；額滿後最早的留言會自動移除。',
      loading:'正在讀取留言…',empty:'這裡還沒有留言，寫下第一句祝福吧。',
      previous:'上一頁',next:'下一頁',page:(n,total)=>'第 '+n+' / '+total+' 頁',
      composer:'寫下你的留言',placeholder:'願每一次相逢，都有一份平靜。',post:'發布留言',
      loginToPost:'登入或註冊後即可留言',login:'登入',register:'註冊',close:'關閉',
      accountTitle:'佛堂帳號',username:'使用者名稱',displayName:'留言暱稱（選填）',
      password:'密碼',confirm:'確認密碼',registerSubmit:'建立帳號',loginSubmit:'登入帳號',
      accountNote:'使用者名稱支援漢字、字母、數字與底線；密碼至少8位。不需填寫電子郵件。忘記密碼目前不支援自行找回，請妥善保管。',
      loggedAs:'目前帳號',bound:'遊戲進度已綁定至此帳號。',logout:'登出',
      passwordMismatch:'兩次輸入的密碼不一致。',usernameInvalid:'使用者名稱需為2至20位漢字、字母、數字或底線。',
      genericError:'暫時無法完成，請稍後再試。',authChecking:'正在檢查帳號狀態…',registering:'正在建立帳號…',loggingIn:'正在登入…',requestTimeout:'請求逾時，請檢查網路後再試。',loginSuccess:'登入成功，正在載入帳號存檔…',
      registerSuccess:'註冊成功，目前遊戲進度已綁定。',cookieBlocked:'瀏覽器沒有保存登入狀態。請允許此網站使用跨站 Cookie 後再試。',
      guestbookError:'留言板暫時無法使用，請稍後再試。',loginRequired:'請先登入再發布留言。',warning:'登入狀態已過期，已切換至新的訪客存檔。'
    },
    en: {
      guestButtonText:'Guestbook',guestLabel:'Guestbook',accountIcon:'Account',accountLabel:'Account',
      boardTitle:'Temple Guestbook',boardHint:'Leave a kind thought for the next visitor.',
      count:n=>n+' / 999 messages',capacity:'Up to 999 messages are kept. The oldest is removed when the board is full.',
      loading:'Loading messages…',empty:'No messages yet. Leave the first kind thought.',
      previous:'Previous',next:'Next',page:(n,total)=>'Page '+n+' of '+total,
      composer:'Leave a message',placeholder:'May each meeting bring a little peace.',post:'Post',
      loginToPost:'Sign in or register to leave a message',login:'Sign in',register:'Register',close:'Close',
      accountTitle:'Temple Account',username:'Username',displayName:'Guestbook name (optional)',
      password:'Password',confirm:'Confirm password',registerSubmit:'Create account',loginSubmit:'Sign in',
      accountNote:'Usernames accept Han characters, letters, numbers and underscores. Passwords need at least 8 characters. No email is required. Password recovery is not available yet.',
      loggedAs:'Signed in as',bound:'Your game progress is linked to this account.',logout:'Sign out',
      passwordMismatch:'The passwords do not match.',usernameInvalid:'Use 2–20 Han characters, letters, numbers or underscores.',
      genericError:'Could not complete that request. Please try again.',authChecking:'Checking account status…',registering:'Creating your account…',loggingIn:'Signing in…',requestTimeout:'The request timed out. Check your connection and try again.',loginSuccess:'Signed in. Loading your account save…',
      registerSuccess:'Account created. Your current game progress is linked.',cookieBlocked:'The browser did not keep the sign-in session. Allow cross-site cookies for this site and try again.',
      guestbookError:'The guestbook is temporarily unavailable.',loginRequired:'Please sign in before posting.',warning:'Your sign-in expired. A fresh guest save has been started.'
    },
    ja: {
      guestButtonText:'伝言板',guestLabel:'伝言板',accountIcon:'アカウント',accountLabel:'アカウント',
      boardTitle:'お寺の伝言板',boardHint:'次に訪れる人へ、やさしい言葉を残しましょう。',
      count:n=>n+' / 999 件',capacity:'最大999件を保存します。満杯になると古い投稿から削除されます。',
      loading:'読み込み中…',empty:'まだ投稿はありません。最初の言葉を残してください。',
      previous:'前へ',next:'次へ',page:(n,total)=>n+' / '+total+' ページ',
      composer:'メッセージを書く',placeholder:'出会う人に、穏やかな時間がありますように。',post:'投稿',
      loginToPost:'投稿するには登録またはログインしてください',login:'ログイン',register:'登録',close:'閉じる',
      accountTitle:'お寺のアカウント',username:'ユーザー名',displayName:'表示名（任意）',
      password:'パスワード',confirm:'パスワード確認',registerSubmit:'アカウント作成',loginSubmit:'ログイン',
      accountNote:'ユーザー名は漢字・英字・数字・アンダースコア、2〜20文字。パスワードは8文字以上。メール不要です。現在、パスワードの自己回復には対応していません。',
      loggedAs:'ログイン中',bound:'ゲームの進行状況はこのアカウントに保存されます。',logout:'ログアウト',
      passwordMismatch:'パスワードが一致しません。',usernameInvalid:'ユーザー名は2〜20文字の漢字・英字・数字・アンダースコアで入力してください。',
      genericError:'処理できませんでした。もう一度お試しください。',authChecking:'アカウントを確認中…',registering:'アカウントを作成中…',loggingIn:'ログイン中…',requestTimeout:'通信がタイムアウトしました。接続を確認して再試行してください。',loginSuccess:'ログインしました。セーブデータを読み込んでいます…',
      registerSuccess:'登録しました。現在の進行状況はアカウントに紐付けられました。',cookieBlocked:'ログイン状態を保存できませんでした。このサイトのサードパーティ Cookie を許可してください。',
      guestbookError:'伝言板は一時的に利用できません。',loginRequired:'投稿するにはログインしてください。',warning:'ログイン期限が切れたため、新しいゲストデータに切り替えました。'
    },
    ko: {
      guestButtonText:'방명록',guestLabel:'방명록',accountIcon:'계정',accountLabel:'계정',
      boardTitle:'법당 방명록',boardHint:'다음 방문자에게 따뜻한 한마디를 남겨 주세요.',
      count:n=>n+' / 999개',capacity:'최대 999개를 보관합니다. 가득 차면 가장 오래된 글부터 삭제됩니다.',
      loading:'불러오는 중…',empty:'아직 글이 없습니다. 첫 번째 인사를 남겨 주세요.',
      previous:'이전',next:'다음',page:(n,total)=>n+' / '+total+' 페이지',
      composer:'메시지 남기기',placeholder:'만나는 모든 이에게 평온이 함께하기를.',post:'등록',
      loginToPost:'글을 남기려면 가입하거나 로그인하세요',login:'로그인',register:'가입',close:'닫기',
      accountTitle:'법당 계정',username:'사용자 이름',displayName:'방명록 이름(선택)',
      password:'비밀번호',confirm:'비밀번호 확인',registerSubmit:'계정 만들기',loginSubmit:'로그인',
      accountNote:'사용자 이름은 한자·영문·숫자·밑줄 2~20자, 비밀번호는 8자 이상입니다. 이메일은 필요하지 않습니다. 비밀번호 찾기는 아직 지원하지 않습니다.',
      loggedAs:'로그인 계정',bound:'게임 진행 상황이 이 계정에 연결되었습니다.',logout:'로그아웃',
      passwordMismatch:'비밀번호가 일치하지 않습니다.',usernameInvalid:'사용자 이름은 한자·영문·숫자·밑줄 2~20자로 입력하세요.',
      genericError:'요청을 완료할 수 없습니다. 다시 시도해 주세요.',authChecking:'계정 상태를 확인하는 중…',registering:'계정을 만드는 중…',loggingIn:'로그인 중…',requestTimeout:'요청 시간이 초과되었습니다. 연결을 확인하고 다시 시도해 주세요.',loginSuccess:'로그인되었습니다. 계정 저장을 불러옵니다…',
      registerSuccess:'가입되었습니다. 현재 게임 진행 상황이 계정에 연결되었습니다.',cookieBlocked:'로그인 상태가 저장되지 않았습니다. 이 사이트의 교차 사이트 쿠키를 허용해 주세요.',
      guestbookError:'방명록을 일시적으로 사용할 수 없습니다.',loginRequired:'글을 쓰려면 로그인하세요.',warning:'로그인 기간이 만료되어 새 방문자 저장으로 전환했습니다.'
    }
  };
  const state = {user:null,csrf:'',page:0,total:0,pages:1,messages:[],loading:false,posting:false,error:''};
  let controls=null,guestPanel=null,guestRefs=null,accountDialog=null,accountStatus=null,accountMode='register',authPromise=null;
  const originalFetch=window.fetch.bind(window);
  window.fetch=function(input,init){
    try{
      const target=input instanceof Request?input.url:String(input);
      const url=new URL(target,window.location.href);
      if(url.origin===ROOM_API)return originalFetch(input,{...(init||{}),credentials:'include'});
    }catch(_){}
    return originalFetch(input,init);
  };
  function localeKey(){
    const locale=window.TempleI18n?.locale||document.documentElement.lang||'zh-CN';
    if(/^zh/i.test(locale))return /TW|HK|MO|Hant/i.test(locale)?'zh-TW':'zh-CN';
    const key=String(locale).split('-')[0];return labels[key]?key:'en';
  }
  const L=()=>labels[localeKey()];
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const api=(path,options={})=>{
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),15000);
    return originalFetch(new URL(path,ROOM_API),{cache:'no-store',credentials:'include',...options,signal:controller.signal})
      .catch(error=>{if(error?.name==='AbortError')throw new Error(L().requestTimeout);throw error;})
      .finally(()=>window.clearTimeout(timeout));
  };
  function visitorId(){
    try{
      let value=localStorage.getItem(VISITOR_KEY);
      if(!value||!/^[a-zA-Z0-9_-]{20,80}$/.test(value)){
        value=typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
        localStorage.setItem(VISITOR_KEY,value);
      }
      return value;
    }catch(_){return typeof crypto.randomUUID==='function'?crypto.randomUUID():'guest_'+Date.now().toString(36)+'_visitor';}
  }
  async function readJson(response){
    const raw=await response.text();
    if(raw.length>100000)throw new Error(L().genericError);
    try{return JSON.parse(raw);}catch(_){throw new Error(L().genericError);}
  }
  async function fetchMe(){
    const response=await api('/api/auth/me');
    if(response.status===401)return false;
    if(!response.ok)throw new Error(L().genericError);
    const data=await readJson(response);
    state.user=data.authenticated?data.user:null;
    state.csrf=data.authenticated?(data.csrfToken||''):'';
    if(state.user){try{localStorage.setItem(ACCOUNT_BOUND_KEY,'1');}catch(_){}}
    renderAccountButton();
    return !!state.user;
  }
  async function initAuth(){
    try{
      const signedIn=await fetchMe();
      if(signedIn===false){
        let wasBound=false;try{wasBound=localStorage.getItem(ACCOUNT_BOUND_KEY)==='1';}catch(_){}
        if(wasBound){
          try{localStorage.removeItem(ACCOUNT_BOUND_KEY);localStorage.removeItem(VISITOR_KEY);sessionStorage.setItem(AUTH_WARNING_KEY,'1');}catch(_){}
          window.location.reload();
        }
      }
    }catch(_){/* A temporary API outage must not erase the visitor identity. */}
  }
  function renderAccountButton(){
    if(!controls)return;
    const l=L();controls.account.textContent=l.accountIcon;
    controls.account.title=state.user?l.loggedAs+' '+state.user.displayName:l.accountLabel;
    controls.account.setAttribute('aria-label',controls.account.title);
  }
  function closeOtherPanels(){
    const weather=document.getElementById('ambience-toggle');
    if(weather?.getAttribute('aria-expanded')==='true')weather.click();
    const pets=document.getElementById('pet-toggle');
    if(pets?.getAttribute('aria-expanded')==='true')pets.click();
  }
  function openGuestbook(){
    if(!guestPanel)return;
    closeOtherPanels();accountDialog?.close();guestPanel.hidden=false;
    controls.guestbook.setAttribute('aria-expanded','true');
    document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'guestbook'}));
    loadGuestbook(0);
  }
  function closeGuestbook(){
    if(!guestPanel)return;guestPanel.hidden=true;controls?.guestbook.setAttribute('aria-expanded','false');
  }
  function buildGuestPanel(container){
    guestPanel=make('section','community-panel');guestPanel.id='guestbook-panel';guestPanel.hidden=true;
    const header=make('div','community-panel-header'),title=make('h2','',L().boardTitle),close=make('button','community-close','×');
    close.type='button';close.setAttribute('aria-label',L().close);close.addEventListener('click',closeGuestbook);header.append(title,close);
    const hint=make('p','community-hint',L().boardHint),count=make('div','community-count'),list=make('div','community-message-list');
    const pager=make('div','community-pager'),previous=make('button','community-page-button',L().previous),pageLabel=make('span','community-page-label'),next=make('button','community-page-button',L().next);
    previous.type=next.type='button';previous.addEventListener('click',()=>loadGuestbook(Math.max(0,state.page-1)));
    next.addEventListener('click',()=>loadGuestbook(Math.min(state.pages-1,state.page+1)));pager.append(previous,pageLabel,next);
    const composer=make('div','community-composer'),composerLabel=make('label','community-composer-label',L().composer);
    const textarea=make('textarea','community-textarea');textarea.maxLength=240;textarea.rows=3;textarea.placeholder=L().placeholder;
    const actions=make('div','community-composer-actions'),composerStatus=make('span','community-status'),submit=make('button','community-submit',L().post);
    submit.type='button';submit.addEventListener('click',postGuestbook);actions.append(composerStatus,submit);composer.append(composerLabel,textarea,actions);
    const signIn=make('div','community-signin'),signInText=make('p','',L().loginToPost),signInButton=make('button','community-submit',L().login),signUpButton=make('button','community-secondary',L().register);
    signInButton.type=signUpButton.type='button';signInButton.addEventListener('click',()=>openAccount('login'));signUpButton.addEventListener('click',()=>openAccount('register'));
    signIn.append(signInText,signInButton,signUpButton);
    const capacity=make('p','community-capacity',L().capacity);
    guestPanel.append(header,hint,count,list,pager,composer,signIn,capacity);container.append(guestPanel);
    guestRefs={title,hint,count,list,pageLabel,previous,next,textarea,composer,composerLabel,composerStatus,submit,signIn,signInText,signInButton,signUpButton,capacity};
    renderGuestbook();
  }
  function renderGuestbook(){
    if(!guestRefs)return;const l=L();
    guestRefs.title.textContent=l.boardTitle;guestRefs.hint.textContent=l.boardHint;
    guestRefs.count.textContent=l.count(state.total);guestRefs.capacity.textContent=l.capacity;
    guestRefs.pageLabel.textContent=l.page(state.page+1,state.pages);
    guestRefs.previous.textContent=l.previous;guestRefs.next.textContent=l.next;
    guestRefs.previous.disabled=state.loading||state.page<=0;guestRefs.next.disabled=state.loading||state.page>=state.pages-1;
    guestRefs.list.replaceChildren();
    if(state.loading)guestRefs.list.append(make('p','community-empty',l.loading));
    else if(state.error)guestRefs.list.append(make('p','community-empty',state.error));
    else if(!state.messages.length)guestRefs.list.append(make('p','community-empty',l.empty));
    else for(const item of state.messages){
      const card=make('article','community-message'),top=make('div','community-message-top');
      const name=make('strong','community-message-name',item.displayName||'访客'),date=make('time','community-message-date');
      const stamp=new Date(Number(item.created)*1000);date.dateTime=stamp.toISOString();
      date.textContent=stamp.toLocaleString(localeKey(),{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
      top.append(name,date);card.append(top,make('p','community-message-body',item.message||''));guestRefs.list.append(card);
    }
    const signedIn=!!state.user;guestRefs.composer.hidden=!signedIn;guestRefs.signIn.hidden=signedIn;
    guestRefs.composerLabel.textContent=signedIn?l.composer+' · '+state.user.displayName:l.composer;
    guestRefs.textarea.placeholder=l.placeholder;guestRefs.submit.textContent=state.posting?'…':l.post;
    guestRefs.submit.disabled=state.posting||!state.csrf;guestRefs.signInText.textContent=l.loginToPost;
    guestRefs.signInButton.textContent=l.login;guestRefs.signUpButton.textContent=l.register;
  }
  async function loadGuestbook(page){
    if(!guestRefs||state.loading)return;state.loading=true;state.page=page;state.error='';renderGuestbook();
    try{
      const response=await api('/api/guestbook?page='+encodeURIComponent(page));
      if(!response.ok)throw new Error(L().guestbookError);
      const data=await readJson(response);state.messages=Array.isArray(data.messages)?data.messages:[];
      state.total=Number(data.total)||0;state.pages=Math.max(1,Number(data.pages)||1);state.page=Number(data.page)||0;
    }catch(error){state.messages=[];state.total=0;state.pages=1;state.page=0;state.error=error.message||L().guestbookError;}
    finally{state.loading=false;renderGuestbook();}
  }
  async function postGuestbook(){
    if(state.posting||!guestRefs)return;
    if(!state.user){openAccount('login');return;}
    const message=guestRefs.textarea.value.trim();if(!message){guestRefs.composerStatus.textContent=L().empty;return;}
    state.posting=true;guestRefs.composerStatus.textContent='';renderGuestbook();
    try{
      const opId=typeof crypto.randomUUID==='function'?crypto.randomUUID():'op_'+Date.now()+'_'+Math.random().toString(36).slice(2);
      const response=await api('/api/guestbook',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':state.csrf},body:JSON.stringify({message,opId})});
      const data=await readJson(response);if(!response.ok)throw new Error(data.message||L().guestbookError);
      guestRefs.textarea.value='';state.posting=false;await loadGuestbook(0);
    }catch(error){state.posting=false;guestRefs.composerStatus.textContent=error.message||L().guestbookError;renderGuestbook();}
  }
  function buildAccountDialog(){
    accountDialog=make('dialog','community-dialog');accountDialog.id='community-account-dialog';
    accountDialog.addEventListener('click',event=>{if(event.target===accountDialog)accountDialog.close();});
    accountDialog.addEventListener('close',()=>controls?.account.setAttribute('aria-expanded','false'));
    document.body.append(accountDialog);
  }
  function renderAccountDialog(){
    if(!accountDialog)return;const l=L();accountDialog.replaceChildren();
    const shell=make('div','community-account-shell'),header=make('div','community-account-header');
    const title=make('h2','',l.accountTitle),close=make('button','community-close','×');
    close.type='button';close.setAttribute('aria-label',l.close);close.addEventListener('click',()=>accountDialog.close());header.append(title,close);shell.append(header);
    const status=make('p','community-account-status');accountStatus=status;
    let warning=false;try{warning=sessionStorage.getItem(AUTH_WARNING_KEY)==='1';if(warning)sessionStorage.removeItem(AUTH_WARNING_KEY);}catch(_){}
    if(warning)status.textContent=l.warning;shell.append(status);
    if(state.user){
      const identity=make('div','community-account-identity');
      identity.append(make('strong','',state.user.displayName),make('small','','@'+state.user.username));
      shell.append(identity,make('p','community-account-note',l.bound));
      const logout=make('button','community-submit community-logout',l.logout);logout.type='button';logout.addEventListener('click',logoutUser);shell.append(logout);
    }else{
      const tabs=make('div','community-account-tabs'),registerTab=make('button',accountMode==='register'?'is-active':'',l.register),loginTab=make('button',accountMode==='login'?'is-active':'',l.login);
      registerTab.type=loginTab.type='button';registerTab.addEventListener('click',()=>{accountMode='register';renderAccountDialog();});
      loginTab.addEventListener('click',()=>{accountMode='login';renderAccountDialog();});tabs.append(registerTab,loginTab);shell.append(tabs);
      const form=make('form','community-account-form'),username=make('input');
      username.name='username';username.required=true;username.minLength=2;username.maxLength=20;username.autocomplete='username';
      const displayName=make('input');displayName.name='displayName';displayName.maxLength=16;displayName.autocomplete='nickname';
      const password=make('input');password.name='password';password.type='password';password.required=true;password.minLength=8;password.maxLength=64;
      password.autocomplete=accountMode==='register'?'new-password':'current-password';
      const confirm=make('input');confirm.name='confirm';confirm.type='password';confirm.required=accountMode==='register';confirm.minLength=8;confirm.maxLength=64;confirm.autocomplete='new-password';
      const field=(label,input)=>{const wrap=make('label','community-field');wrap.append(make('span','',label),input);return wrap;};
      form.append(field(l.username,username));if(accountMode==='register')form.append(field(l.displayName,displayName));
      form.append(field(l.password,password));if(accountMode==='register')form.append(field(l.confirm,confirm));
      const note=make('p','community-account-note',l.accountNote),submit=make('button','community-submit',accountMode==='register'?l.registerSubmit:l.loginSubmit);
      submit.type='submit';form.append(note,submit);
      form.addEventListener('submit',async event=>{
        event.preventDefault();if(submit.disabled)return;
        const user=username.value.trim();if(!/^[\p{Script=Han}A-Za-z0-9_]{2,20}$/u.test(user)){status.textContent=l.usernameInvalid;return;}
        if(accountMode==='register'&&password.value!==confirm.value){status.textContent=l.passwordMismatch;return;}
        const submittingMode=accountMode;
        const defaultLabel=submittingMode==='register'?l.registerSubmit:l.loginSubmit;
        submit.disabled=true;submit.classList.add('is-loading');submit.setAttribute('aria-busy','true');
        submit.textContent=submittingMode==='register'?l.registering:l.loggingIn;
        status.textContent=submittingMode==='register'?l.registering:l.loggingIn;
        try{
          const payload={username:user,password:password.value};let path='/api/auth/login';
          if(submittingMode==='register'){path='/api/auth/register';payload.displayName=displayName.value.trim();payload.visitorId=visitorId();}
          const response=await api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
          const data=await readJson(response);if(!response.ok)throw new Error(data.message||l.genericError);
          if(!data.user||typeof data.csrfToken!=='string'||!data.csrfToken)throw new Error(l.genericError);
          try{localStorage.setItem(ACCOUNT_BOUND_KEY,'1');}catch(_){}
          const signedIn=await fetchMe();
          if(!signedIn){try{localStorage.removeItem(ACCOUNT_BOUND_KEY);}catch(_){}status.textContent=l.cookieBlocked;submit.disabled=false;submit.classList.remove('is-loading');submit.removeAttribute('aria-busy');submit.textContent=defaultLabel;return;}
          if(submittingMode==='register'){
            // Registration already binds the existing visitor ID. Keep the live
            // 3D session running; a full page reload would needlessly reload all assets.
            renderAccountButton();renderGuestbook();renderAccountDialog();
            if(accountStatus)accountStatus.textContent=l.registerSuccess;
            return;
          }
          status.textContent=l.loginSuccess;
          window.location.reload();
        }catch(error){
          status.textContent=error.message||l.genericError;
          submit.disabled=false;submit.classList.remove('is-loading');submit.removeAttribute('aria-busy');submit.textContent=defaultLabel;
        }
      });
      shell.append(form);
    }
    accountDialog.append(shell);
  }
  async function openAccount(mode){
    if(!accountDialog)return;closeOtherPanels();closeGuestbook();accountMode=mode;
    document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'account'}));
    renderAccountDialog();if(!accountDialog.open)accountDialog.showModal();
    if(accountStatus)accountStatus.textContent=L().authChecking;
    controls?.account.setAttribute('aria-expanded','true');
    await authPromise;renderAccountDialog();
  }
  async function logoutUser(){
    if(!state.user||!state.csrf)return;if(accountStatus)accountStatus.textContent='…';
    try{
      const response=await api('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':state.csrf},body:'{}'});
      const data=await readJson(response);if(!response.ok)throw new Error(data.message||L().genericError);
      try{localStorage.removeItem(ACCOUNT_BOUND_KEY);localStorage.removeItem(VISITOR_KEY);}catch(_){}
      window.location.reload();
    }catch(error){if(accountStatus)accountStatus.textContent=error.message||L().genericError;}
  }
  function mountControls(container){
    if(!container||container.dataset.communityMounted==='1')return;
    const weather=container.querySelector('#ambience-toggle');if(!weather)return;
    container.dataset.communityMounted='1';container.classList.add('community-controls');
    const guestbook=make('button','community-toggle',L().guestButtonText);
    guestbook.id='guestbook-toggle';guestbook.type='button';guestbook.title=L().guestLabel;
    guestbook.setAttribute('aria-label',L().guestLabel);guestbook.setAttribute('aria-expanded','false');
    guestbook.addEventListener('click',()=>guestPanel?.hidden?openGuestbook():closeGuestbook());
    const account=make('button','community-toggle',L().accountIcon);
    account.id='account-toggle';account.type='button';account.title=L().accountLabel;
    account.setAttribute('aria-label',L().accountLabel);account.setAttribute('aria-expanded','false');
    account.addEventListener('click',()=>openAccount(state.user?'login':'register'));
    weather.insertAdjacentElement('afterend',guestbook);guestbook.insertAdjacentElement('afterend',account);
    controls={guestbook,account};buildGuestPanel(container);buildAccountDialog();renderAccountButton();renderGuestbook();
    tryMountObserver.disconnect();
  }
  const tryMountObserver=new MutationObserver(()=>{if(!controls)mountControls(document.querySelector('.ambience-controls'));});
  tryMountObserver.observe(document.documentElement,{childList:true,subtree:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountControls(document.querySelector('.ambience-controls')),{once:true});
  else mountControls(document.querySelector('.ambience-controls'));
  document.addEventListener('temple-ui-open',event=>{
    if(event.detail!=='guestbook')closeGuestbook();
    if(event.detail!=='account'&&accountDialog?.open)accountDialog.close();
  });
  document.addEventListener('pointerdown',event=>{
    if(guestPanel&&!guestPanel.hidden&&!guestPanel.contains(event.target)&&!controls?.guestbook.contains(event.target)&&!controls?.account.contains(event.target))closeGuestbook();
  });
  window.TempleI18n?.onChange?.(()=>{
    if(!controls)return;controls.guestbook.textContent=L().guestButtonText;controls.guestbook.title=L().guestLabel;
    controls.guestbook.setAttribute('aria-label',L().guestLabel);renderAccountButton();renderGuestbook();
    if(accountDialog?.open)renderAccountDialog();
  });
  authPromise=initAuth();
})();