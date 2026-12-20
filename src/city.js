import { decorate, roadside } from './details.js';
import {
  T,
  PI,
  tau,
  scene,
  group,
  box,
  plane,
  cyl,
  orb,
  line,
  ring,
  bake,
  blob,
  label,
  picture,
  M,
  facades,
  pick,
  rand,
  clamp,
} from './engine.js';
export const walls = [],
  mapBuildings = [],
  trees = [],
  vendors = [],
  lamps = [],
  birds = [];
export const sites = [
  {
    id: 'home',
    name: 'House 27',
    sub: 'ਆਪਣਾ ਘਰ',
    type: 'Home',
    col: '#175657',
    x: 11,
    z: 20,
    icon: 'H',
    clerk: '',
  },
  {
    id: 'barber',
    name: 'Crown Cuts',
    sub: 'क्राउन सैलून    •    HAIR & BEARD',
    type: 'Barber',
    col: '#982c27',
    x: -11,
    z: 18,
    icon: 'B',
    clerk: 'Iqbal',
  },
  {
    id: 'food',
    name: 'Gill Dhaba',
    sub: 'ਗਿੱਲ ਢਾਬਾ     •     चाय  और  पराठे',
    type: 'Food & chai',
    col: '#c4451c',
    x: -11,
    z: 7,
    icon: 'D',
    clerk: 'Simran',
  },
  {
    id: 'gym',
    name: 'Iron Akhara',
    sub: 'आयरन अखाड़ा    /    GYM',
    type: 'Gym',
    col: '#242322',
    x: -11,
    z: -4,
    icon: 'G',
    clerk: 'Aman',
  },
  {
    id: 'cafe',
    name: 'Pixel Adda',
    sub: 'गेमिंग कैफ़े     /     GAMING CAFÉ',
    type: 'Gaming café',
    col: '#402f81',
    x: -11,
    z: -15,
    icon: 'P',
    clerk: 'Vikram',
  },
  {
    id: 'store',
    name: 'Bansal Mart',
    sub: 'बंसल किराना स्टोर    •    GROCERY',
    type: 'Groceries & delivery',
    col: '#145c37',
    x: 11,
    z: 9,
    icon: 'K',
    clerk: 'Meena',
  },
  {
    id: 'style',
    name: 'Ludhiana Co.',
    sub: 'ਲੁਧਿਆਣਾ    /    MENSWEAR',
    type: 'Clothing',
    col: '#1b405e',
    x: 11,
    z: -2,
    icon: 'T',
    clerk: 'Sahil',
  },
  {
    id: 'auto',
    name: 'Singh Motors',
    sub: 'सिंह मोटर्स    •    REPAIRS',
    type: 'Garage',
    col: '#28528e',
    x: 11,
    z: -13,
    icon: 'R',
    clerk: 'Jaspreet',
  },
];
export const jobs = [
  { x: 43, z: -45, name: 'Nehru Park' },
  { x: -69, z: 70, name: 'Shanti Enclave' },
  { x: 69, z: 86, name: 'Silver Heights' },
  { x: -33, z: -107, name: 'North Market' },
];
const black = 0x242529,
  white = 0xeee9db,
  wood = 0x925031,
  silver = 0xbac0c0,
  ochre = 0xe29326;
