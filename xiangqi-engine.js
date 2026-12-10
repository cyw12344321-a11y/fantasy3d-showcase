/* Local Chinese chess. Coordinates: row 0 is Black's back rank, row 9 is Red's. */
(function(){
 'use strict';
 const ROWS=10,COLS=9,MATE=1000000,VALUES={K:100000,A:120,E:120,H:300,R:600,C:320,P:75};
 const opposite=side=>side==='red'?'black':'red';
 const prefix=side=>side==='red'?'r':'b';
 const sideOf=piece=>piece?(piece[0]==='r'?'red':'black'):null;
 const inside=(row,col)=>row>=0&&row<ROWS&&col>=0&&col<COLS;
 const palace=(row,col,side)=>col>=3&&col<=5&&(side==='red'?row>=7&&row<=9:row>=0&&row<=2);
 const key=(board,turn)=>board.map(piece=>piece||'..').join('')+'|'+turn;
 const now=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
 function assertState(state){if(!state||!Array.isArray(state.board)||state.board.length!==90||!['red','black'].includes(state.turn))throw Error('Invalid Chinese chess state');}
 function createGame(){
  const board=Array(90).fill(null),rank=['R','H','E','A','K','A','E','H','R'];
  for(let col=0;col<9;col++){board[col]='b'+rank[col];board[81+col]='r'+rank[col];}
  for(const col of [1,7]){board[18+col]='bC';board[63+col]='rC';}
  for(const col of [0,2,4,6,8]){board[27+col]='bP';board[54+col]='rP';}
  return {version:1,board,turn:'red',ply:0,halfmove:0,status:'playing',winner:null,reason:null,check:false,lastMove:null,history:[key(board,'red')]};
 }
 function pseudoMoves(board,from){
  const piece=board[from];if(!piece)return[];
  const side=sideOf(piece),row=Math.floor(from/9),col=from%9,out=[];
  function add(r,c){if(!inside(r,c))return;const to=r*9+c;if(sideOf(board[to])!==side)out.push({from,to});}
  switch(piece[1]){
   case 'K':
    for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]])if(palace(row+dr,col+dc,side))add(row+dr,col+dc);
    for(const dr of [-1,1])for(let r=row+dr;inside(r,col);r+=dr){const target=board[r*9+col];if(target){if(target===prefix(opposite(side))+'K')add(r,col);break;}}
    break;
   case 'A':for(const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]])if(palace(row+dr,col+dc,side))add(row+dr,col+dc);break;
   case 'E':
    for(const [dr,dc] of [[-2,-2],[-2,2],[2,-2],[2,2]]){const r=row+dr,c=col+dc;if(inside(r,c)&&(side==='red'?r>=5:r<=4)&&!board[(row+dr/2)*9+col+dc/2])add(r,c);}
    break;
   case 'H':
    for(const [dr,dc] of [[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[1,-2],[-1,2],[1,2]]){
     const lr=row+(Math.abs(dr)===2?Math.sign(dr):0),lc=col+(Math.abs(dc)===2?Math.sign(dc):0);
     if(inside(lr,lc)&&!board[lr*9+lc])add(row+dr,col+dc);
    }break;
   case 'R':case 'C':
    for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){
     let screen=false;
     for(let r=row+dr,c=col+dc;inside(r,c);r+=dr,c+=dc){
      const target=board[r*9+c];
      if(piece[1]==='R'){if(!target)add(r,c);else{if(sideOf(target)!==side)add(r,c);break;}}
      else if(!screen){if(!target)add(r,c);else screen=true;}
      else if(target){if(sideOf(target)!==side)add(r,c);break;}
     }
    }break;
   case 'P':
    add(row+(side==='red'?-1:1),col);
    if(side==='red'?row<=4:row>=5){add(row,col-1);add(row,col+1);}break;
  }
  return out;
 }
 function kingAt(board,side){return board.indexOf(prefix(side)+'K');}
 function attacked(board,square,bySide){
  for(let from=0;from<90;from++)if(sideOf(board[from])===bySide){
   // The target is an opposing king. Pseudo attacks correctly include a cannon's screen
   // and a general's flying capture, without recursive self-check filtering.
   for(const move of pseudoMoves(board,from))if(move.to===square)return true;
  }
  return false;
 }
 function inCheck(state,side=state.turn){const king=kingAt(state.board,side);return king<0||attacked(state.board,king,opposite(side));}
 function rawLegal(board,side,onlyFrom){
  const king=kingAt(board,side);if(king<0)return[];
  const out=[],froms=Number.isInteger(onlyFrom)?[onlyFrom]:Array.from({length:90},(_,i)=>i);
  for(const from of froms){
   if(from<0||from>=90||sideOf(board[from])!==side)continue;
   const piece=board[from];
   for(const move of pseudoMoves(board,from)){
    const captured=board[move.to];board[move.to]=piece;board[from]=null;
    const safe=!attacked(board,piece[1]==='K'?move.to:king,opposite(side));
    board[from]=piece;board[move.to]=captured;
    if(safe)out.push(move);
   }
  }
  return out;
 }
 function legalMoves(state,from){assertState(state);return state.status&&state.status!=='playing'?[]:rawLegal(state.board.slice(),state.turn,from);}
 function applyMove(state,move){
  assertState(state);
  if(!move||!Number.isInteger(move.from)||!Number.isInteger(move.to)||move.from<0||move.from>=90||move.to<0||move.to>=90)throw Error('Invalid Chinese chess move');
  if(!legalMoves(state,move.from).some(m=>m.to===move.to))throw Error('Illegal Chinese chess move');
  const board=state.board.slice(),piece=board[move.from],captured=board[move.to],turn=opposite(state.turn);
  board[move.to]=piece;board[move.from]=null;
  const positionKey=key(board,turn),history=captured?[positionKey]:[...(state.history?.length?state.history:[key(state.board,state.turn)]),positionKey].slice(-121);
  const next={version:1,board,turn,ply:(state.ply||0)+1,halfmove:captured?0:(state.halfmove||0)+1,status:'playing',winner:null,reason:null,check:false,lastMove:{from:move.from,to:move.to,piece,captured:captured||null},history};
  next.check=inCheck(next,turn);
  if(kingAt(board,turn)<0){next.status='won';next.winner=state.turn;next.reason='king-captured';}
  else if(!rawLegal(board,turn).length){next.status='won';next.winner=state.turn;next.reason=next.check?'checkmate':'stalemate';}
  else if(history.filter(k=>k===positionKey).length>=3){next.status='draw';next.reason='threefold-repetition';}
  else if(next.halfmove>=120){next.status='draw';next.reason='no-capture-limit';}
  return next;
 }
 function squareBonus(piece,square){
  const row=Math.floor(square/9),col=square%9,advance=piece[0]==='r'?9-row:row,centre=4-Math.abs(4-col);
  switch(piece[1]){
   case 'P':return advance*7+(advance>=5?40+centre*5:0);
   case 'H':return centre*5+Math.min(advance,6)*4;
   case 'C':return centre*3+Math.min(advance,6)*2;
   case 'R':return centre*2+advance*2;
   case 'K':return -Math.abs(col-4)*3;
   default:return 0;
  }
 }
 function evaluate(board,side){
  let score=0;
  for(let i=0;i<90;i++){const p=board[i];if(p)score+=(sideOf(p)===side?1:-1)*(VALUES[p[1]]+squareBonus(p,i));}
  return score;
 }
 function ordered(board,moves){
  return moves.map(move=>({move,score:(board[move.to]?VALUES[board[move.to][1]]*16-VALUES[board[move.from][1]]:0)+squareBonus(board[move.from],move.to)-squareBonus(board[move.from],move.from)}))
   .sort((a,b)=>b.score-a.score||a.move.from-b.move.from||a.move.to-b.move.to).map(item=>item.move);
 }
 function chooseMove(state,depth=2,options={}){
  assertState(state);const started=now(),board=state.board.slice(),moves=ordered(board,legalMoves(state));
  if(!moves.length){chooseMove.lastStats={depth:0,nodes:0,elapsedMs:now()-started};return null;}
  const maxDepth=Math.max(1,Math.min(4,Number.isFinite(depth)?Math.floor(depth):2)),budget=Math.max(5,Math.min(90,Number.isFinite(options.timeBudgetMs)?options.timeBudgetMs:70)),deadline=started+budget,ABORT={};
  let nodes=0,best=moves[0],completed=0;
  function search(side,left,alpha,beta,ply){
   if((++nodes&15)===0&&now()>=deadline)throw ABORT;
   if(kingAt(board,side)<0)return -MATE+ply;
   if(kingAt(board,opposite(side))<0)return MATE-ply;
   if(left===0)return evaluate(board,side);
   const candidates=ordered(board,rawLegal(board,side));if(!candidates.length)return -MATE+ply;
   let value=-Infinity;
   for(const move of candidates){
    const piece=board[move.from],captured=board[move.to];board[move.to]=piece;board[move.from]=null;
    let score;try{score=-search(opposite(side),left-1,-beta,-alpha,ply+1);}finally{board[move.from]=piece;board[move.to]=captured;}
    value=Math.max(value,score);alpha=Math.max(alpha,score);if(alpha>=beta)break;
   }
   return value;
  }
  for(let limit=1;limit<=maxDepth;limit++){
   let localBest=best,localScore=-Infinity,alpha=-Infinity;
   try{
    const rootMoves=[best,...moves.filter(m=>m.from!==best.from||m.to!==best.to)];
    for(const move of rootMoves){
     if(now()>=deadline)throw ABORT;
     const piece=board[move.from],captured=board[move.to];board[move.to]=piece;board[move.from]=null;
     let score;try{score=-search(opposite(state.turn),limit-1,-Infinity,-alpha,1);}finally{board[move.from]=piece;board[move.to]=captured;}
     if(score>localScore){localScore=score;localBest=move;}alpha=Math.max(alpha,score);
    }
    best=localBest;completed=limit;if(localScore>=MATE-100)break;
   }catch(error){if(error!==ABORT)throw error;break;}
  }
  chooseMove.lastStats={depth:completed,nodes,elapsedMs:now()-started};
  return {from:best.from,to:best.to};
 }
 chooseMove.lastStats={depth:0,nodes:0,elapsedMs:0};
 window.TempleXiangqiEngine=Object.freeze({createGame,legalMoves,applyMove,inCheck,chooseMove,sideOf,opposite,coordinate:index=>({row:Math.floor(index/9),col:index%9}),drawRules:'休闲规则：同一局面第三次出现，或连续120个半回合无吃子，判和；不采用竞赛长将长捉裁定。'});
})();
