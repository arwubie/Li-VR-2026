// Binary PLY decoder for the standard 3DGS float-property export.
export function decodeGaussianPly(buffer, limit = 350000) {
   const bytes = new Uint8Array(buffer);
   const prefix = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 65536)));
   const match = /end_header\r?\n/.exec(prefix);
   if (!match) throw new Error('Missing PLY header');
   const header = prefix.slice(0, match.index), start = match.index + match[0].length;
   if (!header.includes('format binary_little_endian 1.0')) throw new Error('Expected binary little-endian PLY');
   const total = Number(/element vertex (\d+)/.exec(header)?.[1]);
   const fields = [], offsets = {};
   let vertex = false;
   for (const line of header.split(/\r?\n/)) {
      if (line.startsWith('element ')) vertex = line.startsWith('element vertex ');
      if (vertex && line.startsWith('property ')) {
         const [,type,name] = line.trim().split(/\s+/);
         if (type !== 'float') throw new Error(`Unsupported Gaussian property: ${type}`);
         offsets[name] = fields.length * 4; fields.push(name);
      }
   }
   for (const key of ['x','y','z','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3'])
      if (!(key in offsets)) throw new Error(`Missing Gaussian property: ${key}`);
   const stride = fields.length*4;
   if (!total || start + stride*total > buffer.byteLength) throw new Error('Truncated Gaussian PLY');
   const count = Math.min(total, Math.max(1,Math.floor(limit)));
   const centers = new Float32Array(count*3), covariances = new Float32Array(count*6), colors = new Uint8Array(count*4);
   const view = new DataView(buffer), axes = [[],[],[]];
   // Percentiles avoid letting a few floating outliers determine the viewer scale.
   for (let i=0;i<Math.min(total,10000);i++) {
      const row = start + Math.floor(i*total/Math.min(total,10000))*stride;
      for (let a=0;a<3;a++) axes[a].push(view.getFloat32(row+offsets[['x','y','z'][a]],true)*(a===0?1:-1));
   }
   for (const axis of axes) axis.sort((a,b)=>a-b);
   const low = axes.map(a=>a[Math.floor(a.length*.01)]), high = axes.map(a=>a[Math.floor(a.length*.99)]);
   const scale = 4/Math.max(...high.map((v,a)=>v-low[a]));
   if (!Number.isFinite(scale) || scale<=0) throw new Error('Invalid Gaussian bounds');
   const origin = [(low[0]+high[0])/2,low[1],(low[2]+high[2])/2];
   for (let i=0;i<count;i++) {
      const row = start + Math.floor(i*total/count)*stride;
      const get = key => view.getFloat32(row+offsets[key],true);
      centers.set([(get('x')-origin[0])*scale,(-get('y')-origin[1])*scale,(-get('z')-origin[2])*scale],3*i);
      for (let a=0;a<3;a++) colors[4*i+a] = Math.round(Math.max(0,Math.min(1,.5+.28209479177387814*get(`f_dc_${a}`)))*255);
      colors[4*i+3] = Math.round(255/(1+Math.exp(-get('opacity'))));
      let w=get('rot_0'), x=get('rot_1'), y=get('rot_2'), z=get('rot_3');
      const norm=Math.hypot(w,x,y,z)||1; w/=norm; x/=norm; y/=norm; z/=norm;
      const r=[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),
         2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),
         2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)];
      const variance=[0,1,2].map(a=>Math.exp(2*get(`scale_${a}`))*scale*scale);
      const cov=(a,b)=>r[3*a]*r[3*b]*variance[0]+r[3*a+1]*r[3*b+1]*variance[1]+r[3*a+2]*r[3*b+2]*variance[2];
      // Rotate OpenCV coordinates into WebXR: (x, -y, -z).
      covariances.set([cov(0,0),cov(1,1),cov(2,2),-cov(0,1),-cov(0,2),cov(1,2)],6*i);
   }
   if (!centers.every(Number.isFinite) || !covariances.every(Number.isFinite)) throw new Error('Non-finite Gaussian data');
   return {centers,covariances,colors,count,total,scale,origin};
}

// Four corners per splat; a dynamic index buffer supplies the depth ordering.
export function gaussianGeometry(data) {
   const vertices = new Float32Array(data.count*4*11), colors = new Uint8Array(data.count*16);
   const corners=[[-1,-1],[1,-1],[-1,1],[1,1]];
   for (let i=0;i<data.count;i++) for(let k=0;k<4;k++) {
      const offset=(4*i+k)*11;
      vertices.set(data.centers.subarray(3*i,3*i+3),offset);
      vertices.set(data.covariances.subarray(6*i,6*i+6),offset+3);
      vertices.set(corners[k],offset+9);
      colors.set(data.colors.subarray(4*i,4*i+4),(4*i+k)*4);
   }
   return {vertices,colors};
}

// View-space z increases towards the viewer: draw the most negative first.
export function sortGaussianIndices(centers, matrix) {
   const count=centers.length/3, depth=new Float32Array(count), bins=new Uint32Array(65536);
   let min=Infinity,max=-Infinity;
   for(let i=0;i<count;i++) {
      const z=matrix[2]*centers[3*i]+matrix[6]*centers[3*i+1]+matrix[10]*centers[3*i+2];
      depth[i]=z; min=Math.min(min,z); max=Math.max(max,z);
   }
   const factor=max>min?65535/(max-min):0, keys=new Uint16Array(count);
   for(let i=0;i<count;i++) { keys[i]=Math.min(65535,Math.max(0,Math.floor((depth[i]-min)*factor))); bins[keys[i]]++; }
   let sum=0;
   for(let i=0;i<bins.length;i++) { const n=bins[i]; bins[i]=sum; sum+=n; }
   const indices=new Uint32Array(count*6);
   for(let i=0;i<count;i++) {
      const offset=bins[keys[i]]++*6, v=4*i;
      indices.set([v,v+1,v+2,v+2,v+1,v+3],offset);
   }
   return indices;
}