export function barrier(x, z, w, d, h = 5, cam = true, kind = 'wall') {
  walls.push({ x, z, l: x - w / 2, r: x + w / 2, t: z - d / 2, b: z + d / 2, w, d, h, cam, kind });
}
export function block(g, x, z, w, d, h, c, m = M.wall, base = 0.14, collide = true) {
  box(g, x, base + h / 2, z, w, h, d, c, m);
  if (collide) {
    barrier(x, z, w, d, h + base);
    mapBuildings.push({ x, z, w, d });
  }
}
export function floorAt(x, z) {
  let d = Math.min(
    ...[-76, 0, 76].map((a) => Math.abs(x - a)),
    ...[-114, -38, 38, 114].map((a) => Math.abs(z - a)),
  );
  return clamp((d - 5.9) * 0.62, 0, 0.14);
}
function streets() {
  let g = group(scene);
  plane(g, 0, -0.004, 0, 330, 360, 0xf1f4ff, M.tar, 0, -PI / 2, 62, 68);
  for (let axis = 0; axis < 2; axis++) {
    let a = group(g, 0, 0, 0, (axis * PI) / 2),
      length = axis ? 92 : 130;
    for (let x of axis ? [-114, -38, 38, 114] : [-76, 0, 76]) {
      for (let z = -length; z < length; z += 6) {
        if ((axis ? [0, 76, -76] : [-38, 38, 114, -114]).some((v) => Math.abs(z - v) < 7.7)) continue;
        plane(a, x, 0.009, z, 0.122, 2.85, 0xfff5dc, M.roadPaint, 0, -PI / 2);
        for (let s of [-1, 1]) {
          plane(a, x + 5.42 * s, 0.01, z, 0.105, 6.02, 0xffd97f, M.roadPaint, 0, -PI / 2);
          blob(a, x + s * 5.87, 0.023, z, 1.48, 11, 0.3);
          for (let t of [-1, 1])
            blob(a, x + s * 2.35 + t * 0.76, 0.011, z, 0.95, 13, 0.3).material = M.tyre;
        }
      }
      for (let cross of axis ? [0, 76, -76] : [-38, 38, 114, -114])
        for (let s of [-1, 1]) {
          if (Math.abs(cross + 9 * s) > length) continue;
          for (let k = -5; k <= 5; k++)
            plane(a, x + k * 0.94, 0.019, cross + 7.62 * s, 0.44, 1.94, 0xe2ded1, M.roadPaint, 0, -PI / 2);
          plane(a, x - 2.7 * s, 0.02, cross + 9.6 * s, 5, 0.17, white, M.roadPaint, 0, -PI / 2);
        }
    }
  }
  for (let x of [-38, 38])
    for (let z of [-76, 0, 76]) {
      box(g, x, 0.061, z, 64, 0.15, 64, 0xa59d90);
      plane(g, x, 0.14, z, 64, 64, 0xf8f5fa, M.paver, 0, -PI / 2, 29, 29);
      for (let j = 0; j < 4; j++) {
        let a = group(g, x, 0.07, z, (PI * j) / 2);
        for (let k = -32; k < 32; k += 1)
          box(a, k + 0.5, 0.025, 31.94, 0.993, 0.158, 0.24, k % 2 === 0 ? 0x3a3737 : 0xe8ba58, M.wall);
        plane(a, 0, 0.074, 31.13, 63.7, 0.16, 0xa66141, M.roadPaint, 0, -PI / 2);
        plane(a, 0, 0.073, 29.8, 63.7, 0.1, 0xa66141, M.roadPaint, 0, -PI / 2);
      }
    }
  for (let side of [-1, 1]) {
    box(g, side * 89, 0.06, 0, 14, 0.14, 256, 0xc4b295, M.paver);
    box(g, 0, 0.06, side * 124.5, 164, 0.14, 9, 0xc4b295, M.paver);
    barrier(92 * side, 0, 1, 260);
    barrier(0, 129 * side, 184, 1);
  }
  for (let i = 0; i < 300; i++) {
    let x = pick([-1, 1]) * rand(4.9, 5.88),
      z = rand(-33, 33);
    let o = plane(
      g,
      x,
      0.029,
      z,
      rand(0.022, 0.116),
      rand(0.025, 0.134),
      pick([0xbb6a1f, 0xb79c4b, 0x7f6537, 0xe7dabc]),
      M.base,
      rand(0, tau),
      -PI / 2,
    );
  }
  for (let x of [-3.5, 3.5])
    for (let z of [-25, 2, 29]) {
      cyl(g, x, 0.009, z, 0.394, 0.018, 0x545052, M.brush, 28);
      for (let i = -3; i <= 3; i++)
        box(g, x, 0.022, z + i * 0.085, 0.62 - 0.03 * Math.abs(i), 0.012, 0.023, 0x636161);
    }
  bake(g, false);
}
function tower(x, z, w, d, h, i, base = 0.14, solid = true, detail = false) {
  let g = group(scene),
    c = pick([0xe6d6be, 0xe5dcca, 0xccb592, 0xb4c2ba]),
    a = group(g, x, base, z);
  box(a, 0, h / 2, 0, w - 0.07, h, d - 0.07, c);
  if (solid) {
    barrier(x, z, w, d, h + base);
    mapBuildings.push({ x, z, w, d });
  }
  for (let j = 0; j < 4; j++) {
    let b = group(a, 0, 0, 0, (PI * j) / 2),
      ww = j % 2 ? d : w,
      dd = j % 2 ? w : d;
    plane(b, 0, h / 2, dd / 2, ww, h, white, facades[i], 0, 0, Math.max(1, Math.round(ww / 11)), h / 9.9);
    if (detail || h > 18)
      for (let v = detail ? 3.3 : 9.9; v <= h + 0.05; v += detail ? 3.3 : 9.9)
        box(b, 0, v, dd / 2, ww + 0.21, 0.13, 0.32, c);
    if (detail) {
      for (let s of [-1, 1]) box(b, s * (ww / 2 - 0.15), h / 2, dd / 2, 0.21, h, 0.28, c);
      if (j === 1 || j === 3)
        for (let y = 0; y < h - 0.5; y += 3.3) {
          if (y > 0 && (j + Math.floor(y / 3)) % 2 === 0) {
            let wire = group(b, -0.773, y + 0.32, dd / 2 + 0.315);
            line(wire, [-2, 1.421, 0], [2, 1.421, 0], 0.009, 0x433530);
            for (let aa = 0; aa < 4; aa++) {
              const colour = [0x6f858e, 0xc68461, 0xb63f27, 0xeee3c2][(aa + i) % 4];
              box(
                wire,
                (aa - 1.5) * 0.86,
                0.95,
                0.028,
                0.777,
                0.992,
                0.055,
                colour,
                M.shirt,
                0.02,
              ).rotation.z = 0.016 * (aa - 1);
            }
          }
          if (i === 2) continue;
          box(b, 0, y + 0.05, dd / 2, ww, 0.14, 0.94, 0xcabfab);
          for (let k of [0.35, 0.94]) box(b, 0, y + k, dd / 2 + 0.405, ww, 0.038, 0.038, 0x352b26);
          for (let k = -ww / 2; k <= ww / 2; k += 0.5)
            box(b, k, y + 0.55, dd / 2 + 0.4, 0.024, 0.91, 0.024, 0x372e29);
        }
    }
  }
  box(a, 0, h + 0.14, 0, w + 0.32, 0.3, d + 0.32, white);
  if (detail || solid) {
    box(a, 1, h + 0.84, -0.78, w * 0.41, 1.55, d * 0.38, c);
    for (let k = 0; k < 2; k++) {
      cyl(a, -w * 0.29, h + 0.87, 1 + k * 1.59, 0.66, 1.43, 0x242222, M.black);
      for (let j of [0.36, 0.66, 1.32]) cyl(a, -w * 0.29, h + j, 1 + k * 1.59, 0.68, 0.055, 0x3a3434);
      cyl(a, -w * 0.29, h + 1.62, 1 + k * 1.59, 0.45, 0.15, 0x17191b);
    }
    line(a, [0, h + 0.5, 0], [0, h + 4, 0], 0.043, black);
  }
  if (solid) blob(g, x, 0.154, z, w * 1.65, d * 1.58);
  bake(g, solid);
}
function potted(g, x, y, z, s = 1) {
  let a = group(g, x, y, z);
  a.scale.setScalar(s);
  cyl(a, 0, 0.225, 0, 0.175, 0.45, 0x994627, M.base, 12, 1.45);
  cyl(a, 0, 0.426, 0, 0.27, 0.098, 0xbaa082);
  cyl(a, 0, 0.474, 0, 0.22, 0.011, 0x3b271b);
  for (let j = 0; j < 12; j++) {
    let b = group(a, 0, 0.412, 0, j * 2.4);
    orb(
      b,
      0.16,
      0.27,
      0,
      0.114,
      rand(0.5, 0.92),
      0.068,
      pick([0x365526, 0x5b8329, 0x758634]),
      M.base,
      6,
    ).rotation.z = rand(-1, -0.15);
  }
}
function sign(g, x, y, z, w, h, top, sub, bg, fg, ry = 0) {
  let s = group(g, x, y, z, ry);
  box(s, 0, 0, -0.073, w + 0.09, h + 0.09, 0.132, 0x37332b);
  plane(s, 0, 0, 0.006, w, h, 0xffffff, label(top, sub, bg, fg, w / h > 2.6));
}
function table(g, x, z, w, d, h, c) {
  box(g, x, h - 0.046, z, w, 0.092, d, c === wood ? 0xffdeba : c, c === wood ? M.wood : M.base, 0.018);
  for (let s of [-1, 1])
    for (let t of [-1, 1])
      box(g, x + s * (w * 0.5 - 0.075), h * 0.48, z + t * (d * 0.5 - 0.075), 0.084, h * 0.95, 0.084, black);
  blob(g, x, 0.009, z, w * 1.5, d * 1.5);
}
function seat(g, x, z, ry, c) {
  let a = group(g, x, 0, z, ry);
  cyl(a, 0, 0.05, 0, 0.34, 0.1, black);
  cyl(a, 0, 0.32, 0, 0.095, 0.51, silver, M.shiny);
  box(a, 0, 0.54, 0, 0.72, 0.15, 0.65, c, M.base, 0.07);
  box(a, 0, 0.85, -0.31, 0.72, 0.69, 0.13, c, M.base, 0.061).rotation.x = -0.16;
  for (let t of [-1, 1]) {
    box(a, 0.362 * t, 0.69, 0, 0.056, 0.27, 0.08, silver);
    box(a, 0.362 * t, 0.85, 0, 0.07, 0.072, 0.53, black);
  }
  blob(a, 0, 0.01, 0, 1.45, 1.45);
}
function counter(g, x, z, c) {
  box(g, x, 0.51, z, 2.74, 1, 0.82, c);
  box(g, x, 1.038, z, 2.87, 0.09, 0.9, 0xf2dbc1);
  box(g, x, 0.19, z + 0.416, 2.75, 0.086, 0.022, 0xe49c48);
  box(g, x + 0.63, 1.26, z, 0.52, 0.38, 0.1, black).rotation.x = 0.22;
  box(g, x + 0.63, 1.09, z, 0.48, 0.07, 0.34, black);
}
function shelf(g, x, z, ry, n = 4) {
  let a = group(g, x, 0, z, ry);
  box(a, 0, 1.13, -0.29, 2.42, 2.26, 0.1, wood);
  for (let s = 0; s <= n; s++) {
    box(a, 0, 0.14 + s * 0.5, 0, 2.5, 0.074, 0.59, 0xdeaf73);
    if (s === n) break;
    for (let k = -5; k <= 5; k++) {
      let h = rand(0.21, 0.42),
        c = pick([0x48949b, 0xad2520, 0xbfc692, 0xe9a626, 0x306539, 0xefe6ce]);
      box(a, k * 0.21, 0.18 + h * 0.5, 0.047, 0.17, h, 0.24, c);
      box(a, k * 0.21, 0.2 + h * 0.5, 0.176, 0.147, h * 0.29, 0.011, white);
    }
  }
}
function business(s) {
  const dir = s.x > 0 ? 1 : -1,
    ang = (-dir * PI) / 2;
  let g = group(scene, s.x, 0.14, s.z, ang),
    c = new T.Color(s.col).getHex(),
    home = s.id === 'home';
  const hit = (x, z, w, d, h = 1.25, cam = false) => barrier(s.x - dir * z, s.z + dir * x, d, w, h, cam);
  const wall = (x, z, w, d, h = 3.78, paint = 0xf2dbc0) => {
    box(g, x, h / 2, z, w, h, d, paint, M.wall);
    hit(x, z, w, d, h, true);
  };
  wall(
    0,
    -9.77,
    10.94,
    0.26,
    3.8,
    home
      ? 0x9db9ae
      : s.id === 'gym'
        ? 0x777779
        : s.id === 'cafe'
          ? 0x413454
          : s.id === 'barber'
            ? 0xccab82
            : 0xe6ceac,
  );
  for (let t of [-1, 1]) {
    wall(t * 5.34, -4.9, 0.28, 9.8);
    // Glazed openings are see-through on both sides. Retain a full collision boundary.
    const x = t * 3.36;
    hit(t * 3.43, -0.11, 3.77, 0.25, 3.72, true);
    const plaster = home ? 0xecd6a2 : 0xcfc4b4;
    box(g, t * 3.43, 0.231, -0.11, 3.77, 0.462, 0.25, plaster, M.wall);
    box(g, t * 3.43, 3.29, -0.11, 3.77, 0.96, 0.25, plaster, M.wall);
    for (let k of [1.655, 5.074])
      box(g, t * k, 1.64, -0.11, k < 2 ? 0.23 : 0.36, 2.42, 0.25, plaster, M.wall);
    for (let j of [-1, 1]) {
      box(g, x + j * 1.546, 1.674, 0.018, 0.091, 2.31, 0.14, black);
      box(g, x, 1.674 + j * 1.138, 0.018, 3.16, 0.087, 0.14, black);
    }
    plane(g, x, 1.67, 0.043, 3.04, 2.24, 0x446570, M.pane);
    box(g, x, 1.67, 0.08, 0.064, 2.23, 0.074, black);
    if (home)
      for (let j = -5; j <= 5; j++) {
        box(
          g,
          x + j * 0.261,
          1.955,
          -0.206,
          0.242,
          1.654,
          0.128,
          j % 2 === 0 ? 0xeccca3 : 0xc39b77,
          M.cloth,
          0.044,
        );
      }
    box(g, t * 3.36, 0.47, 0.126, 3.36, 0.145, 0.29, 0xab835b);
    for (let j = 0; j < (home ? 12 : 3); j++)
      box(
        g,
        t * 3.36 + (j - (home ? 5.5 : 1)) * (home ? 0.25 : 0.74),
        1.66,
        0.159,
        0.033,
        2.2,
        0.037,
        black,
      );
    box(g, t * 1.52, 1.58, 0, 0.14, 3.16, 0.39, home ? wood : 0x554940);
    if (t === 1) box(g, 0, 3.46, 0, 3.08, 0.73, 0.38, wood);
    if (t === 1) box(g, 0, 3.58, -4.66, 10.93, 0.22, 10.26, 0xe2d0b7);
    for (let k of [-2.2, -6.9])
      box(g, t * 2, 3.44, k, 1.62, 0.06, 0.26, home ? 0xffd588 : 0xfff4de, M.light);
    potted(g, t * 4.84, 0, 0.58, t === 1 ? 1.14 : 0.89);
  }
  plane(
    g,
    0,
    0.014,
    -4.95,
    10.72,
    9.96,
    home ? 0xe3bd95 : s.id === 'gym' ? 0x645856 : s.id === 'cafe' ? 0x655776 : 0xf7f0e8,
    M.tile,
    0,
    -PI / 2,
    2.1,
    2,
  );
  plane(g, 0, 0.018, -0.54, 2.64, 1.06, home ? 0x63341f : c, M.wall, 0, -PI / 2);
  box(g, 0, 3.77, -4.8, 11, 0.27, 10.68, 0xe3d4b9);
  blob(g, 0, 0.025, -9.7, 17, 3.5, 0.3);
  blob(g, 0, 0.007, 0.02, 17, 3.2, 0.3);
  // Frame mouldings and soft contact shade where the walls meet the floor.
  for (let k of [-1, 1]) {
    box(g, k * 5.168, 0.107, -4.94, 0.08, 0.184, 9.46, home ? 0x8b5840 : 0x464549);
    box(g, k * 5.12, 3.26, -4.94, 0.154, 0.081, 9.46, 0x9c8875);
    blob(g, k * 5.155, 0.021, -4.83, 1.49, 14.63, 0.4);
    box(g, k * 5.203, 1.55, 0.189, 0.111, 3.11, 0.114, 0x787574, M.shiny);
    box(g, k * 4.71, 2.715, 1.07, 0.11, 0.1, 0.81, 0x413c32);
    line(g, [k * 4.71, 2.37, 0.148], [k * 4.71, 2.76, 1.457], 0.025, 0x353432);
    // Marigold garlands hanging over the doors.
    for (let u = 0; u < 16; u++) {
      let v = u / 15;
      orb(
        g,
        k * (0.04 + v * 1.45),
        2.58 + 0.307 * (2 * v - 1) ** 2,
        0.21,
        0.133,
        0.148,
        0.114,
        u % 6 === 0 ? 0x507232 : u % 2 === 0 ? 0xf3ac25 : 0xd76416,
        M.base,
        6,
      );
    }
    // Individual metal hinges on the doorway.
    for (let h of [0.46, 1.42, 2.36]) cyl(g, 1.48 * k, h, 0.195, 0.024, 0.142, 0xffc981, M.shiny);
  }
  box(g, 0, 0.109, -9.566, 10.37, 0.187, 0.075, 0x574638);
  if (!home) {
    blob(g, 2.93, 0.022, -6.13, 4.45, 2.56);
    for (let j = 0; j < 17; j++) box(g, 1.65 + j * 0.16, 0.558, -5.711, 0.018, 0.608, 0.02, 0x5b453a);
    box(g, 2.92, 0.921, -5.699, 2.745, 0.035, 0.029, 0xf8c479);
    potted(g, 1.984, 1.073, -6.055, 0.42);
  }
  const awning = home ? 0x31514a : c;
  for (let j = 0; j < 24; j++) {
    let col = j % 2 === 1 && !home ? 0xf2d8ae : awning;
    box(g, (j - 11.5) * 0.438, 2.98, 0.78, 0.439, 0.079, 1.62, col, M.cloth).rotation.x = 0.25;
    box(g, (j - 11.5) * 0.438, 2.697, 1.543, 0.44, 0.219, 0.06, col, M.cloth);
  }
  sign(
    g,
    0,
    3.94,
    0.86,
    10.42,
    1.44,
    home ? '27    /    GULMOHAR' : s.name.toUpperCase(),
    s.sub,
    s.col,
    s.id === 'gym' ? '#ffd447' : s.id === 'food' ? '#ffed9c' : undefined,
  );
  if (!home)
    for (let direction of [-1, 1])
      sign(
        g,
        4.78 + direction * 0.106,
        3.21,
        1.4,
        2.24,
        0.94,
        s.id === 'cafe'
          ? 'GAMING'
          : s.id === 'food'
            ? 'ढाबा'
            : s.id === 'barber'
              ? 'SALON'
              : s.id === 'gym'
                ? 'GYM'
                : s.id === 'store'
                  ? 'MART'
                  : s.id === 'auto'
                    ? 'AUTO'
                    : 'STYLE',
        '',
        s.col,
        undefined,
        (direction * PI) / 2,
      );
  if (!home)
    sign(
      g,
      0,
      2.46,
      -9.605,
      4.84,
      0.99,
      home ? 'HOME  27' : s.name.toUpperCase(),
      home ? 'GULMOHAR NAGAR' : s.sub,
      s.col,
    );
  mapBuildings.push({ x: s.x + dir * 5, z: s.z, w: 10, d: 10.84, shop: true });
  if (!home) {
    counter(g, 2.93, -6.13, c);
    hit(2.93, -6.13, 2.84, 1);
    vendors.push({
      name: s.clerk,
      x: s.x + dir * 7.28,
      z: s.z + dir * 2.89,
      yaw: (-dir * PI) / 2,
      site: s,
    });
  }
  if (home) {
    box(g, -3.35, 0.195, -7.941, 2.39, 0.39, 2.65, 0xc6ad92, M.wood, 0.042);
    box(g, -3.35, 0.475, -7.941, 2.366, 0.222, 2.66, white, M.base, 0.079);
    box(g, -3.35, 0.604, -7.641, 2.384, 0.107, 2.084, 0x315e75, M.cloth, 0.052);
    box(g, -3.35, 0.653, -8.51, 2.393, 0.058, 0.287, 0xe3a25b, M.cloth, 0.021);
    hit(-3.35, -7.94, 2.405, 2.675);
    box(g, 3.18, 0.52, -8.88, 4.02, 1.04, 1.29, 0x86512f);
    box(g, 3.18, 1.08, -8.88, 4.05, 0.11, 1.32, 0x272226);
    for (let i of [1.78, 2.84, 3.9, 4.89]) {
      box(g, i, 2.21, -9.18, 0.984, 0.83, 0.69, 0xe0b778);
      box(g, i, 2.05, -8.81, 0.22, 0.035, 0.04, black);
    }
    for (let i of [2.36, 3.27]) cyl(g, i, 1.21, -8.75, 0.31, 0.22, silver, M.shiny);
    box(g, 4.5, 1.19, -7.1, 1.26, 2.37, 1.2, 0xb6c8c6, M.shiny, 0.066);
    box(g, 4.543, 1.59, -6.47, 1.15, 0.091, 0.034, black);
    hit(3.16, -8.03, 4.12, 3);
    box(g, -4.39, 0.28, -2.69, 1.09, 0.53, 3.5, 0xf4d3bd, M.leather, 0.18);
    box(g, -4.88, 0.77, -2.69, 0.36, 0.99, 3.43, 0xffdfbd, M.leather, 0.15);
    for (let j of [-1, 1])
      box(g, -4.39, 0.62, -2.69 + j * 1.54, 1.1, 0.62, 0.36, 0xffe7c8, M.leather, 0.142);
    hit(-4.4, -2.69, 1.18, 3.48);
    plane(g, -2.44, 0.031, -2.84, 2.76, 3.45, 0xffffff, M.carpet, 0, -PI / 2);
    table(g, -2.48, -2.81, 0.94, 1.92, 0.53, wood);
    hit(-2.48, -2.81, 0.94, 1.92);
    table(g, 4.47, -2.79, 1.25, 3.21, 0.65, wood);
    box(g, 4.58, 1.63, -2.84, 0.165, 1.75, 3.04, black);

    hit(4.47, -2.79, 1.35, 3.21);
  } else if (s.id === 'barber') {
    for (let k of [-2.2, -4.82, -7.55]) {
      seat(g, -2.88, k, -PI / 2, 0x68332b);
      hit(-2.88, k, 0.81, 0.86);
      box(g, -5.02, 1.86, k, 0.11, 2.18, 1.96, 0x745333);
      box(g, -4.946, 1.88, k, 0.047, 2.01, 1.78, 0x8caaa9, M.glass);
      for (let j of [-1, 1]) box(g, -4.862, 1.98, k + j * 0.92, 0.07, 1.64, 0.074, 0xfff2db, M.light);
      table(g, -4.68, k, 0.87, 2.15, 0.98, wood);
      for (let j = 0; j < 5; j++)
        cyl(g, -4.58, 1.12, k - 0.8 + j * 0.22, 0.073, 0.23, pick([white, c, black]));
    }
    hit(-4.64, -4.83, 0.85, 7.6);
    for (let i = 0; i < 15; i++)
      cyl(
        g,
        1.78,
        0.73 + 0.105 * i,
        0.63,
        0.16,
        0.11,
        [0xffffff, 0xb32024, 0xffffff, 0x18499b][i % 4],
        M.shiny,
      );
    for (let y of [0.64, 2.29]) orb(g, 1.78, y, 0.63, 0.39, 0.34, 0.39, white, M.light);
  } else if (s.id === 'gym') {
    for (let k of [-2.5, -5.21, -7.94]) {
      table(g, -3.03, k, 2.08, 0.62, 0.59, black);
      for (let z of [-0.73, 0.73]) {
        box(g, -3.78, 0.72, k + z, 0.1, 1.44, 0.13, c);
        for (let v of [0.89, 1.04])
          cyl(g, -3.78, 1.44, k + z * v * 1.43, 0.36, 0.13, black, M.black, 18).rotation.x = PI / 2;
      }
      line(g, [-3.78, 1.44, k - 1.38], [-3.78, 1.44, k + 1.38], 0.044, silver, M.shiny);
      hit(-3.03, k, 2.23, 1.53);
    }
    for (let i of [2.3, 4.36]) {
      cyl(g, i, 1.56, -2.65, 0.4, 1.99, 0x7b1d18);
      line(g, [i, 2.56, -2.65], [i, 3.48, -2.65], 0.042, black);
      hit(i, -2.65, 0.74, 0.74);
    }
  } else if (s.id === 'cafe') {
    table(g, -4.48, -4.9, 1.26, 8.31, 0.81, black);
    hit(-4.38, -4.9, 1.56, 8.31);
    for (let z of [-1.9, -3.9, -5.9, -7.9]) {
      seat(g, -2.96, z, -PI / 2, 0x493893);
      hit(-2.96, z, 0.81, 0.81);
      box(g, -4.62, 1.32, z, 0.1, 0.84, 1.49, black);
      box(g, -4.68, 1.08, z, 0.09, 0.62, 0.094, black);
      sign(g, -4.54, 1.32, z, 1.38, 0.74, 'GULLY', 'SPRINT', '#202351', '#77fcef', PI / 2);
      box(g, -4.12, 0.9, z, 0.33, 0.05, 0.76, 0x427199, M.light);
    }
    for (let side of [-1, 1]) {
      box(g, side * 5.161, 1.69, -4.84, 0.061, 3.35, 9.47, 0x272142);
      for (let y of [1, 2.9]) {
        box(g, side * 5.1, y, -4.82, 0.04, 0.072, 9.34, side < 0 ? 0xce56ee : 0x56c7ee, M.light);
      }
    }
    for (let j = 0; j < 12; j++) {
      box(
        g,
        5.073,
        1.94,
        -1.68 - 0.47 * j,
        0.049,
        0.46 + ((j * 7) % 11) * 0.102,
        0.16,
        j % 2 === 0 ? 0x6260ce : 0x974aac,
        M.light,
      );
    }
  } else if (s.id === 'food') {
    for (let z of [-2.48, -6.37]) {
      table(g, -2.85, z, 2.43, 1.13, 0.84, wood);
      for (let t of [-1, 1]) {
        table(g, -2.85, z + t, 2.43, 0.44, 0.48, 0xca843a);
        cyl(g, -2.85 + 0.67 * t, 0.9, z, 0.24, 0.044, white);
      }
      hit(-2.85, z, 2.47, 2.48);
    }
    table(g, 3.21, -8.84, 3.53, 1, 0.95, black);
    for (let k = 0; k < 4; k++) cyl(g, 2 + k * 0.81, 1.14, -8.77, 0.32, 0.31, silver, M.shiny);
    hit(3.21, -8.84, 3.53, 1);
  } else if (s.id === 'style') {
    for (let i = 0; i < 8; i++) {
      let z = -1.44 - i * 0.98;
      line(g, [-5, 2.5, z], [-4.5, 2.5, z], 0.05, silver);
      box(g, -4.51, 1.94, z, 0.29, 0.98, 0.68, [0xaf402b, 0x315469, ochre, 0xe9dac6][i % 4], M.base, 0.092);
    }
    hit(-4.6, -4.9, 0.87, 8.6);
    seat(g, 3.3, -2.39, -PI / 2, 0x275260);
    hit(3.3, -2.39, 0.86, 0.87);
  } else if (s.id === 'auto') {
    for (let z of [-2.44, -4.58, -6.72])
      for (let i = 0; i <= 3; i++)
        ring(g, -3.6, 0.23 + i * 0.36, z, 0.53, 0.185, black, M.black).rotation.x = PI / 2;
    hit(-3.6, -4.7, 1.53, 5.83);
    shelf(g, 3.35, -9.24, 0);
    hit(3.35, -9.24, 2.5, 0.65);
  } else {
    for (let x of [-4.67, -2.24]) {
      for (let k = 0; k < 3; k++) shelf(g, x, -2.52 - k * 2.58, PI / 2);
      hit(x, -5.1, 0.63, 7.79);
    }
    for (let k = 0; k < 3; k++) {
      let x = 2.23 + k * 0.94;
      box(g, x, 0.48, 0.86, 0.86, 0.83, 0.69, wood);
      for (let i = 0; i < 15; i++)
        orb(
          g,
          x + rand(-0.34, 0.34),
          rand(0.9, 1.01),
          0.86 + rand(-0.21, 0.21),
          0.179,
          0.17,
          0.18,
          [0xa42519, 0xe38f15, 0x648233][k],
          M.base,
          6,
        );
    }
    hit(3.17, 0.88, 2.83, 0.71);
  }
  decorate(g, s, c, hit, sign);
  bake(g);
  tower(
    s.x + dir * 4.88,
    s.z,
    10.19,
    10.94,
    home ? 3.3 : pick([6.6, 9.9, 9.9, 13.2]),
    home ? 1 : pick([0, 1, 2]),
    4.2,
    false,
    true,
  );
}
function tree(x, z, s = 1, inner = false) {
  let y = floorAt(x, z),
    g = group(scene, x, y, z);
  trees.push({ x, z });
  let trunk = 0xddd5bc;
  g.scale.setScalar(s);
  line(g, [0, 0, 0], [0.16, 3.33, 0], 0.232, trunk, M.bark, 9, 0.66);
  for (let i = 0; i < 6; i++) {
    let a = i * 2.3999,
      dx = Math.cos(a),
      dz = Math.sin(a);
    line(g, [0, 0.42, 0], [dx * 0.6, 0, dz * 0.6], 0.127, trunk, M.bark, 5, 0.34);
    let tx = dx * rand(1.1, 1.99),
      tz = dz * rand(1.1, 2),
      ty = rand(3.6, 5.4);
    line(g, [0.12, rand(1.93, 3), 0], [tx, ty, tz], 0.11, trunk, M.bark, 6, 0.4);
    for (let j = 0; j < 3; j++) {
      let u = tx + rand(-0.85, 0.85),
        v = tz + rand(-0.83, 0.83),
        w = ty + rand(-0.12, 1.13);
      if (i === 1) {
        u *= 0.33;
        v *= 0.33;
        w += 0.8;
      }
      line(g, [tx * 0.83, ty - 0.36, tz * 0.83], [u, w, v], 0.053, trunk, M.bark, 5, 0.3);
      let col = pick([0x99bb8a, 0xdae791, 0xffc975, 0xbad98a, 0xe2f1b9, 0x89bea3]);
      for (let k = 0; k < (inner ? 5 : 3); k++) {
        let o = plane(
          g,
          u + rand(-0.41, 0.41),
          w + rand(0, 0.73),
          v + rand(-0.39, 0.39),
          rand(2.42, 3.62),
          rand(2.24, 3.34),
          col,
          M.leaf,
          rand(0, tau),
          rand(-1.43, 1.43),
        );
        o.rotateZ(rand(0, tau));
      }
    }
  }
  for (let j = 0; j < 7; j++) {
    let a = j * 2.4;
    line(g, [0, 0.37, 0], [0.42 * Math.cos(a), 0.014, 0.42 * Math.sin(a)], 0.062, trunk, M.bark, 7, 0.34);
  }
  blob(g, 0, 0.022, 0, 5.4, 5.6, 0.3);
  blob(g, 0, 0.035, 0, 1.6, 1.6);
  if (!inner) barrier(x, z, s * 0.46, s * 0.46, 4, false, 'pole');
  bake(g);
}
// Both directions share the same physical timing, including an all-red clearance interval.
const bulbs = [];
export function signalState(seconds, axis) {
  const t = (seconds + axis * 14) % 28;
  return t < 10.5 ? 2 : t < 12.1 ? 1 : 0;
}
export function showSignals(seconds) {
  for (let axis = 0; axis < 2; axis++) {
    const current = signalState(seconds, axis);
    for (let j = 0; j < 3; j++) bulbs[axis][j].color.setScalar(j === current ? 1.52 : 0.056);
  }
}
function streetFurniture() {
  for (let k = 0; k < 2; k++) bulbs.push([M.light.clone(), M.light.clone(), M.light.clone()]);
  showSignals(0);
  let g = group(scene);
  for (let s of [-1, 1]) {
    for (let k = -4; k <= 4; k++) {
      let z = k * 24 + 1,
        x = 6.41 * s;
      if (Math.abs(Math.abs(z) - 38) < 6) continue;
      line(g, [x, 0.14, z], [x, 8.55, z], 0.125, 0x645b50, M.wall, 9, 0.6);
      for (let y of [0.6, 1, 1.4, 1.8]) cyl(g, x, y, z, 0.14, 0.4, y === 1 || y === 1.8 ? black : 0xc18a2f);
      line(g, [x, 5.64, z], [x - 1.61 * s, 6.73, z], 0.06, black);
      box(g, x - 1.76 * s, 6.68, z, 0.82, 0.145, 0.36, black);
      box(g, x - 1.76 * s, 6.581, z, 0.63, 0.064, 0.31, 0xfff5be, M.light);
      lamps.push({ x: x - 1.76 * s, y: 6.49, z });
      box(g, x, 8.09, z, 1.75, 0.095, 0.1, black);
      for (let u of [-0.7, 0, 0.7]) {
        cyl(g, x + u, 8.24, z, 0.081, 0.24, 0x3f4234);
        for (let j = 0; j < 10; j++) {
          let f = (t) => 8.38 - Math.sin((PI * t) / 10) * (u === 0 ? 1.79 : 1.3);
          line(
            g,
            [x + u, f(j), z + j * 2.4],
            [x + u, f(j + 1), z + (j + 1) * 2.4],
            0.016,
            0x252326,
            M.base,
            4,
          );
        }
      }
      if (k % 2 === 0) sign(g, x, 3.42, z + 0.135, 0.79, 1.35, '17', 'SECTOR', '#165344');
      barrier(x, z, 0.28, 0.28, 8, false, 'pole');
    }
    for (let z of [-114, -38, 38, 114]) {
      for (let x of [-76, 0, 76]) {
        for (let axis = 0; axis < 2; axis++) {
          const px = x + (axis ? -6.46 : 6.42) * s,
            pz = z - 6.46 * s;
          let a = group(g, px, 0.14, pz, (s < 0 ? 0 : PI) + (axis * PI) / 2);
          cyl(a, 0, 2.24, 0, 0.08, 4.45, 0x4a4947);
          box(a, 0, 3.59, 0, 0.58, 1.54, 0.42, black);
          for (let j = 0; j < 3; j++) {
            cyl(
              a,
              0,
              4.07 - j * 0.468,
              0.22,
              0.186,
              0.07,
              [0xff3922, 0xffb730, 0x27f590][j],
              bulbs[axis][j],
            ).rotation.x = PI / 2;
            box(a, 0, 4.27 - j * 0.468, 0.34, 0.41, 0.045, 0.33, black);
          }
          barrier(px, pz, 0.28, 0.28, 5, false, 'pole');
        }
      }
    }
  }
  // Pavement details and small open drains beside the kerb.
  for (let side of [-1, 1])
    for (let k = 0; k < 6; k++) {
      let x = side * 5.71,
        z = -27 + 10 * k;
      box(g, x, 0.012, z, 0.35, 0.021, 0.876, 0x201e1c);
      for (let j = -4; j <= 4; j++) box(g, x, 0.031, z + 0.093 * j, 0.367, 0.018, 0.032, 0x67615a);
    }
  for (let z of [12, -12, -28]) {
    let h = (x) => 6.7 - 1.84 * Math.sin(((x + 9) / 18) * PI);
    for (let j = -9; j < 9; j++) {
      line(g, [j, h(j), z], [j + 1, h(j + 1), z], 0.012, black, M.base, 4);
      let color = pick([0xebb546, 0xda5b31, 0x148c7d, 0xc94426, 0xeee6c5]);
      for (let i of [0, 0.5])
        cyl(g, j + i, h(j + i) - 0.226, z, 0.201, 0.46, color, M.base, 3, 0.03).rotation.z = PI;
    }
  }
  // A leaf-strewn edge, modelled as one batch so it stays cheap to draw.
  for (let j = 0; j < 145; j++) {
    const a = j * 39.61,
      side = j % 2 === 1 ? 1 : -1,
      x = side * (5.629 + Math.cos(a) * 0.245),
      z = 28 * Math.sin(a * 1.185);
    let leaf = orb(
      g,
      x,
      0.037,
      z,
      0.059,
      0.013,
      0.133,
      [0xb37d32, 0x825529, 0xb8a354, 0x796632][j % 4],
      M.base,
      5,
    );
    leaf.rotation.y = a;
  }
  roadside(g, barrier);
  // A roadside chai cart with glass jars and a kettle
  let cart = group(g, 7.06, 0.14, 1.93, PI / 2);
  box(cart, 0, 0.82, 0, 2.45, 0.55, 1, 0x408985, M.patina);
  box(cart, 0, 1.14, 0, 2.62, 0.09, 1.1, 0xf3c686, M.wood);
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      ring(cart, 0.82 * s, 0.38, 0.55 * t, 0.34, 0.046, black).rotation.z = PI / 2;
      for (let a = 0; a < 6; a++)
        box(cart, 0.82 * s, 0.38, 0.55 * t, 0.022, 0.65, 0.026, silver).rotation.z = (a / 6) * PI;
      cyl(cart, 1.12 * s, 1.79, 0.43 * t, 0.037, 1.3, wood);
    }
  for (let x of [-0.46, -0.18, 0.1]) cyl(cart, x, 1.43, 0.12, 0.125, 0.47, 0xcc782e, M.shiny);
  orb(cart, 0.62, 1.39, 0.09, 0.53, 0.45, 0.45, silver, M.shiny);
  cyl(cart, 0.62, 1.64, 0.09, 0.15, 0.05, black);
  line(cart, [0.71, 1.32, 0.09], [1.05, 1.55, 0.11], 0.064, silver, M.shiny);
  box(cart, 0, 2.47, 0, 2.89, 0.14, 1.56, 0xb6381d);
  sign(cart, 0, 2.25, -0.6, 2.48, 0.48, 'मसाला चाय    ₹15', '', '#b43716', '#fff4be', PI);
  sign(cart, 0, 0.832, -0.58, 2.34, 0.469, 'ਚਾਹ   /   CHAI', '', '#22554d', '#ffe9b7', PI);
  barrier(7.06, 1.93, 1.11, 2.52, 2.5, true);
  for (let s of [-1, 1]) {
    for (let z of [-76, 0, 76]) {
      let x = s * 38;
      for (let j of [-1, 1]) {
        let b = group(g, x, 0, z + 31 * j, j > 0 ? 0 : PI);
        for (let a of [-1, 1]) cyl(b, a * 1.49, 1.6, 0, 0.045, 3.2, 0x7b8080);
        sign(
          b,
          0,
          2.81,
          0,
          3.64,
          1.02,
          z === 0 ? 'GULMOHAR NAGAR' : z < 0 ? 'NORTH MARKET' : 'SHANTI ENCLAVE',
          z === 0 ? 'ਗੁਲਮੋਹਰ ਨਗਰ    /    17' : z < 0 ? 'उत्तरी बाज़ार' : 'शांति एन्क्लेव',
          '#1b5648',
        );
      }
    }
  }
  bake(g);
  for (let i = 0; i < 8; i++) {
    let a = group(scene),
      part = group(a);
    orb(part, 0, 0, 0, 0.15, 0.13, 0.42, 0x443d38, M.base, 6);
    bake(part, false);
    let wings = [-1, 1].map((s) => {
      let b = group(a);
      orb(b, s * 0.19, 0, 0, 0.46, 0.055, 0.24, 0x3c3b39, M.base, 6);
      return bake(b, false);
    });
    birds.push({ a, wings });
  }
}
export function createCity() {
  M.tyre = M.ao.clone();
  M.tyre.opacity = 0.16;
  streets();
  for (let s of sites) business(s);
  for (let x of [-1, 1]) {
    tower(x * 16, x < 0 ? -25.65 : -24, 10, 10, 13.2, x === -1 ? 2 : 1);
    tower(x * 29, 0, 15.65, 54, 9.9, x === -1 ? 0 : 1);
    if (x === -1) {
      tower(-51, 14, 26, 25, 23.1, 3);
      tower(-51, -14, 26, 25, 13.2, 1);
    }
    for (let z of [-76, 76]) {
      for (let a of [-1, 1])
        for (let t of [-1, 1]) {
          let h = pick([9.9, 13.2, 19.8, 26.4, 33, 42.9]);
          tower(38 * x + 13.68 * a, z + t * 13.68, 25.4, 25.4, h, h >= 33 ? 3 : Math.floor(rand(0, 4)));
        }
    }
    for (let j = -6; j <= 6; j++)
      tower(99 * x, j * 20, 19, 19.96, pick([9.9, 19.8, 29.7, 39.6]), Math.floor(rand(0, 4)), 0.14, true);
    for (let j = -4; j <= 4; j++)
      tower(j * 20, 136 * x, 19.86, 18, pick([9.9, 13.2, 29.7, 42.9]), Math.floor(rand(0, 4)), 0.14, true);
    for (let j = -5; j <= 5; j++) {
      tower(128 * x, j * 26, 24, 25, rand(23, 83), pick([0, 1, 3]), 0.14, false);
      tower(j * 26, x * 161, 24, 22, rand(26, 86), pick([0, 3, 3]), 0.14, false);
    }
  }
  let park = group(scene);
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      plane(park, 52 + 6.6 * s, 0.156, 14 * t, 11.3, 25.3, 0x809753, M.wall, 0, -PI / 2, 2, 3);
      for (let k of [5, 16, 24]) tree(52 + 6.6 * s + rand(-2.1, 2.1), k * t, rand(1.05, 1.5));
      let b = group(park, 52 + 3 * s, 0.16, 6 * t, (s * PI) / 2);
      table(b, 0, 0, 2.9, 0.52, 0.58, wood);
      for (let y of [0.77, 1]) box(b, 0, y, 0.24, 2.91, 0.17, 0.07, wood);
      barrier(52 + 3 * s, 6 * t, 0.55, 2.9, 1, false);
    }
  cyl(park, 52, 0.414, 0, 2.62, 0.56, 0xcaa76c, M.wall, 32);
  cyl(park, 52, 0.71, 0, 2.42, 0.06, 0x4099af, M.glass, 32);
  cyl(park, 52, 1.34, 0, 0.36, 1.39, white);
  cyl(park, 52, 2.02, 0, 1.41, 0.32, 0xd6b997, M.base, 24);
  barrier(52, 0, 4.6, 4.6, 2.18);
  bake(park);
  for (let s of [-1, 1]) {
    for (let z of [-102, -82, -64, -52, -23, -7, 15, 28, 54, 68, 89, 101]) {
      tree(s * 6.87, z + (s === 1 ? -2 : 0), rand(0.88, 1.24));
      tree(s * 68.3, z, rand(0.88, 1.36));
    }
    for (let z of [-106, -46, -30, 30, 46, 106])
      for (let x of [22, 49, 62]) tree(s * x, z, rand(0.92, 1.32));
  }
  streetFurniture();
}
