// Turkey Run — pure game logic. No DOM, no canvas, no Math.random:
// every decision comes from the seeded RNG, so the same seed replays
// the same run. The browser loop and the Node autopilot test both drive
// this one function, stepWorld, at a fixed 1/60 s step.
import {
  VIEW_W, GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H_STAND, TURKEY_H_SLIDE,
  GRAVITY, JUMP_V, SLIDE_TIME, START_HEARTS, GOAL_METERS, PX_PER_METER,
  BASE_SPEED, SPEED_PER_METER, MAX_SPEED, MIN_GAP_FACTOR, GAP_RANDOM,
  FARMER_GAP_START, FARMER_GAP_PER_HIT, FARMER_GAP_RECOVER_PER_METER,
  FARMER_GAP_MIN, ZONES, SCORES,
} from './config.js';
import { mulberry32, pick, range, chance } from './random.js';

export const STEP = 1 / 60;

// Obstacle shapes. `kind` decides the dodge: 'jump' clears it from the
// air, 'slide' passes under it, 'slow' only steals speed.
const OBSTACLES = {
  fence: { w: 34, h: 74, kind: 'jump' },
  hay: { w: 72, h: 54, kind: 'jump' },
  log: { w: 96, h: 42, kind: 'jump' },
  branch: { w: 64, h: 64, kind: 'slide', top: 118 }, // hangs overhead; open gap below is 54 px
  oven: { w: 100, h: 98, kind: 'jump' },
  knife: { w: 30, h: 84, kind: 'jump' },
  puddle: { w: 130, h: 10, kind: 'slow' },
};

// Which obstacles each zone throws at the turkey.
const ZONE_TABLES = [
  ['fence', 'hay', 'log', 'branch'],
  ['branch', 'log', 'fence', 'hay', 'branch'],
  ['oven', 'knife', 'puddle', 'fence', 'oven', 'knife'],
];

export function makeWorld(seed = 1) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    screen: 'title', // 'title' | 'play' | 'end'
    paused: false,
    timeSec: 0,
    frames: 0,
    distancePx: 0,
    distanceM: 0,
    score: 0,
    bonus: 0, // points from pickups; score is floor(distanceM) + bonus
    corn: 0,
    feathers: 0,
    hearts: START_HEARTS,
    speed: BASE_SPEED,
    zone: 0,
    zoneBannerT: 0,
    farmerGap: FARMER_GAP_START,
    turkey: {
      y: GROUND_Y, // feet
      vy: 0,
      onGround: true,
      sliding: false,
      slideT: 0,
      invulnT: 0,
      legPhase: 0,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    nextSpawnPx: 700,
    nextCornPx: 420,
    pieSpawnedThisZone: false,
    endReason: null, // 'escaped' | 'caught'
    shakeT: 0,
    events: [],
  };
}

function zoneOf(distanceM) {
  for (let i = 0; i < ZONES.length; i++) {
    if (distanceM < ZONES[i].until) return i;
  }
  return ZONES.length - 1;
}

function turkeyBox(world) {
  const t = world.turkey;
  const h = t.sliding ? TURKEY_H_SLIDE : TURKEY_H_STAND;
  return { x: TURKEY_X + 6, y: t.y - h, w: TURKEY_W - 12, h };
}

function obstacleBox(ob) {
  const shape = OBSTACLES[ob.type];
  if (shape.kind === 'slide') {
    // The branch hangs to 46 px above the ground: a standing turkey
    // (54 px tall) clips it, a sliding turkey (30 px) clears it.
    return { x: ob.x + 4, y: GROUND_Y - shape.top, w: ob.w - 8, h: shape.top - 46 };
  }
  return { x: ob.x + 4, y: GROUND_Y - shape.h, w: ob.w - 8, h: shape.h };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: range(world.rng, -160, 160),
      vy: range(world.rng, -260, -40),
      life: range(world.rng, 0.35, 0.7),
      color,
    });
  }
  if (world.particles.length > 120) world.particles.splice(0, world.particles.length - 120);
}

function spawnObstacle(world) {
  const table = ZONE_TABLES[world.zone];
  const type = pick(world.rng, table);
  const shape = OBSTACLES[type];
  world.obstacles.push({ type, x: VIEW_W + 90, w: shape.w, h: shape.h, hit: false });
  const gap = Math.max(world.speed * MIN_GAP_FACTOR, 420) + world.rng() * GAP_RANDOM;
  world.nextSpawnPx = world.distancePx + gap;
}

