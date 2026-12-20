import { T, V, PI, mesh, orb, line, M, clamp } from './engine.js';

// Ring markers are in the head's local frame. The chin rests in front of the neck.
const profile = [
  [-0.042, 0.01, -0.086, -0.069],
  [-0.038, 0.031, -0.104, -0.05],
  [-0.026, 0.055, -0.111, -0.024],
  [-0.007, 0.07, -0.109, -0.014],
  [0.015, 0.077, -0.108, -0.005],
  [0.041, 0.081, -0.109, 0.005],
  [0.067, 0.086, -0.109, 0.009],
  [0.094, 0.085, -0.107, 0.012],
  [0.113, 0.085, -0.111, 0.013],
  [0.146, 0.087, -0.103, 0.014],
  [0.173, 0.085, -0.086, 0.015],
  [0.195, 0.067, -0.062, 0.013],
  [0.209, 0.026, -0.011, 0.008],
];
function sample(y, i) {
  let j = 0;
  while (j < profile.length - 2 && profile[j + 1][0] < y) j++;
  const a = profile[j],
    b = profile[j + 1];
  return a[i] + ((b[i] - a[i]) * (y - a[0])) / (b[0] - a[0]);
}
function bump(x, y, w, h) {
  return Math.exp(-((x / w) ** 2 + (y / h) ** 2));
}
export function portrait(head, id, hero, skin) {
  const points = [],
    indices = [],
    uv = [],
    colors = [];
  const nx = hero ? 56 : 24,
    ny = hero ? 52 : 24;
  const [cx, ey, ratio] = [
    [325, 264, 2150],
    [953, 264, 2150],
    [326, 901, 2165],
    [959, 916, 2160],
  ][id];
  const fem = id === 3;
  for (let j = 0; j <= ny; j++) {
    let y = -0.042 + (0.251 * j) / ny,
      w = sample(y, 1) * (fem ? 0.953 : 1),
      f = sample(y, 2),
      side = sample(y, 3);
    for (let i = 0; i <= nx; i++) {
      const a = (i / nx - 0.5) * PI,
        x = Math.sin(a) * w,
        ax = Math.abs(x);
      let z = side + (f - side) * Math.cos(a) ** 0.75;
      // Cheekbones, eye sockets, bridge and tip of the nose, lips, chin.
      z -= 0.012 * bump(ax - 0.052, y - 0.071, 0.021, 0.023);
      z += 0.008 * bump(ax - 0.038, y - 0.094, 0.026, 0.014);
      z -= 0.005 * bump(ax - 0.036, y - 0.112, 0.022, 0.01);
      z -= 0.015 * bump(x, y - 0.078, 0.011, 0.035);
      z -= 0.023 * bump(x, y - 0.056, 0.013, 0.011);
      z -= 0.011 * bump(ax - 0.014, y - 0.05, 0.007, 0.0065);
      z -= 0.0046 * bump(x, y - 0.023, 0.026, 0.005) + 0.006 * bump(x, y - 0.011, 0.023, 0.005);
      z -= 0.005 * bump(x, y + 0.019, 0.026, 0.016);
      points.push(x, y, z);
      const sx = Math.min(2040, 175 / Math.max(0.011, w));
      uv.push((cx - x * sx) / 1254, 1 - (ey + (0.094 - y) * ratio) / 1258);
      const shade = 1 - 0.23 * (1 - Math.cos(a)) - 0.16 * clamp((0.021 - y) / 0.066, 0, 1);
      colors.push(shade, shade, shade);
      let k = j * (nx + 1) + i;
      if (i < nx && j > 0) indices.push(k - nx - 1, k, k - nx, k, k + 1, k - nx);
    }
  }
  const geo = new T.BufferGeometry();
  for (let [name, array, n] of [
    ['position', points, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(array, n));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(head, geo, 0, 0, 0, hero ? 0xf2ddce : id === 2 ? 0xe6c1a3 : fem ? 0xe4c8b0 : 0xe7c6ae, M.face);
  for (let s of [-1, 1]) {
    orb(head, s * 0.088, 0.067, 0.001, 0.029, 0.064, 0.039, skin);
    orb(head, s * 0.1, 0.069, 0.0, 0.011, 0.041, 0.024, 0x945335);
    orb(head, s * 0.099, 0.064, -0.006, 0.009, 0.022, 0.017, skin);
    if (fem) orb(head, s * 0.09, 0.038, -0.002, 0.013, 0.013, 0.013, 0xf5c96c, M.shiny);
    else
      line(head, [0.083 * s, 0.128, 0.001], [0.086 * s, 0.075, -0.016], 0.007, 0x211a16, M.base, 7, 0.53);
  }
  orb(head, 0, 0.081, 0.033, 0.163, 0.21, 0.134, skin, M.base, hero ? 22 : 12);
}
