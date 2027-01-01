// Three small sounds made in code: a card leaving the hand, a card landing, and gold. Off until somebody turns them on.
let audio, noise;
const KEY = "quests-arcana-sound";
export const sound = { get on() { return localStorage.getItem(KEY) === "on"; }, set on(v) { localStorage.setItem(KEY, v ? "on" : "off"); if (v) play("land", 1); } };
function hiss(at, length, from, to, loud, q = 0.8) {
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = noise; s.playbackRate.value = 0.9 + Math.random() * 0.2; f.type = "bandpass"; f.Q.value = q;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + length * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  s.connect(f).connect(g).connect(audio.destination); s.start(at, Math.random()); s.stop(at + length + 0.02);
}
function tone(at, from, to, length, loud, type = "sine") {
  const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
  g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + length + 0.02);
}
export function play(name, size = 1) {
  if (!sound.on) return;
  if (!audio) { audio = new AudioContext(); noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = audio.currentTime + 0.005, v = 0.94 + Math.random() * 0.12;
  if (name === "lift") hiss(t, 0.09, 1800 * v, 4200, 0.05);
  if (name === "land") { hiss(t, 0.07, 1500 * v, 500, 0.1 + size * 0.03); tone(t, 120 * v, 52, 0.1 + size * 0.04, 0.08 + size * 0.06); }
  if (name === "gold") for (const [i, f] of [1318, 1976, 2637, 3322].slice(0, size + 1).entries()) tone(t + i * 0.045, f * v, f * v * 0.998, 0.5 + size * 0.25, 0.018);
}
