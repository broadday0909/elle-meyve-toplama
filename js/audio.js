export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
    this.windGain = null;
    this.windStarted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.lastStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this._buildNoise();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.windStarted && this.noiseBuffer) {
      this._startAmbience();
    }
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(on ? 0.018 : 0.0, this.ctx.currentTime, 0.2);
    }
    if (this.engineGain && this.ctx && !on) {
      this.engineGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.12);
    }
  }

  _buildNoise() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2.0;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  _startAmbience() {
    if (!this.ctx || !this.noiseBuffer) return;
    this.windStarted = true;

    // Gentle orchard evening breeze
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 280;
    filter.Q.value = 0.7;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const g = this.ctx.createGain();
    g.gain.value = this.enabled ? 0.018 : 0.0;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start();
    this.windGain = g;

    // Realistic smooth utility-vehicle engine hum (silent until driving)
    const eng = this.ctx.createOscillator();
    eng.type = 'sawtooth';
    eng.frequency.value = 54;
    const engFilter = this.ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 175;
    const engGain = this.ctx.createGain();
    engGain.gain.value = 0.0;
    eng.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(this.ctx.destination);
    eng.start();
    this.engineOsc = eng;
    this.engineGain = engGain;
  }

  updateEngine(active, speedNorm = 0) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const t = this.ctx.currentTime;
    if (!active || !this.enabled) {
      this.engineGain.gain.setTargetAtTime(0.0, t, 0.15);
      return;
    }
    const targetFreq = 48 + Math.min(1.4, Math.abs(speedNorm)) * 68;
    const targetVol = 0.032 + Math.min(1.0, Math.abs(speedNorm)) * 0.035;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.08);
    this.engineGain.gain.setTargetAtTime(targetVol, t, 0.1);
  }

  _tone(freq, dur, type = 'sine', vol = 0.1, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playPick(batch = 1) {
    this.unlock();
    const base = 310 + Math.min(batch, 20) * 14 + Math.random() * 35;
    this._tone(base, 0.075, 'sine', 0.095, base * 1.45);
    this._tone(base * 1.35, 0.055, 'triangle', 0.04, base * 1.75, 0.02);
  }

  // Deep realistic trunk thump + rustling foliage burst for 1-hit tree harvest!
  playOneHitHarvest() {
    this.unlock();
    this._tone(115, 0.28, 'sine', 0.22, 42);
    this._tone(210, 0.22, 'triangle', 0.14, 95, 0.02);
    if (this.ctx && this.noiseBuffer && this.enabled) {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(950, t);
      f.frequency.exponentialRampToValueAtTime(340, t + 0.45);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      src.connect(f); f.connect(g); g.connect(this.ctx.destination);
      src.start(t); src.stop(t + 0.55);
    }
    [440, 554, 659, 880].forEach((fr, i) => this._tone(fr, 0.2, 'triangle', 0.08, fr * 1.05, 0.08 + i * 0.045));
  }

  playVehicleDoor(entering = true) {
    this.unlock();
    this._tone(entering ? 140 : 185, 0.09, 'triangle', 0.12, entering ? 92 : 110);
    this._tone(entering ? 240 : 150, 0.08, 'sine', 0.08, entering ? 310 : 105, 0.06);
  }

  playSell() {
    this.unlock();
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.13, 'triangle', 0.1, f * 1.03, i * 0.05));
  }

  playBuyGear() {
    this.unlock();
    [330, 440, 554, 659, 880].forEach((f, i) => this._tone(f, 0.17, 'triangle', 0.1, null, i * 0.055));
  }

  playEquip() {
    this.unlock();
    this._tone(220, 0.07, 'triangle', 0.08, 330);
  }

  playUnlockGarden() {
    this.unlock();
    [392, 523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.3, 'triangle', 0.11, f * 1.02, i * 0.085));
  }

  playError() {
    this.unlock();
    this._tone(230, 0.09, 'triangle', 0.08, 175);
    this._tone(175, 0.12, 'triangle', 0.08, 140, 0.08);
  }

  playStep(sprinting = false) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = performance.now();
    if (now - this.lastStep < (sprinting ? 290 : 450)) return;
    this.lastStep = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260 + Math.random() * 110;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(sprinting ? 0.048 : 0.028, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.1);
  }

  playBirdChirp() {
    if (!this.enabled || !this.ctx) return;
    const f = 1900 + Math.random() * 850;
    this._tone(f, 0.06, 'sine', 0.015, f * 1.22);
    this._tone(f * 1.1, 0.075, 'sine', 0.012, f * 0.92, 0.1);
  }

  playCricket() {
    if (!this.enabled || !this.ctx) return;
    const f = 3850 + Math.random() * 480;
    for (let i = 0; i < 4; i++) {
      this._tone(f, 0.032, 'sine', 0.009, f * 1.01, i * 0.055);
    }
  }
}
