import { portrait } from './portrait.js';
import {
  T,
  V,
  PI,
  tau,
  clamp,
  scene,
  group,
  mesh,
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
} from './engine.js';
const hair = 0x1c1615,
  ink = 0x1b1b1e,
  white = 0xf7ede0;
export const shirts = [0xce7935, 0x1d686c, 0x832122, 0xe9d7bb, 0x202739];
// Variable elliptical cross-sections for clothing and anatomy. Profile = height, width, depth, forward offset.
export function form(g, rows, c, m, n = 14, wrinkle = 0) {
  const soft = m === M.shirt || m === M.denim;
  const upper = rows.length > 12 && m === M.shirt;
  if (soft && n > 18) {
    // Spline the garment contour and give folds continuous normals.
    let pts = rows;
    rows = [];
    const sample = (i, k) => pts[clamp(i, 0, pts.length - 1)][k] ?? (k === 4 ? 1 : 0);
    for (let j = 0; j < pts.length - 1; j++)
      for (let sub = 0; sub < 3; sub++) {
        const t = sub / 3;
        rows.push(
          Array.from({ length: 5 }, (_, k) => {
            const a = sample(j - 1, k),
              b = sample(j, k),
              d = sample(j + 1, k),
              e = sample(j + 2, k);
            if (k === 0 || k > 2) return b + t * (d - b);
            return Math.max(
              0.001,
              b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (-a + 3 * b - 3 * d + e))),
            );
          }),
        );
      }
    rows.push(pts[pts.length - 1]);
  }
  let pos = [],
    uv = [],
    idx = [],
    col = [];
  for (let j = 0; j < rows.length; j++) {
    const [y, w, d, z = 0, k = 1] = rows[j];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * tau;
      const u = (y - rows[0][0]) / (rows.at(-1)[0] - rows[0][0]);
      const folding = soft
        ? 0.54 * Math.sin(7 * a + u * 4) +
          0.47 * Math.cos(5 * a - u * 8) +
          0.4 * Math.sin(9 * a + u * 5.1) +
          (upper ? 0.42 : 1) *
            Math.sin(13 * u * PI + 2 * Math.sin(3 * a)) *
            (0.5 + 0.5 * Math.sin(4 * a + u * 11))
        : 0.54 * Math.sin(7 * a + j * 1.37) + 0.39 * Math.cos(5 * a - j * 2);
      const f = 1 + wrinkle * folding;
      pos.push(
        w * 0.5 * f * Math.sin(a),
        y +
          0.08 * wrinkle * Math.sin(3 * a + (soft ? u * 5 : j)) +
          (upper ? 0.008 * Math.cos(2 * a) * (1 - u) : 0),
        z + d * 0.5 * f * Math.cos(a),
      );
      if (soft) uv.push(0.5 + (2 * i) / n, u);
      else uv.push(i / n, j / (rows.length - 1));
      col.push(k, k, k);
      let p = j * (n + 1) + i;
      if (i < n && j > 0) idx.push(p - n - 1, p - n, p, p - n, p + 1, p);
    }
  }
  let geo = new T.BufferGeometry();
  for (let [key, a, s] of [
    ['position', pos, 3],
    ['color', col, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(a, s));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  let no = geo.attributes.normal;
  for (let j = 0; j < rows.length; j++) {
    let a = j * (n + 1),
      b = a + n;
    let v = V().fromBufferAttribute(no, a).add(V().fromBufferAttribute(no, b)).normalize();
    no.setXYZ(a, v.x, v.y, v.z);
    no.setXYZ(b, v.x, v.y, v.z);
  }
  return mesh(g, geo, 0, 0, 0, c, m);
}
export function person({ hero = false, i = 0, style = 0, cut = 0, female = false, turban = false } = {}) {
  const skin = hero ? 0xad6944 : pick([0xa06542, 0xaf7050, 0x824726, 0xc58a5b, 0x935033]),
    shirt = hero
      ? shirts[style]
      : pick([0xe67b45, 0x647c77, 0x8a263e, 0xf2ecde, 0x345882, 0x405b45, 0x9262a4, 0xc49150]),
    denim = hero ? 0xd3dcf8 : pick([0x233648, 0x3c3531, 0x292b32, 0x75594c]),
    shoe = hero ? 0xe5dcc9 : pick([ink, 0x583a2b, white]);
  const root = group(scene),
    hips = group(root, 0, 0.935, 0),
    chest = group(hips),
    torso = group(chest),
    head = group(chest, 0, 0.641, -0.022),
    limbs = [],
    n = hero ? 36 : 14,
    fabric = M.shirt,
    legs = hero ? M.denim : M.base;
  if (!hero) root.scale.setScalar(rand(0.915, 1.044) * (female ? 0.95 : 1));
  form(
    torso,
    [
      [-0.103, 0.01, 0.01, 0, 0.5],
      [-0.087, 0.447, 0.327, 0, 0.76],
      [-0.066, 0.448, 0.316],
      [-0.012, 0.43, 0.317, 0, 0.84],
      [0.039, 0.395, 0.269, 0, 0.97],
      [0.072, 0.376, 0.256, 0, 0.75],
      [0.128, 0.4, 0.268],
      [0.176, 0.377, 0.251],
      [0.269, 0.406, 0.258, -0.009],
      [0.338, 0.469, 0.286, -0.012],
      [0.413, 0.482, 0.274, -0.006],
      [0.474, 0.487, 0.251],
      [0.516, 0.433, 0.225, 0.005],
      [0.534, 0.224, 0.19],
      [0.541, 0.001, 0.001],
    ],
    shirt,
    fabric,
    n,
    hero ? 0.054 : 0.022,
  );
  form(
    torso,
    [
      [0.5, 0.195, 0.195],
      [0.59, 0.142, 0.144, -0.01, 0.7],
      [0.692, 0.145, 0.145, -0.037],
    ],
    skin,
    M.base,
  );
  form(
    torso,
    [
      [0.488, 0.264, 0.24, 0, 0.6],
      [0.535, 0.218, 0.229],
      [0.553, 0.218, 0.217],
      [0.554, 0.15, 0.157],
    ],
    shirt,
    fabric,
    n,
  );
  if (hero) {
    for (let s of [-1, 1]) {
      line(torso, [0, 0.418, 0.137], [0.185 * s, 0.432, 0.083], 0.0022, 0x694322);
      for (let k = 0; k < 14; k++) {
        const t = k / 14,
          x = 0.192 * s * t;
        box(
          torso,
          x,
          0.424 + 0.014 * t,
          0.137 * Math.sqrt(1 - 0.59 * t * t),
          0.008,
          0.002,
          0.003,
          0xf0bb7c,
        );
      }
      // Tailored collar tabs and fabric piping.
      let flap = box(torso, s * 0.077, 0.506, -0.101, 0.117, 0.092, 0.016, shirt, fabric, 0.006);
      flap.rotation.z = s * 0.64;
      flap.rotation.y = -s * 0.45;
      line(torso, [0.153 * s, 0.004, 0.079], [0.197 * s, 0.326, 0.081], 0.0031, 0x875526);
      box(torso, s * 0.118, 0.35, -0.137, 0.111, 0.111, 0.014, shirt, fabric, 0.006).rotation.y = -s * 0.32;
      box(torso, s * 0.117, 0.397, -0.148, 0.112, 0.023, 0.015, shirt, fabric, 0.004).rotation.y =
        -s * 0.32;
      orb(torso, s * 0.111, 0.387, -0.16, 0.009, 0.01, 0.007, 0x683619);
    }
    for (let j = 0; j < 5; j++) orb(torso, 0, 0.039 + j * 0.093, -0.146, 0.015, 0.015, 0.012, ink);
    // Leather cross-body satchel, brass zip, strap and stitching
    let b = group(torso, 0.079, 0.226, 0.129, 0.15);
    b.rotation.z = -0.22;
    box(b, 0, 0, 0.013, 0.278, 0.205, 0.105, 0x906c58, M.leather, 0.041);
    box(b, 0.012, -0.018, 0.057, 0.222, 0.127, 0.058, 0xbd9a86, M.leather, 0.024);
    box(b, 0.013, 0.012, 0.089, 0.212, 0.01, 0.007, 0xcd9f5b);
    box(b, -0.074, -0.006, 0.096, 0.012, 0.036, 0.006, 0xeac078);
    box(b, 0.02, -0.044, 0.09, 0.07, 0.027, 0.007, 0x291d18);
    for (let n = 0; n < 15; n++) {
      box(b, -0.084 + 0.013 * n, -0.065, 0.087, 0.008, 0.0029, 0.003, 0xc19a6b);
      box(b, -0.089 + 0.013 * n, 0.028, 0.088, 0.008, 0.0029, 0.003, 0x9a7b55);
    }
    for (let s of [-1, 1]) orb(b, 0.105 * s, 0.062, 0.054, 0.013, 0.013, 0.009, 0xc49561, M.shiny, 6);

    for (let s of [-1, 1]) {
      line(torso, [-0.157, 0.53, 0.071], [-0.034 + s * 0.013, 0.274, 0.185], 0.021, 0x865f47, M.leather);
      let strap = [
        [-0.15, 0.53, -0.06],
        [-0.124, 0.468, -0.107],
        [-0.067, 0.382, -0.153],
        [0, 0.279, -0.15],
        [0.067, 0.195, -0.138],
        [0.135, 0.111, -0.107],
        [0.172, 0.076, -0.074],
        [0.197, 0.058, -0.018],
      ];
      for (let i = 1; i < strap.length; i++) {
        let a = strap[i - 1],
          b = strap[i];
        line(
          torso,
          [a[0] + s * 0.011, a[1], a[2]],
          [b[0] + s * 0.011, b[1], b[2]],
          0.021,
          0x7f5841,
          M.leather,
          9,
        );
      }
    }
    for (let side of [-1, 1]) {
      line(
        torso,
        [-0.157 + 0.018 * side, 0.521, 0.087],
        [-0.03 + 0.018 * side, 0.284, 0.198],
        0.0019,
        0xb58756,
      );
      line(
        torso,
        [-0.055 + 0.027 * side, 0.369, 0.163],
        [-0.101 + 0.027 * side, 0.389, 0.164],
        0.0048,
        0x9d815a,
        M.shiny,
      );
    }
    box(torso, -0.151, 0.529, 0, 0.062, 0.037, 0.196, 0x372720, M.base, 0.014);
    line(torso, [0.164, 0.156, 0.17], [0.186, 0.035, 0.02], 0.025, 0x362117);
  }
  if (female) {
    form(
      torso,
      [
        [-0.31, 0.468, 0.32],
        [-0.08, 0.421, 0.289],
        [0.18, 0.396, 0.266],
      ],
      shirt,
      M.base,
    );
    for (let s of [-1, 1]) line(torso, [s * 0.14, 0.519, 0.02], [s * 0.116, 0.091, 0.173], 0.046, 0xf4b099);
  }
  bake(torso);
  portrait(head, female ? 3 : hero ? (cut === 1 ? 1 : 0) : i % 3, hero, skin);
  orb(head, 0, 0.124, 0.034, 0.188, 0.202, 0.171, 0xfff3ea, M.hair, n);
  orb(head, 0, 0.174, -0.011, 0.195, 0.116, 0.215, 0xfff1e3, M.hair, n);
  if (female) orb(head, 0, 0.002, 0.113, 0.238, 0.47, 0.137, 0xe0d6d9, M.hair);
  if (turban || cut === 2) {
    let fabricColor = hero ? 0x1f313c : pick([0x802343, 0xe58124, 0x162946, 0xa42428]);
    for (let a = 0; a < 4; a++)
      orb(
        head,
        0,
        0.19 + a * 0.021,
        0.009,
        0.27 - 0.01 * a,
        0.133,
        0.3 - 0.013 * a,
        fabricColor,
        M.base,
        14,
      ).rotation.z = a % 2 === 0 ? 0.26 : -0.26;
  } else if (cut === 0) {
    orb(head, 0, 0.209, -0.045, 0.206, 0.1, 0.178, 0xfff0df, M.hair, n).rotation.z = 0.19;
    if (hero)
      for (let j = 0; j < 68; j++) {
        let a = rand(0, tau),
          r = Math.sqrt(rand(0, 0.0099)),
          z = Math.sin(a) * r - 0.015;
        orb(
          head,
          r * Math.cos(a),
          0.221 - r * 0.33 - z * 0.19,
          z,
          0.035,
          rand(0.032, 0.064),
          0.071,
          pick([0xc6b4a3, 0xf2f1e2, 0xb6a799]),
          M.hair,
          6,
        ).rotation.x = -0.25;
      }
  }
  // Tapered hairline follows the nape, then changes direction at the temples.
  if (hero && cut !== 2) {
    for (let j = 0; j < 158; j++) {
      let a = (j * 2.39996) % tau,
        x = Math.sin(a),
        z = Math.cos(a),
        t = 0.5 + 0.5 * Math.sin(j * 314.67);
      let y = 0.123 - 0.071 * z + 0.014 * t;
      if (z < -0.12) continue;
      const x1 = 0.102 * x,
        z1 = 0.11 * z + 0.007;
      line(
        head,
        [x1 * 0.947, y - 0.024 - t * 0.014, z1 * 0.952],
        [x1, y + 0.037, z1],
        0.0039,
        0x241913,
        M.base,
        4,
        0.31,
      );
    }
  }
  bake(head);
  const hipPart = group(hips);
  orb(hipPart, 0, -0.055, 0.006, 0.354, 0.24, 0.247, denim, legs);
  bake(hipPart);
  for (let s of [-1, 1]) {
    let thigh = group(hips, 0.101 * s, -0.006, 0),
      calf = group(thigh, 0, -0.447, 0),
      foot = group(calf, 0, -0.447, 0);
    let a = group(thigh),
      b = group(calf);
    form(
      a,
      [
        [-0.489, 0.08, 0.092, 0, 0.69],
        [-0.46, 0.139, 0.143],
        [-0.396, 0.144, 0.148, 0, 0.76],
        [-0.31, 0.15, 0.167],
        [-0.202, 0.174, 0.195],
        [-0.13, 0.174, 0.203],
        [0, 0.159, 0.201, 0.012, 0.79],
        [0.039, 0.072, 0.098],
      ],
      denim,
      legs,
      n,
      0.033,
    );
    form(
      b,
      [
        [-0.461, 0.098, 0.107],
        [-0.438, 0.127, 0.146],
        [-0.394, 0.12, 0.131, 0, 0.71],
        [-0.367, 0.125, 0.136],
        [-0.261, 0.123, 0.138, 0.011],
        [-0.167, 0.14, 0.161, 0.018],
        [-0.061, 0.132, 0.146, 0, 0.81],
        [0.004, 0.145, 0.153],
        [0.045, 0.099, 0.106],
      ],
      denim,
      legs,
      n,
      0.042,
    );
    if (hero) {
      box(a, 0, -0.124, 0.093, 0.119, 0.117, 0.016, 0x9cacc9, M.denim).rotation.x = -0.12;
      for (let t of [-1, 1]) {
        line(a, [0.055 * t, -0.158, 0.11], [0, -0.18, 0.11], 0.0022, 0xb8955d);
        line(a, [0.05 * t, -0.072, 0.113], [0.055 * t, -0.158, 0.11], 0.0015, 0xb38d51);
      }
      line(a, [0.082 * s, -0.127, 0], [0.065 * s, -0.445, 0], 0.0035, 0x526477);
      line(b, [0.067 * s, -0.055, 0], [0.06 * s, -0.421, 0], 0.003, 0x4a5a67);
    }
    bake(a);
    bake(b);
    // Cross-sections along the shoe last. The heel has a higher collar than the rounded toe.
    let trainer = group(foot);
    trainer.rotation.x = PI / 2;
    form(
      trainer,
      [
        [-0.211, 0.02, 0.01, 0.063],
        [-0.199, 0.106, 0.048, 0.055],
        [-0.157, 0.147, 0.059, 0.042],
        [-0.104, 0.147, 0.079, 0.029],
        [-0.044, 0.135, 0.117, 0.009],
        [0.021, 0.133, 0.137, -0.003],
        [0.074, 0.126, 0.125, 0.001],
        [0.096, 0.093, 0.114, 0.006],
        [0.1, 0.012, 0.014, 0.02],
      ],
      shoe,
      M.base,
      hero ? 18 : 10,
    );
    form(
      trainer,
      [
        [-0.213, 0.01, 0.012, 0.069],
        [-0.194, 0.123, 0.033, 0.074],
        [-0.158, 0.151, 0.039, 0.079],
        [-0.07, 0.151, 0.041, 0.078],
        [0.047, 0.142, 0.044, 0.077],
        [0.095, 0.123, 0.045, 0.074],
        [0.106, 0.046, 0.039, 0.076],
      ],
      0xd4c9b6,
      M.base,
      hero ? 18 : 10,
    );
    if (hero) {
      for (let k = 0; k < 5; k++)
        for (let i of [-1, 1])
          line(
            foot,
            [i * -0.043, 0.015 + k * 0.009, -0.115 + k * 0.021],
            [i * 0.043, 0.026 + k * 0.009, -0.091 + k * 0.021],
            0.0047,
            0xf7f2ec,
          );
      box(foot, 0, -0.009, 0.091, 0.112, 0.049, 0.019, 0x6c4131, M.leather, 0.009);
      for (let i of [-1, 1]) {
        for (let j = 0; j < 2; j++)
          line(
            foot,
            [i * 0.071, -0.051, -0.054 + j * 0.03],
            [i * 0.069, 0.007, -0.002 + j * 0.03],
            0.0087,
            0x443631,
          );
        line(foot, [0.064 * i, -0.047, 0.077], [0.073 * i, -0.022, 0.025], 0.0069, 0xad6c46);
      }
      for (let j = 0; j < 11; j++) box(foot, 0, -0.098, -0.163 + 0.024 * j, 0.112, 0.007, 0.013, 0x7f715e);
    }
    bake(foot);
    let arm = group(chest, 0.236 * s, 0.445, 0),
      lower = group(arm, 0, -0.305, 0),
      upper = group(arm);
    form(
      upper,
      [
        [-0.351, 0.095, 0.097],
        [-0.316, 0.127, 0.14],
        [-0.249, 0.146, 0.15],
        [-0.16, 0.14, 0.172],
        [-0.077, 0.158, 0.181],
        [0.009, 0.158, 0.175],
        [0.065, 0.122, 0.139],
        [0.079, 0.064, 0.086],
        [0.08, 0.001, 0.001],
      ],
      shirt,
      fabric,
      n,
      0.026,
    );
    if (hero) {
      // Folded elbow cuff, fastening tab and ivory buttons.
      for (let y of [-0.322, -0.293]) {
        cyl(upper, 0, y, 0.001, 0.073, 0.034, shirt, fabric, 24, 1.02).rotation.z = s * 0.049;
        ring(upper, 0, y + 0.015, 0, 0.073, 0.0036, shirt, fabric, 22).rotation.x = PI / 2;
      }
      box(upper, s * 0.072, -0.254, 0, 0.012, 0.119, 0.042, shirt, fabric, 0.004);
      orb(upper, s * 0.079, -0.217, 0, 0.012, 0.016, 0.018, 0xd5b581);
    }
    bake(upper);
    form(
      lower,
      [
        [-0.28, 0.067, 0.069],
        [-0.159, 0.088, 0.094],
        [-0.077, 0.109, 0.109],
        [-0.011, 0.107, 0.114],
      ],
      skin,
      M.base,
      n,
    );
    cyl(lower, 0, -0.051, 0, 0.069, 0.068, shirt, fabric);
    orb(lower, 0, -0.298, 0, 0.057, 0.103, 0.092, skin);
    orb(lower, -0.031 * s, -0.299, -0.034, 0.036, 0.078, 0.041, skin);
    if (hero) {
      cyl(lower, 0, -0.239, 0, 0.046, 0.022, s > 0 ? 0xc7bfa9 : ink, M.shiny);
      for (let j = 0; j < 4; j++) {
        let z = (j - 1.5) * 0.019,
          dy = -0.357 - 0.011 * Math.sin(j * 0.98);
        orb(lower, 0.005 * s, dy + 0.026, z, 0.024, 0.069, 0.024, skin, M.base, 9);
        line(lower, [0.004 * s, dy, z], [-0.017 * s, dy - 0.026, z - 0.003], 0.011, skin, M.base, 8, 0.84);
      }
      if (s < 0) {
        cyl(lower, -0.045, -0.24, 0.002, 0.027, 0.014, 0xc7b899, M.shiny, 18).rotation.z = PI / 2;
        cyl(lower, -0.054, -0.24, 0.002, 0.022, 0.005, 0x17222c, M.glass, 18).rotation.z = PI / 2;
      }
    }
    bake(lower);
    let print = hero ? group(root) : null;
    if (print) {
      blob(print, 0, 0, -0.035, 0.342, 0.59);
      blob(print, 0, 0.002, 0.048, 0.208, 0.222);
      bake(print, false, false);
    }
    limbs.push({ s, thigh, calf, foot, arm, lower, print });
  }
  let shade = group(root, 0, 0.021, 0);
  blob(shade, 0, 0, 0, 1.16, 0.88);
  bake(shade, false, false);
  const umbrella = hero ? null : group(chest, -0.137, 1.074, -0.18);
  if (umbrella) {
    // Tensioned gores around a ribbed umbrella frame.
    const roof = [0x713939, 0x2a4e69, 0x1a403d, 0xbb6b24, 0x555566, 0x172539][i % 6];
    cyl(umbrella, -0.072, -0.349, -0.064, 0.009, 0.933, 0xb9b2a6, M.shiny);
    cyl(umbrella, -0.072, -0.76, -0.064, 0.018, 0.132, ink);
    cyl(umbrella, 0, 0.129, 0, 0.021, 0.081, ink);
    cyl(umbrella, 0, 0.018, 0, 0.55, 0.165, roof, M.cloth, 10, 0.165);
    cyl(umbrella, 0, -0.092, 0, 0.628, 0.089, roof, M.cloth, 10, 0.877);
    for (let k = 0; k < 10; k++) {
      const a = (k * tau) / 10;
      line(umbrella, [0, -0.28, 0], [0.614 * Math.sin(a), -0.129, 0.614 * Math.cos(a)], 0.004, 0x6a6261);
      line(umbrella, [0, 0.122, 0], [0.545 * Math.sin(a), -0.057, 0.545 * Math.cos(a)], 0.0045, 0x433834);
    }
    bake(umbrella);
    umbrella.visible = false;
  }
  return { root, hips, chest, head, limbs, shade, umbrella };
}
export function pose(p, phase, w, run, time, mode = '', effort = 0) {
  let riding = mode === 'bike',
    squat = mode === 'gym',
    jump = mode === 'jump',
    wave = mode === 'talk',
    breathe = Math.sin(time * 2.24) * 0.006;
  p.shade.visible = !riding && !jump;
  p.chest.rotation.x = riding ? -0.35 : -0.023 - w * (0.071 + 0.159 * run) - effort * 0.25;
  p.chest.rotation.y = Math.cos(phase) * w * 0.128;
  p.head.rotation.y = -p.chest.rotation.y * 0.73 + Math.sin(time * 0.84) * 0.071;
  p.head.rotation.x = -p.chest.rotation.x * 0.69;
  p.hips.position.y = riding
    ? 0.974
    : 0.987 + breathe * 0.5 - (0.053 + 0.046 * Math.cos(phase * 2 + 0.28)) * w - effort * 0.333;
  p.hips.rotation.z = 0.031 * w * Math.sin(phase) + 0.009 * (1 - w) * Math.sin(time * 0.93);
  p.hips.position.x = 0.019 * w * Math.sin(phase - 0.69) + 0.008 * (1 - w) * Math.cos(time * 0.81);
  p.hips.rotation.y = -0.057 * w * Math.cos(phase);
  p.chest.rotation.y = 0.18 * w * Math.cos(phase) + 0.015 * Math.sin(time * 1.71);
  if (riding) p.hips.rotation.y = p.chest.rotation.y = p.hips.rotation.z = 0;

  for (let { s, thigh, calf, foot, arm, lower, print } of p.limbs) {
    // The stance foot travels backwards relative to the hips at walking speed.
    // Lift it only on the return path. Shorten ground contact as the stride turns into a run.
    let u = ((phase + (s < 0 ? PI : 0)) / tau) % 1;
    let stance = 0.44 - 0.159 * run,
      f = clamp((u - stance) / (1 - stance), 0, 1);
    let stride = u < stance ? (2 * u) / stance - 1 : Math.cos(f * PI),
      swing = Math.sin(f * PI);
    let z = (0.365 + 0.047 * run) * stride * w - 0.014;
    let height = p.hips.position.y - 0.106 - w * swing * (0.123 + 0.197 * run);
    if (w > 0.1) height = Math.min(height, Math.sqrt(0.893 ** 2 - z * z));
    if (jump) {
      height = s === 1 ? 0.64 : 0.69;
      z = s === 1 ? -0.393 : 0.29;
    }
    if (riding) {
      height = 0.57;
      z = -0.108;
    }
    if (print) {
      print.visible = !riding && !jump && swing * w < 0.56;
      print.position.set(0.131 * s + p.hips.position.x, 0.016, z - 0.034 * s * (1 - w));
      print.scale.setScalar(1 + swing * w * 0.8);
    }
    let len = Math.sqrt(height * height + z * z),
      k = Math.acos(clamp(len / 0.894, 0.017, 1)),
      angle = Math.atan2(-z, height) + k;
    thigh.rotation.x = angle;
    thigh.rotation.z = s * (riding ? 0.32 : 0.038);
    calf.rotation.x = -2 * k;
    foot.rotation.x = -angle + 2 * k - 0.46 * swing * w;
    foot.rotation.y = (-0.126 + 0.037 * w) * s;
    if (!riding && !jump && !squat) {
      const footroll = Math.sin(f * PI) * Math.cos(f * PI) * w;
      foot.rotation.x += 0.51 * footroll;
    }
    arm.rotation.z = s * (0.126 + 0.072 * w) + s * 0.016 * Math.sin(time * 2.38);
    arm.rotation.x = -0.116 + stride * w * (0.465 + 0.23 * run) - run * 0.26;
    lower.rotation.x = 0.279 + w * (0.23 + 0.82 * run);
    if (jump) arm.rotation.x = 0.41 + s * 0.5;
    if (!jump && !riding && !squat) {
      const rest = 1 - w;
      arm.rotation.x += rest * (0.047 * Math.sin(time * 1.39 + s) + 0.091 * s);
      lower.rotation.x += rest * (0.036 * Math.sin(time * 1.02 + s) + 0.066 * s);
      arm.rotation.z += 0.018 * rest * Math.sin(s * 2 + time * 0.81);
      thigh.rotation.x += 0.039 * rest * s;
      foot.rotation.x -= 0.039 * rest * s;
    }
    if (riding) {
      arm.rotation.x = 0.907;
      lower.rotation.x = 1.21;
      arm.rotation.z = s * 0.139;
    }
    if (p.umbrella?.visible && s === -1) {
      arm.rotation.x = 0.039;
      arm.rotation.z = 0.036;
      lower.rotation.x = 1.945;
      p.umbrella.rotation.z = 0.046 * Math.sin(time * 1.43);
      p.umbrella.rotation.x = -0.093 - p.chest.rotation.x * 0.65;
    }
    if (wave && s === 1) {
      arm.rotation.x = 0.76;
      arm.rotation.z = 0.82;
      lower.rotation.x = 1.87 + Math.sin(time * 11) * 0.28;
    }
    if (squat) {
      arm.rotation.x = 1.15 + effort * 0.37;
      lower.rotation.x = 0.35;
    }
  }
}
