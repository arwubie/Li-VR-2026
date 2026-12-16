import * as cg from '../render/core/cg.js';
import { lcb, rcb } from '../handle_scenes.js';

export const label = (root, text, p, size = .018, color = [.85,.94,1]) =>
   root.add('label').info(text).move(p).scale(size).color(color);

export function panel(title, subtitle) {
   const host = document.createElement('section'), root = host.attachShadow({mode:'open'});
   root.innerHTML = `<style>
   :host{position:fixed;right:18px;bottom:18px;z-index:10000;width:min(370px,calc(100vw - 36px));font:13px/1.5 system-ui;color:#e6f3f3}
   *{box-sizing:border-box}article{background:#10232cf5;border:1px solid #3e626b;border-radius:18px;padding:18px;box-shadow:0 12px 48px #0006;max-height:70vh;overflow:auto}
   h2{font-size:22px;margin:0 0 3px;letter-spacing:-.04em}p{margin:8px 0;color:#aac4ca}small{color:#78dabc;letter-spacing:.12em}.row{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
   button,input,select{font:inherit;color:inherit;background:#203c48;border:1px solid #486571;border-radius:8px;padding:9px;min-height:38px}button{cursor:pointer}button:hover{background:#345d68}button[aria-pressed=true]{background:#a8e8cd;color:#102a24}
   input{width:100%;margin:5px 0}label{display:block}output{display:block;color:#b5f5d9;white-space:pre-line;margin:10px 0}button:disabled{opacity:.45;cursor:default}summary{cursor:pointer}[hidden]{display:none!important}
   </style><article><small>FINAL PROJECT · WORKING PROTOTYPE</small><h2></h2><p class="subtitle"></p><div class="body"></div><output role="status" aria-live="polite"></output></article>`;
   root.querySelector('h2').textContent = title;
   root.querySelector('.subtitle').textContent = subtitle;
   document.body.append(host);
   for (const name of ['pointerdown','pointerup','mousedown','mouseup','click','wheel','keydown','keyup'])
      host.addEventListener(name, e => e.stopPropagation());
   return { root, body:root.querySelector('.body'), status:text=>{root.querySelector('output').textContent=text;}, dispose:()=>host.remove() };
}

export function localHead(model) {
   const m = clay.pose?.transform?.matrix || clay.root().inverseViewMatrix(0);
   return cg.mMultiply(cg.mInverse(model.getGlobalMatrix()), m);
}
export function handPoint(model, hand) {
   // inputEvents.pos is already in the aligned clay-world coordinates.
   const p=inputEvents.pos(hand);
   if(!p || p.length!==3 || !p.every(Number.isFinite))return [NaN,NaN,NaN];
   return cg.mTransform(cg.mInverse(model.getMatrix()), p);
}
export function handRay(model, hand) {
   const beam = hand === 'left' ? lcb : rcb;
   if (!beam?.isEnabled || !beam.m) return null;
   const m = cg.mMultiply(cg.mInverse(model.getGlobalMatrix()), beam.beamMatrix());
   return { origin:m.slice(12,15), direction:m.slice(8,11).map(v=>-v) };
}
export function rayPick(ray, targets) {
   if (!ray) return null;
   let best = null, nearest = Infinity;
   const length = Math.hypot(...ray.direction) || 1, d = ray.direction.map(v=>v/length);
   for (const target of targets) {
      const v = target.position.map((x,i)=>x-ray.origin[i]), t = v.reduce((s,x,i)=>s+x*d[i],0);
      const gap = Math.hypot(...v.map((x,i)=>x-t*d[i]));
      if (t >= 0 && gap < (target.radius || .15) && t < nearest) { best = target; nearest = t; }
   }
   return best;
}
export function xrButtons(model, definitions, y = .64) {
   return definitions.map(([text,action], i) => {
      const position = [(i-(definitions.length-1)/2)*.34,y,-1.35];
      const root=model.add().move(position);
      root.add('cube').scale(.155,.055,.025).color(.12,.27,.32);
      label(root,text,[0,0,.03],.012);
      return {position, radius:.16, action};
   });
}

