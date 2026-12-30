// All drawing: pebbled ice, the house, stones, brush trail, scoreboard.
import { CENTRE_Y, HACK, HOG_X, HOUSE, MATCH, SHEET, STONE_R, TEAMS, VIEW, clamp } from './config.js';

let pebble = null;
function pebblePattern(ctx) {
  if (pebble) return pebble;
  const c = document.createElement('canvas');
  c.width = c.height = 140;
  const g = c.getContext('2d');
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(150,190,220,0.35)';
    g.beginPath();
    g.arc(rand() * 140, rand() * 140, 0.6 + rand() * 1.3, 0, Math.PI * 2);
    g.fill();
  }
  pebble = ctx.createPattern(c, 'repeat');
  return pebble;
}

function ring(ctx, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2); ctx.fill();
}

export function drawSheet(ctx) {
  // Boards and advertising hoardings around the sheet.
  ctx.fillStyle = '#0b2239';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const grad = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  grad.addColorStop(0, '#eaf6fd');
  grad.addColorStop(0.5, '#d9edf9');
  grad.addColorStop(1, '#c8e4f5');
  ctx.fillStyle = grad;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  ctx.fillStyle = pebblePattern(ctx);
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  // House rings: twelve, eight, four, button.
  ring(ctx, HOUSE.twelve, '#2b6cb0');
  ring(ctx, HOUSE.eight, '#f4fbff');
  ring(ctx, HOUSE.four, '#d7263d');
  ring(ctx, HOUSE.button, '#f4fbff');
  ctx.strokeStyle = 'rgba(20,60,100,0.55)';
  ctx.lineWidth = 2;
  for (const r of [HOUSE.twelve, HOUSE.eight, HOUSE.four, HOUSE.button]) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2); ctx.stroke();
  }
  // Lines: centre, tee, hog, back, hack.
  ctx.strokeStyle = 'rgba(30,80,130,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.left, CENTRE_Y); ctx.lineTo(SHEET.right, CENTRE_Y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.top); ctx.lineTo(HOUSE.x, SHEET.bottom); ctx.stroke();
  ctx.strokeStyle = '#d7263d'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.top); ctx.lineTo(HOG_X, SHEET.bottom); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,80,130,0.65)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(HOUSE.x + HOUSE.twelve + 20, SHEET.top); ctx.lineTo(HOUSE.x + HOUSE.twelve + 20, SHEET.bottom); ctx.stroke();
  ctx.fillStyle = '#33475b';
  ctx.fillRect(HACK.x - 26, CENTRE_Y - 34, 10, 26);
  ctx.fillRect(HACK.x - 26, CENTRE_Y + 8, 10, 26);
  // Sheet border and labels.
  ctx.strokeStyle = '#7fb3d9'; ctx.lineWidth = 3;
  ctx.strokeRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  ctx.fillStyle = 'rgba(20,60,100,0.75)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, SHEET.top + 20);
  ctx.fillText('THE HOUSE', HOUSE.x, SHEET.bottom - 10);
}

