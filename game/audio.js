// audio.js — every sound is synthesized with WebAudio; no audio files.
// A soft wind pad, plucks for casts and bites, a reel ratchet, catch chimes.

export class SkyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startPad();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  startPad() {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    [196, 294, 392].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + i * 0.03;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 3;
      lfo.connect(lfoGain).connect(osc.frequency);
      osc.connect(filter);
      osc.start();
      lfo.start();
    });
    filter.connect(gain).connect(this.master);
    this.padNodes = { gain, filter };
  }

  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.16, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 1200;
    const gain = ctx.createGain();
    gain.gain.value = vol || 0.12;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
  }

  cast() { this.noise(0.35, 0.08, 2400); this.tone(520, 0.3, 'sine', 0.06, 180); }
  splash() { this.noise(0.28, 0.14, 900); this.tone(240, 0.22, 'sine', 0.1, 90); }
  bite() { this.tone(1180, 0.12, 'square', 0.07); this.tone(1560, 0.16, 'square', 0.07, null, 0.09); }
  reelTick() { this.tone(2100 + Math.random() * 500, 0.03, 'square', 0.025); }
  snap() { this.noise(0.18, 0.2, 3200); this.tone(900, 0.3, 'sawtooth', 0.08, 140); }
  escape() { this.tone(420, 0.4, 'sine', 0.1, 150); }
  coin() { this.tone(1320, 0.1, 'sine', 0.1); this.tone(1760, 0.18, 'sine', 0.1, null, 0.07); }
  buy() { this.coin(); this.tone(880, 0.14, 'triangle', 0.1, null, 0.02); }
  thunder() { this.noise(0.9, 0.16, 140); }
  bossRoar() {
    this.tone(82, 1.1, 'sawtooth', 0.18, 55);
    this.tone(124, 1.0, 'square', 0.08, 70, 0.08);
    this.noise(0.8, 0.1, 300);
  }
  catchFanfare(rarity) {
    const base = [523, 587, 659, 784, 1046];
    const notes = rarity >= 3 ? [523, 659, 784, 1046, 1318] : base.slice(0, 3 + Math.min(2, rarity));
    notes.forEach((freq, i) => this.tone(freq, 0.34, 'triangle', 0.14, null, i * 0.09));
    if (rarity >= 2) this.noise(0.5, 0.05, 5200);
  }
}
