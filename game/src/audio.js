// Synthesized sound effects (WebAudio, no audio files): kick thump, whistle,
// goal cheer, save blip, power-up chime and a low crowd bed. Created lazily on
// the first user gesture so browsers allow it; M toggles mute.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowd = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.startCrowd();
    } catch {
      this.ctx = null;
    }
  }

  startCrowd() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.016;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start();
    this.crowd = gain;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 900;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start();
  }

  kick(power = 1) {
    this.tone(150, 0.12, 'sine', 0.5 * power, 55);
    this.noise(0.06, 0.18 * power, 1400);
  }

  click() {
    this.tone(880, 0.06, 'square', 0.12);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => this.tone(2350, 0.28, 'square', 0.14, 2150), i * 320);
    }
  }

  goal() {
    this.noise(1.4, 0.5, 1100);
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.35, 'triangle', 0.22), i * 110);
    });
  }

  save() {
    this.tone(620, 0.16, 'square', 0.18, 940);
  }

  power() {
    [660, 880, 1320].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.14, 'sine', 0.2), i * 70);
    });
  }

  superShot() {
    this.tone(220, 0.4, 'sawtooth', 0.25, 880);
    this.noise(0.35, 0.3, 2200);
  }
}
