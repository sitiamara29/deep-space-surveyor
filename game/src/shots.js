// Staged screenshot autopilot for Aether Survey (?shot=start|play|end).
import { STEP, SHIP, MAP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 28;
const END_LIMIT_SECONDS = 600;

/**
 * Autopilot for screenshot rendering: steers the ship toward the nearest un-surveyed planet,
 * applies thruster when facing it, and automatically triggers survey when close.
 */
function autopilot(state) {
  const player = state.player;
  let target = null;
  let minDist = Infinity;

  for (let i = 0; i < state.planets.length; i++) {
    const p = state.planets[i];
    if (p.surveyed) continue;
    const dist = Math.hypot(p.x - player.x, p.y - player.y);
    if (dist < minDist) {
      minDist = dist;
      target = p;
    }
  }

  let left = false;
  let right = false;
  let thrust = false;
  let scan = false;

  if (target) {
    const angleToTarget = Math.atan2(target.y - player.y, target.x - player.x);
    let diff = angleToTarget - player.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    if (diff > 0.08) right = true;
    else if (diff < -0.08) left = true;

    if (Math.abs(diff) < 0.6 && minDist > 120) {
      thrust = true;
    }

    if (minDist < target.radius + SHIP.scanRange) {
      scan = true;
    }
  }

  return { left, right, thrust, scan };
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i++) {
      world.step(STEP, { left: false, right: false, thrust: false, scan: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i++) {
    const controls = autopilot(world.state);
    const events = world.step(STEP, controls);
    if (name === 'end' && (events & EVENT_OVER || world.state.player.fuel <= 0)) {
      break;
    }
  }

  const over = name === 'end' || world.state.player.fuel <= 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.surveyCount };
}
