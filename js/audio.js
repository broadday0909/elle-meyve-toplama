export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
    this.windGain = null;
    this.windStarted = false;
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
      this.windGain.gain.setTargetAtTime(on ? 0.022 : 0.0, this.ctx.currentTime, 0.2);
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
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.65;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.13;
    lfoGain.gain.value = 125;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const g = this.ctx.createGain();
    g.gain.value = this.enabled ? 0.022 : 0.0;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start();
    this.windGain = g;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playPick(combo = 1, isGolden = false) {
    this.unlock();
    if (isGolden) {
      this._tone(587, 0.14, 'triangle', 0.14, 784, 0);
      this._tone(784, 0.18, 'triangle', 0.14, 1174, 0.07);
      this._tone(1174, 0.3, 'sine', 0.15, 1568, 0.14);
      return;
    }
    const base = 360 + Math.min(combo, 12) * 32 + Math.random() * 40;
    this._tone(base, 0.09, 'sine', 0.13, base * 1.62);
    this._tone(base * 1.48, 0.06, 'triangle', 0.055, base * 2.05, 0.028);
  }

  playTeleport() {
    this.unlock();
    this._tone(260, 0.25, 'sine', 0.11, 780, 0);
    this._tone(520, 0.28, 'triangle', 0.08, 1040, 0.06);
  }

  playBoost() {
    this.unlock();
    [440, 659, 880, 1174].forEach((f, i) => this._tone(f, 0.16, 'sine', 0.1, f * 1.08, i * 0.05));
  }

  playAchievement() {
    this.unlock();
    [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.25, 'triangle', 0.12, null, i * 0.07));
  }

  playQuest() {
    this.unlock();
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.2, 'triangle', 0.11, null, i * 0.075));
  }

  playSell() {
    this.unlock();
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.12, f * 1.04, i * 0.055));
  }

  playBuyGear() {
    this.unlock();
    [330, 440, 554, 659, 880].forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.11, null, i * 0.06));
  }

  playEquip() {
    this.unlock();
    this._tone(240, 0.08, 'triangle', 0.09, 360);
  }

  playUnlockGarden() {
    this.unlock();
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.32, 'triangle', 0.13, f * 1.02, i * 0.09));
  }

  playJump() {
    this.unlock();
    this._tone(180, 0.14, 'sine', 0.09, 330);
  }

  playSting() {
    this.unlock();
    this._tone(160, 0.25, 'sawtooth', 0.11, 75);
    this._tone(112, 0.2, 'square', 0.05, 62, 0.04);
  }

  playError() {
    this.unlock();
    this._tone(260, 0.1, 'triangle', 0.09, 190);
    this._tone(190, 0.14, 'triangle', 0.09, 150, 0.09);
  }

  playStep(sprinting = false) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = performance.now();
    if (now - this.lastStep < (sprinting ? 275 : 430)) return;
    this.lastStep = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300 + Math.random() * 140;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(sprinting ? 0.05 : 0.032, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.1);
  }

  playBirdChirp() {
    if (!this.enabled || !this.ctx) return;
    const f = 1850 + Math.random() * 950;
    this._tone(f, 0.065, 'sine', 0.018, f * 1.25);
    this._tone(f * 1.12, 0.08, 'sine', 0.014, f * 0.92, 0.11);
  }

  // Warm sunset / dusk evening cricket trill!
  playCricket() {
    if (!this.enabled || !this.ctx) return;
    const f = 3700 + Math.random() * 550;
    for (let i = 0; i < 4; i++) {
      this._tone(f, 0.035, 'sine', 0.011, f * 1.01, i * 0.055);
    }
  }
}
