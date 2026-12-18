/**
 * Animaciones cinematográficas en primer plano del Bocata 3D:
 * 1. Victoria de oleada / día (`wave_victory`):
 *    - El bocata sale de su soporte y vuela hacia el primer plano con halo solar giratorio.
 *    - Caen serpentinas onduladas de colores y confeti por toda la pantalla.
 *    - Aparece un cartel estilo cartoon: "¡Bien hecho, hora del bocata!".
 * 2. Derrota de oleada (`defeat_bites`):
 *    - El bocata pasa a primer plano temblando ligeramente.
 *    - Desaparece bocado a bocado (5 mordiscos curvos reales con migas volando y "¡ÑAM!")
 *      mientras se difumina hasta desaparecer por completo antes de mostrar el resultado.
 */

const STREAMER_COLORS = ['#fb7185', '#fde047', '#38bdf8', '#4ade80', '#f97316', '#c084fc', '#fffbeb'];
const CRUMB_COLORS = ['#fcd38d', '#e6993e', '#ad5d18', '#4ade80', '#fb7185', '#fde047'];

// Secuencia de 5 mordiscos repartidos con calma a lo largo de los 10 segundos de derrota
const BITE_SEQUENCE = [
  { time: 1.5, x: 0.34, y: -0.06, r: 0.25, label: '¡ÑAM!' },
  { time: 3.1, x: -0.32, y: -0.10, r: 0.27, label: '¡CRUNCH!' },
  { time: 4.7, x: 0.16, y: 0.18, r: 0.29, label: '¡ÑAM!' },
  { time: 6.3, x: -0.14, y: 0.08, r: 0.33, label: '¡GLUP!' },
  { time: 7.9, x: 0.0, y: 0.0, r: 0.56, label: '¡ADIÓS!' }
];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp(t, 0, 1) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

