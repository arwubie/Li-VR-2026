import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeGaussianPly,gaussianGeometry,sortGaussianIndices} from '../js/util/gaussian-ply.mjs';
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const fields=['x','y','z','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3'];
function fixture() {
   const header=new TextEncoder().encode(`ply\nformat binary_little_endian 1.0\nelement vertex 2\n${fields.map(k=>`property float ${k}\n`).join('')}end_header\n`);
   const values=new Float32Array([
      0,0,1, 0,0,0, 0, Math.log(1),Math.log(2),Math.log(3), 1,0,0,0,
      1,1,2, 1,-1,0, 2, Math.log(1),Math.log(2),Math.log(3), Math.SQRT1_2,0,0,Math.SQRT1_2
   ]);
   const bytes=new Uint8Array(header.length+values.byteLength);
   bytes.set(header); bytes.set(new Uint8Array(values.buffer),header.length);
   return bytes.buffer;
}
test('PLY activation, OpenCV alignment, and quaternion covariance',()=>{
   const data=decodeGaussianPly(fixture());
   assert.equal(data.count,2);
   assert.equal(data.scale,4);
   assert.deepEqual([...data.centers],[-2,4,2,2,0,-2]);
   assert.deepEqual([...data.colors.slice(0,4)],[128,128,128,128]);
   for(const [a,value] of [16,64,144,0,0,0].entries()) assert(Math.abs(data.covariances[a]-value)<.0001);
   assert(Math.abs(data.covariances[6]-64)<.0001);
   assert(Math.abs(data.covariances[7]-16)<.0001);
});
test('malformed and truncated input fails visibly',()=>{
   assert.throws(()=>decodeGaussianPly(new ArrayBuffer(20)),/header/);
   assert.throws(()=>decodeGaussianPly(fixture().slice(0,-1)),/Truncated/);
});
test('sorted quad indices reverse when looking from the opposite direction',()=>{
   const centers=new Float32Array([0,0,-1,0,0,-3,0,0,-2]);
   const sorted=sortGaussianIndices(centers,identity);
   assert.deepEqual([...sorted],[4,5,6,6,5,7,8,9,10,10,9,11,0,1,2,2,1,3]);
   const reverse=identity.slice(); reverse[10]=-1;
   assert.equal(sortGaussianIndices(centers,reverse)[0],0);
   const equal=sortGaussianIndices(new Float32Array(9),identity);
   assert.equal(new Set([...equal].map(v=>Math.floor(v/4))).size,3);
});
test('real reconstruction builds finite geometry and all Gaussian colors',()=>{
   const bytes=fs.readFileSync(new URL('../final/result/gaussians.ply',import.meta.url));
   const data=decodeGaussianPly(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),350000);
   assert.equal(data.total,974636); assert.equal(data.count,350000);
   assert(data.centers.every(Number.isFinite)); assert(data.covariances.every(Number.isFinite));
   const geometry=gaussianGeometry(data);
   assert.equal(geometry.vertices.length,350000*44);
   assert.equal(geometry.colors.length,350000*16);
   assert.deepEqual([...geometry.colors.slice(0,4)],[...data.colors.slice(0,4)]);
   const indices=sortGaussianIndices(data.centers,identity);
   let previous=-Infinity;
   for(let i=0;i<data.count;i++) {
      const index=indices[6*i]/4, z=data.centers[3*index+2];
      assert(z>=previous-.001); previous=z;
      assert.equal(indices[6*i+5],index*4+3);
   }
});

test('photo camera poses share the exact Gaussian coordinate conversion',async()=>{
   const {prepareSeatCameras,photoProjection}=await import('../js/util/gaussian-cameras.mjs');
   const cameras=JSON.parse(fs.readFileSync(new URL('../final/result/cameras.json',import.meta.url)));
   const normalization={scale:3.5,origin:[.1,-.3,-1]};
   const prepared=prepareSeatCameras(cameras,normalization,[798,588]);
   assert.deepEqual(prepared.map(c=>c.seat),[109,110,111,115,116]);
   for(const camera of prepared) {
      const source=cameras.extrinsics.find(c=>c.camera_id===camera.id).matrix;
      const local=[.2,.1,1], sign=[1,-1,-1];
      const world=source.slice(0,3).map((row,a)=>(sign[a]*(row[0]*local[0]+row[1]*local[1]+row[2]*local[2]+row[3])-normalization.origin[a])*normalization.scale);
      const relative=world.map((v,a)=>v-camera.pose[12+a]);
      const eye=[0,1,2].map(a=>relative.reduce((sum,v,b)=>sum+camera.pose[a*4+b]*v,0));
      for(let a=0;a<3;a++) assert(Math.abs(eye[a]-local[a]*sign[a]*normalization.scale)<1e-5);
      const projection=photoProjection(camera,798/588);
      const ndcX=(projection[0]*eye[0]+projection[8]*eye[2])/-eye[2];
      const ndcY=(projection[5]*eye[1]+projection[9]*eye[2])/-eye[2];
      const expectedX=2*(camera.intrinsics[0][0]*local[0]/local[2]+camera.intrinsics[0][2])/798-1;
      const expectedY=1-2*(camera.intrinsics[1][1]*local[1]/local[2]+camera.intrinsics[1][2])/588;
      assert(Math.abs(ndcX-expectedX)<1e-5); assert(Math.abs(ndcY-expectedY)<1e-5);
      assert(camera.fov>20 && camera.fov<60);
   }
});
