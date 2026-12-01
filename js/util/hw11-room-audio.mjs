// Scene-owned Web Audio: one local track at a time, cancelled on deselect/exit.
// No third-party service, stream or framework is needed.
export function createRoomAudio(options = {}) {
   let context, source, panner, gain, wanted = null, generation = 0, disposed = false;
   const buffers = new Map();
   const report = options.report || (e => console.warn('Room audio:', e.message));
   const ensure = () => {
      if(disposed) return null;
      if(!context) {
         const Constructor = globalThis.AudioContext || globalThis.webkitAudioContext;
         context = options.createContext ? options.createContext() : Constructor ? new Constructor() : null;
         if(!context) return null;
         gain=context.createGain(); gain.gain.value=.40; gain.connect(context.destination);
         panner=context.createPanner(); panner.panningModel='equalpower';
         panner.distanceModel='inverse'; panner.refDistance=1.5; panner.rolloffFactor=.25;
         panner.connect(gain);
      }
      return context;
   };
   const unlock = () => {
      try { return ensure()?.resume()?.catch(report); } catch(e) {report(e);}
   };
   const stop = () => {
      if(source) { try {source.stop();} catch(_) {} source.disconnect(); source=null; }
   };
   const select = async album => {
      const id=++generation;
      wanted=album?.audio || null;
      stop();
      if(!wanted || disposed) return;
      try {
         const ctx=ensure();
         if(!ctx) throw new Error('Web Audio unavailable');
         await ctx.resume();
         const path=wanted;
         if(!buffers.has(path)) buffers.set(path,(async()=>{
            const response=await (options.fetch || globalThis.fetch)(path);
            if(!response.ok) throw new Error(`Audio HTTP ${response.status}`);
            return ctx.decodeAudioData(await response.arrayBuffer());
         })());
         let buffer;
         try {buffer=await buffers.get(path);} catch(e) {buffers.delete(path);throw e;}
         if(disposed || id!==generation) return; // a late download must never restart stopped music
         source=ctx.createBufferSource(); source.buffer=buffer; source.loop=false;
         const playing=source;
         source.onended=()=>{if(source===playing) {playing.disconnect();source=null;}};
         source.connect(panner); source.start();
      } catch(e) {if(!disposed && id===generation) report(e);}
   };
   const setXYZ = (object,names,values) => {
      if(object[names[0]]) names.forEach((n,i)=>{object[n].value=values[i];});
   };
   const update = (emitter,head) => {
      if(!context || !emitter || !head) return;
      setXYZ(panner,['positionX','positionY','positionZ'],emitter.slice(12,15));
      if(!panner.positionX) panner.setPosition(...emitter.slice(12,15));
      const listener=context.listener;
      setXYZ(listener,['positionX','positionY','positionZ'],head.slice(12,15));
      setXYZ(listener,['forwardX','forwardY','forwardZ'],head.slice(8,11).map(v=>-v));
      setXYZ(listener,['upX','upY','upZ'],head.slice(4,7));
      if(!listener.positionX) {
         listener.setPosition(...head.slice(12,15));
         listener.setOrientation(...head.slice(8,11).map(v=>-v),...head.slice(4,7));
      }
   };
   const dispose = () => {
      disposed=true;generation++;wanted=null;stop();buffers.clear();
      panner?.disconnect();gain?.disconnect();context?.close()?.catch(report);
   };
   return {unlock,select,update,dispose};
}
