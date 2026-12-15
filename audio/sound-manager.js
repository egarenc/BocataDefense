/**
 * Gestor de sonido ligero y activable basado en Web Audio API.
 * - No requiere descargar archivos pesados (0 KB) y consume mínimos recursos en móvil.
 * - Soporta activación/desactivación inmediata y ajuste de volumen.
 * - Si se añaden archivos personalizados en theme-manifest.json (sounds.customFiles),
 *   los reproduce automáticamente en lugar del sonido sintetizado.
 */

export class SoundManager {
  constructor({ enabled = true, volume = 0.7, customFiles = {} } = {}) {
    this.enabled = Boolean(enabled);
    this.volume = Math.max(0, Math.min(1, Number(volume) || 0.7));
    this.customFiles = customFiles || {};
    this.audioCtx = null;
    this.customAudioCache = new Map();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, Number(volume) || 0));
  }

  /**
   * Desbloquea el contexto de audio tras el primer toque del usuario (requisito móvil).
   */
  unlock() {
    if (typeof window === 'undefined') {
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  play(effectName) {
    if (!this.enabled || this.volume <= 0) {
      return;
    }

    // Si el usuario ha definido un archivo personalizado para este efecto, lo usamos
    if (this.customFiles[effectName] && typeof Audio !== 'undefined') {
      this.playCustomFile(this.customFiles[effectName]);
      return;
    }

    this.unlock();
    if (!this.audioCtx) {
      return;
    }

    switch (effectName) {
      case 'ui_click':
        this.playTone(540, 680, 0.055, 'sine', 0.16);
        break;
      case 'tower_place':
        this.playTone(260, 520, 0.11, 'triangle', 0.22);
        break;
      case 'tower_upgrade':
        this.playTone(420, 640, 0.08, 'triangle', 0.2);
        this.playTone(640, 880, 0.12, 'triangle', 0.2, 0.07);
        break;
      case 'tower_sell':
        this.playTone(520, 320, 0.11, 'sine', 0.18);
        break;
      case 'shoot_water':
        this.playTone(760, 420, 0.06, 'sine', 0.12);
        break;
      case 'shoot_wind':
        this.playTone(300, 520, 0.09, 'sine', 0.1);
        break;
      case 'shoot_spray':
        this.playTone(210, 140, 0.1, 'sawtooth', 0.08);
        break;
      case 'shoot_crumb':
        this.playTone(170, 95, 0.11, 'square', 0.12);
        break;
      case 'enemy_killed':
        this.playTone(480, 740, 0.08, 'triangle', 0.14);
        break;
      case 'bocata_bitten':
        this.playTone(220, 110, 0.18, 'sawtooth', 0.25);
        break;
      case 'wave_start':
        this.playTone(330, 440, 0.1, 'triangle', 0.2);
        this.playTone(440, 587, 0.15, 'triangle', 0.2, 0.09);
        break;
      case 'victory':
        this.playTone(523, 523, 0.11, 'triangle', 0.22, 0);
        this.playTone(659, 659, 0.11, 'triangle', 0.22, 0.11);
        this.playTone(784, 1046, 0.26, 'triangle', 0.25, 0.22);
        break;
      case 'defeat':
        this.playTone(392, 349, 0.16, 'sawtooth', 0.18, 0);
        this.playTone(349, 261, 0.28, 'sawtooth', 0.2, 0.16);
        break;
      default:
        this.playTone(440, 500, 0.05, 'sine', 0.1);
        break;
    }
  }

  playTone(startFreq, endFreq, duration, waveType, gainPeak, delay = 0) {
    const ctx = this.audioCtx;
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const effectiveGain = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(effectiveGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCustomFile(relativePath) {
    let base = this.customAudioCache.get(relativePath);
    if (!base) {
      base = new Audio(`./${relativePath}`);
      this.customAudioCache.set(relativePath, base);
    }
    const clone = base.cloneNode();
    clone.volume = this.volume;
    clone.play().catch(() => {});
  }
}
