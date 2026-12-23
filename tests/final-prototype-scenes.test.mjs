import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as chrono from '../js/util/chrono-anchor.mjs';
import * as physics from '../js/util/goldberg-physics.mjs';
import * as machine from '../js/util/goldberg-machine.mjs';
import * as showcase from '../js/util/goldberg-showcase.mjs';
import * as room from '../js/util/goldberg-room.mjs';
import * as view from '../js/util/goldberg-view.mjs';
import {prepareSeatCameras,photoProjection} from '../js/util/gaussian-cameras.mjs';

const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
const descendants=node=>[node,...node.children.flatMap(descendants)];
const cg=await import('data:text/javascript;base64,'+Buffer.from(source('../js/render/core/cg.js')).toString('base64'));
class Element {
   constructor(){this.children=[];this.dataset={};this.style={};this.queries=new Map();this.listeners=new Map();this.value='-1.8';}
   set innerHTML(value){this.html=value;this.queries.clear();}
   querySelector(selector){if(!this.queries.has(selector))this.queries.set(selector,new Element());return this.queries.get(selector);}
   querySelectorAll(selector){
      const key=selector.includes('material')?'material':'action';
      if(!this.queries.has(selector)){
         const values=[...this.html.matchAll(new RegExp(`data-${key}="([^"]+)"`,'g'))].map(m=>m[1]);
         this.queries.set(selector,values.map(value=>{const e=new Element();e.dataset[key]=value;return e;}));
      }
      return this.queries.get(selector);
   }
   attachShadow(){this.shadow=new Element();return this.shadow;}
   append(e){this.children.push(e);}
   setAttribute(key,value){this[key]=value;}
   addEventListener(key,fn){this.listeners.set(key,fn);}
   removeEventListener(key,fn){if(this.listeners.get(key)===fn)this.listeners.delete(key);}
   remove(){this.removed=true;}
}
class Node {
   constructor(parent=null,form=''){this.parent=parent;this.form=form;this.children=[];this.m=cg.mIdentity();}
   add(form){const n=new Node(this,form);this.children.push(n);return n;}
   child(i){return this.children[i];} nChildren(){return this.children.length;}
   remove(n){this.children.splice(this.children.indexOf(n),1);}
   identity(){this.m=cg.mIdentity();return this;}
   setMatrix(m){this.m=m;return this;}
   getMatrix(){return this.m;}
   getGlobalMatrix(){return this.parent?cg.mMultiply(this.parent.getGlobalMatrix(),this.m):this.m;}
   move(...p){this.m=cg.mMultiply(this.m,cg.mTranslate(...p));return this;}
   scale(...p){this.m=cg.mMultiply(this.m,cg.mScale(...p));return this;}
   turnY(a){this.m=cg.mMultiply(this.m,cg.mRotateY(a));return this;}
   turnX(a){this.m=cg.mMultiply(this.m,cg.mRotateX(a));return this;}
   turnZ(a){this.m=cg.mMultiply(this.m,cg.mRotateZ(a));return this;}
   color(){return this;} dull(){return this;} opacity(value){this.alpha=value;return this;} placeLimb(){return this;}
   flag(name){this.flags??=new Set();this.flags.add(name);return this;}
   info(value){this.text=value;return this;}
   txtr(slot){this.slot=slot;return this;}
   txtrSrc(slot,url){this.textures??=new Map();this.textures.set(slot,url);return this;}
   animate(fn){this.frame=fn;}
}
async function load(name,stored=new Map()){
   const body=new Element(), events=new Element(), canvas=new Element();
   const original=()=>{}, inputEvents={worldAlignmentEnabled:true,onPress:original,onDrag:original,onRelease:original,onClick:original,onDoublePress:original,pos:()=>[0,1.2,-1.8]};
   let time=0;
   const workers=[], clouds=[];
   class Worker {
      constructor(){this.messages=[];workers.push(this);}
      postMessage(message){this.messages.push(message);}
      terminate(){this.terminated=true;}
   }
   class GaussianNode {
      constructor(){
         this.renderPrimitive={uniforms:{footprint:{},usePhotoProjection:{},photoLens:{}}};
         this.renderer={_gl:{drawingBufferWidth:1000,drawingBufferHeight:750}};clouds.push(this);
      }
      updateOrder(){} dispose(){this.disposed=true;}
   }
   const env=vm.createContext({...chrono,...physics,...machine,...room,...view,...showcase,clearTimeout,cg,console,performance:{now:()=>time},Date,Math,
      document:{body,createElement:()=>new Element()},
      inputEvents,lcb:null,rcb:null,canvas,vr:false,
      addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),
      localStorage:{getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)},
      renderScene:()=>({children:[]}),
      URL,URLSearchParams,AbortController,Worker,GaussianNode,prepareSeatCameras,photoProjection,location:{search:''},
      joyStickState:{left:{},right:{}},buttonState:{left:[],right:[]},
      gltfRoot:{worldMatrix:cg.mIdentity(),addNode(){}},
      createSeatPanel:()=>{
         const host=new Element();host.attachShadow();body.append(host);
         return {ready(){},select(){},setZoom(){},status(){},dispose:()=>host.remove()};
      },
      fetch:async url=>({ok:true,json:async()=>JSON.parse(source(url.pathname.endsWith('run.json')?'../final/result/run.json':'../final/result/cameras.json')),arrayBuffer:async()=>new ArrayBuffer(8)}),
      clay:{root:()=>({inverseViewMatrix:()=>cg.mTranslate(0,1.6,0)})},
   });
   env.window=env;
   const strip=text=>text.replace(/^import .*?;\n/gms,'').replace(/export /g,'');
   vm.runInContext(strip(source('../js/util/final-prototype-ui.js')),env);
   if(name==='final-goldberg')vm.runInContext(strip(source('../js/util/goldberg-controls.mjs')),env);
   vm.runInContext(strip(source(`../js/scenes/${name}.js`)).replaceAll('import.meta.url',"'http://localhost:2026/js/scenes/scene.js'"),env);
   const model=new Node();model.time=0;
   await vm.runInContext('init',env)(model);
   return {env,model,inputEvents,original,body,canvas,stored,events,workers,clouds,
      frame:()=>{time+=16;model.time=time/1000;model.frame();},
      dispose:()=>vm.runInContext('deinit()',env),
      panel:body.children[0].shadow,
   };
}
function aimAt(scene,text,hand='right'){
   const node=descendants(scene.model).find(n=>n.text===text);
   assert.ok(node,`XR must contain an actual rendered ${text} control`);
   const matrix=node.getGlobalMatrix(), normal=matrix.slice(8,11), length=Math.hypot(...normal);
   const p=matrix.slice(12,15).map((v,i)=>v+normal[i]/length*.5);
   const beam=matrix.map((v,i)=>i<12 && i%4!==3?v/Math.hypot(...matrix.slice(Math.floor(i/4)*4,Math.floor(i/4)*4+3)):v);beam.splice(12,3,...p);
   scene.env[hand==='right'?'rcb':'lcb']={m:beam,isEnabled:true,beamMatrix:()=>beam};
}
test('ChronoAnchor initializes, tags, fast-forwards and restores stored data',async()=>{
   const scene=await load('final-chrono-anchor');
   scene.frame();
   const content=scene.panel.querySelector('.body'), input=content.querySelector('.reminder');
   const action=name=>content.querySelectorAll('[data-action]').find(b=>b.dataset.action===name).onclick();
   assert.match(scene.panel.querySelector('output').textContent,/0 个真实位置标签/);
   input.value='Milk expires in 7 days';action('tag');
   scene.env.vr=true;scene.inputEvents.pos=()=>[.45,1.1,-.65];scene.inputEvents.onPress('right');
   action('week');scene.frame();
   assert.deepEqual(JSON.parse(scene.stored.get(chrono.STORAGE_KEY))[0].position,[.45,1.1,-.65]);
   assert.equal(scene.env.finalMixedReality,true);
   assert.match(scene.panel.querySelector('output').textContent,/overdue/);
   const saved=scene.stored.get(chrono.STORAGE_KEY);assert.ok(saved);
   scene.dispose();assert.equal(scene.inputEvents.onPress,scene.original);assert.equal(scene.inputEvents.worldAlignmentEnabled,true);
   assert.equal(scene.body.children[0].removed,true);assert.equal(scene.env.finalMixedReality,undefined);
   const next=await load('final-chrono-anchor',scene.stored);next.frame();
   assert.equal(next.stored.get(chrono.STORAGE_KEY),saved);next.dispose();
});
test('Goldberg builds, launches a real simulation, rewinds and releases listeners',async()=>{
   const scene=await load('final-goldberg',new Map([['goldberg-workbench-v1',JSON.stringify([machine.startPart()])]]));scene.frame();
   const content=scene.panel.querySelector('.body');
   const action=name=>content.querySelectorAll('[data-action]').find(b=>b.dataset.action===name).onclick();
   assert.match(scene.panel.querySelector('output').textContent,/0 parts/);
   action('work');
   assert.doesNotMatch(content.html,/data-action="(demo|repair|inspect|pin)"/);
   action('machine');action('launch');
   for(let i=0;i<500;i++)scene.frame();
   assert.match(scene.panel.querySelector('output').textContent,/Stopped/);
   assert.doesNotMatch(scene.panel.querySelector('output').textContent,/GOAL|Missed|stage/);
   action('rewind');scene.frame();
   assert.match(scene.panel.querySelector('output').textContent,/Rewound/);
   // A right-hand stroke creates a new physical track; left hand starts the test.
   scene.inputEvents.onPress('right');
   scene.inputEvents.pos=()=>[.25,1.1,-1.9];scene.inputEvents.onDrag('right');scene.inputEvents.onRelease('right');scene.frame();
   assert.match(scene.panel.querySelector('output').textContent,new RegExp(machine.example().length+' parts'));
   scene.inputEvents.onPress('left');scene.inputEvents.onRelease('left');scene.frame();
   assert.match(scene.panel.querySelector('output').textContent,/Running/);
   scene.dispose();assert.equal(scene.inputEvents.onPress,scene.original);
   assert.equal(scene.canvas.listeners.size,0);assert.equal(scene.events.listeners.size,0);
});

