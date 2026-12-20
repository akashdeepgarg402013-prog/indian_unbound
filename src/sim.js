import { PI, clamp, dist, delta, mix, rand, pick, scene } from './engine.js';
import { walls, sites, vendors, floorAt, jobs, birds, signalState } from './city.js';
import { vehicles, traffic, driveRoute, syncVehicle } from './motors.js';
import { person, pose } from './people.js';
export const saveKey = 'india-unbound.gulmohar.1',
  keys = {},
  locals = [],
  allCars = [];
const neighbours = [
  ['Arjun', 'mechanic', 'I can hear a loose chain from the other end of this lane.', 'auto', -8.1, 21],
  ['Noor', 'photographer', 'The rooftops turn gold just before sunset.', 'cafe', 8.34, 15],
  ['Harpreet', 'coach', 'Still up for some squats today?', 'gym', -8.12, 3],
  ['Anjali', 'teacher', 'There’s a little fountain in Nehru Park. My class loves it.', 'store', 8.3, 24],
  ['Kabir', 'student', 'Nobody has beaten my score at Pixel Adda. Yet.', 'cafe', -8.23, -9],
  ['Preet', 'designer', 'I get my shirts made at Ludhiana Co.', 'style', 8.14, -18],
  ['Dev', 'cook', 'Nothing beats a hot paratha after work.', 'food', -8.17, 12],
  ['Kirti', 'runner', 'I do a lap around the market every evening.', 'gym', -8.2, -23],
  ['Naveen', 'courier', 'I take the bike. It handles these corners better.', 'store', 8.27, 5],
  ['Riya', 'architect', 'I live opposite number 27. Welcome to our street.', 'style', 8.33, -3],
  ['Gurpreet', 'barber', 'Come by Crown Cuts for a quick trim.', 'barber', -8.11, 28],
  ['Asha', 'tailor', 'The chai cart opens early. Try the masala chai.', 'food', 8.13, -26],
];
export const S = {
  x: -3.32,
  z: 25.65,
  y: 0,
  yaw: 0,
  cam: -0.082,
  pitch: 0.169,
  vy: 0,
  vx: 0,
  vz: 0,
  phase: 0,
  walk: 0,
  run: 0,
  time: 0,
  minutes: 17 * 60 + 2,
  day: 1,
  money: 25000,
  food: 75,
  energy: 89,
  fitness: 12,
  groceries: 2,
  cut: 0,
  shirt: 0,
  memory: {},
  wardrobe: [0],
  rides: 0,
  ride: null,
  lastCar: 0,
  job: null,
  mark: null,
  weather: 0,
  exercise: 0,
  hero: null,
  life: 0,
  zoom: 1,
};
export let notify = () => {},
  chime = () => {};
