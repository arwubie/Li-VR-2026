import { decodeGaussianPly, gaussianGeometry, sortGaussianIndices } from './gaussian-ply.mjs';
let centers;
self.onmessage = ({data}) => {
   try {
      if (data.type === 'load') {
         const decoded=decodeGaussianPly(data.buffer,data.limit);
         centers=decoded.centers;
         const geometry=gaussianGeometry(decoded);
         self.postMessage({type:'loaded',count:decoded.count,total:decoded.total,
            normalization:{scale:decoded.scale,origin:decoded.origin},...geometry},
            [geometry.vertices.buffer,geometry.colors.buffer]);
      } else if(data.type === 'sort' && centers) {
         const indices=sortGaussianIndices(centers,data.matrix);
         self.postMessage({type:'sorted',indices},[indices.buffer]);
      }
   } catch(error) { self.postMessage({type:'error',message:error.message}); }
};
