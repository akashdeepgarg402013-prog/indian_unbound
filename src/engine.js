import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T };
export const PI = Math.PI,
  tau = 2 * PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let seed = 32193;
export function rand(a = 0, b = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return a + ((b - a) * seed) / 4294967296;
}
export const pick = (a) => a[Math.floor(rand(0, a.length))];
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(56, 1, 0.045, 415),
  M = {},
  facades = [],
  luminous = [],
  shadowPlanes = [];
export let renderer;
export function group(parent, x = 0, y = 0, z = 0, ry = 0) {
  let g = new T.Group();
  if (parent) parent.add(g);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}
export function canvas(w, h, draw) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h);
  return c;
}
function tex(c) {
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
export function material(o = {}, unlit = false) {
  let m = unlit
    ? new T.MeshBasicMaterial({ vertexColors: true, ...o })
    : new T.MeshPhongMaterial({ specular: 0x090908, shininess: 18, vertexColors: true, ...o });
  return m;
}
export function picture(w, h, draw, opt = {}, unlit = false) {
  return material({ map: tex(canvas(w, h, draw)), ...opt }, unlit);
}
const geos = {};
function cache(k, f) {
  return geos[k] || (geos[k] = f());
}
export function mesh(g, geo, x, y, z, c = 0xffffff, m = M.base) {
  let o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.userData.col = c;
  g.add(o);
  return o;
}
export function box(g, x, y, z, w, h, d, c, m, r = 0) {
  let o = mesh(
    g,
    r
      ? cache([w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 1, r))
      : cache('cube', () => new T.BoxGeometry()),
    x,
    y,
    z,
    c,
    m,
  );
  if (!r) o.scale.set(w, h, d);
  return o;
}
export function plane(g, x, y, z, w, h, c, m, ry = 0, rx = 0, ru = 1, rv = 1) {
  let o = mesh(
    g,
    cache('sq', () => new T.PlaneGeometry(1, 1)),
    x,
    y,
    z,
    c,
    m,
  );
  o.scale.set(w, h, 1);
  o.rotation.set(rx, ry, 0, 'YXZ');
  o.userData.rep = [ru, rv];
  return o;
}
export function orb(g, x, y, z, w, h, d, c, m, n = 10) {
  let o = mesh(
    g,
    cache('o' + n, () => new T.SphereGeometry(0.5, n, Math.ceil(n * 0.67))),
    x,
    y,
    z,
    c,
    m,
  );
  o.scale.set(w, h, d);
  return o;
}
export function cyl(g, x, y, z, r, h, c, m, n = 12, ratio = 1) {
  let o = mesh(
    g,
    cache('c' + n + '-' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n)),
    x,
    y,
    z,
    c,
    m,
  );
  o.scale.set(r, h, r);
  return o;
}
export function ring(g, x, y, z, r, t, c, m, n = 20) {
  let o = mesh(
    g,
    cache('r' + n + '-' + t / r, () => new T.TorusGeometry(1, t / r, 7, n)),
    x,
    y,
    z,
    c,
    m,
  );
  o.scale.setScalar(r);
  return o;
}
const up = V(0, 1, 0);
export function line(g, a, b, r, c, m, n = 6, ratio = 1) {
  let s = V(...a),
    e = V(...b),
    d = e.clone().sub(s),
    p = s.lerp(e, 0.5);
  let o = cyl(g, p.x, p.y, p.z, r, d.length(), c, m, n, ratio);
  o.quaternion.setFromUnitVectors(up, d.normalize());
  return o;
}
// Flatten static objects into indexed buffers per material, keeping the articulated transforms separate.
export function bake(root, cast = true, receive = true) {
  root.updateWorldMatrix(true, true);
  let inv = root.matrixWorld.clone().invert(),
    mat = new T.Matrix4(),
    nm = new T.Matrix3(),
    v = V(),
    col = new T.Color(),
    batches = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let b = batches.get(o.material);
    if (!b) batches.set(o.material, (b = { parts: [], vc: 0, ic: 0 }));
    b.parts.push(o);
    b.vc += o.geometry.attributes.position.count;
    b.ic += o.geometry.index?.count || o.geometry.attributes.position.count;
  });
  root.clear();
  batches.forEach(({ parts, vc, ic }, m) => {
    let pos = new Float32Array(vc * 3),
      normal = new Float32Array(vc * 3),
      uv = new Float32Array(vc * 2),
      colors = new Float32Array(vc * 3),
      idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic),
      j = 0,
      k = 0;
    for (let o of parts) {
      let { position: p, normal: n, uv: t, color: co } = o.geometry.attributes,
        ix = o.geometry.index,
        rep = o.userData.rep;
      mat.multiplyMatrices(inv, o.matrixWorld);
      nm.getNormalMatrix(mat);
      col.set(o.userData.col ?? 0xffffff);
      if (ix) for (let a = 0; a < ix.count; a++) idx[k++] = j + ix.getX(a);
      else for (let a = 0; a < p.count; a++) idx[k++] = j + a;
      for (let a = 0; a < p.count; a++, j++) {
        v.fromBufferAttribute(p, a)
          .applyMatrix4(mat)
          .toArray(pos, 3 * j);
        v.fromBufferAttribute(n, a)
          .applyNormalMatrix(nm)
          .toArray(normal, 3 * j);
        uv[j * 2] = (t ? t.getX(a) : 0) * (rep ? rep[0] : 1);
        uv[j * 2 + 1] = (t ? t.getY(a) : 0) * (rep ? rep[1] : 1);
        colors[3 * j] = col.r * (co ? co.getX(a) : 1);
        colors[3 * j + 1] = col.g * (co ? co.getY(a) : 1);
        colors[3 * j + 2] = col.b * (co ? co.getZ(a) : 1);
      }
    }
    let geom = new T.BufferGeometry();
    for (let [name, arr, size] of [
      ['position', pos, 3],
      ['normal', normal, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      geom.setAttribute(name, new T.BufferAttribute(arr, size));
    geom.setIndex(new T.BufferAttribute(idx, 1));
    geom.computeBoundingSphere();
    let combined = new T.Mesh(geom, m);
    combined.castShadow = cast && !m.transparent && !m.isMeshBasicMaterial;
    combined.receiveShadow = receive && !m.isMeshBasicMaterial;
    root.add(combined);
  });
  return root;
}
export function blob(g, x, y, z, w, d, opacity = 0.65) {
  let o = plane(g, x, y, z, w, d, 0xffffff, opacity > 0.5 ? M.ao : M.soft, 0, -PI / 2);
  return o;
}
function noise(ctx, w, h, power = 25) {
  let im = ctx.getImageData(0, 0, w, h),
    a = im.data;
  for (let i = 0; i < a.length; i += 4) {
    let n = (rand() + rand() - 1) * power;
    for (let j = 0; j < 3; j++) a[i + j] += n;
  }
  ctx.putImageData(im, 0, 0);
}
function grain(base, amount, stain) {
  return picture(1024, 1024, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let s = 4; s < 512; s *= 2) {
      let t = canvas(s, s, (g) => {
        for (let a = 0; a < s; a++)
          for (let b = 0; b < s; b++) {
            g.fillStyle = 'rgba(39,24,10,' + rand(0, stain) + ')';
            g.fillRect(a, b, 1, 1);
          }
      });
      c.drawImage(t, 0, 0, w, h);
    }
    noise(c, w, h, amount);
    for (let i = 0; i < 7400; i++) {
      c.fillStyle = pick(['#fff3', '#0003', '#0004']);
      c.fillRect(rand(0, w), rand(0, h), rand(1, 2.5), rand(1, 2));
    }
  });
}
function leaves(c, w, h) {
  for (let i = 0; i < 58; i++) {
    let a = i * 2.39,
      r = rand(25, 180),
      x = w / 2 + Math.cos(a) * r,
      y = h / 2 + Math.sin(a) * r;
    c.strokeStyle = '#543c1e';
    c.lineWidth = rand(0.8, 2.8);
    c.beginPath();
    c.moveTo(256, 260);
    c.lineTo(x, y);
    c.stroke();
    for (let j = 0; j < 34; j++) {
      let k = rand(0.46, 1.15),
        f = rand(0.75, 1.1);
      c.fillStyle = 'rgb(' + [k * 144 * f, k * 168 * f, k * 62] + ')';
      c.beginPath();
      c.ellipse(x + rand(-54, 54), y + rand(-54, 54), rand(3, 8), rand(8, 17), rand(-1.7, 1.7), 0, tau);
      c.fill();
    }
  }
}
export const sun = new T.DirectionalLight(),
  hemi = new T.HemisphereLight(),
  skyLight = new T.Color(),
  skyTop = new T.Color(),
  sunVec = V(),
  lightTarget = V(1000, 0, 0);
