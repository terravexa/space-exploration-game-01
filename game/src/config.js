// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One in-game cycle (day) lasts this many real seconds of flight. */
export const CYCLE_SECONDS = 45;

export const SHIP = {
  accel: 260,
  maxSpeed: 320,
  drag: 0.35,
  turnSpeed: 4.6,
  radius: 14,
  fuelMax: 100,
  thrustFuel: 0.55, // fuel per second of thrust
  jumpFuel: 15, // fuel to jump between star systems
  hullMax: 100,
  cargoMax: 40,
};

export const MINING = {
  secondsPerYield: 1.6,
  fuelPerYield: 0.8,
};

export const COMBAT = {
  laserCooldown: 0.28,
  laserSpeed: 620,
  laserDamage: 12,
  pirateShotSpeed: 300,
  pirateShotDamage: 6,
  pirateSpawnEvery: 26, // seconds, in hostile systems
  bountyPerKill: 120,
};

export const ECONOMY = {
  startCredits: 250,
  refuelPerUnit: 2, // credits per unit of fuel
  rescueCost: 150,
  surveyReward: 90,
  missionRewardMin: 180,
};

/** Victory thresholds: survey all systems / hold this many credits / kill the flagship. */
export const VICTORY = { magnateCredits: 100000, systemsToSurvey: 6 };

export const PALETTE = {
  backdrop: '#05070f',
  panel: '#0d1526',
  panelEdge: '#2a3a5c',
  text: '#e8eef7',
  muted: '#93a1bd',
  accent: '#ffd166',
  cyan: '#4fc3f7',
  green: '#7ee081',
  red: '#ff6b6b',
  orange: '#ff9f43',
  purple: '#c77dff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

/** localStorage key for the best run (this browser only). */
export const BEST_KEY = 'starward.best';
