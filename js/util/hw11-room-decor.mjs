import { ALBUMS, DECOR } from './hw11-room-decor-config.mjs';

export function createRoomDecorations(model, parent, room, cg, events = {}) {
   const root = parent.add(), warm = DECOR.lights.color, green = [.07,.23,.15], gold = [.85,.61,.25];
   const shape = (p,form,at,size,color) => p.add(form).move(at).scale(size).color(color).dull();
   const bulbs = [], records = [], wallDecorations = [];
   let selectedId = null, lightsOn = true;
   const west = DECOR.gallery.wall === 'west';
   const gallery = root.add().move(west ? 0 : room.width,0,room.depth/2).turnY(west ? Math.PI/2 : -Math.PI/2);
   ALBUMS.forEach((album,i) => {
      const slot = i + 1;
      model.txtrSrc(slot, 'photo/' + album.file);
      const col = i % DECOR.gallery.columns, row = Math.floor(i/DECOR.gallery.columns);
      const p = [(col - (DECOR.gallery.columns-1)/2)*DECOR.gallery.spacing, DECOR.gallery.rowsY[row], DECOR.gallery.wallInset];
      const card = gallery.add().move(p).scale(DECOR.gallery.scale), sleeveX = -.075;
      // A narrow walnut shelf and an independent, coloured vinyl behind the sleeve.
      shape(card,'cube',[.02,-.245,.055],[.307,.012,.075],[.24,.15,.09]);
      const vinyl = card.add().move(DECOR.gallery.recordOffset,0,.024);
      shape(vinyl,'tubeZ',[0,0,0],[DECOR.gallery.recordRadius,DECOR.gallery.recordRadius,.006],album.color);
      const grooveColor = album.color.map(c => c*.62);
      for (const radius of [.109,.137,.161])
         shape(vinyl,'ringZ',[0,0,.007],[radius,radius,.03],grooveColor);
      shape(vinyl,'diskZ',[0,0,.009],[.052,.052,1],[1,1,1]).txtr(slot);
      shape(vinyl,'diskZ',[0,0,.010],[.006,.006,1],[.06,.05,.04]);
      shape(card,'cube',[sleeveX,0,.033],[.209,.209,.009],[.12,.10,.08]);
      const cover = shape(card,'square',[sleeveX,0,.044],[DECOR.gallery.coverSize/2,DECOR.gallery.coverSize/2,1],[1,1,1]).txtr(slot);
      const accent = shape(card,'cube',[.02,-.222,.085],[.28,.002,.003],album.color);
      records.push({album,card,cover,vinyl,accent,spin:0});
   });

   const tree = root.add().move(DECOR.tree.westInset,0,room.depth-DECOR.tree.southInset);
   shape(tree,'tubeY',[0,.10,0],[.055,.10,.055],[.28,.16,.08]);
   const tiers = [[.36,.38,.26],[.65,.30,.27],[.92,.22,.24],[1.14,.14,.21]];
   tiers.forEach(([y,r,h],i) => shape(tree,'coneY',[0,y,0],[r,h,r],[.055+i*.012,.23+i*.018,.14+i*.009]));
   // Spiral bulbs follow the stacked branch silhouette without particles or shaders.
   for (let i=0;i<24;i++) {
      const f=i/23, y=.24+f*1.02, radius=.34*(1-f)+.045, a=f*Math.PI*8;
      const p=[radius*Math.cos(a),y,radius*Math.sin(a)];
      bulbs.push({node:shape(tree,'sphere',p,[.012,.015,.012],warm),phase:i*.7});
   }
   for (let i=0;i<12;i++) {
      const f=i/12, a=i*2.4, r=.31*(1-f)+.035;
      shape(tree,'sphere',[r*Math.cos(a),.30+f*.9,r*Math.sin(a)],[.026,.03,.026],i%2 ? gold : [.64,.08,.10]);
   }
   const star = tree.add().move(0,DECOR.tree.height,0).turnY(-Math.PI/4);
   for(let i=0;i<5;i++) {
      const a=i*Math.PI*2/5;
      star.add().turnZ(-a).add('coneY').move(0,.046,0).scale(.029,.071,.012).color(gold).dull();
   }
   shape(star,'sphere',[0,0,0],[.035,.035,.014],gold);
   const gift = (p,size,color) => {
      const g=tree.add().move(p);
      shape(g,'cube',[0,size[1],0],size,color);
      shape(g,'cube',[0,size[1],0],[size[0]*1.02,size[1]*1.01,.012],gold);
      shape(g,'cube',[0,size[1],0],[.012,size[1]*1.01,size[2]*1.02],gold);
      for(const x of [-.025,.025]) shape(g,'torusY',[x,2*size[1]+.015,0],[.027,.008,.016],gold);
   };
   gift([-.25,0,.16],[.105,.075,.075],[.56,.10,.12]);
   gift([.17,0,.22],[.075,.11,.075],[.24,.41,.31]);
   gift([.03,0,-.21],[.08,.06,.08],[.80,.71,.53]);

   // Tabletop snow globe: a visible wood base, miniature fir and translucent shell.
   const desk = room.furniture.find(f=>f.id==='desk');
   const deskZ = desk.southInset === undefined ? desk.z : room.depth-desk.southInset-desk.size[1]/2;
   const globe = root.add().move(desk.x,room.test.deskMarkerY,deskZ);
   shape(globe,'tubeY',[0,.018,0],[.12,.018,.12],[.25,.14,.08]);
   shape(globe,'ringY',[0,.039,0],[.115,.03,.115],gold);
   shape(globe,'diskY',[0,.04,0],[.115,1,.115],[.91,.94,.96]);
   shape(globe,'tubeY',[0,.07,0],[.008,.025,.008],[.3,.18,.1]);
   for(const [y,r,h] of [[.10,.055,.04],[.15,.04,.04],[.19,.026,.035]])
      shape(globe,'coneY',[0,y,0],[r,h,r],green);
   shape(globe,'sphere',[0,.23,0],[.009,.012,.009],gold);
   const snow = Array.from({length:DECOR.snowglobe.snowflakes},(_,i)=>({
      node:shape(globe,'sphere',[0,.06,0],[.0025,.0025,.0025],[1,1,1]),phase:i*.6180339%1,
   }));
   shape(globe,'sphere',[0,.175,0],Array(3).fill(DECOR.snowglobe.radius),[.68,.85,.95]).opacity(.13);
   let snowRemaining=0, snowElapsed=0;

   const wreath = root.add().move(DECOR.wreath.x,DECOR.wreath.y,room.depth-DECOR.wreath.southInset).turnY(Math.PI);
   for(let i=0;i<18;i++) {
      const a=i*Math.PI/9, r=DECOR.wreath.radius;
      shape(wreath,'sphere',[r*Math.cos(a),r*Math.sin(a),.012],[.074,.067,.045],green);
      if(i%3===0) shape(wreath,'sphere',[r*Math.cos(a),r*Math.sin(a),.065],[.023,.023,.023],[.68,.08,.12]);
   }
   for(const side of [-1,1]) {
      const bow=wreath.add().move(side*.07,-.24,.075).turnZ(side*.35);
      shape(bow,'torusZ',[0,0,0],[.08,.052,.013],[.65,.07,.11]);
      shape(bow,'cube',[0,-.09,0],[.025,.07,.008],[.65,.07,.11]);
   }
   shape(wreath,'sphere',[0,-.24,.078],[.035,.032,.02],[.76,.13,.15]);

   // Two high wall strings, with a repeating sag between suspension points.
   const string = (p,yaw,length) => {
      const group=root.add().move(p).turnY(yaw);
      let prev;
      for(let i=0;i<DECOR.lights.bulbs;i++) {
         const t=i/(DECOR.lights.bulbs-1), x=(t-.5)*length;
         const y=-DECOR.lights.sag*Math.abs(Math.sin(t*Math.PI*3));
         const pt=[x,y,.035];
         if(prev) group.add('tubeZ').placeLimb(prev,pt,.0025).color(green).dull();
         bulbs.push({node:shape(group,'sphere',[x,y-.025,.04],[.014,.021,.014],warm),phase:i*.5});
         prev=pt;
      }
   };
   string([room.width,DECOR.lights.y,room.depth/2],-Math.PI/2,room.depth-.20);
   string([room.width/2,DECOR.lights.y,room.depth],Math.PI,room.width-.20);
   string([0,DECOR.lights.y,room.depth/2],Math.PI/2,room.depth-.20);

   // North is the physical window: all additions are explicitly wall-scoped.
   const wallGroup = wall => {
      if(!DECOR.wallDecor.walls.includes(wall)) return null;
      const p=wall==='west' ? [0,0,room.depth/2] : wall==='east' ? [room.width,0,room.depth/2] : [room.width/2,0,room.depth];
      const yaw=wall==='west' ? Math.PI/2 : wall==='east' ? -Math.PI/2 : Math.PI;
      const group=root.add().move(p).turnY(yaw).move(0,0,DECOR.wallDecor.inset);
      wallDecorations.push({wall,group});return group;
   };
   const line = (p,a,b,r=.002,color=gold) => p.add('tubeZ').placeLimb(a,b,r).color(color).dull();
   const wallStar = (p,x,y,size) => {
      const g=p.add().move(x,y,.025);
      for(let i=0;i<5;i++) g.add().turnZ(-i*Math.PI*2/5).add('coneY')
         .move(0,size*.40,0).scale(size*.25,size*.62,size*.09).color(gold).dull();
      shape(g,'sphere',[0,0,0],[size*.28,size*.28,size*.10],gold);
   };
   const snowflake = (p,x,y,size) => {
      const g=p.add().move(x,y,.03);
      for(let i=0;i<6;i++) {
         const a=i*Math.PI/3, tip=[Math.sin(a)*size,Math.cos(a)*size,.01];
         line(g,[0,0,.01],tip,.002,[.80,.91,1]);
         const joint=[tip[0]*.65,tip[1]*.65,.01];
         for(const side of [-1,1]) {
            const b=a+side*.65;
            line(g,joint,[joint[0]-Math.sin(b)*size*.30,joint[1]-Math.cos(b)*size*.30,.01],.0015,[.80,.91,1]);
         }
      }
   };
   const westDecor=wallGroup('west');
   if(westDecor) {
      // Evergreen frame above and beside the smaller record display.
      for(let i=0;i<13;i++) {
         const x=-1.1+i*2.2/12, y=2.35-.05*Math.cos(i*.7);
         shape(westDecor,'sphere',[x,y,0],[.13,.048,.035],green).turnZ(i%2 ? .3 : -.3);
         if(i%2===0) bulbs.push({node:shape(westDecor,'sphere',[x,y-.07,.05],[.012,.018,.012],warm),phase:i});
      }
      for(const side of [-1,1]) for(let i=0;i<5;i++)
         shape(westDecor,'sphere',[side*1.1,2.25-i*.17,0],[.05,.12,.035],green);
      wallStar(westDecor,-1.1,1.18,.065); wallStar(westDecor,1.1,1.18,.065);
   }
   const eastDecor=wallGroup('east');
   if(eastDecor) {
      const y=DECOR.wallDecor.mobileY;
      // An open crescent, gold constellation links and hanging stars/snowflakes.
      let previous;
      for(let i=0;i<=14;i++) {
         const a=.3*Math.PI+i*1.4*Math.PI/14, pt=[.24*Math.cos(a),y+.24*Math.sin(a),.02];
         if(previous) line(eastDecor,previous,pt,.009); previous=pt;
      }
      for(const [i,x] of [-.95,-.47,0,.47,.95].entries()) {
         const top=2.43, bottom=y-.38-(i%2)*.23;
         line(eastDecor,[x,top,0],[x,bottom+.10,0],.0018);
         if(i%2===0) wallStar(eastDecor,x,bottom,.085);
         else snowflake(eastDecor,x,bottom,.09);
         bulbs.push({node:shape(eastDecor,'sphere',[x,top,.035],[.014,.014,.014],warm),phase:i*.8});
      }
      for(const x of [-.72,.72]) shape(eastDecor,'ringZ',[x,y,.02],[.045,.045,.04],gold);
   }
   const southDecor=wallGroup('south');
   if(southDecor) {
      for(const side of [-1,1]) {
         const x=side*1.22;
         line(southDecor,[x,2.50,0],[x,1.69,0],.002);
         wallStar(southDecor,x,2.23,.10);
         shape(southDecor,'sphere',[x,1.97,.02],[.065,.085,.05],side<0 ? [.65,.10,.15] : gold);
         snowflake(southDecor,x,1.56,.095);
      }
   }

   // Intersections use a common tracking-space ray and current global matrices.
   const rayFor = (matrix,node) => {
      const inv=cg.mInverse(node.getGlobalMatrix());
      const start=cg.mTransform(inv,matrix.slice(12,15));
      const end=cg.mTransform(inv,cg.add(matrix.slice(12,15),cg.scale(matrix.slice(8,11),-1)));
      // Keep d unnormalised in local space: t stays in tracking metres even
      // when record cards are uniformly scaled down.
      return {o:start,d:cg.subtract(end,start)};
   };
   const press = matrix => {
      if(!matrix || matrix.length!==16) return false;
      let nearest=null;
      for(const r of records) {
         const {o,d}=rayFor(matrix,r.card);
         if(Math.abs(d[2])<1e-8) continue;
         const t=(.06-o[2])/d[2];
         if(t<0) continue;
         const x=o[0]+t*d[0], y=o[1]+t*d[1];
         if(x<-.29 || x>.36 || Math.abs(y)>.22) continue;
         if(!nearest || t<nearest.t) nearest={kind:'record',r,t};
      }
      for(const [node,center,radius,kind] of [[star,[0,0,0],.11,'star'],[globe,[0,.175,0],DECOR.snowglobe.radius,'globe']]) {
         const ray=rayFor(matrix,node), o=cg.subtract(ray.o,center), d=ray.d;
         const a=cg.dot(d,d), b=cg.dot(o,d), c=cg.dot(o,o)-radius*radius;
         const discriminant=b*b-a*c;
         if(discriminant<0 || a<1e-10) continue;
         const entry=(-b-Math.sqrt(discriminant))/a, exit=(-b+Math.sqrt(discriminant))/a;
         const t=entry>=0 ? entry : exit;
         if(t>=0 && (!nearest || t<nearest.t)) nearest={kind,t};
      }
      if(!nearest) return false;
      if(nearest.kind==='star') lightsOn=!lightsOn;
      else if(nearest.kind==='globe') {snowRemaining=DECOR.snowglobe.snowSeconds;snowElapsed=0;}
      else {
         selectedId=selectedId===nearest.r.album.id ? null : nearest.r.album.id;
         events.onAlbumChange?.(records.find(r=>r.album.id===selectedId)?.album || null);
      }
      return true;
   };
   let lastTime=null;
   const update = time => {
      const dt=lastTime===null ? 0 : Math.max(0,Math.min(.05,time-lastTime)); lastTime=time;
      snowRemaining=Math.max(0,snowRemaining-dt);
      if(snowRemaining>0) snowElapsed+=dt;
      snow.forEach((flake,i)=>{
         const f=snowRemaining>0 ? ((flake.phase-snowElapsed*.25)%1+1)%1 : .025+(i%3)*.025;
         const y=.055+.23*f, r=Math.sqrt(Math.max(0,DECOR.snowglobe.radius**2-(y-.175)**2))*.75;
         const a=i*2.4+(snowRemaining>0 ? snowElapsed*1.7 : 0);
         flake.node.identity().move(r*Math.cos(a),y,r*Math.sin(a)).scale(.0025);
      });
      const chosen=records.find(r=>r.album.id===selectedId);
      const tint=chosen ? chosen.album.color.map(c=>.25+.9*c) : warm;
      for(const r of records) {
         if(r.album.id===selectedId) r.spin+=dt*.7;
         r.vinyl.identity().move(DECOR.gallery.recordOffset,0,.024).turnZ(r.spin);
         r.accent.color(r.album.id===selectedId ? [1,.87,.49] : r.album.color);
      }
      for(const b of bulbs) {
         const glow=lightsOn ? 1.1+.12*Math.sin(time*.8+b.phase) : .12;
         b.node.color(tint.map(c=>c*glow));
      }
   };
   return {root,records,tree,star,globe,snow,bulbs,wallDecorations,press,update,get selectedId(){return selectedId;},get lightsOn(){return lightsOn;},get snowRemaining(){return snowRemaining;}};
}
