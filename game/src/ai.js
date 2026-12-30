// The rival skip: reads the house, picks draw, guard or take-out, and
// plays it with a wobble that shrinks as the match tightens.
import { CENTRE_Y, HACK, HOUSE, STONE_R, clamp, drawSpeed } from './config.js';
import { inHouse } from './physics.js';

function bestOf(stones, team) {
  let best = null;
  for (const s of stones) {
    if (!s.live || s.team !== team) continue;
    const d = Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
    if (!best || d < best.d) best = { stone: s, d };
  }
  return best;
}

/** Plan the rival's shot. Returns {kind, angle, speed, spin, sweepAt}. */
export function planShot(state, rng) {
  const stones = state.stones;
  const mine = bestOf(stones, 1);
  const theirs = bestOf(stones, 0);
  const thrown = state.thrown[1];
  const lastStone = thrown === 7;
  const wobble = state.end >= 3 ? 0.012 : 0.02;
  const jitter = () => (rng() * 2 - 1) * wobble;
  const aimAt = (x, y, speed, spin) => ({
    angle: Math.atan2(y - HACK.y, x - HACK.x) - spin * 0.072 + jitter(),
    speed: speed * (1 + (rng() * 2 - 1) * 0.018),
    spin,
  });
  const spin = rng() < 0.5 ? -1 : 1;

  // Take out the shot stone when it sits open in the house.
  if (theirs && inHouse(theirs.stone) && (!mine || theirs.d < mine.d) && thrown >= 2) {
    const t = theirs.stone;
    const blocked = stones.some((s) => s.live && s !== t && s.x < t.x - STONE_R
      && Math.abs(s.y - (HACK.y + (t.y - HACK.y) * (s.x - HACK.x) / (t.x - HACK.x))) < STONE_R * 1.6);
    if (!blocked || lastStone) {
      return { kind: 'take-out', sweepAt: 0.35, ...aimAt(t.x, t.y, drawSpeed(t.x - HACK.x) * 1.42, spin) };
    }
  }
  // Early in the end, hide a guard in front of the house.
  if (thrown < 2 && (!theirs || !inHouse(theirs.stone))) {
    const gx = HOUSE.x - HOUSE.twelve - 86;
    const gy = CENTRE_Y + (rng() * 2 - 1) * 46;
    return { kind: 'guard', sweepAt: 0.2, ...aimAt(gx, gy, drawSpeed(gx - HACK.x), spin) };
  }
  // Otherwise draw to the button, or freeze onto their best stone.
  let tx = HOUSE.x + (rng() * 2 - 1) * 26;
  let ty = HOUSE.y + (rng() * 2 - 1) * 30;
  if (theirs && inHouse(theirs.stone) && mine && mine.d < theirs.d) {
    tx = theirs.stone.x - STONE_R * 1.4;
    ty = theirs.stone.y + (rng() * 2 - 1) * 12;
  }
  const speed = drawSpeed(Math.hypot(tx - HACK.x, ty - HACK.y));
  return { kind: 'draw', sweepAt: clamp(0.55 + rng() * 0.3, 0, 1), ...aimAt(tx, ty, speed, spin) };
}
