// The sounds of the scenes, made in code. Only loaded when somebody has turned sound on. Closed again after the scene.
export class Speaker {
  constructor(audio = new AudioContext()) {
    const a = (this.a = audio); this.next = 0; this.out = a.createGain(); this.out.gain.value = 0.8;
    const press = a.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 5; this.out.connect(press).connect(a.destination);
    this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // A large stone room.
    const n = Math.round(a.sampleRate * 2.6), room = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const r = room.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const v = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; low += (v - low) * (0.5 - 0.4 * (i / n)); r[i] = low; } }
    this.room = a.createConvolver(); this.room.buffer = room; const wet = a.createGain(); wet.gain.value = 0.5; this.room.connect(wet).connect(this.out);
  }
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
  /** Ended early: everything goes quiet in a moment. */
  fade() { this.next = 1e9; this.out.gain.setTargetAtTime(0.0001, this.a.currentTime, 0.12); }
  stop() { this.fade(); setTimeout(() => this.a.close().catch(() => {}), 500); }
}
