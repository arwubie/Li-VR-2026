// Seat labels follow the user's left-to-right input photo order (run.json).
export const GAUSSIAN_SEATS = [
   {seat:109,id:'anonymous-20130622194503'},
   {seat:110,id:'anonymous-20190120114323'},
   {seat:111,id:'anonymous-20240728001526-59'},
   {seat:115,id:'anonymous-20250308234125-80'},
   {seat:116,id:'lcmazzit-20200222003929'}
];

export function prepareSeatCameras(cameras, normalization, resolution) {
   const sign=[1,-1,-1];
   return GAUSSIAN_SEATS.map(({seat,id})=>{
      const source=cameras.extrinsics.find(c=>c.camera_id===id)?.matrix;
      const intrinsics=cameras.intrinsics.find(c=>c.camera_id===id)?.matrix;
      if(!source || !intrinsics) throw new Error(`Missing camera for seat ${seat}`);
      // Exported poses are OpenCV camera-to-world. Apply the exact cloud normalization,
      // and flip both the world and local camera axes into WebXR/OpenGL convention.
      const pose=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
      for(let row=0;row<3;row++) {
         for(let col=0;col<3;col++) pose[col*4+row]=source[row][col]*sign[row]*sign[col];
         pose[12+row]=(source[row][3]*sign[row]-normalization.origin[row])*normalization.scale;
      }
      const [width,height]=resolution;
      return {seat,id,pose,intrinsics,width,height,
         fov:2*Math.atan(height/(2*intrinsics[1][1]))*180/Math.PI};
   });
}

export function photoProjection(camera, aspect, zoom=1, near=.02, far=100) {
   const {width,height,intrinsics:k}=camera;
   const photoAspect=width/height;
   const fitX=Math.min(1,photoAspect/aspect), fitY=Math.min(1,aspect/photoAspect);
   return [2*k[0][0]/width*fitX*zoom,0,0,0,
      0,2*k[1][1]/height*fitY*zoom,0,0,
      (1-2*k[0][2]/width)*fitX*zoom,(2*k[1][2]/height-1)*fitY*zoom,-(far+near)/(far-near),-1,
      0,0,-2*far*near/(far-near),0];
}
