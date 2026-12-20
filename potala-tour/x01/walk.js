// Actual r90 walkthrough line measured in the fictional authored model.
export const points=[[-2,0],[6.25,0],[6.25,-3.76],[15.12,-3.76]];
const lengths=[0];
for(let i=1;i<points.length;i++) lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
export const routeLength=lengths.at(-1);
export function pointAt(d){
 const k=Math.min(Math.max(0,d),routeLength);
 const j=lengths.findIndex((x,i)=>i>0&&k<=x),f=(k-lengths[j-1])/(lengths[j]-lengths[j-1]),a=points[j-1],b=points[j];
 const x=a[0]+f*(b[0]-a[0]),z=a[1]+f*(b[1]-a[1]);
 return {x,z,y:Math.abs(z)<.6&&x<2.45?Math.min(0,(.65-x)*.6):-1.08};
}
export function advance(position,direction,dt,blocked){
 const amount=Math.min(.1,Math.max(0,dt))*1.75*Math.sign(direction);
 const next=Math.min(routeLength,Math.max(0,position+amount));
 if(next===position)return position;
 return blocked(pointAt(position),pointAt(next))?position:next;
}
