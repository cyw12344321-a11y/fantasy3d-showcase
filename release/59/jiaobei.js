/* Jiaobei divination blocks: visible altar props, hand pickup, ballistic toss and face-up result. */
(function () {
  'use strict';
  const WORDS = {
    'zh-CN': {
      title:'圣杯问卜',hint:'心中默念所问之事，再由小和尚恭敬掷出一对圣杯。',
      toss:'恭敬掷杯',again:'再掷一次',close:'收起',
      wait:'圣杯正在落地，请稍候…',ready:'圣杯已安放在地藏王菩萨像前。',
      sheng:'圣杯 · 一阴一阳',shengText:'一平一凸，神明允诺。此事可以继续推进，仍宜心存敬慎。',
      xiao:'笑杯 · 两面皆平',xiaoText:'杯意未明，所问之事尚有变数。宜把问题想清楚，再择时请示。',
      yin:'阴杯 · 两面皆凸',yinText:'此问暂未获允。先停一停，检查时机与做法，不宜勉强。',
      invalid:'圣杯未能稳定停下，请重新整理后再掷。',
      sideFlat:'平面朝上',sideRound:'凸面朝上'
    },
    'zh-TW': {
      title:'聖杯問卜',hint:'心中默念所問之事，再由小和尚恭敬擲出一對聖杯。',
      toss:'恭敬擲杯',again:'再擲一次',close:'收起',
      wait:'聖杯正在落地，請稍候…',ready:'聖杯已安放在地藏王菩薩像前。',
      sheng:'聖杯 · 一陰一陽',shengText:'一平一凸，神明允諾。此事可以繼續推進，仍宜心存敬慎。',
      xiao:'笑杯 · 兩面皆平',xiaoText:'杯意未明，所問之事尚有變數。宜把問題想清楚，再擇時請示。',
      yin:'陰杯 · 兩面皆凸',yinText:'此問暫未獲允。先停一停，檢查時機與做法，不宜勉強。',
      invalid:'聖杯未能穩定停下，請重新整理後再擲。',
      sideFlat:'平面朝上',sideRound:'凸面朝上'
    },
    en: {
      title:'Jiaobei Divination',hint:'Hold your question in mind. The novice respectfully casts both blocks.',
      toss:'Cast the blocks',again:'Cast again',close:'Close',
      wait:'The blocks are settling…',ready:'The blocks rest before Dizang Bodhisattva.',
      sheng:'Sacred response · one flat, one round',shengText:'One flat face and one rounded face: a positive response. Proceed thoughtfully.',
      xiao:'Laughing blocks · both flat',xiaoText:'The answer is unclear. Reconsider the question and ask again at a better time.',
      yin:'Negative blocks · both rounded',yinText:'No approval for now. Pause and reconsider the timing and approach.',
      invalid:'The blocks did not settle clearly. Please cast again.',
      sideFlat:'Flat face up',sideRound:'Rounded face up'
    }
  };
  const words = () => WORDS[window.TempleI18n?.locale] || WORDS.en;

  function create(T, world, notice) {
    const altar = { x:-13.2, y:1.2, z:-5.55 };
    const root = new T.Group();
    root.name = 'Jiaobei pair before Dizang Bodhisattva';
    world.scene.add(root);
    const wood = new T.MeshStandardMaterial({color:0x75452b,roughness:.72});
    const edge = new T.MeshStandardMaterial({color:0xb58a51,roughness:.55,metalness:.12});
    const shape = new T.Shape();
    shape.moveTo(-.12,-.055);
    shape.lineTo(.12,-.055);
    shape.quadraticCurveTo(.155,.035,.105,.112);
    shape.quadraticCurveTo(0,.177,-.105,.112);
    shape.quadraticCurveTo(-.155,.035,-.12,-.055);
    const geometry = new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.008,bevelThickness:.008,curveSegments:16});
    geometry.center();
    const blocks = [-1,1].map((side,index)=>{
      const group = new T.Group();
      group.name = index===0?'Jiaobei left block':'Jiaobei right block';
      const body = new T.Mesh(geometry,wood);
      body.castShadow=true;body.receiveShadow=true;body.rotation.x=Math.PI;
      group.add(body);
      const inlay = new T.Mesh(new T.TorusGeometry(.025,.0025,5,18),edge);
      inlay.position.set(0,.001,.043);inlay.scale.set(1,.55,1);group.add(inlay);
      group.userData.body=body;
      root.add(group);
      group.position.set(altar.x+side*.17,altar.y+.085,altar.z);
      return group;
    });
    let state='ready',elapsed=0,dialog=null,result=null,settleTime=0;
    const velocities=blocks.map(()=>new T.Vector3());
    const spins=blocks.map(()=>new T.Vector3());
    const startPositions=blocks.map(()=>new T.Vector3());
    const startQuats=blocks.map(()=>new T.Quaternion());
    const targetQuats=blocks.map(()=>new T.Quaternion());
    const flatNormal=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0);
    const target=new T.Vector3(altar.x,altar.y+.08,altar.z+.18);
    const tmp=new T.Vector3();
    const floorY=altar.y+.045;

    function faceUp(block){
      block.updateMatrixWorld(true);
      return flatNormal.clone().applyQuaternion(block.quaternion).dot(up)>.55;
    }
    function showDialog(){
      if(!dialog){
        dialog=document.createElement('dialog');
        dialog.id='jiaobei-dialog';
        dialog.setAttribute('aria-labelledby','jiaobei-title');
        dialog.innerHTML='<h2 id="jiaobei-title"></h2><p class="jiaobei-hint"></p><div class="jiaobei-result" aria-live="polite"><strong></strong><p></p><small></small></div><div class="jiaobei-actions"><button type="button" class="jiaobei-toss"></button><button type="button" class="jiaobei-close"></button></div>';
        const toss=dialog.querySelector('.jiaobei-toss');
        toss.addEventListener('click',start);
        dialog.querySelector('.jiaobei-close').addEventListener('click',()=>dialog.close());
        document.body.appendChild(dialog);
      }
      const w=words();
      dialog.querySelector('h2').textContent=w.title;
      dialog.querySelector('.jiaobei-hint').textContent=w.hint;
      dialog.querySelector('.jiaobei-close').textContent=w.close;
      renderResult();
      dialog.showModal();
      document.dispatchEvent(new CustomEvent('temple-ui-open',{detail:'jiaobei'}));
    }
    function renderResult(){
      if(!dialog)return;
      const w=words(),box=dialog.querySelector('.jiaobei-result'),button=dialog.querySelector('.jiaobei-toss');
      if(state==='ready'){box.querySelector('strong').textContent='';box.querySelector('p').textContent=w.ready;box.querySelector('small').textContent='';}
      else if(state==='pickup'||state==='flight'||state==='settling'){box.querySelector('strong').textContent='';box.querySelector('p').textContent=w.wait;box.querySelector('small').textContent='';}
      else if(result){
        const copy=result.kind==='sheng'?['sheng','shengText']:result.kind==='xiao'?['xiao','xiaoText']:['yin','yinText'];
        box.querySelector('strong').textContent=w[copy[0]];
        box.querySelector('p').textContent=w[copy[1]];
        box.querySelector('small').textContent=result.faces.map(v=>v?w.sideFlat:w.sideRound).join('　·　');
      }
      button.disabled=state==='pickup'||state==='flight'||state==='settling';
      button.textContent=result?w.again:w.toss;
    }
    function near(position){return !!position&&Math.hypot(position.x-altar.x,position.z-altar.z)<4.2;}
    function open(player){
      if(!player||!near(player.root.position))return false;
      showDialog();return true;
    }
    function resetBlocks(){
      blocks.forEach((b,i)=>{
        b.position.set(altar.x+(i===0?-.17:.17),floorY+.075,altar.z);
        b.rotation.set(-Math.PI/2,Math.random()*Math.PI*2,0);
        b.visible=true;velocities[i].set(0,0,0);spins[i].set(0,0,0);
      });
      state='ready';elapsed=0;settleTime=0;result=null;renderResult();
    }
    function start(){
      if(state==='pickup'||state==='flight'||state==='settling')return;
      const player=window.__quietTemplePlayer;
      if(!player?.root)return;
      result=null;elapsed=0;state='pickup';
      blocks.forEach((b,i)=>{
        startPositions[i].copy(b.position);
        startQuats[i].copy(b.quaternion);
      });
      renderResult();
    }
    function playerHands(player){
      player.root.updateMatrixWorld(true);
      return [-1,1].map(side=>new T.Vector3(side*.105,.60,.39).applyMatrix4(player.root.matrixWorld));
    }
    function beginFlight(player){
      const hands=playerHands(player);
      const from=altar;
      const dx=from.x-player.root.position.x,dz=from.z-player.root.position.z;
      const distance=Math.hypot(dx,dz)||1,dirX=dx/distance,dirZ=dz/distance;
      blocks.forEach((b,i)=>{
        b.position.copy(hands[i]);
        const lateral=i===0?-.12:.12;
        velocities[i].set(dirX* Math.min(3.15,Math.max(1.55,distance*1.65))+(-dirZ*lateral),2.65,dirZ*Math.min(3.15,Math.max(1.55,distance*1.65))+(dirX*lateral));
        spins[i].set((Math.random()-.5)*17,(Math.random()-.5)*13,(Math.random()-.5)*17);
      });
      state='flight';elapsed=0;
    }
    function finish(){
      const faces=blocks.map(faceUp);
      result={faces,kind:faces[0]!==faces[1]?'sheng':faces.every(Boolean)?'xiao':'yin'};
      state='result';renderResult();
    }
    function update(dt,player,clock){
      if(state==='ready'||state==='result')return;
      elapsed+=dt;
      if(player?.freePose){
        const blend=state==='pickup'?Math.min(1,elapsed/.30):state==='flight'?1:Math.max(0,1-(elapsed-1.1)*2);
        player.freePose(clock||0,'greet',blend);
      }
      if(state==='pickup'){
        const hands=playerHands(player);
        const p=Math.min(1,elapsed/.34),smooth=p*p*(3-2*p);
        blocks.forEach((b,i)=>{
          b.position.lerpVectors(startPositions[i],hands[i],smooth);
          b.quaternion.slerpQuaternions(startQuats[i],new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,player.root.rotation.y,0)),smooth);
        });
        if(p>=1)beginFlight(player);
        return;
      }
      if(state==='flight'||state==='settling'){
        const step=Math.min(dt,.033);
        for(let i=0;i<blocks.length;i++){
          const b=blocks[i],v=velocities[i],w=spins[i];
          if(state==='flight'){
            v.y-=9.81*step;
            b.position.addScaledVector(v,step);
            const speed=w.length();
            if(speed>.0001)b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(tmp.copy(w).normalize(),speed*step));
            w.multiplyScalar(Math.pow(.992,step*60));
            if(b.position.y<floorY+.075){
              b.position.y=floorY+.075;
              if(v.y<0)v.y=-v.y*.28;
              v.x*=.64;v.z*=.64;w.multiplyScalar(.72);
              if(Math.abs(v.y)<.65&&Math.hypot(v.x,v.z)<.38&&w.length()<2.2){
                b.position.y=floorY+.075;
              }
            }
          }
        }
        if(state==='flight'&&elapsed>1.45){
          state='settling';settleTime=0;
          blocks.forEach((b,i)=>{
            const flat=faceUp(b),yaw=b.rotation.y;
            targetQuats[i].setFromEuler(new T.Euler(flat?-Math.PI/2:Math.PI/2,yaw,0));
          });
        }
        if(state==='settling'){
          settleTime+=step;
          const a=Math.min(1,settleTime/.26),smooth=a*a*(3-2*a);
          blocks.forEach((b,i)=>{
            b.quaternion.slerp(targetQuats[i],smooth);
            b.position.y=(floorY+.075)+.018*(1-smooth);
          });
          if(a>=1)finish();
        }
      }
    }
    function isBusy(){return state==='pickup'||state==='flight'||state==='settling';}
    return {
      near,open,update,start,
      get isBusy(){return isBusy();},
      get isOpen(){return !!dialog?.open;},
      get state(){return state;},
      reset:resetBlocks
    };
  }
  window.TempleJiaobei={create};
})();