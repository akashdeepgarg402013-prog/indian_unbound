import {
  T,
  PI,
  tau,
  scene,
  group,
  box,
  cyl,
  orb,
  plane,
  line,
  ring,
  blob,
  bake,
  M,
  label,
  picture,
} from './engine.js';
const ivory = 0xfff4dd,
  coal = 0x22201f,
  bronze = 0xd9a357,
  oak = 0xd1ad88,
  iron = 0x958775;
const rotors = [],
  clocks = [];
const photos = { home: 0, barber: 1, food: 2, gym: 3, cafe: 4, store: 5, style: 6, auto: 7 };
function print(g, x, y, z, w, h, id, ry = 0, metal = coal) {
  const a = group(g, x, y, z, ry);
  box(a, 0, 0, -0.038, w + 0.081, h + 0.081, 0.064, metal, M.shiny);
  plane(a, 0, 0, 0.001, w, h, 0xffffff, M.posters[id]);
}
// An original cricket broadcast for the television in House 27.
function cricket() {
  return picture(
    768,
    408,
    (ctx) => {
      ctx.fillStyle = '#14213a';
      ctx.fillRect(0, 0, 768, 408);
      for (let i = 0; i < 3000; i++) {
        let x = (i * 97.6) % 768,
          y = ((i * 31.27) % 89) + Math.sin(x * 0.29) * 6 + Math.cos(x * 0.008) * 8;
        ctx.fillStyle = ['#2a4a7a', '#90304a', '#e2e5de', '#c0996f', '#1b2853', '#739ac0'][i % 6];
        ctx.fillRect(x, y, 3, 5);
      }
      ctx.fillStyle = '#153685';
      ctx.fillRect(0, 79, 768, 27);
      ctx.font = 'bold 19px sans-serif';
      ctx.fillStyle = 'white';
      ctx.fillText(
        'PUNJAB CUP     •     FINALS     •     PUNJAB CUP     •     FINALS     •     PUNJAB CUP',
        8,
        100,
      );
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 ? '#7eac49' : '#74a04a';
        ctx.fillRect(0, 106 + i * 17, 768, 17);
      }
      ctx.beginPath();
      ctx.moveTo(352, 134);
      ctx.lineTo(434, 134);
      ctx.lineTo(479, 386);
      ctx.lineTo(307, 386);
      ctx.closePath();
      ctx.fillStyle = '#c6b287';
      ctx.fill();
      for (let [x, y, w] of [
        [326, 161, 132],
        [279, 331, 229],
      ]) {
        ctx.fillStyle = 'white';
        ctx.fillRect(x, y, w, 3);
        for (let a = -1; a <= 1; a++) ctx.fillRect(392 + a * w * 0.034, y - w * 0.144, 2, w * 0.144);
      }
      for (let [x, y, h, col] of [
        [194, 121, 28, 0],
        [577, 153, 34, 0],
        [354, 126, 32, 0],
        [382, 164, 41, 1],
        [309, 342, 64, 1],
        [393, 324, 76, 0],
        [435, 373, 78, 2],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(h / 10, h / 10);
        ctx.fillStyle = '#3953348a';
        ctx.beginPath();
        ctx.ellipse(2, 0, 3, 0.42, 0.13, 0, 6.3);
        ctx.fill();
        ctx.fillStyle = ['#193682', '#da3433', '#252732'][col];
        ctx.fillRect(-1.26, -8, 2.63, 4);
        ctx.fillRect(-1.43, -4, 0.87, 4);
        ctx.fillRect(0.57, -4, 0.86, 4);
        ctx.fillStyle = '#894521';
        ctx.fillRect(-0.84, -9, 0.984, 1);
        ctx.fillStyle = col === 2 ? 'white' : '#1b2341';
        ctx.fillRect(-0.97, -10, 2, 1);
        ctx.rotate(-0.44);
        ctx.fillStyle = col === 1 ? '#f4d69b' : '#203986';
        ctx.fillRect(1.76, -6.5, 0.611, col === 1 ? 5 : -5);
        ctx.restore();
      }
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(383, 203, 4.11, 0, 6.3);
      ctx.fill();
      ctx.fillStyle = '#0a1739';
      ctx.fillRect(27, 355, 714, 48);
      ctx.fillStyle = '#c22145';
      ctx.fillRect(27, 355, 190, 48);
      ctx.fillRect(599, 11, 139, 37);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 25px sans-serif';
      ctx.fillText('PUNJAB   148/3', 32, 388);
      ctx.fillText('16.2    |    Target 182    •    Need 34 off 22', 234, 388);
      ctx.fillText('●   LIVE', 616, 39);
    },
    {},
    true,
  );
}
function fan(g, x, z) {
  const hub = group(g, x, 3.24, z);
  cyl(hub, 0, 0, 0, 0.019, 0.47, 0x393023);
  cyl(hub, 0, 0.163, 0, 0.106, 0.108, coal, M.base, 14, 1.4);
  const fan = group(scene);
  g.updateWorldMatrix(true, false);
  const point = g.localToWorld(new T.Vector3(x, 2.988, z));
  fan.position.copy(point);
  cyl(fan, 0, 0, 0, 0.145, 0.098, 0x654a39, M.shiny, 20);
  cyl(fan, 0, -0.048, 0, 0.113, 0.043, bronze, M.brush, 20);
  for (let i = 0; i < 3; i++) {
    let part = group(fan, 0, 0, 0, (i * tau) / 3);
    box(part, 0, 0, 0.214, 0.092, 0.023, 0.172, bronze);
    box(part, 0.012, 0, 0.566, 0.161, 0.016, 0.691, 0x53382b, M.wood).rotation.z = 0.11;
  }
  bake(fan, false);
  rotors.push(fan);
}
function clock(g, x, y, z) {
  const a = group(g, x, y, z);
  cyl(a, 0, 0, 0, 0.263, 0.067, coal, M.shiny, 32).rotation.x = PI / 2;
  cyl(a, 0, 0, 0.032, 0.229, 0.021, 0xfff5e3, M.base, 32).rotation.x = PI / 2;
  for (let k = 0; k < 12; k++) {
    const t = (k * PI) / 6;
    box(a, Math.sin(t) * 0.183, Math.cos(t) * 0.183, 0.047, 0.01, 0.045, 0.004, coal).rotation.z = -t;
  }
  a.updateWorldMatrix(true, false);
  const base = group(scene);
  a.getWorldPosition(base.position);
  a.getWorldQuaternion(base.quaternion);
  for (let j = 0; j < 2; j++) {
    let hand = group(base);
    box(
      hand,
      0,
      0.059 + 0.026 * j,
      0.054 + j * 0.005,
      0.016,
      0.125 + 0.042 * j,
      0.008,
      j === 1 ? 0x7c291b : coal,
    );
    bake(hand, false);
    clocks.push({ hand, j });
  }
}
function cooler(g, x, y, z) {
  const f = group(g, x, y, z);
  box(f, 0, 0, 0, 1.19, 0.771, 0.522, 0xfff3db, M.patina, 0.038);
  box(f, 0.384, 0, 0.264, 0.286, 0.649, 0.042, 0xdfd8c6, M.brush);
  for (let i = -2; i < 3; i++) box(f, 0.383, 0.048 * i, 0.292, 0.217, 0.012, 0.012, coal);
  cyl(f, -0.152, 0, 0.267, 0.32, 0.022, 0x484441, M.black, 24).rotation.x = PI / 2;
  for (let i = 0.04; i < 0.319; i += 0.032) ring(f, -0.152, 0, 0.286, i, 0.0063, 0xac9c8a, M.base, 24);
  for (let t = 0; t < 4; t++)
    box(f, -0.152, 0, 0.297, 0.01, 0.642, 0.01, 0xd9d3c0).rotation.z = (t * PI) / 4;
  for (let s of [-0.42, 0.42]) {
    box(f, s, -0.414, 0, 0.05, 0.052, 0.647, coal);
    line(f, [s, -0.429, 0.08], [s, -0.72, -0.309], 0.023, coal);
  }
  line(f, [0.571, 0.033, 0.149], [0.733, 0.041, 0.149], 0.026, ivory);
  line(f, [0.733, 0.041, 0.149], [0.841, -0.711, 0.152], 0.027, ivory);
}
function laminatedMenu(g, s) {
  const item = {
    barber: [
      ['Haircut', '120'],
      ['Crop & beard', '150'],
      ['Turban styling', '100'],
    ],
    food: [
      ['Masala chai', '15'],
      ['Paratha', '80'],
      ['Paneer thali', '170'],
    ],
    gym: [
      ['Day pass', '80'],
      ['Free weights', ''],
      ['Training', ''],
    ],
    cafe: [
      ['Gully Sprint', '80'],
      ['Prize', '250'],
      ['Open daily', ''],
    ],
    store: [
      ['Grocery bag', '240'],
      ['Local delivery', ''],
      ['Fresh produce', ''],
    ],
    style: [
      ['Cotton shirts', ''],
      ['Denim', ''],
      ['Tailoring', ''],
    ],
    auto: [
      ['Service', ''],
      ['Repair', ''],
      ['Fuel', ''],
    ],
  }[s.id];
  return picture(384, 480, (ctx, w, h) => {
    ctx.fillStyle = '#1c3230';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ebd8ad';
    ctx.lineWidth = 3;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.fillStyle = '#ffcc88';
    ctx.textAlign = 'center';
    ctx.font = '55px bar';
    ctx.fillText(s.name.toUpperCase(), 192, 93, 330);
    ctx.font = '19px dm';
    ctx.fillText('G U L M O H A R    N A G A R', 192, 141, 307);
    ctx.fillStyle = '#fff0cb';
    ctx.font = '31px dm,dev';
    for (let i = 0; i < 3; i++) {
      ctx.textAlign = 'left';
      ctx.fillText(item[i][0], 33, 227 + i * 72, 220);
      if (item[i][1]) {
        ctx.textAlign = 'right';
        ctx.fillText('₹' + item[i][1], 353, 227 + i * 72, 74);
      }
    }
    ctx.fillStyle = '#eec281';
    ctx.fillRect(32, 177, 320, 2);
    ctx.fillRect(32, 406, 320, 2);
  });
}
function display(g, id, x, y, z, dir, mat) {
  const a = group(g, x, y, z, dir * 1.075);
  for (let k of [-1, 1]) {
    for (let t of [-1, 1])
      box(a, k * 0.388, 0.68, t * 0.157, 0.046, 1.39, 0.062, 0xdbc597, M.wood).rotation.x = -t * 0.208;
  }
  print(a, 0, 0.93, 0.121, 0.748, 0.739, id, 0, 0x48342d);
  plane(a, 0, 0.368, 0.244, 0.736, 0.43, 0xffffff, mat).rotation.x = -0.206;
  box(a, 0, 0.123, 0.252, 0.841, 0.061, 0.059, 0xdeae75, M.wood);
}
export function decorate(g, s, c, hit, sign) {
  const id = photos[s.id],
    home = id === 0,
    dir = Math.sign(s.x);
  if (!home) {
    const menu = laminatedMenu(g, s);
    display(g, id, dir * 3.841, 0, 1.023, dir, menu);
    hit(dir * 3.841, 1.023, 0.69, 0.78, 1.32);

    print(g, -3.742, 1.86, -9.593, 2.205, 2.48, id, 0, 0x3a2e28);
    if (id === 2) print(g, 4.191, 1.731, -9.589, 1.42, 1.61, 8, 0, iron);
    else {
      for (let i = 0; i < 2; i++) {
        let y = 1.48 + i * 0.51;
        box(g, 4.31, y, -9.521, 1.231, 0.06, 0.254, oak, M.wood);
        for (let j = 0; j < 5; j++) {
          let x = 3.886 + j * 0.219;
          box(
            g,
            x,
            y + 0.186,
            -9.505,
            0.163,
            0.291,
            0.161,
            [0xe3c2ad, c, 0x313535][(i + j) % 3],
            M.base,
            0.019,
          );
          box(g, x, y + 0.165, -9.421, 0.136, 0.088, 0.008, i ? coal : ivory);
        }
      }
    }
    plane(g, 0.94, 1.254, -9.59, 0.952, 1.16, 0xfaf7ec, menu);
    box(g, 2.954, 0.096, -5.699, 2.728, 0.115, 0.05, 0x201c19);
    // Reception monitor faces the clerk. Small counter display faces the customer.
    box(g, 2.513, 1.245, -5.891, 0.249, 0.32, 0.075, coal, M.base, 0.018).rotation.x = 0.207;
    box(g, 2.513, 1.222, -5.838, 0.199, 0.25, 0.022, ivory).rotation.x = 0.207;
    box(g, 2.513, 1.322, -5.807, 0.177, 0.041, 0.01, 0x2c5558);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++)
        if ((i * j + i + 3 * j) % 7 < 4)
          box(g, 2.46 + 0.027 * i, 1.18 + 0.026 * j, -5.795, 0.026, 0.023, 0.004, coal);
    for (let k = -2; k <= 2; k++) {
      box(g, 2.96 + 0.349 * k, 2.934, -9.475, 0.195, 0.039, 0.247, coal);
      box(g, 2.96 + 0.349 * k, 2.906, -9.475, 0.11, 0.024, 0.16, 0xffda96, M.light);
    }
    clock(g, 2.94, 2.35, -9.5);
    for (let u of [-1, 1]) {
      const win = group(g, u * 3.37, 0, -0.14);
      print(win, u * 1.024, 1.68, 0.034, 0.795, 1.436, id, 0, iron);
      for (let y of [0.627, 0.79, 2.554]) box(win, 0, y, 0.232, 2.995, 0.029, 0.012, c);
    }
    if (s.id === 'cafe') {
      box(g, 0, 1.735, -9.61, 10.31, 3.44, 0.022, 0x28203e);
      for (let z of [-1.9, -3.9, -5.9, -7.9]) {
        plane(g, -4.482, 1.323, z, 1.32, 0.694, 0xfafafa, M.screen, PI / 2);
        orb(g, -4.12, 0.881, z - 0.517, 0.148, 0.064, 0.073, coal);
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 12; k++)
            box(g, -4.242 + 0.069 * j, 0.936, z - 0.33 + 0.059 * k, 0.052, 0.02, 0.044, 0x141521);
        box(g, -4.28, 1.141, z + 0.853, 0.62, 0.642, 0.26, coal);
        for (let y of [1.016, 1.26])
          ring(g, -3.967, y, z + 0.854, 0.097, 0.009, 0x913efd, M.light, 14).rotation.y = PI / 2;
      }
      for (let k = 0; k < 2; k++)
        box(g, 0, 0.22 + k * 2.98, -9.571, 10.11, 0.042, 0.05, k ? 0x39cfe9 : 0x9d56ee, M.light);
    }
    if (s.id === 'gym') {
      for (let j = 0; j < 6; j++)
        for (let y of [0.42, 0.826]) {
          let x = -1.971 + j * 0.417;
          line(g, [x - 0.129, y, -9.036], [x + 0.129, y, -9.036], 0.026, 0xad9788, M.shiny);
          for (let u of [-1, 1])
            cyl(g, x + 0.105 * u, y, -9.036, 0.111, 0.093, coal, M.black, 8).rotation.z = PI / 2;
        }
      for (let y of [0.322, 0.728]) box(g, -0.928, y, -9.041, 2.58, 0.042, 0.37, 0x52585e);
      for (let k of [-1, 1]) box(g, -0.927 + k * 1.21, 0.412, -9.031, 0.058, 0.825, 0.103, 0x222121);
      hit(-0.928, -9.041, 2.61, 0.41, 0.87);
      for (let x of [2.3, 4.36]) {
        for (let h of [0.641, 0.763, 2.377, 2.48]) cyl(g, x, h, -2.65, 0.407, 0.073, 0x221e1e);
        for (let k of [-1, 1])
          line(g, [x + 0.282 * k, 2.553, -2.65], [x, 3.214, -2.65], 0.013, 0xb6aaa4, M.brush);
      }
    }
    if (s.id === 'food' || s.id === 'barber') {
      for (let j of [0, 1, 2]) {
        box(g, -1.218, 0.49 + j * 0.53, -9.212, 2.426, 0.064, 0.374, 0xc49661, M.wood);
        for (let i = -3; i <= 3; i++) {
          let x = -1.21 + i * 0.292,
            h = 0.225 + Math.sin(i * 41 + j) * 0.057;
          cyl(
            g,
            x,
            0.513 + j * 0.53 + h / 2,
            -9.181,
            0.092,
            h,
            [c, 0xe1c387, 0x448473, 0xf0eeea][(i + 3 + j) % 4],
            M.shiny,
            10,
          );
          cyl(g, x, 0.533 + j * 0.53 + h, -9.181, 0.068, 0.045, coal);
          box(g, x, 0.529 + j * 0.53 + h / 2, -9.091, 0.127, 0.064, 0.023, 0xffefcd);
        }
      }
      hit(-1.22, -9.21, 2.44, 0.415, 1.91);
    }
    if (s.id === 'store') {
      for (let i = 0; i < 2; i++) print(g, -1.64 + 1.48 * i, 1.19, -9.42, 1.382, 2.11, 5, i * 0.018, iron);
      print(g, 5.161, 1.84, -4.17, 3.52, 2.61, 5, -PI / 2, oak);
    }
  } else {
    // The flat contains a real bed and galley kitchen. Replace the wall sign with a landscape.
    print(g, -0.113, 2.204, -9.568, 2.019, 1.63, 0, 0, 0x855729);
    const shelf = group(g, -4.916, 1.5, -5.91, PI / 2);
    for (let i = 0; i < 3; i++) {
      box(shelf, 0, i * 0.407, 0, 1.553, 0.048, 0.318, 0xe5b575, M.wood);
      if (i < 2)
        for (let j = 0; j < 14; j++) {
          const h = 0.282 + 0.057 * Math.sin(i * 2 + j * 4);
          box(
            shelf,
            -0.627 + j * 0.093,
            0.025 + i * 0.407 + h / 2,
            0,
            0.079,
            h,
            0.207,
            [0x343b47, 0xa48345, 0x8c3837, 0x666842, 0xf5e9b8][(i * 2 + j * 3) % 5],
          );
          box(shelf, -0.627 + j * 0.093, 0.045 + i * 0.407 + h * 0.62, 0.104, 0.069, 0.019, 0.006, ivory);
        }
    }
    clock(g, -2.161, 2.62, -9.5);
    plane(g, -0.11, 0.031, -6.105, 1.966, 2.67, 0xffefdf, M.carpet, 0, -PI / 2);
    box(g, -3.35, 0.577, -9.365, 2.591, 1.139, 0.163, 0x997853, M.wood, 0.061);
    box(g, -3.35, 0.676, -7.151, 2.461, 0.059, 1.049, 0x204362, M.shirt, 0.018);
    box(g, -3.35, 0.699, -7.623, 2.449, 0.101, 0.117, 0xeabf81, M.cloth, 0.042);
    for (let x of [-3.928, -2.782]) {
      const pillow = box(g, x, 0.77, -8.851, 1.073, 0.473, 0.197, 0xfff4e9, M.shirt, 0.092);
      pillow.rotation.x = -0.824;
    }
    for (let i = 0; i < 4; i++) {
      let x = 1.7 + i * 0.96;
      box(g, x, 0.613, -8.194, 0.91, 0.819, 0.067, 0xecc092, M.wood);
      box(g, x, 0.873, -8.142, 0.252, 0.023, 0.04, ivory, M.brush);
      box(g, x, 2.204, -8.815, 0.915, 0.764, 0.061, 0xe5bd87, M.wood);
      box(g, x, 1.961, -8.754, 0.221, 0.036, 0.057, bronze, M.shiny);
    }
    for (let x of [2.36, 3.27]) {
      cyl(g, x, 1.34, -8.75, 0.32, 0.037, ivory, M.brush);
      orb(g, x, 1.396, -8.75, 0.11, 0.098, 0.11, coal);
    }
    // Reading area and family table.
    for (let k of [-1, 1])
      box(g, -4.64, 0.971, -2.69 + k * 0.79, 0.284, 0.609, 0.66, ivory, M.carpet, 0.101).rotation.z =
        -0.347;
    for (let i = 0; i < 3; i++)
      box(
        g,
        -2.524,
        0.561 + 0.037 * i,
        -2.49,
        0.421,
        0.037,
        0.326,
        [0x915b3f, 0xefda8e, 0x1e5457][i],
      ).rotation.y = 0.14 * i;
    cyl(g, -2.57, 0.646, -3.276, 0.087, 0.17, ivory);
    ring(g, -2.483, 0.652, -3.276, 0.055, 0.013, ivory);
    cyl(g, -2.57, 0.73, -3.276, 0.073, 0.01, 0x6a412c);
    box(g, 4.5, 1.16, -6.462, 1.202, 0.036, 0.036, coal);
    box(g, 4.007, 1.551, -6.42, 0.074, 0.496, 0.081, 0x433e38);
    plane(g, 4.487, 1.63, -2.84, 2.86, 1.521, 0xffffff, cricket(), -PI / 2);
  }
  if (id !== 4 && id !== 7) {
    fan(g, -0.933, -4.66);
  }
  cooler(g, dir * 3.42, 5.023, 0.301);
  for (let k = 0; k < 8; k++) {
    const x = (k - 3.5) * 1.288;
    box(g, x, 3.145, 1.638, 0.497, 0.047, 0.195, coal);
    box(g, x, 3.106, 1.638, 0.442, 0.043, 0.147, 0xffdfae, M.light);
  }
  // Vertical rain pipes and a meter box near the shutter.
  for (let x of [-5.148, 5.148]) {
    cyl(g, x, 2.782, 0.268, 0.061, 5.47, 0xd0b998, M.brush);
    for (let y = 0.3; y < 5.2; y += 0.89) cyl(g, x, y, 0.268, 0.081, 0.059, iron);
  }
  box(g, -4.924, 1.88, 0.31, 0.325, 0.53, 0.224, 0x817f73, M.patina);
  box(g, -4.924, 1.967, 0.428, 0.186, 0.157, 0.031, 0x1c2730, M.glass);
}
export function rotateFixtures(t, minutes) {
  for (const a of rotors) a.rotation.y = t * 7.3;
  for (const { hand, j } of clocks) hand.rotation.z = -minutes * (j ? tau / 60 : tau / 720);
}
// Distribution boxes, junction cable bundles and the stains that collect along kerbs.
export function roadside(g, barrier) {
  const flier = label('ROOMS', 'TO LET', '#e3d596', '#263847', false);
  const transit = label('BUS STOP', 'ਬੱਸ ਅੱਡਾ', '#225b64', '#ffe7be', false);
  const cable = (a, b, sag, r = 0.013, n = 10) => {
    const pos = (t) => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 4 * sag * t * (1 - t) : 0));
    for (let i = 0; i < n; i++) line(g, pos(i / n), pos((i + 1) / n), r, 0x231d1c, M.base, 5);
  };
  for (let k = -1; k <= 1; k++) {
    const z = 1 + k * 24;
    for (let s of [-1, 1]) {
      const x = s * 6.41;
      const a = group(g, x, 0.14, z);
      box(a, -0.139 * s, 2.23, -0.046, 0.382, 0.561, 0.374, 0xa79880, M.patina, 0.015);
      box(a, -0.14 * s, 2.213, 0.154, 0.319, 0.497, 0.048, 0x665e4d, M.brush);
      plane(a, -0.14 * s, 2.232, 0.181, 0.202, 0.319, 0xece4ca, flier);
      for (let i = 0; i < 7; i++) box(a, -0.338 * s, 2.12 + i * 0.042, -0.022, 0.024, 0.014, 0.162, coal);
      for (let i = 0; i < 4; i++)
        ring(a, 0.018 * i, 3.91, 0.128, 0.341 + i * 0.018, 0.013, 0x24211e, M.black, 25);
      for (let i = 0; i < 3; i++) {
        line(
          a,
          [-0.154 * s + 0.02 * i, 2.45, 0],
          [-0.118 * s + 0.02 * i, 5.884, 0.063 * i],
          0.012,
          0x231f1c,
        );
        cable([x, 5.607 + i * 0.072, z], [x, 5.61 + i * 0.072, z + 24], 0.64 + 0.19 * i, 0.016);
        cable([x, 5.56 + i * 0.09, z], [s * 10.941, 5.11, z - 3.2 + i * 0.53], 0.48, 0.014, 6);
      }
      for (let y of [0.341, 1.961, 2.881, 3.322, 4.462, 5.64])
        cyl(a, 0, y, 0, 0.132, 0.083, 0x777167, M.brush);
      for (let dz = 0; dz < 24; dz += 3) {
        plane(g, 5.63 * s, 0.016, z + dz, 0.434, 3.02, 0xbfbdad, M.chips, 0, -PI / 2, 0.31, 1.85);
      }
    }
    for (let j = 0; j < 3; j++)
      cable([-6.41, 6.54 + j * 0.14, z], [6.41, 6.3 + j * 0.23, z - 6.79], 0.68 + j * 0.16, 0.015, 12);
  }
  // News kiosk and seating bays near the edge of the commercial street.
  for (let s of [-1, 1]) {
    const z = s === 1 ? -24 : 26;
    const a = group(g, 8.85 * s, 0.14, z, (-s * PI) / 2);
    for (let x of [-1.52, 1.52]) {
      box(a, x, 1.46, -0.684, 0.084, 2.92, 0.11, iron, M.brush);
      box(a, x, 1.531, 0.45, 0.071, 2.857, 0.074, 0x23403b);
    }
    box(a, 0, 2.914, -0.083, 3.568, 0.144, 1.652, 0x203533);
    box(a, 0, 2.7, 0.692, 3.552, 0.39, 0.115, 0x285548);
    plane(a, 0, 2.705, 0.762, 1.918, 0.352, 0xffffff, transit);
    print(a, 0.708, 1.572, -0.619, 1.45, 1.64, s === 1 ? 6 : 8);
    print(a, -0.737, 1.572, -0.62, 1.34, 1.64, s === 1 ? 7 : 0);
    for (let x of [-1.13, 0, 1.13]) box(a, x, 0.234, -0.024, 0.109, 0.469, 0.492, 0x39413e);
    for (let u = 0; u < 5; u++) box(a, 0, 0.461, 0.25 - u * 0.139, 2.65, 0.055, 0.132, 0xd9b38d, M.wood);
    blob(a, 0, 0.025, 0, 4.18, 2.125);
    barrier(s * 8.85, z, 1.48, 3.24, 2.92, true);
  }
  // Parked street vendors' barrow on the west edge of the main street.
  for (let s of [-1, 1]) {
    const z = s < 0 ? 0.53 : 19.41;
    const a = group(g, s * 6.936, 0.14, z, (-s * PI) / 2);
    box(a, 0, 0.785, 0, 1.98, 0.126, 1.039, 0x295256, M.patina);
    for (let t of [-1, 1]) {
      for (let u of [-1, 1]) {
        const wheel = group(a, t * 0.643, 0.373, 0.491 * u);
        ring(wheel, 0, 0, 0, 0.319, 0.039, 0x25211c, M.black);
        ring(wheel, 0, 0, 0, 0.289, 0.014, 0xb5ada1, M.shiny);
        for (let r = 0; r < 8; r++)
          box(wheel, 0, 0, 0, 0.014, 0.57, 0.011, 0xbeb8a2).rotation.z = (r * PI) / 8;
        line(a, [t * 0.646, 0.391, 0.455 * u], [t * 0.646, 0.77, 0.455 * u], 0.041, iron);
      }
      box(a, 0, 0.921, 0.513 * t, 2.03, 0.201, 0.064, 0xc5ab8b, M.wood);
    }
    for (let x of [-0.967, -0.316, 0.316, 0.967]) box(a, x, 0.94, 0, 0.047, 0.229, 1.029, 0xf3cb98, M.wood);
    for (let j = 0; j < 3; j++)
      for (let t = 0; t < 5; t++)
        for (let k = 0; k < 7; k++) {
          let x = (j - 1) * 0.635 + (t - 2) * 0.122;
          const h = 0.99 + 0.081 * Math.cos((k - 3) * 0.494) * Math.sin(t * 0.786);
          orb(a, x, h, (k - 3) * 0.129, 0.128, 0.134, 0.13, [0xbd3823, 0x7d993b, 0xef9424][j], M.base, 6);
        }
    cyl(a, 0, 1.772, -0.453, 0.023, 2.05, ivory, M.brush);
    const canopy = group(a, 0, 2.724, -0.201);
    canopy.rotation.z = 0.08;
    cyl(canopy, 0, -0.149, 0, 1.151, 0.42, s < 0 ? 0x942e20 : 0xd69032, M.cloth, 10, 0.159);
    cyl(canopy, 0, -0.36, 0, 1.154, 0.071, 0xdcbd86, M.cloth, 10);
    for (let k = 0; k < 10; k++) {
      let a = (tau * k) / 10;
      line(canopy, [0, 0.129, 0], [1.16 * Math.sin(a), -0.325, 1.16 * Math.cos(a)], 0.013, 0xf8e5bd);
    }
    blob(a, 0, 0.023, 0, 3.262, 2.133);
    barrier(6.936 * s, z, 1.036, 2.012, 1.089, false);
  }
}