function easeInOutCubic(t) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export class BocataCinematic {
  constructor(themeManifest, spriteLoader) {
    this.theme = themeManifest;
    this.sprites = spriteLoader;
    this.state = null;
    this.biteCanvas = null;
    this.biteCtx = null;
  }

  isActive() {
    return Boolean(this.state);
  }

  hidesGoalBocata() {
    return Boolean(this.state);
  }

  cancel() {
    this.state = null;
  }

  /**
   * Sale inmediatamente de cualquier animación activa cuando el jugador toca la pantalla.
   * Incluye un breve margen de 0,25 s para evitar cierres accidentales en el mismo instante
   * en que muere el último enemigo.
   */
  dismissNow() {
    if (!this.state) return false;
    if (this.state.elapsed < 0.25) {
      return true; // Consumimos el toque igualmente sin pulsar botones debajo
    }
    const doneCb = !this.state.completed ? this.state.onComplete : null;
    this.state.completed = true;
    this.state = null;
    if (typeof doneCb === 'function') {
      doneCb();
    }
    return true;
  }

  startWaveVictory({
    startPos,
    width,
    height,
    bounds = null,
    waveNumber = 1,
    bonusCoins = 0,
    isFinalVictory = false,
    onComplete = null
  }) {
    const viewBounds = bounds || { minX: 0, minY: 0, maxX: width, maxY: height, width, height };
    const streamers = [];
    for (let i = 0; i < 44; i += 1) {
      const fromTop = i < 30;
      streamers.push({
        x: fromTop ? viewBounds.minX + Math.random() * viewBounds.width : width * 0.5 + (Math.random() - 0.5) * 90,
        y: fromTop ? viewBounds.minY - 18 - Math.random() * 140 : height * 0.42 + (Math.random() - 0.5) * 40,
        vx: fromTop ? (Math.random() - 0.5) * 32 : (Math.random() - 0.5) * 180,
        vy: fromTop ? 82 + Math.random() * 95 : -90 - Math.random() * 130,
        gravity: fromTop ? 16 : 210,
        phase: Math.random() * Math.PI * 2,
        freq: 4 + Math.random() * 5,
        amp: 6 + Math.random() * 9,
        len: 16 + Math.random() * 18,
        thickness: 2.8 + Math.random() * 2.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 7,
        isCurly: i % 3 !== 0,
        color: STREAMER_COLORS[i % STREAMER_COLORS.length]
      });
    }

    this.state = {
      mode: 'wave_victory',
      elapsed: 0,
      duration: 10.0,
      startPos: { x: startPos.x, y: startPos.y },
      targetPos: { x: width * 0.5, y: height * 0.43 },
      width,
      height,
      bounds: viewBounds,
      waveNumber,
      bonusCoins,
      isFinalVictory,
      streamers,
      onComplete,
      completed: false
    };
  }

  upgradeToFinalVictory({ onComplete = null } = {}) {
    if (this.state && this.state.mode === 'wave_victory') {
      this.state.isFinalVictory = true;
      this.state.duration = 10.0;
      this.state.onComplete = onComplete;
      return true;
    }
    return false;
  }

  startGrandFinale({ startPos, width, height, bounds = null, onWrapSound = null, onSealSound = null, onComplete = null }) {
    const viewBounds = bounds || { minX: 0, minY: 0, maxX: width, maxY: height, width, height };
    const streamers = [];
    for (let i = 0; i < 56; i += 1) {
      const fromTop = i < 36;
      streamers.push({
        x: fromTop ? viewBounds.minX + Math.random() * viewBounds.width : width * 0.5 + (Math.random() - 0.5) * 110,
        y: fromTop ? viewBounds.minY - 20 - Math.random() * 180 : height * 0.38 + (Math.random() - 0.5) * 50,
        vx: fromTop ? (Math.random() - 0.5) * 34 : (Math.random() - 0.5) * 195,
        vy: fromTop ? 74 + Math.random() * 88 : -105 - Math.random() * 135,
        gravity: fromTop ? 14 : 195,
        phase: Math.random() * Math.PI * 2,
        freq: 3.8 + Math.random() * 5,
        amp: 6 + Math.random() * 9,
        len: 17 + Math.random() * 18,
        thickness: 2.8 + Math.random() * 2.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6.5,
        isCurly: i % 3 !== 0,
        color: STREAMER_COLORS[i % STREAMER_COLORS.length]
      });
    }

    const sparkles = [];
    for (let i = 0; i < 16; i += 1) {
      const ang = (i * Math.PI * 2) / 16;
      sparkles.push({
        angle: ang,
        dist: 76 + (i % 3) * 24,
        phase: i * 0.65,
        size: 4 + (i % 3) * 2.2
      });
    }

    this.state = {
      mode: 'grand_finale',
      elapsed: 0,
      duration: 10.0,
      startPos: { x: startPos.x, y: startPos.y },
      targetPos: { x: width * 0.5, y: height * 0.38 },
      width,
      height,
      bounds: viewBounds,
      streamers,
      sparkles,
      wrapFoldsSounded: 0,
      sealSounded: false,
      onWrapSound,
      onSealSound,
      onComplete,
      completed: false
    };
  }

  startDefeatBites({ startPos, width, height, bounds = null, onBiteSound = null, onComplete = null }) {
    const viewBounds = bounds || { minX: 0, minY: 0, maxX: width, maxY: height, width, height };
    this.state = {
      mode: 'defeat_bites',
      elapsed: 0,
      duration: 10.0,
      startPos: { x: startPos.x, y: startPos.y },
      targetPos: { x: width * 0.5, y: height * 0.42 },
      width,
      height,
      bounds: viewBounds,
      bitesTaken: 0,
      shakeTimer: 0,
      crumbs: [],
      pops: [],
      onBiteSound,
      onComplete,
      completed: false
    };
    this.prepareBiteCanvas();
  }

  prepareBiteCanvas() {
    if (typeof document === 'undefined') return;
    if (!this.biteCanvas) {
      this.biteCanvas = document.createElement('canvas');
      this.biteCanvas.width = 240;
      this.biteCanvas.height = 220;
      this.biteCtx = this.biteCanvas.getContext('2d');
    }
    this.redrawBittenBocata(0);
  }

  redrawBittenBocata(bitesCount) {
    if (!this.biteCtx) return;
    const bctx = this.biteCtx;
    const cw = this.biteCanvas.width;
    const ch = this.biteCanvas.height;
    bctx.clearRect(0, 0, cw, ch);

    const sprite = this.sprites?.get(this.theme?.bocata?.spritePath);
    bctx.save();
    bctx.globalCompositeOperation = 'source-over';
    if (sprite) {
      bctx.drawImage(sprite, 16, 16, cw - 32, ch - 32);
    } else {
      const grad = bctx.createRadialGradient(cw * 0.4, ch * 0.35, 10, cw * 0.5, ch * 0.5, 90);
      grad.addColorStop(0, '#fcd38d');
      grad.addColorStop(0.6, '#e6993e');
      grad.addColorStop(1, '#ad5d18');
      bctx.fillStyle = grad;
      bctx.beginPath();
      bctx.roundRect(30, 56, cw - 60, ch - 112, 42);
      bctx.fill();
    }

    // Recorta cada mordisco real en forma de arco dentado sobre el bocata
    bctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < bitesCount && i < BITE_SEQUENCE.length; i += 1) {
      const b = BITE_SEQUENCE[i];
      const bx = cw * (0.5 + b.x);
      const by = ch * (0.5 + b.y);
      const br = cw * b.r;

      // Arco principal del bocado + 3 muescas festoneadas tipo dientes cartoon
      bctx.beginPath();
      bctx.arc(bx, by, br * 0.78, 0, Math.PI * 2);
      bctx.fill();
      for (let t = -1; t <= 1; t += 1) {
        const ang = Math.atan2(-b.y, -b.x) + t * 0.55;
        bctx.beginPath();
        bctx.arc(bx + Math.cos(ang) * br * 0.42, by + Math.sin(ang) * br * 0.42, br * 0.48, 0, Math.PI * 2);
        bctx.fill();
      }
    }
    bctx.restore();
  }

  update(dtSeconds) {
    if (!this.state) return;
    const dt = Math.min(Math.max(dtSeconds, 0), 0.06);
    const s = this.state;
    s.elapsed += dt;

    if (s.mode === 'wave_victory' || s.mode === 'grand_finale') {
      const b = s.bounds || { minX: 0, minY: 0, maxY: s.height, width: s.width };
      for (const p of s.streamers) {
        p.vy += p.gravity * dt;
        p.x += (p.vx + Math.sin(s.elapsed * p.freq + p.phase) * 24) * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.y > b.maxY + 36) {
          p.y = b.minY - 24;
          p.x = b.minX + Math.random() * b.width;
          p.vy = 74 + Math.random() * 86;
        }
      }

      if (s.mode === 'grand_finale') {
        // Sonido suave de papel doblándose en los 3 pliegues principales y destello final al sellar el lazo
        const foldMarks = [2.0, 3.2, 4.4];
        while (s.wrapFoldsSounded < foldMarks.length && s.elapsed >= foldMarks[s.wrapFoldsSounded]) {
          s.wrapFoldsSounded += 1;
          if (typeof s.onWrapSound === 'function') {
            s.onWrapSound(s.wrapFoldsSounded);
          }
        }
        if (!s.sealSounded && s.elapsed >= 5.5) {
          s.sealSounded = true;
          if (typeof s.onSealSound === 'function') {
            s.onSealSound();
          }
        }
      }
    } else if (s.mode === 'defeat_bites') {
      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
      }

      // Dispara cada bocado según su marca de tiempo
      while (s.bitesTaken < BITE_SEQUENCE.length && s.elapsed >= BITE_SEQUENCE[s.bitesTaken].time) {
        const bite = BITE_SEQUENCE[s.bitesTaken];
        s.bitesTaken += 1;
        s.shakeTimer = 0.22;
        this.redrawBittenBocata(s.bitesTaken);
        if (typeof s.onBiteSound === 'function') {
          s.onBiteSound(s.bitesTaken);
        }

        // Migas de pan y trocitos saltando desde el bocado
        const originX = s.targetPos.x + bite.x * 165;
        const originY = s.targetPos.y + bite.y * 145;
        for (let k = 0; k < 14; k += 1) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 48 + Math.random() * 115;
          s.crumbs.push({
            x: originX + (Math.random() - 0.5) * 18,
            y: originY + (Math.random() - 0.5) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 55,
            r: 2.2 + Math.random() * 3.8,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.45,
            color: CRUMB_COLORS[k % CRUMB_COLORS.length]
          });
        }

        // Etiqueta cómica flotante ("¡ÑAM!", "¡CRUNCH!", ...)
        s.pops.push({
          x: originX,
          y: originY - 12,
          text: bite.label,
          life: 0,
          maxLife: 1.15
        });
      }

      for (let i = s.crumbs.length - 1; i >= 0; i -= 1) {
        const c = s.crumbs[i];
        c.life += dt;
        c.vy += 260 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.life >= c.maxLife) s.crumbs.splice(i, 1);
      }

      for (let i = s.pops.length - 1; i >= 0; i -= 1) {
        const pop = s.pops[i];
        pop.life += dt;
        pop.y -= 34 * dt;
        if (pop.life >= pop.maxLife) s.pops.splice(i, 1);
      }
    }

    if (s.elapsed >= s.duration && !s.completed) {
      s.completed = true;
      const doneCb = s.onComplete;
      this.state = null;
      if (typeof doneCb === 'function') {
        doneCb();
      }
    }
  }

  draw(ctx) {
    if (!this.state) return;
    if (this.state.mode === 'wave_victory') {
      this.drawWaveVictory(ctx, this.state);
    } else if (this.state.mode === 'grand_finale') {
      this.drawGrandFinale(ctx, this.state);
    } else if (this.state.mode === 'defeat_bites') {
      this.drawDefeatBites(ctx, this.state);
    }
  }

  drawWaveVictory(ctx, s) {
    const t = s.elapsed;
    const enterT = clamp(t / 0.48, 0, 1);
    const exitT = !s.isFinalVictory ? clamp((t - (s.duration - 0.48)) / 0.48, 0, 1) : 0;
    const presence = enterT * (1 - exitT);

    // Posición y escala del bocata desde la meta hacia primer plano (y vuelta en oleadas intermedias)
    let moveProgress = easeOutBack(enterT);
    if (exitT > 0) {
      moveProgress = 1 - easeInOutCubic(exitT);
    }
    const bx = lerp(s.startPos.x, s.targetPos.x, moveProgress);
    const by = lerp(s.startPos.y, s.targetPos.y, moveProgress) + Math.sin(t * 5.2) * 4 * presence;
    const scale = lerp(1.0, 2.65, clamp(moveProgress, 0, 1.12));

    ctx.save();

    // Suave viñeta cálida cubriendo toda la pantalla 1:1 visible
    const b = s.bounds || { minX: 0, minY: 0, width: s.width, height: s.height };
    ctx.fillStyle = `rgba(14, 24, 38, ${0.34 * presence})`;
    ctx.fillRect(b.minX - 2, b.minY - 2, b.width + 4, b.height + 4);

    // Rayos de sol dorados giratorios detrás del bocata
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(t * 0.55);
    const haloR = 128 * presence;
    if (haloR > 4) {
      const sunG = ctx.createRadialGradient(0, 0, 10, 0, 0, haloR);
      sunG.addColorStop(0, `rgba(255, 251, 224, ${0.85 * presence})`);
      sunG.addColorStop(0.45, `rgba(253, 224, 71, ${0.42 * presence})`);
      sunG.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 10 haces solares suaves
      ctx.fillStyle = `rgba(254, 243, 199, ${0.22 * presence})`;
      for (let i = 0; i < 10; i += 1) {
        ctx.rotate((Math.PI * 2) / 10);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, -haloR * 1.1);
        ctx.lineTo(10, -haloR * 1.1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Serpentinas onduladas y confeti cayendo por toda la pantalla
    ctx.save();
    ctx.globalAlpha = clamp(presence * 1.15, 0, 1);
    for (const p of s.streamers) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.isCurly) {
        // Serpentina rizada ondulante
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const segs = 6;
        for (let k = 0; k <= segs; k += 1) {
          const frac = k / segs;
          const rx = (frac - 0.5) * p.len;
          const ry = Math.sin(frac * Math.PI * 2.4 + t * p.freq + p.phase) * (p.amp * 0.42);
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      } else {
        // Confeti redondeado brillante
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-5, -3, 10, 6, 3);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // Bocata 3D protagonista en primer plano
    const sprite = this.sprites?.get(this.theme?.bocata?.spritePath);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(t * 4.2) * 0.06 * presence);
    const w = 66 * scale;
    const h = 58 * scale;
    ctx.shadowColor = 'rgba(68, 28, 6, 0.48)';
    ctx.shadowBlur = 18 * presence;
    ctx.shadowOffsetY = 10 * presence;
    if (sprite) {
      ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(-w * 0.42, -h * 0.35, w * 0.84, h * 0.7, 16);
      ctx.fill();
    }
    ctx.restore();

    // Cartel cartoon "¡Bien hecho, hora del bocata!"
    const bannerIn = easeOutBack(clamp((t - 0.24) / 0.36, 0, 1));
    const bannerScale = bannerIn * (1 - exitT);
    if (bannerScale > 0.04) {
      const subText = s.isFinalVictory
        ? '¡Has defendido tu bocata con éxito!'
        : `Oleada ${s.waveNumber} superada${s.bonusCoins > 0 ? ` · +${s.bonusCoins} monedas` : ''}`;
      this.drawCartoonBanner(
        ctx,
        s.width * 0.5,
        s.height * 0.67,
        bannerScale,
        '¡Bien hecho, hora del bocata!',
        subText,
        { top: '#ffd275', mid: '#f59e0b', bot: '#b45309', shadow: '#5c2404', pillBg: '#78350f' }
      );
    }

    ctx.restore();
  }

  drawDefeatBites(ctx, s) {
    const t = s.elapsed;
    const enterT = clamp(t / 0.5, 0, 1);
    const moveProgress = easeOutBack(enterT);

    // Temblor nervioso antes de cada bocado + sacudida cómica al recibir un mordisco
    const worryJitter = s.bitesTaken < 5 ? Math.sin(t * 28) * 1.4 * enterT : 0;
    const biteShake = s.shakeTimer > 0 ? Math.sin(t * 75) * (s.shakeTimer * 36) : 0;
    const bx = lerp(s.startPos.x, s.targetPos.x, moveProgress) + worryJitter + biteShake;
    const by = lerp(s.startPos.y, s.targetPos.y, moveProgress) + (s.shakeTimer > 0 ? -s.shakeTimer * 18 : 0);
    const scale = lerp(1.0, 2.55, clamp(moveProgress, 0, 1.08));

    // Difuminado progresivo bocado a bocado hasta desaparecer del todo tras el 5.º bocado
    let bocataAlpha = 1;
    if (s.bitesTaken >= 5) {
      const fadeProgress = clamp((t - BITE_SEQUENCE[4].time) / 1.5, 0, 1);
      bocataAlpha = 1 - fadeProgress;
    } else if (s.bitesTaken >= 3) {
      bocataAlpha = lerp(1, 0.72, (s.bitesTaken - 2) / 3);
    }

    ctx.save();

    // Fondo suavemente oscurecido dramático en todo el viewport visible
    const b = s.bounds || { minX: 0, minY: 0, width: s.width, height: s.height };
    const bgFade = clamp(t / 0.35, 0, 1) * (1 - clamp((t - (s.duration - 0.35)) / 0.35, 0, 1));
    ctx.fillStyle = `rgba(22, 14, 28, ${0.46 * bgFade})`;
    ctx.fillRect(b.minX - 2, b.minY - 2, b.width + 4, b.height + 4);

    // Bocata en primer plano siendo mordido y difuminándose
    if (bocataAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = bocataAlpha;
      ctx.translate(bx, by);
      const tilt = s.shakeTimer > 0 ? Math.sin(t * 50) * 0.14 : Math.sin(t * 3.5) * 0.03;
      ctx.rotate(tilt);
      const w = 68 * scale;
      const h = 62 * scale;
      ctx.shadowColor = 'rgba(20, 10, 18, 0.5)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 8;
      if (this.biteCanvas) {
        ctx.drawImage(this.biteCanvas, -w / 2, -h / 2, w, h);
      }
      ctx.restore();
    }

    // Migas saltando en cada bocado
    for (const c of s.crumbs) {
      const a = 1 - clamp(c.life / c.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Globos cómicos "¡ÑAM!" / "¡CRUNCH!"
    for (const pop of s.pops) {
      const p = clamp(pop.life / pop.maxLife, 0, 1);
      const sc = easeOutBack(clamp(pop.life / 0.16, 0, 1));
      ctx.save();
      ctx.globalAlpha = 1 - clamp((p - 0.55) / 0.45, 0, 1);
      ctx.translate(pop.x, pop.y);
      ctx.scale(sc, sc);
      ctx.font = '700 18px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#5c1424';
      ctx.fillText(pop.text, 0, 2.5);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    // Cartel cartoon de derrota
    const bannerIn = easeOutBack(clamp((t - 0.55) / 0.35, 0, 1));
    const bannerOut = 1 - clamp((t - (s.duration - 0.3)) / 0.3, 0, 1);
    const bannerScale = bannerIn * bannerOut;
    if (bannerScale > 0.04) {
      this.drawCartoonBanner(
        ctx,
        s.width * 0.5,
        s.height * 0.67,
        bannerScale,
        '¡Se comieron el bocata!',
        'Bocado a bocado... ¡vuelve a intentarlo!',
        { top: '#fda4af', mid: '#e11d48', bot: '#9f1239', shadow: '#4c0519', pillBg: '#881337' }
      );
    }

    ctx.restore();
  }

  drawCartoonBanner(ctx, cx, cy, scale, title, subtitle, colors) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const bw = 312;
    const bh = 74;

    // Sombra 3D gruesa del tablón
    ctx.fillStyle = colors.shadow;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2 + 6, bw, bh, 22);
    ctx.fill();

    // Cuerpo del cartel con degradado 3D cálido
    const g = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
    g.addColorStop(0, colors.top);
    g.addColorStop(0.55, colors.mid);
    g.addColorStop(1, colors.bot);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 22);
    ctx.fill();

    // Brillo superior suave estilo Pixar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2 + 12, -bh / 2 + 6, bw - 24, 16, 10);
    ctx.fill();

    // Título principal
    ctx.font = '700 18px Fredoka, "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colors.shadow;
    ctx.fillText(title, 0, -9);
    ctx.fillStyle = '#fffef5';
    ctx.fillText(title, 0, -11.5);

    // Píldora inferior con subtítulo
    ctx.fillStyle = colors.pillBg;
    ctx.beginPath();
    ctx.roundRect(-124, 8, 248, 22, 11);
    ctx.fill();

    ctx.font = '600 11.5px Fredoka, "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(subtitle, 0, 19.5);

    ctx.restore();
  }

  drawGrandFinale(ctx, s) {
    const t = s.elapsed;
    const enterT = clamp(t / 0.55, 0, 1);
    const moveProgress = easeOutBack(enterT);
    const bx = lerp(s.startPos.x, s.targetPos.x, moveProgress);
    const by = lerp(s.startPos.y, s.targetPos.y, moveProgress) + Math.sin(t * 3.8) * 3.5 * enterT;
    const scale = lerp(1.0, 2.55, clamp(moveProgress, 0, 1.1));

    // Progreso pausado y cinematográfico de las 4 fases de envuelto en papel (duración total 10 s)
    const paperOpen = easeOutBack(clamp((t - 0.85) / 0.95, 0, 1));
    const foldLeft = easeInOutCubic(clamp((t - 2.0) / 0.95, 0, 1));
    const foldRight = easeInOutCubic(clamp((t - 3.2) / 0.95, 0, 1));
    const foldTopBot = easeInOutCubic(clamp((t - 4.4) / 0.95, 0, 1));
    const sealPop = easeOutBack(clamp((t - 5.5) / 0.65, 0, 1));

    ctx.save();

    // Fondo cálido festivo cubriendo toda la pantalla visible
    const b = s.bounds || { minX: 0, minY: 0, width: s.width, height: s.height };
    ctx.fillStyle = `rgba(12, 22, 38, ${0.44 * enterT})`;
    ctx.fillRect(b.minX - 2, b.minY - 2, b.width + 4, b.height + 4);

    // Gran halo solar giratorio dorado de 12 haces
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(t * 0.45);
    const haloR = 148 * enterT;
    if (haloR > 4) {
      const sunG = ctx.createRadialGradient(0, 0, 14, 0, 0, haloR);
      sunG.addColorStop(0, `rgba(255, 253, 232, ${0.9 * enterT})`);
      sunG.addColorStop(0.42, `rgba(253, 224, 71, ${0.46 * enterT})`);
      sunG.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(254, 243, 199, ${0.24 * enterT})`;
      for (let i = 0; i < 12; i += 1) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, -haloR * 1.15);
        ctx.lineTo(10, -haloR * 1.15);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Serpentinas y confeti cayendo alegremente
    ctx.save();
    ctx.globalAlpha = clamp(enterT * 1.15, 0, 1);
    for (const p of s.streamers) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.isCurly) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k <= 6; k += 1) {
          const frac = k / 6;
          const rx = (frac - 0.5) * p.len;
          const ry = Math.sin(frac * Math.PI * 2.4 + t * p.freq + p.phase) * (p.amp * 0.42);
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-5, -3, 10, 6, 3);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // Bocata 3D + papel envolviéndose paso a paso en primer plano
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(t * 2.8) * 0.04 * enterT);

    // 1. Papel desplegado detrás del bocata (papel kraft/deli con borde plateado)
    if (paperOpen > 0.02) {
      ctx.save();
      const ps = clamp(paperOpen, 0, 1.06);
      const shrinkOnWrap = 1 - foldTopBot * 0.16;
      ctx.scale(ps * shrinkOnWrap, ps * shrinkOnWrap);
      ctx.shadowColor = 'rgba(30, 18, 8, 0.42)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 10;

      // Rombo / hoja cuadrada abierta de papel encerado + brillo aluminio
      ctx.beginPath();
      ctx.moveTo(0, -108);
      ctx.quadraticCurveTo(72, -62, 118, 0);
      ctx.quadraticCurveTo(72, 62, 0, 108);
      ctx.quadraticCurveTo(-72, 62, -118, 0);
      ctx.quadraticCurveTo(-72, -62, 0, -108);
      ctx.closePath();

      const sheetG = ctx.createLinearGradient(-110, -90, 110, 90);
      sheetG.addColorStop(0, '#fffdf5');
      sheetG.addColorStop(0.55, '#f5ead2');
      sheetG.addColorStop(1, '#d8c5a0');
      ctx.fillStyle = sheetG;
      ctx.fill();

      // Cuadros suaves de papel de bocatería dentro del pliego
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(216, 68, 72, 0.16)';
      ctx.lineWidth = 10;
      for (let d = -160; d <= 160; d += 28) {
        ctx.beginPath();
        ctx.moveTo(d - 120, -120);
        ctx.lineTo(d + 120, 120);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(d + 120, -120);
        ctx.lineTo(d - 120, 120);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    // 2. Bocata 3D protagonista (se oculta suavemente cuando el envoltorio termina de cerrarse)
    const sprite = this.sprites?.get(this.theme?.bocata?.spritePath);
    const w = 66 * scale;
    const h = 58 * scale;
    ctx.save();
    ctx.globalAlpha = 1 - foldTopBot * 0.45;
    ctx.shadowColor = 'rgba(68, 28, 6, 0.45)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 9;
    if (sprite) {
      ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(-w * 0.42, -h * 0.35, w * 0.84, h * 0.7, 16);
      ctx.fill();
    }
    ctx.restore();

    // 3. Solapa izquierda doblándose sobre el bocata
    if (foldLeft > 0.01) {
      ctx.save();
      const tipX = lerp(-114, 24, foldLeft);
      const flapG = ctx.createLinearGradient(-105, -20, tipX, 20);
      flapG.addColorStop(0, '#e5d4b2');
      flapG.addColorStop(0.55, '#fffaf0');
      flapG.addColorStop(1, '#d9e3ef');
      ctx.fillStyle = flapG;
      ctx.shadowColor = 'rgba(42, 24, 10, 0.30)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 4;
      ctx.beginPath();
      ctx.moveTo(-88, -48);
      ctx.quadraticCurveTo(tipX * 0.55 - 24, -62, tipX, -4);
      ctx.quadraticCurveTo(tipX * 0.55 - 24, 62, -88, 48);
      ctx.quadraticCurveTo(-102, 0, -88, -48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4. Solapa derecha doblándose encima
    if (foldRight > 0.01) {
      ctx.save();
      const tipX = lerp(114, -22, foldRight);
      const flapG = ctx.createLinearGradient(105, -20, tipX, 20);
      flapG.addColorStop(0, '#d8c39b');
      flapG.addColorStop(0.5, '#fffdf5');
      flapG.addColorStop(1, '#e2eaf4');
      ctx.fillStyle = flapG;
      ctx.shadowColor = 'rgba(42, 24, 10, 0.32)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = -4;
      ctx.beginPath();
      ctx.moveTo(88, -48);
      ctx.quadraticCurveTo(tipX * 0.55 + 24, -62, tipX, 4);
      ctx.quadraticCurveTo(tipX * 0.55 + 24, 62, 88, 48);
      ctx.quadraticCurveTo(102, 0, 88, -48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Cierre superior e inferior formando el paquete de bocata envuelto con dobleces
    if (foldTopBot > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(foldTopBot * 1.15, 0, 1);
      const packW = 166;
      const packH = 98;
      const packG = ctx.createLinearGradient(0, -packH / 2, 0, packH / 2);
      packG.addColorStop(0, '#fffef7');
      packG.addColorStop(0.45, '#f8eed9');
      packG.addColorStop(1, '#d8c4a0');
      ctx.shadowColor = 'rgba(42, 22, 8, 0.36)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = packG;
      ctx.beginPath();
      ctx.roundRect(-packW / 2, -packH / 2, packW, packH, 28);
      ctx.fill();

      // Líneas diagonales suaves de los pliegues del envoltorio
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(214, 68, 74, 0.20)';
      ctx.lineWidth = 8;
      for (let d = -120; d <= 120; d += 26) {
        ctx.beginPath();
        ctx.moveTo(d - 70, -60);
        ctx.lineTo(d + 70, 60);
        ctx.stroke();
      }
      // Doblez central cruzado en V + reflejo plateado sutil
      ctx.strokeStyle = 'rgba(138, 96, 48, 0.36)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-packW / 2 + 12, -packH / 2 + 8);
      ctx.lineTo(0, 4);
      ctx.lineTo(packW / 2 - 12, -packH / 2 + 8);
      ctx.moveTo(-packW / 2 + 12, packH / 2 - 8);
      ctx.lineTo(0, -2);
      ctx.lineTo(packW / 2 - 12, packH / 2 - 8);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // 6. Cordelito rojo y sello dorado festivo "¡BOCATA A SALVO!" al cerrarse
    if (sealPop > 0.02) {
      ctx.save();
      ctx.scale(sealPop, sealPop);

      // Cinta roja envolviendo el paquete
      const ribG = ctx.createLinearGradient(0, -52, 0, 52);
      ribG.addColorStop(0, '#fb7185');
      ribG.addColorStop(0.5, '#e11d48');
      ribG.addColorStop(1, '#9f1239');
      ctx.fillStyle = ribG;
      ctx.beginPath();
      ctx.roundRect(-10, -50, 20, 100, 6);
      ctx.fill();

      // Sello dorado central brillante con estrella
      ctx.shadowColor = 'rgba(92, 34, 4, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const sealG = ctx.createRadialGradient(-6, -6, 3, 0, 0, 26);
      sealG.addColorStop(0, '#fffef2');
      sealG.addColorStop(0.45, '#fde047');
      sealG.addColorStop(1, '#d97706');
      ctx.fillStyle = sealG;
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.fill();

      // Estrellita dibujada en el sello
      ctx.fillStyle = '#fffbeb';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? 12 : 5.5;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Estrellitas titilando alrededor del paquete envuelto
      for (const sp of s.sparkles) {
        const pulse = 0.4 + Math.max(0, Math.sin(t * 5.2 + sp.phase)) * 0.6;
        const sx = Math.cos(sp.angle + t * 0.25) * sp.dist;
        const sy = Math.sin(sp.angle + t * 0.25) * sp.dist * 0.72;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.globalAlpha = pulse * clamp(sealPop, 0, 1);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, sp.size * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();

    // 7. Cartel cálido de gran final completado
    const cardScale = easeOutBack(clamp((t - 4.0) / 0.65, 0, 1));
    if (cardScale > 0.04) {
      ctx.save();
      ctx.translate(s.width * 0.5, s.height * 0.72);
      ctx.scale(cardScale, cardScale);

      const cw = 326;
      const ch = 126;

      // Sombra y tablón dorado-miel esculpido
      ctx.fillStyle = '#5c2404';
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2 + 6, cw, ch, 24);
      ctx.fill();

      const bgG = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2);
      bgG.addColorStop(0, '#ffd87e');
      bgG.addColorStop(0.5, '#f59e0b');
      bgG.addColorStop(1, '#b45309');
      ctx.fillStyle = bgG;
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 24);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.roundRect(-cw / 2 + 14, -ch / 2 + 7, cw - 28, 18, 10);
      ctx.fill();

      // Placa interior cálida para legibilidad cristalina
      ctx.fillStyle = 'rgba(92, 38, 6, 0.78)';
      ctx.beginPath();
      ctx.roundRect(-cw / 2 + 12, -26, cw - 24, 76, 15);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '700 17.5px Fredoka, "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#5c2404';
      ctx.fillText('¡Genial, has completado el juego!', 0, -40);
      ctx.fillStyle = '#fffef5';
      ctx.fillText('¡Genial, has completado el juego!', 0, -42.5);

      ctx.font = '600 13px Fredoka, "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('Ahora puedes disfrutar de todos los niveles.', 0, -5);

      ctx.font = '700 15.5px Fredoka, "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText('¡Gracias por jugar!', 0, 22);

      ctx.restore();
    }

    ctx.restore();
  }
}
