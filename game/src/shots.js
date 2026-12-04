// The screenshot scenes behind ?shot=start|play|map|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a real game looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { SCREEN_FLIGHT, SCREEN_MAP, SCREEN_OVER, SCREEN_TITLE } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const MAP_SECONDS = 34;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Steer the ship toward a point: turn toward it, thrust when roughly aligned. */
function steerTo(state, tx, ty) {
  const ship = state.ship;
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = diff > 0.15 ? 1 : diff < -0.15 ? -1 : 0;
  return { thrust: Math.abs(diff) < 0.9, turn, mine: false, fire: false };
}

/**
 * Set `world` to the named scene (start, play, map or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name !== 'play' && name !== 'map' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { thrust: false, turn: 0, mine: false, fire: false });
    state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  world.startGame();
  let surveyedOnce = false;
  let minedSeconds = 0;
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'map' ? MAP_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const near = world.nearestPlanet();
    // The end scene plays well for 40 seconds (mine, survey, fight), then the
    // pilot stops fighting back and the pirates finish the ship.
    const reckless = name === 'end' && i >= 40 / STEP;
    let input;
    if (reckless) {
      input = { thrust: false, turn: 0, mine: false, fire: false };
    } else if (near && near.dist < near.planet.radius + 70) {
      // In range: mine, then survey once, then keep mining.
      if (!surveyedOnce) {
        world.surveyPlanet();
        surveyedOnce = true;
      }
      minedSeconds += STEP;
      input = { thrust: false, turn: 0, mine: true, fire: false };
    } else if (near) {
      input = steerTo(state, near.pos.x, near.pos.y);
    } else {
      input = { thrust: true, turn: 0, mine: false, fire: false };
    }
    // Fire at the nearest pirate when one appears (never once the end
    // scene's pilot has stopped fighting back).
    if (!reckless && state.pirates.length > 0) {
      const p = state.pirates[0];
      world.fireLaser(p.x, p.y);
    }
    const event = world.step(STEP, input);
    if (event & 1) break; // game over
    if (state.screen === SCREEN_OVER) break;
  }
  if (name === 'map') {
    state.screen = SCREEN_MAP;
    return { screen: SCREEN_MAP };
  }
  if (state.screen === SCREEN_OVER) return { screen: SCREEN_OVER };
  return { screen: SCREEN_FLIGHT };
}
