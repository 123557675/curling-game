// Synthesised rink sounds: stone rumble, granite clack, brush swish, chime.
// No audio files, so the game stays a handful of static files offline.
let ctx = null;
let muted = false;
let rumble = null;

export function setMuted(value) { muted = value; if (muted) stopRumble(); }
export const isMuted = () => muted;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
export function clack(force) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const gain = ctx.createGain();
  const level = Math.min(0.5, 0.08 + force / 700);
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(1900 + Math.random() * 500, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.1);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.18);
}
export function startRumble() {
  if (muted || !ensure() || rumble) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  rumble = { src, gain, filter };
}
export function setRumble(speed, sweeping) {
  if (!rumble) return;
  rumble.gain.gain.value = Math.min(0.14, speed / 4200) + (sweeping ? 0.035 : 0);
  rumble.filter.frequency.value = 260 + speed * 0.7 + (sweeping ? 900 : 0);
}
export function stopRumble() {
  if (!rumble) return;
  try { rumble.src.stop(); } catch { /* already stopped */ }
  rumble = null;
}
export function chime(good) {
  if (muted || !ensure()) return;
  const notes = good ? [659, 880, 1318] : [392, 330];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.55);
  });
}
