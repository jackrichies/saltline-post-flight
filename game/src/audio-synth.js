// WebAudio synth: engine drone tied to throttle, ring chime, ballast thunk,
// scrape grind, stall warble, landing thud. Starts on first user gesture.

export class SaltlineAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch follows throttle.
    const oscA = this.ctx.createOscillator(); oscA.type = 'sawtooth'; oscA.frequency.value = 62;
    const oscB = this.ctx.createOscillator(); oscB.type = 'square'; oscB.frequency.value = 93;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = this.ctx.createGain(); gain.gain.value = 0.0;
    oscA.connect(filter); oscB.connect(filter); filter.connect(gain); gain.connect(this.master);
    oscA.start(); oscB.start();
    this.engine = { oscA, oscB, filter, gain };
  }

  setEngine(throttle, speedKt, flying) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    const base = 46 + throttle * 74 + speedKt * 0.12;
    this.engine.oscA.frequency.setTargetAtTime(base, t, 0.08);
    this.engine.oscB.frequency.setTargetAtTime(base * 1.5, t, 0.08);
    this.engine.filter.frequency.setTargetAtTime(300 + throttle * 900, t, 0.1);
    this.engine.gain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.11 : 0.0, t, 0.12);
  }

  tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.25, freq = 800) {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start();
  }

  letterDelivered() { this.tone(880, 0.16, 'sine', 0.24); this.tone(1318, 0.24, 'sine', 0.22, null, 0.09); }
  ballastDropped() { this.tone(180, 0.32, 'sine', 0.3, 64); this.noise(0.18, 0.12, 500); }
  scrape() { this.noise(0.34, 0.3, 2400); this.tone(220, 0.2, 'square', 0.08, 140); }
  stallWarning() { this.tone(660, 0.14, 'square', 0.1); this.tone(660, 0.14, 'square', 0.1, null, 0.18); }
  landed() { this.noise(0.3, 0.28, 300); this.tone(523, 0.2, 'sine', 0.2, null, 0.12); this.tone(784, 0.34, 'sine', 0.2, null, 0.26); }
  crashed() { this.noise(0.7, 0.4, 220); this.tone(140, 0.6, 'sawtooth', 0.16, 48); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
