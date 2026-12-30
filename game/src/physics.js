// Stone physics: ice drag, curl from spin, sweeping, and stone collisions.
import { BACK_X, HOG_X, HOUSE, PHYSICS, SHEET, STONE_R, clamp } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, moving: false, live: true, touched: false, angle: 0 };
}
export function launch(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false;
}
export const speedOf = (s) => Math.hypot(s.vx, s.vy);

/**
 * Advance every live stone by dt seconds. `sweeping` is true while the
 * thrower's sweepers work the ice in front of the delivered stone: drag
 * drops so it travels farther, and the curl straightens so the line bends
 * visibly straighter. Returns collision events for sound and sparks.
 */
export function stepStones(stones, delivered, sweeping, dt) {
  const events = [];
  const sub = 4;
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.live || !s.moving) continue;
      const speed = speedOf(s);
      if (speed < PHYSICS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const swept = sweeping && s === delivered;
      const drag = PHYSICS.friction * (swept ? PHYSICS.sweptFriction : 1);
      // Curl: lateral push across the direction of travel, stronger late.
      const late = clamp(160 / Math.max(speed, 40), 0.45, 2.4);
      const curl = s.spin * PHYSICS.curl * late * (swept ? PHYSICS.sweptCurl : 1);
      const px = -s.vy / speed, py = s.vx / speed;
      s.vx += px * curl * h;
      s.vy += py * curl * h;
      const ns = Math.max(0, speed - drag * h);
      const scale = speed > 0 ? ns / speed : 0;
      s.vx *= scale; s.vy *= scale;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (s.y < SHEET.top + STONE_R || s.y > SHEET.bottom - STONE_R) {
        // Out over the side line: the stone is removed from play.
        if (s.x > HOG_X) { s.live = false; s.moving = false; events.push({ type: 'out', stone: s }); }
        s.y = clamp(s.y, SHEET.top + STONE_R, SHEET.bottom - STONE_R);
        s.vy = -s.vy * 0.4;
      }
      if (s.x > BACK_X + STONE_R) { s.live = false; s.moving = false; events.push({ type: 'out', stone: s }); }
    }
    // Equal-mass elastic collisions, a little energy lost to the granite.
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (!a.live || !b.live) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d === 0 || d >= STONE_R * 2) continue;
        const nx = dx / d, ny = dy / d;
        const overlap = STONE_R * 2 - d;
        a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2; b.y += ny * overlap / 2;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel >= 0) continue;
        const impulse = -(1 + PHYSICS.restitution) * rel / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = b.moving = true;
        a.touched = b.touched = true;
        // A struck stone keeps a whisper of the striker's turn.
        if (a.spin === 0) a.spin = b.spin * 0.4;
        if (b.spin === 0) b.spin = a.spin * 0.4;
        events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: Math.abs(rel) });
      }
    }
  }
  return events;
}

export const anyMoving = (stones) => stones.some((s) => s.live && s.moving);
export const inHouse = (s) => s.live && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.twelve + STONE_R;

/** Hog-line rule: a delivered stone that stops short of the hog line
 *  without touching another stone is removed. */
export function applyHogRule(stone) {
  if (stone.live && !stone.touched && stone.x + STONE_R < HOG_X) {
    stone.live = false;
    return true;
  }
  return false;
}

/** Score an end: only the team closest to the button counts, one point
 *  per stone nearer than the other team's best. */
export function scoreEnd(stones) {
  const ranked = stones.filter(inHouse)
    .map((s) => ({ team: s.team, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .sort((a, b) => a.d - b.d);
  if (!ranked.length) return { team: -1, points: 0, ranked };
  const winner = ranked[0].team;
  let points = 0;
  for (const r of ranked) {
    if (r.team !== winner) break;
    points++;
  }
  return { team: winner, points, ranked };
}