export function drawBrushTrail(ctx, trail) {
  // The polished lane the sweepers leave: a glossy ribbon that fades.
  for (let i = 1; i < trail.length; i++) {
    const p = trail[i];
    const age = clamp(1 - p.age / 3.2, 0, 1);
    if (age <= 0) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * age})`;
    ctx.lineWidth = 26 * age + 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.strokeStyle = `rgba(140,210,245,${0.5 * age})`;
    ctx.lineWidth = 9 * age + 2;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y + 7);
    ctx.lineTo(p.x, p.y + 7);
    ctx.stroke();
  }
}

export function drawStone(ctx, s, highlight) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(20,50,80,0.28)';
  ctx.beginPath(); ctx.ellipse(3, 5, STONE_R, STONE_R * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(-5, -6, 3, 0, 0, STONE_R);
  body.addColorStop(0, '#f2f6f8');
  body.addColorStop(0.65, '#c3ced6');
  body.addColorStop(1, '#8496a5');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,80,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = team.colour;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R * 0.4, 0, Math.PI * 2); ctx.fill();
  // Handle, turned by the stone's spin.
  ctx.rotate(s.angle || 0);
  ctx.strokeStyle = team.light; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, -7, 8, 0); ctx.stroke();
  ctx.restore();
  if (highlight) {
    ctx.strokeStyle = 'rgba(255,205,60,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawSweepers(ctx, stone, t, teamId) {
  // Two brush heads working the ice just ahead of the stone.
  const team = TEAMS[teamId];
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const sway = Math.sin(t * 22 + side * 2) * 9;
    const bx = stone.x + ux * 30 - uy * (20 * side) + sway * -uy;
    const by = stone.y + uy * 30 + ux * (20 * side) + sway * ux;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    ctx.fillStyle = team.colour;
    ctx.fillRect(-15, -5, 30, 10);
    ctx.fillStyle = '#f5d76e';
    for (let i = -13; i <= 13; i += 4) ctx.fillRect(i, 5, 2, 6);
    ctx.strokeStyle = '#5b4636'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -34); ctx.stroke();
    ctx.restore();
  }
}

export function drawAim(ctx, state) {
  const angle = state.aimAngle;
  const spin = state.spin;
  // Predicted curling path, dotted, bending with the chosen turn.
  ctx.save();
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(angle), vy = Math.sin(angle);
  ctx.fillStyle = 'rgba(215,38,61,0.85)';
  for (let i = 0; i < 46; i++) {
    const step = 20;
    const px = -vy, py = vx;
    vx += px * spin * 0.0021 * (1 + i / 26);
    vy += py * spin * 0.0021 * (1 + i / 26);
    const n = Math.hypot(vx, vy); vx /= n; vy /= n;
    x += vx * step; y += vy * step;
    if (x > HOUSE.x + HOUSE.twelve) break;
    ctx.globalAlpha = 0.9 - i / 60;
    ctx.beginPath(); ctx.arc(x, y, 4.5 - i / 22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#0b2239';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(spin > 0 ? 'TURN: curls down ↷  (A/D)' : 'TURN: curls up ↶  (A/D)', HACK.x - 40, SHEET.top + 30);
}

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = '#081a2e';
  ctx.fillRect(0, 0, VIEW.width, 104);
  ctx.fillStyle = '#f4fbff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BUTTON HOUSE', 28, 44);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#9fc7e8';
  ctx.fillText('a curling duel · draw, guard, take out', 30, 72);
  // End, hammer, totals.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4fbff';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(state.end, MATCH.ends)} / ${MATCH.ends}`, 452, 44);
  const hammer = TEAMS[state.hammer];
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = hammer.light;
  ctx.fillText(`🔨 HAMMER: ${hammer.name}`, 452, 76);
  // Per-end score table.
  const tx = 712, tw = 42;
  ctx.font = '700 15px system-ui, sans-serif';
  for (let e = 0; e < MATCH.ends; e++) {
    ctx.fillStyle = e + 1 === state.end ? '#ffd23f' : '#9fc7e8';
    ctx.fillText(String(e + 1), tx + e * tw + tw / 2, 30);
  }
  ctx.fillStyle = '#9fc7e8';
  ctx.fillText('TOTAL', tx + MATCH.ends * tw + 34, 30);
  TEAMS.forEach((team, row) => {
    const y = 56 + row * 30;
    ctx.fillStyle = team.colour;
    ctx.beginPath(); ctx.arc(tx - 34, y - 6, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4fbff';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(team.name, tx - 52, y);
    ctx.textAlign = 'center';
    for (let e = 0; e < MATCH.ends; e++) {
      const v = state.endScores[e] ? state.endScores[e][row] : null;
      ctx.fillStyle = v ? '#ffd23f' : '#5f7f9d';
      ctx.fillText(v === null ? '·' : String(v), tx + e * tw + tw / 2, y);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(String(state.totals[row]), tx + MATCH.ends * tw + 34, y + 2);
  });
  // Stones remaining as pips.
  TEAMS.forEach((team, row) => {
    const left = MATCH.stonesPerEnd - state.thrown[row];
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.fillStyle = i < left ? team.colour : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(1080 + i * 22, 44 + row * 34, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function drawPowerBar(ctx, state) {
  const x = 700, y = 682, w = 420, h = 20;
  ctx.fillStyle = 'rgba(8,26,46,0.92)';
  ctx.fillRect(0, 656, VIEW.width, 64);
  ctx.fillStyle = '#f4fbff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WEIGHT', 622, y + 15);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#37b6ff');
  grad.addColorStop(0.55, '#ffd23f');
  grad.addColorStop(1, '#d7263d');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * clamp(state.power, 0, 1), h);
  ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Weight markers a skip would call.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const [p, label] of [[0.24, 'GUARD'], [0.42, 'DRAW'], [0.62, 'HIT'], [0.85, 'PEEL']]) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w * p - 1, y - 5, 2, h + 10);
    ctx.fillText(label, x + w * p, y - 10);
  }
}

export function drawBanner(ctx, title, lines, accent = '#ffd23f') {
  ctx.fillStyle = 'rgba(5,18,32,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#0e2c4a';
  const w = 720, h = 300, x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(title, VIEW.width / 2, y + 86);
  ctx.fillStyle = '#eaf6fd';
  ctx.font = '600 22px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 140 + i * 36));
}

export function drawHouseZoom(ctx, state) {
  // A magnifier inset of the house, bottom-left over the sheet.
  const zx = 196, zy = 520, zr = 104, scale = 0.62;
  ctx.save();
  ctx.beginPath(); ctx.arc(zx, zy, zr, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#eaf6fd';
  ctx.fillRect(zx - zr, zy - zr, zr * 2, zr * 2);
  const map = (wx, wy) => [zx + (wx - HOUSE.x) * scale, zy + (wy - HOUSE.y) * scale];
  for (const [r, colour] of [[HOUSE.twelve, '#2b6cb0'], [HOUSE.eight, '#f4fbff'], [HOUSE.four, '#d7263d'], [HOUSE.button, '#f4fbff']]) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(zx, zy, r * scale, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of state.stones) {
    if (!s.live) continue;
    const [sx, sy] = map(s.x, s.y);
    if (Math.hypot(sx - zx, sy - zy) > zr) continue;
    ctx.fillStyle = TEAMS[s.team].colour;
    ctx.beginPath(); ctx.arc(sx, sy, STONE_R * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef4f8';
    ctx.beginPath(); ctx.arc(sx, sy, STONE_R * scale * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#0b2239'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(zx, zy, zr, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#0b2239';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOUSE CAM', zx, zy + zr + 20);
}
