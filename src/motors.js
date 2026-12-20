import {
  T,
  V,
  PI,
  tau,
  clamp,
  scene,
  group,
  mesh,
  plane,
  box,
  cyl,
  orb,
  line,
  ring,
  bake,
  blob,
  M,
  rand,
  pick,
  picture,
} from './engine.js';
import { floorAt } from './city.js';
const black = 0x17191c,
  rubber = 0x151418,
  iron = 0x3e4349,
  silver = 0xd0cebf,
  glass = 0x142738,
  white = 0xf7f4e9,
  yellow = 0xf7af0a,
  red = 0xe12f1d;
let plate, commercial;
function registration(number, business) {
  return picture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = business ? '#ffc243' : '#eeeeda';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#252728';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '41px bar,dm';
    ctx.fillText(number, 131, 32, 218);
    ctx.fillStyle = '#264782';
    ctx.fillRect(0, 0, 13, 64);
    ctx.fillStyle = '#fff';
    ctx.fillRect(3, 13, 7, 7);
  });
}
function wheel(root, x, y, z, r, w, bike, front, rich) {
  let hub = group(root, x, y, z),
    axle = group(hub),
    tire = group(axle, 0, 0, 0, PI / 2);
  let t = w * 0.47;
  ring(tire, 0, 0, 0, r - t, t, rubber, M.black, rich ? 30 : 16);
  if (!bike) cyl(tire, 0, 0, 0, r - 0.77 * t, w * 0.9, black, M.black, 20).rotation.x = PI / 2;
  if (bike) ring(tire, 0, 0, 0, r - t * 1.8, 0.023, silver, M.shiny).rotation.y = 0;
  cyl(tire, 0, 0, 0, 0.072, w + 0.034, iron, M.shiny).rotation.x = PI / 2;
  for (let s of [-1, 1]) {
    if (!bike && s * x < 0) continue;
    if (!bike) ring(tire, 0, 0, s * w * 0.46, r * 0.62, 0.015, silver, M.shiny);
    for (let k = 0; k < (rich ? 8 : 5); k++) {
      let b = group(tire, 0, 0, s * w * (bike ? 0.091 : 0.46));
      b.rotation.z = (k * tau) / (rich ? 8 : 5);
      box(
        b,
        0,
        (r - t * 1.7) * 0.51,
        0,
        bike ? 0.025 : 0.054,
        r - t * 1.76,
        0.023,
        silver,
        M.shiny,
      ).rotation.z = 0.119;
    }
    cyl(tire, 0, 0, s * w * 0.51, 0.047, 0.021, black, M.shiny).rotation.x = PI / 2;
  }
  bake(tire);
  return { hub, axle, r, front };
}
function shell(g, rows, c, m) {
  const vs = [],
    idx = [],
    uv = [];
  let pattern = [
    [-0.82, -1],
    [0.82, -1],
    [0.97, -0.94],
    [1, -0.81],
    [1, 0.78],
    [0.978, 0.94],
    [0.83, 1],
    [-0.83, 1],
    [-0.978, 0.94],
    [-1, 0.78],
    [-1, -0.81],
    [-0.97, -0.94],
  ];
  for (let j = 0; j < rows.length; j++) {
    let [y, w, f, r] = rows[j];
    for (let k = 0; k < pattern.length; k++) {
      let [a, b] = pattern[k],
        id = j * 12 + k,
        p = j * 12 + ((k + 1) % 12);
      vs.push(a * w, y, f + ((r - f) * (b + 1)) / 2);
      uv.push(k / 12, j / rows.length);
      if (j) idx.push(id - 12, id, p - 12, id, p, p - 12);
    }
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(g, geo, 0, 0, 0, c, m);
}
// Keep the shell, upholstery, and occupant separate so parked cars are empty.
function cabin(v, k, rich) {
  const trim = 0x282732,
    leather = 0x403739;
  box(k, 0, 1.003, 0.417, 1.767, 0.044, 2.961, black);
  box(k, 0, 1.04, -0.939, 1.72, 0.083, 0.403, trim, M.base, 0.04);
  box(k, 0, 1.5, 0.582, 1.45, 0.044, 2.073, 0x665b52);
  box(k, 0, 1.407, -0.619, 0.235, 0.071, 0.047, black);
  line(k, [0, 1.49, -0.534], [0, 1.413, -0.613], 0.014, black);
  for (let side of [-1, 1]) {
    for (let z of [0.141, 1.236]) {
      box(k, side * 0.418, 1.115, z, 0.599, 0.337, 0.176, leather, M.base, 0.073).rotation.x = 0.196;
      box(k, side * 0.418, 1.339, z + 0.039, 0.289, 0.209, 0.166, leather, M.base, 0.062);
      for (let offset of [-0.08, 0.08])
        cyl(k, side * 0.418 + offset, 1.263, z + 0.019, 0.012, 0.106, silver);
    }
    line(k, [side * 0.921, 0.961, 1.391], [side * 0.787, 1.5, 1.21], 0.043, black);
    box(k, side * 0.891, 1.006, 0.251, 0.042, 0.049, 2.59, black);
    // Taper panel gaps to the waist line and wheel arches.
    for (let z of [-0.915, 0.277, 1.433]) {
      line(k, [side * 0.943, 0.902, z], [side * 0.971, 0.759, z], 0.008, iron);
      line(k, [side * 0.971, 0.759, z], [side * 0.983, 0.551, z > 1 ? 0.963 : z], 0.009, iron);
      line(
        k,
        [side * 0.983, 0.551, z > 1 ? 0.963 : z],
        [side * 0.954, 0.391, z > 1 ? 0.946 : z],
        0.008,
        iron,
      );
    }
    if (rich) {
      line(k, [side * 0.961, 0.437, -0.867], [side * 0.961, 0.437, 0.949], 0.015, silver, M.shiny);
      line(k, [side * 0.186, 1.032, -1.267], [side * 0.615, 1.079, -1.215], 0.013, black);
    }
  }
  ring(k, 0.41, 1.119, -0.633, 0.163, 0.019, black).rotation.x = -0.446;
  box(k, 0.41, 1.103, -0.64, 0.273, 0.063, 0.061, black);
  const person = (v.driver = group(v.body, 0.414, 0, -0.124));
  const skin = 0x9c5e3e,
    shirt = v.moving ? 0x587b87 : 0xb46432;
  orb(person, 0, 1.106, 0, 0.492, 0.359, 0.322, shirt);
  cyl(person, 0, 1.262, 0.003, 0.073, 0.17, skin);
  orb(person, 0, 1.35, -0.034, 0.203, 0.26, 0.232, skin);
  orb(person, 0, 1.431, -0.013, 0.227, 0.157, 0.247, 0x221a19);
  orb(person, 0, 1.407, 0.051, 0.217, 0.169, 0.136, 0x221a19);
  orb(person, 0, 1.301, -0.13, 0.128, 0.041, 0.047, 0x33221e);
  for (let side of [-1, 1]) {
    orb(person, side * 0.045, 1.351, -0.144, 0.027, 0.012, 0.012, black);
    line(person, [side * 0.177, 1.172, 0], [side * 0.212, 1.065, -0.231], 0.061, shirt);
    line(person, [side * 0.212, 1.065, -0.231], [side * 0.139, 1.172, -0.518], 0.04, skin);
    orb(person, side * 0.137, 1.176, -0.515, 0.086, 0.101, 0.095, skin);
  }
  bake(person);
  if (!M.windshield) {
    M.windshield = M.pane.clone();
    M.windshield.reflectivity = 0.29;
    M.windshield.opacity = 0.395;
    M.windshield.side = T.FrontSide;
  }
}
function signals(v) {
  const a = (v.stopLamps = group(v.body));
  if (!M.brake) {
    M.brake = M.light.clone();
    M.brake.color.setRGB(4.65, 1.32, 1.11);
  }
  if (v.bike) box(a, 0, 0.814, 0.981, 0.192, 0.086, 0.018, 0xff3821, M.brake);
  else if (v.type === 'car') {
    for (let side of [-1, 1]) box(a, side * 0.724, 0.809, 2.142, 0.353, 0.08, 0.018, 0xff3726, M.brake);
    box(a, 0, 1.509, 1.797, 0.705, 0.038, 0.018, 0xff281b, M.brake);
  } else
    for (let side of [-1, 1]) box(a, side * 0.488, 0.743, 1.246, 0.131, 0.093, 0.021, 0xff421b, M.brake);
  bake(a, false, false);
  a.visible = false;
}
function suv(v, c, rich) {
  let b = v.body,
    k = group(b);
  cabin(v, k, rich);
  shell(
    k,
    [
      [0.27, 0.81, -1.99, 1.98],
      [0.33, 0.92, -2.098, 2.06],
      [0.53, 0.98, -2.14, 2.11],
      [0.76, 0.967, -2.112, 2.08],
      [0.91, 0.934, -1.99, 2.04],
      [0.99, 0.891, -1.36, 2],
      [1.015, 0.01, -0.25, 0.25],
    ],
    c,
    M.shiny,
  );
  shell(
    k,
    [
      [0.91, 0.916, -1.38, 2.01],
      [1.026, 0.91, -1.25, 1.98],
      [1.51, 0.785, -0.607, 1.67],
      [1.56, 0.775, -0.56, 1.59],
    ],
    0x526875,
    M.windshield,
  );
  shell(
    k,
    [
      [1.497, 0.794, -0.656, 1.72],
      [1.558, 0.804, -0.646, 1.74],
      [1.612, 0.739, -0.518, 1.63],
      [1.643, 0.39, -0.14, 1.31],
      [1.649, 0.001, 0.2, 0.25],
    ],
    c,
    M.shiny,
  );
  for (let s of [-1, 1]) {
    box(k, 0.91 * s, 0.351, 0, 0.136, 0.152, 2.84, black);
    line(k, [0.927 * s, 0.924, -1.33], [0.757 * s, 1.557, -0.576], 0.054, c, M.shiny);
    line(k, [s * 0.923, 0.947, 0.277], [s * 0.79, 1.533, 0.312], 0.064, black);
    line(k, [s * 0.92, 0.943, 1.784], [s * 0.769, 1.542, 1.493], 0.114, c, M.shiny);
    line(k, [0.93 * s, 0.935, -1.322], [0.93 * s, 0.935, 1.76], 0.02, silver, M.shiny);
    line(k, [0.648 * s, 1.64, -0.37], [0.648 * s, 1.64, 1.61], 0.035, iron, M.shiny);
    for (let z of [0.023, 1.31]) box(k, s * 0.975, 0.826, z, 0.039, 0.046, 0.224, silver, M.shiny);
    box(k, s * 0.972, 1.042, -0.94, 0.26, 0.062, 0.098, black);
    box(k, s * 1.072, 1.111, -0.931, 0.21, 0.135, 0.255, c, M.shiny, 0.048);
    box(k, s * 1.073, 1.11, -0.792, 0.178, 0.106, 0.038, glass, M.glass);
    for (let z of [-1.366, 1.368]) {
      if (rich)
        for (let j = 0; j < 10; j++) {
          let a = (PI * j) / 10;
          line(
            k,
            [s * 0.982, 0.365 + 0.389 * Math.sin(a), z + 0.389 * Math.cos(a)],
            [s * 0.982, 0.365 + 0.389 * Math.sin(a + 0.31416), z + 0.389 * Math.cos(a + 0.31416)],
            0.048,
            black,
          );
        }
      v.wheels.push(wheel(v.root, s * 0.942, 0.363, z, 0.363, 0.219, false, z < 0, rich));
    }
    box(k, s * 0.692, 0.789, -2.109, 0.39, 0.192, 0.092, black, M.black, 0.039);
    box(k, s * 0.699, 0.812, -2.156, 0.363, 0.097, 0.035, 0xffefc3, M.light, 0.015);
    box(k, s * 0.727, 0.765, 2.074, 0.405, 0.212, 0.098, 0x98201c, M.shiny, 0.044);
    box(k, s * 0.724, 0.809, 2.127, 0.352, 0.073, 0.021, 0xa31d14, M.light);
    box(k, s * 0.733, 0.706, 2.126, 0.279, 0.033, 0.026, 0xffae43, M.light);
    box(k, s * 0.665, 0.396, -2.132, 0.28, 0.083, 0.09, black);
    box(k, s * 0.691, 0.4, -2.18, 0.18, 0.051, 0.022, white, M.light);
    box(k, s * 0.619, 0.296, 2.055, 0.218, 0.098, 0.152, black, M.shiny, 0.032);
  }
  box(k, 0, 0.665, -2.138, 0.964, 0.423, 0.064, black);
  for (let a = -3; a <= 3; a++) box(k, a * 0.133, 0.666, -2.183, 0.036, 0.363, 0.045, silver, M.shiny);
  box(k, 0, 0.304, -2.092, 1.796, 0.116, 0.145, black);
  box(k, 0, 0.365, 2.049, 1.797, 0.19, 0.128, black);
  box(k, 0, 0.813, 2.109, 0.991, 0.043, 0.036, silver, M.shiny);
  box(k, 0, 1.182, 1.931, 0.89, 0.026, 0.035, black).rotation.x = 0.03;
  box(k, 0, 1.509, 1.764, 0.71, 0.035, 0.057, 0x78130d, M.light);
  for (let s of [-1, 1]) {
    plane(k, 0, s > 0 ? 0.598 : 0.484, s > 0 ? 2.126 : -2.213, 0.56, 0.143, white, plate, s > 0 ? 0 : PI);
  }
  bake(k);
}
function motorcycle(v, c) {
  let k = group(v.body);
  v.wheels.push(
    wheel(v.root, 0, 0.331, -0.782, 0.331, 0.143, true, true, true),
    wheel(v.root, 0, 0.335, 0.711, 0.335, 0.188, true, false, true),
  );
  for (let s of [-1, 1]) {
    for (let a of [
      [0, 0.651, -0.419],
      [0, 0.7, 0.499],
      [0, 0.291, 0.18],
    ])
      line(k, [s * 0.09, 0.3, 0.141], [s * 0.08, a[1], a[2]], 0.039, iron, M.shiny);
    line(k, [s * 0.093, 0.33, -0.79], [s * 0.089, 1.063, -0.555], 0.028, silver, M.shiny);
    line(k, [s * 0.115, 0.334, 0.711], [s * 0.089, 0.722, 0.476], 0.033, silver, M.shiny);
    line(k, [s * 0.112, 0.335, 0.713], [s * 0.122, 0.346, 0.011], 0.036, iron);
    line(k, [0, 1.04, -0.526], [s * 0.34, 1.158, -0.462], 0.026, silver, M.shiny);
    line(k, [s * 0.251, 1.157, -0.463], [s * 0.424, 1.157, -0.425], 0.033, black);
    line(k, [s * 0.261, 1.156, -0.456], [s * 0.399, 1.356, -0.506], 0.012, black);
    orb(k, s * 0.406, 1.369, -0.511, 0.155, 0.114, 0.061, black);
    orb(k, s * 0.409, 1.374, -0.491, 0.137, 0.087, 0.021, silver, M.glass);
    cyl(k, s * 0.191, 0.395, -0.1, 0.12, 0.027, iron, M.shiny).rotation.z = PI / 2;
    box(k, s * 0.22, 0.354, 0.104, 0.195, 0.05, 0.054, black);
    for (let z of [-0.76, 0.958])
      orb(k, s * 0.197, z < 0 ? 0.917 : 0.759, z, 0.071, 0.092, 0.092, 0xff8713, M.light);
  }
  box(k, 0, 0.483, -0.066, 0.374, 0.344, 0.442, black, M.black, 0.073);
  for (let j = 0; j < 6; j++) box(k, 0, 0.478 + j * 0.035, -0.198, 0.393, 0.016, 0.211, silver, M.shiny);
  orb(k, 0, 0.811, -0.218, 0.471, 0.417, 0.671, c, M.shiny, 18).rotation.x = 0.156;
  cyl(k, 0, 1.015, -0.221, 0.062, 0.019, silver, M.shiny);
  box(k, 0, 0.777, 0.334, 0.342, 0.139, 0.864, 0x282225, M.black, 0.068).rotation.x = -0.074;
  box(k, 0, 0.723, 0.552, 0.343, 0.124, 0.706, c, M.shiny, 0.058).rotation.x = -0.137;
  line(k, [0.211, 0.311, 0.138], [0.265, 0.43, 0.906], 0.074, silver, M.shiny);
  line(k, [0.263, 0.419, 0.896], [0.27, 0.433, 0.92], 0.054, black);
  cyl(k, 0, 0.998, -0.728, 0.157, 0.192, black, M.shiny, 18).rotation.x = PI / 2;
  cyl(k, 0, 0.998, -0.83, 0.133, 0.031, 0xfff3cf, M.light, 20).rotation.x = PI / 2;
  box(k, 0, 0.816, 0.926, 0.204, 0.103, 0.103, red, M.light);
  plane(k, 0, 0.661, 0.966, 0.342, 0.096, white, plate);
  for (let j = 0; j < 8; j++) {
    let a = 0.24 + j * 0.32;
    box(
      k,
      0,
      0.33 + Math.sin(a) * 0.391,
      -0.782 + Math.cos(a) * 0.391,
      0.184,
      0.039,
      0.14,
      c,
      M.shiny,
    ).rotation.x = -a + PI / 2;
  }
  bake(k);
}
function auto(v) {
  let g = group(v.body),
    c = 0x107849;
  v.wheels.push(wheel(v.root, 0, 0.27, -0.9, 0.27, 0.16, true, true, false));
  for (let s of [-1, 1]) {
    v.wheels.push(wheel(v.root, s * 0.597, 0.28, 0.789, 0.28, 0.17, false, false, false));
    line(g, [s * 0.624, 0.45, 0.998], [s * 0.624, 1.794, 0.998], 0.049, black);
    line(g, [s * 0.619, 1.01, -1.219], [s * 0.572, 1.816, -0.891], 0.051, yellow);
    box(g, s * 0.642, 0.617, 0.511, 0.065, 0.488, 0.94, c);
    box(g, s * 0.662, 1.257, 0.883, 0.075, 1.024, 0.56, yellow);
    box(g, s * 0.477, 0.737, -1.302, 0.208, 0.158, 0.05, white, M.light);
    box(g, s * 0.465, 0.77, 1.233, 0.137, 0.27, 0.074, red, M.light);
  }
  box(g, 0, 0.447, 0, 1.27, 0.238, 2.3, c, M.base, 0.071);
  box(g, 0, 0.731, 0.732, 1.292, 0.609, 0.855, c);
  box(g, 0, 1.327, 1.117, 1.319, 0.967, 0.216, yellow, M.base, 0.078);
  box(g, 0, 1.394, 1.222, 0.98, 0.467, 0.046, glass, M.glass, 0.021);
  box(g, 0, 1.876, 0.068, 1.494, 0.268, 2.457, yellow, M.base, 0.123);
  box(g, 0, 1.33, -1.087, 1.179, 0.853, 0.024, glass, M.pane).rotation.x = 0.394;
  // Open cab, driver, mirrors and windscreen wiper.
  const cloth = 0xb79b72,
    skin = 0x804327;
  box(g, 0, 0.666, -0.252, 0.66, 0.224, 0.422, black, M.base, 0.048);
  box(g, 0, 0.891, -0.04, 0.63, 0.36, 0.09, black, M.base, 0.04);
  orb(g, 0, 1.033, -0.284, 0.455, 0.64, 0.299, cloth).rotation.x = -0.129;
  cyl(g, 0, 1.33, -0.32, 0.072, 0.17, skin);
  orb(g, 0, 1.465, -0.351, 0.21, 0.28, 0.22, skin);
  orb(g, 0, 1.534, -0.329, 0.229, 0.182, 0.245, 0x1b1514);
  orb(g, 0, 1.421, -0.441, 0.13, 0.038, 0.052, 0x241513);
  line(g, [0, 0.571, -0.812], [0, 1.036, -0.717], 0.052, iron);
  line(g, [-0.331, 1.03, -0.717], [0.331, 1.03, -0.717], 0.033, black);
  line(g, [0, 1.074, -1.228], [0.41, 1.33, -1.129], 0.012, black);
  line(g, [0.231, 1.145, -1.202], [0.468, 1.441, -1.083], 0.012, black);
  for (let side of [-1, 1]) {
    const t = side;
    line(g, [0.139 * t, 1.232, -0.312], [0.23 * t, 1.023, -0.435], 0.079, cloth);
    line(g, [0.23 * t, 1.023, -0.435], [0.275 * t, 1.033, -0.701], 0.05, skin);
    orb(g, 0.275 * t, 1.033, -0.71, 0.101, 0.107, 0.123, skin);
    line(g, [0.114 * t, 0.788, -0.318], [0.154 * t, 0.76, -0.69], 0.09, 0x534236);
    line(g, [0.144 * t, 0.76, -0.69], [0.144 * t, 0.49, -0.703], 0.064, 0x534236);
    line(g, [0.61 * t, 1.155, -1.134], [0.821 * t, 1.341, -1.112], 0.016, iron);
    orb(g, 0.824 * t, 1.351, -1.124, 0.15, 0.201, 0.071, black);
    orb(g, 0.824 * t, 1.351, -1.103, 0.13, 0.184, 0.052, silver, M.glass);
    line(g, [0.67 * t, 1.757, -1.029], [0.67 * t, 1.757, 1.192], 0.03, black);
    line(g, [0.67 * t, 0.837, 0.05], [0.67 * t, 0.837, 1.192], 0.026, silver, M.shiny);
    box(g, t * 0.483, 0.92, -1.288, 0.141, 0.056, 0.048, 0xf18e23, M.light);
    orb(g, t * 0.045, 1.476, -0.451, 0.032, 0.016, 0.021, black);
  }
  box(g, 0, 0.844, -1.118, 1.322, 0.52, 0.353, c, M.base, 0.109);
  box(g, 0, 0.974, -0.931, 1.13, 0.14, 0.117, black);
  for (let j = 0; j < 3; j++) box(g, 0, 0.819 + 0.05 * j, 1.176, 0.711, 0.023, 0.024, black);
  for (let s of [-1, 1])
    plane(g, 0, 0.601, s > 0 ? 1.232 : -1.311, 0.578, 0.147, white, commercial, s > 0 ? 0 : PI);
  bake(g);
}
export const vehicles = [],
  traffic = [];
export function motor(type, x, z, yaw, c, moving = false) {
  let id = vehicles.length + traffic.length;
  const reg = 1000 + ((27 + id * 1727) % 9000);
  if (type === 'auto') commercial = registration('PB 11 ' + reg, true);
  else plate = registration('PB 65 AK ' + reg, false);
  let bike = type === 'bike',
    car = type === 'car',
    root = group(scene, x, floorAt(x, z), z, -yaw);
  let v = {
    type,
    bike,
    x,
    z,
    yaw,
    root,
    body: group(root),
    wheels: [],
    speed: 0,
    steer: 0,
    roll: 0,
    pitch: 0,
    heave: 0,
    vy: 0,
    fuel: 100,
    condition: 100,
    moving,
    r: bike ? 0.317 : car ? 0.97 : 0.665,
    length: bike ? 0.747 : car ? 1.286 : 0.72,
    paint: c,
  };
  if (bike) motorcycle(v, c);
  else if (car) suv(v, c, !moving);
  else auto(v);
  signals(v);
  let shadow = group(root, 0, 0.024, 0);
  blob(shadow, 0, 0, 0, bike ? 1.38 : car ? 3.35 : 2.63, bike ? 3.48 : car ? 6.6 : 4.54);
  for (let { hub } of v.wheels) blob(shadow, hub.position.x, 0.003, hub.position.z, 0.673, 1.011);
  bake(shadow, false, false);
  if (moving) traffic.push(v);
  else vehicles.push(v);
  return v;
}
export function syncVehicle(v, dt) {
  v.root.position.set(v.x, Math.max(0, v.heave) + floorAt(v.x, v.z), v.z);
  v.root.rotation.y = -v.yaw;
  v.body.rotation.set(v.pitch, 0, v.roll);
  for (let w of v.wheels) {
    w.hub.rotation.y = w.front ? -v.steer : 0;
    w.axle.rotation.x -= (v.speed * dt) / w.r;
  }
}
export function createMotors() {
  motor('bike', -4.99, 20.91, 0.074, 0xb11f14);
  motor('car', 4.78, 16.93, -0.028, 0x1e627a);
  motor('car', -4.78, -18.75, 0, 0xe8e2d7);
  motor('bike', 4.66, -8.55, PI, 0x274d83);
  motor('car', -46, 33.41, PI / 2, 0xb63b20);
  motor('bike', -4.24, 60, PI, 0x2a3829);
  motor('car', 44, -42.56, -PI / 2, 0x414546);
  let colors = [0xe6e1d3, 0xb33222, 0x226778, 0x484b56, 0xf3cc62];
  for (let [i, [x1, z1, x2, z2, n]] of [
    [-78.42, -40.42, 2.42, 40.42, 5],
    [-2.42, -116.42, 78.42, 40.42, 6],
    [-2.42, 35.58, 78.42, 116.42, 4],
    [-78.42, -116.42, -73.58 + 76, 116.42, 4],
  ].entries()) {
    let loop = new T.CurvePath(),
      r = 5.96;
    let corners = [
      [x1, z1],
      [x2, z1],
      [x2, z2],
      [x1, z2],
    ].map(([x, z]) => V(x, 0, z));
    for (let j = 0; j < 4; j++) {
      let a = corners[j],
        b = corners[(j + 1) % 4],
        c = corners[(j + 2) % 4];
      let d = b.clone().sub(a).normalize().multiplyScalar(r),
        e = c.clone().sub(b).normalize().multiplyScalar(r);
      loop.add(new T.LineCurve3(a.clone().add(d), b.clone().sub(d)));
      loop.add(new T.QuadraticBezierCurve3(b.clone().sub(d), b, b.clone().add(e)));
    }
    for (let k = 0; k < n; k++) {
      let v = motor(
        (k + i) % 3 === 0 || (i === 0 && k === 1) ? 'auto' : 'car',
        0,
        0,
        0,
        pick(colors),
        true,
      );
      v.loop = loop;
      v.pathLength = loop.getLength();
      v.along = ((k + 0.36) / n) * v.pathLength;
      v.cruise = rand(4.9, 8.6);
      if (i === 0 && k === 1) {
        v.along = 117.3;
        v.cruise = 6.3;
      }
      if (i === 1 && k === 4) v.along = v.pathLength - 49;
      driveRoute(v, 0);
    }
  }
}
export function driveRoute(v, dt) {
  v.along = (v.along + dt * v.speed) % v.pathLength;
  let p = v.loop.getPoint(v.along / v.pathLength),
    q = v.loop.getPoint(((v.along + 0.61) % v.pathLength) / v.pathLength);
  v.x = p.x;
  v.z = p.z;
  v.yaw = Math.atan2(q.x - p.x, p.z - q.z);
  syncVehicle(v, dt);
}
