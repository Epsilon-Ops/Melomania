// Moteur audio : deux « decks » (deux éléments <audio>) pour pouvoir faire un fondu enchaîné.
// Chaîne : deck → gain (fondus) → égaliseur → analyseur (visualisations) → sortie.
// Sans Web Audio, les éléments jouent directement (sans égaliseur ni fondus).
import { createChain } from './Equalizer.js';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.decks = [];
    this.chain = null;
    this.analyser = null;
    this.listeners = {};
  }

  init() {
    if (this.decks.length) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }

    for (let i = 0; i < 2; i++) {
      const el = document.createElement('audio');
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.style.display = 'none';
      document.body.appendChild(el);
      const deck = { el, gain: null };
      if (this.ctx) {
        try {
          const src = this.ctx.createMediaElementSource(el);
          deck.gain = this.ctx.createGain();
          src.connect(deck.gain);
        } catch {
          deck.gain = null;
        }
      }
      this.decks.push(deck);
      this.bind(i, el);
    }

    if (this.ctx) {
      this.chain = createChain(this.ctx);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.decks.forEach((d) => d.gain && d.gain.connect(this.chain.input));
      this.chain.output.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
  }

  bind(i, el) {
    el.addEventListener('timeupdate', () => this.emit('time', i, el.currentTime));
    el.addEventListener('durationchange', () => this.emit('duration', i, el.duration));
    el.addEventListener('play', () => this.emit('play', i));
    el.addEventListener('pause', () => this.emit('pause', i));
    el.addEventListener('ended', () => this.emit('ended', i));
  }

  on(name, fn) {
    (this.listeners[name] ??= new Set()).add(fn);
    return () => this.listeners[name].delete(fn);
  }

  emit(name, i, value) {
    this.listeners[name]?.forEach((fn) => fn(i, value));
  }

  deck(i) {
    return this.decks[i];
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setSrc(i, url) {
    const el = this.decks[i].el;
    el.src = url;
    el.load();
  }

  play(i) {
    this.resume();
    return this.decks[i].el.play().catch(() => {});
  }

  pause(i) {
    this.decks[i].el.pause();
  }

  setGain(i, value) {
    const g = this.decks[i].gain;
    if (!g) return;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(value, t);
  }

  // Fondu linéaire vers `to` pendant `seconds`.
  ramp(i, to, seconds) {
    const g = this.decks[i].gain;
    if (!g || !seconds) return this.setGain(i, to);
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(to, t + seconds);
  }

  setVolume(v) {
    this.decks.forEach((d) => (d.el.volume = v));
  }

  setSpeed(r) {
    this.decks.forEach((d) => (d.el.playbackRate = r));
  }

  setBand(i, db) {
    this.chain?.setBand(i, db);
  }

  setBass(db) {
    this.chain?.setBass(db);
  }

  // Niveaux de fréquences pour les visualisations (null si pas de Web Audio).
  levels(buffer) {
    if (!this.analyser) return null;
    this.analyser.getByteFrequencyData(buffer);
    return buffer;
  }

  get binCount() {
    return this.analyser ? this.analyser.frequencyBinCount : 0;
  }

  get hasWebAudio() {
    return !!this.ctx;
  }
}
