import { skies } from './atmosphere.js';
import { PI, tau, clamp, dist, rand } from './engine.js';
import { sites, trees, mapBuildings, jobs } from './city.js';
import {
  S,
  locals,
  keys,
  save,
  changeHero,
  visit,
  spend,
  stats,
  addTime,
  context,
  money,
  talkTo,
  inSite,
  useRide,
  rescue,
  stopKeys,
  jump,
  relocate,
} from './sim.js';
import { vehicles } from './motors.js';
import { toggleSound, chime } from './audio.js';
export const $ = (id) => document.getElementById(id);
const pin =
  '<path d="M19 10c0 4.6-7 11-7 11s-7-6.4-7-11a7 7 0 1 1 14 0zm-4.5 0a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0"/>';
const icon = (paths, w = 16) =>
  '<svg width="' +
  w +
  '" height="' +
  w +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
  paths +
  '</svg>';
const clock = icon('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>');
const bolt = icon('<path d="M14 2L4 14h7l-1 8 10-12h-7z" fill="currentColor" />', 14);
const food = icon('<path d="M3 3v5q0 3 4 3t4-3V3M7 3v18M19 21V3q-5 2-4 10h4"/>', 14);
export let modal = '',
  fast = false,
  hidden = false,
  dirty = true;
let lastMessage = 0,
  arc = null,
  lastTip = '',
  muted = false;
let helpUntil = 6.5,
  previousVehicle = false,
  lastArea = '',
  areaUntil = 0;
const displayKey = 'india-unbound.display.v2';
let display = { shaded: false, minimal: false, tips: true, fast: false, muted: false };
try {
  Object.assign(display, JSON.parse(localStorage.getItem(displayKey) || '{}'));
} catch {}
fast = !!display.fast;
if (display.muted) muted = toggleSound();
function preferences() {
  document.body.classList.toggle('contrast', display.shaded);
  document.body.classList.toggle('minimal', display.minimal);
  try {
    localStorage.setItem(displayKey, JSON.stringify(display));
  } catch {}
}
function flip(key) {
  display[key] = !display[key];
  preferences();
  if (key === 'tips') helpUntil = S.time + 6.5;
  settings();
}
function hiddenLabel(node, quiet) {
  if (node.classList.contains('quiet') !== quiet) node.classList.toggle('quiet', quiet);
}