let sky,
  lastTime = -100,
  sunKey = 0;
export async function startEngine() {
  const img = new Image(),
    atlas = new Image(),
    fibres = new Image(),
    prints = new Image(),
    actors = new Image();
  actors.src = FILES.faces;
  fibres.src = FILES.materials;
  prints.src = FILES.prints;
  atlas.src = FILES.surfaces;
  img.src = FILES.facades;
  await Promise.all([
    img.decode(),
    atlas.decode(),
    fibres.decode(),
    prints.decode(),
    actors.decode(),
    ...['dev', 'pun', 'bar', 'dm'].map(async (name) => {
      let f = new FontFace(name, 'url(' + FILES[name] + ')');
      await f.load();
      document.fonts.add(f);
    }),
  ]);
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    canvas: document.querySelector('#world'),
    preserveDrawingBuffer: false,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.fog = new T.FogExp2(0xffe2c4, 0.0095);
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -41, right: 41, top: 41, bottom: -41, near: 1, far: 210 });
  sun.shadow.normalBias = 0.028;
  sun.shadow.bias = -0.00022;
  sun.shadow.radius = 2;
  M.base = material();
  M.shiny = material({ specular: 0x555154, shininess: 65 });
  M.black = material({ specular: 0x343338, shininess: 15 });
  M.light = material({}, true);
  M.glass = material({ shininess: 95, specular: 0x848689 });
  let faces = [];
  for (let i = 0; i < 6; i++)
    faces.push(
      canvas(512, 512, (c, w, h) => {
        let gr = c.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#81bee8');
        gr.addColorStop(0.47, '#fff0cf');
        gr.addColorStop(0.54, '#9f8467');
        gr.addColorStop(1, '#272524');
        c.fillStyle = i === 2 ? '#86b2cc' : i === 3 ? '#4c4748' : gr;
        c.fillRect(0, 0, w, h);
        if (i === 2 || i === 3) return;
        // Panorama used by glazing and vehicle paint, based on the actual district façades.
        for (let k = 0; k < 4; k++) {
          const ix = [0, 1, 2, 0, 3, 1, 2][(i + k) % 7],
            H = 118 + rand(0, 98);
          c.drawImage(
            img,
            ((ix % 2) * img.width) / 2,
            ix < 2 ? 0 : 0.52 * img.height,
            img.width * 0.497,
            img.height * 0.477,
            k * 128,
            268 - H,
            128,
            H,
          );
          c.fillStyle = ['#33454a', '#811e18', '#184634', '#775b3a'][k];
          c.fillRect(k * 128, 243, 128, 23);
          c.fillStyle = '#191d21';
          c.fillRect(k * 128, 266, 128, 43);
        }
        c.fillStyle = '#13293348';
        c.fillRect(0, 0, 512, 512);
        c.fillStyle = '#161b23';
        c.fillRect(0, 314, 512, 198);
      }),
    );
  const env = new T.CubeTexture(faces);
  env.colorSpace = T.SRGBColorSpace;
  env.needsUpdate = true;
  for (let m of [M.shiny, M.glass]) {
    m.envMap = env;
    m.combine = T.MixOperation;
    m.reflectivity = m === M.shiny ? 0.16 : 0.47;
  }
  M.pane = material({
    envMap: env,
    combine: T.MixOperation,
    reflectivity: 0.71,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    side: T.DoubleSide,
    specular: 0x8694a8,
    shininess: 92,
  });
  M.pane.forceSinglePass = true;
  M.ao = picture(
    128,
    128,
    (c, w, h) => {
      let a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      a.addColorStop(0, '#180f0af1');
      a.addColorStop(0.45, '#1a140db6');
      a.addColorStop(0.78, '#170e0930');
      a.addColorStop(1, '#120b0800');
      c.fillStyle = a;
      c.fillRect(0, 0, w, h);
    },
    { opacity: 0.76, transparent: true, depthWrite: false },
    true,
  );
  M.soft = M.ao.clone();
  M.soft.opacity = 0.37;
  function surface(tile, bump, shininess) {
    const img = canvas(640, 640, (c, w, h) => {
      c.drawImage(
        atlas,
        atlas.width * ((tile % 2) * 0.5 + 0.003),
        atlas.height * (tile < 2 ? 0.003 : 0.503),
        atlas.width * 0.494,
        atlas.height * 0.494,
        0,
        0,
        w,
        h,
      );
    });
    let map = tex(img);
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    let height = map.clone();
    height.colorSpace = T.NoColorSpace;
    height.needsUpdate = true;
    return material({ map, bumpMap: height, bumpScale: bump, shininess });
  }
  // Square material scans. Keep a guard band around each mip chain to prevent tile bleed.
  function swatch(img, id, bump = 0.0, shine = 7) {
    const sz = img.width / 3;
    const src = canvas(416, 416, (c, w, h) =>
      c.drawImage(img, (id % 3) * sz + 3, Math.floor(id / 3) * sz + 3, sz - 6, sz - 6, 0, 0, w, h),
    );
    const map = tex(src);
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    let r = material({ map, shininess: shine, specular: 0x070709 });
    if (bump) {
      r.bumpMap = map.clone();
      r.bumpMap.colorSpace = T.NoColorSpace;
      r.bumpMap.needsUpdate = true;
      r.bumpScale = bump;
    }
    return r;
  }
  M.face = material({ map: tex(actors), shininess: 19, specular: 0x080504, side: T.DoubleSide });
  M.shirt = swatch(fibres, 0, 0.004, 9);
  M.shirt.color.setRGB(2.42, 2.56, 2.68);
  M.shirt.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
      vec4 cotton=texture2D(map,vMapUv);
      diffuseColor.rgb*=mix(vec3(.342),cotton.rgb,.64);
    #endif`,
    );
  };
  M.denim = swatch(fibres, 1, 0.0024);
  M.denim.color.setRGB(1.05, 1.06, 1.08);
  M.hair = swatch(fibres, 2, 0.0013, 44);
  M.hair.specular.set(0x242120);
  M.wood = swatch(fibres, 3, 0.0039, 16);
  M.patina = swatch(fibres, 4, 0.006);
  M.brush = swatch(fibres, 5, 0.001, 42);
  M.brush.specular.set(0x84817b);
  M.leather = swatch(fibres, 6, 0.0013, 25);
  M.leather.specular.set(0x30271d);
  M.carpet = swatch(fibres, 7, 0.0028);
  M.chips = swatch(fibres, 8, 0.016);
  M.posters = Array.from({ length: 9 }, (_, i) => {
    let a = swatch(prints, i);
    a.emissiveMap = a.map;
    a.emissive.setRGB(0.22, 0.21, 0.2);
    a.specular.set(0x111111);
    return a;
  });
  M.screen = M.posters[4].clone();
  M.screen.emissive.setRGB(1.2, 1.1, 1.32);
  M.tar = surface(0, 0.022, 35);
  M.wall = surface(2, 0.011, 12);
  M.paver = surface(1, 0.016, 22);
  M.bark = surface(3, 0.027, 6);
  M.roadPaint = grain('#ede7d4', 90, 0.092);
  M.roadPaint.alphaMap = M.tar.bumpMap;
  M.roadPaint.alphaTest = 0.256;
  M.cloth = picture(384, 384, (c, w, h) => {
    c.fillStyle = '#efeae4';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 384; y += 2) {
      c.fillStyle = y % 4 ? '#fff5' : '#59473929';
      c.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 44; i++) {
      let k = rand(0, h);
      c.strokeStyle = 'rgba(57,31,20,.06)';
      c.lineWidth = rand(1.3, 4);
      c.beginPath();
      c.moveTo(0, k);
      c.bezierCurveTo(90, k - 22, 210, k + 22, 384, k);
      c.stroke();
    }
    noise(c, w, h, 22);
  });
  M.cloth.bumpMap = M.cloth.map;
  M.cloth.bumpScale = 0.003;
  M.tile = picture(512, 512, (c, w, h) => {
    c.fillStyle = '#c1af9c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        c.fillStyle = pick(['#f8f4ea', '#f1e9d8', '#e2e2de']);
        c.fillRect(i * 64, j * 64, 63, 63);
      }
    noise(c, w, h, 10);
  });
  M.leaf = picture(512, 512, leaves, { alphaTest: 0.44, side: T.DoubleSide, specular: 0x000000 });
  M.leaf.userData.clock = { value: 0 };
  M.leaf.onBeforeCompile = (shader) => {
    shader.uniforms.leafClock = M.leaf.userData.clock;
    shader.vertexShader =
      'uniform float leafClock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   float breeze=leafClock*1.38+modelMatrix[3].x*.21+modelMatrix[3].z*.19;
   transformed.x+=.053*sin(breeze+position.y*.51)+.015*cos(3.08*breeze+position.z*.91);
   transformed.y+=.031*sin(breeze*1.71+position.x*.63);
   `,
      );
  };
  for (let i = 0; i < 4; i++) {
    let x = i % 2 === 1 ? 0.5 : 0,
      y = i < 2 ? 0 : 0.517;
    let m = picture(
      640,
      640,
      (c, w, h) =>
        c.drawImage(
          img,
          (x + 0.002) * img.width,
          (y + 0.002) * img.height,
          img.width * 0.496,
          img.height * (i < 2 ? 0.513 : 0.479),
          0,
          0,
          w,
          h,
        ),
      { specular: 0x030304 },
    );
    m.emissiveMap = tex(
      canvas(640, 640, (c, w, h) => {
        c.fillStyle = '#030202';
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'screen';
        for (let j = 0; j < 3; j++)
          for (let l = 0; l < 3; l++) {
            let x = l * 211 + 37,
              y = j * 211 + 52;
            if ((l + j * 2 + i) % 4 > 1) continue;
            let g = c.createLinearGradient(x, y, x, y + 96);
            g.addColorStop(0, '#fff1ab');
            g.addColorStop(1, '#8e4529');
            c.fillStyle = g;
            for (let n = 0; n < 3; n++) c.fillRect(x + n * 37, y, 33, 93);
          }
        c.globalCompositeOperation = 'multiply';
        c.drawImage(m.map.image, 0, 0);
      }),
    );
    facades.push(m);
  }
  const clouds = grain('#ffffff', 1, 0.28).map;
  clouds.colorSpace = T.NoColorSpace;
  sky = new T.Mesh(
    new T.SphereGeometry(350, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        horizon: { value: skyLight },
        top: { value: skyTop },
        toSun: { value: sunVec },
        map: { value: clouds },
        day: { value: 1 },
      },
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;uniform vec3 horizon,top,toSun;uniform sampler2D map; uniform float day;
 void main(){
 vec3 d=normalize(dir);float a=clamp(dot(d,toSun),0.,1.); float e=clamp(d.y,0.,1.);
 vec3 col=mix(horizon,top,pow(e,.57));float v=texture2D(map,d.xz/(e+.03)*.145).r;
 col=mix(col,horizon*1.24,smoothstep(.4,.67,v)*smoothstep(.01,.24,e)*.6);
 col+=vec3(1.,.61,.28)*day*(.18*pow(a,5.)+.75*pow(a,110.)+1.5*pow(a,1800.));
 col+=vec3(2.,1.48,.8)*smoothstep(.99980,.99988,a)*day;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = -1000;
  scene.add(sky);
}
const cold = new T.Color(0x121b35),
  gold = new T.Color(0xffbd75),
  white = new T.Color(0xfff9ec);
export function lighting(hour, focus, force, fast, drizzle = false) {
  let day = clamp(Math.min(hour - 5.2, 19.7 - hour) / 1.6, 0, 1),
    noon = clamp(Math.min(hour - 6, 19 - hour) / 4.8, 0, 1);
  let warm = 1 - noon;
  sky.position.copy(camera.position);
  sunVec
    .set(Math.sin((hour - 12) * 0.211) * (0.084 + 0.184 * noon), 0.151 + noon * 0.79, -1.01 + noon * 0.31)
    .normalize();
  skyLight.copy(cold).lerp(new T.Color(0xbfd7e7).lerp(new T.Color(0xffbf81), warm), day);
  skyTop.set(0x070d22).lerp(new T.Color(0x3389c2), day);
  if (drizzle) {
    skyLight.lerp(new T.Color(0x98adbc), day * 0.78);
    skyTop.lerp(skyLight, 0.53);
  }
  sky.material.uniforms.day.value = day * (drizzle ? 0.22 : 1);
  scene.fog.color.copy(skyLight);
  scene.fog.density = (drizzle ? 0.0123 : 0.0064) + 0.0029 * (1 - day);
  hemi.color.set(0x7484bc).lerp(new T.Color(0xbfdafe), day);
  hemi.groundColor.set(0x574050).lerp(new T.Color(0xdabc9e), day);
  hemi.intensity = 0.82 + day * 0.93;
  sun.color.set(0x87a8ff).lerp(gold.clone().lerp(white, noon), day);
  sun.intensity = 0.363 + day * (drizzle ? 0.9 : 3.87 + 0.7 * warm);
  for (let m of luminous) m.emissiveIntensity = 0.18 + 1.47 * (1 - day);
  for (let m of facades) {
    m.emissive.setRGB(1, 0.95, 0.88);
    m.emissiveIntensity = (1 - day) * 0.85;
  }
  M.glass.reflectivity = 0.087 + day * 0.219;
  M.pane.opacity = 0.16 + day * 0.185;
  M.shiny.reflectivity = 0.054 + 0.154 * day;
  if (
    force ||
    ++sunKey % (fast ? 7 : 2) === 0 ||
    lightTarget.distanceTo(focus) > 2 ||
    Math.abs(lastTime - hour) > 0.14
  ) {
    lastTime = hour;
    lightTarget.copy(focus);
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(sunVec, 105);
    renderer.shadowMap.needsUpdate = true;
  }
}
export function label(top, sub, bg, fg = '#fff8e3', wide = true) {
  let m = picture(wide ? 1024 : 512, 256, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 3;
    c.strokeRect(9, 9, w - 18, h - 18);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = (sub ? 142 : 165) + 'px bar,dev,pun,dm';
    c.fillText(top, w / 2, sub ? 89 : 126, w - 58);
    if (sub) {
      c.font = '49px dm,dev,pun,bar';
      c.fillText(sub, w / 2, 192, w - 60);
    }
    noise(c, w, h, 10);
  });
  m.emissiveMap = m.map;
  m.emissive.set(0xffffff);
  luminous.push(m);
  return m;
}
