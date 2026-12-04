// All drawing for STARWARD: starfield, planets, ship, combat, HUD, panels,
// galaxy map and every screen. Canvas 2D only, no images — every planet,
// nebula and ship is drawn from the seeded data, so screenshots are exact.
import { FIELD, PALETTE, FONT, FONT_MONO } from './config.js';
import { SYSTEMS, RESOURCES, RESOURCE_KEYS, UPGRADES, CREW, MISSIONS, STATIONS, PLANET_COUNT } from './data.js';
import { planetPosition } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_FLIGHT = 'flight';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Small deterministic hash of a string, for per-planet terrain details. */
function hashName(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg = '#1a2438') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function text(ctx, str, x, y, size, color, align = 'left', font = FONT, weight = '') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawStarfield(ctx, world, time) {
  const stars = world.stars[world.state.systemIndex];
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Nebula blobs: a few large soft radial gradients, fixed per system.
  const nebulae = [
    { x: 220, y: 140, r: 260, c: 'rgba(80, 60, 160, 0.20)' },
    { x: 1020, y: 560, r: 300, c: 'rgba(30, 90, 120, 0.18)' },
    { x: 700, y: 90, r: 200, c: 'rgba(160, 60, 90, 0.12)' },
  ];
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const star of stars) {
    const tw = 0.7 + 0.3 * Math.sin(time * 1.5 + star.tw);
    ctx.globalAlpha = star.bright * tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, system) {
  const g = ctx.createRadialGradient(640, 360, 0, 640, 360, 130);
  g.addColorStop(0, system.color);
  g.addColorStop(0.25, system.color + 'cc');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(640, 360, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = system.color;
  ctx.beginPath();
  ctx.arc(640, 360, 46, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, system.star, 640, 452, 12, PALETTE.muted, 'center');
}

function drawPlanet(ctx, planet, pos, time, surveyed) {
  const r = planet.radius;
  // Orbit ring.
  ctx.strokeStyle = 'rgba(147, 161, 189, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(640, 360, Math.hypot(pos.x - 640, (pos.y - 360) / 0.82), 0, Math.PI * 2);
  ctx.stroke();
  // Body with a terminator (day/night) shading.
  const g = ctx.createRadialGradient(pos.x - r * 0.4, pos.y - r * 0.4, r * 0.1, pos.x, pos.y, r);
  g.addColorStop(0, planet.color);
  g.addColorStop(1, '#0a0d16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Terrain details: deterministic craters/spots from the planet's name.
  const seed = hashName(planet.name);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 5; i += 1) {
    const a = seed * 6.28 + i * 1.31;
    const d = r * (0.25 + ((seed * (i + 3)) % 0.5));
    const cx = pos.x + Math.cos(a) * d;
    const cy = pos.y + Math.sin(a) * d * 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ring for gas giants.
  if (planet.type === 'Gas Giant') {
    ctx.strokeStyle = 'rgba(216, 179, 106, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, r * 1.6, r * 0.42, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (planet.station) {
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(pos.x + r * 0.7, pos.y - r * 0.7, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '◈ ' + planet.station, pos.x + r * 0.7 + 8, pos.y - r * 0.7 + 4, 11, PALETTE.accent);
  }
  text(ctx, planet.name, pos.x, pos.y - r - 8, 13, PALETTE.text, 'center', FONT, '600');
  text(ctx, `${planet.type} · ${surveyed ? '✓ surveyed' : 'unsurveyed'}`, pos.x, pos.y + r + 16, 11, surveyed ? PALETTE.green : PALETTE.muted, 'center');
}

function drawShip(ctx, ship, thrusting, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flick = 14 + Math.sin(time * 40) * 6;
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPirate(ctx, pirate) {
  ctx.save();
  ctx.translate(pirate.x, pirate.y);
  ctx.rotate(Math.atan2(pirate.y - 360, pirate.x - 640) + Math.PI / 2);
  ctx.fillStyle = pirate.color;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Hull bar.
  bar(ctx, pirate.x - 18, pirate.y - 26, 36, 4, pirate.hull / pirate.maxHull, pirate.flagship ? '#ff2d55' : '#ff6b6b');
  text(ctx, pirate.kind, pirate.x, pirate.y - 30, 11, pirate.color, 'center');
}

function drawHud(ctx, state, world) {
  const s = state.ship;
  ctx.fillStyle = 'rgba(5, 8, 16, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, 44);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 44, FIELD.width, 1);
  const system = SYSTEMS[state.systemIndex];
  text(ctx, `◆ ${system.name}`, 16, 28, 16, system.color, 'left', FONT, '700');
  text(ctx, `Cycle ${state.cycle}`, 210, 28, 14, PALETTE.text);
  text(ctx, `◈ ${s.credits.toLocaleString('en-US')} cr`, 320, 28, 14, PALETTE.accent, 'left', FONT, '700');
  text(ctx, 'FUEL', 470, 20, 10, PALETTE.muted);
  bar(ctx, 470, 24, 130, 10, s.fuel / world.maxFuel(), s.fuel < 20 ? '#ff6b6b' : PALETTE.cyan);
  text(ctx, `${Math.round(s.fuel)}/${world.maxFuel()}`, 606, 33, 11, PALETTE.text);
  text(ctx, 'HULL', 660, 20, 10, PALETTE.muted);
  bar(ctx, 660, 24, 130, 10, s.hull / world.maxHull(), s.hull < 30 ? '#ff6b6b' : PALETTE.green);
  text(ctx, `${Math.round(s.hull)}/${world.maxHull()}`, 796, 33, 11, PALETTE.text);
  const cargoUsed = world.cargoUsed();
  text(ctx, `CARGO ${cargoUsed}/${world.maxCargo()}`, 860, 20, 10, PALETTE.muted);
  const cargoBits = RESOURCE_KEYS.filter((k) => state.cargo[k] > 0)
    .map((k) => `${RESOURCES[k].short} ${state.cargo[k]}`).join(' · ');
  text(ctx, cargoBits || 'empty', 860, 36, 12, PALETTE.text);
  text(ctx, `Kills ${state.kills} · Missions ${state.missionsDone.length} done · Survey ${state.surveyedPlanets.size}/${PLANET_COUNT}`, 1268, 62, 12, PALETTE.muted, 'right');
  // Log panel (bottom-left).
  ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
  roundRect(ctx, 12, 560, 420, 148, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  text(ctx, 'SHIP LOG', 26, 582, 11, PALETTE.muted, 'left', FONT, '700');
  const lines = state.log.slice(0, 6);
  lines.forEach((line, i) => {
    text(ctx, line.length > 62 ? line.slice(0, 62) + '…' : line, 26, 604 + i * 17, 12, i === 0 ? PALETTE.text : PALETTE.muted);
  });
  // Context hints (bottom-right).
  const hints = [
    'WASD / arrows — fly · E — mine · Q — survey',
    'M — galaxy map · T — trade · B — missions · U — upgrades · C — crew · H — help',
    'Click / Space — fire laser · Esc — pause',
  ];
  hints.forEach((h, i) => text(ctx, h, 1268, 668 + i * 16, 11, PALETTE.muted, 'right'));
  // Near-planet prompt.
  if (state.selectedPlanet) {
    const p = state.selectedPlanet.planet;
    const y = 500;
    ctx.fillStyle = 'rgba(5, 8, 16, 0.85)';
    roundRect(ctx, 440, y, 400, 52, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.stroke();
    text(ctx, `${p.name} — ${p.type} · hazard: ${p.hazard}`, 640, y + 20, 13, PALETTE.text, 'center', FONT, '700');
    const res = Object.keys(p.resources).map((k) => `${RESOURCES[k].name}`).join(', ');
    text(ctx, `Hold E to mine: ${res} · Q to survey · ${p.station ? 'T to trade at ' + p.station : 'no station'}`, 640, y + 40, 12, PALETTE.muted, 'center');
  }
  if (state.mining) {
    const frac = state.mining.progress / 1.6;
    text(ctx, `Mining ${state.mining.planet}…`, 640, 480, 13, PALETTE.accent, 'center', FONT, '700');
    bar(ctx, 540, 488, 200, 8, frac, PALETTE.accent);
  }
  if (state.messageTimer > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    text(ctx, state.message, 640, 100, 15, PALETTE.accent, 'center', FONT, '700');
    ctx.globalAlpha = 1;
  }
  if (state.pirates.length > 0) {
    text(ctx, `⚠ ${state.pirates.length} hostile contact${state.pirates.length > 1 ? 's' : ''} — click to fire`, 640, 66, 13, '#ff6b6b', 'center', FONT, '700');
  }
}

function drawPanelShell(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(3, 5, 10, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 90, 700, 540, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, title, 640, 132, 24, PALETTE.text, 'center', FONT, '700');
  if (subtitle) text(ctx, subtitle, 640, 156, 13, PALETTE.muted, 'center');
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(320, 168, 640, 1);
}

function drawTradePanel(ctx, state, world, ui) {
  const near = world.nearestPlanet();
  const station = near && near.planet.station && near.dist < near.planet.radius + 90 ? near.planet.station : null;
  drawPanelShell(ctx, 'TRADE', station ? `${station} — buy fuel, sell cargo` : 'No station in range');
  if (!station) {
    text(ctx, 'Fly to a planet with a station (marked ◈) and press T.', 640, 300, 14, PALETTE.muted, 'center');
    text(ctx, 'Stations: Haven Orbital · Kepler Hub · Cygnus Freeport · Pale Beacon', 640, 330, 13, PALETTE.muted, 'center');
    return;
  }
  text(ctx, `Your credits: ${state.ship.credits.toLocaleString('en-US')} cr`, 640, 196, 14, PALETTE.accent, 'center', FONT, '700');
  text(ctx, `Fuel ${Math.round(state.ship.fuel)}/${world.maxFuel()} — press F to buy 10 fuel (${10 * 2} cr)`, 640, 220, 13, PALETTE.text, 'center');
  let y = 250;
  text(ctx, 'CARGO — press 1-6 to sell one unit', 330, y, 12, PALETTE.muted, 'left', FONT, '700');
  y += 26;
  RESOURCE_KEYS.forEach((key, i) => {
    const price = world.priceOf(station, key);
    text(ctx, `${i + 1}`, 330, y, 13, PALETTE.muted);
    text(ctx, RESOURCES[key].name, 360, y, 13, RESOURCES[key].color, 'left', FONT, '700');
    text(ctx, `x${state.cargo[key]}`, 560, y, 13, PALETTE.text);
    text(ctx, `${price} cr each`, 640, y, 13, PALETTE.text);
    text(ctx, price > RESOURCES[key].base ? '▲ good price' : price < RESOURCES[key].base ? '▼ cheap here' : '— fair', 760, y, 12, price > RESOURCES[key].base ? PALETTE.green : PALETTE.muted);
    y += 26;
  });
  y += 10;
  text(ctx, 'Prices differ per station — buy low, sell high. Relics pay best at Haven Orbital,', 640, y, 12, PALETTE.muted, 'center');
  text(ctx, 'xenocryst is cheapest at Kepler Hub. Press Esc to close.', 640, y + 20, 12, PALETTE.muted, 'center');
  ui.tradeStation = station;
}

function drawMissionsPanel(ctx, state, world) {
  drawPanelShell(ctx, 'MISSION BOARD', `${state.missionsActive.length}/3 active · ${state.missionsDone.length} completed · ${state.missionsFailed.length} failed`);
  const near = world.nearestPlanet();
  const station = near && near.planet.station && near.dist < near.planet.radius + 90 ? near.planet.station : null;
  let y = 196;
  text(ctx, 'ACTIVE', 330, y, 12, PALETTE.accent, 'left', FONT, '700');
  y += 24;
  if (state.missionsActive.length === 0) {
    text(ctx, 'No active missions. Accept one below at a station.', 330, y, 13, PALETTE.muted);
    y += 26;
  }
  for (const m of state.missionsActive) {
    const left = m.acceptedCycle + m.deadline - state.cycle;
    text(ctx, `• ${m.title} — ${m.type} → ${m.to} · reward ${m.reward} cr · ${left} cycles left`, 330, y, 13, PALETTE.text);
    y += 22;
  }
  y += 12;
  text(ctx, station ? `AVAILABLE AT ${station.toUpperCase()} — press the number to accept` : 'Dock at a station to see its contracts', 330, y, 12, PALETTE.accent, 'left', FONT, '700');
  y += 24;
  const offered = MISSIONS.filter((m) => m.from === station
    && !state.missionsActive.some((a) => a.id === m.id) && !state.missionsDone.includes(m.id));
  if (offered.length === 0) {
    text(ctx, station ? 'No new contracts here right now.' : '', 330, y, 13, PALETTE.muted);
  }
  offered.slice(0, 6).forEach((m, i) => {
    text(ctx, `${i + 1}`, 330, y, 13, PALETTE.muted);
    text(ctx, m.title, 360, y, 13, PALETTE.text, 'left', FONT, '700');
    text(ctx, `${m.type} → ${m.to} · ${m.reward} cr · ${m.deadline} cycles`, 560, y, 12, PALETTE.muted);
    y += 22;
    text(ctx, m.text, 360, y, 12, PALETTE.muted);
    y += 24;
  });
}

function drawUpgradesPanel(ctx, state, world) {
  drawPanelShell(ctx, 'SHIP UPGRADES', `Credits: ${state.ship.credits.toLocaleString('en-US')} cr — press the number to install`);
  let y = 200;
  UPGRADES.forEach((u, i) => {
    const owned = state.upgrades.has(u.id);
    const locked = u.needs && !state.upgrades.has(u.needs);
    const afford = state.ship.credits >= u.cost;
    text(ctx, `${i + 1}`, 330, y, 13, PALETTE.muted);
    text(ctx, u.name + (owned ? ' ✓ INSTALLED' : locked ? ' (needs ' + UPGRADES.find((x) => x.id === u.needs).name + ')' : ''), 360, y, 13, owned ? PALETTE.green : PALETTE.text, 'left', FONT, '700');
    text(ctx, `${u.cost} cr`, 800, y, 13, afford || owned ? PALETTE.text : '#ff6b6b');
    y += 20;
    text(ctx, u.desc, 360, y, 12, PALETTE.muted);
    y += 28;
  });
}

function drawCrewPanel(ctx, state) {
  drawPanelShell(ctx, 'CREW', `Credits: ${state.ship.credits.toLocaleString('en-US')} cr — press the number to hire`);
  let y = 200;
  CREW.forEach((c, i) => {
    const hired = state.crew.some((x) => x.id === c.id);
    text(ctx, `${i + 1}`, 330, y, 13, PALETTE.muted);
    text(ctx, `${c.name} — ${c.role}${hired ? ' ✓ ABOARD' : ''}`, 360, y, 13, hired ? PALETTE.green : PALETTE.text, 'left', FONT, '700');
    text(ctx, `${c.cost} cr`, 800, y, 13, PALETTE.text);
    y += 20;
    text(ctx, c.bonus, 360, y, 12, PALETTE.muted);
    y += 28;
  });
  text(ctx, 'Crew bonuses apply at once: thrust, fuel, trade, lasers, jumps and bio prices.', 640, 580, 12, PALETTE.muted, 'center');
}

function drawAnomalyPanel(ctx, state) {
  const a = state.anomaly;
  if (!a) return;
  drawPanelShell(ctx, '⚠ ANOMALY — ' + a.title.toUpperCase(), 'Choose. Every choice has a consequence.');
  const words = a.text.split(' ');
  let line = '';
  let y = 240;
  for (const w of words) {
    if ((line + ' ' + w).length > 72) {
      text(ctx, line, 640, y, 15, PALETTE.text, 'center');
      y += 24;
      line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(ctx, line, 640, y, 15, PALETTE.text, 'center');
  y += 60;
  ctx.fillStyle = '#12233d';
  roundRect(ctx, 360, y, 560, 64, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.stroke();
  text(ctx, '1 — ' + a.a, 640, y + 26, 14, PALETTE.text, 'center', FONT, '700');
  text(ctx, 'Press 1', 640, y + 48, 12, PALETTE.muted, 'center');
  y += 84;
  ctx.fillStyle = '#2d1a12';
  roundRect(ctx, 360, y, 560, 64, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.orange;
  ctx.stroke();
  text(ctx, '2 — ' + a.b, 640, y + 26, 14, PALETTE.text, 'center', FONT, '700');
  text(ctx, 'Press 2', 640, y + 48, 12, PALETTE.muted, 'center');
}

function drawHelpPanel(ctx) {
  drawPanelShell(ctx, 'HOW TO PLAY', 'STARWARD — chart the galaxy, get rich, come home a legend');
  const lines = [
    'GOAL — win one of three ways:',
    '  • Cartographer: survey all 6 star systems (30 planets)',
    '  • Trade Magnate: hold 100,000 credits',
    '  • Vanquisher: destroy the Void Marauder flagship at Null (The Pale)',
    '',
    'FLY — W A S D or arrows to thrust and turn. Fuel burns while thrusting.',
    'MINE — hold E near a planet to drill its resources (6 kinds).',
    'SURVEY — press Q near a planet: credits, a discovery, and progress to Cartographer.',
    'TRADE — dock at a station planet (◈), press T: sell cargo, buy fuel.',
    'MISSIONS — press B at a station: 24 contracts, deliver / survey / bounty.',
    'UPGRADES — press U: 9 ship systems. CREW — press C: 6 specialists.',
    'MAP — press M: jump between the 6 systems (15 fuel). Pirates hunt in red systems.',
    'COMBAT — click or Space to fire. Pirates pay bounties and drop salvage.',
    'ANOMALIES — deep space throws 12 events at you. Choose well.',
    '',
    'Fuel empty with no credits means the expedition ends. Hull at zero too.',
  ];
  let y = 200;
  for (const line of lines) {
    text(ctx, line, 330, y, 13, line.startsWith('GOAL') || line.startsWith('FLY') ? PALETTE.accent : PALETTE.text, 'left', line.startsWith('  ') ? FONT : FONT, line.startsWith('GOAL') || line.startsWith('FLY') ? '700' : '');
    y += 21;
  }
}

function drawMap(ctx, state, world) {
  drawStarfield(ctx, world, state.time);
  text(ctx, 'GALAXY MAP', 640, 56, 30, PALETTE.text, 'center', FONT, '700');
  text(ctx, 'Click a system to jump (15 fuel) · Esc to return to flight', 640, 82, 14, PALETTE.muted, 'center');
  // Routes between neighbouring systems.
  const order = [0, 1, 2, 3, 4, 5];
  ctx.strokeStyle = 'rgba(147, 161, 189, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < order.length; i += 1) {
    const a = SYSTEMS[order[i]].map;
    const b = SYSTEMS[order[(i + 1) % order.length]].map;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let i = 0; i < SYSTEMS.length; i += 1) {
    const sys = SYSTEMS[i];
    const surveyed = state.surveyedSystems.has(sys.name);
    const current = i === state.systemIndex;
    const r = current ? 26 : 20;
    const g = ctx.createRadialGradient(sys.map.x, sys.map.y, 0, sys.map.x, sys.map.y, r * 2.4);
    g.addColorStop(0, sys.color + '66');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sys.map.x, sys.map.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sys.color;
    ctx.beginPath();
    ctx.arc(sys.map.x, sys.map.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = current ? '#ffffff' : PALETTE.panelEdge;
    ctx.lineWidth = current ? 3 : 1.5;
    ctx.stroke();
    const done = sys.planets.filter((p) => state.surveyedPlanets.has(p.name)).length;
    text(ctx, sys.name + (surveyed ? ' ✓' : ''), sys.map.x, sys.map.y - r - 12, 15, PALETTE.text, 'center', FONT, '700');
    text(ctx, `${sys.star} · ${done}/${sys.planets.length} planets surveyed`, sys.map.x, sys.map.y + r + 18, 11, PALETTE.muted, 'center');
    text(ctx, sys.danger === 0 ? 'safe lanes' : sys.danger === 1 ? 'pirates patrol' : '⚠ heavy pirates', sys.map.x, sys.map.y + r + 34, 11, sys.danger === 2 ? '#ff6b6b' : PALETTE.muted, 'center');
    if (current) text(ctx, '◀ YOU ARE HERE', sys.map.x, sys.map.y + r + 50, 11, PALETTE.accent, 'center', FONT, '700');
  }
  // Side legend: progress to the three victories.
  ctx.fillStyle = 'rgba(5, 8, 16, 0.8)';
  roundRect(ctx, 12, 560, 400, 148, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  text(ctx, 'EXPEDITION PROGRESS', 26, 582, 11, PALETTE.muted, 'left', FONT, '700');
  text(ctx, `Cartographer: ${state.surveyedSystems.size}/6 systems charted`, 26, 606, 13, PALETTE.text);
  text(ctx, `Trade Magnate: ${state.ship.credits.toLocaleString('en-US')} / 100,000 cr`, 26, 628, 13, PALETTE.text);
  text(ctx, `Vanquisher: ${state.flagshipDead ? 'flagship destroyed ✓' : 'flagship alive at Null'}`, 26, 650, 13, PALETTE.text);
  text(ctx, `Discoveries logged: ${state.discoveries.length} · Planets surveyed: ${state.surveyedPlanets.size}/${PLANET_COUNT}`, 26, 672, 13, PALETTE.text);
  text(ctx, `Fuel ${Math.round(state.ship.fuel)} · Hull ${Math.round(state.ship.hull)} · Credits ${state.ship.credits.toLocaleString('en-US')}`, 26, 694, 13, PALETTE.muted);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A slow starfield backdrop, deterministic from the seed.
  for (let i = 0; i < 160; i += 1) {
    const x = (i * 7919) % 1280;
    const y = (i * 104729) % 720;
    ctx.globalAlpha = 0.3 + ((i * 37) % 70) / 100;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2));
  }
  ctx.globalAlpha = 1;
  // Big planet on the right.
  const g = ctx.createRadialGradient(1020, 300, 20, 1020, 300, 220);
  g.addColorStop(0, '#4fae5f');
  g.addColorStop(0.7, '#2f7fc1');
  g.addColorStop(1, '#0a0d16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(1020, 300, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 179, 106, 0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(1020, 300, 260, 60, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'STARWARD', 90, 250, 84, PALETTE.text, 'left', FONT, '800');
  text(ctx, 'A DEEP-SPACE EXPEDITION', 92, 292, 22, PALETTE.accent, 'left', FONT, '700');
  text(ctx, '6 star systems · 30 planets · 6 resources · 24 missions', 92, 340, 16, PALETTE.text);
  text(ctx, '9 upgrades · 6 crew · 12 anomalies · 6 pirate kinds · 3 ways to win', 92, 366, 16, PALETTE.text);
  text(ctx, 'Mine, trade, survey, fight — and chart the whole galaxy.', 92, 404, 15, PALETTE.muted);
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, 90, 450, 300, 56, 10);
  ctx.fill();
  text(ctx, '▶  PRESS ENTER TO LAUNCH', 240, 485, 17, '#11141b', 'center', FONT, '800');
  text(ctx, 'WASD fly · E mine · Q survey · M map · T trade · B missions · H help', 92, 550, 13, PALETTE.muted);
  text(ctx, 'An original game built for make.fun — no network, no downloads, just stars.', 92, 578, 12, PALETTE.muted);
  if (state.best > 0) text(ctx, `Best expedition: ${state.best} credits earned`, 92, 610, 13, PALETTE.green);
}

function drawEndScreen(ctx, state, won) {
  ctx.fillStyle = 'rgba(3, 5, 10, 0.88)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (won) {
    text(ctx, '★  EXPEDITION COMPLETE  ★', 640, 150, 40, PALETTE.accent, 'center', FONT, '800');
    text(ctx, state.victory.kind.toUpperCase(), 640, 200, 26, PALETTE.text, 'center', FONT, '700');
    text(ctx, state.victory.text, 640, 236, 15, PALETTE.muted, 'center');
  } else {
    text(ctx, 'THE EXPEDITION ENDS', 640, 150, 40, '#ff6b6b', 'center', FONT, '800');
    text(ctx, 'Your ship is gone, but the charts you made remain.', 640, 200, 15, PALETTE.muted, 'center');
  }
  const s = state.ship;
  const rows = [
    ['Cycles survived', String(state.cycle)],
    ['Credits held', s.credits.toLocaleString('en-US') + ' cr'],
    ['Total credits earned', state.stats.earned.toLocaleString('en-US') + ' cr'],
    ['Planets surveyed', `${state.surveyedPlanets.size} / ${PLANET_COUNT}`],
    ['Systems charted', `${state.surveyedSystems.size} / 6`],
    ['Units mined', String(state.stats.mined)],
    ['Pirates destroyed', String(state.kills)],
    ['Missions completed', String(state.missionsDone.length)],
    ['Jumps made', String(state.stats.jumps)],
    ['Discoveries logged', String(state.discoveries.length)],
  ];
  let y = 280;
  for (const [label, value] of rows) {
    text(ctx, label, 480, y, 15, PALETTE.muted);
    text(ctx, value, 800, y, 15, PALETTE.text, 'right', FONT, '700');
    y += 28;
  }
  text(ctx, 'Press R to fly again', 640, y + 30, 16, PALETTE.accent, 'center', FONT, '700');
}

/** Draw the whole game for the current state. `ui` carries panel selections. */
export function render(ctx, world, input, ui) {
  const state = world.state;
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state);
    return;
  }
  if (state.screen === SCREEN_MAP) {
    drawMap(ctx, state, world);
    return;
  }
  if (state.screen === SCREEN_OVER) {
    drawStarfield(ctx, world, state.time);
    drawEndScreen(ctx, state, false);
    return;
  }
  if (state.screen === SCREEN_WIN) {
    drawStarfield(ctx, world, state.time);
    drawEndScreen(ctx, state, true);
    return;
  }
  // Flight (and pause over it).
  drawStarfield(ctx, world, state.time);
  const system = SYSTEMS[state.systemIndex];
  drawStar(ctx, system);
  for (let i = 0; i < system.planets.length; i += 1) {
    const pos = planetPosition(state.systemIndex, i, state.time);
    drawPlanet(ctx, system.planets[i], pos, state.time, state.surveyedPlanets.has(system.planets[i].name));
  }
  for (const shot of state.shots) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const shot of state.pirateShots) {
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const pirate of state.pirates) drawPirate(ctx, pirate);
  drawShip(ctx, state.ship, input.thrust && state.ship.fuel > 0, state.time);
  drawHud(ctx, state, world);
  if (state.panel === 'trade') drawTradePanel(ctx, state, world, ui);
  else if (state.panel === 'missions') drawMissionsPanel(ctx, state, world);
  else if (state.panel === 'upgrades') drawUpgradesPanel(ctx, state, world);
  else if (state.panel === 'crew') drawCrewPanel(ctx, state);
  else if (state.panel === 'anomaly') drawAnomalyPanel(ctx, state);
  else if (state.panel === 'help') drawHelpPanel(ctx);
  if (state.screen === SCREEN_PAUSE) {
    ctx.fillStyle = 'rgba(3, 5, 10, 0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', 640, 330, 44, PALETTE.text, 'center', FONT, '800');
    text(ctx, 'Esc to resume · H for help · R to restart the expedition', 640, 370, 15, PALETTE.muted, 'center');
  }
}
