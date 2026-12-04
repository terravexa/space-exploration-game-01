// The simulation of STARWARD: flight physics, mining, survey, trade, missions,
// combat, anomalies, victory and defeat. Pure logic — no drawing, no sound.
// Every random choice comes from the seeded rng, so the same seed + inputs
// always give the same game.
import { SHIP, MINING, COMBAT, ECONOMY, VICTORY, CYCLE_SECONDS, STEP } from './config.js';
import { createRandom, pick, intBetween } from './random.js';
import {
  SYSTEMS, STATIONS, RESOURCES, RESOURCE_KEYS, UPGRADES, CREW, MISSIONS,
  ANOMALIES, PIRATES, findPlanet, PLANET_COUNT,
} from './data.js';

export const EVENT_OVER = 1;
export const EVENT_WIN = 2;
export const EVENT_JUMP = 4;

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_FLIGHT = 'flight';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Orbit radius of a planet from its star (deterministic per index). */
export function orbitRadius(index) {
  return 170 + index * 62;
}
/** Orbit angular speed (radians per second of sim time). */
export function orbitSpeed(index) {
  return 0.045 / (1 + index * 0.35);
}
/** Position of a planet right now, from sim time. */
export function planetPosition(systemIndex, planetIndex, time) {
  const base = planetIndex * 1.7 + systemIndex * 0.9;
  const angle = base + time * orbitSpeed(planetIndex);
  const r = orbitRadius(planetIndex);
  return { x: 640 + Math.cos(angle) * r, y: 360 + Math.sin(angle) * r * 0.82, angle };
}

