// Run with node verification/2026-12-10-chess-guard/check.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const src = fs.readFileSync(path.join(__dirname,'../../release/94/client.js'),'utf8');
const legacy = src.replace(/(const (?:busy|ritualBlocked)=[^;]*?)!!chess\?\.isBusy(?=\|\|)/g,'$1!!chess?.isBusy&&!chess?.isBusy');
const expr = (s,name) => s.match(new RegExp('const '+name+'=([^;]+);'))[1];
const vars = ['prayer','rituals','roomActivities','chess','shengbei','network','companions','started','paused','profileOpen','disconnected'];
for(const name of ['busy','ritualBlocked']){
 const before = Function(...vars,'return Boolean('+expr(legacy,name)+');');
 const after = Function(...vars,'return Boolean('+expr(src,name)+');');
 let oldFailures=0, newFailures=0, cases=0;
 for(let mask=0;mask<1024;mask++){
  const bit=i=>!!(mask&(1<<i));
  const chessBusy=bit(0),prayer=bit(1),ritual=bit(2),room=bit(3),anim=bit(4),pending=bit(5),mounted=bit(6),started=bit(7),paused=bit(8),profile=bit(9);
  for(const open of [false,true])for(const disconnected of [false,true]){
   const args=[prayer,{active:ritual},{isBusy:room},{isBusy:chessBusy},{isAnimating:anim,isOpen:open},{status:{pendingComplete:pending}},{mountSubject:mounted},started,paused,profile,disconnected];
   const expected=name==='busy'?prayer||ritual||room||chessBusy||anim||pending:mounted||!started||paused||profile||open||anim||ritual||room||chessBusy||pending||disconnected;
   if(before(...args)!==expected)oldFailures++;
   if(after(...args)!==expected)newFailures++;
   cases++;
  }
 }
 assert.equal(cases,4096);
 assert.equal(oldFailures,name==='busy'?64:2);
 assert.equal(newFailures,0);
 console.log(name,cases,'cases:',oldFailures,'legacy mismatches,',newFailures,'fixed mismatches');
}
