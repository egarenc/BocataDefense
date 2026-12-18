/**
 * Gestor de sonido ligero, expresivo y de alta presencia para Bocata Defense (Web Audio API).
 * - 0 KB de descargas y mínimo consumo en móvil.
 * - Salida normalizada al 100 % con bus maestro + compresor suave (DynamicsCompressorNode)
 *   para que el volumen sea potente, limpio y responda exactamente al volumen físico del dispositivo.
 * - Efectos de sonido cartoon multicapa (marimba de madera, chorro de agua, ráfaga de viento,
 *   aerosol, disparo de cámara flash, mordisco crujiente, fanfarrias y trombón cómico).
 * - Si se añaden archivos propios en theme-manifest.json (sounds.customFiles), se usan automáticamente.
 */

export class SoundManager {
  constructor({ enabled = true, volume = 1, customFiles = {} } = {}) {
    this.enabled = Boolean(enabled);
    // El volumen lo gestiona el dispositivo físico; mantenemos 1.0 como salida plena por defecto
    this.volume = Math.max(0, Math.min(1, Number(volume) > 0 ? Number(volume) : 1));
    this.customFiles = customFiles || {};
    this.audioCtx = null;
    this.masterInput = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.customAudioCache = new Map();
    this.lastPlayedAt = new Map();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume * 1.55 : 0, this.audioCtx.currentTime, 0.015);
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, Number(volume) || 1));
    if (this.masterGain && this.audioCtx && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume * 1.55, this.audioCtx.currentTime, 0.015);
    }
  }

  /**
   * Inicializa y desbloquea el AudioContext + bus maestro con compresor anti-clipping.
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
      this.setupMasterBus();
      this.createNoiseBuffer();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  setupMasterBus() {
    const ctx = this.audioCtx;
    const input = ctx.createGain();
    input.gain.value = 1.0;

    // Compresor/limitador suave: da presencia tipo juego comercial móvil sin distorsionar jamás
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 14;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.14;

    const makeup = ctx.createGain();
    makeup.gain.value = this.enabled ? this.volume * 1.55 : 0;

    input.connect(comp);
    comp.connect(makeup);
    makeup.connect(ctx.destination);

    this.masterInput = input;
    this.masterGain = makeup;
  }

  createNoiseBuffer() {
    const ctx = this.audioCtx;
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  play(effectName) {
    if (!this.enabled || this.volume <= 0) {
      return;
    }

    if (this.customFiles[effectName] && typeof Audio !== 'undefined') {
      this.playCustomFile(this.customFiles[effectName]);
      return;
    }

    this.unlock();
    if (!this.audioCtx || !this.masterInput) {
      return;
    }

    // Evita acumulación excesiva si varias torres disparan exactamente en el mismo milisegundo
    const nowMs = performance.now ? performance.now() : Date.now();
    const minGap = effectName.startsWith('shoot_') ? 48 : effectName === 'enemy_killed' ? 40 : 18;
    const prevMs = this.lastPlayedAt.get(effectName) || 0;
    if (nowMs - prevMs < minGap) {
      return;
    }
    this.lastPlayedAt.set(effectName, nowMs);

    switch (effectName) {
      case 'ui_click':
        this.sfxWoodClick();
        break;
      case 'tower_place':
        this.sfxTowerPlace();
        break;
      case 'tower_upgrade':
        this.sfxTowerUpgrade();
        break;
      case 'tower_sell':
        this.sfxCoinSell();
        break;
      case 'shoot_water':
        this.sfxWaterSquirt();
        break;
      case 'shoot_wind':
        this.sfxWindGust();
        break;
      case 'shoot_spray':
        this.sfxAerosolSpray();
        break;
      case 'shoot_flash':
      case 'shoot_crumb':
        this.sfxCameraFlash();
        break;
      case 'enemy_killed':
        this.sfxEnemyPop();
        break;
      case 'bocata_bitten':
        this.sfxCrunchyBite();
        break;
      case 'wave_start':
        this.sfxWaveStart();
        break;
      case 'wave_cleared':
        this.sfxWaveCleared();
        break;
      case 'victory':
        this.sfxVictoryFanfare();
        break;
      case 'grand_finale':
        this.sfxGrandFinale();
        break;
      case 'paper_wrap':
        this.sfxPaperWrap();
        break;
      case 'defeat':
        this.sfxCartoonDefeat();
        break;
      default:
        this.sfxWoodClick();
        break;
    }
  }

  // ===== Primitivas de síntesis cálida =====

  playTone(startFreq, endFreq, duration, waveType, gainPeak, delay = 0, options = {}) {
    const ctx = this.audioCtx;
    if (!ctx || !this.masterInput) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    let tailNode = osc;

    osc.type = waveType;
    osc.frequency.setValueAtTime(Math.max(30, startFreq), now);
    if (Math.abs(endFreq - startFreq) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    if (options.filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = options.filterType || 'lowpass';
      filter.frequency.setValueAtTime(options.filterFreq, now);
      if (options.filterEndFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, options.filterEndFreq), now + duration);
      }
      filter.Q.value = options.filterQ || 1.2;
      tailNode.connect(filter);
      tailNode = filter;
    }

    if (options.vibratoHz && options.vibratoDepth) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = options.vibratoHz;
      lfoGain.gain.value = options.vibratoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + duration + 0.04);
    }

    const attack = options.attack ?? 0.009;
    const peak = Math.max(0.002, gainPeak);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    tailNode.connect(gain);
    gain.connect(this.masterInput);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playNoise(duration, gainPeak, delay = 0, options = {}) {
    const ctx = this.audioCtx;
    if (!ctx || !this.masterInput || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = options.filterType || 'bandpass';
    filter.frequency.setValueAtTime(options.startFreq || 1600, now);
    if (options.endFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, options.endFreq), now + duration);
    }
    filter.Q.value = options.q || 1.6;

    const gain = ctx.createGain();
    const attack = options.attack ?? 0.006;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.002, gainPeak), now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterInput);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playMarimbaNote(freq, duration, gainPeak, delay = 0) {
    // Tono fundamental redondo + cuarto armónico breve característico de la marimba de madera
    this.playTone(freq, freq * 0.996, duration, 'sine', gainPeak, delay, { attack: 0.005 });
    this.playTone(freq * 4, freq * 3.98, Math.min(0.09, duration * 0.35), 'sine', gainPeak * 0.24, delay, { attack: 0.003 });
    this.playTone(freq * 2, freq * 2, Math.min(0.14, duration * 0.5), 'triangle', gainPeak * 0.2, delay, { attack: 0.004 });
  }

  // ===== Biblioteca de efectos cartoon ricos =====

  sfxWoodClick() {
    // Toque seco y cálido de madera pulida (como tocar un tablón cartoon)
    this.playMarimbaNote(560, 0.065, 0.42, 0);
    this.playNoise(0.024, 0.22, 0, { filterType: 'bandpass', startFreq: 2100, endFreq: 1200, q: 2.2, attack: 0.002 });
  }

  sfxTowerPlace() {
    // Golpecito de madera al plantar la torre + pop alegre de 2 notas
    this.playTone(170, 95, 0.09, 'sine', 0.55, 0, { attack: 0.004 });
    this.playNoise(0.045, 0.26, 0, { filterType: 'lowpass', startFreq: 900, endFreq: 320, q: 1.0 });
    this.playMarimbaNote(440, 0.12, 0.44, 0.03);
    this.playMarimbaNote(659.25, 0.18, 0.48, 0.09);
  }

  sfxTowerUpgrade() {
    // Arpegio mágico ascendente con campanas brillantes
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const d = idx * 0.065;
      this.playMarimbaNote(f, 0.22, 0.42, d);
      this.playTone(f * 2, f * 2.01, 0.14, 'sine', 0.16, d + 0.01);
    });
  }

  sfxCoinSell() {
    // Sonido clásico "ka-ching" de monedas tintineando
    this.playTone(987.77, 987.77, 0.11, 'sine', 0.42, 0, { attack: 0.003 });
    this.playTone(1975.5, 1975.5, 0.08, 'triangle', 0.22, 0, { attack: 0.003 });
    this.playTone(1318.5, 1318.5, 0.28, 'sine', 0.48, 0.075, { attack: 0.003 });
    this.playTone(2637, 2637, 0.22, 'sine', 0.2, 0.075, { attack: 0.003 });
  }

  sfxWaterSquirt() {
    // Chorro líquido con burbuja ascendente + salpicadura fresca
    this.playTone(360, 880, 0.085, 'sine', 0.36, 0, { attack: 0.005 });
    this.playTone(540, 290, 0.065, 'triangle', 0.22, 0.03, { attack: 0.004 });
    this.playNoise(0.095, 0.30, 0, { filterType: 'bandpass', startFreq: 1800, endFreq: 3800, q: 2.0 });
  }

  sfxWindGust() {
    // Ráfaga fresca de aire con barrido resonante y silbido suave
    this.playNoise(0.16, 0.36, 0, { filterType: 'bandpass', startFreq: 550, endFreq: 2100, q: 2.4, attack: 0.018 });
    this.playTone(320, 620, 0.14, 'sine', 0.22, 0.01, { attack: 0.02 });
  }

  sfxAerosolSpray() {
    // "Tsssssh" de bote de spray con ataque rápido de boquilla
    this.playNoise(0.14, 0.38, 0, { filterType: 'highpass', startFreq: 2800, endFreq: 4200, q: 1.4, attack: 0.005 });
    this.playNoise(0.11, 0.24, 0.01, { filterType: 'bandpass', startFreq: 1900, endFreq: 1300, q: 2.6 });
  }

  sfxCameraFlash() {
    // "¡Clic-zzz-flash!" obturador nítido + destello eléctrico luminoso de cámara
    this.playNoise(0.032, 0.42, 0, { filterType: 'bandpass', startFreq: 2600, endFreq: 1200, q: 2.2, attack: 0.002 });
    this.playTone(980, 1760, 0.085, 'sine', 0.34, 0.015, { attack: 0.003 });
    this.playTone(1560, 620, 0.11, 'triangle', 0.28, 0.025, { attack: 0.004 });
    this.playNoise(0.08, 0.24, 0.02, { filterType: 'highpass', startFreq: 3400, endFreq: 5200, q: 1.2 });
  }

  sfxEnemyPop() {
    // "Boing-pop!" simpático al ahuyentar a un enemigo + monedita
    this.playTone(340, 760, 0.09, 'sine', 0.42, 0, { attack: 0.004 });
    this.playTone(1046.5, 1318.5, 0.12, 'triangle', 0.32, 0.055, { attack: 0.004 });
  }

  sfxCrunchyBite() {
    // Mordisco crujiente de pan fresco (doble crac + golpe mandibular + glup)
    this.playNoise(0.075, 0.58, 0, { filterType: 'bandpass', startFreq: 1650, endFreq: 680, q: 1.4, attack: 0.003 });
    this.playNoise(0.09, 0.48, 0.06, { filterType: 'bandpass', startFreq: 2400, endFreq: 950, q: 1.8, attack: 0.004 });
    this.playTone(230, 92, 0.14, 'triangle', 0.54, 0, { attack: 0.005 });
    this.playTone(320, 150, 0.12, 'sawtooth', 0.24, 0.05, { filterFreq: 850, filterEndFreq: 260 });
  }

  sfxWaveStart() {
    // Llamada alegre de excursión (3 notas cálidas de marimba + toque brillante)
    this.playMarimbaNote(392.0, 0.14, 0.48, 0);
    this.playMarimbaNote(493.88, 0.14, 0.50, 0.10);
    this.playMarimbaNote(587.33, 0.26, 0.56, 0.20);
    this.playTone(587.33, 587.33, 0.24, 'triangle', 0.22, 0.20, { filterFreq: 1800 });
  }

  sfxWaveCleared() {
    // Estallido de serpentinas + arpegio alegre tropical
    this.playNoise(0.07, 0.42, 0, { filterType: 'bandpass', startFreq: 1200, endFreq: 3400, q: 1.1, attack: 0.003 });
    this.playTone(260, 520, 0.08, 'sine', 0.42, 0, { attack: 0.004 });
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    chord.forEach((f, idx) => {
      this.playMarimbaNote(f, 0.28, 0.46, 0.05 + idx * 0.065);
    });
  }

  sfxVictoryFanfare() {
    // Fanfarria triunfal estilo película de animación con acordes ricos
    this.playMarimbaNote(523.25, 0.18, 0.50, 0);
    this.playMarimbaNote(659.25, 0.18, 0.50, 0.11);
    this.playMarimbaNote(783.99, 0.20, 0.52, 0.22);
    // Acorde final radiante (Do mayor)
    const finalChord = [523.25, 659.25, 783.99, 1046.5];
    finalChord.forEach((f) => {
      this.playMarimbaNote(f, 0.55, 0.36, 0.34);
      this.playTone(f, f * 1.002, 0.52, 'triangle', 0.18, 0.34, { filterFreq: 2600 });
    });
    this.playTone(1567.98, 2093.0, 0.26, 'sine', 0.24, 0.46);
  }

  sfxPaperWrap() {
    // Crujido suave y nítido de papel encerado doblándose
    this.playNoise(0.11, 0.34, 0, { filterType: 'bandpass', startFreq: 2200, endFreq: 1350, q: 1.4, attack: 0.01 });
    this.playNoise(0.08, 0.22, 0.045, { filterType: 'highpass', startFreq: 3100, endFreq: 2400, q: 1.0, attack: 0.008 });
  }

  sfxGrandFinale() {
    // Gran fanfarria final al completar los 12 días de las 4 excursiones
    const melody = [
      { f: 523.25, d: 0.0, len: 0.16 },
      { f: 659.25, d: 0.11, len: 0.16 },
      { f: 783.99, d: 0.22, len: 0.18 },
      { f: 1046.5, d: 0.34, len: 0.28 },
      { f: 880.0, d: 0.56, len: 0.16 },
      { f: 987.77, d: 0.70, len: 0.18 },
      { f: 1046.5, d: 0.86, len: 0.65 }
    ];
    for (const n of melody) {
      this.playMarimbaNote(n.f, n.len, 0.48, n.d);
      this.playTone(n.f, n.f * 1.003, n.len, 'triangle', 0.2, n.d, { filterFreq: 2600 });
    }
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f) => {
      this.playMarimbaNote(f, 0.72, 0.30, 0.86);
    });
  }

  sfxCartoonDefeat() {
    // Trombón cómico cartoon clásico: "wah - wah - wah - waaaah" con vibrato final
    const steps = [
      { f1: 311.13, f2: 293.66, dur: 0.26, delay: 0.0, vib: 0 },
      { f1: 293.66, f2: 277.18, dur: 0.26, delay: 0.27, vib: 0 },
      { f1: 277.18, f2: 261.63, dur: 0.26, delay: 0.54, vib: 0 },
      { f1: 261.63, f2: 220.0, dur: 0.62, delay: 0.82, vib: 5.8 }
    ];
    for (const s of steps) {
      this.playTone(s.f1, s.f2, s.dur, 'sawtooth', 0.34, s.delay, {
        filterType: 'lowpass',
        filterFreq: 1150,
        filterEndFreq: 480,
        filterQ: 2.2,
        attack: 0.025,
        vibratoHz: s.vib,
        vibratoDepth: s.vib ? 7 : 0
      });
      this.playTone(s.f1 * 0.5, s.f2 * 0.5, s.dur, 'triangle', 0.28, s.delay, {
        attack: 0.025,
        vibratoHz: s.vib,
        vibratoDepth: s.vib ? 3.5 : 0
      });
    }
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
