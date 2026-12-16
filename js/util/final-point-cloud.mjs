// Read the colored POINTS primitive from the reconstruction GLB.
// Camera-marker triangle meshes in the export are intentionally omitted.
export function readPointCloud(buffer, maxPoints = 350000) {
   const view = new DataView(buffer);
   if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2)
      throw new Error('Expected a glTF 2 GLB file');
   let json, binary;
   for (let offset = 12; offset < buffer.byteLength;) {
      const length = view.getUint32(offset, true), type = view.getUint32(offset + 4, true);
      offset += 8;
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, offset, length)));
      if (type === 0x004e4942) binary = offset;
      offset += length;
   }
   if (!json || binary === undefined) throw new Error('Missing GLB JSON or binary data');
   const node = json.nodes.find(n => n.mesh !== undefined && json.meshes[n.mesh].primitives.some(p => p.mode === 0));
   if (!node) throw new Error('No POINTS primitive found');
   const primitive = json.meshes[node.mesh].primitives.find(p => p.mode === 0);
   const position = json.accessors[primitive.attributes.POSITION];
   const color = json.accessors[primitive.attributes.COLOR_0];
   if (position.componentType !== 5126 || position.type !== 'VEC3' || position.sparse)
      throw new Error('Expected non-sparse float32 XYZ points');
   if (color && (color.componentType !== 5121 || !['VEC3', 'VEC4'].includes(color.type) || color.sparse))
      throw new Error('Expected RGB/RGBA byte colors');
   const pv = json.bufferViews[position.bufferView], cv = color && json.bufferViews[color.bufferView];
   const ps = pv.byteStride || 12, cs = cv && (cv.byteStride || (color.type === 'VEC4' ? 4 : 3));
   const po = binary + (pv.byteOffset || 0) + (position.byteOffset || 0);
   const co = color && binary + (cv.byteOffset || 0) + (color.byteOffset || 0);
   const m = node.matrix || [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
   const count = Math.min(position.count, maxPoints), xyz = new Float32Array(count * 3), rgba = new Uint8Array(count * 4);
   const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
   for (let i = 0; i < count; i++) {
      const source = Math.floor(i * position.count / count), p = po + source * ps;
      const x = view.getFloat32(p,true), y = view.getFloat32(p+4,true), z = view.getFloat32(p+8,true);
      for (let a = 0; a < 3; a++) {
         const value = m[a]*x + m[4+a]*y + m[8+a]*z + m[12+a];
         xyz[3*i+a] = value; min[a] = Math.min(min[a],value); max[a] = Math.max(max[a],value);
         rgba[4*i+a] = color ? view.getUint8(co + source*cs + a) : 255;
      }
      rgba[4*i+3] = 255;
   }
   // Fit to a four-metre-wide/deep volume, with its bottom on the floor.
   const scale = 4 / Math.max(...max.map((v,a) => v-min[a]));
   const center = [(min[0]+max[0])/2, min[1], (min[2]+max[2])/2];
   for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) xyz[3*i+a] = (xyz[3*i+a]-center[a])*scale;
   return {xyz, rgba, count, total: position.count,
      min: min.map((v,a)=>(v-center[a])*scale), max: max.map((v,a)=>(v-center[a])*scale)};
}
