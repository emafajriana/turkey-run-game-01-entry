// Turkey Run — browser bootstrap. Owns the canvas, the frame loop and
// the query params; the game itself lives in world.js / render.js.
// Modes:
//   (no params)        normal play, seed from the clock
//   ?autopilot=1       the autopilot plays (verification only)
//   ?shot=<name>&seed= stage one exact state and render a single frame
//                      (screenshot mode — no loop, no audio)
import { VIEW_W, VIEW_H } from './config.js';
import { makeWorld, stepWorld, autopilotInput, STEP } from './world.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const shotName = params.get('shot');
const autopilot = params.get('autopilot') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const audio = makeAudio();
const inputApi = makeInput(canvas);
let pauseEdge = false;
let muted = false;
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' && !e.repeat) pauseEdge = true;
  if (e.code === 'KeyM' && !e.repeat) {
    muted = !muted;
    audio.muted = muted;
  }
  if (e.code === 'Space' || e.code === 'ArrowUp') audio.unlock();
});

// Screenshot mode: one staged frame, then stop. No loop, no sound.
if (shotName) {
  const world = stageShot(shotName, Number.isFinite(seedParam) ? seedParam : 7);
  render(ctx, world);
  window.__shotWorld = world;
} else {
  const world = makeWorld(seed);
  window.__world = world;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      const input = autopilot ? autopilotInput(world) : inputApi.readInput();
      input.pause = pauseEdge;
      pauseEdge = false;
      stepWorld(world, input, STEP);
      for (const ev of world.events) audio.playEvent(ev);
      acc -= STEP;
      guard += 1;
    }
    render(ctx, world);
  }
  requestAnimationFrame(frame);
}
