import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const cg = await import('data:text/javascript;base64,' + Buffer.from(await readFile(new URL('../js/render/core/cg.js',import.meta.url),'utf8')).toString('base64'));

test('room opt-out blocks controller following and automatic origin changes without blocking trigger events', async () => {
   globalThis.window = globalThis;
   let motion = 0, grabs = false, autoRestores = 0, presses = 0, events = [];
   let rendered;
   globalThis.clay = { root: () => ({setMatrix: m => { rendered = m.slice(); }}) };
   globalThis.clientID = 0;
   globalThis.clients = [0];
   globalThis.clientState = {
      finger: (_id,hand) => [motion + (hand === 'left' ? -.2 : .2),1,motion],
      pinch: () => grabs,
      button: () => false,
   };
   const sceneGlobal = { gltfRoot: {} };
   const sync = { setOriginPos() {}, syncBound() { autoRestores++; worldCoords = cg.mTranslate(100,0,100); } };
   globalThis.__inputTest = { cg, sceneGlobal, sync, controllerMatrix: {}, controllerEventTypes: () => events.splice(0) };
   const source = (await readFile(new URL('../js/render/core/inputEvents.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'');
   const { InputEvents } = await import('data:text/javascript;base64,' + Buffer.from(
      'const {cg,sceneGlobal:global,sync,controllerMatrix,controllerEventTypes}=globalThis.__inputTest;\n' + source).toString('base64'));
   const input = new InputEvents();
   assert.equal(input.worldAlignmentEnabled,true);
   input.worldAlignmentEnabled = false;
   input.onPress = () => presses++;
   const fixed = cg.mMultiply(cg.mTranslate(2,.1,-1),cg.mRotateY(.4));
   worldCoords = fixed.slice();
   for (let i=0; i<80; i++) {
      motion = i * .02; // walk forward while hands move with the body
      grabs = i < 40; // even accidental legacy grab must not move the room
      if (i === 10) events = ['R0_press'];
      if (i === 11) events = ['R0_release'];
      input.update();
      assert.deepEqual(worldCoords,fixed);
      assert.deepEqual(rendered,fixed);
   }
   assert.equal(presses,1);
   assert.equal(autoRestores,0);
   // Defaults still allow native behavior for every other course scene.
   input.worldAlignmentEnabled = true;
   for (let i=0; i<21; i++) input.update();
   assert.ok(autoRestores > 0);
});