test('XR panels render in scene, support controller ray actions, and remain world-locked',async()=>{
   const scene=await load('final-chrono-anchor');scene.env.vr=true;scene.frame();
   aimAt(scene,'Place tag');scene.inputEvents.onPress('right');
   assert.match(scene.panel.querySelector('output').textContent,/放置中/);
   // A placed anchor is at the physical hand point, without a virtual object.
   scene.env.rcb=null;scene.inputEvents.pos=()=>[.8,1.3,-.7];scene.inputEvents.onPress('right');scene.frame();
   assert.deepEqual(JSON.parse(scene.stored.get(chrono.STORAGE_KEY))[0].position,[.8,1.3,-.7]);
   aimAt(scene,'+7 days');scene.inputEvents.onPress('right');scene.frame();
   assert.match(scene.panel.querySelector('output').textContent,/overdue/);
   const title=descendants(scene.model).find(n=>n.text==='CHRONO ANCHOR / MR');
   const before=title.getGlobalMatrix().slice();
   scene.env.clay.pose={transform:{matrix:cg.mMultiply(cg.mTranslate(1.2,1.65,.4),cg.mRotateY(.65))}};scene.frame();
   assert.deepEqual(title.getGlobalMatrix(),before,'panel should not chase the head while pressing');
   scene.inputEvents.onDoublePress('left');scene.frame();
   assert.notDeepEqual(title.getGlobalMatrix(),before,'panel can be recalled at the new viewer position');
   aimAt(scene,'Renew');scene.inputEvents.onPress('right');scene.frame();
   assert.match(scene.panel.querySelector('output').textContent,/7d left/);
   scene.dispose();
});

