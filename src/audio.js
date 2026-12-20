import { S, inSite, keys } from './sim.js';
import { traffic } from './motors.js';
let ctx,
  gain,
  engine,
  volume,
  drizzle,
  hiss,
  road,
  passingPan,
  passingVehicle,
  passingVolume,
  noise,
  muted = false;
function noiseLoop(freq, q, mode) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    level = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  level.gain.value = 0;
  filter.type = mode;
  filter.frequency.value = freq;
  filter.Q.value = q;
  src.connect(filter).connect(level).connect(gain);
  src.start(0, Math.random());
  return level;
}
function ambience() {
  // One looping noise buffer is filtered separately for tyres, rain and road noise.
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  drizzle = noiseLoop(1810, 0.38, 'bandpass');
  hiss = noiseLoop(3370, 0.71, 'highpass');
  road = noiseLoop(290, 1.5, 'lowpass');
  passingVehicle = ctx.createOscillator();
  passingVehicle.type = 'triangle';
  passingPan = ctx.createStereoPanner();
  passingVolume = ctx.createGain();
  passingVolume.gain.value = 0;
  passingVehicle.connect(passingVolume).connect(passingPan).connect(gain);
  passingVehicle.start();
}
function streetSound(t, paused) {
  const indoors = !!inSite(),
    rain = S.weather === 2;
  const ride = S.ride,
    speed = Math.abs(ride?.speed || 0);
  const outdoors = paused ? 0 : indoors ? 0.18 : 1;
  const fade = (g, x) => g.gain.setTargetAtTime(x, t, 0.16);
  let loudest = 0,
    pitch = 61,
    pan = 0,
    passing = 0;
  const sx = Math.sin(S.cam),
    sz = Math.cos(S.cam);
  if (!paused)
    for (const v of traffic) {
      const dx = v.x - S.x,
        dz = v.z - S.z,
        d = Math.hypot(dx, dz);
      if (d > 31) continue;
      const near = 1 / (1 + d * d * 0.029);
      const level = near * (0.19 + Math.abs(v.speed) * 0.095);
      passing += level;
      if (level <= loudest) continue;
      const r = Math.max(d, 0.5);
      // Project the nearest engine onto the camera's right axis and offset pitch with closing speed.
      loudest = level;
      pan = Math.max(-1, Math.min(1, (dx * sz + dz * sx) / r));
      const approach = ((dz * Math.cos(v.yaw) - dx * Math.sin(v.yaw)) * v.speed) / r;
      pitch = (v.type === 'auto' ? 64 : 39) + Math.abs(v.speed) * 3.6 + approach * 0.45;
    }
  passingVehicle.frequency.setTargetAtTime(pitch, t, 0.105);
  passingPan.pan.setTargetAtTime(pan, t, 0.127);
  fade(passingVolume, outdoors * loudest * 0.099);
  fade(drizzle, rain * outdoors * (0.079 + 0.009 * Math.sin(0.55 * t)));
  fade(road, outdoors * (0.033 + Math.min(0.16, 0.109 * passing) + speed * 0.007));
  fade(
    hiss,
    outdoors * ((rain ? 0.021 : 0) + (S.weather !== 1 ? 0.027 : 0.008) * (passing + speed * 0.038)),
  );
}
export function startSound() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
    gain = ctx.createGain();
    gain.gain.value = muted ? 0 : 0.25;
    gain.connect(ctx.destination);
    volume = ctx.createGain();
    volume.gain.value = 0;
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 34;
    let filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 246;
    engine.connect(filter).connect(volume).connect(gain);
    engine.start();
    ambience();
  } catch {
    if (ctx) ctx.close().catch(() => {});
    ctx = null;
  }
}
export function toggleSound() {
  muted = !muted;
  if (gain) gain.gain.value = muted ? 0 : 0.25;
  return muted;
}
let lastBird = 0;
export function soundStep(paused) {
  if (!ctx) return;
  let v = S.ride,
    t = ctx.currentTime;
  streetSound(t, paused);
  const throttle = keys.KeyW || keys.ArrowUp;
  volume.gain.setTargetAtTime(paused || !v ? 0 : throttle ? 0.204 : 0.129, t, 0.091);
  if (v)
    engine.frequency.setTargetAtTime(
      (v.bike ? 47 : 31) +
        Math.abs(v.speed) * (v.bike ? 4.5 : 3.35) +
        (throttle ? 11 : 0) +
        Math.sin(t * 13) * 1.22,
      t,
      0.08,
    );
  if (
    !paused &&
    S.time - lastBird > 9 &&
    S.minutes < 1140 &&
    S.minutes > 380 &&
    !inSite() &&
    S.weather !== 2
  ) {
    lastBird = S.time + Math.random() * 8;
    tone(2090, 3180, 0.108, 0.031, 'sine');
    tone(2460, 1870, 0.15, 0.026, 'sine', 0.17);
  }
}
function tone(a, b, d, am, type = 'sine', delay = 0) {
  if (!ctx) return;
  let g = ctx.createGain(),
    o = ctx.createOscillator(),
    t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  g.gain.setValueAtTime(am, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(gain);
  o.start(t);
  o.stop(t + d);
}
export function chime(k) {
  if (k === 'buy') {
    tone(659, 659, 0.149, 0.18);
    tone(988, 988, 0.254, 0.158, 'sine', 0.08);
  }
  if (k === 'door') tone(96, 28, 0.232, 0.42, 'triangle');
  if (k === 'bump') tone(177, 31, 0.344, 0.36, 'sawtooth');
  if (k === 'step' && ctx && noise) {
    const wet = !inSite() && S.weather !== 1,
      t = ctx.currentTime;
    let src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      f = ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.value = (wet ? 1320 : 641) + Math.random() * 200;
    filter.Q.value = 0.6;
    f.gain.setValueAtTime(wet ? 0.16 : 0.11, t);
    f.gain.exponentialRampToValueAtTime(0.0001, t + (wet ? 0.21 : 0.13));
    src.buffer = noise;
    src.connect(filter).connect(f).connect(gain);
    src.start(t, Math.random() * 2, 0.22);
    tone(91 + Math.random() * 28, 39, 0.132, 0.2, 'triangle');
  }
  if (k === 'horn') {
    tone(354, 345, 0.42, 0.15, 'sawtooth');
    tone(451, 446, 0.39, 0.148, 'triangle');
  }
}
