// Turkey Run — deterministic staging for the maker's screenshots.
// `?shot=<name>&seed=<n>` puts the game in an exact, reproducible
// state and the bootstrap renders one frame of it: the screenshots
// are real renders of the game's own code, never staged by hand.
// The autopilot plays; the human never touches these states.
import { makeWorld, stepWorld, autopilotInput, STEP } from './world.js';

function runAutopilot(world, maxSteps, until) {
  for (let i = 0; i < maxSteps; i++) {
    stepWorld(world, autopilotInput(world), STEP);
    if (until && until(world)) break;
  }
  return world;
}

export function stageShot(name, seed = 7) {
  const world = makeWorld(seed);
  if (name === 'title') {
    return world; // fresh world: title screen, turkey + farmer idle
  }
  if (name === 'play') {
    stepWorld(world, { jump: true, slide: false, start: true, restart: false, pause: false }, STEP);
    runAutopilot(world, 60 * 14); // ~14 s in: farmyard, obstacles + corn in view
    return world;
  }
  if (name === 'kitchen') {
    stepWorld(world, { jump: true, slide: false, start: true, restart: false, pause: false }, STEP);
    runAutopilot(world, 60 * 120, (w) => w.distanceM >= 1750); // kitchen zone, mid-run
    return world;
  }
  if (name === 'end') {
    stepWorld(world, { jump: true, slide: false, start: true, restart: false, pause: false }, STEP);
    runAutopilot(world, 60 * 150, (w) => w.screen === 'end'); // escaped at the gate
    return world;
  }
  return world;
}

export const SHOT_NAMES = ['title', 'play', 'kitchen', 'end'];
