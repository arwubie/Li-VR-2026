import { Node } from '../render/core/node.js';
import { Primitive, PrimitiveAttribute } from '../render/core/primitive.js';
import { Material, RENDER_ORDER } from '../render/core/material.js';

class GaussianMaterial extends Material {
   constructor() {
      super();
      this.state.cullFace=false;
      this.state.blend=true;
      // Premultiplied RGB preserves an opaque destination alpha in AR too.
      // SRC_ALPHA on the alpha channel would punch translucent holes in black.
      this.state.blendFuncSrc=1; // ONE
      this.state.depthMask=false;
      this.renderOrder=RENDER_ORDER.TRANSPARENT;
      this.footprint=this.defineUniform('footprint', .0006);
      this.defineUniform('usePhotoProjection', 0);
      this.defineUniform('photoLens', [1,1,0,0]);
   }
   get materialName() { return 'COURSE_GAUSSIAN_SPLATS'; }
   get vertexSource() { return `
      attribute vec3 POSITION, NORMAL;
      attribute vec4 TANGENT, COLOR_0;
      attribute vec2 TEXCOORD_0;
      uniform float footprint;
      uniform float usePhotoProjection;
      uniform vec4 photoLens;
      varying vec2 gaussianUV;
      varying vec4 gaussianColor;
      vec4 vertex_main(mat4 proj, mat4 view, mat4 model) {
         mat4 projection = proj;
         if (usePhotoProjection > 0.5) {
            projection[0][0]=photoLens.x; projection[1][1]=photoLens.y;
            projection[2][0]=photoLens.z; projection[2][1]=photoLens.w;
         }
         gaussianUV=TEXCOORD_0*3.0;
         gaussianColor=COLOR_0;
         mat4 mv=view*model;
         vec4 eye=mv*vec4(POSITION,1.0);
         if (eye.z > -0.05 || COLOR_0.a < 0.004) return vec4(2.0,2.0,2.0,1.0);
         // NORMAL stores covariance diagonal, TANGENT.xyz stores xy/xz/yz.
         mat3 covariance=mat3(
            NORMAL.x,TANGENT.x,TANGENT.y,
            TANGENT.x,NORMAL.y,TANGENT.z,
            TANGENT.y,TANGENT.z,NORMAL.z);
         vec4 clip=projection*eye;
         // Derivatives of perspective division, then transformed to model space.
         vec3 jx=vec3(projection[0][0],projection[1][0],projection[2][0])/clip.w
            -clip.x*vec3(projection[0][3],projection[1][3],projection[2][3])/(clip.w*clip.w);
         vec3 jy=vec3(projection[0][1],projection[1][1],projection[2][1])/clip.w
            -clip.y*vec3(projection[0][3],projection[1][3],projection[2][3])/(clip.w*clip.w);
         mat3 rotation=mat3(mv);
         jx=vec3(dot(jx,rotation[0]),dot(jx,rotation[1]),dot(jx,rotation[2]));
         jy=vec3(dot(jy,rotation[0]),dot(jy,rotation[1]),dot(jy,rotation[2]));
         float a=dot(jx,covariance*jx)+footprint*footprint;
         float b=dot(jx,covariance*jy);
         float c=dot(jy,covariance*jy)+footprint*footprint;
         float middle=0.5*(a+c);
         float radius=length(vec2(0.5*(a-c),b));
         float lambda1=max(middle+radius,0.00000001);
         float lambda2=max(middle-radius,0.00000001);
         vec2 direction=abs(b)>0.00000001 ? normalize(vec2(b,lambda1-a))
            : (a>=c ? vec2(1.0,0.0) : vec2(0.0,1.0));
         vec2 axis1=direction*min(3.0*sqrt(lambda1),2.0);
         vec2 axis2=vec2(-direction.y,direction.x)*min(3.0*sqrt(lambda2),2.0);
         clip.xy+=(axis1*TEXCOORD_0.x+axis2*TEXCOORD_0.y)*clip.w;
         return clip;
      }`; }
   get fragmentSource() { return `
      precision mediump float;
      varying vec2 gaussianUV;
      varying vec4 gaussianColor;
      vec4 fragment_main() {
         float radius2=dot(gaussianUV,gaussianUV);
         if(radius2>9.0) discard;
         float alpha=min(0.99,gaussianColor.a*exp(-0.5*radius2));
         if(alpha<0.0039) discard;
         return vec4(gaussianColor.rgb*alpha,alpha);
      }`; }
}

export class GaussianNode extends Node {
   constructor(data) { super(); this.data=data; this.material=new GaussianMaterial(); this.buffers=[]; }
   onRendererChanged(renderer) {
      this.renderer=renderer;
      const gl=renderer._gl;
      gl.bindVertexArray(null);
      const buffer=(target,data,usage)=>{
         const value=renderer.createRenderBuffer(target,data,usage); this.buffers.push(value); return value;
      };
      const vertices=buffer(gl.ARRAY_BUFFER,this.data.vertices);
      const colors=buffer(gl.ARRAY_BUFFER,this.data.colors);
      const color=new PrimitiveAttribute('COLOR_0',colors,4,gl.UNSIGNED_BYTE,4,0); color.normalized=true;
      const attributes=[
         new PrimitiveAttribute('POSITION',vertices,3,gl.FLOAT,44,0),
         new PrimitiveAttribute('NORMAL',vertices,3,gl.FLOAT,44,12),
         new PrimitiveAttribute('TANGENT',vertices,3,gl.FLOAT,44,24),
         new PrimitiveAttribute('TEXCOORD_0',vertices,2,gl.FLOAT,44,36),color
      ];
      this.indices=buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.data.count*6),gl.DYNAMIC_DRAW);
      const primitive=new Primitive(attributes,this.data.count*6);
      primitive.setIndexBuffer(this.indices,0,gl.UNSIGNED_INT);
      this.renderPrimitive=renderer.createRenderPrimitive(primitive,this.material);
      this.addRenderPrimitive(this.renderPrimitive);
      this.data.vertices=null; this.data.colors=null;
   }
   updateOrder(indices) {
      // Element buffer bindings belong to VAOs. Avoid changing another scene's VAO.
      this.renderer._gl.bindVertexArray(null);
      this.renderer.updateRenderBuffer(this.indices,indices);
   }
   dispose() {
      this.parent?.removeNode(this);
      this.clearRenderPrimitives();
      if(!this.renderer) return;
      const gl=this.renderer._gl;
      gl.bindVertexArray(null);
      if(this.renderPrimitive?._vao) gl.deleteVertexArray(this.renderPrimitive._vao);
      for(const buffer of this.buffers) if(buffer._buffer) gl.deleteBuffer(buffer._buffer);
      for(const list of this.renderer._renderPrimitives) {
         const index=list?.indexOf(this.renderPrimitive) ?? -1;
         if(index>=0) list.splice(index,1);
      }
      this.buffers=[]; this.data=null;
   }
}
