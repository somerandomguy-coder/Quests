// The sounds of the scenes, made in code. Only loaded when somebody has turned sound on. Closed again after the scene.
const CHORD = [293.66, 440, 587.33, 739.99, 880, 1108.73, 1318.51];
export class Speaker {
  constructor(audio = new AudioContext()) {
    const a = (this.a = audio); this.next = 0;
    const press = (this.press = a.createDynamicsCompressor()); press.threshold.value = -14; press.ratio.value = 5; press.connect(a.destination);
    this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // A large stone room.
    const n = Math.round(a.sampleRate * 2.6), room = (this.hall = a.createBuffer(2, n, a.sampleRate)); for (let c = 0; c < 2; c++) { const r = room.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const v = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; low += (v - low) * (0.5 - 0.4 * (i / n)); r[i] = low; } }
    this.desk();
  }
  desk() { const a = this.a, wet = a.createGain(); this.out = a.createGain(); this.out.gain.value = 0.8; this.out.connect(this.press); this.room = a.createConvolver(); this.room.buffer = this.hall; wet.gain.value = 0.5; this.room.connect(wet).connect(this.out); }
  /** Silence, at once, also in the room. What comes after starts clean. */
  hush(t) { this.out.gain.setTargetAtTime(0.0001, t, 0.018); this.desk(); }
  /** Plays what has come since the last call. */
  follow(sounds, t) { while (this.next < sounds.length && sounds[this.next][0] <= t) { const [, name, ...how] = sounds[this.next++]; this[name]?.(this.a.currentTime + 0.01, ...how); } }
  env(at, loud, up, length, hall = 0.5) { const g = this.a.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + up); g.gain.exponentialRampToValueAtTime(0.0001, at + length); g.connect(this.out); if (hall) { const s = this.a.createGain(); s.gain.value = hall; g.connect(s).connect(this.room); } return g; }
  tone(at, from, to, length, loud, { up = 0.004, type = "sine", hall = 0.5, glide = length, through = null } = {}) { const o = this.a.createOscillator(), g = this.env(at, loud, up, length, hall); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + glide); if (through) { const f = this.a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = through; o.connect(f).connect(g); } else o.connect(g); o.start(at); o.stop(at + length + 0.05); }
  hiss(at, from, to, length, loud, { up = length * 0.3, q = 0.8, hall = 0.4, pan = null } = {}) {
    const s = this.a.createBufferSource(), f = this.a.createBiquadFilter(), g = this.env(at, loud, up, length, hall); s.buffer = this.noise; s.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length); s.connect(f);
    if (pan) { const p = this.a.createStereoPanner(); p.pan.setValueAtTime(pan[0], at); p.pan.linearRampToValueAtTime(pan[1], at + length); f.connect(p).connect(g); } else f.connect(g); s.start(at, Math.random()); s.stop(at + length + 0.05);
  }
  card(t) { this.hiss(t, 1600, 3800, 0.14, 0.05); }
  cloth(t, k = 1) { this.hiss(t, 500, 1500, 0.34, 0.05 * k, { q: 0.6 }); this.hiss(t + 0.16, 1100, 420, 0.3, 0.035 * k, { q: 0.6 }); }
  /** A huge soft drum with bronze in it, and a long tail. */
  drum(t, k = 1, pitch = 1) { this.tone(t, 104 * pitch, 47 * pitch, 2.9 * (0.5 + 0.5 * k), 0.62 * k, { glide: 0.16, hall: 0.7 }); this.tone(t, 156 * pitch, 79 * pitch, 1.5, 0.22 * k, { glide: 0.12 }); this.hiss(t, 420, 110, 0.24, 0.42 * k, { up: 0.004, q: 0.5 }); for (const [f, l, v] of [[218, 2.6, 0.035], [351, 2.1, 0.026], [523, 1.6, 0.016], [787, 1.1, 0.009]]) this.tone(t + 0.008, f * pitch, f * pitch * 0.995, l, v * k, { up: 0.03, hall: 0.9 }); }
  wings(t) { for (let i = 0; i < 17; i++) { const at = t + i * 0.052 + Math.random() * 0.03, far = i / 17; this.hiss(at, 2300 - 900 * far, 1400 - 500 * far, 0.075, 0.055 * (1 - far * 0.75), { up: 0.014, q: 1.1, hall: 0.3, pan: [0.3 - far * 1.1, 0.1 - far * 1.1] }); } }
  doors(t) { this.hiss(t, 90, 190, 0.95, 0.3, { up: 0.3, q: 0.9 }); for (let i = 0; i < 7; i++) this.tone(t + 0.05 + i * 0.105 + Math.random() * 0.03, 132 + i * 9, 118 + i * 8, 0.09, 0.03, { type: "sawtooth", through: 620, up: 0.02 }); for (const [f, v] of [[392, 0.03], [587, 0.026], [784, 0.018]]) this.tone(t + 0.25, f, f, 1.9, v, { up: 0.7, hall: 1 }); }
  shut(t) { this.tone(t, 96, 40, 1.5, 0.55, { glide: 0.12, hall: 0.8 }); this.hiss(t, 300, 90, 0.2, 0.5, { up: 0.003, q: 0.6 }); this.tone(t, 205, 172, 0.16, 0.12, { type: "triangle" }); for (const [i, f] of [587, 880, 1175].entries()) this.tone(t + 0.14 + i * 0.07, f, f, 1.7, 0.026, { up: 0.02, hall: 0.9 }); }
  /** A light ring of metal. */
  ring(t, k = 1, pitch = 1) { for (const [f, l, v] of [[1, 2.2, 0.075], [2.76, 1.5, 0.045], [5.4, 0.8, 0.026], [8.9, 0.35, 0.014]]) this.tone(t, 988 * pitch * f * 0.5, 986 * pitch * f * 0.5, l, v * k, { up: 0.003, hall: 0.9 }); this.hiss(t, 5200, 3000, 0.05, 0.05 * k, { up: 0.003 }); }
  /** Plates that settle one after another. */
  plates(t, k = 1) { for (let i = 0; i < 6; i++) { const at = t + i * 0.085 + Math.random() * 0.02; this.tone(at, 1480 + i * 170, 1460 + i * 170, 0.16, 0.014 * k, { up: 0.002, type: "triangle" }); this.hiss(at, 3600, 2200, 0.035, 0.05 * k, { up: 0.003, q: 1.4 }); } }
  stone(t, k = 1) { this.tone(t, 82, 46, 0.5, 0.42 * k, { glide: 0.08, hall: 0.9 }); this.hiss(t, 900, 240, 0.09, 0.26 * k, { up: 0.003 }); }
  plume(t) { for (let i = 0; i < 9; i++) this.hiss(t + i * 0.045, 1500 + i * 190, 3000 + i * 240, 0.1, 0.045, { up: 0.02, q: 1 }); }
  snap(t) { this.hiss(t, 2600, 700, 0.09, 0.3, { up: 0.003, q: 0.7 }); this.tone(t, 190, 90, 0.12, 0.16, { glide: 0.06 }); this.hiss(t + 0.08, 900, 420, 0.34, 0.07, { q: 0.6 }); }
  /** One horn, far off. */
  horn(t) { for (const [at, f, l] of [[0, 196, 0.55], [0.42, 293.7, 1.9]]) for (const d of [-0.6, 0.6]) this.tone(t + at, f + d, f + d, l, 0.05, { type: "sawtooth", through: 760, up: 0.16, hall: 1.5 }); }
  /** So low that it's more felt than heard. */
  breath(t, length = 1, k = 1) { this.hiss(t, 74, 128, length, 0.5 * k, { up: length * 0.45, q: 1.1, hall: 0.6 }); this.tone(t, 41, 34, length, 0.2 * k, { up: length * 0.4, hall: 0.3 }); this.hiss(t, 260, 430, length * 0.9, 0.035 * k, { up: length * 0.5, q: 0.7 }); }
  /** Many small iron plates, one wave of them. */
  scales(t, length = 0.7) { const n = Math.round(length * 46); for (let i = 0; i < n; i++) { const q = i / n, at = t + q * length + Math.random() * 0.02, side = (Math.random() * 2 - 1) * (0.2 + q * 0.7); this.hiss(at, 3400 - q * 1700, 2100 - q * 1000, 0.045, (0.03 + 0.05 * q) * (1 - q * 0.4), { up: 0.003, q: 2.2, hall: 0.35, pan: [side, side] }); } this.tone(t, 70, 46, length + 0.5, 0.2, { up: length * 0.6, hall: 0.6 }); }
  sweep(t, length = 0.5) { this.hiss(t, 260, 1500, length, 0.24, { up: length * 0.6, q: 0.7 }); this.hiss(t + length * 0.55, 1300, 180, length * 1.3, 0.16, { up: length * 0.25, q: 0.7 }); }
  /** Like a sail that tears. */
  fire(t, length = 0.8) { this.hiss(t, 300, 640, length + 0.2, 0.62, { up: 0.06, q: 0.5, pan: [-0.5, 0.35] }); this.hiss(t + 0.03, 1500, 2600, length, 0.16, { up: 0.09, q: 0.6, pan: [-0.3, 0.5] }); this.tone(t, 62, 44, length + 0.2, 0.34, { up: 0.05 }); for (let i = 0; i < 16; i++) this.hiss(t + 0.06 + Math.random() * length, 2400 + Math.random() * 2200, 1500, 0.03, 0.1, { up: 0.002, q: 1.6, pan: [Math.random() - 0.3, Math.random()] }); }
  /** One long thin ring. */
  stroke(t) { this.hiss(t, 4200, 8200, 0.13, 0.07, { up: 0.05, q: 0.9, pan: [-0.7, 0.7] }); for (const [f, l, v] of [[2093, 2.8, 0.034], [3140, 2.2, 0.018], [4710, 1.3, 0.008]]) this.tone(t + 0.07, f, f * 0.999, l, v, { up: 0.03, hall: 1.2 }); }
  split(t) { this.stone(t, 0.6); for (const [i, f] of [523, 784, 1047, 1568].entries()) this.tone(t + i * 0.025, f, f, 1.5, 0.036, { up: 0.012, hall: 1 }); this.hiss(t, 700, 2800, 0.42, 0.11, { up: 0.16 }); }
  /** Falling plates, like coins on wood: many, then fewer. */
  coins(t, length = 1.1) { for (let i = 0; i < 42; i++) { const q = (i / 42) ** 1.5, at = t + q * length + Math.random() * 0.03, side = Math.random() * 1.6 - 0.8, f = 1250 + Math.random() * 1900; this.tone(at, f, f * 0.99, 0.13 + Math.random() * 0.14, 0.02 * (1 - q * 0.5), { up: 0.002, type: "triangle", hall: 0.5 }); this.hiss(at, 820, 380, 0.05, 0.1 * (1 - q * 0.5), { up: 0.002, q: 1.2, pan: [side, side] }); } this.tone(t, 74, 38, 1.2, 0.34, { glide: 0.2, hall: 0.9 }); }
  wood(t, n = 3) { for (let i = 0; i < n; i++) { this.tone(t + i * 0.05, 300 + i * 46, 210 + i * 36, 0.1, 0.1, { type: "triangle", glide: 0.04 }); this.hiss(t + i * 0.05, 1100, 500, 0.03, 0.09, { up: 0.002 }); } }
  pen(t, length = 0.18) { this.hiss(t, 2800, 4300, length, 0.06, { up: length * 0.3, q: 1.3, hall: 0.2 }); this.hiss(t + length * 0.4, 5200, 3600, length * 0.7, 0.03, { q: 1.5, hall: 0.2 }); }
  /** A bell, once. */
  bell(t, k = 1, f = 392) { for (const [m, l, v] of [[0.5, 3, 0.07], [1, 2.8, 0.085], [1.19, 2.1, 0.05], [1.5, 1.6, 0.03], [2, 2, 0.05], [2.74, 1, 0.022], [3.76, 0.6, 0.014]]) this.tone(t, f * m, f * m * 0.999, l, v * k, { up: 0.003, hall: 0.9 }); this.hiss(t, 2600, 1500, 0.03, 0.1 * k, { up: 0.002 }); }
  /** Falling water, louder and louder. */
  water(t, length = 3) { this.hiss(t, 420, 520, length + 0.3, 0.2, { up: length * 0.85, q: 0.35, hall: 0.5 }); this.hiss(t, 1900, 2600, length + 0.3, 0.05, { up: length * 0.9, q: 0.4, hall: 0.4 }); this.tone(t, 52, 58, length + 0.3, 0.12, { up: length * 0.8 }); }
  hop(t) { this.hiss(t, 700, 2100, 0.16, 0.09, { up: 0.03, q: 0.9, pan: [0.3, 0.4] }); this.tone(t, 320, 760, 0.13, 0.05, { up: 0.02 }); }
  splash(t, k = 1) { this.hiss(t, 1500, 420, 0.42, 0.26 * k, { up: 0.008, q: 0.5, pan: [0.3, 0.35] }); this.tone(t, 210, 84, 0.2, 0.2 * k, { glide: 0.1 }); for (let i = 0; i < 8; i++) { const f = 700 + Math.random() * 1100; this.tone(t + 0.12 + Math.random() * 0.34, f, f * 1.5, 0.06, 0.022 * k, { up: 0.004 }); } }
  /** Faster and faster upwards. */
  rise(t, length = 0.8) { this.hiss(t, 380, 3600, length, 0.3, { up: length * 0.9, q: 0.55, hall: 0.3 }); this.tone(t, 110, 440, length, 0.06, { up: length * 0.85, type: "triangle", through: 900 }); }
  /** One deep gong, with a slow shimmer in it. */
  gong(t, k = 1) { for (const [f, l, v, up] of [[65, 3.6, 0.34, 0.01], [98.4, 3.2, 0.2, 0.02], [131.6, 3, 0.15, 0.05], [173, 2.5, 0.1, 0.12], [233, 2.2, 0.06, 0.2], [311, 1.9, 0.04, 0.28], [466, 1.4, 0.02, 0.34]]) for (const d of [-0.5, 0.6]) this.tone(t, f + d, f + d * 0.8, l, v * k * 0.55, { up, hall: 1 }); this.hiss(t, 300, 120, 0.16, 0.34 * k, { up: 0.004, q: 0.6 }); this.hiss(t + 0.1, 2400, 1100, 1.5, 0.035 * k, { up: 0.3, q: 0.6, hall: 1 }); }
  /** Thunder that walks away. */
  thunder(t, length = 2) { for (let i = 0; i < 9; i++) { const q = i / 9, at = t + q * length * 0.8 + Math.random() * 0.12, far = (1 - q) ** 1.3; this.hiss(at, 190 - 90 * q, 70, 0.5 + q * 0.5, 0.34 * far, { up: 0.05 + q * 0.16, q: 0.7, hall: 0.9, pan: [0.1 + q * 0.5, 0.3 + q * 0.6] }); } }
  /** Single drops. */
  drips(t, length = 1.2) { for (let i = 0; i < 13; i++) { const f = [1047, 1319, 1568, 2093, 2637][Math.floor(Math.random() * 5)], at = t + Math.random() ** 0.8 * length, side = Math.random() * 1.6 - 0.8; this.tone(at, f * 0.94, f, 0.5, 0.02, { up: 0.003, glide: 0.03, hall: 1.2 }); this.hiss(at, 2600, 3400, 0.02, 0.02, { up: 0.002, pan: [side, side] }); } }
  /** One string, plucked. Notes count up a scale of five, 0 is a D in the middle. */
  pluck(t, note = 0, k = 1, side = 0) { const f = 293.66 * 2 ** (Math.floor(note / 5) + [0, 2, 4, 7, 9][((note % 5) + 5) % 5] / 12); for (const [m, l, v, type] of [[1, 1.5, 0.14, "triangle"], [2, 0.9, 0.042, "sine"], [3.01, 0.4, 0.02, "sine"]]) { const o = this.a.createOscillator(), p = this.a.createStereoPanner(), g = this.env(t, v * k, 0.003, l, 1); o.type = type; o.frequency.setValueAtTime(f * m * 1.006, t); o.frequency.exponentialRampToValueAtTime(f * m, t + 0.05); p.pan.value = side; o.connect(p).connect(g); o.start(t); o.stop(t + l + 0.05); } this.hiss(t, 3200, 2200, 0.02, 0.03 * k, { up: 0.002 }); }
  /** Single strings that become a stream, and the stream finds its way to one chord. */
  strings(t, length = 1.3) { const n = 44; let note = 2; for (let i = 0; i < n; i++) { const q = i / n, want = 1 + 9 * Math.sin(q * 2.2); note += Math.round((Math.random() * 5 - 2.5) + (want - note) * 0.45); this.pluck(t + length * q ** 0.62 + Math.random() * 0.012, note, 0.5 - 0.22 * q, (Math.random() * 2 - 1) * (1 - q * 0.6)); } for (const [i, v] of [-5, 0, 3, 5, 7, 10].entries()) this.pluck(t + length + 0.02 + i * 0.026, v, 0.85 - i * 0.07, (i - 2.5) * 0.16); }
  /** A bow on one string, higher and higher, and it stops in the middle. */
  thread(t, length = 0.9) { for (const [f, to, v, d] of [[293.66, 587.33, 0.1, 0], [294.8, 589, 0.075, 0], [440, 880, 0.046, 0.06], [587.33, 1174.66, 0.03, 0.12]]) this.tone(t + d, f, to, length + 0.5 - d, v, { up: length * 0.8, glide: length - d, type: "triangle", through: 2400, hall: 1 }); this.hiss(t, 2200, 5200, length, 0.03, { up: length * 0.85, q: 1.4, hall: 0.6, pan: [-0.4, 0.1] }); }
  /** A low warm chord that opens upwards, voice after voice. */
  dawn(t, length = 3.4) { this.tone(t, 92, 55, 1.6, 0.34, { glide: 0.14, up: 0.006, hall: 0.8 }); this.hiss(t, 260, 90, 0.3, 0.12, { up: 0.01, q: 0.6 }); for (const [i, f] of [73.42, 110, 146.83, 220, 293.66, 369.99, 440, 587.33, 739.99, 880].entries()) { const at = t + 0.03 + i * 0.085, v = 0.17 * 0.84 ** i; for (const d of [-0.0016, 0.0019]) this.tone(at, f * (1 + d), f * (1 - d), length - i * 0.1, v, { up: 0.34 + i * 0.03, type: i < 5 ? "sawtooth" : "triangle", through: 300 + i * 190, hall: 0.9 }); } this.hiss(t + 0.15, 500, 3400, 1.1, 0.05, { up: 0.75, q: 0.5, hall: 0.9 }); }
  /** A hundred stiff feathers, out to both sides at once. */
  quills(t) { this.hiss(t, 240, 1300, 0.5, 0.34, { up: 0.16, q: 0.6, hall: 0.6 }); this.tone(t, 64, 42, 0.9, 0.3, { up: 0.05, hall: 0.6 }); for (const m of [-1, 1]) for (let i = 0; i < 20; i++) { const q = i / 20; this.hiss(t + 0.03 + q * 0.3 + Math.random() * 0.02, 2000 + 2200 * q, 1500 + 900 * q, 0.07, 0.05 * (1 - q * 0.5), { up: 0.01, q: 1.6, hall: 0.5, pan: [m * q * 0.6, m * (0.3 + q * 0.7)] }); } }
  /** Small lights, once around. */
  studs(t, length = 0.95) { for (let i = 0; i < 25; i++) { const q = i / 24, side = Math.sin(q * 6.28) * 0.6, at = t + length * (0.16 + 0.84 * (0.5 - 0.5 * Math.cos(q * 3.1))); this.hiss(at, 6200, 4800, 0.02, 0.03, { up: 0.002, q: 2, pan: [side, side] }); if (i % 3 === 0) this.pluck(at, 10 + (i / 3) % 6, 0.2, side); } }
  /** One bird, somewhere outside. */
  bird(t, k = 1) { for (const [at, a, b, l] of [[0, 2900, 3700, 0.07], [0.1, 3500, 2700, 0.09], [0.27, 3000, 3900, 0.06], [0.35, 3900, 3100, 0.05], [0.42, 3300, 4100, 0.11]]) this.tone(t + at, a, b, l, 0.022 * k, { up: 0.015, hall: 1.3 }); }
  /** One hoof in dry snow: it gives way, then it holds. */
  crunch(t, k = 1, side = 0) { const pan = [side, side]; this.tone(t, 118, 58, 0.16, 0.2 * k, { glide: 0.07, hall: 0.2 }); for (let i = 0; i < 9; i++) this.hiss(t + i * 0.011 + Math.random() * 0.007, 1500 + Math.random() * 1900, 900, 0.022, 0.2 * k * (1 - i / 12), { up: 0.002, q: 1.5, hall: 0.12, pan }); this.hiss(t + 0.03, 620, 340, 0.13, 0.17 * k, { up: 0.02, q: 0.8, hall: 0.15, pan }); }
  /** A breath through the nose. */
  sigh(t, length = 0.5, k = 1) { this.hiss(t, 700, 380, length, 0.15 * k, { up: length * 0.16, q: 0.7, hall: 0.3 }); this.hiss(t + 0.02, 1900, 900, length * 0.7, 0.045 * k, { up: length * 0.14, q: 0.9, hall: 0.3 }); this.tone(t, 92, 70, length * 0.8, 0.05 * k, { up: length * 0.2 }); }
  /** A pen that doesn't lift: dry, and never quite even. */
  quill(t, length = 1) { for (let i = 0; i < 13; i++) { const at = t + (i / 13) * length, side = Math.sin(i * 1.1) * 0.35; this.hiss(at, 2700 + 900 * Math.sin(i * 2.3), 3300 + 800 * Math.sin(i * 1.7 + 1), length / 8.5, 0.05 + 0.018 * Math.sin(i * 2.9), { up: length / 34, q: 1.5, hall: 0.15, pan: [side, side + 0.05] }); } this.hiss(t, 5600, 6800, length, 0.016, { up: length * 0.2, q: 1.2, hall: 0.15 }); }
  /** The sky gets darker. */
  dusk(t, length = 0.7) { this.hiss(t, 900, 240, length, 0.11, { up: length * 0.3, q: 0.5, hall: 0.8 }); for (const [f, v] of [[110, 0.07], [164.8, 0.045], [246.9, 0.022]]) this.tone(t + 0.05, f, f, 2.4, v, { up: 0.5, hall: 1 }); }
  /** One very high tone, as if somebody ran a finger around a glass. */
  glass(t, k = 1) { for (const [f, l, v, up] of [[1975.5, 2.6, 0.03, 0.16], [1979, 2.4, 0.022, 0.24], [2960, 1.9, 0.012, 0.3], [3951, 1.3, 0.006, 0.34], [987.8, 2.2, 0.014, 0.3]]) this.tone(t, f, f, l, v * k, { up, hall: 1.6 }); }
  /** Wind with snow in it, from one side to the other. */
  gale(t, length = 0.9) { this.hiss(t, 260, 760, length, 0.42, { up: length * 0.42, q: 0.9, hall: 0.5, pan: [0.7, -0.7] }); this.hiss(t + 0.04, 1300, 3100, length * 0.9, 0.11, { up: length * 0.4, q: 0.6, hall: 0.4, pan: [0.9, -0.8] }); this.hiss(t, 120, 190, length * 1.15, 0.3, { up: length * 0.45, q: 0.8 }); this.tone(t + 0.1, 380, 560, length * 0.8, 0.02, { up: length * 0.4, glide: length * 0.4, hall: 1 }); }
  /** A dry little push from inside a sheet of paper. */
  scratch(t, k = 1) { this.hiss(t, 1900, 2900, 0.06, 0.16 * k, { up: 0.006, q: 1.5, hall: 0.12 }); this.hiss(t + 0.07, 2500, 1700, 0.05, 0.09 * k, { up: 0.006, q: 1.5, hall: 0.12 }); this.tone(t, 168, 92, 0.09, 0.14 * k, { glide: 0.05, hall: 0.2 }); }
  /** Paper that holds, and holds: single cracks, closer and closer together. */
  creak(t, length = 0.6) { const n = 26; for (let i = 0; i < n; i++) { const q = (i / n) ** 0.62, f = 900 + 1500 * q + Math.random() * 500; this.hiss(t + q * length, f, f * 1.3, 0.022, 0.05 + 0.1 * q, { up: 0.002, q: 2.2, hall: 0.12 }); } this.tone(t, 96, 168, length, 0.13, { up: length * 0.8, type: "triangle", hall: 0.2 }); this.hiss(t, 320, 760, length, 0.07, { up: length * 0.85, q: 1.6, hall: 0.2 }); }
  /** And then it tears. */
  rip(t, length = 0.4, k = 1) {
    this.hiss(t, 1100, 3400, length, 0.34 * k, { up: 0.012, q: 0.7, hall: 0.3, pan: [-0.1, 0.5] }); this.hiss(t + 0.01, 3200, 1500, length * 0.9, 0.2 * k, { up: 0.01, q: 0.9, hall: 0.3, pan: [0.1, -0.5] });
    for (let i = 0; i < 30; i++) { const q = i / 30, side = (Math.random() * 2 - 1) * (0.2 + q * 0.8); this.hiss(t + q * length + Math.random() * 0.008, 1700 + Math.random() * 3200, 1400, 0.016, 0.24 * k * (1 - q * 0.5), { up: 0.0015, q: 1.8, hall: 0.2, pan: [side, side] }); } this.tone(t, 150, 58, 0.3, 0.3 * k, { glide: 0.1, hall: 0.4 });
  }
  /** Many small bells, somewhere above. */
  chimes(t, length = 1.5, k = 1) { const all = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; for (let i = 0; i < 30; i++) { const q = i / 30, f = 1174.66 * 2 ** (all[Math.floor(Math.random() * all.length)] / 12), at = t + length * q ** 0.8 + Math.random() * 0.03, v = 0.022 * k * (1 - 0.55 * q); this.tone(at, f, f, 1.1 + Math.random() * 0.7, v, { up: 0.002, hall: 1.3 }); this.tone(at, f * 2.76, f * 2.75, 0.3, v * 0.35, { up: 0.002, hall: 0.9 }); } }
  /** Two long horns, as low as the ground, a fifth apart. */
  horns(t, length = 1.5) { for (const [at, f, v] of [[0, 73.42, 0.16], [0.07, 110, 0.12], [0.34, 146.83, 0.085]]) for (const d of [-0.35, 0.4]) this.tone(t + at, f * 0.985 + d, f + d, length - at * 0.5, v, { type: "sawtooth", through: 430 + at * 700, up: 0.17, glide: 0.16, hall: 0.9 }); this.hiss(t, 180, 240, length, 0.06, { up: 0.3, q: 1.2, hall: 0.8 }); }
  /** A very large cloth, very close. */
  sail(t, length = 0.8) { this.hiss(t, 210, 620, length * 0.6, 0.5, { up: length * 0.3, q: 0.6, hall: 0.3, pan: [0.9, -0.4] }); this.hiss(t + length * 0.34, 760, 260, length * 0.8, 0.34, { up: length * 0.24, q: 0.6, hall: 0.3, pan: [0.3, -0.9] }); for (let i = 0; i < 6; i++) this.hiss(t + 0.06 + i * length * 0.12, 1300 + i * 90, 700, 0.07, 0.07, { up: 0.012, q: 1, hall: 0.2, pan: [0.6 - i * 0.25, 0.4 - i * 0.25] }); this.tone(t, 58, 44, length, 0.2, { up: length * 0.35 }); }
  /** Ended early: everything goes quiet in a moment. */
  // ---------- Level 85 ----------
  /** A room without walls. */
  deep(t, length = 2) { this.tone(t, 55, 54, length + 1.2, 0.13, { up: length * 0.4, hall: 1.4 }); this.tone(t + 0.1, 82.6, 82.2, length + 0.8, 0.045, { up: length * 0.5, hall: 1.6 }); this.hiss(t, 210, 160, length + 0.6, 0.05, { up: length * 0.4, q: 0.5, hall: 1.2 }); }
  /** What nobody has lit yet answers the lamp, hardly to be heard. */
  specks(t, length = 1) { for (let i = 0; i < 9; i++) { const at = t + (i / 9) * length + Math.random() * 0.07, f = 2349 + Math.random() * 2600; this.tone(at, f, f, 0.22, 0.0065, { up: 0.002, hall: 1.8 }); } }
  /** The seven, each higher than the one before. Together they're a chord. */
  star(t, i = 0, k = 1) { const f = CHORD[i]; for (const [m, l, v, up] of [[1, 3.4 - i * 0.22, 0.082, 0.006], [1.003, 3, 0.03, 0.05], [2, 1.7, 0.026, 0.004], [3.01, 0.7, 0.012, 0.003]]) this.tone(t, f * m, f * m, l, v * k * (1 - i * 0.055), { up, hall: 1.5 }); this.hiss(t, 7200, 5200, 0.03, 0.02 * k, { up: 0.002, q: 2, hall: 0.8 }); }
  gather(t, length = 0.5) { this.hiss(t, 1400, 380, length, 0.1, { up: length * 0.7, q: 0.7, hall: 0.8, pan: [0, 0] }); for (const [i, f] of CHORD.entries()) this.tone(t + i * 0.014, f * 1.06, f, length + 0.5, 0.017, { up: length * 0.8, glide: length, hall: 1.2 }); }
  crown(t) { for (const [f, l, v] of [[146.83, 2.6, 0.13], [293.66, 2.2, 0.06], [587.33, 1.6, 0.03], [73.42, 1.8, 0.16]]) this.tone(t, f, f * 0.999, l, v, { up: 0.012, hall: 1.3 }); this.hiss(t, 4800, 2600, 0.12, 0.035, { up: 0.004, q: 1.2, hall: 1 }); }
  /** A flock of birds made of paper, from both sides to the middle. */
  paper(t, length = 1) { for (let i = 0; i < 64; i++) { const q = i / 64, at = t + q * length * 0.92 + Math.random() * 0.05, side = (i % 2 ? 1 : -1) * (1 - q * 0.75), v = 0.03 + 0.045 * Math.sin(Math.PI * q ** 0.8); this.hiss(at, 2000 + Math.random() * 1700, 1300 + Math.random() * 900, 0.045 + Math.random() * 0.03, v, { up: 0.01, q: 1, hall: 0.35, pan: [side, side * 0.6] }); } this.hiss(t, 380, 760, length, 0.07, { up: length * 0.6, q: 0.6, hall: 0.5 }); }
  fold(t) { this.hiss(t, 900, 170, 0.34, 0.24, { up: 0.16, q: 0.6, hall: 0.5 }); this.tone(t + 0.2, 84, 44, 0.5, 0.26, { up: 0.02, glide: 0.2, hall: 0.6 }); }
  unfurl(t) { this.tone(t, 62, 33, 1.9, 0.5, { up: 0.05, glide: 0.5, hall: 0.9 }); this.hiss(t, 150, 900, 0.7, 0.55, { up: 0.2, q: 0.5, hall: 0.8 }); this.hiss(t + 0.22, 800, 200, 0.9, 0.24, { up: 0.16, q: 0.5, hall: 0.9 }); for (const m of [-1, 1]) for (let i = 0; i < 18; i++) { const q = i / 18; this.hiss(t + 0.06 + q * 0.34 + Math.random() * 0.02, 1500 + 1700 * q, 2600 + 900 * q, 0.06, 0.06 * (1 - q * 0.5), { up: 0.012, q: 1.1, hall: 0.4, pan: [m * q * 0.5, m * (0.3 + q * 0.6)] }); } for (const [i, f] of CHORD.entries()) for (const d of [-0.5, 0.5]) this.tone(t + 0.1, f / 2 + d * 0.4, f / 2 + d * 0.4, 2.9, 0.026 - i * 0.0018, { type: "triangle", through: 1700, up: 0.34, hall: 1.3 }); }
  /** Eighty-four times a star, faster than anybody can count. */
  calls(t, length = 0.9) { for (let i = 0; i < 46; i++) { const q = (i / 46) ** 0.85, f = CHORD[Math.floor(Math.random() * 7)] * (Math.random() < 0.55 ? 2 : 4), at = t + q * length + Math.random() * 0.02; this.tone(at, f, f, 0.9 + Math.random() * 0.8, 0.014 * (1 - q * 0.45), { up: 0.003, hall: 1.6 }); } }
  fade() { this.next = 1e9; this.out.gain.setTargetAtTime(0.0001, this.a.currentTime, 0.12); }
  stop() { this.fade(); setTimeout(() => this.a.close().catch(() => {}), 500); }
}
