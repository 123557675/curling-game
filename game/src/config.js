// Sheet geometry and tuning for Button House, a top-down curling game.
// The sheet runs left to right: hack on the left, house on the right.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { left: 56, right: 1224, top: 118, bottom: 648 };
export const CENTRE_Y = (SHEET.top + SHEET.bottom) / 2;
export const HACK = { x: 150, y: CENTRE_Y };
export const HOUSE = { x: 1028, y: CENTRE_Y, twelve: 148, eight: 100, four: 54, button: 17 };
export const HOG_X = 838;
export const BACK_X = 1196;
export const STONE_R = 16;
export const TEAMS = [
  { id: 0, name: 'YOU', label: 'Crimson', colour: '#d7263d', dark: '#8f1224', light: '#ff7a8a' },
  { id: 1, name: 'RIVAL', label: 'Teal', colour: '#0e9594', dark: '#075e5d', light: '#5fd6d2' },
];
export const MATCH = { ends: 4, stonesPerEnd: 8 };
export const PHYSICS = {
  friction: 52, // px/s^2 of ice drag on an unswept stone
  sweptFriction: 0.6, // sweeping cuts drag to this share
  curl: 9, // lateral px/s^2 at full spin, grows as the stone slows
  sweptCurl: 0.3, // sweeping straightens the line to this share
  restitution: 0.92, // stone-on-stone bounce
  stopSpeed: 4,
};
export const WEIGHT = { minSpeed: 170, maxSpeed: 580 };
/** Speed that slides a stone `distance` px and stops there, unswept. */
export function drawSpeed(distance) {
  return Math.sqrt(2 * PHYSICS.friction * Math.max(0, distance));
}
export function speedForPower(power) {
  return WEIGHT.minSpeed + power * (WEIGHT.maxSpeed - WEIGHT.minSpeed);
}
export function powerForSpeed(speed) {
  return (speed - WEIGHT.minSpeed) / (WEIGHT.maxSpeed - WEIGHT.minSpeed);
}
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