function emptyCargo() {
  const cargo = {};
  for (const key of RESOURCE_KEYS) cargo[key] = 0;
  return cargo;
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  // Starfield: fixed stars per system, drawn from the seed.
  const stars = [];
  for (let s = 0; s < SYSTEMS.length; s += 1) {
    const sysStars = [];
    for (let i = 0; i < 130; i += 1) {
      sysStars.push({
        x: rng() * 1280, y: rng() * 720, r: 0.4 + rng() * 1.6,
        tw: rng() * Math.PI * 2, bright: 0.35 + rng() * 0.65,
      });
    }
    stars.push(sysStars);
  }
  // Planet stocks: each planet holds a limited stock of each of its resources.
  const stocks = {};
  for (const system of SYSTEMS) {
    for (const planet of system.planets) {
      const stock = {};
      for (const key of Object.keys(planet.resources)) stock[key] = 6 + intBetween(rng, 0, 4);
      stocks[planet.name] = stock;
    }
  }
  const state = {
    seed,
    screen: SCREEN_TITLE,
    panel: null,
    systemIndex: 0,
    time: 0,
    cycle: 1,
    cycleClock: 0,
    ship: {
      x: 640, y: 560, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: SHIP.fuelMax, hull: SHIP.hullMax, credits: ECONOMY.startCredits,
    },
    cargo: emptyCargo(),
    log: [],
    discoveries: [],
    surveyedPlanets: new Set(),
    surveyedSystems: new Set(),
    missionsActive: [],
    missionsDone: [],
    missionsFailed: [],
    kills: 0,
    killsBySystem: {},
    pirates: [],
    shots: [],
    pirateShots: [],
    pirateTimer: 14,
    upgrades: new Set(),
    crew: [],
    anomaly: null,
    anomalyUsed: new Set(),
    selectedPlanet: null,
    mining: null,
    flagshipDead: false,
    victory: null,
    stats: { mined: 0, earned: 0, surveyed: 0, jumps: 0, trades: 0 },
    message: '',
    messageTimer: 0,
    best: 0,
  };
  const world = {
    state,
    rng,
    stars,
    stocks,
    reset,
    step,
    startGame,
    jumpToSystem,
    nearestPlanet,
    cargoUsed,
    maxFuel,
    maxHull,
    maxCargo,
    thrustPower,
    priceOf,
    sellResource,
    buyFuel,
    buyUpgrade,
    hireCrew,
    acceptMission,
    applyAnomaly,
    surveyPlanet,
    addLog,
    addDiscovery,
    checkMissions,
    checkVictory,
    fireLaser,
  };

  function reset() {
    const fresh = createWorld(seed);
    Object.assign(state, fresh.state);
    world.rng = fresh.rng;
    world.stars = fresh.stars;
    world.stocks = fresh.stocks;
  }

  function startGame() {
    state.screen = SCREEN_FLIGHT;
    state.panel = null;
    addLog('Expedition launched from Haven Orbital. The galaxy is yours, Captain.');
    addLog('Fly with W A S D or arrows. E mines near a planet, Q surveys, M opens the map.');
  }

  function maxFuel() {
    return SHIP.fuelMax + (state.upgrades.has('tank') ? 50 : 0);
  }
  function maxHull() {
    return SHIP.hullMax + (state.upgrades.has('hull') ? 50 : 0);
  }
  function maxCargo() {
    return SHIP.cargoMax + (state.upgrades.has('cargo') ? 40 : 0);
  }
  function thrustPower() {
    let p = SHIP.accel;
    if (state.upgrades.has('engine2')) p *= 1.25;
    if (state.upgrades.has('engine3')) p *= 1.25;
    if (state.crew.some((c) => c.id === 'ira')) p *= 1.1;
    return p;
  }
  function cargoUsed() {
    return RESOURCE_KEYS.reduce((n, k) => n + state.cargo[k], 0);
  }

  function addLog(text) {
    state.log.unshift(`Cycle ${state.cycle} — ${text}`);
    if (state.log.length > 40) state.log.length = 40;
  }

  function addDiscovery(text) {
    state.discoveries.unshift(`Cycle ${state.cycle} — ${text}`);
    if (state.discoveries.length > 40) state.discoveries.length = 40;
  }

  function flash(text) {
    state.message = text;
    state.messageTimer = 3;
  }

  function priceOf(station, key) {
    let mult = STATIONS[station][key];
    if (state.crew.some((c) => c.id === 'ezra')) mult *= 1.1;
    return Math.max(1, Math.round(RESOURCES[key].base * mult));
  }

  function nearestPlanet() {
    const system = SYSTEMS[state.systemIndex];
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < system.planets.length; i += 1) {
      const pos = planetPosition(state.systemIndex, i, state.time);
      const d = Math.hypot(state.ship.x - pos.x, state.ship.y - pos.y);
      if (d < bestDist) {
        bestDist = d;
        best = { planet: system.planets[i], index: i, pos, dist: d };
      }
    }
    return best;
  }

  function surveyPlanet() {
    const near = nearestPlanet();
    if (!near || near.dist > near.planet.radius + 70) {
      flash('No planet in survey range.');
      return;
    }
    const name = near.planet.name;
    if (state.surveyedPlanets.has(name)) {
      flash(`${name} is already fully surveyed.`);
      return;
    }
    state.surveyedPlanets.add(name);
    state.stats.surveyed += 1;
    let reward = ECONOMY.surveyReward + near.planet.survey;
    if (state.upgrades.has('scanner')) reward = Math.round(reward * 1.5);
    state.ship.credits += reward;
    state.stats.earned += reward;
    addLog(`Surveyed ${name} (${near.planet.type}). +${reward} cr survey fee.`);
    addDiscovery(`Surveyed ${name}: ${near.planet.flavor}`);
    const system = SYSTEMS[state.systemIndex];
    if (system.planets.every((p) => state.surveyedPlanets.has(p.name))) {
      if (!state.surveyedSystems.has(system.name)) {
        state.surveyedSystems.add(system.name);
        addLog(`SYSTEM CHARTED: ${system.name} fully surveyed! (${state.surveyedSystems.size}/6)`);
        addDiscovery(`System charted: ${system.name}`);
      }
    }
    checkMissions();
    checkVictory();
  }

  function sellResource(key, amount) {
    const near = nearestPlanet();
    const station = near && near.planet.station && near.dist < near.planet.radius + 90
      ? near.planet.station : null;
    if (!station) {
      flash('No station in range to trade with.');
      return false;
    }
    const n = Math.min(amount, state.cargo[key]);
    if (n <= 0) return false;
    let price = priceOf(station, key);
    if (state.crew.some((c) => c.id === 'sana') && key === 'bio') price = Math.round(price * 1.25);
    state.cargo[key] -= n;
    state.ship.credits += price * n;
    state.stats.earned += price * n;
    state.stats.trades += 1;
    addLog(`Sold ${n}x ${RESOURCES[key].name} at ${station} for ${price * n} cr.`);
    checkVictory();
    return true;
  }

  function buyFuel(amount) {
    const near = nearestPlanet();
    const station = near && near.planet.station && near.dist < near.planet.radius + 90
      ? near.planet.station : null;
    if (!station) {
      flash('No station in range to refuel at.');
      return false;
    }
    const room = maxFuel() - state.ship.fuel;
    const n = Math.min(amount, Math.floor(room));
    if (n <= 0) {
      flash('Fuel tank is already full.');
      return false;
    }
    const cost = n * ECONOMY.refuelPerUnit;
    if (state.ship.credits < cost) {
      flash(`Not enough credits to buy ${n} fuel (${cost} cr).`);
      return false;
    }
    state.ship.credits -= cost;
    state.ship.fuel += n;
    addLog(`Refuelled ${n} units at ${station} for ${cost} cr.`);
    return true;
  }

  function buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up || state.upgrades.has(id)) return false;
    if (up.needs && !state.upgrades.has(up.needs)) {
      flash(`Requires ${UPGRADES.find((u) => u.id === up.needs).name} first.`);
      return false;
    }
    if (state.ship.credits < up.cost) {
      flash(`Not enough credits for ${up.name} (${up.cost} cr).`);
      return false;
    }
    state.ship.credits -= up.cost;
    state.upgrades.add(id);
    if (id === 'tank') state.ship.fuel = Math.min(maxFuel(), state.ship.fuel + 50);
    if (id === 'hull') state.ship.hull = Math.min(maxHull(), state.ship.hull + 50);
    addLog(`Installed ${up.name}. ${up.desc}.`);
    return true;
  }

  function hireCrew(id) {
    const member = CREW.find((c) => c.id === id);
    if (!member || state.crew.some((c) => c.id === id)) return false;
    if (state.ship.credits < member.cost) {
      flash(`Not enough credits to hire ${member.name} (${member.cost} cr).`);
      return false;
    }
    state.ship.credits -= member.cost;
    state.crew.push(member);
    addLog(`${member.name} joined the crew (${member.role}). ${member.bonus}.`);
    return true;
  }

  function acceptMission(id) {
    const m = MISSIONS.find((x) => x.id === id);
    if (!m) return false;
    if (state.missionsActive.length >= 3) {
      flash('Mission log full (3 active). Finish one first.');
      return false;
    }
    if (state.missionsActive.some((x) => x.id === id) || state.missionsDone.includes(id)) return false;
    state.missionsActive.push({ ...m, acceptedCycle: state.cycle });
    addLog(`Mission accepted: ${m.title} — ${m.text}`);
    return true;
  }

  function checkMissions() {
    const system = SYSTEMS[state.systemIndex];
    for (const m of [...state.missionsActive]) {
      let done = false;
      if (m.type === 'deliver') {
        const near = nearestPlanet();
        if (near && near.planet.name === m.to && state.cargo[m.resource] >= m.amount) done = true;
      } else if (m.type === 'survey') {
        if (state.surveyedPlanets.has(m.to)) done = true;
      } else if (m.type === 'bounty') {
        if ((state.killsBySystem[m.to] ?? 0) >= m.amount) done = true;
      } else if (m.type === 'flagship') {
        if (state.flagshipDead) done = true;
      }
      if (done) {
        if (m.type === 'deliver') state.cargo[m.resource] -= m.amount;
        state.missionsActive = state.missionsActive.filter((x) => x.id !== m.id);
        state.missionsDone.push(m.id);
        state.ship.credits += m.reward;
        state.stats.earned += m.reward;
        addLog(`MISSION COMPLETE: ${m.title} — +${m.reward} cr.`);
        flash(`Mission complete: ${m.title} (+${m.reward} cr)`);
      } else if (state.cycle > m.acceptedCycle + m.deadline) {
        state.missionsActive = state.missionsActive.filter((x) => x.id !== m.id);
        state.missionsFailed.push(m.id);
        addLog(`MISSION FAILED: ${m.title} — deadline passed.`);
      }
    }
    checkVictory();
  }

  function checkVictory() {
    if (state.victory) return;
    if (state.surveyedSystems.size >= VICTORY.systemsToSurvey) {
      state.victory = { kind: 'Cartographer', text: 'Every system charted. The Atlas is complete — you mapped the galaxy.' };
    } else if (state.ship.credits >= VICTORY.magnateCredits) {
      state.victory = { kind: 'Trade Magnate', text: '100,000 credits. From a rusty shuttle to the richest captain in the galaxy.' };
    } else if (state.flagshipDead) {
      state.victory = { kind: 'Vanquisher', text: 'The Void Marauder flagship is scrap. The lanes are safe again.' };
    }
    if (state.victory) {
      state.screen = SCREEN_WIN;
      state.panel = null;
      addLog(`VICTORY — ${state.victory.kind}!`);
    }
  }

  function jumpToSystem(index) {
    if (index === state.systemIndex) return false;
    const cost = SHIP.jumpFuel - (state.crew.some((c) => c.id === 'yuki') ? 5 : 0);
    if (state.ship.fuel < cost) {
      flash(`Not enough fuel to jump (needs ${cost}). Refuel at a station.`);
      return false;
    }
    state.ship.fuel -= cost;
    state.systemIndex = index;
    state.ship.x = 640;
    state.ship.y = 560;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.pirates = [];
    state.shots = [];
    state.pirateShots = [];
    state.pirateTimer = 12 + rng() * 10;
    state.cycle += 1;
    state.stats.jumps += 1;
    const system = SYSTEMS[index];
    addLog(`Jumped to ${system.name}. ${system.flavor}`);
    // Anomaly on arrival, sometimes (scanner reveals it, otherwise it is a surprise).
    if (rng() < 0.35) {
      const unused = ANOMALIES.filter((a) => !state.anomalyUsed.has(a.id));
      if (unused.length > 0) {
        const anomaly = pick(rng, unused);
        state.anomalyUsed.add(anomaly.id);
        state.anomaly = anomaly;
        state.panel = 'anomaly';
        addLog(`Anomaly detected: ${anomaly.title}.`);
      }
    }
    state.screen = SCREEN_FLIGHT;
    return true;
  }

  function applyAnomaly(choice) {
    const a = state.anomaly;
    if (!a) return;
    const s = state.ship;
    const effects = {
      a01: () => { if (choice === 'a') { state.cargo.titanium = Math.min(maxCargo(), state.cargo.titanium + 3); state.cargo.relic += 1; } },
      a02: () => { if (choice === 'a') { damageShip(8, true); s.fuel = Math.min(maxFuel(), s.fuel + 10); } else s.fuel = Math.max(0, s.fuel - 5); },
      a03: () => { if (choice === 'a') { s.credits += 200; state.stats.earned += 200; } },
      a04: () => { if (choice === 'a') { state.cargo.xenocryst += 4; damageShip(5, true); } else damageShip(3, true); },
      a05: () => { if (choice === 'a') { s.credits += 300; state.stats.earned += 300; } },
      a06: () => { if (choice === 'a') state.cargo.ice += 6; },
      a07: () => { if (choice === 'a') state.miningBoost = true; else { s.credits += 100; state.stats.earned += 100; } },
      a08: () => { if (choice === 'a') state.cargo.relic += 1; else damageShip(10, true); },
      a09: () => { if (choice === 'a') { s.credits += 500; state.stats.earned += 500; addDiscovery('Alien Monolith scanned — first contact data.'); } else { s.credits += 150; state.stats.earned += 150; } },
      a10: () => { if (choice === 'a') s.fuel = Math.max(0, s.fuel - 8); else { s.fuel = Math.max(0, s.fuel - 15); damageShip(4, true); } },
      a11: () => { if (choice === 'a' && s.credits >= 90) { s.credits -= 90; state.cargo.xenocryst += 3; } },
      a12: () => { if (choice === 'a') state.cargo.relic += 2; else { s.credits += 400; state.stats.earned += 400; } },
    };
    if (effects[a.id]) effects[a.id]();
    addLog(`Anomaly — ${a.title}: ${choice === 'a' ? a.aText : a.bText}`);
    state.anomaly = null;
    state.panel = null;
    checkVictory();
  }

  function damageShip(amount, silent) {
    let dmg = amount;
    if (state.upgrades.has('shield')) dmg = Math.max(0, dmg - 20);
    state.ship.hull -= dmg;
    if (!silent) flash(`Hull hit! -${dmg}`);
    if (state.ship.hull <= 0) {
      state.ship.hull = 0;
      state.screen = SCREEN_OVER;
      state.panel = null;
      addLog('SHIP DESTROYED. The expedition ends here.');
    }
  }

  function fireLaser(targetX, targetY) {
    if (state.screen !== SCREEN_FLIGHT || state.panel) return;
    if (state.laserCooldown > 0) return;
    const cooldown = state.upgrades.has('laser') ? 0.14 : COMBAT.laserCooldown;
    state.laserCooldown = cooldown;
    const dx = targetX - state.ship.x;
    const dy = targetY - state.ship.y;
    const len = Math.hypot(dx, dy) || 1;
    let damage = COMBAT.laserDamage;
    if (state.upgrades.has('laser')) damage = Math.round(damage * 1.5);
    if (state.crew.some((c) => c.id === 'dmitri')) damage = Math.round(damage * 1.25);
    state.shots.push({
      x: state.ship.x, y: state.ship.y,
      vx: (dx / len) * COMBAT.laserSpeed, vy: (dy / len) * COMBAT.laserSpeed,
      damage, life: 1.2,
    });
  }

  function spawnPirate(flagship) {
    const system = SYSTEMS[state.systemIndex];
    const pool = flagship ? [PIRATES[5]] : PIRATES.slice(0, 2 + system.danger + (state.cycle > 6 ? 1 : 0));
    const kind = pick(rng, pool);
    const angle = rng() * Math.PI * 2;
    state.pirates.push({
      kind: kind.kind, hull: kind.hull, maxHull: kind.hull, speed: kind.speed,
      fireEvery: kind.fireEvery, color: kind.color, reward: kind.reward,
      flagship: !!kind.flagship,
      x: 640 + Math.cos(angle) * 560, y: 360 + Math.sin(angle) * 320,
      vx: 0, vy: 0, fireTimer: 1 + rng(),
    });
    addLog(flagship
      ? 'WARNING: The Void Marauder flagship has found you!'
      : `Pirate ${kind.kind} on approach!`);
  }

  function step(dt, input) {
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) return 0;
    if (state.screen === SCREEN_PAUSE || state.panel) {
      if (state.messageTimer > 0) state.messageTimer -= dt;
      return 0;
    }
    const s = state.ship;
    state.time += dt;
    state.cycleClock += dt;
    if (state.cycleClock >= CYCLE_SECONDS) {
      state.cycleClock -= CYCLE_SECONDS;
      state.cycle += 1;
      checkMissions();
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.laserCooldown > 0) state.laserCooldown -= dt;

    if (state.screen === SCREEN_FLIGHT) {
      // Steering + thrust.
      if (input.turn !== 0) s.angle += input.turn * SHIP.turnSpeed * dt;
      if (input.thrust && s.fuel > 0) {
        s.vx += Math.cos(s.angle) * thrustPower() * dt;
        s.vy += Math.sin(s.angle) * thrustPower() * dt;
        let fuelUse = SHIP.thrustFuel * dt;
        if (state.crew.some((c) => c.id === 'milo')) fuelUse *= 0.8;
        s.fuel = Math.max(0, s.fuel - fuelUse);
      }
      const drag = Math.exp(-SHIP.drag * dt);
      s.vx *= drag;
      s.vy *= drag;
      const speed = Math.hypot(s.vx, s.vy);
      const maxSpeed = SHIP.maxSpeed * (state.upgrades.has('engine2') ? 1.15 : 1) * (state.upgrades.has('engine3') ? 1.15 : 1);
      if (speed > maxSpeed) {
        s.vx = (s.vx / speed) * maxSpeed;
        s.vy = (s.vy / speed) * maxSpeed;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // Keep the ship in the system view.
      if (s.x < 30) { s.x = 30; s.vx = Math.abs(s.vx) * 0.5; }
      if (s.x > 1250) { s.x = 1250; s.vx = -Math.abs(s.vx) * 0.5; }
      if (s.y < 30) { s.y = 30; s.vy = Math.abs(s.vy) * 0.5; }
      if (s.y > 690) { s.y = 690; s.vy = -Math.abs(s.vy) * 0.5; }

      // Mining: hold interact near a planet.
      const near = nearestPlanet();
      state.selectedPlanet = near && near.dist < near.planet.radius + 90 ? near : null;
      if (input.mine && state.selectedPlanet) {
        const planet = state.selectedPlanet.planet;
        const rate = (state.upgrades.has('drill') ? 2 : 1) * (state.miningBoost ? 1.5 : 1);
        state.mining = state.mining ?? { planet: planet.name, progress: 0 };
        if (state.mining.planet !== planet.name) state.mining = { planet: planet.name, progress: 0 };
        state.mining.progress += dt * rate;
        if (state.mining.progress >= MINING.secondsPerYield) {
          state.mining.progress -= MINING.secondsPerYield;
          const stock = world.stocks[planet.name];
          const available = RESOURCE_KEYS.filter((k) => (stock[k] ?? 0) > 0);
          if (available.length === 0) {
            flash(`${planet.name} is mined out.`);
            state.mining = null;
          } else if (cargoUsed() >= maxCargo()) {
            flash('Cargo bay is full. Sell at a station.');
            state.mining = null;
          } else if (s.fuel < MINING.fuelPerYield) {
            flash('Not enough fuel to run the drill.');
            state.mining = null;
          } else {
            const key = pick(rng, available);
            stock[key] -= 1;
            state.cargo[key] += 1;
            s.fuel = Math.max(0, s.fuel - MINING.fuelPerYield);
            state.stats.mined += 1;
            if (state.stats.mined % 5 === 0) addLog(`Mined ${state.stats.mined} units so far. Hold: ${cargoUsed()}/${maxCargo()}.`);
          }
        }
      } else {
        state.mining = null;
      }

      // Pirates.
      const system = SYSTEMS[state.systemIndex];
      state.pirateTimer -= dt;
      if (state.pirateTimer <= 0 && state.pirates.length < 2 + system.danger) {
        state.pirateTimer = COMBAT.pirateSpawnEvery + rng() * 10;
        spawnPirate(false);
      }
      // Flagship appears at Null once the mission is accepted.
      if (state.missionsActive.some((m) => m.id === 'm23') && !state.flagshipDead
        && state.systemIndex === 5 && !state.pirates.some((p) => p.flagship)) {
        spawnPirate(true);
      }
      for (const pirate of state.pirates) {
        const dx = s.x - pirate.x;
        const dy = s.y - pirate.y;
        const d = Math.hypot(dx, dy) || 1;
        pirate.vx += (dx / d) * pirate.speed * 0.6 * dt;
        pirate.vy += (dy / d) * pirate.speed * 0.6 * dt;
        pirate.x += pirate.vx * dt;
        pirate.y += pirate.vy * dt;
        pirate.fireTimer -= dt;
        if (pirate.fireTimer <= 0 && d < 420) {
          pirate.fireTimer = pirate.fireEvery;
          state.pirateShots.push({
            x: pirate.x, y: pirate.y,
            vx: (dx / d) * COMBAT.pirateShotSpeed, vy: (dy / d) * COMBAT.pirateShotSpeed,
            life: 2.2,
          });
        }
      }
      // Player shots vs pirates.
      for (const shot of state.shots) {
        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        shot.life -= dt;
        for (const pirate of state.pirates) {
          if (Math.hypot(shot.x - pirate.x, shot.y - pirate.y) < 22) {
            pirate.hull -= shot.damage;
            shot.life = 0;
            break;
          }
        }
      }
      state.shots = state.shots.filter((sh) => sh.life > 0 && sh.x > 0 && sh.x < 1280 && sh.y > 0 && sh.y < 720);
      // Pirate shots vs ship.
      for (const shot of state.pirateShots) {
        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        shot.life -= dt;
        if (Math.hypot(shot.x - s.x, shot.y - s.y) < 18) {
          shot.life = 0;
          damageShip(COMBAT.pirateShotDamage);
          if (state.screen !== SCREEN_FLIGHT) return EVENT_OVER;
        }
      }
      state.pirateShots = state.pirateShots.filter((sh) => sh.life > 0 && sh.x > -20 && sh.x < 1300 && sh.y > -20 && sh.y < 740);
      // Dead pirates are removed; the wrapper credits their bounties.
      state.pirates = state.pirates.filter((p) => p.hull > 0);

      // Fuel empty: rescue or stranded.
      if (s.fuel <= 0 && Math.hypot(s.vx, s.vy) < 5) {
        if (s.credits >= ECONOMY.rescueCost) {
          s.credits -= ECONOMY.rescueCost;
          s.fuel = 30;
          s.x = 640;
          s.y = 560;
          s.vx = 0;
          s.vy = 0;
          addLog(`Out of fuel — rescue tug towed you to the lane (-${ECONOMY.rescueCost} cr).`);
          flash('Rescued by a passing tug. Fuel +30.');
        } else {
          state.screen = SCREEN_OVER;
          state.panel = null;
          addLog('Out of fuel, out of credits. The ship drifts, silent.');
          return EVENT_OVER;
        }
      }
    }
    if (state.victory) return EVENT_WIN;
    return 0;
  }

  // Kill ledger: step() filters dead pirates; this wrapper records them first.
  // (Kept separate so the filter above stays simple and deterministic.)
  const rawStep = step;
  world.step = function stepWithKills(dt, input) {
    // Pirates only lose hull inside rawStep; capture the pre-step list and
    // diff by identity afterwards to credit the kills.
    const before = [...state.pirates];
    const result = rawStep(dt, input);
    const survivors = new Set(state.pirates);
    const gone = before.filter((p) => !survivors.has(p));
    if (gone.length > 0) {
      for (const d of gone) {
        state.kills += 1;
        const sysName = SYSTEMS[state.systemIndex].name;
        state.killsBySystem[sysName] = (state.killsBySystem[sysName] ?? 0) + 1;
        state.ship.credits += d.reward;
        state.stats.earned += d.reward;
        addLog(`Destroyed ${d.kind}! Bounty +${d.reward} cr.`);
        if (d.flagship) {
          state.flagshipDead = true;
          addLog('THE FLAGSHIP IS DOWN. The Void Marauder is finished.');
        }
        if (rng() < 0.5) {
          const key = pick(rng, ['titanium', 'helium', 'ice']);
          if (cargoUsed() < maxCargo()) {
            state.cargo[key] += 1;
            addLog(`Salvaged 1x ${RESOURCES[key].name} from the wreck.`);
          }
        }
      }
      checkMissions();
      checkVictory();
    }
    return result;
  };

  return world;
}
