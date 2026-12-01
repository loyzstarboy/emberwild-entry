// Synthesized sound effects — Web Audio API only, zero audio files.
// Everything is a short oscillator/noise gesture; muted until the player
// presses a key (browsers block audio before a gesture anyway).
let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch {
    return false;
  }
  return true;
}

function tone(freqFrom, freqTo, dur, type, vol) {
  if (!ensure() || muted || ctx.state === 'suspended') return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, cutoff) {
  if (!ensure() || muted || ctx.state === 'suspended') return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
}

/** Play one named event. Unknown names are ignored. */
export function playSound(name) {
  switch (name) {
    case 'chop': noise(0.09, 0.5, 900); tone(180, 90, 0.09, 'triangle', 0.4); break;
    case 'mine': noise(0.07, 0.4, 2400); tone(320, 180, 0.06, 'square', 0.15); break;
    case 'pick': tone(660, 990, 0.1, 'sine', 0.3); break;
    case 'pickup': tone(520, 780, 0.12, 'sine', 0.35); tone(780, 1040, 0.1, 'sine', 0.2); break;
    case 'craft': tone(392, 392, 0.12, 'triangle', 0.35); tone(523, 523, 0.18, 'triangle', 0.3); break;
    case 'eat': tone(300, 500, 0.08, 'sine', 0.35); break;
    case 'cook': noise(0.35, 0.25, 3000); break;
    case 'feed': noise(0.2, 0.3, 1200); break;
    case 'hurt': tone(220, 70, 0.25, 'sawtooth', 0.4); break;
    case 'spear': noise(0.12, 0.35, 1800); tone(440, 220, 0.1, 'square', 0.2); break;
    case 'punch': noise(0.08, 0.4, 700); break;
    case 'wolfdie': tone(300, 60, 0.4, 'sawtooth', 0.35); noise(0.25, 0.3, 800); break;
    case 'growl': tone(90, 55, 0.7, 'sawtooth', 0.22); break;
    case 'rain': noise(0.5, 0.12, 1400); break;
    case 'dawn': tone(262, 392, 0.5, 'triangle', 0.25); tone(392, 523, 0.5, 'triangle', 0.2); break;
    case 'death': tone(220, 40, 1.2, 'sawtooth', 0.4); break;
    default: break;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function unlockAudio() {
  if (ensure() && ctx.state === 'suspended') ctx.resume();
}
