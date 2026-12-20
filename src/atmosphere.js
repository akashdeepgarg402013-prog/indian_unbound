// Lighting and wet-road pass. Rain, road sheen and lamp glows share the same world space.
import { Reflector } from 'three/addons/objects/Reflector.js';
import { T, PI, scene, clamp, group, plane, canvas, M, bake, material } from './engine.js';
import { lamps, sites } from './city.js';
import { S, inSite } from './sim.js';
import { traffic, vehicles } from './motors.js';
export const skies = ['After rain', 'Clear', 'Drizzle'];
let water, rain, spray, headlight, lamplight, nightSpill, flare, nightGlow;
let seed = 41433;
const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
const droplets = [],
  pools = [];
function wetMask() {
  // Five octaves of periodic value noise packed alongside fine displacement.
  const size = 512;
  const c = canvas(size, size, (ctx, w, h) => {
    let im = ctx.createImageData(w, h),
      d = im.data,
      f = new Float32Array(w * h);
    const ease = (t) => t * t * (3 - 2 * t);
    for (let n = 4; n <= 256; n *= 2) {
      const vals = Float32Array.from({ length: n * n }, () => random() - 0.5);
      const amp = Math.pow(4 / n, 0.65) * 148;
      for (let y = 0; y < h; y++) {
        let v = (y / h) * n,
          ay = Math.floor(v),
          y0 = ay * n,
          y1 = ((ay + 1) % n) * n,
          t = ease(v - ay);
        for (let x = 0; x < w; x++) {
          let u = (x / w) * n,
            i = Math.floor(u),
            j = (i + 1) % n,
            s = ease(u - i);
          let a = vals[y0 + i] * (1 - s) + vals[y0 + j] * s,
            b = vals[y1 + i] * (1 - s) + vals[y1 + j] * s;
          f[y * w + x] += (a * (1 - t) + b * t) * amp;
        }
      }
    }
    for (let i = 0; i < f.length; i++) {
      d[i * 4] = 128 + f[i];
      d[i * 4 + 1] = 128 + f[(i + 25727) % f.length];
      d[i * 4 + 2] = random() * 255;
      d[i * 4 + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  });
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
function road() {
  const ground = new Reflector(new T.PlaneGeometry(186, 262), {
    textureWidth: 544,
    textureHeight: 320,
    multisample: 0,
    clipBias: 0.0009,
    shader: {
      name: 'Road sheen',
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        noiseField: { value: null },
        wet: { value: 0 },
        drizzle: { value: 0 },
        clock: { value: 0 },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 tex; varying vec3 wp;
     void main(){tex=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D tDiffuse,noiseField;uniform float wet,clock,drizzle;varying vec4 tex; varying vec3 wp;
    void main(){
      vec3 ray=cameraPosition-wp;
      float len=length(ray);
      if(len>66.) discard;
      vec2 uv=wp.xz;
      vec3 micro=texture2D(noiseField,uv*.39).rgb-.5;
      vec3 large=texture2D(noiseField,uv*vec2(.082,.057)).rgb;
      float mask=large.x*.66+large.y*.34+micro.x*.115+micro.z*.032;
      float puddle=smoothstep(.548,.615,mask+drizzle*.063);
      float fresnel=pow(clamp(1.-abs(ray.y)/len,0.,1.),2.65);
      float alpha=(.023+fresnel*.185+puddle*(.14+.40*fresnel))*wet*(1.-smoothstep(28.,66.,len));
      vec2 p=tex.xy/tex.w;
      float roughness=mix(.011,.002,puddle);
      p+=roughness*(vec2(micro.x*.77,micro.y*2.)+vec2(.41,1.38)*micro.z);
      if(drizzle>0.){
      vec2 local=fract(uv*2.45)-.5;
      vec3 field=texture2D(noiseField,floor(uv*2.45)*.028).rgb;
      local-=(field.xy-.5)*.32;
      float radius=length(local);
      float age=fract(clock*1.32+field.z*5.7);
      float front=radius-age*.43;
      float ripple=cos(front*132.)*exp(-abs(front)*29.)*(1.-age);
      p+=local*ripple*.08;
      p+=texture2D(noiseField,uv*.65+vec2(0.,clock*.074)).gb*.002;
      }
      vec3 reflected=texture2D(tDiffuse,p).rgb*.5;
      reflected+=texture2D(tDiffuse,p+vec2(0.,roughness)).rgb*.25+texture2D(tDiffuse,p-vec2(0.,roughness)).rgb*.25;
      gl_FragColor=vec4(reflected*vec3(.94,.99,1.04),alpha);
      #include <colorspace_fragment>
     }`,
    },
  });
  ground.material.uniforms.noiseField.value = wetMask();
  ground.material.transparent = true;
  ground.material.depthWrite = false;
  ground.rotation.x = -PI / 2;
  ground.position.y = 0.001;
  ground.renderOrder = -3;
  scene.add(ground);
  return ground;
}
function glow(color) {
  let map = new T.CanvasTexture(
    canvas(128, 128, (c, w, h) => {
      const a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let [r, x] of [
        [0, 1],
        [0.065, 0.84],
        [0.16, 0.44],
        [0.34, 0.176],
        [0.6, 0.055],
        [1, 0],
      ])
        a.addColorStop(r, 'rgba(255,255,255,' + x + ')');
      c.fillStyle = a;
      c.fillRect(0, 0, w, h);
    }),
  );
  return new T.SpriteMaterial({
    map,
    color,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
}
function halo(parent, m, x, y, z, w, h = w) {
  let o = new T.Sprite(m);
  o.position.set(x, y, z);
  o.scale.set(w, h, 1);
  parent.add(o);
  return o;
}
function pool(parent, x, y, z, w, d, col, mat) {
  let p = plane(parent, x, y, z, w, d, col, mat, 0, -PI / 2);
  return p;
}
function makeRain() {
  const count = 1370,
    verts = new Float32Array(count * 6);
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(verts, 3).setUsage(T.DynamicDrawUsage));
  let o = new T.LineSegments(
    g,
    new T.LineBasicMaterial({ color: 0xd6edff, transparent: true, depthWrite: false, opacity: 0.142 }),
  );
  o.frustumCulled = false;
  o.renderOrder = 3;
  for (let i = 0; i < count; i++)
    droplets.push([random() * 32, random() * 18, random() * 32, 9 + random() * 4, 0.13 + random() * 0.24]);
  scene.add(o);
  return o;
}
function drawRain(t) {
  const v = rain.geometry.attributes.position;
  for (let i = 0; i < droplets.length; i++) {
    let [x, y, z, s, len] = droplets[i];
    x += t * 1.49;
    z += t * 0.57;
    x -= 32 * Math.floor((x - S.x + 16) / 32);
    z -= 32 * Math.floor((z - S.z + 16) / 32);
    y -= t * s;
    y -= Math.floor(y / 18) * 18;
    if (Math.abs(x) > 9.3 && Math.abs(x) < 22 && Math.abs(z) < 27) y = -3;
    v.setXYZ(i * 2, x, y, z);
    v.setXYZ(i * 2 + 1, x + 0.14 * len, y - len, z + 0.04 * len);
  }
  v.needsUpdate = true;
}
// One buffer for water kicked away from the back wheels. Keep particle positions in
// world space so the plume trails a turn instead of rotating with the vehicle.
const mist = [],
  sprayCount = 640;
let cursor = 0,
  sprayTime = 0;
function tyreSpray() {
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    'position',
    new T.BufferAttribute(new Float32Array(sprayCount * 3), 3).setUsage(T.DynamicDrawUsage),
  );
  const mat = new T.PointsMaterial({
    size: 0.042,
    opacity: 0.31,
    color: 0xc1d1d6,
    transparent: true,
    depthWrite: false,
    map: glow(0xffffff).map,
    blending: T.AdditiveBlending,
  });
  spray = new T.Points(geo, mat);
  spray.frustumCulled = false;
  scene.add(spray);
  for (let i = 0; i < sprayCount; i++) mist.push({ death: -1 });
}
function splash(enabled) {
  const delta = clamp(S.time - sprayTime, 0, 0.12);
  sprayTime = S.time;
  spray.visible = enabled;
  if (!enabled) return;
  for (const [, v] of pools) {
    const speed = Math.abs(v.speed);
    if (speed < 3.3 || v.heave > 0.06 || Math.hypot(S.x - v.x, S.z - v.z) > 23 || v.root.position.y > 0.13)
      continue;
    const s = Math.sin(v.yaw),
      c = Math.cos(v.yaw),
      car = v.type === 'car',
      amount =
        (v.carry || 0) + delta * (v.bike ? 5 : 8) * Math.min(24, speed) * (S.weather === 2 ? 1 : 0.52);
    v.carry = amount % 1;
    for (let i = 0; i < Math.floor(amount); i++) {
      const side = random() > 0.5 ? 1 : -1;
      const hx = (v.bike ? 0.041 : car ? 0.939 : 0.579) * side + (random() - 0.5) * 0.196;
      const hz = (car ? 1.426 : 0.804) + v.speed * random() * delta;
      const d = mist[cursor++ % sprayCount];
      const along = -v.speed * (0.023 + random() * 0.125),
        across = side * (0.176 + 0.98 * random());
      d.t = S.time;
      d.x = v.x + hx * c - hz * s;
      d.z = v.z + hx * s + hz * c;
      d.vx = across * c + along * s;
      d.vz = across * s - along * c;
      d.vy = 0.55 + (0.81 + speed * 0.098) * random();
      d.death = S.time + d.vy / 4.91;
    }
  }
  let n = 0;
  const pos = spray.geometry.attributes.position;
  for (let d of mist)
    if (d.death > S.time) {
      const t = S.time - d.t;
      pos.setXYZ(n++, d.x + d.vx * t, 0.049 + t * (d.vy - 4.91 * t), d.z + d.vz * t);
    }
  pos.needsUpdate = true;
  spray.geometry.setDrawRange(0, n);
  spray.visible = n > 0;
}
export function atmosphere() {
  tyreSpray();
  water = road();
  rain = makeRain();
  // A single moving spotlight lights the roadway. Extra lights are low-cost projected pools.
  headlight = new T.SpotLight(0xfff2d9, 0, 34, 0.49, 0.69, 1.6);
  scene.add(headlight, headlight.target);
  lamplight = glow(0xffb972);
  flare = glow(0xffefd9);
  nightGlow = glow(0xff3921);
  const spillMap = new T.CanvasTexture(
    canvas(128, 128, (c, w, h) => {
      let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#fffc');
      g.addColorStop(0.4, '#fff7');
      g.addColorStop(1, '#fff0');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
  );
  nightSpill = material(
    { map: spillMap, transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    true,
  );
  let lights = group(scene);
  for (let l of lamps) {
    halo(scene, lamplight, l.x, l.y, l.z, 2.9);
    pool(lights, l.x, 0.034, l.z, 9, 14, 0xffb262, nightSpill);
  }
  for (let s of sites) {
    pool(lights, s.x * 0.856, 0.207, s.z, 6.4, 8.21, s.id === 'cafe' ? 0xa989ff : 0xffab56, nightSpill);
    for (let n of [-1, 1]) halo(scene, lamplight, s.x * 0.89, 2.82, s.z + n * 2.35, 1.01);
  }
  bake(lights, false, false);
  for (let v of [...vehicles, ...traffic]) {
    let a = group(v.body);
    let truck = v.type === 'car',
      n = v.bike ? 0 : truck ? 0.699 : 0.48,
      z = v.bike ? -0.874 : truck ? -2.21 : -1.36;
    for (let t of v.bike ? [0] : [-1, 1]) {
      halo(a, flare, t * n, v.bike ? 1 : truck ? 0.811 : 0.739, z, 1.64, 1.08);
      halo(a, nightGlow, t * n, v.bike ? 0.828 : 0.805, v.bike ? 0.997 : truck ? 2.181 : 1.26, 0.91, 0.56);
    }
    let b = group(a);
    pool(b, 0, 0.057, z - 3.64, 4.1, 9.72, 0xffecbe, nightSpill);
    pool(b, 0, 0.048, truck ? 2.48 : 1.45, 2.8, 2.48, 0xef3619, nightSpill);
    bake(b, false, false);
    pools.push([a, v]);
  }
}
export function weather(fast) {
  let indoor = !!inSite(),
    wet = S.weather !== 1,
    raining = S.weather === 2;
  let darkness = clamp(Math.max((S.minutes - 1032) / 93, (419 - S.minutes) / 81), 0, 1);
  let light = darkness + (raining ? 0.24 : 0);
  M.leaf.userData.clock.value = S.time;
  water.visible = wet && !fast && !indoor;
  const u = water.material.uniforms;
  u.wet.value = raining ? 1.08 : 0.93;
  u.drizzle.value = +raining;
  u.clock.value = S.time;
  M.tar.color.setScalar(wet ? 0.7 : 1.06);
  M.tar.specular.set(wet ? 0x28272a : 0x0b0b0b);
  lamplight.opacity = light * (fast ? 0.73 : 0.43);
  flare.opacity = light * (fast ? 1 : 0.69);
  nightGlow.opacity = light * 0.75;
  nightSpill.opacity = light * (fast ? 0.31 : 0.084);
  for (let [g, v] of pools) {
    const close = Math.hypot(S.x - v.x, S.z - v.z) < 46;
    g.visible = light > 0.03 && close;
    if (v.driver) v.driver.visible = close && (v.moving || v === S.ride);
    v.stopLamps.visible = close && !!v.braking && (v.moving || v === S.ride);
  }
  splash(wet && !fast && !indoor);
  rain.visible = raining && !indoor;
  if (rain.visible) drawRain(S.time);
  let v = S.ride;
  headlight.intensity = 0;
  if (v && light > 0.02) {
    let fx = Math.sin(v.yaw),
      fz = -Math.cos(v.yaw),
      front = v.bike ? 0.98 : 2.26;
    headlight.position.set(v.x + fx * front, 1.02 + S.y, v.z + fz * front);
    headlight.target.position.set(v.x + fx * 14, S.y - 0.44, v.z + fz * 14);
    headlight.intensity = light * (v.bike ? 121 : 181);
  }
}