test('theater seat controls and reference photo are real XR scene nodes',async()=>{
   const scene=await load('final-gaussian');
   assert.equal(scene.env.finalMixedReality,false,'the theater must use an opaque black background');
   assert.equal(scene.workers[0].messages[0].type,'load');
   scene.workers[0].onmessage({data:{type:'loaded',normalization:{origin:[0,0,0],scale:1}}});
   scene.env.vr=true;scene.frame();
   aimAt(scene,'Seat 110');scene.inputEvents.onPress('right');scene.frame();
   assert.ok(descendants(scene.model).some(n=>n.text==='REFERENCE / MEZZ B 110'));
   assert.match(scene.model.textures.get(10),/anonymous-20190120114323.png/);
   const photo=descendants(scene.model).find(n=>n.form==='square' && n.slot===10);
   assert.ok(photo.getMatrix()[0]>0,'photo must have visible geometry in XR');
   const controls=descendants(scene.model).find(n=>n.text==='THEATER / SEAT VIEWS');
   assert.ok(controls.getGlobalMatrix()[12]<-.9,'controls should sit well to the side');
   assert.ok(photo.getGlobalMatrix()[12]<controls.getGlobalMatrix()[12],'reference photo should sit farther left, clear of the forward view');
   aimAt(scene,'Photo on/off');scene.inputEvents.onPress('right');
   assert.equal(photo.getMatrix()[0],0);
   scene.dispose();assert.equal(scene.clouds[0].disposed,true);assert.equal(scene.workers[0].terminated,true);
   assert.equal(scene.inputEvents.onPress,scene.original);
   assert.equal(scene.env.finalMixedReality,undefined,'restore the previous scene rendering mode on exit');
});