export function clearDirty() {
  dirty = false;
}
export function toast(msg) {
  $('pop').textContent = msg;
  lastMessage = S.time;
}
export function initUI() {
  preferences();
  $('menu').addEventListener('click', (e) => {
    if (e.target === $('menu') && modal !== 'arcade') close();
  });
  $('hud').innerHTML =
    '<div id="place"><div>' +
    icon(pin, 23) +
    '</div><div><b id="location"></b><small id="area"></small></div></div>' +
    '<div id="wallet"><span>' +
    clock +
    '<span id="clock"></span></span><i></i><span id="rupee"></span></div>' +
    '<div id="gps"><canvas id="radar" width="360" height="360" title="District map [M]"></canvas><div id="meters"><div class="meter" title="Energy">' +
    bolt +
    '<span class="track"><i id="stamina"></i></span></div><div class="meter" title="Food">' +
    food +
    '<span class="track"><i id="full"></i></span></div></div></div><div id="hint"></div><div id="tip"></div><div id="pop"></div><div id="nav"></div><div id="speed"></div><div id="pause"><button id="menuBtn" aria-label="Pause and options" title="Options (Esc)"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M8 5v14M16 5v14"/></svg></button><button id="mapBtn" title="Map (M)" aria-label="District map"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17"/></svg></button></div>';
  $('touch').innerHTML =
    '<div id="pad"><div id="nub"></div></div><button id="run">RUN</button><button id="jump">JUMP</button><button id="act">USE</button>';
  $('menuBtn').onclick = pause;
  $('mapBtn').onclick = $('radar').onclick = mapMenu;
  $('act').onclick = $('hint').onclick = act;
  for (let [id, key] of [
    ['run', 'ShiftLeft'],
    ['jump', 'Space'],
  ]) {
    $(id).onpointerdown = (e) => {
      e.preventDefault();
      $(id).setPointerCapture(e.pointerId);
      keys[key] = true;
      if (id === 'jump') jump();
    };
    $(id).onlostpointercapture = () => (keys[key] = false);
  }
  let pad = $('pad'),
    moving = false;
  pad.onpointerdown = (e) => {
    moving = true;
    pad.setPointerCapture(e.pointerId);
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (!moving) return;
    let r = pad.getBoundingClientRect(),
      dx = e.clientX - r.x - r.width / 2,
      dy = e.clientY - r.y - r.height / 2,
      scale = Math.min(1, 46 / Math.hypot(dx, dy));
    $('nub').style.transform = 'translate(' + dx * scale + 'px,' + dy * scale + 'px)';
    keys.KeyA = dx < -11;
    keys.KeyD = dx > 11;
    keys.KeyW = dy < -11;
    keys.KeyS = dy > 11;
  };
  pad.onlostpointercapture = () => {
    moving = false;
    $('nub').style.transform = '';
    keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = false;
  };
}
function drawMap(cv, full = false) {
  const ctx = cv.getContext('2d'),
    w = cv.width,
    h = cv.height,
    scale = full ? 3.4 : 5.13,
    ox = full ? 0 : S.x,
    oz = full ? 0 : S.z;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#162428';
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w * 0.5, h * 0.5);
  if (!full) ctx.rotate(-S.cam);
  ctx.scale(scale, scale);
  ctx.translate(-ox, -oz);
  ctx.fillStyle = '#455353';
  ctx.fillRect(-92, -128, 184, 256);
  ctx.fillStyle = '#4b7857';
  ctx.fillRect(37, -30, 29, 60);
  ctx.fillStyle = '#28383a';
  for (let b of mapBuildings) ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  ctx.fillStyle = '#89938e';
  for (let x of [-76, 0, 76]) ctx.fillRect(x - 5, -125, 10, 250);
  for (let z of [-114, -38, 38, 114]) ctx.fillRect(-89, z - 5, 178, 10);
  ctx.fillStyle = '#afb9ac';
  for (let x of [-76, 0, 76]) ctx.fillRect(x - 0.17, -125, 0.34, 250);
  for (let z of [-114, -38, 38, 114]) ctx.fillRect(-89, z - 0.17, 178, 0.34);
  ctx.fillStyle = '#547057';
  for (let p of trees) {
    ctx.beginPath();
    ctx.arc(p.x, p.z, 1.42, 0, tau);
    ctx.fill();
  }
  let to = S.job || S.mark;
  if (to) {
    ctx.strokeStyle = '#ffbc4e';
    ctx.lineWidth = 1.13;
    ctx.setLineDash([1.47, 1]);
    ctx.beginPath();
    ctx.moveTo(S.x, S.z);
    ctx.lineTo(to.x, to.z);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function dot(p, letter, col, size = full ? 4.5 : 2.51) {
    ctx.save();
    ctx.translate(p.x, p.z);
    if (!full) ctx.rotate(S.cam);
    ctx.fillStyle = col;
    ctx.strokeStyle = '#182224';
    ctx.lineWidth = 0.49;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, tau);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0c2022';
    ctx.font = size * 1.52 + 'px dm';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 0, 0.21);
    ctx.restore();
  }
  if (!full) for (let p of locals) if (!p.site) dot(p, '', '#f9eada', 0.74);
  for (let v of vehicles) if (v !== S.ride) dot(v, '', '#84dded', full ? 1.92 : 1.36);
  for (let p of sites) dot({ x: p.x * 1.4, z: p.z }, p.icon, p.id === 'home' ? '#83e5bb' : '#ffdc95');
  if (to) dot(to, '!', '#ff962e', full ? 5 : 3.25);
  ctx.save();
  ctx.translate(S.x, S.z);
  ctx.rotate(S.ride ? S.ride.yaw : S.cam);
  ctx.fillStyle = 'white';
  ctx.strokeStyle = '#15262a';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -3.73);
  ctx.lineTo(2.88, 3.26);
  ctx.lineTo(0, 2.24);
  ctx.lineTo(-2.88, 3.26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  let angle = full ? 0 : -S.cam;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '24px dm';
  ctx.fillStyle = '#fff';
  ctx.fillText('N', w / 2 + Math.sin(angle) * (w * 0.5 - 25), h / 2 - Math.cos(angle) * (h * 0.5 - 25));
}
// Avoid replacing a live prompt while a pointer is held on a key label.
const lastDrawn = new Map();
function content(id, value, markup = false) {
  if (lastDrawn.get(id) === value) return;
  lastDrawn.set(id, value);
  const node = $(id);
  if (markup) node.innerHTML = value;
  else node.textContent = value;
}
let lastMapTime = -1;
export function hud() {
  if (hidden || modal) return;
  const v = S.ride,
    s = inSite(),
    p = context(),
    to = S.job || S.mark;
  let name = s
    ? s.name
    : Math.abs(S.z) > 42
      ? S.z < 0
        ? 'North Market'
        : 'Shanti Enclave'
      : S.x > 34
        ? 'Nehru Park'
        : 'Gulmohar Nagar';
  if (name !== lastArea) {
    lastArea = name;
    areaUntil = S.time + 5.2;
    $('location').textContent = name.toUpperCase();
  }
  hiddenLabel($('place'), S.time > areaUntil);
  if (!!v !== previousVehicle) {
    previousVehicle = !!v;
    helpUntil = v ? S.time + 4 : 0;
  }
  const prompt = p && p.type !== 'exit';
  hiddenLabel($('tip'), !display.tips || S.time > helpUntil || !!prompt || S.exercise > 0);
  $('hud').classList.toggle('driving', !!v);
  $('hud').classList.toggle('routing', !!to);
  $('hud').classList.toggle('inside', !!s);

  content('area', 'PUNJAB   /   DAY ' + String(S.day).padStart(2, '0'));
  content(
    'clock',
    String(Math.floor(S.minutes / 60)).padStart(2, '0') +
      ':' +
      String(Math.floor(S.minutes % 60)).padStart(2, '0'),
  );
  content('rupee', money(S.money));
  $('stamina').style.width = S.energy + '%';
  $('full').style.width = S.food + '%';
  if ($('pop').firstChild && S.time - lastMessage > 3.53) $('pop').textContent = '';
  if (S.exercise > 0) content('hint', 'Training   ·   ' + Math.ceil(S.exercise) + ' reps left');
  else content('hint', prompt ? '<kbd>E</kbd>' + p.name : '', true);
  content(
    'nav',
    to
      ? '<b>' +
          to.name +
          ' &nbsp; ' +
          Math.ceil(dist(to, S)) +
          ' m</b><small>' +
          (S.job ? 'Deliver groceries  ·  ' + money(S.job.pay) : 'Waypoint') +
          '</small>'
      : '',
    true,
  );
  if (v)
    content(
      'speed',
      '<strong>' +
        Math.round(Math.abs(v.speed) * 3.6) +
        '</strong> <i>KM/H</i><div>' +
        (v.speed < -0.1 ? 'R' : 'D') +
        ' <em>Fuel ' +
        Math.ceil(v.fuel) +
        '%</em> Body ' +
        Math.ceil(v.condition) +
        '%</div>',
      true,
    );
  else content('speed', '');
  let tip = v ? 'ride' : 'start';
  if (tip !== lastTip) {
    let list = v
      ? [
          ['W S', 'Drive'],
          ['A D', 'Steer'],
          ['Space', 'Brake'],
          ['F', 'Exit'],
        ]
      : [
          ['WASD', 'Move'],
          ['Drag', 'Look'],
          ['Shift', 'Run'],
          ['E', 'Interact'],
          ['M', 'Map'],
        ];

    $('tip').innerHTML = list
      .map(([key, text]) => '<span><kbd>' + key + '</kbd>' + text + '</span>')
      .join('');
    lastTip = tip;
    $('jump').textContent = v ? 'BRAKE' : 'JUMP';
    $('act').textContent = v ? 'EXIT' : 'USE';
    $('run').textContent = v ? 'GAS' : 'RUN';
  }
  if ((!display.minimal || v || to) && (!s || to) && (lastMapTime < 0 || S.time - lastMapTime > 1 / 24)) {
    lastMapTime = S.time;
    drawMap($('radar'));
  }
}
export function close() {
  modal = '';
  arc = null;
  $('menu').innerHTML = '';
  $('hud').style.display = hidden ? 'none' : '';
  $('touch').style.visibility = hidden ? 'hidden' : '';
  stopKeys();
  save();
  dirty = true;
}
function panel(id, tag, title, body, items, big = false) {
  modal = id;
  $('menu').dataset.screen = id;
  stopKeys();
  dirty = true;
  $('hud').style.display = 'none';
  $('touch').style.visibility = 'hidden';
  $('menu').innerHTML =
    '<section role="dialog" aria-modal="true" aria-label="' +
    title +
    '" class="card ' +
    (big ? 'big' : '') +
    '"><button class="close" aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path d="M4 4L20 20 M4 20L20 4"/></svg></button><span class="tag">' +
    tag +
    '</span><h1>' +
    title +
    '</h1>' +
    body +
    '<div id="buttons" class="actions"></div><footer><span>' +
    money(S.money) +
    '</span><span>Energy ' +
    Math.round(S.energy) +
    '</span><span>Food ' +
    Math.round(S.food) +
    '</span><span>Fitness ' +
    S.fitness +
    '</span></footer></section>';
  $('menu').querySelector('.close').onclick = close;
  for (let arr of items) addButton($('buttons'), arr);
  if (!big && items.length) $('buttons').firstElementChild.classList.add('current');
}
function addButton(parent, [title, info, fn, featured]) {
  let btn = document.createElement('button');
  btn.innerHTML = title + '<strong>' + (info || '') + '</strong>';
  btn.onclick = fn;
  btn.onpointerenter = btn.onfocus = () => {
    parent.querySelector('.current')?.classList.remove('current');
    btn.classList.add('current');
  };
  if (featured) btn.className = 'primary';
  parent.appendChild(btn);
}
export function navigateOptions(key) {
  const rows = Array.from($('menu').querySelectorAll('.actions button'));
  if (!rows.length) return;
  let i = rows.findIndex((el) => el.classList.contains('current'));
  if (key === 'Enter' && i >= 0) {
    rows[i].click();
    return;
  }
  if (key !== 'ArrowUp' && key !== 'ArrowDown') return;
  if (i < 0) i = 0;
  else i = (i + (key === 'ArrowUp' ? -1 : 1) + rows.length) % rows.length;
  rows[i].focus({ preventScroll: true });
  rows[i].scrollIntoView({ block: 'nearest' });
}
function guide() {
  panel(
    'guide',
    'India Unbound',
    'Controls',
    '<div class="guide">' +
      [
        ['Move or steer', 'W A S D'],
        ['Look around', 'Drag / Q / Z'],
        ['Run', 'Shift'],
        ['Jump or brake', 'Space'],
        ['Interact', 'E'],
        ['Enter or exit vehicle', 'F'],
        ['Horn', 'H'],
        ['Zoom', 'Scroll'],
        ['Centre camera', 'V'],
        ['Map', 'M'],
        ['Hide interface', 'U'],
        ['Pause', 'Esc'],
      ]
        .map(([t, k]) => '<div>' + t + '<b>' + k + '</b></div>')
        .join('') +
      '</div><p>Take a delivery at Bansal Mart to earn rupees.</p>',
    [['Back to options', '', pause]],
  );
}
function settings() {
  const menu = $('menu'),
    card = menu.querySelector('.card');
  let top = card?.scrollTop || 0;
  const index =
    modal === 'settings'
      ? Array.from($('buttons').children).findIndex((b) => b.classList.contains('current'))
      : 0;
  panel('settings', 'India Unbound', 'Settings', '', [
    [
      'Weather',
      skies[S.weather],
      () => {
        S.weather = (S.weather + 1) % 3;
        save();
        settings();
      },
    ],
    ['Menu background', display.shaded ? 'Shaded' : 'Transparent', () => flip('shaded')],
    ['Interface', display.minimal ? 'Minimal' : 'Adaptive', () => flip('minimal')],
    ['Control hints', display.tips ? 'Auto-hide' : 'Off', () => flip('tips')],
    [
      'Graphics',
      fast ? 'Performance' : 'Quality',
      () => {
        fast = display.fast = !fast;
        preferences();
        dispatchEvent(new Event('resize'));
        settings();
      },
    ],
    [
      'Sound',
      muted ? 'Off' : 'On',
      () => {
        muted = display.muted = toggleSound();
        preferences();
        settings();
      },
    ],

    ['Back to menu', '', pause],
  ]);
  const buttons = $('buttons');
  if (index > 0) {
    buttons.querySelector('.current')?.classList.remove('current');
    buttons.children[index].classList.add('current');
    menu.querySelector('.card').scrollTop = top;
  }
}
export function pause() {
  panel('pause', 'Gulmohar Nagar   /   Day ' + S.day, 'India Unbound', '', [
    ['Resume', 'Esc', close, true],
    ['District map', 'M', mapMenu],
    ['Controls', '', guide],
    ['Settings', '', settings],
    [
      'Save progress',
      'Local',
      () => {
        close();
        toast(save() ? 'Progress saved on this device' : 'Storage unavailable in this browser');
      },
    ],
    [
      S.ride ? 'Recover vehicle' : 'Return to my door',
      'Free',
      () => {
        rescue();
        close();
      },
    ],
    [
      'New game',
      'Reset…',
      () =>
        panel(
          'reset',
          'Local save',
          'Start over?',
          '<p>This clears your cash, relationships and vehicle progress on this device.</p>',
          [
            ['Keep playing', '', close, true],
            [
              'Clear save',
              'Reset',
              () => {
                try {
                  localStorage.removeItem('india-unbound.gulmohar.1');
                } catch {}
                window.resetting = true;
                location.reload();
              },
            ],
          ],
        ),
    ],
  ]);
}
export function mapMenu() {
  panel(
    'map',
    'Sector 17   /   Punjab',
    'District map',
    '<div class="split"><canvas id="district" width="650" height="896"></canvas><div><div class="actions" id="places"></div><p>Choose a destination or tap a street to set a waypoint. Blue dots are parked vehicles. The dotted line points directly to your target.</p></div></div>',
    [],
    true,
  );
  const map = $('district');
  drawMap(map, true);
  function mark(p) {
    if (!S.job) S.mark = p;
    close();
    if (S.job) toast('Deliver your current order first');
  }
  for (let s of sites)
    addButton($('places'), [
      s.icon + ' &nbsp; ' + s.name,
      Math.round(dist(S, s)) + ' m',
      () => mark({ x: Math.sign(s.x) * 9, z: s.z, name: s.name }),
    ]);
  addButton($('places'), ['Nehru Park', 'Fountain', () => mark({ x: 52, z: 4, name: 'Nehru Park' })]);
  if (S.job || S.mark)
    addButton($('places'), [
      S.job ? 'Cancel delivery' : 'Clear waypoint',
      '×',
      () => {
        S.job = null;
        S.mark = null;
        close();
      },
    ]);
  map.onclick = (e) => {
    const r = map.getBoundingClientRect(),
      k = Math.min(r.width / map.width, r.height / map.height);
    let x = (e.clientX - r.x - r.width / 2) / (3.4 * k),
      z = (e.clientY - r.y - r.height / 2) / (3.4 * k);
    mark({ x: clamp(x, -86, 86), z: clamp(z, -124, 124), name: 'Map pin' });
  };
}
function neighbour(p) {
  let answer = talkTo(p),
    rel = S.memory[p.name];
  function show(line) {
    let place = sites.find((a) => a.id === (S.food < 28 ? 'food' : 'store'));
    panel(
      'talk',
      p.role + '  /  ' + p.mood,
      p.name,
      '<p>“' +
        line +
        '”</p><p>Friendship ' +
        rel.friend +
        ' / 100 &nbsp; · &nbsp; Chats ' +
        rel.count +
        '</p>',
      [
        [
          'How’s your day?',
          'Talk',
          () =>
            show(
              p.mood === 'Out for a walk'
                ? 'Just stretching my legs. I work near ' + p.work.name + '.'
                : p.mood +
                    ' right now. ' +
                    (rel.friend > 12 ? 'We should go for chai again soon.' : 'See you around the market!'),
            ),
        ],
        [
          S.food < 28 ? 'Where can I eat?' : 'Know any jobs?',
          'Directions',
          () => {
            if (!S.job) S.mark = { x: Math.sign(place.x) * 9, z: place.z, name: place.name };
            show(
              S.job
                ? 'You already have an order. Look for the orange marker.'
                : place.id === 'food'
                  ? 'Gill Dhaba. I’ve marked it for you.'
                  : 'Meena pays per delivery at Bansal Mart. I’ve marked the shop on your map.',
            );
          },
        ],
        [
          'Offer chai',
          rel.chai === S.day ? 'Already shared' : '₹15',
          () => {
            if (rel.chai === S.day) return show('I’m still full from that last cup!');
            if (spend(15)) {
              rel.chai = S.day;
              rel.friend = Math.min(100, rel.friend + 15);
              show('Shukriya! Perfect amount of ginger.');
            } else show('Save that money for yourself today.');
          },
        ],
        ['See you later', 'Esc', close],
      ],
    );
  }
  show(answer);
}
function shop(s) {
  let list = [],
    note = '',
    title = s.name,
    tag = s.clerk ? s.clerk + '   /   ' + s.type : 'Your home   /   Sector 17';
  function item(name, cost, fn, info = null) {
    list.push([
      name,
      info ?? (cost ? money(cost) : 'Free'),
      () => {
        if (!spend(cost)) {
          close();
          return;
        }
        let message = fn();
        close();
        toast(message || name);
      },
    ]);
  }
  function meal(n, c, f, e) {
    item(n, c, () => {
      stats(f, e);
      return n + '  ·  Food +' + f + '  ·  Energy +' + e;
    });
  }
  if (s.id === 'home') {
    note = 'Groceries in your kitchen — ' + S.groceries + '. Sleeping advances the neighbourhood clock.';
    item(
      'Sleep until morning',
      0,
      () => {
        if (S.minutes >= 420) S.day++;
        S.minutes = 420;
        S.energy = 100;
        stats(-13);
        return 'Good morning   ·   07:00';
      },
      '07:00',
    );
    item(
      'Rest until evening',
      0,
      () => {
        if (S.minutes >= 1110) S.day++;
        S.minutes = 1110;
        stats(-8, 46);
        return 'Evening   ·   18:30';
      },
      '18:30',
    );
    item(
      'Cook dal and rice',
      0,
      () => {
        if (!S.groceries) return 'Get groceries at Bansal Mart';
        S.groceries--;
        stats(57, 14);
        addTime(22);
        return 'Home-cooked meal   ·   Food +57';
      },
      '1 grocery',
    );
    list.push(
      ['Open wardrobe', 'Change', () => clothes(true)],
      [
        'Save at home',
        'Local',
        () => {
          close();
          toast(save() ? 'Progress saved' : 'Storage unavailable');
        },
      ],
    );
  } else if (s.id === 'food') {
    note = 'Fresh from the tawa. Refill food and energy before heading out.';
    meal('Masala chai', 15, 5, 18);
    meal('Aloo paratha & curd', 80, 36, 12);
    meal('Paneer thali', 170, 75, 28);
  } else if (s.id === 'gym') {
    note = 'A set takes five reps. Fitness increases your top running speed.';
    item('Do five squats', 80, () => {
      if (S.energy < 14) {
        S.energy += 0;
        S.money += 80;
        return 'Rest or eat first';
      }
      S.exercise = 5;
      return 'Squats   ·   Keep your feet planted';
    });
  } else if (s.id === 'barber') {
    note = 'Drag the camera to see your new look.';
    ['Textured crop & beard', 'Short cut & clean shave', 'Turban styling'].forEach((name, i) =>
      item(name, [150, 120, 100][i], () => {
        S.cut = i;
        changeHero();
        return 'New look   ·   ' + name;
      }),
    );
  } else if (s.id === 'cafe') {
    note = 'Dodge traffic for 20 seconds. Win the round for a ₹250 prize.';
    list.push([
      'Play Gully Sprint',
      '₹80',
      () => {
        if (spend(80)) arcade();
        else close();
      },
      true,
    ]);
  } else if (s.id === 'store') {
    note =
      'Buy food for your kitchen or earn rupees delivering orders. You have ' + S.groceries + ' groceries.';
    if (!S.job)
      list.push([
        'Take a delivery',
        'Earn ₹450+',
        () => {
          let j = jobs[S.rides % jobs.length];
          S.job = { ...j, pay: 450 + 50 * (S.rides % 4) };
          S.mark = null;
          close();
          toast('Order collected   ·   ' + j.name);
        },
        true,
      ]);
    else note += ' Your delivery is going to ' + S.job.name + '.';
    item('Groceries for three meals', 240, () => {
      S.groceries += 3;
      return 'Groceries added to your kitchen';
    });
    meal('Mango lassi', 45, 14, 17);
  } else if (s.id === 'style') return clothes(false);
  else if (s.id === 'auto') {
    let v = vehicles[S.lastCar],
      c = Math.ceil((100 - v.fuel) * (v.bike ? 3 : 6)),
      price = Math.ceil((100 - v.condition) * 10);
    note =
      'Servicing your last vehicle, the ' +
      (v.bike ? 'motorbike' : 'SUV') +
      '. Fuel ' +
      Math.floor(v.fuel) +
      '% and condition ' +
      Math.floor(v.condition) +
      '%.';
    item('Fill tank', c, () => {
      v.fuel = 100;
      return 'Tank filled';
    });
    item('Repair damage', price, () => {
      v.condition = 100;
      return 'Vehicle repaired';
    });
  }
  for (let p of locals)
    if (!p.site && dist(p, S) < 2.6) list.push(['Talk to ' + p.name, 'Neighbour', () => neighbour(p)]);
  list.push(['Back to game', 'Esc', close]);
  panel('shop', tag, title, '<p>' + note + '</p>', list);
}
function clothes(home) {
  let a = [];
  ['Mustard', 'Peacock green', 'Maroon', 'Sandstone', 'Midnight'].forEach((name, i) => {
    let own = S.wardrobe.includes(i);
    if (home && !own) return;
    a.push([
      name,
      S.shirt === i ? 'Wearing' : own ? 'Wear' : '₹750',
      () => {
        if (!own && !spend(750)) {
          close();
          return;
        }
        if (!own) S.wardrobe.push(i);
        S.shirt = i;
        changeHero();
        close();
        toast('Wearing ' + name);
      },
    ]);
  });
  if (!home)
    for (let p of locals)
      if (!p.site && dist(p, S) < 2.6) a.push(['Talk to ' + p.name, 'Neighbour', () => neighbour(p)]);
  panel(
    'shop',
    home ? 'House 27' : 'Ludhiana Co.',
    'Wardrobe',
    '<p>Owned shirts are always available at home.</p>',
    a,
  );
}
export function act() {
  if (modal || S.exercise > 0) return;
  let p = context();
  if (!p) {
    toast('Move closer to a door, neighbour or parked vehicle');
    return;
  }
  switch (p.type) {
    case 'vehicle':
    case 'exit':
      useRide(p.v);
      break;
    case 'talk':
      neighbour(p.p);
      break;
    case 'enter':
      visit(p.s);
      break;
    case 'shop':
      shop(p.s);
      break;
    case 'chai':
      if (spend(15)) {
        stats(5, 18);
        toast('Masala chai  ·  Energy +18');
      }
      break;
    case 'deliver':
      S.money += S.job.pay;
      chime('buy');
      toast('Order delivered   ·   +' + money(S.job.pay));
      S.job = null;
      S.rides++;
      save();
      break;
  }
}
function arcade() {
  panel(
    'arcade',
    'Pixel Adda   /   ₹250 prize',
    'Gully Sprint',
    '<canvas id="arcade" width="360" height="318"></canvas><p>A / D or tap a lane to dodge. Stay clear for 20 seconds.</p>',
    [],
  );
  arc = { t: 0, lane: 1, cars: [], next: 0 };
  $('arcade').onpointerdown = (e) => {
    arc.lane = clamp(Math.floor((e.offsetX * 3) / $('arcade').clientWidth), 0, 2);
  };
}
export function arcadeKey(code) {
  if (!arc) return;
  if (code === 'KeyA' || code === 'ArrowLeft') arc.lane = Math.max(0, arc.lane - 1);
  if (code === 'KeyD' || code === 'ArrowRight') arc.lane = Math.min(2, arc.lane + 1);
}
export function playArcade(dt) {
  if (!arc) return;
  let a = arc;
  a.t += dt;
  if (a.t > a.next) {
    a.next = a.t + 1 - 0.021 * a.t;
    a.cars.push({ lane: Math.floor(rand(0, 3)), y: -68 });
  }
  let c = $('arcade').getContext('2d');
  c.fillStyle = '#171937';
  c.fillRect(0, 0, 360, 318);
  c.fillStyle = '#6d5d93';
  for (let j = 0; j < 7; j++)
    for (let x of [120, 240]) c.fillRect(x, j * 54 + ((a.t * 122) % 54) - 55, 3, 28);
  function car(i, y, col) {
    let x = i * 120 + 35;
    c.fillStyle = col;
    c.fillRect(x, y, 50, 58);
    c.fillStyle = '#191d44';
    c.fillRect(x + 5, y + 12, 40, 14);
    c.fillStyle = '#ffd58a';
    for (let k of [6, 33]) c.fillRect(x + k, y + 3, 11, 5);
  }
  car(a.lane, 247, '#6af1cd');
  let lost = false;
  for (let v of a.cars) {
    v.y += (118 + 5 * a.t) * dt;
    car(v.lane, v.y, '#fd6872');
    if (v.lane === a.lane && v.y > 189 && v.y < 305) lost = true;
  }
  c.fillStyle = 'white';
  c.font = '25px bar';
  c.fillText(Math.ceil(20 - a.t) + ' SEC', 15, 31);
  if (lost || a.t >= 20) {
    if (!lost) {
      S.money += 250;
      chime('buy');
    } else chime('bump');
    arc = null;
    panel(
      'result',
      'Pixel Adda',
      lost ? 'Crash!' : 'You won!',
      lost ? '<p>Your run lasted ' + a.t.toFixed(1) + ' seconds.</p>' : '<p>₹250 added to your wallet.</p>',
      [
        ['Back to café', '', () => shop(sites[4])],
        ['Continue', 'Esc', close],
      ],
    );
  }
}
export function hideUI() {
  if (modal) return;
  hidden = !hidden;
  $('touch').style.visibility = hidden ? 'hidden' : '';
  $('hud').style.display = hidden ? 'none' : '';
}
