// Original eight-bar cue scored for soft bass, electric keys and a ticking pulse.
// Render the score once and loop one buffer for gapless, sample-free playback.
const bars = [
  [43, 58, 62, 69], [43, 58, 65, 69], [39, 58, 62, 67], [39, 55, 62, 65],
  [46, 57, 62, 65], [41, 57, 60, 67], [38, 55, 60, 65], [38, 54, 60, 69]
];
let context, score, bed, bus;

function makeScore(ctx) {
  const rate = 22050;
  const beat = 60 / 92;
  const buffer = ctx.createBuffer(1, Math.round(bars.length * 4 * beat * rate), rate);
  const samples = buffer.getChannelData(0);
  function note(atBeat, midi, seconds, level) {
    const start = Math.round(atBeat * beat * rate);
    const length = Math.ceil(seconds * rate);
    const step = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
    for (let i = 0; i < length; i++) {
      const envelope = Math.min(1, i / (rate * 0.012)) * Math.exp(-5 * i / length) * (1 - i / length);
      const phase = i * step;
      const tone = Math.sin(phase) + 0.23 * Math.sin(phase * 2) + 0.08 * Math.sin(phase * 3);
      samples[(start + i) % samples.length] += tone * level * envelope;
    }
  }
  bars.forEach(([bass, low, middle, high], i) => {
    const start = i * 4;
    note(start, bass, 1.1, 0.13);
    note(start + 2.5, bass + 12, 0.45, 0.055);
    note(start + 0.5, low, 1.05, 0.074);
    note(start + 1.75, middle, 0.95, 0.084);
    note(start + 3, i % 2 ? low : high, 1.2, 0.066);
    for (let beat = 0; beat < 4; beat++) note(start + beat + 0.5, 81, 0.065, 0.018);
  });
  return buffer;
}

export function soundRunning() {
  return Boolean(bed && context.state === 'running');
}

export async function startSound() {
  context ||= new AudioContext();
  // Resume inside the tap handler, before any asynchronous work.
  const resumed = context.resume();
  if (!bed) {
    score ||= makeScore(context);
    bus = context.createGain();
    bus.connect(context.destination);
    bed = context.createBufferSource();
    bed.buffer = score;
    bed.loop = true;
    bed.connect(bus);
    bed.start();
  }
  await resumed;
}

export function stopSound() {
  if (!bed) return;
  bed.stop();
  bed.disconnect();
  bus.disconnect();
  bed = null;
}

const cues = {
  check: [659.25, 783.99],
  memory: [523.25, 659.25],
  solved: [392, 493.88, 587.33],
  matched: [392, 493.88, 587.33, 783.99]
};

export function chime(name) {
  if (!soundRunning()) return;
  cues[name].forEach((frequency, i) => {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + 0.015 + i * 0.115;
    tone.type = 'sine';
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.19, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.52);
    tone.connect(gain).connect(bus);
    tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    tone.start(start);
    tone.stop(start + 0.53);
  });
}
