import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ROOM, footprint, walls } from '../js/util/hw11-room-config.mjs';
import { saveAlignment, loadAlignment, validAlignment, nudgeAlignment } from '../js/util/hw11-room-calibration.mjs';
import { createRoomDecorations } from '../js/util/hw11-room-decor.mjs';
import { ALBUMS } from '../js/util/hw11-room-decor-config.mjs';
import { createRoomAudio } from '../js/util/hw11-room-audio.mjs';
const cg = await import('data:text/javascript;base64,' + Buffer.from(await readFile(new URL('../js/render/core/cg.js', import.meta.url), 'utf8')).toString('base64'));
const store = () => {
   const data = new Map();
   return { setItem: (k,v) => data.set(k,v), getItem: k => data.get(k) ?? null };
};

test('plan dimensions, rotated bed footprint, and wall extents use metres', () => {
   assert.ok(Math.abs(ROOM.width - 5.476) < 1e-10);
   assert.ok(Math.abs(ROOM.depth - 3.298) < 1e-10);
   assert.equal(ROOM.height, 2.94);
   assert.deepEqual(ROOM.furniture[0].size, [1.85, 1.35]);
   for (const raw of ROOM.furniture) {
      const f = footprint(raw);
      assert.ok(f.x - f.size[0]/2 >= 0);
      assert.ok(f.x + f.size[0]/2 <= ROOM.width);
      assert.ok(f.z - f.size[1]/2 >= 0);
      assert.ok(f.z + f.size[1]/2 <= ROOM.depth + 1e-10);
   }
   assert.equal(walls().length, 4);
   for (const w of walls()) {
      const m = cg.mMultiply(cg.mTranslate(w.p), cg.mRotateY(w.yaw));
      const normal = cg.mTransform(m, [0,0,.01]);
      assert.ok(normal[0] > 0 && normal[0] < ROOM.width && normal[2] > 0 && normal[2] < ROOM.depth);
   }
});

test('personal alignment round-trips yaw and translation, rejects malformed transforms', () => {
   const storage = store(), m = cg.mMultiply(cg.mTranslate(1,.2,-3), cg.mRotateY(.7));
   saveAlignment(storage,m);
   assert.deepEqual(loadAlignment(storage),m);
   assert.equal(loadAlignment(store()),null);
   assert.equal(validAlignment(cg.mScale(2)),false);
   assert.equal(validAlignment(Array(16).fill(NaN)),false);
   assert.throws(() => saveAlignment(storage,[1,2,3]));
});

test('joystick calibration rejects drift, provides fine motion, and keeps metre scale and centre', () => {
   const m = cg.mMultiply(cg.mTranslate(2,.3,-1),cg.mRotateY(.6));
   assert.equal(nudgeAlignment(m,{x:.1,y:NaN},{x:0,y:0},false,.05,ROOM.calibration),null);
   const moved = nudgeAlignment(m,{x:1,y:0},{x:0,y:0},false,.05,ROOM.calibration);
   const fine = nudgeAlignment(m,{x:1,y:0},{x:0,y:0},true,.05,ROOM.calibration);
   assert.ok(Math.abs(cg.distance(moved.slice(12,15),m.slice(12,15)) - .0125) < 1e-9);
   assert.ok(Math.abs(cg.distance(fine.slice(12,15),m.slice(12,15)) - .002) < 1e-9);
   let turned = m;
   for (let i=0; i<1000; i++) turned = nudgeAlignment(turned,{x:0,y:0},{x:1,y:0},false,.05,ROOM.calibration);
   assert.deepEqual(turned.slice(12,15),m.slice(12,15));
   assert.equal(validAlignment(turned),true);
   const raised = nudgeAlignment(m,{x:0,y:0},{x:0,y:-1},true,.05,ROOM.calibration);
   assert.ok(Math.abs(raised[13] - m[13] - .001) < 1e-9);
   assert.deepEqual(nudgeAlignment(m,{x:1,y:0},{x:0,y:0},false,10,ROOM.calibration),moved);
});

// Framework-shaped harness exercises the scene without claiming headset/render QA.
class Node {
   constructor(form, parent) { this.form = form; this.parent = parent; this.children = []; this.m = cg.mIdentity(); }
   add(form) { const n = new Node(form,this); this.children.push(n); return n; }
   identity() { this.m = cg.mIdentity(); return this; }
   move(...p) { this.m = cg.mMultiply(this.m,cg.mTranslate(Array.isArray(p[0]) ? p[0] : p)); return this; }
   turnY(t) { this.m = cg.mMultiply(this.m,cg.mRotateY(t)); return this; }
   turnX(t) { this.m = cg.mMultiply(this.m,cg.mRotateX(t)); return this; }
   scale(...s) { this.m = cg.mMultiply(this.m,cg.mScale(...s)); return this; }
   getGlobalMatrix() { return cg.mMultiply(this.parent ? this.parent.getGlobalMatrix() : globalThis.window.worldCoords,this.m); }
   color(v) { this.rgb = v; return this; }
   info(v) { this.text = v; return this; }
   opacity() { return this; }
   dull() { return this; }
   turnZ(t) { this.m = cg.mMultiply(this.m,cg.mRotateZ(t)); return this; }
   txtr(v) { this.texture = v; return this; }
   txtrSrc(slot,path) { (this.textures ??= new Map()).set(slot,path); return this; }
   placeLimb() { return this; }
   control(k,l,f) { (this.actions ??= {})[k] = f; }
   animate(f) { this.frame = f; }
}

