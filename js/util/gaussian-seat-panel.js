import { GAUSSIAN_SEATS } from './gaussian-cameras.mjs';

export function createSeatPanel({select,reset,overview,zoom}) {
   const host=document.createElement('section');
   host.id='gaussian-seat-panel';
   host.setAttribute('aria-label','Gaussian seat viewpoints');
   // Shadow DOM scopes the panel's styles to this scene.
   const root=host.attachShadow({mode:'open'});
   root.innerHTML=`<style>
      :host{position:fixed;right:18px;bottom:18px;z-index:10000;width:min(350px,calc(100vw - 36px));color:#eef3ff;font:13px/1.5 system-ui,sans-serif}
      *{box-sizing:border-box} .panel{padding:16px;background:rgba(17,23,37,.96);border:1px solid #40506c;border-radius:16px;box-shadow:0 10px 40px #0008}
      header{display:flex;align-items:center;justify-content:space-between;gap:12px} h2{font-size:17px;margin:0} .eyebrow{color:#8fa4c6;font-size:10px;letter-spacing:.15em;margin:0 0 3px}
      button{font:inherit;cursor:pointer;color:inherit;background:#26334b;border:1px solid #4b5b78;border-radius:8px;padding:8px;min-height:40px}
      button:hover{background:#344869} button[aria-pressed=true]{background:#bae5ce;color:#102b21;border-color:#bae5ce;font-weight:700} button:disabled{opacity:.45;cursor:wait}
      .seats{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:12px 0} .seat small{display:block;font-size:9px;opacity:.75}
      canvas{width:100%;height:auto;display:block;background:#080e18;border-radius:8px;aspect-ratio:798/588}
      .caption{display:flex;justify-content:space-between;color:#b7c6df;margin:7px 0} .actions{display:flex;gap:8px;margin-top:12px}.actions button{flex:1}
      label{display:flex;justify-content:space-between;margin-top:10px}input[type=range]{width:100%;accent-color:#bae5ce} .note{font-size:11px;color:#9aacca;margin:10px 0 0}
      .status{font-size:12px;min-height:18px;color:#bae5ce;margin:8px 0 0} .toggle{min-height:30px;padding:3px 8px}
      [hidden]{display:none!important}
   </style><div class="panel"><header><div><p class="eyebrow">GAUSSIAN · SEAT VIEWS</p><h2>Mezz · Row B</h2></div><button class="toggle" aria-expanded="true" aria-label="Collapse seat panel">收起</button></header>
      <div class="body"><nav class="seats" aria-label="Choose a seat"></nav>
      <div class="caption"><span>对应原照片</span><span class="seat-name">—</span></div>
      <canvas width="798" height="588" role="img" aria-label="Selected seat reference photo"></canvas>
      <div class="caption"><span>照片垂直视野</span><span class="fov">—</span></div>
      <label>取景缩放 <output>1.00×</output></label><input type="range" aria-label="Photo zoom" min="0.7" max="1.5" value="1" step="0.01">
      <div class="actions"><button class="reset">恢复机位</button><button class="overview">整体浏览</button></div>
      <p class="status" role="status" aria-live="polite">正在读取相机位置…</p>
      <p class="note">1–5 选座 · WASD 移动 · Home 恢复机位<br>VR：X 上一座 / B 下一座，A 恢复机位。<br>位置为照片重建估计；VR 视野以头显为准。</p></div></div>`;
   document.body.append(host);
   const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d'), buttons=[];
   let disposed=false, image, token=0;
   for(const [index,seat] of GAUSSIAN_SEATS.entries()) {
      const button=document.createElement('button'); button.className='seat'; button.disabled=true;
      button.innerHTML=`<small>MEZZ B</small>${seat.seat}`; button.title=seat.id;
      button.setAttribute('aria-label',`Mezz Row B ${seat.seat}`); button.setAttribute('aria-pressed','false');
      button.onclick=()=>select(index); root.querySelector('nav').append(button); buttons.push(button);
   }
   const slider=root.querySelector('input');
   slider.oninput=()=>{root.querySelector('output').value=Number(slider.value).toFixed(2)+'×';zoom(Number(slider.value));};
   root.querySelector('.reset').onclick=reset;
   root.querySelector('.overview').onclick=overview;
   const toggle=root.querySelector('.toggle'), body=root.querySelector('.body');
   toggle.onclick=()=>{body.hidden=!body.hidden;toggle.textContent=body.hidden?'展开':'收起';toggle.setAttribute('aria-expanded',String(!body.hidden));};
   // Keep pointer events off the scene's mouse/drag handlers.
   for(const name of ['pointerdown','pointerup','mousedown','mouseup','click','wheel']) host.addEventListener(name,e=>e.stopPropagation());
   const api={
      ready(){buttons.forEach(b=>b.disabled=false);},
      status(text){root.querySelector('.status').textContent=text;},
      setZoom(value){slider.value=value;root.querySelector('output').value=value.toFixed(2)+'×';},
      select(camera){
         const selection=++token;
         buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(camera?.seat===GAUSSIAN_SEATS[i].seat)));
         root.querySelector('.seat-name').textContent=camera?`Mezz Row B ${camera.seat}`:'整体浏览';
         root.querySelector('.fov').textContent=camera?`${camera.fov.toFixed(1)}°`:'自由视角';
         ctx.clearRect(0,0,canvas.width,canvas.height);
         if(!camera) return;
         canvas.setAttribute('aria-label',`Reference photo from Mezz Row B ${camera.seat}`);
         image=new Image();
         image.onload=()=>{if(!disposed && selection===token)ctx.drawImage(image,0,0,canvas.width,canvas.height);};
         image.onerror=()=>{if(!disposed && selection===token)api.status('原图无法加载；三维机位仍可使用。');};
         image.src=new URL(`../../final/result/rgb/${camera.id}.png`,import.meta.url).href;
      },
      dispose(){disposed=true;token++;if(image){image.onload=null;image.onerror=null;}host.remove();}
   };
   return api;
}
