// Screenshot scenes (?shot=cover|aim|sweep|score). Each stages a real
// mid-match position with the game's own stones and renderer, so the
// frame is exactly what playing looks like: house, both teams' stones,
// a brush trail, and end / hammer / score on the board.
import { CENTRE_Y, HOUSE } from './config.js';
import { makeStone } from './physics.js';

function place(state, team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  state.stones.push(s);
  return s;
}
function houseBattle(state) {
  // A crowded house late in an end: crimson shot stone on the button,
  // teal counting second, guards out front, one stone biting the twelve.
  place(state, 0, HOUSE.x - 6, HOUSE.y + 8, 0.4);
  place(state, 1, HOUSE.x + 34, HOUSE.y - 30, 2.1);
  place(state, 0, HOUSE.x - 52, HOUSE.y - 44, 1.2);
  place(state, 1, HOUSE.x + 88, HOUSE.y + 52, 2.8);
  place(state, 0, HOUSE.x - 118, HOUSE.y + 66, 0.9);
  place(state, 1, HOUSE.x - 196, CENTRE_Y - 58, 1.7); // guard
  place(state, 0, HOUSE.x - 238, CENTRE_Y + 84, 2.4); // guard
  place(state, 1, HOUSE.x + 128, HOUSE.y - 74, 0.2);
}
function brushTrail(state, fromX, toX, y) {
  state.trail = [];
  for (let x = fromX; x <= toX; x += 16) {
    state.trail.push({ x, y: y + Math.sin(x / 90) * 7, age: (toX - x) / 260 });
  }
}

export function stageShot(name, state, api) {
  api.newMatch();
  state.end = 3;
  state.hammer = 0;
  state.totals = [3, 2];
  state.endScores = [[2, 0], [1, 2]];
  state.thrown = [5, 5];
  state.time = 4.2;
  if (name === 'aim') {
    houseBattle(state);
    state.phase = 'aim';
    state.aimAngle = -0.045;
    state.spin = 1;
    state.power = 0.42;
    state.message = 'Draw weight, curling in. The button is the target.';
    return;
  }
  if (name === 'score') {
    houseBattle(state);
    place(state, 0, HOUSE.x + 14, HOUSE.y + 42, 1.9);
    place(state, 1, HOUSE.x - 84, HOUSE.y + 18, 2.6);
    state.thrown = [8, 8];
    state.hammer = 1; // you scored, so the rival takes the hammer
    state.phase = 'end';
    state.message = 'End 3: YOU scores 2.';
    state.totals = [5, 2];
    state.endScores = [[2, 0], [1, 2], [2, 0]];
    return;
  }
  // cover / sweep: your stone sliding in under the brushes, house loaded.
  houseBattle(state);
  const close = name === 'sweep';
  const stoneX = close ? 856 : 742;
  const stone = place(state, 0, stoneX, CENTRE_Y - (close ? 12 : 34), 1.1);
  stone.vx = 210; stone.vy = 14; stone.moving = true; stone.spin = 1;
  state.delivered = stone;
  state.phase = 'slide';
  state.sweeping = true;
  state.power = close ? 0.58 : 0.46;
  if (close) { state.thrown = [7, 7]; state.message = 'Hammer stone under the brushes — hold the line!'; }
  else state.message = 'SWEEP! Straightening the line into the house…';
  brushTrail(state, close ? 520 : 470, stoneX, CENTRE_Y - (close ? 18 : 40));
}