test('Goldberg sandbox launcher, material and undo are usable entirely from XR panel',async()=>{
   const scene=await load('final-goldberg',new Map([['goldberg-workbench-v1',JSON.stringify([machine.startPart()])]]));scene.env.vr=true;scene.frame();
   const tap=text=>{aimAt(scene,text);scene.inputEvents.onPress('right');scene.inputEvents.onRelease('right');scene.frame();scene.env.rcb=null;};
   tap('Set launcher');
   scene.inputEvents.pos=()=>[.6,1.8,-.8];scene.inputEvents.onPress('right');scene.frame();
   assert.ok(descendants(scene.model).some(n=>n.text==='Launcher placed'));
   const launcher=descendants(scene.model).find(n=>n.form==='ringY');
   assert.deepEqual(launcher.getGlobalMatrix().slice(12,15),[.6,1.8,-.8]);
   tap('Parts');tap('Next >');tap('Mass');
   scene.inputEvents.pos=()=>[.9,1.4,-.6];scene.inputEvents.onPress('right');scene.inputEvents.onRelease('right');scene.frame();
   assert.equal(JSON.parse(scene.stored.get('goldberg-workbench-v1')).filter(p=>p.material==='mass').length,1);
   aimAt(scene,'Undo');scene.inputEvents.onPress('right');scene.frame();
   assert.equal(JSON.parse(scene.stored.get('goldberg-workbench-v1')).length,1);
   scene.dispose();
});

test('course scene runs, resets, draws and recalls the movable tray using hands only',async()=>{
   const scene=await load('final-goldberg');
   const {env,inputEvents:input,model}=scene;
   env.isXR=()=>true;
   env.handtracking=true;
   scene.frame();
   const find=text=>descendants(model).find(n=>n.text===text);
   const at=text=>{assert.ok(find(text),text);return find(text).getGlobalMatrix().slice(12,15);};
   const pinch=text=>{
      const p=at(text);input.pos=()=>p;input.onPress('right');input.onRelease('right');scene.frame();
   };
   const pos=at('Run');
   pinch('Parts');pinch('Run');
   assert.ok(machine.dist(at('Reset'),pos)<.005,'Only the 4 mm hover lift may change');
   for(let i=0;i<220;i++)scene.frame();
   assert.ok(descendants(model).some(n=>n.text?.includes('Stopped /')&&n.text.includes('flag')));
   pinch('Reset');
   pinch('Parts');pinch('Next >');pinch('Domino');
   const tiles=()=>descendants(model).filter(n=>n.form==='cube'&&Math.abs(n.getMatrix()[5]-.07)<1e-6);
   const initial=tiles().length;
   input.pos=()=>[0,1.3,-.65];input.onPress('right');
   assert.equal(tiles().length,initial+1);
   input.pos=()=>[.37,1.3,-.65];input.onDrag('right');
   assert.equal(tiles().length,initial+5);
   const centers=()=>tiles().slice(-5).map(t=>t.getGlobalMatrix().slice(12,15));
   const preview=centers();
   input.onRelease('right');scene.frame();
   assert.deepEqual(centers(),preview);
   pinch('Undo');assert.equal(tiles().length,initial);
   pinch('Hide');assert.ok(find('Tools'));
   env.clay.pose={transform:{matrix:cg.mTranslate(.45,1.6,0)}};
   input.pos=()=>[0,1,-.4];input.onPress('left');
   for(let i=0;i<40;i++){scene.frame();input.onDrag('left');}
   input.onRelease('left');scene.frame();
   assert.ok(find('Parts'));assert.ok(Math.abs(at('Run')[0]-pos[0]-.45)<1e-6);
   scene.dispose();
});

test('XR toolbar reuses all scene nodes through 120 controller clicks', async()=>{
   const scene=await load('final-goldberg');
   scene.env.vr=true;scene.frame();
   const nodes=descendants(scene.model);
   const click=text=>{
      aimAt(scene,text);
      scene.inputEvents.onPress('right');
      scene.inputEvents.onRelease('right');
      scene.frame();
      const now=descendants(scene.model);
      assert.equal(now.length,nodes.length);
      assert.ok(now.every((node,i)=>node===nodes[i]),text);
   };
   for(let i=0;i<20;i++){
      click('Parts');click('Next >');click('< Prev');click('<-');click('Run');click('Reset');
   }
   scene.dispose();
});

