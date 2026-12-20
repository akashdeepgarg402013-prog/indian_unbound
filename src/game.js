import { rotateFixtures } from './details.js';
import { photograph } from './optics.js';
import { atmosphere, weather } from './atmosphere.js';
import { T, V, scene, camera, renderer, startEngine, lighting, clamp, PI, sunVec } from './engine.js';
import { createCity, walls, sites, jobs, lamps, showSignals } from './city.js';
import { createMotors, vehicles, traffic } from './motors.js';
import {
  S,
  begin,
  step,
  keys,
  locals,
  stopKeys,
  jump,
  visit,
  save,
  context,
  inSite,
  useRide,
  relocate,
} from './sim.js';
import {
  initUI,
  $,
  toast,
  modal,
  act,
  arcadeKey,
  navigateOptions,
  playArcade,
  hud,
  close,
  pause,
  mapMenu,
  fast,
  hideUI,
  dirty,
  clearDirty,
} from './ui.js';
import { chime, startSound, soundStep } from './audio.js';
let studio = location.hash === '#studio',
  prev = 0,
  autosaved = 0,
  cameraZoom = 0,
  lastCameraTick = -1,
  prevMode = null;
const focus = V(),
  back = V(),
  lightPool = [];
function fit() {
  camera.aspect = innerWidth / innerHeight;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      fast ? 0.79 : 1.35,
      Math.sqrt((fast ? 990000 : 2450000) / innerWidth / innerHeight),
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
  camera.updateProjectionMatrix();
  if (modal && !studio && window.ready) render(true);
}
function follow() {
  let v = S.ride,
    bike = v?.bike,
    indoors = inSite(),
    sin = Math.sin(S.cam),
    cos = Math.cos(S.cam);
  let length = (v ? (bike ? 5.37 : 7.36) : indoors ? 2.9 : 3.54) * S.zoom,
    tilt = S.pitch + (v ? 0.035 : 0);
  let off = v ? 0 : indoors ? 0.285 : 0.453;
  let elapsed = S.time - lastCameraTick;
  lastCameraTick = S.time;
  // Track a little of the player's vertical motion without moving the horizon on every step.
  let sway = v ? 0 : Math.sin(S.phase) * S.walk * 0.022;
  let bob = v ? v.heave * 0.18 : Math.sin(2 * S.phase) * S.walk * (0.011 + 0.014 * S.run);
  off += sway;
  focus.set(S.x + off * cos, S.y + (v ? (bike ? 1.19 : 1.34) : 1.295), S.z + off * sin);
  focus.y += bob;
  back.set(-sin * Math.cos(tilt), Math.sin(tilt), cos * Math.cos(tilt));
  // Shorten the camera arm at the nearest wall. Ignore narrow posts to prevent abrupt zooms.
  for (let w of walls) {
    if (
      !w.cam ||
      Math.abs(w.x - S.x) > w.w * 0.5 + length + 1 ||
      Math.abs(w.z - S.z) > w.d * 0.5 + length + 1
    )
      continue;
    let dx = Math.abs(back.x) < 1e-6 ? 0.000001 : back.x,
      dz = Math.abs(back.z) < 1e-6 ? 0.000001 : back.z;
    let l = (w.l - 0.1 - focus.x) / dx,
      r = (w.r + 0.1 - focus.x) / dx,
      t = (w.t - 0.1 - focus.z) / dz,
      b = (w.b + 0.1 - focus.z) / dz;
    let hit = Math.max(Math.min(l, r), Math.min(t, b));
    if (
      hit >= 0 &&
      hit < length &&
      hit <= Math.min(Math.max(l, r), Math.max(t, b)) &&
      focus.y + back.y * hit < w.h + 0.16
    )
      length = Math.max(0.12, hit - 0.074);
  }
  if (indoors && back.y > 0) length = Math.min(length, (3.31 - focus.y) / back.y);
  if (prevMode !== v || elapsed < 0 || elapsed > 0.25 || cameraZoom === 0) cameraZoom = length;
  prevMode = v;
  cameraZoom = Math.min(length, cameraZoom + (length - cameraZoom) * (1 - Math.exp(-elapsed * 8.2)));
  length = cameraZoom;
  camera.position.copy(focus).addScaledVector(back, length);
  camera.position.y = Math.max(camera.position.y, 0.35);
  if (S.shake) camera.position.x += S.shake * Math.sin(S.time * 112);
  camera.lookAt(focus);
  S.hero.root.visible = (!v || bike) && length > 0.812;
  let fov =
    (camera.aspect < 0.88 ? 72 : indoors ? 57 : 53.5) +
    (v ? 5 + Math.min(8, Math.abs(v.speed) * 0.39) : S.run * 2.4);
  if (v) camera.rotateZ(v.roll * (bike ? -0.105 : 0.19));
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}
function render(force = false) {
  follow();
  let night = S.minutes > 1105 || S.minutes < 394;
  const shop = inSite();
  if (shop) {
    for (let i = 0; i < 2; i++) {
      let l = lightPool[i];
      l.position.set(shop.x + Math.sign(shop.x) * (i ? 7.36 : 2.68), 3.19, shop.z + (i ? 1.54 : -1.54));
      l.intensity = night ? 27 : 15;
      l.color.set(
        shop.id === 'cafe' ? (i ? 0x829bff : 0xf5a7ff) : shop.id === 'home' ? 0xffc58b : 0xffe5c4,
      );
    }
  } else if (night) {
    let sorted = lamps.map((p) => [p, Math.hypot(p.x - S.x, p.z - S.z)]).sort((a, b) => a[1] - b[1]);
    for (let j = 0; j < lightPool.length; j++) {
      let l = lightPool[j],
        p = sorted[j][0];
      l.position.set(p.x, p.y, p.z);
      l.color.set(0xffba70);
      l.intensity = 96;
    }
  } else for (let l of lightPool) l.intensity = 0;
  rotateFixtures(S.time, S.minutes);
  showSignals(S.time);
  weather(fast);
  lighting(S.minutes / 60, focus, force, fast, S.weather === 2);
  photograph(fast, S.minutes / 60, shop, S.weather === 2, sunVec);
  hud();
  clearDirty();
}
function advance(dt) {
  let n = Math.max(1, Math.ceil(dt * 72));
  for (let j = 0; j < n; j++) step(dt / n);
}
function frame(t) {
  let dt = Math.min(0.097, Math.max(0, (t - prev) / 1000));
  prev = t;
  if (!document.hidden) {
    if (!modal) {
      advance(dt);
      render();
      if (S.time - autosaved > 8) {
        autosaved = S.time;
        save();
      }
    } else {
      if (dirty) render(true);
      playArcade(dt);
    }
    soundStep(!!modal);
  }
  requestAnimationFrame(frame);
}
function input() {
  addEventListener('resize', fit);
  let dragging = false;
  let c = $('world');
  c.onpointerdown = (e) => {
    if (modal) return;
    dragging = { x: e.clientX, y: e.clientY };
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (!dragging || modal) return;
    let k = e.pointerType === 'touch' ? 0.0061 : 0.0048;
    S.cam += (e.clientX - dragging.x) * k;
    S.pitch = clamp(S.pitch + (e.clientY - dragging.y) * k * 0.62, -0.095, 0.81);
    S.look = S.time + 1.39;
    dragging = { x: e.clientX, y: e.clientY };
  };
  c.onlostpointercapture = () => (dragging = false);
  c.onwheel = (e) => {
    if (!modal) S.zoom = clamp(S.zoom + Math.sign(e.deltaY) * 0.11, 0.72, 1.4);
  };
  c.oncontextmenu = (e) => e.preventDefault();
  addEventListener('pointerdown', startSound, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    startSound();
    let code = e.code;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) e.preventDefault();
    if (e.repeat) return;
    if (code === 'Escape' || code === 'KeyP') {
      modal ? close() : pause();
      return;
    }
    if (code === 'KeyM') {
      if (modal === 'map') close();
      else if (!modal || modal === 'pause') mapMenu();
      return;
    }
    if (modal) {
      if (modal === 'arcade') arcadeKey(code);
      else if (code === 'KeyE') close();
      else if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        (code === 'Enter' && document.activeElement?.tagName !== 'BUTTON')
      ) {
        e.preventDefault();
        navigateOptions(code);
      }

      return;
    }
    keys[code] = true;
    if (code === 'KeyE') act();
    if (code === 'KeyF') {
      if (S.ride || context()?.type === 'vehicle') useRide(S.ride || context().v);
      else toast('Stand near a parked car or bike');
    }
    if (code === 'Space') jump();
    if (code === 'KeyH' && S.ride) chime('horn');
    if (code === 'KeyV') {
      S.cam = S.yaw;
      S.pitch = 0.207;
      S.zoom = 1;
    }
    if (code === 'KeyU') hideUI();
  });
  const throttle = $('run');
  throttle.onpointerdown = (e) => {
    e.preventDefault();
    throttle.setPointerCapture(e.pointerId);
    keys[S.ride ? 'KeyW' : 'ShiftLeft'] = true;
  };
  throttle.onlostpointercapture = () => (keys.KeyW = keys.ShiftLeft = false);
  addEventListener('keyup', (e) => (keys[e.code] = false));
  addEventListener('blur', () => {
    stopKeys();
    dragging = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!modal && !studio) pause();
      stopKeys();
      soundStep(true);
      if (!window.resetting) save();
    }
  });
  addEventListener('pagehide', () => {
    if (!window.resetting) save();
  });
}
async function boot() {
  await startEngine();
  document.body.style.fontFamily = 'dm,dev,sans-serif';
  fit();
  $('boot').querySelector('p').textContent = 'Opening the market…';
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  createCity();
  createMotors();
  initUI();
  begin(toast, chime);
  atmosphere();
  input();
  for (let i = 0; i < 2; i++) {
    let lamp = new T.PointLight(0xffba70, 0, 16, 1.84);
    lightPool.push(lamp);
    scene.add(lamp);
  }
  $('boot').style.display = 'none';
  if (studio) {
    Object.assign(window, {
      G: {
        startSound,
        soundStep,
        S,
        vehicles,
        traffic,
        locals,
        sites,
        jobs,
        keys,
        context,
        act,
        advance,
        render,
        relocate,
        visit,
        save,
        hud,
        useRide,
        stopKeys,
        close,
        step,
        modal: () => modal,
        renderer,
      },
      check: (dt = 0, snap = false) => {
        if (!modal) advance(dt);
        render(snap);
        if (snap) return renderer.domElement.toDataURL('image/jpeg', 0.94);
      },
    });
  } else {
    render(true);
    prev = performance.now();
    requestAnimationFrame(frame);
  }
  window.ready = true;
}
boot().catch((e) => {
  console.error(e.stack);
  $('boot').style.display = 'flex';
  $('boot').querySelector('p').textContent =
    'Unable to start. Use Chrome or Edge with WebGL 2 and graphics acceleration enabled. ' + e.message;
});