test('scene shows only four directions, lowers desk marker, locks alignment and cleans handlers', async () => {
   globalThis.window = { worldCoords: cg.mIdentity() };
   globalThis.localStorage = store();
   const oldPress = () => {};
   globalThis.inputEvents = { onPress: oldPress, worldAlignmentEnabled: true };
   globalThis.clay = { root: () => ({ setMatrix() {} }) };
   const beam = { isEnabled: true, m: true, beamMatrix: () => cg.mIdentity() };
   globalThis.__roomTest = { cg, buttonState: {left: [],right: []}, joyStickState: {left:{x:0,y:0},right:{x:0,y:0}}, lcb: beam, rcb: beam,
      gltfRoot: {}, setOriginPos() {}, ROOM, footprint, walls, saveAlignment, loadAlignment, nudgeAlignment, createRoomDecorations, createRoomAudio };
   const source = (await readFile(new URL('../js/scenes/hw11-room.js',import.meta.url),'utf8'))
      .replace(/^import .*;\n/gm,'');
   const scene = await import('data:text/javascript;base64,' + Buffer.from(
      'const {cg,buttonState,joyStickState,lcb,rcb,gltfRoot,setOriginPos,ROOM,footprint,walls,saveAlignment,loadAlignment,nudgeAlignment,createRoomDecorations,createRoomAudio}=globalThis.__roomTest;\n'+source).toString('base64'));
   const model = new Node();
   await scene.init(model);
   assert.equal(inputEvents.worldAlignmentEnabled,false);
   model.frame();
   const room = model.children[0], [guides,furniture,content] = room.children;
   const ne = cg.mTransform(room.getGlobalMatrix(), [ROOM.width,0,0]);
   const nw = cg.mTransform(room.getGlobalMatrix(), [0,0,0]);
   assert.ok(Math.abs(ne[0] - 4.826/2) < 1e-10); // east wall stays at original position
   assert.ok(Math.abs(ne[2] - (-3.048/2)) < 1e-10); // north wall stays fixed
   const se = cg.mTransform(room.getGlobalMatrix(), [ROOM.width,0,ROOM.depth]);
   assert.ok(Math.abs(se[2] - (3.048/2 + .25)) < 1e-10); // south retracted by a further 5 cm
   assert.ok(Math.abs(nw[0] - (-4.826/2 - .65)) < 1e-10); // west retracted by 10 cm
   assert.ok(Math.abs(ne[1]) < 1e-10); // calibrated floor stays fixed
   const ceiling = cg.mTransform(room.getGlobalMatrix(), [ROOM.width,ROOM.height,0]);
   assert.ok(Math.abs(ceiling[1] - 2.94) < 1e-10); // only ceiling rises 20 cm
   assert.equal(furniture.m[0],0);
   assert.equal(guides.children.filter(n => n.children.some(c => c.form === 'square')).length,4);
   const tests = guides.children.find(n => n.children.some(c => c.form === 'octahedron'));
   assert.equal(tests.children.length,1); // the middle colour-test sphere was removed
   const target = tests.children[0];
   assert.ok(Math.abs(target.m[13] - .70)<1e-10);
   const all = n => [n,...n.children.flatMap(all)];
   const texts = all(model).filter(n=>n.form==='label').map(n=>n.text).sort();
   assert.deepEqual(texts,['EAST','NORTH','SOUTH','WEST']);
   const before = cg.mTransform(target.getGlobalMatrix(),[0,0,0]);
   const explicitAlignment = cg.mMultiply(cg.mTranslate(2,.1,-1),cg.mRotateY(.4));
   saveAlignment(localStorage, explicitAlignment);
   model.actions.r();
   const after = cg.mTransform(target.getGlobalMatrix(),[0,0,0]);
   const expected = cg.mTransform(window.worldCoords,before);
   after.forEach((v,i) => assert.ok(Math.abs(v-expected[i]) < 1e-9));
   model.actions.c(); model.frame(); assert.equal(guides.m[0],0);
   model.actions.f(); model.frame(); assert.equal(furniture.m[0],1);
   model.actions.s();
   const saved = window.worldCoords.slice();
   window.worldCoords = cg.mIdentity(); model.actions.r();
   assert.deepEqual(window.worldCoords,saved);
   model.frame(); // restore re-enables the guides and their temporary test geometry
   const fixedPosition = cg.mTransform(target.getGlobalMatrix(),[0,0,0]);
   for (let i=0; i<60; i++) {
      clay.pose = { transform: { matrix: cg.mTranslate(0,1.6,-i*.02) }, emulatedPosition: false };
      window.worldCoords[14] += .02; // unexpected in-place framework edit must not alias saved alignment
      model.frame();
      assert.deepEqual(window.worldCoords,saved);
      assert.deepEqual(cg.mTransform(target.getGlobalMatrix(),[0,0,0]),fixedPosition);
   }
   scene.deinit(); assert.equal(inputEvents.onPress,oldPress);
   assert.equal(inputEvents.worldAlignmentEnabled,true);
});