test('a lost finger pose during release does not interrupt subsequent input',()=>{
   let point=[0,1,0],events=[],hits=0;
   const env=vm.createContext({cg,global:{gltfRoot:{}},worldCoords:cg.mIdentity(),clientID:1,
      clientState:{finger:()=>point},controllerEventTypes:()=>events});
   env.window=env;
   const code=source('../js/render/core/inputEvents.js').replace(/^import .*?;$/gm,'').replace('export function','function');
   vm.runInContext(code,env);
   const input=vm.runInContext('new InputEvents()',env);
   input.worldAlignmentEnabled=false;
   input.onPress=()=>hits++;
   events=['R0_press'];input.update();
   point=undefined;events=['R0_release'];input.update();
   point=[1,1,0];events=['R0_press'];input.update();
   assert.equal(hits,2);
});

test('Goldberg course scene mutes media and dedicated audio helpers skip initialization',()=>{
   assert.match(source('../js/scenes/final-goldberg.js'),/el\.muted = true/);
   for(const name of ['spatial-audio','stereo-audio','positional-audio']){
      const ctx=vm.createContext({onlyScene:'final-goldberg',addEventListener(){},Gltf2Node:class{},UrlTexture:class{},
         AudioContext:class{constructor(){assert.fail('Unexpected audio context in '+name);}},
         ResonanceAudio:class{constructor(){assert.fail('Unexpected spatial source');}}});
      ctx.window=ctx;
      vm.runInContext(source('../js/util/'+name+'.js').replace(/^import .*?;\n/gms,'').replace(/export /g,''),ctx);
   }
});

test('Goldberg blocks speech recognition even if the course voice option is enabled',()=>{
   const runtime=source('../js/immersive-pre.js');
   const ctx=vm.createContext({currentName:'final-goldberg',isSpeechRecognitionEnabled:true,
      SpeechRecognition:class{constructor(){assert.fail('Unexpected microphone activation');}}});
   ctx.window=ctx;
   vm.runInContext(runtime.slice(runtime.indexOf('let recognition = null;'),runtime.indexOf('export function initXR()'))+'\ninitWebSpeech()',ctx);
});

test('Goldberg WASD follows the desktop view and mouse placement after walking uses the new view',async()=>{
   const scene=await load('final-goldberg');
   const {env,canvas,events,model}=scene;
   // A perspective camera looking down -Z with a centered mouse ray.
   env.clay.views=[{viewMatrix:cg.mIdentity(),projectionMatrix:[1,0,0,0,0,1,0,0,0,0,-1.01,-1,0,0,-.201,0]}];
   canvas.getBoundingClientRect=()=>({left:0,top:0,width:800,height:600});
   const press=(name,key)=>events.listeners.get(name)({key,target:canvas,preventDefault(){},stopImmediatePropagation(){}});
   const click=name=>scene.panel.querySelector('.body').querySelectorAll('[data-action]').find(b=>b.dataset.action===name).onclick();
   const pos=()=>model.child(0).getMatrix().slice(12,15);
   click('view');click('Front');scene.frame();
   const before=pos();
   for(const [key,axis,sign] of [['w',2,1],['a',0,1],['s',2,-1],['d',0,-1]]){
      const prev=pos();press('keydown',key);scene.frame();press('keyup',key);
      assert.ok((pos()[axis]-prev[axis])*sign>.01);
      const stopped=pos();scene.frame();assert.deepEqual(pos(),stopped);
   }
   assert.ok(machine.dist(before,pos())<1e-7);
   press('keydown','d');for(let i=0;i<12;i++)scene.frame();
   events.listeners.get('blur')();const last=pos();scene.frame();assert.deepEqual(pos(),last);
   click('launcher');
   events.listeners.get('mousedown')({clientX:400,clientY:300,button:0,target:canvas,preventDefault(){},stopImmediatePropagation(){}});
   scene.frame();
   const launcher=descendants(model).find(n=>n.form==='ringY').getGlobalMatrix();
   assert.ok(Math.hypot(launcher[12],launcher[13])<1e-6);
   assert.ok(Math.abs(JSON.parse(scene.stored.get('goldberg-workbench-v1'))[0].points[0][0]-.24)<1e-6);
   scene.dispose();
});

