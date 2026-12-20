// Film response and contact shadows, computed from the live linear-light colour and depth buffers.
import { T, scene, camera, renderer } from './engine.js';
const size = new T.Vector2();
let target,
  screen,
  quadCamera,
  uniforms,
  unavailable = false;
function allocate() {
  if (!renderer.extensions.has('EXT_color_buffer_float')) {
    unavailable = true;
    return;
  }
  target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  target.texture.name = 'District radiance';
  screen = new T.Scene();
  quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  uniforms = {
    radiance: { value: target.texture },
    depth: { value: target.depthTexture },
    scale: { value: new T.Vector2() },
    pixel: { value: new T.Vector2() },
    limits: { value: new T.Vector2(camera.near, camera.far) },
    dusk: { value: 0 },
    room: { value: 0 },
    clock: { value: 0 },
    glare: { value: new T.Vector3() },
  };
  let pass = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D radiance,depth;
 uniform vec2 scale,pixel,limits;
 uniform float dusk,room,clock;
 uniform vec3 glare;
 float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 float zAt(vec2 uv){
  float z=texture2D(depth,uv).r;
  return limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
 }
 vec3 viewP(vec2 uv){return vec3((uv-.5)*scale,1.)*zAt(uv);}
 float grain(vec2 seed){return fract(52.982*fract(dot(seed,vec2(.06711056,.00583715))));}
 // Depth differences perpendicular to a reconstructed normal indicate crease/contact occlusion.
 float contact(vec3 p,vec3 N){
   float span=mix(.215,.64,smoothstep(2.,15.,p.z));
   vec2 dir=vec2(.892,.452);
   float occ=0.;
   for(int i=0;i<12;i++){
     float r=(float(i)+.7)/12.;
     vec2 delta=dir*(.043+r*r*span)/(scale*p.z);
     vec3 q=viewP(coord+delta)-p;
     float d2=dot(q,q)+.00002;
     float obscured=max(0.,dot(q,N)*inversesqrt(d2)-.095);
     occ+=obscured*(1.-smoothstep(.015,span*span,d2));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   return max(.47,1.-occ*.168);
 }
 // Subpixel edge filtering for the forward-rendered geometry.
 vec3 edge(vec2 uv){
   vec3 c=textureLod(radiance,uv,0.).rgb;
   vec3 w=textureLod(radiance,uv-vec2(pixel.x,0),0.).rgb;
   vec3 e=textureLod(radiance,uv+vec2(pixel.x,0),0.).rgb;
   vec3 n=textureLod(radiance,uv+vec2(0,pixel.y),0.).rgb;
   vec3 s=textureLod(radiance,uv-vec2(0,pixel.y),0.).rgb;
   float Y=lum(c),X=lum(e-w),Z=lum(n-s);
   float high=max(max(lum(w),lum(e)), max(lum(n),lum(s)));
   float low=min(min(lum(w),lum(e)), min(lum(n),lum(s)));
   float amount=smoothstep(.12,.39,(high-low)/(.29+Y));
   vec2 v=normalize(vec2(Z,-X)+vec2(.0001))*pixel*.61;
   vec3 pair=(textureLod(radiance,uv+v,0.).rgb+textureLod(radiance,uv-v,0.).rgb)*.5;
   return max(vec3(0.),mix(c+(c-(w+e+n+s)*.25)*.065,pair,amount*.48));
 }
 void main(){
   vec3 p=viewP(coord);
   vec3 N=-normalize(cross(dFdx(p),dFdy(p)));
   float ao=(p.z<29.)?mix(contact(p,N),1.,smoothstep(15.,29.,p.z)):1.;
   vec3 col=edge(coord);
   vec3 b1=textureLod(radiance,coord,1.85).rgb;
   vec3 b2=textureLod(radiance,coord,3.6).rgb;
   vec3 b3=textureLod(radiance,coord,5.15).rgb;
   // Light scatters across nearby edges, with a small aperture depth falloff beyond the action.
   float softness=smoothstep(10.,60.,p.z)*.15+(.26*(1.-smoothstep(.3,1.4,p.z)));
   col=mix(col,b1,softness);
   col*=mix(vec3(.96,.98,1.),vec3(1.),smoothstep(.04,.47,lum(col)))*ao;
   vec3 bloom=max(vec3(0.),b1-.64)*.22+max(vec3(0.),b2-.36)*.22+max(vec3(0.),b3-.24)*.20;
   col+=bloom*mix(.32,.56,dusk);
   vec2 d=(coord-glare.xy)*vec2(scale.x/scale.y,1.);
   col+=vec3(1.,.588,.255)*glare.z*exp(-length(d)*5.1)*smoothstep(1.,17.,p.z)*.051;
   // Photographic colour curve. Preserve contrast in black cloth and roll off direct sunlight.
   col*=mix(.946,1.025,room);
   float L=lum(col);
   vec3 lifted=vec3(.005,.0065,.0082)*(1.-smoothstep(.01,.24,L));
   col=mix(vec3(L),col,1.04)+lifted;
   col=max(vec3(0.),col-.0035);
   col=col*(1.115*col+.217)/(col*(1.00*col+.34)+.250);
   vec2 v=(coord-.5)*2.;
   col*=1.-smoothstep(.14,2.15,dot(v,v))*.23;
   col+=vec3((grain(gl_FragCoord.xy)-.5)*.0042);
   gl_FragColor=vec4(max(vec3(0.),col),1.);
   #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), pass);
  quad.frustumCulled = false;
  screen.add(quad);
}
const pt = new T.Vector3(),
  look = new T.Vector3();
export function photograph(simple, hour, inside, rain, sunDirection) {
  if (!target && !simple && !unavailable) allocate();
  if (simple || unavailable) {
    renderer.render(scene, camera);
    return;
  }
  renderer.getDrawingBufferSize(size);
  if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  const tan = 2 * Math.tan((camera.fov * Math.PI) / 360);
  uniforms.scale.value.set(tan * camera.aspect, tan);
  uniforms.pixel.value.set(1 / size.x, 1 / size.y);
  const day = T.MathUtils.clamp(Math.min(hour - 5.2, 19.7 - hour) / 1.6, 0, 1);
  uniforms.dusk.value = 1 - day;
  uniforms.room.value = +!!inside;
  pt.copy(camera.position).addScaledVector(sunDirection, 75).project(camera);
  const front = Math.max(0, camera.getWorldDirection(look).dot(sunDirection));
  uniforms.glare.value.set(pt.x * 0.5 + 0.5, pt.y * 0.5 + 0.5, day * front ** 6 * (rain || inside ? 0 : 1));
  renderer.render(screen, quadCamera);
}
