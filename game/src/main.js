// STARWARD — a deep-space expedition. Boot, fixed-step loop, screens, panels
// and the ?shot= / ?selftest= modes the screenshots and checks use.
import { FIELD, STEP, BEST_KEY, ECONOMY } from './config.js';
import { createWorld, SCREEN_TITLE, SCREEN_MAP, SCREEN_FLIGHT, SCREEN_PAUSE, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { SYSTEMS, MISSIONS, UPGRADES, CREW, RESOURCE_KEYS } from './data.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const world = createWorld(seed);
const input = createInput();
input.attach(canvas);
const audio = createAudio();
const ui = { tradeStation: null };
const state = world.state;

try {
  state.best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  state.best = 0;
}

function saveBest() {
  const earned = state.stats.earned;
  if (earned > state.best) {
    state.best = earned;
    try { window.localStorage.setItem(BEST_KEY, String(earned)); } catch { /* storage is best-effort */ }
  }
}

function restart() {
  world.reset();
  state.best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
  world.startGame();
}

/** Open a panel (trade/missions/upgrades/crew/help), closing any other. */
function openPanel(name) {
  if (state.screen !== SCREEN_FLIGHT) return;
  state.panel = state.panel === name ? null : name;
}

/** Jump to the system whose map node is nearest the click, if close enough. */
function mapClick(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < SYSTEMS.length; i += 1) {
    const d = Math.hypot(x - SYSTEMS[i].map.x, y - SYSTEMS[i].map.y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  if (best !== null && bestDist < 70) {
    if (world.jumpToSystem(best)) audio.jump();
  }
}

function handlePressed(pressed) {
  if (pressed.size === 0) return;
  const has = (k) => pressed.has(k);
  // Title screen.
  if (state.screen === SCREEN_TITLE) {
    if (has('Enter') || has(' ')) {
      audio.enable();
      world.startGame();
      audio.jump();
    }
    return;
  }
  // End screens.
  if (state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) {
    if (has('r')) restart();
    return;
  }
  // Pause.
  if (state.screen === SCREEN_PAUSE) {
    if (has('Escape') || has('p')) state.screen = SCREEN_FLIGHT;
    else if (has('r')) restart();
    else if (has('h')) { state.screen = SCREEN_FLIGHT; state.panel = 'help'; }
    return;
  }
  // Galaxy map.
  if (state.screen === SCREEN_MAP) {
    if (has('Escape') || has('m')) state.screen = SCREEN_FLIGHT;
    else if (has('click')) mapClick(input.mouse.x, input.mouse.y);
    else {
      const n = [...pressed].find((k) => /^[1-6]$/.test(k));
      if (n) {
        const idx = Number(n) - 1;
        if (idx < SYSTEMS.length && world.jumpToSystem(idx)) audio.jump();
      }
    }
    return;
  }
  // Flight: panels first.
  if (state.panel === 'anomaly') {
    if (has('1')) { world.applyAnomaly('a'); audio.coin(); }
    else if (has('2')) { world.applyAnomaly('b'); audio.coin(); }
    return;
  }
  if (state.panel === 'trade') {
    if (has('Escape') || has('t')) { state.panel = null; return; }
    if (has('f')) { if (world.buyFuel(10)) audio.coin(); return; }
    const n = [...pressed].find((k) => /^[1-6]$/.test(k));
    if (n) {
      const key = RESOURCE_KEYS[Number(n) - 1];
      if (key && world.sellResource(key, 1)) audio.coin();
    }
    return;
  }
  if (state.panel === 'missions') {
    if (has('Escape') || has('b')) { state.panel = null; return; }
    const n = [...pressed].find((k) => /^[1-6]$/.test(k));
    if (n) {
      const near = world.nearestPlanet();
      const station = near && near.planet.station && near.dist < near.planet.radius + 90 ? near.planet.station : null;
      const offered = MISSIONS.filter((m) => m.from === station
        && !state.missionsActive.some((a) => a.id === m.id) && !state.missionsDone.includes(m.id));
      const m = offered[Number(n) - 1];
      if (m && world.acceptMission(m.id)) audio.coin();
    }
    return;
  }
  if (state.panel === 'upgrades') {
    if (has('Escape') || has('u')) { state.panel = null; return; }
    const n = [...pressed].find((k) => /^[1-9]$/.test(k));
    if (n) {
      const u = UPGRADES[Number(n) - 1];
      if (u && world.buyUpgrade(u.id)) audio.coin();
    }
    return;
  }
  if (state.panel === 'crew') {
    if (has('Escape') || has('c')) { state.panel = null; return; }
    const n = [...pressed].find((k) => /^[1-6]$/.test(k));
    if (n) {
      const c = CREW[Number(n) - 1];
      if (c && world.hireCrew(c.id)) audio.coin();
    }
    return;
  }
  if (state.panel === 'help') {
    if (has('Escape') || has('h')) state.panel = null;
    return;
  }
  // Flight, no panel.
  if (has('Escape') || has('p')) { state.screen = SCREEN_PAUSE; return; }
  if (has('m')) { state.screen = SCREEN_MAP; return; }
  if (has('t')) { openPanel('trade'); return; }
  if (has('b')) { openPanel('missions'); return; }
  if (has('u')) { openPanel('upgrades'); return; }
  if (has('c')) { openPanel('crew'); return; }
  if (has('h')) { openPanel('help'); return; }
  if (has('q')) { world.surveyPlanet(); audio.survey(); return; }
  if (has(' ')) {
    world.fireLaser(input.mouse.x, input.mouse.y);
    audio.laser();
    return;
  }
  if (has('click')) {
    world.fireLaser(input.mouse.x, input.mouse.y);
    audio.laser();
  }
}

let last = performance.now();
let acc = 0;
let thrustSoundAt = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  const pressed = input.takePressed();
  handlePressed(pressed);
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    const before = state.screen;
    const event = world.step(STEP, input);
    if (event & 1) { audio.lose(); saveBest(); }
    if (event & 2) { audio.win(); saveBest(); }
    if (before === SCREEN_FLIGHT && state.screen === SCREEN_FLIGHT && input.thrust && state.ship.fuel > 0) {
      if (now - thrustSoundAt > 180) {
        audio.thrust();
        thrustSoundAt = now;
      }
    }
    acc -= STEP;
    guard += 1;
  }
  render(ctx, world, input, ui);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `STARWARD — ${state.screen} — ${SYSTEMS[state.systemIndex].name} — `
      + `${Math.round(state.ship.credits)} credits, fuel ${Math.round(state.ship.fuel)}, hull ${Math.round(state.ship.hull)}`;
  }
  requestAnimationFrame(frame);
}

