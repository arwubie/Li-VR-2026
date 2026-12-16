export const RADIUS = .035;
export const MATERIALS = {
   wood:{color:[.72,.48,.26],bounce:.04},
   rubber:{color:[.89,.35,.58],bounce:.92},
   mass:{color:[.4,.62,.95],bounce:.15},
   domino:{color:[.7,.83,1],bounce:.1},
};
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
export function segmentFrame(a,b) {
   const delta=sub(b,a), length=Math.hypot(...delta), tangent=unit(delta);
   const horizontal=Math.hypot(tangent[0],tangent[2]);
   if(length<.01 || horizontal<.12) return null; // Upright strokes are unsupported as rolling tracks.
   const side=[tangent[2]/horizontal,0,-tangent[0]/horizontal];
   const normal=[-tangent[1]*tangent[0]/horizontal,horizontal,-tangent[1]*tangent[2]/horizontal];
   return {a,b,length,tangent,side,normal};
}
export function makeSegments(strokes) {
   return strokes.filter(s=>['wood','rubber'].includes(s.material)).flatMap(s=>s.points.slice(1).map((p,i)=>{
      const frame=segmentFrame(s.points[i],p);return frame && {...frame,material:s.material};
   }).filter(Boolean));
}
export function makeBall(position) { return {p:position.slice(),v:[0,0,0]}; }
export function stepBall(ball, segments, dt) {
   ball.v[1]-=9.81*dt;
   ball.p=add(ball.p,mul(ball.v,dt));
   const resolve=(normal, penetration, bounce)=>{
      ball.p=add(ball.p,mul(normal,penetration));
      const speed=dot(ball.v,normal);
      if(speed<0) ball.v=sub(ball.v,mul(normal,(1+bounce)*speed));
   };
   for(const s of segments) {
      let relative=sub(ball.p,s.a), along=dot(relative,s.tangent), lateral=dot(relative,s.side), height=dot(relative,s.normal);
      if(along < -RADIUS || along > s.length+RADIUS || Math.abs(lateral)>.115 || height < -.025 || height>.15)continue;
      if(Math.abs(lateral)<.085 && height<RADIUS) {
         resolve(s.normal,RADIUS-height,MATERIALS[s.material].bounce);
         ball.v=mul(ball.v,Math.pow(.985,dt*60));
      }
      // Raised U rails: capsule collision against each longitudinal rail.
      for(const sign of [-1,1]) {
         const center=add(add(s.a,mul(s.tangent,Math.max(0,Math.min(s.length,along)))),add(mul(s.side,.088*sign),mul(s.normal,.042)));
         const delta=sub(ball.p,center), distance=Math.hypot(...delta), radius=RADIUS+.009;
         if(distance<radius && distance>.00001)resolve(mul(delta,1/distance),radius-distance,.12);
      }
   }
}
export function bridgeStroke() {
   return {material:'wood',points:[[-1,1.5,-1.8],[-.55,1.32,-1.8],[0,1.09,-1.8],[.55,.87,-1.8],[1.08,.65,-1.8]]};
}
