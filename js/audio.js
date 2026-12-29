export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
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
  }

  _buildNoise() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playPick(isGolden = false) {
    this.unlock();
    if (isGolden) {
      this._tone(587, 0.14, 'triangle', 0.14, 784, 0);
      this._tone(784, 0.16, 'triangle', 0.14, 1046, 0.07);
      this._tone(1174, 0.28, 'sine', 0.14, 1568, 0.15);
      return;
    }
    const base = 360 + Math.random() * 110;
    this._tone(base, 0.09, 'sine', 0.13, base * 1.65);
    this._tone(base * 1.5, 0.06, 'triangle', 0.05, base * 2.1, 0.03);
  }

  playSell() {
    this.unlock();
    [523, 659, 784, 1046].forEach((f, i) => {
      this._tone(f, 0.14, 'triangle', 0.11, f * 1.04, i * 0.055);
    });
  }

  playUpgrade() {
    this.unlock();
    [440, 554, 659, 880].forEach((f, i) => {
      this._tone(f, 0.18, 'sine', 0.12, null, i * 0.07);
    });
  }

  playQuest() {
    this.unlock();
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this._tone(f, 0.22, 'triangle', 0.11, null, i * 0.08);
    });
  }

  playJump() {
    this.unlock();
    this._tone(180, 0.14, 'sine', 0.09, 340);
  }

  playSting() {
    this.unlock();
    this._tone(160, 0.26, 'sawtooth', 0.11, 78);
    this._tone(115, 0.2, 'square', 0.05, 65, 0.04);
  }

  playFull() {
    this.unlock();
    this._tone(300, 0.1, 'triangle', 0.1, 240);
    this._tone(240, 0.14, 'triangle', 0.1, 190, 0.09);
  }

  playStep(sprinting = false) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = performance.now();
    const minGap = sprinting ? 290 : 440;
    if (now - this.lastStep < minGap) return;
    this.lastStep = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320 + Math.random() * 140;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(sprinting ? 0.055 : 0.036, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.1);
  }

  playBirdChirp() {
    if (!this.enabled || !this.ctx) return;
    const f = 1900 + Math.random() * 900;
    this._tone(f, 0.07, 'sine', 0.022, f * 1.25);
    this._tone(f * 1.15, 0.08, 'sine', 0.018, f * 0.9, 0.11);
  }
}
