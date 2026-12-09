import { clamp } from "./physics.js";

export class GameAudio {
  muted = false;
  lastImpact = -Infinity;

  enable() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || this.muted) return;
    try {
      if (!this.context) {
        const context = new Audio();
        this.output = context.createGain();
        this.output.connect(context.destination);

        this.context = context;
      }
      if (this.context.state !== "running") this.context.resume().catch(() => {});
    } catch {
      // Gameplay remains available if audio initialization fails.
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (!muted) this.enable();
    if (this.context) {
      this.output.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.02);
    }
  }

  softArcadeClick(strength) {
    const duration = 0.014;
    const context = this.context;
    if (!this.wallNoise) {
      this.wallNoise = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = this.wallNoise.getChannelData(0);
      let seed = 43;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
    }

    const now = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.wallNoise;
    filter.type = "bandpass";
    filter.frequency.value = 1250;
    filter.Q.value = 0.85;
    gain.gain.setValueAtTime(0.06 + strength * 0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(this.output);
    source.start(now);
    source.stop(now + duration);
    this.tone(485 + strength * 115, 270, 0.044, 0.045 + strength * 0.092, 0, "triangle");
  }

  tone(from, to, duration, volume, delay = 0, type = "sine") {
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(this.output);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  hit(speed, kind) {
    if (this.muted || this.context?.state !== "running" || speed < (kind === "powered-bumper" ? 18 : 35)) return;
    const now = this.context.currentTime;
    if (now - this.lastImpact < 0.075) return;
    this.lastImpact = now;
    const strength = clamp(speed / 650, 0, 1);
    const volume = 0.045 + strength * 0.11;
    if (kind === "powered-bumper") {
      this.tone(480, 1280 + strength * 260, 0.12, volume, 0, "triangle");
      this.tone(1320, 760, 0.075, volume * 0.55, 0.025);
    } else if (kind === "bumper") this.tone(460, 875 + strength * 190, 0.12, volume, 0, "triangle");
    else if (kind === "spring") this.tone(280, 540 + strength * 180, 0.1, volume, 0, "triangle");
    else this.softArcadeClick(strength);
  }

  finish(result) {
    if (this.muted || this.context?.state !== "running") return;
    if (result.goal) {
      this.tone(155, 55, 0.22, 0.17, 0, "triangle");
      [523.25, 659.25, 783.99, 1046.5].forEach((note, i) =>
        this.tone(note, note, 0.34, 0.12, 0.06 + i * 0.075));
      if (result.record) this.tone(1567.98, 1567.98, 0.45, 0.13, 0.37);
    } else if (result.trap) {
      this.tone(320, 95, 0.16, 0.16, 0, "triangle");
      this.tone(100, 57, 0.12, 0.08, 0.09);
    } else {
      this.tone(270, 44, 0.31, 0.14);
    }
  }
}