export const stopKeys = () => Object.keys(keys).forEach((k) => (keys[k] = false));
export function relocate(x, z, yaw = 0) {
  Object.assign(S, {
    x,
    z,
    yaw,
    y: floorAt(x, z),
    cam: yaw,
    pitch: 0.169,
    vy: 0,
    vx: 0,
    vz: 0,
    walk: 0,
    ride: null,
    phase: 0,
  });
  stopKeys();
}
function storeInfo() {
  const fields =
    'x z yaw minutes day money food energy fitness groceries cut shirt memory wardrobe rides lastCar job mark weather'.split(
      ' ',
    );
  let save = {};
  for (let f of fields) save[f] = S[f];
  save.cars = vehicles.map(({ x, z, yaw, fuel, condition }) => ({ x, z, yaw, fuel, condition }));
  save.mount = vehicles.indexOf(S.ride);
  return save;
}
export function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(storeInfo()));
    return true;
  } catch {
    return false;
  }
}
export function changeHero() {
  if (S.hero) {
    scene.remove(S.hero.root);
    S.hero.root.traverse((o) => {
      if (o.isMesh) o.geometry.dispose();
    });
  }
  S.hero = person({ hero: true, style: S.shirt, cut: S.cut });
}
export function begin(msg, sound) {
  notify = msg;
  chime = sound;
  allCars.push(...vehicles, ...traffic);
  try {
    let saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved && saved.cars.length === vehicles.length) {
      saved.cars.forEach((c, i) => {
        Object.assign(vehicles[i], c);
        syncVehicle(vehicles[i], 0);
      });
      let j = saved.mount;
      delete saved.mount;
      delete saved.cars;
      Object.assign(S, saved);
      relocate(S.x, S.z, S.yaw);
      if (vehicles[j]) S.ride = vehicles[j];
    }
  } catch {}
  changeHero();
  [
    ...neighbours.map(([name, role, line, site, x, z]) => ({
      name,
      role,
      line,
      work: sites.find((s) => s.id === site),
      x,
      z,
    })),
    ...vendors,
  ].forEach((p, i) => {
    p.model = person({
      i,
      female: (i % 2 === 1 && !p.site) || ['Simran', 'Meena'].includes(p.name),
      turban: [2, 10, 18].includes(i),
    });
    p.id = i;
    p.home = { x: p.x, z: p.z };
    p.phase = i;
    p.wait = rand(1.1, 7);
    p.yaw = p.yaw ?? (i % 3 ? 0 : PI);
    p.timer = 0;
    p.mood = 'Out for a walk';
    p.speed = rand(1.04, 1.48);
    p.moving = 0;
    p.path = [];
    locals.push(p);
  });
  step(0);
}
export function money(n) {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}
export function spend(cost) {
  if (S.money < cost) {
    notify('You need ' + money(cost - S.money) + ' more');
    chime('bump');
    return false;
  }
  S.money -= cost;
  chime('buy');
  return true;
}
export function stats(food = 0, energy = 0, fitness = 0) {
  S.food = clamp(S.food + food, 0, 100);
  S.energy = clamp(S.energy + energy, 0, 100);
  S.fitness = clamp(S.fitness + fitness, 0, 100);
}
export function addTime(n) {
  S.minutes += n;
  if (S.minutes >= 1440) {
    S.minutes -= 1440;
    S.day++;
  }
}
export function inSite() {
  return sites.find(
    (s) => (S.x - s.x) * Math.sign(s.x) > -0.13 && Math.abs(S.x - s.x) < 9.76 && Math.abs(S.z - s.z) < 5.33,
  );
}
export function visit(s) {
  let sign = Math.sign(s.x);
  relocate(s.x + sign * 2.05, s.z, (sign * PI) / 2);
  S.pitch = 0.22;
}
export function talkTo(p) {
  let record = S.memory[p.name] || { count: 0, friend: 0, day: 0 };
  record.count++;
  record.friend = Math.min(100, record.friend + 4);
  p.yaw = Math.atan2(S.x - p.x, p.z - S.z);
  p.timer = 3.3;
  S.memory[p.name] = record;
  let line =
    record.count === 1
      ? 'Sat sri akaal! I’m ' + p.name + ', your neighbour.'
      : record.friend >= 25
        ? 'Oye, my friend! Good to see you.'
        : record.day === S.day
          ? 'Back already?'
          : 'Kya haal hai? It’s been a while.';
  record.day = S.day;
  if (p.alert > 0) line = 'Arre, watch the road! That was close.';
  else if (S.minutes > 1200) line += ' Still out this late?';
  else if (S.food < 30) line += ' You look hungry. Grab a paratha.';
  else if (record.chai === S.day) line += ' Thanks for the chai.';
  return line + ' ' + p.line;
}
// Keep a clear path on the road side of the two bus shelters.
function pavementLane(x, z) {
  const stop = x > 0 ? -24 : 26;
  const side = Math.sign(x);
  const margin = clamp((Math.abs(z - stop) - 1.79) / 1.37, 0, 1);
  return side * Math.min(Math.abs(x), 7.794 + margin * 2.4);
}
function routine(p) {
  let hr = S.minutes / 60,
    a = p.home.x < 0 ? -1 : 1,
    site = p.work;
  let inside = false,
    goal;
  if (hr < 7 || hr > 21) {
    goal = p.home;
    p.mood = 'Heading home';
  } else if (hr > 11.8 && hr < 14.4 && a < 0) {
    goal = sites[2];
    p.mood = 'Getting lunch';
    inside = true;
  } else if (hr > 8.5 && hr < 16.25 && Math.sign(site.x) === a) {
    goal = site;
    p.mood = 'Going to work';
    inside = true;
  } else if (hr > 16 && hr < 19.5 && rand() > 0.47) {
    goal = pick(sites.filter((s) => Math.sign(s.x) === a && s.id !== 'home'));
    inside = true;
    p.mood = 'Visiting ' + goal.name;
  } else {
    goal = { x: 8.4 * a, z: rand(-28, 28) };
    p.mood = 'Out for a walk';
  }
  let x = a * rand(7.79, 8.74);
  p.path = [
    { x: pavementLane(x, p.z), z: p.z },
    { x: pavementLane(x, goal.z), z: goal.z },
  ];
  if (inside) p.path.push({ x: a * 13.31, z: goal.z });
  p.wait = rand(4, 12);
  p.returning = false;
}
function brains(dt) {
  for (let p of locals) {
    let d = dist(p, S),
      walk = 0;
    p.timer -= dt;
    p.alert = (p.alert || 0) - dt;
    let panic = S.ride && Math.abs(S.ride.speed) > 2 && d < 5.81;
    if (panic && !p.site) {
      p.alert = 3.7;
      p.timer = 0.78;
      let a = Math.sign(p.x),
        x = clamp(Math.abs(p.x) + dt * 2.38, 7.73, 9.39);
      if (Math.abs(p.x) < 10) p.x = a * x;
      p.yaw = Math.atan2(S.x - p.x, p.z - S.z);
    } else if (!p.site && p.timer <= 0 && d >= 1.74) {
      if (p.path.length) {
        let t = p.path[0],
          dl = dist(p, t),
          ang = Math.atan2(t.x - p.x, p.z - t.z);
        p.yaw += delta(p.yaw, ang) * Math.min(1, dt * 6);
        if (dl < 0.065) p.path.shift();
        else {
          let dx = Math.sin(ang) * p.speed * dt,
            dz = -Math.cos(ang) * p.speed * dt;
          if (Math.abs(p.x) < 9.26 && Math.abs(p.x) > 7.54)
            for (let other of locals) {
              if (other === p || Math.abs(other.z - p.z) > 0.89 || Math.abs(other.x - p.x) > 0.47) continue;
              dx += Math.sign(p.x) * (p.id > other.id ? 1 : -1) * dt * 0.81;
            }
          p.x += dx;
          p.z += dz;
          if (Math.abs(p.x) < 9.23) p.x = Math.sign(p.x) * Math.max(7.79, Math.abs(p.x));
          walk = 0.87;
          p.phase += p.speed * dt * 4.67;
        }
      } else if ((p.wait -= dt) < 0) {
        if (Math.abs(p.x) > 10) {
          p.path.push({ x: Math.sign(p.x) * 8.2, z: p.z });
          p.mood = 'Heading out';
          p.wait = 0.2;
        } else routine(p);
      }
    } else if (d < 2.65 || p.timer > 0)
      p.yaw += delta(p.yaw, Math.atan2(S.x - p.x, p.z - S.z)) * Math.min(1, dt * 7);
    if (!p.site && Math.abs(p.x) < 10) p.x = pavementLane(p.x, p.z);
    let m = p.model;
    m.root.visible = d < 44;
    p.moving = mix(p.moving, walk, Math.min(1, dt * 10));
    if (m.root.visible) {
      m.umbrella.visible = S.weather === 2 && !p.site && Math.abs(p.x) < 9.89;
      m.root.position.set(p.x, floorAt(p.x, p.z), p.z);
      m.root.rotation.y = -p.yaw;
      pose(m, p.phase, p.moving, 0, S.time + p.id, p.timer > 0 ? 'talk' : '');
    }
  }
}
function safety(dt) {
  for (let v of traffic) {
    const f = Math.sin(v.yaw),
      g = -Math.cos(v.yaw);
    let desired = v.cruise;
    const axis = Math.abs(f) > 0.98 ? 1 : Math.abs(g) > 0.98 ? 0 : -1;
    if (axis >= 0 && signalState(S.time, axis) !== 2) {
      const pos = axis ? v.x : v.z,
        direction = axis ? f : g;
      const cross = axis ? 76 * Math.round(pos / 76) : 38 + 76 * Math.round((pos - 38) / 76);
      const gap = (cross - pos) * direction - 9.95 - v.length - v.r;
      // Once a vehicle has committed to a junction it must clear it.
      if (gap >= -0.04 && gap < 16 && gap > (v.speed * v.speed) / 23 - 0.04)
        desired = Math.min(desired, Math.sqrt(8.6 * Math.max(0, gap)), Math.max(0, gap * 2.45));
    }
    let lookout = (x, z, width, len) => {
      let dx = x - v.x,
        dz = z - v.z,
        front = dx * f + dz * g,
        side = Math.abs(dx * g - dz * f);
      if (front > 0 && front < 13 && side < v.r + width + 0.118)
        desired = Math.min(desired, Math.max(0, (front - len - v.length - v.r - width - 0.68) * 1.89));
    };
    if (!S.ride) lookout(S.x, S.z, 0.35, 0.2);
    for (let w of allCars) if (w !== v) lookout(w.x, w.z, w.r, w.length);
    v.braking = desired < v.speed - 0.35 || desired < 0.05;
    v.speed += clamp(desired - v.speed, -13 * dt, 3.28 * dt);
    driveRoute(v, dt);
    v.root.visible = Math.hypot(v.x - S.x, v.z - S.z) < 104;
  }
}
function discs(a, fn) {
  let x = Math.sin(a.yaw) * a.length,
    z = -Math.cos(a.yaw) * a.length;
  fn(a.x - x, a.z - z, a.r);
  fn(a.x, a.z, a.r);
  fn(a.x + x, a.z + z, a.r);
  if (a.bike) {
    fn(a.x + x * 0.5, a.z + z * 0.5, a.r);
    fn(a.x - x * 0.5, a.z - z * 0.5, a.r);
  }
}
export function resolve(actor, r, ride = null, people = true) {
  let px = 0,
    pz = 0;
  function contact(dx, dz, r) {
    let ds = dx * dx + dz * dz;
    if (ds >= r * r) return;
    if (ds < 1e-10) {
      dx = 0.001;
      dz = 0;
      ds = 0.000001;
    }
    let k = r / Math.sqrt(ds) - 1;
    px += dx * k;
    pz += dz * k;
  }
  function test(x, z, radius) {
    for (let w of walls) {
      if (x + px < w.l - radius || x + px > w.r + radius || z + pz < w.t - radius || z + pz > w.b + radius)
        continue;
      if (!ride && actor.y > w.h + 0.11 && w.h < 1.34) continue;
      let a = x + px,
        b = z + pz;
      contact(a - clamp(a, w.l, w.r), b - clamp(b, w.t, w.b), radius);
    }
    for (let v of allCars) {
      if (v === ride || Math.abs(v.x - x) > 4 || Math.abs(v.z - z) > 4) continue;
      discs(v, (u, w, vr) => contact(x + px - u, z + pz - w, radius + vr));
    }
    if (people) for (let p of locals) contact(x + px - p.x, z + pz - p.z, radius + 0.264);
  }
  if (ride) discs(ride, test);
  else test(actor.x, actor.z, r);
  actor.x += px;
  actor.z += pz;
  return Math.hypot(px, pz);
}
export function useRide(v) {
  if (S.ride) {
    v = S.ride;
    if (Math.abs(v.speed) > 1.64) {
      notify('Brake before getting out');
      return;
    }
    let x = Math.cos(v.yaw),
      z = Math.sin(v.yaw);
    for (let d of [v.r + 0.62, -v.r - 0.62, v.r + 1.3, -v.r - 1.3]) {
      let p = { x: v.x + x * d, z: v.z + z * d, y: 0 };
      if (resolve(p, 0.33) > 0.19) continue;
      v.braking = false;
      v.speed = v.lateral = v.steer = v.roll = v.pitch = 0;
      syncVehicle(v, 0);
      relocate(p.x, p.z, v.yaw);
      chime('door');
      save();
      return;
    }
    notify('Park somewhere with room to get out');
    return;
  }
  if (!v) return;
  S.ride = v;
  S.lastCar = vehicles.indexOf(v);
  S.cam = v.yaw;
  S.yaw = v.yaw;
  S.pitch = 0.22;
  S.zoom = 1;
  S.look = 0;
  S.x = v.x;
  S.z = v.z;
  S.vy = 0;
  v.lateral = 0;
  chime('door');
  stopKeys();
}
export function rescue() {
  if (S.ride) {
    let v = S.ride;
    for (let z of [29, 24, -30, 50, -50, 67, -65]) {
      let x = v.bike ? -4.73 : 4.73;
      if (allCars.some((a) => a !== v && Math.hypot(a.x - x, a.z - z) < 3.61)) continue;
      Object.assign(v, {
        x,
        z,
        yaw: 0,
        speed: 0,
        roll: 0,
        pitch: 0,
        heave: 0,
        lateral: 0,
        steer: 0,
        vy: 0,
      });
      v.fuel = Math.max(v.fuel, 8);
      v.condition = Math.max(v.condition, 18);
      syncVehicle(v, 0);
      S.cam = 0;
      S.pitch = 0.21;
      S.x = x;
      S.z = z;
      return;
    }
  }
  relocate(8.32, 20, PI / 2);
}
const input = () => [
  +!!(keys.KeyD || keys.ArrowRight) - +!!(keys.KeyA || keys.ArrowLeft),
  +!!(keys.KeyW || keys.ArrowUp) - +!!(keys.KeyS || keys.ArrowDown),
];
const gravity = 9.81;
function drive(dt, v) {
  let [steer, drive] = input(),
    bike = v.bike,
    brake = keys.Space,
    vel = Math.abs(v.speed),
    rolling = drive === 0 || v.fuel <= 0;
  let old = v.speed,
    startY = floorAt(v.x, v.z),
    ox = v.x,
    oz = v.z;
  // Acceleration is measured in m/s². A grip circle limits the combined
  // longitudinal and lateral loads for the current surface.
  const friction = S.weather === 1 ? 0.944 : S.weather === 0 ? 0.855 : 0.625;
  const limit = gravity * friction,
    condition = 0.38 + (0.62 * v.condition) / 100;
  const reversing = drive * v.speed < -0.12;
  v.braking = !!brake || reversing;
  v.steer +=
    ((steer * (bike ? 0.52 : 0.63)) / (1 + 0.078 * vel) - v.steer) * Math.min(1, dt * (bike ? 6 : 4.9));
  const curvature = Math.tan(v.steer) / (bike ? 1.55 : 2.73);
  const turnDemand = Math.abs(curvature) * vel * vel;
  // Retain steering authority under braking and reduce powered acceleration
  // on a bend. The remaining lateral force sets the minimum corner radius.
  const turnReserve = Math.min(turnDemand, limit * (v.braking ? 0.46 : 0.8));
  const available = Math.sqrt(Math.max(0, limit * limit - turnReserve * turnReserve));
  const drag = 0.155 + (bike ? 0.00125 : 0.00036) * vel * vel;
  const grip = (v.braking ? 5.9 : 10.7) * friction;
  let a;
  if (v.braking) a = -Math.sign(old) * (available + drag);
  else if (rolling) a = -Math.sign(old) * (drag + (bike ? 0.51 : 0.42));
  else {
    // The motor's net thrust tapers as speed rises. Limit thrust on wet asphalt.
    const thrust = (bike ? 8.33 : 6.74) * condition - (vel > 0 ? 0.66 + 0.014 * vel * vel : 0);
    a = drive * clamp(thrust, -available, available);
  }
  v.speed += dt * a;
  if (v.speed * old < 0 && (v.braking || rolling)) v.speed = 0;
  v.speed = clamp(v.speed, -6, (bike ? 20 : 23) * condition);
  const applied = v.braking ? available : Math.min(limit, Math.abs(a));
  const cornerForce = Math.sqrt(Math.max(0, limit * limit - applied * applied));
  const yawLimit = Math.min(1.48, cornerForce / Math.max(0.1, Math.abs(v.speed)));
  const yawRate = clamp(curvature * v.speed, -yawLimit, yawLimit);
  v.yaw += yawRate * dt;
  v.lateral = ((v.lateral || 0) - v.speed * yawRate * dt) * Math.exp(-grip * dt);
  let fx = Math.sin(v.yaw),
    fz = -Math.cos(v.yaw);
  v.x += (fx * v.speed - fz * v.lateral) * dt;
  v.z += (fz * v.speed + fx * v.lateral) * dt;
  let bx = v.x,
    bz = v.z,
    impact = resolve(v, 0, v, false);
  if (impact > 0.0003) {
    let normal = ((v.x - bx) * fx + (v.z - bz) * fz) / impact,
      crash = Math.abs(normal * old);
    if (crash > 2.55 && (!v.bump || S.time > v.bump + 0.65)) {
      v.bump = S.time;
      v.condition = Math.max(1, v.condition - crash * 1.21);
      S.shake = Math.min(0.153, crash * 0.011);
      chime('bump');
    }
    if (normal * old < 0) v.speed *= 1 - 1.15 * normal * normal;
    v.lateral *= 0.39;
    if (Math.hypot(v.x - ox, v.z - oz) < 0.001) v.speed = 0;
  }
  let dy = floorAt(v.x, v.z) - startY;
  v.heave -= dy;
  v.vy += (-v.heave * 112 - 14 * v.vy) * dt;
  v.heave += v.vy * dt;
  v.roll = mix(
    v.roll,
    clamp(yawRate * vel * 0.027, -0.42, 0.42) * (bike ? -1 : 0.146),
    Math.min(1, dt * 7.1),
  );
  v.pitch = mix(v.pitch, clamp(a * 0.0045, -0.062, 0.053), Math.min(1, dt * 6));
  v.fuel = Math.max(0, v.fuel - vel * dt * (bike ? 0.005 : 0.008));
  S.x = v.x;
  S.z = v.z;
  S.yaw = v.yaw;
  S.y = floorAt(v.x, v.z) + Math.max(0, v.heave);
  syncVehicle(v, dt);
  if (S.time > (S.look || 0) && vel > 0.25) S.cam += delta(S.cam, v.yaw) * (1 - Math.exp(-4.54 * dt));
  S.hero.root.visible = bike;
  if (bike) {
    S.hero.root.position.set(S.x - fx * 0.18, S.y - 0.091, S.z - fz * 0.18);
    S.hero.root.rotation.set(0, -v.yaw, v.roll, 'YXZ');
    pose(S.hero, 0, 0, 0, S.time, 'bike');
  }
}
function walk(dt) {
  let [right, ahead] = input(),
    len = Math.hypot(right, ahead),
    run = (keys.ShiftLeft || keys.ShiftRight) && S.energy > 2 && S.food > 2 && len > 0;
  let grounded = S.y <= floorAt(S.x, S.z) + 0.033;
  let speed = (run ? 5.79 + S.fitness * 0.011 : 2.82) / Math.max(1, len);
  if (S.exercise > 0) {
    right = ahead = len = 0;
  }
  let x = (Math.sin(S.cam) * ahead + Math.cos(S.cam) * right) * speed,
    z = (-Math.cos(S.cam) * ahead + Math.sin(S.cam) * right) * speed;
  let k = 1 - Math.exp(-(grounded ? 13 : 4.1) * dt);
  S.vx = mix(S.vx, x, k);
  S.vz = mix(S.vz, z, k);
  const px = S.x,
    pz = S.z;
  S.x += S.vx * dt;
  S.z += S.vz * dt;
  if (len) S.yaw += delta(S.yaw, Math.atan2(x, -z)) * (1 - Math.exp(-13 * dt));
  resolve(S, 0.292);
  let floor = floorAt(S.x, S.z);
  S.vy -= gravity * dt;
  S.y += S.vy * dt;
  if (S.y <= floor) {
    S.y = floor;
    S.vy = 0;
  }
  let v = dt > 0 ? Math.min(Math.hypot(S.x - px, S.z - pz) / dt, Math.hypot(S.vx, S.vz)) : 0;
  S.walk = mix(S.walk, clamp(v * 0.49, 0, 1), k);
  S.run = mix(S.run, run ? 1 : 0, k);
  S.phase += v * dt * (3.63 - 1.49 * S.run);
  if (run) stats(-0.145 * dt, -0.66 * dt);
  if (v > 1 && grounded && Math.floor(S.phase / PI) !== S.lastStep) {
    chime('step');
    S.lastStep = Math.floor(S.phase / PI);
  }
  let p = S.hero;
  p.root.visible = true;
  p.root.position.set(S.x, S.y, S.z);
  p.root.rotation.set(0, -S.yaw, 0);
  let exercising = S.exercise > 0;
  pose(
    p,
    S.phase,
    S.walk,
    S.run,
    S.time,
    exercising ? 'gym' : S.y > floor + 0.08 ? 'jump' : '',
    exercising ? (1 - Math.cos(S.exercise * Math.PI * 2)) * 0.5 : 0,
  );
  if (exercising) {
    S.exercise -= dt;
    if (S.exercise <= 0) {
      stats(-6, -13, 6);
      notify('Set complete   ·   Fitness +6');
      save();
    }
  }
}
export function jump() {
  if (!S.ride && S.y < floorAt(S.x, S.z) + 0.03 && S.exercise <= 0 && S.energy > 1) {
    S.vy = Math.sqrt(2 * gravity * 0.54);
    stats(0, -0.9);
  }
}
export function step(dt) {
  S.time += dt;
  addTime(dt * 0.59);
  stats(-dt * 0.072, dt * (S.ride ? 0.048 : -0.014));
  if (keys.KeyQ || keys.KeyZ) {
    S.cam += ((keys.KeyQ ? -1 : 0) + (keys.KeyZ ? 1 : 0)) * dt * 2.3;
    S.look = S.time + 1.3;
  }
  safety(dt);
  brains(dt);
  if (S.ride) drive(dt, S.ride);
  else walk(dt);
  for (let [i, b] of birds.entries()) {
    let t = S.time * 0.17 + 0.117 * i;
    b.a.position.set(Math.sin(t) * 22 + 4, 9 + i * 0.491 + Math.sin(t * 3), Math.cos(t) * 21 - 11);
    b.a.rotation.y = -PI / 2 + t;
    b.wings.forEach((w, j) => (w.rotation.z = Math.sin(t * 41 + i) * 0.5 * (j > 0 ? 1 : -1)));
  }
  if (S.mark && dist(S, S.mark) < 2.8) S.mark = null;
  S.shake *= Math.exp(-6 * dt);
  if (!S.shake) S.shake = 0;
}
export function context() {
  let s = inSite(),
    v = vehicles
      .filter((a) => dist(a, S) < (a.bike ? 2.36 : 3.38))
      .sort((a, b) => dist(a, S) - dist(b, S))[0],
    p = locals.filter((a) => !a.site && dist(a, S) < 2.23).sort((a, b) => dist(a, S) - dist(b, S))[0];
  if (S.job && dist(S, S.job) < 4.1)
    return { type: 'deliver', name: 'Deliver order  ·  +' + money(S.job.pay) };
  if (S.ride) return { type: 'exit', name: 'Get off' };
  if (s) return { type: 'shop', name: s.id === 'home' ? 'At home' : s.name, s };
  let entrance = sites.find((a) => Math.abs(a.z - S.z) < 1.78 && Math.abs(S.x - a.x) < 2.21);
  if (v) return { type: 'vehicle', name: v.bike ? 'Ride motorbike' : 'Drive SUV', v };
  if (p) return { type: 'talk', name: 'Talk to ' + p.name, p };
  if (entrance) return { type: 'enter', name: 'Enter ' + entrance.name, s: entrance };
  if (Math.hypot(S.x - 7.06, S.z - 1.93) < 2.25) return { type: 'chai', name: 'Masala chai  ·  ₹15' };
  return null;
}
