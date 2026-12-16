import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, seedTags, validateTags, tagState, parseReminder } from '../js/util/chrono-anchor.mjs';
import { bridgeStroke, makeSegments, makeBall, stepBall, segmentFrame } from '../js/util/goldberg-physics.mjs';

test('reminders age through fresh, soon and overdue; renew starts a new cycle',()=>{
   const start=1700000000000, tag=seedTags(start)[0];
   assert.equal(tagState(tag,start).urgency,'fresh');
   assert.equal(tagState(tag,start+6*DAY).urgency,'soon');
   assert.equal(tagState(tag,start+7*DAY).urgency,'overdue');
   assert.equal(tagState({...tag,started:start+7*DAY},start+7*DAY).urgency,'fresh');
   const toothbrush=seedTags(start)[2];
   assert.match(tagState(toothbrush,start+15*DAY).text,/15d used/);
});
test('English and Chinese tagging parse object, duration and lifecycle mode',()=>{
   assert.deepEqual(parseReminder('Milk expires in 7 days'),{id:'milk',days:7,mode:'expiry'});
   assert.deepEqual(parseReminder('Toothbrush opened today'),{id:'toothbrush',days:90,mode:'usage'});
   assert.deepEqual(parseReminder('滤芯 3个月后更换'),{id:'filter',days:90,mode:'usage'});
   assert.equal(parseReminder('浇水 5天').id,'plant');
   assert.equal(parseReminder('Yogurt expires in 5 days',{id:'custom',name:'Item',days:7}).name,'yogurt');
   assert.equal(parseReminder('expires in 2 weeks','plant').days,14);
   for(const input of ['Milk sometime','Milk 0 days','Milk 99999 days'])assert.throws(()=>parseReminder(input));
});
test('persisted anchors survive JSON round trip and reject corrupt positions',()=>{
   const tags=seedTags();tags[0].position=[1.2,.7,-2.1];
   assert.deepEqual(validateTags(JSON.parse(JSON.stringify(tags))),tags);
   tags[0].position[0]=NaN;assert.equal(validateTags(tags),null);
   assert.deepEqual(validateTags([]),[]);
   assert.equal(validateTags([{id:"x",name:"",started:1,days:7,mode:"expiry",position:[0,1,0]}]),null);
});
test('reference bridge carries a gravity-driven ball along its full length',()=>{
   const start=[-.9,1.65,-1.8], end=[.92,.72,-1.8], ball=makeBall(start), segments=makeSegments([bridgeStroke()]);
   let reached=false;
   for(let i=0;i<240*10;i++) {
      stepBall(ball,segments,1/240);
      assert.ok(ball.p.every(Number.isFinite));
      if(Math.hypot(...ball.p.map((v,i)=>v-end[i]))<.15){reached=true;break;}
   }
   assert.ok(reached,'the reference track should guide the ball to its far end');
   assert.deepEqual(makeBall(start),{p:start,v:[0,0,0]});
});
test('rubber returns upward velocity while wood absorbs it',()=>{
   const sample=material=>{
      const ball=makeBall([0,.04,0]);ball.v=[0,-2,0];
      const segments=makeSegments([{material,points:[[-1,0,0],[1,0,0]]}]);
      for(let i=0;i<3;i++)stepBall(ball,segments,1/240);
      return ball.v[1];
   };
   assert.ok(sample('rubber')>1.5);assert.ok(sample('wood')<.2);
});
test('track frame supports 3D bends and rejects vertical or zero-length segments',()=>{
   assert.equal(segmentFrame([0,0,0],[0,0,0]),null);
   assert.equal(segmentFrame([0,0,0],[0,1,0]),null);
   const f=segmentFrame([0,1,0],[1,.5,-1]);
   const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   cross(f.side,f.normal).forEach((v,i)=>assert.ok(Math.abs(v-f.tangent[i])<1e-9));
   assert.equal(makeSegments([{material:'mass',points:[[0,1,0]]}]).length,0);
});
