// audio.js — tiny WebAudio sound effects for Sunny Plot. No audio files, no network.
'use strict';

const SoundFX = {
  ctx: null,
  muted: false,

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  // One short oscillator blip.
  blip(freq, dur, type, vol, when) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  // A soft downward sweep, like water pouring.
  pour() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.28);
    gain.gain.setValueAtTime(0.10, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  },

  plant() { this.blip(300, 0.12, 'triangle', 0.14); this.blip(450, 0.10, 'sine', 0.08, 0.06); },
  water() { this.pour(); },
  harvest() { this.blip(523, 0.10, 'sine', 0.13); this.blip(659, 0.10, 'sine', 0.13, 0.08); this.blip(784, 0.16, 'sine', 0.13, 0.16); },
  coin() { this.blip(988, 0.09, 'square', 0.06); this.blip(1319, 0.14, 'square', 0.05, 0.07); },
  weed() { this.blip(220, 0.10, 'sawtooth', 0.06); },
  pest() { this.blip(180, 0.12, 'sawtooth', 0.07); this.blip(140, 0.12, 'sawtooth', 0.06, 0.08); },
  error() { this.blip(140, 0.16, 'square', 0.07); },
  click() { this.blip(700, 0.05, 'sine', 0.07); },
  newDay() { this.blip(392, 0.12, 'sine', 0.10); this.blip(523, 0.12, 'sine', 0.10, 0.10); this.blip(659, 0.20, 'sine', 0.10, 0.20); },
  season() { this.blip(523, 0.14, 'triangle', 0.12); this.blip(659, 0.14, 'triangle', 0.12, 0.12); this.blip(784, 0.14, 'triangle', 0.12, 0.24); this.blip(1047, 0.26, 'triangle', 0.12, 0.36); },
};