// A real scene graph panel: DOM overlays are absent from immersive XR views.
// Keep it fixed in the room after placement so a ray press has a stable target.
export function spatialPanel(model, title, definitions, options = {}) {
   const columns=3, width=.78, rows=Math.ceil(definitions.length/columns);
   const height=.30+rows*.085, root=model.add();
   root.add('cube').scale(width/2,height/2,.012).color(.035,.085,.11);
   label(root,title,[0,height/2-.047,.018],.022,[.5,1,.82]);
   const controls=definitions.map(([text,action],i)=>{
      const x=(i%columns-1)*.25, y=height/2-.13-Math.floor(i/columns)*.085;
      const plate=root.add('cube').move(x,y,.025).scale(.116,.034,.008).color(.12,.26,.31);
      const caption=label(root,text,[x,y,.038],.012);
      return {text,action,x,y,plate,caption,enabled:true};
   });
   const lines=Array.from({length:3},(_,i)=>label(root,'',[0,-height/2+.105-i*.033,.02],.011));
   let positioned=false, wasXR=!!window.vr;
   const recenter=()=>{
      const head=localHead(model), yaw=Math.atan2(head[8],head[10]);
      root.identity().move(head.slice(12,15)).turnY(yaw).move(options.x ?? -.62,options.y ?? -.04,-1.15).turnY(options.yaw ?? 0);
      positioned=true;
   };
   const pointInPanel=point=>cg.mTransform(cg.mInverse(root.getGlobalMatrix()),cg.mTransform(model.getGlobalMatrix(),point));
   const hit=hand=>{
      const ray=handRay(model,hand), inverse=cg.mInverse(root.getGlobalMatrix());
      let p;
      if(ray){
         const world=model.getGlobalMatrix();
         const a=cg.mTransform(inverse,cg.mTransform(world,ray.origin));
         const b=cg.mTransform(inverse,cg.mTransform(world,cg.add(ray.origin,ray.direction)));
         const dz=b[2]-a[2], t=(.04-a[2])/dz;
         if(Math.abs(dz)>1e-6 && t>=0)p=cg.mix(a,b,t);
      }
      const touch=pointInPanel(handPoint(model,hand));
      if(Math.abs(touch[2]-.04)<.065 && Math.abs(touch[0])<width/2 && Math.abs(touch[1])<height/2)p=touch;
      if(!p)return null;
      return controls.find(b=>Math.abs(p[0]-b.x)<.12 && Math.abs(p[1]-b.y)<.037) || null;
   };
   const api={root,controls,recenter,
      press(hand){const b=hit(hand);if(!b)return false;if(b.enabled)b.action();return true;},
      status(...text){lines.forEach((line,i)=>line.info(String(text[i]||'').slice(0,59)));},
      set(text,{active=false,enabled=true,label:caption}={}){
         const b=controls.find(b=>b.text===text);if(!b)return;
         b.enabled=enabled;b.plate.color(!enabled?[.07,.1,.12]:active?[.2,.55,.43]:[.12,.26,.31]);
         if(caption!==undefined)b.caption.info(caption);
      },
      update(){
         if(!positioned || wasXR!==!!window.vr){wasXR=!!window.vr;recenter();}
         let hover=null;
         if(window.vr){hover=hit('right') || hit('left');}
         controls.forEach(b=>b.caption.color(!b.enabled?[.3,.4,.43]:b===hover?[1,.85,.4]:[.85,.94,1]));
      },
      dispose(){model.remove(root);},
   };
   return api;
}
export function ownInput(handlers) {
   const previous = {}, alignment = inputEvents.worldAlignmentEnabled;
   inputEvents.worldAlignmentEnabled = false;
   for (const [key,fn] of Object.entries(handlers)) { previous[key]=inputEvents[key]; inputEvents[key]=fn; }
   return () => {
      for (const [key,fn] of Object.entries(handlers)) if(inputEvents[key]===fn) inputEvents[key]=previous[key];
      inputEvents.worldAlignmentEnabled = alignment;
   };
}