// ---- Screenshot mode: stage one scene, draw it once, stop. --------------
if (shotName) {
  stageShot(shotName, world);
  render(ctx, world, input, ui);
  document.title = 'shot-ready:' + shotName;
  window.__shotDone = true;
} else if (selftest) {
  // In-page smoke test: render every screen once and report errors in the DOM.
  const results = { screens: [], errors: [] };
  window.addEventListener('error', (e) => results.errors.push(String(e.message)));
  try {
    const stages = ['start', 'play', 'map', 'end'];
    for (const name of stages) {
      stageShot(name, world);
      render(ctx, world, input, ui);
      results.screens.push({ shot: name, screen: world.state.screen, log: world.state.log.length });
    }
    // Panels: open each one over a flight scene and render it.
    stageShot('play', world);
    for (const panel of ['trade', 'missions', 'upgrades', 'crew', 'help']) {
      state.panel = panel;
      render(ctx, world, input, ui);
      results.screens.push({ shot: 'panel-' + panel, screen: world.state.screen, log: world.state.log.length });
    }
    state.panel = null;
    // A victory screen, staged directly.
    world.reset();
    world.startGame();
    state.victory = { kind: 'Cartographer', text: 'test victory' };
    state.screen = SCREEN_WIN;
    render(ctx, world, input, ui);
    results.screens.push({ shot: 'win', screen: world.state.screen, log: world.state.log.length });
    results.ok = results.errors.length === 0;
  } catch (e) {
    results.errors.push('exception: ' + e.message);
    results.ok = false;
  }
  const pre = document.createElement('pre');
  pre.id = 'selftest-result';
  pre.textContent = JSON.stringify(results);
  document.body.appendChild(pre);
  document.title = 'selftest-done:' + (results.ok ? 'ok' : 'FAIL');
  window.__selftestDone = true;
} else {
  requestAnimationFrame(frame);
}
