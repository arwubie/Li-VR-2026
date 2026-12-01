import * as cg from '../render/core/cg.js';
import { buttonState, joyStickState } from '../render/core/controllerInput.js';
import { lcb, rcb } from '../handle_scenes.js';
import { gltfRoot } from '../global.js';
import { ROOM, footprint, walls } from '../util/hw11-room-config.mjs';
import { saveAlignment, loadAlignment, nudgeAlignment } from '../util/hw11-room-calibration.mjs';
import { createRoomDecorations } from '../util/hw11-room-decor.mjs';
import { createRoomAudio } from '../util/hw11-room-audio.mjs';

export const reloadOnFocus = false;
let cleanup;
export const init = async model => {
   cleanup?.();
   const previousWorldAlignment = inputEvents.worldAlignmentEnabled;
   inputEvents.worldAlignmentEnabled = false;
   // Every calibration aid and future decoration has this same room-local parent.
   const room = model.add().move(ROOM.eastWallX - ROOM.width, ROOM.floorOffsetY, ROOM.northWallZ);
   const calibration = room.add(), furniture = room.add(), content = room.add();
   let calibrating = true, showFurniture = false;
   // Own a copy: worldCoords is a mutable framework global, not our source of truth.
   let alignment = window.worldCoords.slice();
   const label = (parent, text, p, size = .022) =>
      parent.add('label').info(text).move(p).scale(size).color(.3, .9, 1);
   const edge = (a, b) => calibration.add('tubeZ').placeLimb(a, b, ROOM.debug.edgeRadius).color(.2,.8,1);
   for (const w of walls()) {
      const face = calibration.add().move(w.p).turnY(w.yaw);
      face.add('square').scale(w.width/2, ROOM.height/2, 1).opacity(ROOM.debug.wallOpacity).color(.15,.6,1);
      const marker = content.add().move(w.p).turnY(w.yaw);
      label(marker, w.name.split(' /')[0], [0, ROOM.debug.markerY - ROOM.height/2, .025]);
   }
   for (const x of [0, ROOM.width]) for (const z of [0, ROOM.depth]) {
      edge([x,0,z], [x,ROOM.height,z]);
      for (const y of [0, ROOM.height])
         calibration.add('sphere').move(x,y,z).scale(.025).color(1,.7,.15);
   }
   for (const y of [0, ROOM.height]) {
      edge([0,y,0], [ROOM.width,y,0]); edge([0,y,ROOM.depth], [ROOM.width,y,ROOM.depth]);
      edge([0,y,0], [0,y,ROOM.depth]); edge([ROOM.width,y,0], [ROOM.width,y,ROOM.depth]);
   }
   // A real metre reference helps distinguish an offset from a dimension error.
   for (let x = 0; x <= Math.floor(ROOM.width); x++) {
      edge([x,0,.01], [x,.12,.01]);
   }
   for (const raw of ROOM.furniture) {
      const f = footprint(raw), group = furniture.add().move(f.x, ROOM.debug.footprintY, f.z);
      group.add('square').turnX(-Math.PI/2).scale(f.size[0]/2, f.size[1]/2, 1)
         .opacity(.35).color(.9,.6,.2);
   }
   // Temporary alignment objects belong to the guides, not the decorated room.
   const tests = calibration.add();
   const desk = footprint(ROOM.furniture.find(f => f.id === 'desk'));
   tests.add('octahedron').move(desk.x, ROOM.test.deskMarkerY, desk.z).scale(.065).color(1,.7,.2);
   const audio = createRoomAudio();
   const decorations = createRoomDecorations(model, content, ROOM, cg, {onAlbumChange: audio.select});
   const previousXRSelect = inputEvents.onXRSelectStart;
   const unlock = () => { audio.unlock(); };
   const xrSelect = ev => { previousXRSelect?.(ev); unlock(); };
   inputEvents.onXRSelectStart = xrSelect;
   globalThis.document?.addEventListener('pointerdown', unlock);
   const applyAlignment = m => {
      alignment = m.slice();
      window.worldCoords = alignment.slice();
      clay.root().setMatrix(alignment.slice());
      clay.inverseRootMatrix = cg.mInverse(alignment);
      gltfRoot.matrix = alignment.slice();
   };
   const toggleCalibration = () => { calibrating = !calibrating; };
   const toggleFurniture = () => { showFurniture = !showFurniture; };
   const save = () => {
      try {
         saveAlignment(localStorage, alignment);
         console.info('Room alignment saved');
      } catch (e) { console.error('Room alignment save failed', e); }
   };
   const restore = () => {
      try {
         const m = loadAlignment(localStorage);
         if (!m) { console.warn('No saved room alignment'); return; }
         // Same setters used by InputEvents; refresh all representations together.
         applyAlignment(m);
         calibrating = true;
         console.info('Room alignment restored');
      } catch (e) { console.error('Room alignment restore failed', e); }
   };
   model.control('c', 'Room calibration', toggleCalibration);
   model.control('f', 'Furniture footprints', toggleFurniture);
   model.control('s', 'Save room alignment', save);
   model.control('r', 'Restore room alignment', restore);
   const previousPress = inputEvents.onPress;
   const press = hand => {
      const beam = hand === 'left' ? lcb : rcb;
      if (!beam?.m || !beam.isEnabled) return;
      decorations.press(beam.beamMatrix());
   };
   inputEvents.onPress = press;
   const actions = [['left',4,toggleCalibration], ['left',5,toggleFurniture], ['right',4,save], ['right',5,restore]];
   const down = actions.map(([h,b]) => !!buttonState[h]?.[b]?.pressed);
   let lastTime = performance.now();
   model.animate(() => {
      const nowTime = performance.now(), dt = (nowTime - lastTime) / 1000;
      lastTime = nowTime;
      actions.forEach(([hand,b,action], i) => {
         const now = !!buttonState[hand]?.[b]?.pressed;
         if (now && !down[i]) action();
         down[i] = now;
      });
      // This scene owns alignment: the legacy world drag/auto-restore is paused.
      // Hidden guides disable all room movement; XR viewer movement stays native.
      if (calibrating && !window.handtracking
         && !buttonState.left?.[3]?.pressed && !buttonState.right?.[3]?.pressed) {
         const fine = !!buttonState.left?.[1]?.pressed;
         const next = nudgeAlignment(alignment, joyStickState.left, joyStickState.right,
            fine, dt, ROOM.calibration);
         if (next) {
            applyAlignment(next);
         }
      }
      // Reassert the fixed XR-floor alignment, never derive it from head position.
      applyAlignment(alignment);
      calibration.identity().scale(calibrating ? 1 : 0);
      furniture.identity().scale(showFurniture ? 1 : 0);
      decorations.update(nowTime / 1000);
      const playing = decorations.records.find(r=>r.album.id===decorations.selectedId && r.album.audio);
      if(playing) audio.update(playing.card.getGlobalMatrix(),clay.pose?.transform?.matrix);
   });
   cleanup = () => {
      if (inputEvents.onPress === press) inputEvents.onPress = previousPress;
      inputEvents.worldAlignmentEnabled = previousWorldAlignment;
      if(inputEvents.onXRSelectStart === xrSelect) inputEvents.onXRSelectStart = previousXRSelect;
      globalThis.document?.removeEventListener('pointerdown', unlock);
      audio.dispose();
   };
};
export const deinit = () => { cleanup?.(); cleanup = null; };
