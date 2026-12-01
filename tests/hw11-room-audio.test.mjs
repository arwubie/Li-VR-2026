import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoomAudio } from '../js/util/hw11-room-audio.mjs';
const album={audio:'photo/eternal.mp3'};
function fixture() {
   const sources=[], calls={fetched:0,resumed:0,closed:0}, reports=[];
   const node=()=>({connect(){},disconnect(){}});
   const context={
      destination:{},listener:Object.fromEntries(['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'].map(k=>[k,{value:0}])),
      resume:async()=>{calls.resumed++;},close:async()=>{calls.closed++;},
      createGain:()=>({...node(),gain:{value:0}}),
      createPanner:()=>({...node(),positionX:{value:0},positionY:{value:0},positionZ:{value:0}}),
      decodeAudioData:async data=>({decoded:data}),
      createBufferSource:()=>{
         const source={...node(),started:false,stopped:false,start(){this.started=true;},stop(){this.stopped=true;}};
         sources.push(source);return source;
      },
   };
   const options={createContext:()=>context,fetch:async()=>{calls.fetched++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};},report:e=>reports.push(e)};
   return {options,context,calls,sources,reports};
}
test('local track starts on selection, stops on other album, reuses decode, and closes on exit',async()=>{
   const f=fixture(), audio=createRoomAudio(f.options);
   await audio.unlock();await audio.select(album);
   assert.equal(f.sources.length,1);assert.equal(f.sources[0].started,true);
   await audio.select({id:'sour'});assert.equal(f.sources[0].stopped,true);
   await audio.select(album);assert.equal(f.calls.fetched,1);assert.equal(f.sources.length,2);
   audio.update([1,0,0,0,0,1,0,0,0,0,1,0,2,.7,-1,1],[1,0,0,0,0,1,0,0,0,0,1,0,0,1.6,0,1]);
   assert.equal(f.context.listener.positionY.value,1.6);
   audio.dispose();assert.equal(f.sources[1].stopped,true);assert.equal(f.calls.closed,1);
   await audio.select(album);assert.equal(f.sources.length,2);assert.deepEqual(f.reports,[]);
});
test('deselect during delayed load cannot start audio later',async()=>{
   const f=fixture();let release, requested;
   const didRequest=new Promise(resolve=>requested=resolve);
   f.options.fetch=()=>{requested();return new Promise(resolve=>release=resolve);};
   const audio=createRoomAudio(f.options), pending=audio.select(album);
   await didRequest;await audio.select(null);
   release({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});await pending;
   assert.equal(f.sources.length,0);audio.dispose();
});
test('failed local fetch is reported and can be retried',async()=>{
   const f=fixture();let fail=true;
   f.options.fetch=async()=>fail ? {ok:false,status:404} : {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
   const audio=createRoomAudio(f.options);
   await audio.select(album);assert.equal(f.reports.length,1);assert.equal(f.sources.length,0);
   fail=false;await audio.select(album);assert.equal(f.sources.length,1);audio.dispose();
});
