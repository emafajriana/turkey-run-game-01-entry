// Turkey Run — canvas renderer. Every sprite is drawn from primitives
// (no image assets at all): the turkey, the farmer, the oven, the knife
// and the farm itself are all code. Three palettes, one per zone.
import {
  VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H_STAND,
  TURKEY_H_SLIDE, GOAL_METERS, PX_PER_METER, ZONES,
} from './config.js';

const PALETTES = [
  { // FARMYARD — golden autumn afternoon
    skyTop: '#f7b733', skyBottom: '#fceabb', sun: '#fff3b0',
    hill: '#8fae5d', hillFar: '#b5c98a', ground: '#7da05c', dirt: '#c98f4e',
    tree: '#5d8a3c', accent: '#b8452c',
  },
  { // FOREST — deep green shade
    skyTop: '#2e5d43', skyBottom: '#9dbb8a', sun: '#f4e9c8',
    hill: '#3e6b34', hillFar: '#6d8f57', ground: '#4a7a3f', dirt: '#8a6b45',
    tree: '#2c5230', accent: '#d8a13c',
  },
  { // KITCHEN YARD — dusk, warm windows
    skyTop: '#3b2d5c', skyBottom: '#e08a5c', sun: '#ffb36b',
    hill: '#4a3a6b', hillFar: '#6b558a', ground: '#5c4a72', dirt: '#7a5c68',
    tree: '#33264d', accent: '#ffcf5c',
  },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e0483e' : 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  const sliding = t.sliding;
  const h = sliding ? TURKEY_H_SLIDE : TURKEY_H_STAND;
  const cx = TURKEY_X + TURKEY_W / 2;
  const feetY = t.y;
  const blink = t.invulnT > 0 && Math.floor(world.timeSec * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(cx, feetY);
  if (sliding) ctx.scale(1.25, 0.62);

  // Tail fan: five feathers fanning behind.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-14, -h + 12);
    ctx.rotate(i * 0.38);
    ctx.beginPath();
    ctx.ellipse(0, -20, 7, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#c98f4e' : '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -20, 3.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(0, -h / 2 - 2, 24, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#54371d';
  ctx.beginPath();
  ctx.ellipse(-4, -h / 2, 13, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.arc(16, -h - 4, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak + wattle.
  ctx.fillStyle = '#f08c1e';
  ctx.beginPath();
  ctx.moveTo(25, -h - 6);
  ctx.lineTo(35, -h - 2);
  ctx.lineTo(25, -h + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(24, -h + 6, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(19, -h - 7, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Legs (running scissor when on the ground).
  ctx.strokeStyle = '#f08c1e';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const swing = t.onGround ? Math.sin(t.legPhase * 9) * 8 : 4;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -4);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();

  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  const x = TURKEY_X - gap;
  if (x < -80) return;
  const run = Math.sin(world.timeSec * 11);
  ctx.save();
  ctx.translate(x, GROUND_Y);
  // Legs.
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(run * 9, 0);
  ctx.moveTo(0, -34);
  ctx.lineTo(-run * 9, 0);
  ctx.stroke();
  // Overalls body.
  ctx.fillStyle = '#4a6b8a';
  roundRect(ctx, -13, -72, 26, 40, 7);
  ctx.fill();
  // Shirt + arms pumping.
  ctx.fillStyle = '#b8452c';
  ctx.fillRect(-15, -70, 30, 12);
  ctx.strokeStyle = '#b8452c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-12, -64);
  ctx.lineTo(-22, -48 + run * 5);
  ctx.moveTo(12, -64);
  ctx.lineTo(24, -48 - run * 5);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -82, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8a13c';
  ctx.beginPath();
  ctx.ellipse(0, -90, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -102, 18, 12);
  // Angry eyes.
  ctx.fillStyle = '#1d1d1d';
  ctx.fillRect(2, -86, 3, 3);
  ctx.fillRect(8, -86, 3, 3);
  ctx.restore();
}

function drawObstacle(ctx, ob, timeSec) {
  const x = ob.x;
  if (ob.type === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x, GROUND_Y - 74, 6, 74);
    ctx.fillRect(x + 28, GROUND_Y - 74, 6, 74);
    ctx.fillRect(x - 2, GROUND_Y - 66, 38, 8);
    ctx.fillRect(x - 2, GROUND_Y - 40, 38, 8);
    ctx.fillStyle = '#a06a35';
    ctx.fillRect(x - 2, GROUND_Y - 66, 38, 3);
  } else if (ob.type === 'hay') {
    ctx.fillStyle = '#d8a13c';
    roundRect(ctx, x, GROUND_Y - 54, 72, 54, 12);
    ctx.fill();
    ctx.strokeStyle = '#b07f22';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 8, GROUND_Y - 40 + i * 14);
      ctx.lineTo(x + 64, GROUND_Y - 40 + i * 14);
      ctx.stroke();
    }
  } else if (ob.type === 'log') {
    ctx.fillStyle = '#6b4423';
    roundRect(ctx, x, GROUND_Y - 42, 96, 42, 18);
    ctx.fill();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath();
    ctx.arc(x + 96, GROUND_Y - 21, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 96, GROUND_Y - 21, 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ob.type === 'branch') {
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, GROUND_Y - 118);
    ctx.quadraticCurveTo(x + 32, GROUND_Y - 138, x + 70, GROUND_Y - 112);
    ctx.stroke();
    ctx.fillStyle = '#3e6b34';
    for (const [lx, ly, r] of [[8, -112, 16], [32, -124, 19], [56, -110, 15]]) {
      ctx.beginPath();
      ctx.arc(x + lx, GROUND_Y + ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DUCK!', x + 32, GROUND_Y - 128);
  } else if (ob.type === 'oven') {
    ctx.fillStyle = '#5c5c66';
    roundRect(ctx, x, GROUND_Y - 98, 100, 98, 8);
    ctx.fill();
    ctx.fillStyle = '#2c2c34';
    roundRect(ctx, x + 12, GROUND_Y - 78, 76, 56, 6);
    ctx.fill();
    const flick = 0.6 + Math.sin(timeSec * 9 + x) * 0.4;
    ctx.fillStyle = `rgba(255,${Math.floor(120 + 80 * flick)},40,${0.75 * flick + 0.2})`;
    roundRect(ctx, x + 20, GROUND_Y - 70, 60, 40, 4);
    ctx.fill();
    ctx.fillStyle = '#ffcf5c';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', x + 50, GROUND_Y - 84);
  } else if (ob.type === 'knife') {
    const sway = Math.sin(timeSec * 3 + x * 0.05) * 0.25;
    ctx.save();
    ctx.translate(x + 15, GROUND_Y - 84);
    ctx.rotate(sway);
    ctx.fillStyle = '#d7dbe2';
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(10, -8);
    ctx.lineTo(10, 40);
    ctx.lineTo(-10, 40);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(-11, 40, 22, 22);
    ctx.restore();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 4, GROUND_Y - 6, 38, 6);
  } else if (ob.type === 'puddle') {
    ctx.fillStyle = 'rgba(90,160,220,0.75)';
    ctx.beginPath();
    ctx.ellipse(x + 65, GROUND_Y - 4, 65, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + 45, GROUND_Y - 6, 22, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickup(ctx, p, timeSec) {
  const bob = Math.sin(timeSec * 4 + p.x * 0.02) * 3;
  if (p.type === 'corn') {
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9931f';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4, -11);
      ctx.lineTo(i * 4, 11);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d8a3c';
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(-12, 20);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (p.type === 'feather') {
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(Math.sin(timeSec * 2 + p.x) * 0.3);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.ellipse(0, -4, 3, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9931f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 22);
    ctx.stroke();
    ctx.restore();
  } else if (p.type === 'pie') {
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = '#ff8fb0';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(14, 10);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawScenery(ctx, world, pal) {
  const d = world.distancePx;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  // Sun.
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(1060, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  // Clouds (slow parallax).
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 360 - d * 0.08) % 1400 + 1400) % 1400 - 60;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 44, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills.
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + d * 0.25;
    ctx.lineTo(x, GROUND_Y - 90 - Math.sin(wx * 0.004) * 46);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Near trees / fence posts.
  for (let i = 0; i < 9; i++) {
    const wx = i * 180 - ((d * 0.6) % 180);
    const treeX = wx - 90;
    ctx.fillStyle = pal.tree;
    ctx.fillRect(treeX - 3, GROUND_Y - 150, 7, 70);
    ctx.beginPath();
    ctx.arc(treeX, GROUND_Y - 165, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(treeX - 22, GROUND_Y - 145, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(treeX + 22, GROUND_Y - 145, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground.
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = pal.dirt;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
  // Dirt speckles scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 173 - d) % 1400 + 1400) % 1400 - 60;
    ctx.fillRect(sx, GROUND_Y + 34 + (i % 5) * 16, 10, 4);
  }
}

function drawGate(ctx, world) {
  const gatePx = GOAL_METERS * PX_PER_METER - world.distancePx + TURKEY_X;
  if (gatePx < -160 || gatePx > VIEW_W + 160) return;
  ctx.save();
  ctx.translate(gatePx, GROUND_Y);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-10, -190, 16, 190);
  ctx.fillRect(74, -190, 16, 190);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-16, -196, 112, 18);
  ctx.fillStyle = '#2c5230';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-6 + i * 22, -196, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST GATE', 40, -206);
  ctx.restore();
}

function drawHUD(ctx, world) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(20,20,28,0.55)';
  roundRect(ctx, 16, 14, 560, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${world.score}`, 34, 42);
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(`${Math.floor(world.distanceM)}m / ${GOAL_METERS}m`, 250, 42);
  ctx.fillText(`🌽 ${world.corn}`, 470, 42);
  // Hearts, top right.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, VIEW_W - 40 - i * 44, 42, 30, i < world.hearts);
  }
  // Zone tag.
  ctx.fillStyle = 'rgba(20,20,28,0.55)';
  roundRect(ctx, 16, 80, 210, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`▸ ${ZONES[world.zone].name}`, 30, 99);
  // Farmer proximity bar, bottom left.
  ctx.fillStyle = 'rgba(20,20,28,0.55)';
  roundRect(ctx, 16, VIEW_H - 52, 300, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#ff8a5c';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('FARMER', 30, VIEW_H - 33);
  const frac = Math.max(0, Math.min(1, world.farmerGap / 190));
  ctx.fillStyle = '#3a3a44';
  roundRect(ctx, 110, VIEW_H - 43, 180, 18, 9);
  ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#7dc95c' : frac > 0.25 ? '#ffd94a' : '#e0483e';
  roundRect(ctx, 110, VIEW_H - 43, 180 * frac, 18, 9);
  ctx.fill();
  // Controls hint, bottom right.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('SPACE jump · ↓ slide · P pause · M mute', VIEW_W - 18, VIEW_H - 22);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,8,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 96px sans-serif';
  ctx.fillText('TURKEY RUN', VIEW_W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', VIEW_W / 2, 268);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Thanksgiving is coming. The farmer is behind you. The oven is ahead.', VIEW_W / 2, 330);
  ctx.fillText('Jump the fences, slide under the branches, grab the corn —', VIEW_W / 2, 362);
  ctx.fillText('and reach the Forest Gate 2500m away before he catches you.', VIEW_W / 2, 394);
  const pulse = 0.65 + Math.sin(world.timeSec * 4) * 0.35;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Press SPACE or CLICK to start', VIEW_W / 2, 480);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '19px sans-serif';
  ctx.fillText('SPACE / ↑ jump · ↓ slide · P pause · M mute · R restart', VIEW_W / 2, 530);
  ctx.restore();
}

function drawEnd(ctx, world) {
  ctx.save();
  ctx.fillStyle = world.endReason === 'escaped' ? 'rgba(20,60,25,0.55)' : 'rgba(60,10,8,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  if (world.endReason === 'escaped') {
    ctx.fillStyle = '#8dff6e';
    ctx.font = 'bold 88px sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 220);
    ctx.fillStyle = '#fff';
    ctx.font = '30px sans-serif';
    ctx.fillText('You made it through the Forest Gate. No Thanksgiving dinner for you!', VIEW_W / 2, 280);
  } else {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 88px sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 220);
    ctx.fillStyle = '#fff';
    ctx.font = '30px sans-serif';
    ctx.fillText('The farmer got you… Thanksgiving dinner is served.', VIEW_W / 2, 280);
  }
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(`SCORE ${world.score}   ·   ${Math.floor(world.distanceM)}m   ·   🌽 ${world.corn}`, VIEW_W / 2, 360);
  const pulse = 0.65 + Math.sin(world.timeSec * 4) * 0.35;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Press R or CLICK to run again', VIEW_W / 2, 450);
  ctx.restore();
}

export function render(ctx, world) {
  const pal = PALETTES[world.zone];
  ctx.save();
  if (world.shakeT > 0) {
    const s = Math.sin(world.timeSec * 90) * 5 * world.shakeT;
    ctx.translate(s, -s * 0.5);
  }
  drawScenery(ctx, world, pal);
  drawGate(ctx, world);
  for (const p of world.pickups) drawPickup(ctx, p, world.timeSec);
  for (const ob of world.obstacles) drawObstacle(ctx, ob, world.timeSec);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 1.6);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (world.screen === 'play' || world.screen === 'end') drawHUD(ctx, world);
  if (world.zoneBannerT > 0 && world.screen === 'play') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.zoneBannerT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(ZONES[world.zone].name, VIEW_W / 2, 200);
    ctx.restore();
  }
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'end') drawEnd(ctx, world);
  if (world.paused && world.screen === 'play') {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.restore();
  }
}