test('all eight local covers load and gallery interactions survive room calibration', async () => {
   globalThis.window = {worldCoords:cg.mMultiply(cg.mTranslate(1,.1,-2),cg.mRotateY(.8))};
   const model=new Node(), parent=model.add();
   const selections=[];
   const decor=createRoomDecorations(model,parent,ROOM,cg,{onAlbumChange:a=>selections.push(a?.id || null)});
   assert.deepEqual(decor.wallDecorations.map(d=>d.wall).sort(),['east','south','west']);
   assert.equal(decor.records.length,8);
   const gallery = decor.records[0].card.parent;
   assert.ok(Math.abs(gallery.m[12])<1e-10); // west wall
   assert.ok(Math.abs(gallery.m[8]-1)<1e-10); // front normal points east into room
   assert.ok(Math.abs(cg.norm(decor.records[0].card.m.slice(0,3))-.75)<1e-10);
   assert.ok(Math.abs(decor.tree.m[12]-.43)<1e-10);
   assert.ok(Math.abs(decor.tree.m[14]-(ROOM.depth-.43))<1e-10);
   assert.equal(decor.tree.m[13],0); // southwest ground level
   assert.ok(Math.abs(decor.globe.m[13]-.70)<1e-10);
   for (const [i,a] of ALBUMS.entries()) {
      assert.equal(model.textures.get(i+1),'photo/'+a.file);
      assert.ok((await readFile(new URL('../photo/'+a.file,import.meta.url))).length>0);
   }
   const record=decor.records[2];
   // Ray is in tracking space, perpendicular to the smaller west-wall card.
   const ray=cg.mMultiply(record.card.getGlobalMatrix(),cg.mTranslate(0,0,1));
   assert.equal(decor.press(ray),true);
   assert.equal(decor.selectedId,record.album.id);
   decor.update(0); decor.update(.05);
   assert.ok(record.spin>0);
   const tint=decor.bulbs[0].node.rgb;
   assert.ok(tint[2]>tint[0]); // blue Short n' Sweet palette, not the default warm bulbs
   assert.equal(decor.press(cg.mMultiply(record.card.getGlobalMatrix(),cg.mTranslate(0,2,1))),false);
   assert.equal(decor.selectedId,record.album.id);
   decor.press(ray); assert.equal(decor.selectedId,null);
   const eternal=decor.records.find(r=>r.album.id==='eternal_sunshine');
   assert.ok((await readFile(new URL('../photo/eternal.mp3',import.meta.url))).length>0);
   const eternalRay=cg.mMultiply(eternal.card.getGlobalMatrix(),cg.mTranslate(0,0,1));
   decor.press(eternalRay); assert.equal(selections.at(-1),'eternal_sunshine');
   assert.equal(eternal.album.audio,'photo/eternal.mp3');
   decor.press(eternalRay); assert.equal(selections.at(-1),null);
   const starRay=cg.mMultiply(decor.star.getGlobalMatrix(),cg.mTranslate(0,0,1));
   assert.equal(decor.press(starRay),true);
   assert.equal(decor.lightsOn,false);
   const globeRay=cg.mMultiply(decor.globe.getGlobalMatrix(),cg.mTranslate(0,.175,1));
   assert.equal(decor.press(globeRay),true);
   assert.equal(decor.snowRemaining,6);
   decor.update(.10);
   assert.ok(decor.snowRemaining<6 && decor.snowRemaining>0);
   for(const flake of decor.snow) {
      const p=flake.node.m.slice(12,15);
      assert.ok(cg.distance(p,[0,.175,0])<.145); // snow remains inside the glass
   }
   const prior=cg.mTransform(record.card.getGlobalMatrix(),[0,0,0]);
   window.worldCoords=cg.mMultiply(cg.mTranslate(2,0,1),window.worldCoords);
   const next=cg.mTransform(record.card.getGlobalMatrix(),[0,0,0]);
   assert.ok(Math.abs(next[0]-prior[0]-2)<1e-9);
   assert.ok(Math.abs(next[2]-prior[2]-1)<1e-9);
});