function spawnPickups(world) {
  // A corn line on the ground, a corn arc over the next jump, or — rarely —
  // a golden feather high up that only a jump can reach. A pie slice
  // (repairs one heart) shows up once a zone at most.
  const roll = world.rng();
  const baseX = VIEW_W + 90;
  if (roll < 0.45) {
    const n = 3 + Math.floor(world.rng() * 3);
    for (let i = 0; i < n; i++) {
      world.pickups.push({ type: 'corn', x: baseX + i * 44, y: GROUND_Y - 34, taken: false });
    }
  } else if (roll < 0.7) {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const arc = Math.sin((i / (n - 1)) * Math.PI);
      world.pickups.push({ type: 'corn', x: baseX + i * 52, y: GROUND_Y - 34 - arc * 120, taken: false });
    }
  } else if (roll < 0.78) {
    world.pickups.push({ type: 'feather', x: baseX + 60, y: GROUND_Y - 168, taken: false });
  } else if (roll < 0.86 && world.hearts < START_HEARTS && !world.pieSpawnedThisZone) {
    world.pieSpawnedThisZone = true;
    world.pickups.push({ type: 'pie', x: baseX + 60, y: GROUND_Y - 60, taken: false });
  }
  world.nextCornPx = world.distancePx + 520 + world.rng() * 620;
}

function hitTurkey(world, ob) {
  const t = world.turkey;
  ob.hit = true;
  world.hearts -= 1;
  t.invulnT = 1.2;
  world.farmerGap = Math.max(FARMER_GAP_MIN, world.farmerGap - FARMER_GAP_PER_HIT);
  world.shakeT = 0.35;
  world.events.push('hit');
  burst(world, TURKEY_X + TURKEY_W / 2, t.y - 30, '#e0483e', 14);
  if (world.hearts <= 0) {
    world.screen = 'end';
    world.endReason = 'caught';
    world.events.push('caught');
  }
}

export function stepWorld(world, input, dt = STEP) {
  world.events = [];
  if (input.pause) world.paused = !world.paused;
  if (world.paused) return world;

  if (world.screen === 'title') {
    world.timeSec += dt;
    if (input.start || input.jump) {
      world.screen = 'play';
      world.events.push('start');
    }
    return world;
  }

  if (world.screen === 'end') {
    world.timeSec += dt;
    if (input.restart || input.jump) {
      const seed = world.seed;
      const fresh = makeWorld(seed);
      Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
      world.screen = 'play';
      world.events.push('restart');
    }
    return world;
  }

  // ---- play ----
  const t = world.turkey;
  world.timeSec += dt;
  world.frames += 1;

  // Zone line crossed?
  const z = zoneOf(world.distanceM);
  if (z !== world.zone) {
    world.zone = z;
    world.zoneBannerT = 2.2;
    world.pieSpawnedThisZone = false;
    world.events.push('zone');
  }
  if (world.zoneBannerT > 0) world.zoneBannerT -= dt;
  if (world.shakeT > 0) world.shakeT -= dt;
  if (t.invulnT > 0) t.invulnT -= dt;

  // Speed, with a puddle slow-down applied below.
  let speed = Math.min(
    BASE_SPEED + world.distanceM * SPEED_PER_METER + ZONES[world.zone].speed,
    MAX_SPEED,
  );

  // Jump / slide input (edge-triggered by the caller).
  if (input.jump && t.onGround && !t.sliding) {
    t.vy = JUMP_V;
    t.onGround = false;
    world.events.push('jump');
  }
  if (input.slide && t.onGround) {
    t.sliding = true;
    t.slideT = SLIDE_TIME;
  }
  if (t.sliding) {
    t.slideT -= dt;
    if (t.slideT <= 0 || !t.onGround) t.sliding = false;
  }

  // Vertical physics.
  if (!t.onGround) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
    }
  }
  t.legPhase += (speed / 60) * dt;

  // Scroll the world.
  const box = turkeyBox(world);
  const inPuddle = world.obstacles.some(
    (ob) => ob.type === 'puddle' && !ob.hit && box.x + box.w > ob.x && box.x < ob.x + ob.w,
  );
  if (inPuddle) speed *= 0.6;
  world.speed = speed;
  const dx = speed * dt;
  world.distancePx += dx;
  world.distanceM = world.distancePx / PX_PER_METER;
  world.score = Math.floor(world.distanceM) * SCORES.meter + world.bonus;
  world.farmerGap = Math.min(
    FARMER_GAP_START,
    world.farmerGap + (dx / PX_PER_METER) * FARMER_GAP_RECOVER_PER_METER,
  );

  // Spawn ahead, cull behind.
  if (world.distancePx >= world.nextSpawnPx) spawnObstacle(world);
  if (world.distancePx >= world.nextCornPx) spawnPickups(world);
  for (const ob of world.obstacles) ob.x -= dx;
  for (const p of world.pickups) p.x -= dx;
  world.obstacles = world.obstacles.filter((ob) => ob.x + ob.w > -120);
  world.pickups = world.pickups.filter((p) => p.x > -60);

  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const pb = { x: p.x - 14, y: p.y - 14, w: 28, h: 28 };
    if (overlaps(box, pb)) {
      p.taken = true;
      if (p.type === 'corn') {
        world.corn += 1;
        world.bonus += SCORES.corn;
        world.farmerGap = Math.min(FARMER_GAP_START, world.farmerGap + 3);
        world.events.push('corn');
        burst(world, p.x, p.y, '#f5c542', 6);
      } else if (p.type === 'feather') {
        world.feathers += 1;
        world.bonus += SCORES.feather;
        world.events.push('feather');
        burst(world, p.x, p.y, '#ffd94a', 10);
      } else if (p.type === 'pie') {
        world.hearts = Math.min(START_HEARTS, world.hearts + 1);
        world.bonus += SCORES.pie;
        world.events.push('pie');
        burst(world, p.x, p.y, '#ff8fb0', 10);
      }
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken);

  // Obstacle collisions.
  for (const ob of world.obstacles) {
    if (ob.hit || ob.type === 'puddle') continue;
    if (overlaps(box, obstacleBox(ob))) hitTurkey(world, ob);
    if (world.screen !== 'play') break;
  }

  // Particles.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 900 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  // The finish line: the forest gate at GOAL_METERS.
  if (world.distanceM >= GOAL_METERS && world.screen === 'play') {
    world.screen = 'end';
    world.endReason = 'escaped';
    world.events.push('escaped');
    burst(world, TURKEY_X + 20, GROUND_Y - 60, '#ffd94a', 26);
  }

  return world;
}

