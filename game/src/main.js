// Button House: a complete curling match against a rival skip.
// Aim with the mouse, hold to set the weight, release to deliver, then
// hold again to sweep. A/D chooses the turn the stone curls with.
import { CENTRE_Y, HACK, HOUSE, MATCH, TEAMS, VIEW, clamp, powerForSpeed, drawSpeed, speedForPower } from './config.js';
import { anyMoving, applyHogRule, launch, makeStone, scoreEnd, speedOf, stepStones } from './physics.js';
import { planShot } from './ai.js';
import { chime, clack, setMuted, setRumble, startRumble, stopRumble } from './audio.js';
import { drawAim, drawBanner, drawBrushTrail, drawHouseZoom, drawPowerBar, drawScoreboard, drawSheet, drawStone, drawSweepers } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

export const state = {
  phase: 'title', // title | aim | charge | slide | ai | end | over
  end: 1,
  hammer: 1,
  turn: 0,
  stones: [],
  thrown: [0, 0],
  totals: [0, 0],
  endScores: [],
  aimAngle: 0,
  spin: 1,
  power: 0,
  powerDir: 1,
  delivered: null,
  sweeping: false,
  trail: [],
  sparks: [],
  message: '',
  aiTimer: 0,
  aiPlan: null,
  time: 0,
  muted: false,
};
let rngState = 1234567;
const rng = () => { rngState = (rngState * 16807) % 2147483647; return rngState / 2147483647; };

export function newMatch() {
  state.end = 1;
  state.hammer = 1; // rival has last stone first; you throw first
  state.totals = [0, 0];
  state.endScores = [];
  startEnd();
}
export function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.trail = [];
  state.turn = 1 - state.hammer;
  state.phase = state.turn === 0 ? 'aim' : 'ai';
  state.aiTimer = 1.1;
  state.message = state.turn === 0 ? 'Your stone. Aim, hold for weight, release.' : 'Rival to throw…';
}
function nextThrower() {
  if (state.thrown[0] >= MATCH.stonesPerEnd && state.thrown[1] >= MATCH.stonesPerEnd) return finishEnd();
  state.turn = 1 - state.turn;
  if (state.thrown[state.turn] >= MATCH.stonesPerEnd) state.turn = 1 - state.turn;
  state.power = 0;
  if (state.turn === 0) {
    state.phase = 'aim';
    state.message = state.thrown[0] === MATCH.stonesPerEnd - 1 && state.hammer === 0
      ? 'Last stone — the hammer is yours. Make it count.'
      : 'Your stone. Aim, hold for weight, release.';
  } else {
    state.phase = 'ai';
    state.aiTimer = 1.0;
    state.message = 'Rival skip is reading the house…';
  }
}
function deliver(team, angle, speed, spin) {
  const stone = makeStone(team, HACK.x, HACK.y);
  state.stones.push(stone);
  state.thrown[team]++;
  state.delivered = stone;
  launch(stone, angle, speed, spin);
  state.phase = 'slide';
  state.sweeping = false;
  startRumble();
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  const row = [0, 0];
  if (result.team >= 0) row[result.team] = result.points;
  state.endScores.push(row);
  state.totals[0] += row[0];
  state.totals[1] += row[1];
  // The team that did not score takes the hammer; a blank end keeps it.
  if (result.team >= 0) state.hammer = 1 - result.team;
  state.phase = state.end >= MATCH.ends ? 'over' : 'end';
  chime(result.team === 0);
  state.message = result.team < 0
    ? `End ${state.end}: blank. Hammer stays with ${TEAMS[state.hammer].name}.`
    : `End ${state.end}: ${TEAMS[result.team].name} scores ${result.points}.`;
}
function settleShot() {
  stopRumble();
  state.sweeping = false;
  if (state.delivered && applyHogRule(state.delivered)) {
    state.message = 'Hogged! Short of the hog line — stone removed.';
  }
  state.delivered = null;
  nextThrower();
}

function update(dt) {
  state.time += dt;
  for (const p of state.trail) p.age += dt;
  state.trail = state.trail.filter((p) => p.age < 3.4);
  state.sparks = state.sparks.filter((s) => (s.age += dt) < 0.45);
  if (state.phase === 'charge') {
    state.power += state.powerDir * dt / 1.15;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  }
  if (state.phase === 'ai') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      state.aiPlan = planShot(state, rng);
      state.message = `Rival plays a ${state.aiPlan.kind}. Sweepers ready…`;
      deliver(1, state.aiPlan.angle, state.aiPlan.speed, state.aiPlan.spin);
    }
  }
  if (state.phase === 'slide') {
    const stone = state.delivered;
    const aiSweeps = stone && stone.team === 1 && state.aiPlan
      && stone.x > 420 && speedOf(stone) < drawSpeed(Math.max(0, HOUSE.x - stone.x)) * (0.7 + state.aiPlan.sweepAt * 0.5);
    const sweeping = state.sweeping || aiSweeps;
    const events = stepStones(state.stones, stone, sweeping, dt);
    for (const e of events) {
      if (e.type === 'hit') {
        clack(e.force);
        for (let i = 0; i < 10; i++) {
          state.sparks.push({ x: e.x, y: e.y, vx: (rng() - 0.5) * 220, vy: (rng() - 0.5) * 220, age: 0 });
        }
      }
    }
    if (sweeping && stone && stone.live && stone.moving) {
      state.trail.push({ x: stone.x + 26, y: stone.y, age: 0 });
      if (state.trail.length > 220) state.trail.shift();
    }
    if (stone) setRumble(speedOf(stone), sweeping);
    if (!anyMoving(state.stones)) settleShot();
  }
}