test('Goldberg left stick walks relative to head yaw with a dead zone and leaves the tray fixed',async()=>{
   const scene=await load('final-goldberg');
   const {env,model,inputEvents:input}=scene;
   env.vr=true;env.handtracking=false;scene.frame();
   const tray=()=>descendants(model).find(n=>n.text==='Tools').getGlobalMatrix().slice(12,15);
   const pos=()=>model.child(0).getMatrix().slice(12,15);
   const before=tray();
   const stick=(x,y)=>{env.joyStickState.left={x,y};scene.frame();};
   stick(.1,-.1);assert.deepEqual(pos(),[0,0,0]);
   stick(0,-1);assert.ok(pos()[2]>0);
   stick(0,1);stick(1,0);assert.ok(pos()[0]<0);
   stick(-1,0);assert.ok(Math.hypot(...pos())<1e-7);
   env.clay.pose={transform:{matrix:cg.mMultiply(cg.mRotateY(Math.PI/2),cg.mRotateX(-.7))}};
   stick(0,-1);assert.ok(pos()[0]>0&&pos()[1]===0&&Math.abs(pos()[2])<1e-7);
   stick(0,0);assert.deepEqual(tray(),before);
   assert.equal(scene.stored.size,0);
   aimAt(scene,'Set launcher');input.onPress('right');input.onRelease('right');scene.frame();
   env.rcb=null;
   const hand=[.12,1.36,-.48];input.pos=()=>hand;
   input.onPress('right');input.onRelease('right');scene.frame();
   const start=descendants(model).find(n=>n.form==='ringY').getGlobalMatrix().slice(12,15);
   assert.ok(machine.dist(start,hand)<1e-7);
   scene.dispose();
});

test('Goldberg keeps Trace in playback, simplifies Workshop and confirms Clear', async()=>{
   const scene=await load('final-goldberg');
   scene.env.vr=true;scene.frame();
   const has=text=>descendants(scene.model).some(n=>n.text===text);
   const click=text=>{
      aimAt(scene,text);scene.inputEvents.onPress('right');scene.inputEvents.onRelease('right');
      scene.frame();scene.env.rcb=null;
   };
   assert.ok(has('Clear')&&has('Set launcher')&&!has('Trace')&&!has('Room'));
   const tray=descendants(scene.model).find(n=>n.text==='Run').parent;
   const squares=descendants(tray).filter(n=>n.form==='square');
   const surface=squares.filter(n=>Math.abs(n.getMatrix()[0])>.01&&Math.abs(n.getMatrix()[5])>.01);
   assert.equal(surface.length,1,'Only the shared backing has a filled surface');
   for(const square of squares.filter(n=>!surface.includes(n)))
      assert.ok(Math.min(Math.abs(square.getMatrix()[0]),Math.abs(square.getMatrix()[5]))<=.001);
   assert.ok(descendants(tray).every(n=>n.form!=='cube'));
   const lettering=descendants(tray).filter(n=>n.form==='label');
   assert.ok(lettering.length>0&&lettering.every(n=>n.flags?.has('uTransparentTexture')));
   const tableShadows=descendants(scene.model).filter(n=>n.alpha===1);
   assert.equal(tableShadows.length,machine.build(machine.example()).balls.length+1);
   click('Workshop');
   assert.ok(has('Example')&&has('Challenges')&&has('<-'));
   for(const text of ['Repair','Ramp','Trace','Bring here','Clear'])assert.ok(!has(text));
   click('Room');assert.ok(has('Join studio'));
   click('<-');assert.ok(has('Example')&&has('Room'));
   click('<-');assert.ok(has('Set launcher')&&!has('Room'));
   click('Parts');
   for(const name of ['Marble','Diverter','Pin']){
      click('Next >');assert.ok(!has(name));
   }
   click('<-');click('Run');click('Trace');click('Reset');
   assert.ok(!has('Trace'));
   click('Clear');assert.ok(has('Press again / clear'));
   click('Clear');
   assert.equal(JSON.parse(scene.stored.get('goldberg-workbench-v1')).length,1);
   click('Undo');
   assert.equal(JSON.parse(scene.stored.get('goldberg-workbench-v1')).length,machine.example().length);
   scene.dispose();
});