// The autopilot: a fair player that only reacts to what is on screen.
// Jump when a jump-obstacle is one reaction window out, slide under a
// branch while it is overhead. Used by the Node test and the ?autopilot
// browser mode — never by the graded entry itself.
export function autopilotInput(world) {
  const input = { jump: false, slide: false, start: true, restart: false, pause: false };
  if (world.screen !== 'play') return input;
  const t = world.turkey;
  let nearest = null;
  for (const ob of world.obstacles) {
    if (ob.type === 'puddle' || ob.hit) continue;
    if (ob.x + ob.w < TURKEY_X - 20) continue;
    if (!nearest || ob.x < nearest.x) nearest = ob;
  }
  if (!nearest) return input;
  const shape = OBSTACLES[nearest.type];
  const gapAhead = nearest.x - (TURKEY_X + TURKEY_W);
  if (shape.kind === 'slide') {
    // Keep sliding from approach until the branch is fully behind us:
    // holding slide re-arms the slide timer every step.
    if (gapAhead < 200 && gapAhead > -nearest.w && t.onGround) input.slide = true;
    return input;
  }
  // Jump obstacles: the jump arc is h(t) = JUMP_V*t - GRAVITY/2*t^2.
  // The turkey's feet must be above the obstacle's height for the whole
  // x-overlap, from front contact to back clearance. That gives a
  // window for the gap ahead: (speed*tAscend, speed*tDescend - w - W).
  // Jump the first frame the gap enters it — jumping a fixed distance
  // out fails wide obstacles (the arc ends before the back clears).
  // JUMP_V is signed (negative = upward); the arc math wants its magnitude.
  const V0 = -JUMP_V;
  const disc = Math.sqrt(V0 * V0 - 2 * GRAVITY * shape.h);
  const tAscend = (V0 - disc) / GRAVITY;
  const tDescend = (V0 + disc) / GRAVITY;
  const hi = world.speed * tDescend - nearest.w - TURKEY_W - 10;
  const lo = world.speed * tAscend + 4;
  if (gapAhead <= hi && gapAhead > lo && t.onGround && !t.sliding) {
    input.jump = true;
  }
  return input;
}
