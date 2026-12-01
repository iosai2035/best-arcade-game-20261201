// The screenshot scenes behind ?shot=title|play|wave|over. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot, so
// the frame is what a short game really looks like and the same seed always gives the same
// frame. The careful pilot chases the nearest mote and flees any shard that comes close;
// the reckless one (for the game-over scene) chases motes and ignores shards, so it is
// caught out once the storm thickens, as a hurried player is.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const OVER_LIMIT_SECONDS = 180;

/** Steer toward the nearest mote; add a flee push from any shard within 150 px. */
function autopilot(state, reckless) {
  const player = state.player;
  let move = { x: 0, y: 0 };
  let nearest = null;
  let nearestDistance = Infinity;
  for (const mote of state.motes) {
    const distance = Math.hypot(mote.x - player.x, mote.y - player.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = mote;
    }
  }
  if (nearest) {
    const dx = nearest.x - player.x;
    const dy = nearest.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    move = { x: dx / length, y: dy / length };
  }
  if (!reckless) {
    for (const shard of state.shards) {
      const dx = player.x - shard.x;
      const dy = player.y - shard.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 150 && distance > 1) {
        const push = (150 - distance) / 150;
        move.x += (dx / distance) * push * 1.6;
        move.y += (dy / distance) * push * 1.2;
      }
    }
    const length = Math.hypot(move.x, move.y);
    if (length > 1) {
      move.x /= length;
      move.y /= length;
    }
  }
  return move;
}

function runSteps(world, seconds, reckless, demo) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const events = world.step(STEP, autopilot(world.state, reckless), demo);
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score
 * to show. The wave scene jumps straight to wave 4, so the frame shows a dense storm.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runSteps(world, PLAY_SECONDS, false, false);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    world.jumpToWave(4);
    runSteps(world, PLAY_SECONDS, false, false);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'over') {
    runSteps(world, OVER_LIMIT_SECONDS, true, false);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  runSteps(world, TITLE_SECONDS, false, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