test('Goldberg dragging the header turns it toward the head and release locks the pose',async()=>{
   const scene=await load('final-goldberg');
   const {env,model,inputEvents:input}=scene;
   env.vr=true;env.handtracking=true;scene.frame();
   const tray=descendants(model).find(n=>n.text==='Run').parent;
   const anchor=[0,.103,.006];
   let p=cg.mTransform(tray.getGlobalMatrix(),anchor);
   input.pos=()=>p;input.onPress('right');
   p=[.32,1.28,-.48];input.onDrag('right');input.onRelease('right');scene.frame();
   const m=tray.getGlobalMatrix();
   assert.ok(machine.dist(cg.mTransform(m,anchor),p)<1e-6);
   assert.ok(machine.dist(m.slice(8,11),cg.normalize(cg.subtract([0,1.6,0],p)))<1e-6);
   env.clay.pose={transform:{matrix:cg.mTranslate(.3,1.6,0)}};scene.frame();
   assert.deepEqual(tray.getGlobalMatrix(),m);
   scene.dispose();
});

test('VR placement centers a start ball above a rail and a weight over a rotated latch',async()=>{
   const scene=await load('final-goldberg');
   const {env,inputEvents:input}=scene;
   env.vr=true;scene.frame();
   const click=text=>{
      aimAt(scene,text);input.onPress('right');input.onRelease('right');scene.frame();env.rcb=null;
   };
   const place=p=>{
      input.pos=()=>p;input.onMove('right');input.onPress('right');input.onRelease('right');scene.frame();
      return JSON.parse(scene.stored.get('goldberg-workbench-v1'));
   };
   click('Set launcher');
   const start=place([-.94,1.72,-1.74])[0];
   assert.ok(machine.dist(start.points[0],[-.94,1.72,-1.8])<1e-6);
   click('Parts');click('Next >');click('Mass');
   const weight=place([1.47,1.62,-1.76]).at(-1);
   assert.ok(machine.dist(weight.points[0],[1.5,1.62,-1.81])<1e-6);
   scene.dispose();
});

test('Chainworks builds all three levels from the VR palette and restores the sandbox',async()=>{
   const scene=await load('final-goldberg');
   const {env,model,inputEvents:input}=scene;
   env.vr=true;scene.frame();
   const click=text=>{
      aimAt(scene,text);input.onPress('right');input.onRelease('right');scene.frame();env.rcb=null;
   };
   click('Workshop');click('Challenges');click('1 Chain Reaction');click('1 Chain Reaction');
   assert.ok(!descendants(model).some(n=>n.text==='Set launcher'));
   for(const [id,l] of Object.entries(room.levels)){
      click('Parts');click('Guide');click('<-');
      const left={...l.budget};
      for(const g of l.guides){
         click('Parts');click(machine.PARTS[g.material]+' x'+left[g.material]);
         left[g.material]-=g.material==='domino'?machine.tiles(g).length:1;
         input.pos=()=>g.points[0];input.onPress('right');
         for(let j=1;j<=16;j++){
            input.pos=()=>machine.mix(g.points[0],g.points.at(-1),j/16);
            input.onDrag('right');scene.frame();
         }
         input.onRelease('right');scene.frame();
      }
      click('Run');for(let i=0;i<300;i++)scene.frame();
      const texts=descendants(model).map(n=>n.text).filter(Boolean);
      assert.ok(texts.some(t=>t.includes('Level complete')),id+' '+texts.join('/'));
      assert.equal(scene.stored.get('goldberg-workbench-v1-stars-'+id),'3');
      assert.equal(scene.stored.has('goldberg-workbench-v1'),false);
      click(id==='double'?'Sandbox':'Next level');
   }
   assert.deepEqual(JSON.parse(scene.stored.get('goldberg-workbench-v1')),machine.example());
   scene.dispose();
});
test('Chainworks desktop slots restore edits and switching challenges leaves the saved sandbox intact',async()=>{
 const scene=await load('final-goldberg');scene.frame();
 const content=scene.panel.querySelector('.body');
 const click=id=>content.querySelectorAll('[data-action]').find(b=>b.dataset.action===id).onclick();
 assert.doesNotMatch(content.html,/data-action="room"/);
 click('work');click('room');
 assert.match(content.html,/Join room/);
 click('back');assert.match(content.html,/Challenges/);
 click('save');click('slot0');
 click('clear');click('clear');
 const get=()=>JSON.parse(scene.stored.get('goldberg-workbench-v1'));
 assert.equal(get().length,1);
 click('work');click('load');click('slot0');
 assert.deepEqual(get(),machine.example());
 click('work');click('levels');click('double');click('double');
 click('parts');assert.match(content.html,/Domino x12/);
 assert.doesNotMatch(content.html,/data-action="launcher"/);
 assert.deepEqual(get(),machine.example());
 scene.dispose();
});