function draw() {
  drawSheet(ctx);
  drawBrushTrail(ctx, state.trail);
  const shot = scoreEnd(state.stones);
  const best = shot.ranked.length ? state.stones.find((s) => s.live
    && Math.abs(Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) - shot.ranked[0].d) < 0.01) : null;
  for (const s of state.stones) if (s.live) drawStone(ctx, s, s === best);
  if (state.phase === 'aim' || state.phase === 'charge') {
    drawStone(ctx, { team: 0, x: HACK.x, y: HACK.y, angle: 0 }, false);
    drawAim(ctx, state);
  }
  const stone = state.delivered;
  if (state.phase === 'slide' && stone && stone.live && stone.moving && (state.sweeping || stone.team === 1)) {
    drawSweepers(ctx, stone, state.time, stone.team);
  }
  for (const s of state.sparks) {
    ctx.fillStyle = `rgba(255,210,63,${1 - s.age / 0.45})`;
    ctx.beginPath();
    ctx.arc(s.x + s.vx * s.age, s.y + s.vy * s.age, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHouseZoom(ctx, state);
  drawScoreboard(ctx, state);
  drawPowerBar(ctx, state);
  ctx.fillStyle = '#eaf6fd';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.message, 24, 694);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fc7e8';
  ctx.fillText(state.phase === 'slide' && stone && stone.team === 0
    ? 'HOLD mouse / SPACE to SWEEP — straighter & farther'
    : 'mouse aim · hold = weight · A/D turn · M mute', 24, 714);
  if (state.phase === 'title') {
    drawBanner(ctx, 'BUTTON HOUSE', [
      'Four ends. Eight stones each. Last stone wins ends.',
      'Aim with the mouse. Hold to set the weight —',
      'GUARD short, DRAW to the button, HIT to take out.',
      'Release to deliver, then HOLD to sweep:',
      'sweeping straightens the curl and carries it farther.',
      'Click or press SPACE to play.',
    ]);
  } else if (state.phase === 'end') {
    drawBanner(ctx, `END ${state.end} DONE`, [
      state.message,
      `Score — YOU ${state.totals[0]} : ${state.totals[1]} RIVAL`,
      `Hammer next end: ${TEAMS[state.hammer].name}`,
      'Click or press SPACE for the next end.',
    ]);
  } else if (state.phase === 'over') {
    const won = state.totals[0] > state.totals[1];
    const tied = state.totals[0] === state.totals[1];
    drawBanner(ctx, tied ? 'PEELED EVEN' : won ? 'YOU TAKE THE HOUSE' : 'RIVAL TAKES IT', [
      `Final — YOU ${state.totals[0]} : ${state.totals[1]} RIVAL`,
      won ? 'Draws buried, take-outs clean. The button is yours.' : 'The rival read the ice better this time.',
      'Click or press SPACE to play again.',
    ], won ? '#ffd23f' : '#5fd6d2');
  }
}

// ---- input -------------------------------------------------------------
function pointerPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}
canvas.addEventListener('pointermove', (event) => {
  if (state.phase !== 'aim' && state.phase !== 'charge') return;
  const p = pointerPos(event);
  const targetY = clamp(p.y, CENTRE_Y - 210, CENTRE_Y + 210);
  state.aimAngle = Math.atan2(targetY - HACK.y, HOUSE.x - HACK.x);
});
function press() {
  if (state.phase === 'title' || state.phase === 'over') { newMatch(); return; }
  if (state.phase === 'end') { state.end++; startEnd(); return; }
  if (state.phase === 'aim') { state.phase = 'charge'; state.power = 0; state.powerDir = 1; }
  else if (state.phase === 'slide') state.sweeping = true;
}
function release() {
  if (state.phase === 'charge') {
    deliver(0, state.aimAngle, speedForPower(state.power), state.spin);
  }
  state.sweeping = false;
}
canvas.addEventListener('pointerdown', press);
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'a' || key === 'arrowleft') state.spin = -1;
  if (key === 'd' || key === 'arrowright') state.spin = 1;
  if (key === 'm') { state.muted = !state.muted; setMuted(state.muted); }
  if (key === ' ') { event.preventDefault(); press(); }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') release();
});

// ---- boot: screenshot scenes stage a real mid-game frame ----------------
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  stageShot(params.get('shot'), state, { newMatch, startEnd, deliver, scoreEnd });
  draw();
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
export { powerForSpeed };
