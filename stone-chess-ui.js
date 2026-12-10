/* A local, casual Xiangqi match at the wishing-tree stone seats. */
(function(){
 'use strict';
 const GLYPHS={rK:'帅',rA:'仕',rE:'相',rH:'马',rR:'车',rC:'炮',rP:'兵',bK:'将',bA:'士',bE:'象',bH:'马',bR:'车',bC:'炮',bP:'卒'};
 const zh=()=>!window.TempleI18n?.locale||window.TempleI18n.locale.startsWith('zh');
 const text=(a,b)=>zh()?a:b;
 function create(options){
  const {player,props,groundHeight}=options,E=window.TempleXiangqiEngine;
  if(!E||!props)return null;
  let game=E.createGame(),past=[],selected=null,targets=[],active=null,escapeSeatId=null,lastClock=0,thinking=false,timer=null,generation=0,disposed=false,lastLocale='';
  const host=document.getElementById('game')||document.body;
  const near=document.createElement('button');near.type='button';near.className='stone-chess-near';near.hidden=true;host.append(near);
  const panel=document.createElement('section');panel.className='stone-chess-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','stone-chess-title');
  panel.innerHTML='<div class="stone-chess-card"><header class="stone-chess-header"><div><p class="stone-chess-eyebrow"></p><h2 id="stone-chess-title"></h2></div><button type="button" class="stone-chess-leave"></button></header><div class="stone-chess-layout"><div class="stone-chess-board" role="group" aria-label="中国象棋棋盘"><svg viewBox="0 0 450 500" aria-hidden="true"></svg><div class="stone-chess-cells"></div></div><aside class="stone-chess-side"><div class="stone-chess-side-label"></div><p class="stone-chess-status" role="status" aria-live="polite"></p><p class="stone-chess-hint"></p><div class="stone-chess-count"></div><div class="stone-chess-buttons"><button type="button" class="stone-chess-undo"></button><button type="button" class="stone-chess-new"></button></div><details class="stone-chess-rules"><summary></summary><p></p></details><p class="stone-chess-footnote"></p></aside></div></div>';
  host.append(panel);
  const $=q=>panel.querySelector(q),status=$('.stone-chess-status'),hint=$('.stone-chess-hint'),board=$('.stone-chess-board'),cells=$('.stone-chess-cells'),svg=$('svg');
  const lines=[];
  for(let r=0;r<10;r++)lines.push('<path d="M25 '+(25+r*50)+'H425"/>');
  for(let c=0;c<9;c++)lines.push('<path d="M'+(25+c*50)+' 25V'+((c===0||c===8)?475:225)+(c===0||c===8?'':'M'+(25+c*50)+' 275V475')+'"/>');
  lines.push('<path d="M175 25L275 125M275 25L175 125M175 375L275 475M275 375L175 475"/>');
  svg.innerHTML='<g fill="none" stroke="currentColor" stroke-width="1.5">'+lines.join('')+'</g><g class="stone-chess-river" text-anchor="middle"><text x="125" y="259">楚 河</text><text x="325" y="259">汉 界</text></g>';
  const buttons=[];
  for(let i=0;i<90;i++){
   const button=document.createElement('button');button.type='button';button.className='stone-chess-cell';button.style.left=((i%9+.5)/9*100)+'%';button.style.top=((Math.floor(i/9)+.5)/10*100)+'%';button.dataset.index=String(i);
   button.addEventListener('click',()=>select(i));button.addEventListener('keydown',e=>{const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[e.code];if(delta!==undefined){e.preventDefault();buttons[Math.max(0,Math.min(89,i+delta))].focus();}});cells.append(button);buttons.push(button);
  }
  const cancelAI=()=>{generation++;clearTimeout(timer);timer=null;thinking=false;};
  function announce(message){hint.textContent=message;}
  function sync(){props.setBoard?.(game.board);render();}
  function render(){
   const locale=window.TempleI18n?.locale||'zh-CN';
   if(lastLocale!==locale){lastLocale=locale;
    $('.stone-chess-eyebrow').textContent=text('祈福树下 · 一局闲棋','UNDER THE WISHING TREE');$('#stone-chess-title').textContent=text('树下对弈','A quiet game of Xiangqi');
    $('.stone-chess-leave').textContent=text('离座','Leave seat');$('.stone-chess-undo').textContent=text('悔一回合','Undo turn');$('.stone-chess-new').textContent=text('重新开局','New game');
    $('.stone-chess-side-label').textContent=text('你执红棋 · 电脑执黑棋','You play red · Computer plays black');
    $('.stone-chess-rules summary').textContent=text('走棋与休闲规则','Moves and casual rules');
    $('.stone-chess-rules p').textContent=text('点选红棋，再点落点。马走日、象走田、炮隔一子吃棋；不能让自己的将帅受攻。无合法走子即负。同一局面三次重复或连续120个半回合无吃子，按本桌休闲规则和棋。这里的人机棋局不计功德，也不影响存档。','Select a red piece, then a destination. Legal moves keep your king safe. Having no legal move loses. This casual table draws on threefold repetition or 120 half-moves without a capture. The match awards no merit and does not change your saved progress.');
    $('.stone-chess-footnote').textContent=text('人机对弈 · 本次停留内保留棋局','Computer opponent · Match kept during this visit');
   }
   const ended=game.status!=='playing';
   status.textContent=game.status==='won'?(game.winner==='red'?text('你赢了，这一局下得不错。','You win. A well-played game.'):text('电脑获胜，再来一局吧。','The computer wins. Try another game.')):game.status==='draw'?text('这一局和棋。','The game is a draw.'):thinking?text('电脑正在思考…','The computer is thinking…'):game.check?text(game.turn==='red'?'将军！请先解将。':'黑方被将军。',game.turn==='red'?'Check! Protect your king.':'Black is in check.'):text(game.turn==='red'?'轮到你走红棋':'轮到电脑走黑棋',game.turn==='red'?'Your turn — red':'Computer’s turn — black');
   if(ended)hint.textContent=text('可以重新开局，或离座继续逛佛堂。','Start a new game, or leave the table.');
   else if(!selected&&selected!==0)hint.textContent=text('点一枚红棋，圆点会提示合法落点。','Select a red piece to see its legal destinations.');
   $('.stone-chess-count').textContent=text('已走 '+game.ply+' 步','Moves played: '+game.ply);
   $('.stone-chess-undo').disabled=!past.length||thinking;
   board.setAttribute('aria-busy',String(thinking));
   for(let i=0;i<90;i++){
    const p=game.board[i],button=buttons[i];button.textContent=p?GLYPHS[p]:'';button.className='stone-chess-cell'+(p?' piece '+(p[0]==='r'?'red':'black'):'')+(selected===i?' selected':'')+(targets.some(m=>m.to===i)?' target':'')+(game.lastMove?.to===i?' last-move':'');
    button.setAttribute('aria-label',(p?(p[0]==='r'?text('红','Red '):text('黑','Black '))+GLYPHS[p]:text('空位','Empty'))+' '+(i%9+1)+','+(Math.floor(i/9)+1));
    button.setAttribute('aria-pressed',String(selected===i));button.disabled=thinking||ended||game.turn!=='red';
   }
  }
  function play(move){past.push(game);game=E.applyMove(game,move);selected=null;targets=[];sync();if(game.status==='playing'&&game.turn==='black')scheduleAI();}
  function select(i){
   if(thinking||game.status!=='playing'||game.turn!=='red')return;
   const move=targets.find(m=>m.to===i);if(move){play(move);return;}
   if(game.board[i]?.[0]==='r'){selected=i;targets=E.legalMoves(game,i);render();announce(targets.length?text('点亮起的位置落子。','Choose a highlighted destination.'):text('这枚棋暂时没有合法走法。','This piece has no legal move.'));}
   else {selected=null;targets=[];render();announce(text('请先选一枚红棋。','Select a red piece first.'));}
  }
  function scheduleAI(){
   if(thinking||game.status!=='playing'||game.turn!=='black'||!active)return;
   thinking=true;render();const epoch=++generation;
   timer=setTimeout(()=>{if(disposed||epoch!==generation||!active)return;
    try{const move=E.chooseMove(game,2,{timeBudgetMs:70});thinking=false;if(move){past.push(game);game=E.applyMove(game,move);}sync();}
    catch(error){thinking=false;announce(text('这一步没有完成，请重新开局。','That move could not finish. Start a new game.'));console.error('Stone chess:',error);}
   },180);
  }
  function nearest(){return props.nearest(player.root.position,3);}
  function makePath(destination,seat){
   const from={x:player.root.position.x,z:player.root.position.z};
   const path=options.findPath?.(from,destination,seat.id);
   return Array.isArray(path)?path.map(p=>({x:p.x??p[0],z:p.z??p[1]})):null;
  }
  function open(seat=nearest()){
   if(disposed||active||!seat||options.canStart?.()===false)return false;
   props.setActiveSeatId?.(seat.id);
   const approach={x:seat.approach[0],z:seat.approach[1]},path=makePath(approach,seat);
   if(!path){props.setActiveSeatId?.(escapeSeatId);options.notice?.(text('请从石凳外侧走近，再坐下。','Approach the outside of a stone stool first.'));return false;}
   escapeSeatId=null;active={seat,stage:'walking',time:0,index:0,blocked:0,path:[...path,approach,{x:seat.x,z:seat.z}]};near.hidden=true;options.onOpen?.(seat);document.dispatchEvent(new Event('temple-ui-open'));render();return true;
  }
  function release(){
   const seatId=active?.seat.id||escapeSeatId,p=player.root.position;
   // Cancellation or a connection reset may happen while still inside the stool.
   // Keep only that stool passable until the player walks clear; do not teleport.
   escapeSeatId=seatId&&props.blocks?.(p.x,p.z,null)&&!props.blocks?.(p.x,p.z,seatId)?seatId:null;
   cancelAI();panel.hidden=true;active=null;props.setActiveSeatId?.(escapeSeatId);selected=null;targets=[];player.hideProps?.();player.pose?.(lastClock,false);host.classList.remove('stone-chess-playing');options.onClose?.();render();
  }
  function close(immediate=false){
   if(!active)return;cancelAI();panel.hidden=true;host.classList.remove('stone-chess-playing');
   if(immediate){release();return;}
   if(active.stage==='walking'){active.stage='exiting';active.time=0;active.index=0;active.path=[{x:active.seat.exit[0],z:active.seat.exit[1]}];return;}
   if(['standing','exiting'].includes(active.stage))return;
   active.stage='standing';active.time=0;
  }
  function walk(dt){
   const a=active,target=a.path[a.index];if(!target)return true;
   const p=player.root.position,dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
   if(d<.015){a.index++;return a.index>=a.path.length;}
   const step=Math.min(d,dt*1.9),x=p.x+dx/d*step,z=p.z+dz/d*step;
   if(options.canMove?.(x,z,a.seat.id)===false){player.pose?.(lastClock,false);if(options.isAwaitingMovementAck?.(x,z)){a.blocked=0;return false;}a.blocked+=dt;if(a.blocked>3){options.notice?.(text('通道暂时受阻，请走到石凳外侧重试。','The way is blocked. Approach the outside of the stool again.'));release();}return false;}
   a.blocked=0;p.set(x,groundHeight(x,z),z);const yaw=Math.atan2(dx,dz);player.root.rotation.y+=Math.atan2(Math.sin(yaw-player.root.rotation.y),Math.cos(yaw-player.root.rotation.y))*Math.min(1,dt*12);player.hideProps?.();player.pose?.(lastClock,true);return false;
  }
  function update(dt,clock,cameraPosition){
   if(disposed)return;lastClock=clock;const step=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));props.update?.(cameraPosition||player.root.position);
   near.textContent=active?text('正在入座…','Taking a seat…'):text('坐下下象棋 · E','Sit and play Xiangqi · E');
   near.hidden=!!active||options.canStart?.()===false||!nearest();
   if(!active){if(escapeSeatId&&!props.blocks?.(player.root.position.x,player.root.position.z,null)){escapeSeatId=null;props.setActiveSeatId?.(null);}return;}const a=active;a.time+=step;
   if(a.stage==='walking'){if(walk(step)&&active){a.stage='sitting';a.time=0;player.root.rotation.y=a.seat.yaw;}return;}
   if(a.stage==='exiting'){if(walk(step)&&active)release();return;}
   player.root.position.y=groundHeight(player.root.position.x,player.root.position.z);player.root.rotation.y=a.seat.yaw;
   const blend=a.stage==='sitting'?Math.min(1,a.time/.8):a.stage==='standing'?Math.max(0,1-a.time/.65):1;
   player.loungePose?.(clock,'sit',0,{seatHeight:a.seat.seatHeight,blend,stoneStool:true});player.hideProps?.();
   if(a.stage==='sitting'&&a.time>=.8){a.stage='playing';a.time=0;panel.hidden=false;host.classList.add('stone-chess-playing');render();buttons[54].focus({preventScroll:true});if(game.turn==='black')scheduleAI();}
   if(a.stage==='standing'&&a.time>=.65){a.stage='exiting';a.time=0;a.index=0;a.path=[{x:a.seat.exit[0],z:a.seat.exit[1]}];}
  }
  function key(event){
   if(active){
    if(event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();return;}
    if(event.code==='Tab'&&!panel.hidden){const nodes=[...panel.querySelectorAll('button,summary')].filter(n=>!n.disabled),first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}return;}
    if(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyC','KeyZ','KeyG','Space'].includes(event.code)||panel.hidden){event.preventDefault();event.stopImmediatePropagation();}
    return;
   }
   if(event.code==='KeyE'&&!event.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&options.canStart?.()!==false&&nearest()){if(open()){event.preventDefault();event.stopImmediatePropagation();}}
  }
  near.addEventListener('click',()=>open());$('.stone-chess-leave').addEventListener('click',()=>close());
  $('.stone-chess-new').addEventListener('click',()=>{cancelAI();game=E.createGame();past=[];selected=null;targets=[];sync();});
  $('.stone-chess-undo').addEventListener('click',()=>{if(thinking||!past.length)return;cancelAI();do{game=past.pop();}while(past.length&&game.turn!=='red');selected=null;targets=[];sync();});
  document.addEventListener('keydown',key,true);sync();
  return {open,close,update,reset:()=>close(true),get active(){return active;},get seatId(){return active?.seat.id||escapeSeatId;},get isBusy(){return !!active;},get panelOpen(){return !panel.hidden;},get action(){return active?(['walking','exiting'].includes(active.stage)?'walk':'sit'):null;},get progress(){return 0;},get state(){return {game,thinking,stage:active?.stage||null};},dispose(){if(disposed)return;close(true);disposed=true;cancelAI();escapeSeatId=null;near.remove();panel.remove();document.removeEventListener('keydown',key,true);props.dispose();}};
 }
 window.TempleStoneChessUI={create};
})();