test('Chainworks plane lock constrains only the selected axis and prediction leaves the build unchanged',async()=>{
   const scene=await load('final-goldberg',new Map([['goldberg-workbench-v1',JSON.stringify([machine.startPart()])]]));
   const {env,inputEvents:input}=scene;
   env.vr=true;scene.frame();
   const click=text=>{
      aimAt(scene,text);input.onPress('right');input.onRelease('right');scene.frame();env.rcb=null;
   };
   for(const [name,axis] of [['Vertical',2],['Horizontal',1],['Free',-1]]){
      click('Tools');click(name);click('<-');
      const a=[-.85,1.48,-1.8],b=[-.3,1.22,-1.54];
      input.pos=()=>a;input.onPress('right');input.pos=()=>b;input.onDrag('right');
      for(let i=0;i<22;i++)scene.frame();
      assert.equal(JSON.parse(scene.stored.get('goldberg-workbench-v1')).length,1);
      assert.ok(descendants(scene.model).some(n=>n.form==='sphere'&&Math.abs(n.getGlobalMatrix()[0]-.008)<1e-6));
      input.onRelease('right');scene.frame();
      const part=JSON.parse(scene.stored.get('goldberg-workbench-v1')).at(-1);
      assert.deepEqual(part.points.at(-1),b.map((v,i)=>i===axis?a[i]:v));
      click('Undo');
   }
   scene.dispose();
});

test('Chainworks desktop guide projects the second challenge through three depths',async()=>{
   const scene=await load('final-goldberg');
   const {env,canvas,events,model}=scene;
   const projectionMatrix=[1,0,0,0,0,1,0,0,0,0,-1.01,-1,0,0,-.201,0];
   env.clay.views=[{viewMatrix:cg.mIdentity(),projectionMatrix}];
   canvas.getBoundingClientRect=()=>({left:0,top:0,width:800,height:600});scene.frame();
   const click=id=>scene.panel.querySelector('.body').querySelectorAll('[data-action]').find(b=>b.dataset.action===id).onclick();
   const mouse=(name,p)=>{
      const h=cg.mTransform(cg.mMultiply(projectionMatrix,model.child(0).getGlobalMatrix()),[...p,1]);
      events.listeners.get(name)({clientX:400*(1+h[0]/h[3]),clientY:300*(1-h[1]/h[3]),button:0,target:canvas,preventDefault(){},stopImmediatePropagation(){}});
   };
   click('work');click('levels');click('wall');click('wall');click('parts');click('hint');click('back');
   for(const g of room.levels.wall.guides){
      click('parts');click(g.material);
      mouse('mousedown',g.points[0]);mouse('mousemove',g.points.at(-1));mouse('mouseup',g.points.at(-1));scene.frame();
   }
   click('launch');for(let i=0;i<300;i++)scene.frame();
   assert.match(scene.panel.querySelector('.body').html,/Level complete ★★★/);
   scene.dispose();
});

test('Chainworks VR Parts demo opens an isolated shelf and replays the selected station',async()=>{
   const initial=machine.example();
   const scene=await load('final-goldberg',new Map([['goldberg-workbench-v1',JSON.stringify(initial)]]));
   scene.env.vr=true;scene.frame();
   const {inputEvents:input,model}=scene;
   const tray=descendants(model).find(n=>n.text==='Run').parent;
   const click=text=>{
      aimAt({...scene,model:tray},text);input.onPress('right');input.onRelease('right');scene.frame();scene.env.rcb=null;
   };
   click('Workshop');click('Parts demo');click('Parts');
   const find=text=>descendants(tray).find(n=>n.text===text);
   assert.ok(find('Rubber')&&!find('Bucket'));
   click('Next >');click('Next >');click('Next >');
   assert.ok(find('Bucket')&&!find('Rubber'));
   click('Bucket');
   assert.ok(find('Bucket / Replay to repeat'));
   for(let i=0;i<75;i++)scene.frame();
   click('Replay');click('Exit demo');
   assert.ok(find('Workshop')||find('Example'));
   assert.deepEqual(JSON.parse(scene.stored.get('goldberg-workbench-v1')),initial);
   scene.dispose();
});
