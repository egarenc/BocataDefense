/**
 * Renderizador cinematográfico de escenarios estilo película de animación 3D (Moana / Inside Out).
 *
 * ARQUITECTURA DE ALTO RENDIMIENTO PARA MÓVIL:
 * - Las capas estáticas de gran detalle (terreno texturizado, vegetación, arquitectura,
 *   mobiliario y camino orgánico integrado) se pintan una sola vez en caché HiDPI fuera
 *   de pantalla por escenario.
 * - En cada fotograma (60 FPS) se compone el fondo cacheado + los elementos vivos animados
 *   propios de cada escenario:
 *     1. Playa: olas turquesa, espuma, destellos en el agua, palmeras meciéndose y cangrejito.
 *     2. Bosque: hojas cayendo suavemente, mariposa revoloteando, luciérnagas en los rayos de sol y arroyo vivo.
 *     3. Parque infantil: pompas de jabón iridiscentes, molinillos de viento girando y globos meciéndose.
 *     4. Aeropuerto: nubes deslizándose, avión cruzando el ventanal, luces de pista parpadeando y brillos solares.
 */

import { samplePathAtDistance } from '../../src/core/path-utils.js';

export class SceneRenderer {
  constructor(themeManifest, spriteLoader) {
    this.theme = themeManifest;
    this.sprites = spriteLoader;
    this.backdropCache = new Map();
  }

  drawScene(ctx, engine, uiState = {}) {
    this.drawSceneGround(ctx, engine, uiState);
    this.drawGoalAndBocata(ctx, engine, uiState);
    this.drawSceneOverlay(ctx, engine, uiState);
  }

  getViewportBounds(engine, uiState = {}) {
    return (
      uiState.viewportBounds || {
        minX: 0,
        minY: 0,
        maxX: engine.width,
        maxY: engine.height,
        width: engine.width,
        height: engine.height
      }
    );
  }

  drawSceneGround(ctx, engine, uiState = {}) {
    const { width, height, level, pathGeometry, slots } = engine;
    const bounds = this.getViewportBounds(engine, uiState);
    const sceneTheme = this.theme.scenes[level.themeId] || this.theme.scenes.beach;
    const bgPath = level.backgroundSpritePath || sceneTheme.backgroundSpritePath;
    const bgSprite = this.sprites.get(bgPath);

    ctx.save();

    if (bgSprite) {
      const cachedComposed = this.getOrBuildSpriteBackdrop(level, bgSprite, pathGeometry, sceneTheme, width, height, bounds);
      ctx.drawImage(cachedComposed, bounds.minX, bounds.minY, bounds.width, bounds.height);
    } else {
      const cachedBackdrop = this.getOrBuildBackdrop(level, pathGeometry, sceneTheme, width, height, bounds);
      ctx.drawImage(cachedBackdrop, bounds.minX, bounds.minY, bounds.width, bounds.height);
    }

    // Elementos dinámicos / animados propios de cada uno de los 4 escenarios
    this.drawDynamicSceneDetails(ctx, level.themeId, sceneTheme, width, height, engine.elapsedTime, bounds);

    // Motas suaves guiando la dirección del camino hacia el bocata
    this.drawPathFlowMotes(ctx, pathGeometry, sceneTheme, engine.elapsedTime);

    // Huecos de torres suaves integrados
    this.drawTowerSlots(ctx, slots, engine, uiState);

    ctx.restore();
  }

  drawGoalAndBocata(ctx, engine, uiState = {}) {
    const { level, goalPosition } = engine;
    ctx.save();
    this.drawGoalProp(ctx, level.goalProp, goalPosition, engine.elapsedTime);
    if (!uiState.hideGoalBocata) {
      this.drawBocata(ctx, goalPosition, engine.bocataLives, engine.maxBocataLives, engine.elapsedTime);
    }
    ctx.restore();
  }

  drawSceneOverlay(ctx, engine, uiState = {}) {
    const { width, height, level } = engine;
    const bounds = this.getViewportBounds(engine, uiState);
    ctx.save();
    this.drawAtmosphericLighting(ctx, level.themeId, width, height, engine.elapsedTime, bounds);
    if (uiState.showQaOverlay) {
      this.drawQaOverlay(ctx, engine);
    }
    ctx.restore();
  }

  paintMirroredBgMargins(ctx, bgSprite, width, height, bounds) {
    const padTop = Math.max(0, -bounds.minY);
    const padBot = Math.max(0, bounds.maxY - height);
    const padLeft = Math.max(0, -bounds.minX);
    const padRight = Math.max(0, bounds.maxX - width);

    const sw = bgSprite.width;
    const sh = bgSprite.height;

    if (padTop > 0.5) {
      const stripH = Math.min(height * 0.45, Math.max(48, padTop + 12));
      const srcH = Math.max(8, Math.round((stripH / height) * sh));
      ctx.save();
      ctx.translate(0, 0);
      ctx.scale(1, -1);
      ctx.drawImage(bgSprite, 0, 0, sw, srcH, 0, 0, width, stripH);
      ctx.restore();
    }

    if (padBot > 0.5) {
      const stripH = Math.min(height * 0.45, Math.max(48, padBot + 12));
      const srcH = Math.max(8, Math.round((stripH / height) * sh));
      ctx.save();
      ctx.translate(0, height);
      ctx.scale(1, -1);
      ctx.drawImage(bgSprite, 0, sh - srcH, sw, srcH, 0, -stripH, width, stripH);
      ctx.restore();
    }

    if (padLeft > 0.5) {
      const stripW = Math.min(width * 0.45, Math.max(40, padLeft + 10));
      const srcW = Math.max(8, Math.round((stripW / width) * sw));
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(bgSprite, 0, 0, srcW, sh, 0, 0, stripW, height);
      ctx.restore();
    }

    if (padRight > 0.5) {
      const stripW = Math.min(width * 0.45, Math.max(40, padRight + 10));
      const srcW = Math.max(8, Math.round((stripW / width) * sw));
      ctx.save();
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(bgSprite, sw - srcW, 0, srcW, sh, -stripW, 0, stripW, height);
      ctx.restore();
    }
  }

  getOrBuildSpriteBackdrop(level, bgSprite, pathGeometry, sceneTheme, width, height, bounds) {
    const bx = Math.round(bounds.minX);
    const by = Math.round(bounds.minY);
    const bw = Math.max(width, Math.ceil(bounds.width));
    const bh = Math.max(height, Math.ceil(bounds.height));
    const key = `sprite_${level.id}_${bx}_${by}_${bw}x${bh}`;
    if (this.backdropCache.has(key)) {
      return this.backdropCache.get(key);
    }

    const scale = 2;
    const offscreen = document.createElement('canvas');
    offscreen.width = bw * scale;
    offscreen.height = bh * scale;
    const octx = offscreen.getContext('2d');
    octx.setTransform(scale, 0, 0, scale, -bounds.minX * scale, -bounds.minY * scale);

    // Relleno base seguro + extensión especular del terreno limpio en los márgenes de pantalla 1:1
    octx.fillStyle = sceneTheme.groundColor || '#2f1b0d';
    octx.fillRect(bounds.minX - 2, bounds.minY - 2, bw + 4, bh + 4);
    this.paintMirroredBgMargins(octx, bgSprite, width, height, bounds);

    // Pinta la textura 3D con relieve y normales en alta resolución
    octx.drawImage(bgSprite, 0, 0, width, height);

    // Si es un fondo externo sin camino esculpido, integra el camino orgánico encima
    if (!sceneTheme.hasBakedPath) {
      this.drawIntegratedPath(octx, pathGeometry, sceneTheme, level.themeId);
    }

    // Mantiene la decoración de bordes que enmarca cada escenario
    if (level.themeId === 'beach') {
      this.paintBeachForegroundProps(octx, width, height);
    } else if (level.themeId === 'forest') {
      this.paintForestForegroundProps(octx, sceneTheme, width, height);
    } else if (level.themeId === 'playground') {
      this.paintPlaygroundForegroundProps(octx, width, height);
    } else if (level.themeId === 'airport') {
      this.paintAirportForegroundProps(octx, width, height);
    }

    if (this.backdropCache.size > 16) {
      this.backdropCache.clear();
    }
    this.backdropCache.set(key, offscreen);
    return offscreen;
  }

  getOrBuildBackdrop(level, pathGeometry, sceneTheme, width, height, bounds) {
    const bx = Math.round(bounds.minX);
    const by = Math.round(bounds.minY);
    const bw = Math.max(width, Math.ceil(bounds.width));
    const bh = Math.max(height, Math.ceil(bounds.height));
    const key = `${level.id}_${bx}_${by}_${bw}x${bh}`;
    if (this.backdropCache.has(key)) {
      return this.backdropCache.get(key);
    }

    const scale = 2; // Renderizamos la caché al doble de resolución para máxima nitidez en móvil Retina
    const offscreen = document.createElement('canvas');
    offscreen.width = bw * scale;
    offscreen.height = bh * scale;
    const octx = offscreen.getContext('2d');
    octx.setTransform(scale, 0, 0, scale, -bounds.minX * scale, -bounds.minY * scale);

    // Fondo base pictórico
    const baseGrad = octx.createLinearGradient(0, bounds.minY, width * 0.45, bounds.maxY);
    baseGrad.addColorStop(0, sceneTheme.groundLight || sceneTheme.groundColor);
    baseGrad.addColorStop(0.52, sceneTheme.groundColor);
    baseGrad.addColorStop(1, sceneTheme.groundDeep || sceneTheme.groundColor);
    octx.fillStyle = baseGrad;
    octx.fillRect(bounds.minX - 2, bounds.minY - 2, bw + 4, bh + 4);

    if (level.themeId === 'beach') {
      this.paintBeachStatic(octx, sceneTheme, width, height);
    } else if (level.themeId === 'forest') {
      this.paintForestStatic(octx, sceneTheme, width, height);
    } else if (level.themeId === 'playground') {
      this.paintPlaygroundStatic(octx, sceneTheme, width, height);
    } else if (level.themeId === 'airport') {
      this.paintAirportStatic(octx, sceneTheme, width, height);
    }

    // Camino integrado pintado sobre el terreno (debajo de árboles/decoración superior)
    this.drawIntegratedPath(octx, pathGeometry, sceneTheme, level.themeId);

    // Decoración de primer plano/bordes que enmarca el escenario sin tapar el camino ni los slots
    if (level.themeId === 'beach') {
      this.paintBeachForegroundProps(octx, width, height);
    } else if (level.themeId === 'forest') {
      this.paintForestForegroundProps(octx, sceneTheme, width, height);
    } else if (level.themeId === 'playground') {
      this.paintPlaygroundForegroundProps(octx, width, height);
    } else if (level.themeId === 'airport') {
      this.paintAirportForegroundProps(octx, width, height);
    }

    if (this.backdropCache.size > 16) {
      this.backdropCache.clear();
    }
    this.backdropCache.set(key, offscreen);
    return offscreen;
  }

  // ===== Primitivas pictóricas 3D sin perfilados =====

  seeded(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  fillSoftSphere(ctx, x, y, r, lightColor, midColor, darkColor) {
    const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.08, x, y, r);
    grad.addColorStop(0, lightColor);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, darkColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  fillSoftShadow(ctx, x, y, rx, ry, alpha = 0.22) {
    const maxR = Math.max(rx, ry);
    const grad = ctx.createRadialGradient(x, y, maxR * 0.1, x, y, maxR);
    grad.addColorStop(0, `rgba(28, 20, 14, ${alpha})`);
    grad.addColorStop(1, 'rgba(28, 20, 14, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  traceOrganicPath(ctx, points, cornerRadius = 28) {
    if (!points || points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length - 1; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      const next = points[i + 1];
      const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
      const r = Math.min(cornerRadius, d1 * 0.44, d2 * 0.44);
      ctx.arcTo(curr.x, curr.y, next.x, next.y, r);
    }

    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  // =========================================================================
  // 1. PLAYA DEL BOCATA (Estética tropical estilo Moana)
  // =========================================================================

  paintBeachStatic(ctx, palette, width, height) {
    // Ondulaciones suaves de dunas iluminadas por el sol
    const dunes = [
      [300, 180, 130, 'rgba(255, 248, 224, 0.46)'],
      [74, 330, 120, 'rgba(255, 246, 214, 0.36)'],
      [270, 440, 140, 'rgba(212, 151, 70, 0.32)'],
      [150, 95, 110, 'rgba(255, 250, 232, 0.44)'],
      [42, 470, 105, 'rgba(212, 151, 70, 0.25)']
    ];
    for (const [dx, dy, dr, col] of dunes) {
      const g = ctx.createRadialGradient(dx, dy, 8, dx, dy, dr);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(243, 207, 136, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Líneas de viento/rizos suaves esculpidos en la arena
    ctx.save();
    for (let i = 0; i < 18; i += 1) {
      const rx = 24 + this.seeded(i * 3.1) * (width - 48);
      const ry = 85 + this.seeded(i * 5.7) * (height - 120);
      const rw = 26 + this.seeded(i * 7.3) * 32;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 249, 232, 0.22)' : 'rgba(186, 126, 52, 0.12)';
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, 5.5, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Granitos cálidos de arena y piedrecitas pulidas
    for (let i = 0; i < 160; i += 1) {
      const gx = this.seeded(i * 11.3) * width;
      const gy = this.seeded(i * 17.9) * height;
      const gr = 0.8 + this.seeded(i * 23.1) * 1.9;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 252, 240, 0.42)' : 'rgba(176, 115, 48, 0.22)';
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Arena húmeda suave cerca de la orilla superior izquierda
    const wetSand = ctx.createRadialGradient(10, 10, 40, 10, 10, 175);
    wetSand.addColorStop(0, 'rgba(168, 112, 46, 0.48)');
    wetSand.addColorStop(0.75, 'rgba(186, 128, 56, 0.25)');
    wetSand.addColorStop(1, 'rgba(243, 207, 136, 0)');
    ctx.fillStyle = wetSand;
    ctx.fillRect(0, 0, 195, 185);
  }

  getPropSprite(propKey) {
    const path = this.theme?.props?.[propKey];
    return path ? this.sprites.get(path) : null;
  }

  paintBeachForegroundProps(ctx, width, height) {
    // Tumbona playera 3D ortogonal con respaldo reclinado junto a la sombrilla
    const loungerImg = this.getPropSprite('beach_lounger');
    if (loungerImg) {
      ctx.drawImage(loungerImg, width - 48, 78, 44, 49);
    }

    // Sombrilla tropical 3D ortogonal con poste y cúpula festoneada (arriba a la derecha)
    const umbrellaImg = this.getPropSprite('umbrella');
    if (umbrellaImg) {
      ctx.drawImage(umbrellaImg, width - 74, 10, 70, 74);
    }

    // Castillo de arena 3D ortogonal con torres almenadas y bandera (abajo a la derecha)
    const castleImg = this.getPropSprite('sandcastle');
    if (castleImg) {
      ctx.drawImage(castleImg, width - 74, height - 88, 54, 55);
    }

    // Estrellas de mar 3D orgánicas apoyadas sobre la arena
    const starImg = this.getPropSprite('starfish');
    if (starImg) {
      for (const [sx, sy, sz, rot] of [
        [56, height - 66, 26, 0.3],
        [width - 24, 212, 22, -0.5]
      ]) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        this.fillSoftShadow(ctx, 2, 3, sz * 0.45, sz * 0.36, 0.22);
        ctx.drawImage(starImg, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    }

    // Caracolas nacaradas sutiles
    this.drawSeaShell(ctx, 32, 206, 8.5, '#fce7f3', '#f472b6');
    this.drawSeaShell(ctx, width - 26, height - 118, 7.5, '#fef3c7', '#f59e0b');
  }

  drawFlipFlop(ctx, x, y, rot, strapColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    this.fillSoftShadow(ctx, 1, 2, 7, 11, 0.18);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = strapColor;
    ctx.beginPath();
    ctx.arc(0, -3.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = strapColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.5, 2);
    ctx.lineTo(0, -4);
    ctx.lineTo(3.5, 2);
    ctx.stroke();
    ctx.restore();
  }

  drawSeaShell(ctx, x, y, r, lightCol, midCol) {
    ctx.save();
    ctx.translate(x, y);
    this.fillSoftShadow(ctx, 1.5, 2.5, r, r * 0.75, 0.18);
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.28);
      const g = ctx.createLinearGradient(0, r * 0.4, 0, -r);
      g.addColorStop(0, midCol);
      g.addColorStop(1, lightCol);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.25, r * 0.26, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawPlumpStarfish(ctx, cx, cy, r, lightCol, bodyCol) {
    ctx.save();
    ctx.translate(cx, cy);
    this.fillSoftShadow(ctx, 2, 3.5, r, r * 0.85, 0.2);
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      const g = ctx.createLinearGradient(0, 0, 0, -r);
      g.addColorStop(0, bodyCol);
      g.addColorStop(1, lightCol);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.5, r * 0.34, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.fillSoftSphere(ctx, 0, 0, r * 0.42, '#fff1f2', lightCol, bodyCol);
    ctx.restore();
  }

  drawSwayingPalm(ctx, cx, cy, baseAngle, scale, sway) {
    const frondImg = this.getPropSprite('palm_frond');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    this.fillSoftShadow(ctx, 10, 14, 46, 30, 0.24);

    const frondAngles = [-0.9, -0.42, 0.05, 0.52, 1.0, 1.48];
    for (let i = 0; i < frondAngles.length; i += 1) {
      ctx.save();
      ctx.rotate(baseAngle + frondAngles[i] + sway * (0.7 + (i % 2) * 0.35));
      if (frondImg) {
        ctx.drawImage(frondImg, -4, -17, 68, 34);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 52, 0);
        grad.addColorStop(0, '#14532d');
        grad.addColorStop(0.45, '#16a34a');
        grad.addColorStop(1, '#bbf7d0');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(25, 0, 27, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cocos 3D sombreados en el centro de la copa
    this.fillSoftSphere(ctx, -3, 3, 6.2, '#b45309', '#78350f', '#3b1705');
    this.fillSoftSphere(ctx, 5, -2, 5.8, '#b45309', '#78350f', '#3b1705');
    this.fillSoftSphere(ctx, 1, 6, 5.2, '#92400e', '#5c280b', '#2b1004');
    ctx.restore();
  }

  // =========================================================================
  // 2. CLARO DEL BOSQUE (Estilo Pixar: pradera, arroyo, troncos, setas, luz)
  // =========================================================================

  paintForestStatic(ctx, palette, width, height) {
    // Claros iluminados y sombras verdes suaves bajo la arboleda
    const clearings = [
      [180, 125, 130, 'rgba(217, 249, 157, 0.42)'],
      [115, 310, 110, 'rgba(190, 242, 100, 0.28)'],
      [255, 420, 125, 'rgba(20, 83, 45, 0.25)'],
      [45, 220, 95, 'rgba(20, 83, 45, 0.24)']
    ];
    for (const [x, y, r, col] of clearings) {
      const g = ctx.createRadialGradient(x, y, 8, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(95, 177, 82, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Matas suaves de hierba y tréboles por toda la pradera
    for (let i = 0; i < 95; i += 1) {
      const gx = this.seeded(i * 9.7) * width;
      const gy = 30 + this.seeded(i * 13.3) * (height - 50);
      const gr = 3 + this.seeded(i * 19.1) * 5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(134, 239, 172, 0.26)' : 'rgba(22, 101, 52, 0.18)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr * 1.3, gr * 0.7, this.seeded(i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pequeño estanque/arroyuelo forestal en la esquina superior derecha
    ctx.save();
    const pondG = ctx.createRadialGradient(width - 28, 86, 6, width - 22, 92, 54);
    pondG.addColorStop(0, '#67e8f9');
    pondG.addColorStop(0.55, '#0ea5e9');
    pondG.addColorStop(1, '#0369a1');
    ctx.fillStyle = pondG;
    ctx.beginPath();
    ctx.ellipse(width - 14, 94, 42, 28, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Piedritas redondeadas bordeando el arroyo
    this.fillSoftSphere(ctx, width - 50, 96, 8, '#e2e8f0', '#94a3b8', '#475569');
    this.fillSoftSphere(ctx, width - 42, 112, 6, '#d9f99d', '#65a30d', '#365314');
    this.fillSoftSphere(ctx, width - 26, 120, 7, '#e2e8f0', '#94a3b8', '#475569');
    ctx.restore();
  }

  paintForestForegroundProps(ctx, palette, width, height) {
    // Tronco caído 3D ortogonal con corte de anillos y musgo (abajo a la derecha)
    const logImg = this.getPropSprite('mossy_log');
    if (logImg) {
      ctx.drawImage(logImg, width - 86, height - 60, 76, 49);
    }

    // Árboles 3D ortogonales erguidos (tronco + copa frondosa; espejo horizontal para variar sin girar boca abajo)
    const treeImg = this.getPropSprite('tree_canopy');
    const canopySpots = [
      [26, 30, 62, false],
      [78, 18, 48, true],
      [width - 26, 28, 62, true],
      [width - 78, 18, 46, false],
      [14, 148, 48, true],
      [width - 14, 162, 48, false],
      [22, height - 30, 56, false],
      [width - 16, height - 106, 46, true]
    ];
    if (treeImg) {
      for (const [tx, ty, sz, flip] of canopySpots) {
        const tw = sz * 0.9;
        const th = sz;
        ctx.save();
        ctx.translate(tx, ty);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(treeImg, -tw / 2, -th / 2, tw, th);
        ctx.restore();
      }
    }

    // Grupos de setas 3D ortogonales erguidas con tallos crema y motas en relieve
    const mushImg = this.getPropSprite('mushrooms');
    if (mushImg) {
      for (const [mx, my, sz, flip] of [
        [118, 82, 32, false],
        [244, 72, 28, true],
        [44, 412, 30, false],
        [318, 434, 26, true]
      ]) {
        const mw = sz;
        const mh = sz * 0.94;
        ctx.save();
        ctx.translate(mx, my);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(mushImg, -mw / 2, -mh / 2, mw, mh);
        ctx.restore();
      }
    }

    // Arbusto florido 3D ortogonal en borde inferior
    const bushImg = this.getPropSprite('hydrangea_bush');
    if (bushImg) {
      ctx.drawImage(bushImg, 114, 464, 42, 37);
    }
  }

  // =========================================================================
  // 3. PARQUE INFANTIL (Estética alegre, luminosa y colorida estilo Inside Out)
  // =========================================================================

  paintPlaygroundStatic(ctx, palette, width, height) {
    // Franjas aterciopeladas de jardín recién cortado (muy sutiles y suaves)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let y = 0; y < height; y += 64) {
      ctx.fillRect(0, y, width, 32);
    }

    // Baños de luz cálida solar sobre el césped
    const sunlit = [
      [90, 140, 135, 'rgba(217, 249, 157, 0.42)'],
      [270, 320, 125, 'rgba(254, 240, 138, 0.26)'],
      [180, 460, 145, 'rgba(74, 222, 128, 0.24)']
    ];
    for (const [x, y, r, col] of sunlit) {
      const g = ctx.createRadialGradient(x, y, 8, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(117, 195, 91, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Margaritas diminutas y briznas suaves
    for (let i = 0; i < 65; i += 1) {
      const fx = this.seeded(i * 14.3) * width;
      const fy = 40 + this.seeded(i * 19.7) * (height - 60);
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(54, 130, 48, 0.2)';
      ctx.beginPath();
      ctx.arc(fx, fy, i % 4 === 0 ? 2.4 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rayuela pintada con tizas pastel suaves en esquina inferior derecha
    const hx = width - 58;
    const hy = height - 118;
    const chalkCols = ['#fda4af', '#fde047', '#7dd3fc', '#c4b5fd', '#86efac'];
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = chalkCols[i];
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.roundRect(hx + (i % 2) * 14, hy + i * 18, 22, 16, 5);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  paintPlaygroundForegroundProps(ctx, width, height) {
    // Arenero 3D ortogonal de madera con asientos, minicastillo, cubo y pala (arriba izq)
    const sandboxImg = this.getPropSprite('sandbox');
    if (sandboxImg) {
      ctx.drawImage(sandboxImg, 6, 8, 88, 67);
    }

    // Tobogán 3D ortogonal completo con plataforma, postes, escalera y rampa dorada (arriba der)
    const slideImg = this.getPropSprite('slide');
    if (slideImg) {
      ctx.drawImage(slideImg, width - 88, 4, 84, 64);
    }

    // Manta de picnic 3D ortogonal con cesta de mimbre erguida (borde inferior izq)
    const picnicImg = this.getPropSprite('picnic_blanket');
    if (picnicImg) {
      ctx.drawImage(picnicImg, 2, 392, 46, 38);
    }

    // Arbustos 3D ortogonales con flores pastel (hortensias) y árbol en bordes
    const bushImg = this.getPropSprite('hydrangea_bush');
    const treeImg = this.getPropSprite('tree_canopy');
    if (bushImg) {
      for (const [bx, by, sz, flip] of [
        [width - 18, 122, 40, false],
        [15, 152, 36, true]
      ]) {
        const bw = sz;
        const bh = sz * 0.88;
        ctx.save();
        ctx.translate(bx, by);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(bushImg, -bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      }
    }
    if (treeImg) {
      ctx.drawImage(treeImg, -6, height - 54, 48, 53);
    }
  }

  // =========================================================================
  // 4. TERMINAL DE AEROPUERTO (Ventanal panorámico, terrazo brillante, diseño moderno)
  // =========================================================================

  paintAirportStatic(ctx, palette, width, height) {
    const winH = 54;

    // Suelo de terrazo luminoso con degradado de claridad cerca del ventanal
    const floorLight = ctx.createLinearGradient(0, winH, 0, height);
    floorLight.addColorStop(0, '#f4f9ff');
    floorLight.addColorStop(0.28, palette.groundLight);
    floorLight.addColorStop(1, palette.groundDeep);
    ctx.fillStyle = floorLight;
    ctx.fillRect(0, winH, width, height - winH);

    // Patrón de losas brillantes suaves + motitas de terrazo
    const tile = 44;
    for (let y = winH + 4; y < height; y += tile) {
      for (let x = ((Math.floor(y / tile) % 2) * tile); x < width; x += tile * 2) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, tile - 4, tile - 4, 7);
        ctx.fill();
      }
    }

    // Motitas suaves de piedra terrazo pulida
    for (let i = 0; i < 90; i += 1) {
      const tx = this.seeded(i * 13.7) * width;
      const ty = winH + 10 + this.seeded(i * 21.1) * (height - winH - 15);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(148, 163, 184, 0.22)' : 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(tx, ty, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Haces cálidos de luz solar entrando desde el ventanal al suelo
    const sunBeam = ctx.createLinearGradient(40, winH, 160, 260);
    sunBeam.addColorStop(0, 'rgba(255, 252, 232, 0.5)');
    sunBeam.addColorStop(1, 'rgba(255, 252, 232, 0)');
    ctx.fillStyle = sunBeam;
    ctx.beginPath();
    ctx.moveTo(28, winH);
    ctx.lineTo(190, winH);
    ctx.lineTo(255, 260);
    ctx.lineTo(75, 260);
    ctx.closePath();
    ctx.fill();
  }

  paintAirportForegroundProps(ctx, width, height) {
    // Filas conectadas de 3 butacas de aeropuerto en vista 3/4 ortogonal (respaldos, asientos, patas)
    const rowImg = this.getPropSprite('airport_seating_row');
    if (rowImg) {
      // Fila izquierda mirando hacia el pasillo central
      ctx.drawImage(rowImg, 1, 58, 44, 65);

      // Fila derecha reflejada simétricamente mirando hacia el interior
      ctx.save();
      ctx.translate(width - 23, 90.5);
      ctx.scale(-1, 1);
      ctx.drawImage(rowImg, -22, -32.5, 44, 65);
      ctx.restore();
    }

    // Maceteros cerámicos modernos 3D ortogonales con hojas tropicales arqueadas
    const planterImg = this.getPropSprite('airport_planter');
    if (planterImg) {
      for (const [px, py] of [
        [17, 192],
        [width - 17, 150]
      ]) {
        ctx.drawImage(planterImg, px - 15, py - 18, 30, 35);
      }
    }

    // Maletas rígidas acanaladas 3D ortogonales erguidas con asas y ruedas (abajo a la izquierda)
    const suitImg = this.getPropSprite('suitcases');
    if (suitImg) {
      ctx.drawImage(suitImg, 2, height - 52, 48, 44);
    }

    // Señal luminosa redondeada "GATE B4" en el suelo abajo a la derecha (con silueta de avión limpia)
    const gateG = ctx.createLinearGradient(width - 82, height - 32, width - 16, height - 14);
    gateG.addColorStop(0, '#334155');
    gateG.addColorStop(1, '#0f172a');
    ctx.fillStyle = gateG;
    ctx.beginPath();
    ctx.roundRect(width - 82, height - 32, 66, 18, 9);
    ctx.fill();

    // Silueta de avioncito redondeado
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(width - 70, height - 23, 5.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(width - 71, height - 23);
    ctx.lineTo(width - 74, height - 28);
    ctx.lineTo(width - 68, height - 23);
    ctx.lineTo(width - 74, height - 18);
    ctx.closePath();
    ctx.fill();

    ctx.font = '700 9px Fredoka, "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GATE B4', width - 61, height - 22.5);
  }

  // =========================================================================
  // ELEMENTOS VIVOS ANIMADOS POR ESCENARIO (60 FPS)
  // =========================================================================

  drawDynamicSceneDetails(ctx, themeId, palette, width, height, time, bounds = null) {
    const b = bounds || { minX: 0, minY: 0, maxX: width, maxY: height, width, height };
    if (themeId === 'beach') {
      // 1. Mar tropical 3D estilo Moana: extendido limpiamente hasta la esquina visible en móvil 1:1
      const oceanDeep = this.getPropSprite('ocean_deep');
      const oceanWave = this.getPropSprite('ocean_wave');
      const swell = Math.sin(time * 1.15);
      const originX = b.minX - 8;
      const originY = b.minY - 8;
      const spanOffset = Math.max(-b.minX, -b.minY);

      // Brillo húmedo sutil sobre la arena mojada al retirarse la ola
      const wetGloss = 0.14 + Math.max(0, -swell) * 0.12;
      const sheenG = ctx.createRadialGradient(22, 22, 72, 22, 22, 168);
      sheenG.addColorStop(0, 'rgba(255, 250, 232, 0)');
      sheenG.addColorStop(0.68, `rgba(255, 248, 220, ${wetGloss})`);
      sheenG.addColorStop(1, 'rgba(255, 248, 220, 0)');
      ctx.fillStyle = sheenG;
      ctx.fillRect(b.minX, b.minY, 200 - b.minX, 200 - b.minY);

      if (oceanDeep) {
        const baseSz = 170 + spanOffset + swell * 7.5;
        ctx.save();
        ctx.globalAlpha = 0.96;
        ctx.drawImage(oceanDeep, originX, originY, baseSz, baseSz);
        ctx.restore();
      } else {
        const waterGrad = ctx.createLinearGradient(originX, originY, 122, 122);
        waterGrad.addColorStop(0, palette.waterDeep);
        waterGrad.addColorStop(0.55, palette.waterMid);
        waterGrad.addColorStop(1, palette.waterLight);
        ctx.fillStyle = waterGrad;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(122 + swell * 6, originY);
        ctx.bezierCurveTo(92, 46, 50, 86, originX, 118 + swell * 5);
        ctx.closePath();
        ctx.fill();
      }

      // Dos oleadas solapadas de espuma de encaje que avanzan, rompen y se disuelven suavemente
      if (oceanWave) {
        for (let w = 0; w < 2; w += 1) {
          const cycle = (time * 0.24 + w * 0.5) % 1;
          const reach = cycle < 0.65
            ? Math.sin((cycle / 0.65) * Math.PI * 0.5)
            : 1 - ((cycle - 0.65) / 0.35) * 0.16;
          const waveAlpha = cycle < 0.14
            ? cycle / 0.14
            : cycle > 0.62
              ? Math.max(0, 1 - (cycle - 0.62) / 0.38)
              : 1;
          const waveSz = 148 + spanOffset + reach * 34;
          ctx.save();
          ctx.globalAlpha = waveAlpha * (w === 0 ? 0.92 : 0.78);
          ctx.drawImage(oceanWave, originX - 2 + w * 2, originY - 2 - w * 2, waveSz, waveSz);
          ctx.restore();
        }
      }

      // Destellos estelares cálidos parpadeando suavemente sobre el agua turquesa
      for (let i = 0; i < 6; i += 1) {
        const twinkle = Math.max(0, Math.sin(time * 2.6 + i * 1.65));
        if (twinkle < 0.08) continue;
        const sx = 16 + ((i * 23) % 82) + Math.sin(time * 1.1 + i) * 3;
        const sy = 14 + ((i * 19 + 11) % 74) + Math.cos(time * 1.3 + i) * 2.5;
        if (sx + sy > 118) continue;
        const sr = 2.5 + twinkle * 4.5;
        const gl = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, sr);
        gl.addColorStop(0, `rgba(255, 255, 255, ${0.82 * twinkle})`);
        gl.addColorStop(0.45, `rgba(224, 252, 255, ${0.38 * twinkle})`);
        gl.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Palmeras tropicales meciéndose suavemente en las esquinas inferiores
      const breeze = Math.sin(time * 1.4) * 0.08;
      const palmYOffset = Math.min(28, Math.max(0, (b.maxY - height) * 0.55));
      this.drawSwayingPalm(ctx, b.minX + 16, height - 18 + palmYOffset, -0.45, 0.95, breeze);
      this.drawSwayingPalm(ctx, b.maxX - 14, height - 22 + palmYOffset, -2.55, 0.85, -breeze * 0.9);

      // 3. Cangrejito rojo 3D simpático con ojitos y pinzas caminando de lado cerca de la orilla
      const crabX = 30 + Math.sin(time * 0.9) * 14;
      const crabY = 142 + Math.cos(time * 0.9) * 4;
      const legWiggle = Math.sin(time * 10) * 1.2;
      this.fillSoftShadow(ctx, crabX + 1, crabY + 4.5, 8.5, 4.5, 0.22);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let l = 0; l < 3; l += 1) {
          ctx.beginPath();
          ctx.moveTo(crabX + side * 4, crabY + (l - 1) * 1.8);
          ctx.lineTo(crabX + side * 8.5, crabY + (l - 1) * 2.5 + (l % 2 === 0 ? legWiggle : -legWiggle));
          ctx.stroke();
        }
      }
      this.fillSoftSphere(ctx, crabX, crabY, 5.8, '#fca5a5', '#ef4444', '#b91c1c');
      this.fillSoftSphere(ctx, crabX - 6.8, crabY - 3.6, 2.7, '#fca5a5', '#ef4444', '#991b1b');
      this.fillSoftSphere(ctx, crabX + 6.8, crabY - 3.6, 2.7, '#fca5a5', '#ef4444', '#991b1b');
      // Ojitos brillantes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(crabX - 2, crabY - 4.2, 1.5, 0, Math.PI * 2);
      ctx.arc(crabX + 2, crabY - 4.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(crabX - 2, crabY - 4.4, 0.8, 0, Math.PI * 2);
      ctx.arc(crabX + 2, crabY - 4.4, 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (themeId === 'forest') {
      // 1. Destellos vivos en el arroyo del bosque
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < 3; i += 1) {
        const rx = width - 28 + Math.sin(time * 2.2 + i * 2) * 8;
        const ry = 88 + i * 7;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 6, 1.8, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Hojas doradas y verdes planeando suavemente con el viento
      for (let i = 0; i < 6; i += 1) {
        const lx = ((i * 73 + time * 18 + Math.sin(time * 1.7 + i) * 18) % (width + 20)) - 10;
        const ly = ((i * 97 + time * 14) % (height + 20)) - 10;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(time * 1.3 + i);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.65)' : 'rgba(134, 239, 172, 0.65)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.5, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Luciérnagas cálidas brillando suavemente en los rayos de sol
      for (let i = 0; i < 5; i += 1) {
        const fx = 55 + i * 62 + Math.sin(time * 1.4 + i * 1.9) * 18;
        const fy = 120 + (i % 3) * 120 + Math.cos(time * 1.8 + i) * 14;
        const glowAlpha = 0.25 + (Math.sin(time * 3.2 + i * 1.7) + 1) * 0.35;
        const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 7);
        g.addColorStop(0, `rgba(254, 249, 195, ${glowAlpha})`);
        g.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Mariposa luminosa revoloteando por el claro
      const bx = 86 + Math.sin(time * 0.85) * 44;
      const by = 148 + Math.cos(time * 1.3) * 26;
      const flap = 0.35 + Math.abs(Math.sin(time * 11)) * 0.65;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(time * 0.85) * 0.4);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(-4 * flap, -2, 4.5 * flap, 3.2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(4 * flap, -2, 4.5 * flap, 3.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(-3 * flap, 2.5, 3 * flap, 2.2, 0.2, 0, Math.PI * 2);
      ctx.ellipse(3 * flap, 2.5, 3 * flap, 2.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (themeId === 'playground') {
      // 1. Tiovivo / carrusel 3D ortogonal girando en perspectiva real (18 fotogramas 3D)
      const mgrSheet = this.getPropSprite('merry_go_round_sheet');
      const mgrFallback = this.getPropSprite('merry_go_round');
      const mgrX = width - 36;
      const mgrY = height - 40;
      if (mgrSheet) {
        const frameCount = 18;
        const frameW = mgrSheet.width / frameCount;
        const frameH = mgrSheet.height;
        const frameIdx = Math.floor((time * 7.5) % frameCount);
        ctx.drawImage(mgrSheet, frameIdx * frameW, 0, frameW, frameH, mgrX - 31, mgrY - 28, 62, 57);
      } else if (mgrFallback) {
        ctx.drawImage(mgrFallback, mgrX - 31, mgrY - 28, 62, 57);
      }

      // 2. Molinillos de viento 3D de colores girando alegremente
      for (const [px, py, speed] of [
        [102, 42, 3.6],
        [width - 22, 222, -4.1]
      ]) {
        ctx.save();
        ctx.translate(px, py);
        this.fillSoftShadow(ctx, 2, 4, 11, 11, 0.2);
        ctx.rotate(time * speed);
        const bladePairs = [
          ['#fda4af', '#f43f5e'],
          ['#fef08a', '#f59e0b'],
          ['#7dd3fc', '#0284c7'],
          ['#86efac', '#16a34a']
        ];
        for (let i = 0; i < 4; i += 1) {
          ctx.rotate(Math.PI / 2);
          const bg = ctx.createLinearGradient(0, -3, 12, 3);
          bg.addColorStop(0, bladePairs[i][0]);
          bg.addColorStop(1, bladePairs[i][1]);
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.ellipse(5.8, 0, 6.2, 3.4, 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        this.fillSoftSphere(ctx, 0, 0, 3.1, '#ffffff', '#fef08a', '#d97706');
        ctx.restore();
      }

      // 3. Pompas de jabón iridiscentes flotando hacia arriba
      for (let i = 0; i < 6; i += 1) {
        const progress = ((time * 0.14 + i * 0.17) % 1);
        const bubX = 36 + i * 56 + Math.sin(time * 2 + i * 1.5) * 14;
        const bubY = height - progress * (height + 30);
        const br = 4.5 + (i % 3) * 2.2;
        const g = ctx.createRadialGradient(bubX - br * 0.35, bubY - br * 0.35, 0.5, bubX, bubY, br);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        g.addColorStop(0.55, 'rgba(186, 230, 253, 0.28)');
        g.addColorStop(0.85, 'rgba(244, 114, 182, 0.42)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bubX, bubY, br, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (themeId === 'airport') {
      // Ventanal panorámico vivo extendido hasta el borde superior en móvil 1:1
      const winH = 54;
      const winTop = b.minY - 2;
      const skyGrad = ctx.createLinearGradient(0, winTop, 0, winH);
      skyGrad.addColorStop(0, '#1d4ed8');
      skyGrad.addColorStop(0.55, palette.windowSkyTop);
      skyGrad.addColorStop(1, '#fef9c3');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(b.minX - 2, winTop, b.width + 4, winH - winTop);

      // Sol cálido difuso
      const sunG = ctx.createRadialGradient(width - 54, 18, 2, width - 54, 18, 30);
      sunG.addColorStop(0, '#ffffff');
      sunG.addColorStop(0.35, '#fef08a');
      sunG.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(width - 54, 18, 30, 0, Math.PI * 2);
      ctx.fill();

      // Nubes algodonosas 3D deslizándose suavemente
      const clouds = [
        [0, 18, 11, 7],
        [130, 15, 9, 5],
        [260, 22, 10, 6]
      ];
      for (const [baseX, cy, cr, spd] of clouds) {
        const cx = ((baseX + time * spd) % (width + 60)) - 30;
        this.fillSoftSphere(ctx, cx - cr * 0.8, cy + 2, cr * 0.72, '#ffffff', '#f1f5f9', '#cbd5e1');
        this.fillSoftSphere(ctx, cx + cr * 0.85, cy + 2, cr * 0.68, '#ffffff', '#f1f5f9', '#cbd5e1');
        this.fillSoftSphere(ctx, cx, cy - 1, cr, '#ffffff', '#f8fafc', '#cbd5e1');
      }

      // Silueta lejana de terminal + torre de control de tráfico aéreo
      ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.fillRect(14, winH - 18, 46, 8);
      ctx.fillRect(width - 84, winH - 17, 56, 7);
      // Fuste y cabina acristalada de torre de control
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(42, winH - 11);
      ctx.lineTo(44, winH - 30);
      ctx.lineTo(50, winH - 30);
      ctx.lineTo(52, winH - 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(39, winH - 35);
      ctx.lineTo(55, winH - 35);
      ctx.lineTo(52, winH - 29);
      ctx.lineTo(42, winH - 29);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(42, winH - 33.5, 10, 2.6);
      // Luz roja parpadeante en antena de torre de control
      const beaconAlpha = 0.4 + (Math.sin(time * 5) + 1) * 0.3;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(46.5, winH - 40, 1, 5);
      ctx.fillStyle = `rgba(239, 68, 68, ${beaconAlpha})`;
      ctx.beginPath();
      ctx.arc(47, winH - 41, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Pista lejana con marcas centrales y luces baliza parpadeando rítmicamente
      const tarmacGrad = ctx.createLinearGradient(0, winH - 12, 0, winH);
      tarmacGrad.addColorStop(0, '#64748b');
      tarmacGrad.addColorStop(1, '#475569');
      ctx.fillStyle = tarmacGrad;
      ctx.fillRect(b.minX - 2, winH - 12, b.width + 4, 12);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.5)';
      for (let rx = Math.floor(b.minX / 26) * 26 + 8; rx < b.maxX; rx += 26) {
        ctx.fillRect(rx, winH - 7.5, 13, 1.6);
      }
      for (let i = 0; i < 7; i += 1) {
        const lx = 26 + i * 52;
        const blink = 0.35 + (Math.sin(time * 4 - i * 0.7) + 1) * 0.32;
        ctx.fillStyle = `rgba(253, 224, 71, ${blink})`;
        ctx.beginPath();
        ctx.arc(lx, winH - 4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Avión comercial 3D detallado despegando suavemente por el ventanal con estela
      const planeX = ((time * 26) % (width + 130)) - 65;
      const planeY = 26 - Math.sin(Math.max(0, Math.min(1, (planeX + 40) / (width + 80))) * Math.PI) * 8;
      const planeImg = this.getPropSprite('airplane_window');

      // Estela suave de condensación detrás del motor/alas
      const trailG = ctx.createLinearGradient(planeX - 78, planeY + 4, planeX - 18, planeY + 2);
      trailG.addColorStop(0, 'rgba(255, 255, 255, 0)');
      trailG.addColorStop(1, 'rgba(255, 255, 255, 0.55)');
      ctx.strokeStyle = trailG;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(planeX - 78, planeY + 5);
      ctx.lineTo(planeX - 16, planeY + 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(planeX, planeY);
      ctx.rotate(-0.07);
      if (planeImg) {
        ctx.drawImage(planeImg, -33, -16, 66, 32);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 5.5, -0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Reflejo diagonal suave sobre el cristal + marcos metálicos extendidos de borde a borde
      const glassShine = ((time * 16) % (width + 120)) - 60;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(glassShine, winTop);
      ctx.lineTo(glassShine + 26, winTop);
      ctx.lineTo(glassShine + 8, winH);
      ctx.lineTo(glassShine - 18, winH);
      ctx.closePath();
      ctx.fill();

      const frameGrad = ctx.createLinearGradient(0, winH - 5, 0, winH + 5);
      frameGrad.addColorStop(0, '#94a3b8');
      frameGrad.addColorStop(0.5, '#f8fafc');
      frameGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = frameGrad;
      ctx.fillRect(b.minX - 2, winH - 4, b.width + 4, 8);
      for (let x = 90; x < width; x += 90) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.fillRect(x - 2.5, winTop, 5, winH - winTop);
      }
    }
  }

  // ===== Camino orgánico integrado =====

  drawIntegratedPath(ctx, pathGeometry, sceneTheme, themeId) {
    const pts = pathGeometry.points;
    if (pts.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.traceOrganicPath(ctx, pts, 28);
    ctx.strokeStyle = sceneTheme.pathColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 42;
    ctx.stroke();

    ctx.globalAlpha = themeId === 'airport' ? 0.52 : 0.7;
    ctx.lineWidth = 30;
    ctx.stroke();

    ctx.strokeStyle = sceneTheme.pathLight || sceneTheme.pathColor;
    ctx.globalAlpha = themeId === 'airport' ? 0.44 : 0.54;
    ctx.lineWidth = 17;
    ctx.stroke();

    ctx.globalAlpha = 1;
    const step = 28;
    for (let d = 14; d < pathGeometry.totalLength - 14; d += step) {
      const sample = samplePathAtDistance(pathGeometry, d);
      const jitterX = Math.sin(d * 0.37) * 7;
      const jitterY = Math.cos(d * 0.51) * 5;

      if (themeId === 'beach') {
        ctx.fillStyle = 'rgba(176, 121, 52, 0.22)';
        ctx.beginPath();
        ctx.ellipse(sample.x + jitterX, sample.y + jitterY, 4.5, 3, sample.angle, 0, Math.PI * 2);
        ctx.fill();
      } else if (themeId === 'forest') {
        ctx.fillStyle = d % 56 === 14 ? 'rgba(254, 249, 195, 0.28)' : 'rgba(120, 82, 46, 0.22)';
        ctx.beginPath();
        ctx.arc(sample.x + jitterX, sample.y + jitterY, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (themeId === 'playground') {
        ctx.fillStyle = 'rgba(255, 250, 240, 0.46)';
        ctx.beginPath();
        ctx.ellipse(sample.x + jitterX * 0.4, sample.y + jitterY * 0.4, 7.5, 5, sample.angle, 0, Math.PI * 2);
        ctx.fill();
      } else if (themeId === 'airport') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.beginPath();
        ctx.arc(sample.x, sample.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawPathFlowMotes(ctx, pathGeometry, sceneTheme, time) {
    const moteSpacing = 68;
    const travel = (time * 28) % moteSpacing;
    for (let d = travel; d < pathGeometry.totalLength - 16; d += moteSpacing) {
      const sample = samplePathAtDistance(pathGeometry, d);
      const glow = ctx.createRadialGradient(sample.x, sample.y, 0.5, sample.x, sample.y, 6);
      glow.addColorStop(0, sceneTheme.pathGlow || 'rgba(255, 255, 255, 0.65)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sample.x, sample.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ===== Soportes 3D realistas-toon de la meta =====

  drawGoalProp(ctx, goalProp, pos, time) {
    const propImg = this.getPropSprite(goalProp);
    ctx.save();
    ctx.translate(pos.x, pos.y);

    if (propImg) {
      if (goalProp === 'beach_towel') {
        ctx.drawImage(propImg, -56, -38, 112, 81);
      } else if (goalProp === 'folding_chair') {
        ctx.drawImage(propImg, -48, -46, 96, 84);
      } else if (goalProp === 'wooden_bench') {
        ctx.drawImage(propImg, -58, -42, 116, 84);
      } else if (goalProp === 'foil_window') {
        ctx.drawImage(propImg, -56, -40, 112, 84);
        // Sutil reflejo móvil de sol deslizándose por los pliegues del aluminio
        const glintX = Math.sin(time * 2.0) * 26;
        const glint = ctx.createRadialGradient(glintX, -8, 1, glintX, -8, 22);
        glint.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
        glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glint;
        ctx.beginPath();
        ctx.arc(glintX, -8, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Fallback mínimo si no cargara el sprite
    this.fillSoftShadow(ctx, 2, 6, 46, 24, 0.24);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(-42, -20, 84, 40, 10);
    ctx.fill();
    ctx.restore();
  }

  // ===== Bocata 3D =====

  drawBocata(ctx, pos, lives, maxLives, time) {
    const b = this.theme.bocata;
    const customSprite = this.sprites.get(b.spritePath);
    const isDanger = lives <= Math.max(2, Math.floor((maxLives || 10) * 0.3));
    const pulse = 1 + Math.sin(time * (isDanger ? 5.2 : 3)) * (isDanger ? 0.042 : 0.028);

    ctx.save();
    ctx.translate(pos.x, pos.y - 3);

    if (isDanger) {
      const alertAlpha = 0.22 + 0.16 * (0.5 + 0.5 * Math.sin(time * 5.2));
      const alertHalo = ctx.createRadialGradient(0, 0, 12, 0, 0, 44);
      alertHalo.addColorStop(0, `rgba(248, 113, 113, ${alertAlpha.toFixed(2)})`);
      alertHalo.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = alertHalo;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(pulse, pulse);

    if (customSprite) {
      this.fillSoftShadow(ctx, 0, 12, 30, 12, 0.34);
      ctx.drawImage(customSprite, -33, -29, 66, 58);
    } else {
      this.fillSoftShadow(ctx, 0, 10, 29, 12, 0.3);
      const topBread = ctx.createRadialGradient(-8, -13, 3, 0, -7, 28);
      topBread.addColorStop(0, b.breadTopLight);
      topBread.addColorStop(0.58, b.breadColor);
      topBread.addColorStop(1, b.breadShadow);
      ctx.fillStyle = topBread;
      ctx.beginPath();
      ctx.roundRect(-25, -14, 50, 24, 10);
      ctx.fill();
    }

    const badgeG = ctx.createLinearGradient(0, 14, 0, 30);
    badgeG.addColorStop(0, '#78350f');
    badgeG.addColorStop(1, '#451a03');
    ctx.fillStyle = badgeG;
    ctx.beginPath();
    ctx.roundRect(-29, 15, 58, 16, 8);
    ctx.fill();

    // Miniatura real del bocata (o corazoncito 3D) junto a la vida en lugar de emoji
    if (customSprite) {
      ctx.drawImage(customSprite, -24, 16.5, 14, 13);
    } else {
      this.fillSoftSphere(ctx, -17, 23, 4.2, '#fda4af', '#ef4444', '#991b1b');
    }

    ctx.fillStyle = lives <= 3 ? '#fecaca' : '#fef08a';
    ctx.font = '700 9.5px Fredoka, "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${lives}/${maxLives}`, 7, 23.5);

    ctx.restore();
  }

  drawTowerSlots(ctx, slots, engine, uiState) {
    const slotRadius = engine.config.gameplay.slotRadiusPx || 20;
    const selectedSlotId = uiState.selectedSlotId || null;
    const hasBrush = Boolean(uiState.previewTowerDefId);
    const time = engine.elapsedTime || 0;
    const pulse = 0.5 + Math.sin(time * 3.2) * 0.5;

    for (const slot of slots) {
      if (slot.towerId) continue;

      const isSelected = slot.id === selectedSlotId;
      const active = isSelected || hasBrush;
      const ringRx = slotRadius * (isSelected ? 0.88 : hasBrush ? 0.82 : 0.76);
      const orbitRot = time * (isSelected ? 1.55 : hasBrush ? 1.05 : 0.42) + slot.normX * 3.1;
      const floatY = -1 + Math.sin(time * 2.8 + slot.normX * 4 + slot.normY * 2) * (active ? 1.6 : 1.0);

      ctx.save();
      ctx.translate(slot.x, slot.y);

      // Halo sutil integrado directamente en el terreno (sin peana sólida que tape arena/césped/suelo)
      const groundAura = ctx.createRadialGradient(0, 1, 2, 0, 1, slotRadius * (active ? 1.35 : 0.98));
      if (isSelected) {
        groundAura.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
        groundAura.addColorStop(0.55, 'rgba(251, 191, 36, 0.22)');
        groundAura.addColorStop(1, 'rgba(251, 191, 36, 0)');
      } else if (hasBrush) {
        groundAura.addColorStop(0, `rgba(254, 240, 138, ${(0.28 + pulse * 0.16).toFixed(2)})`);
        groundAura.addColorStop(0.6, 'rgba(245, 158, 11, 0.1)');
        groundAura.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else {
        groundAura.addColorStop(0, 'rgba(255, 250, 235, 0.24)');
        groundAura.addColorStop(0.65, 'rgba(120, 68, 22, 0.12)');
        groundAura.addColorStop(1, 'rgba(120, 68, 22, 0)');
      }
      ctx.fillStyle = groundAura;
      ctx.beginPath();
      ctx.ellipse(0, 1, slotRadius * (active ? 1.35 : 0.98), slotRadius * (active ? 0.96 : 0.68), 0, 0, Math.PI * 2);
      ctx.fill();

      // Anillo segmentado luminoso en perspectiva 3/4 sobre el suelo
      ctx.save();
      ctx.translate(0, 1.5);
      ctx.scale(1, 0.68);
      ctx.rotate(orbitRot);

      const arcCount = 4;
      const span = 0.96;
      const step = (Math.PI * 2) / arcCount;

      // Sombra suave bajo los trazos para contrastar también sobre arena blanca o baldosa clara
      ctx.strokeStyle = isSelected ? 'rgba(120, 53, 15, 0.42)' : 'rgba(62, 32, 10, 0.28)';
      ctx.lineWidth = active ? 3.1 : 2.3;
      ctx.lineCap = 'round';
      for (let i = 0; i < arcCount; i += 1) {
        const a0 = i * step;
        ctx.beginPath();
        ctx.arc(0, 1.8, ringRx, a0, a0 + span);
        ctx.stroke();
      }

      ctx.strokeStyle = isSelected
        ? '#fef08a'
        : hasBrush
          ? `rgba(254, 240, 138, ${(0.78 + pulse * 0.22).toFixed(2)})`
          : `rgba(255, 252, 242, ${(0.58 + pulse * 0.22).toFixed(2)})`;
      ctx.lineWidth = active ? 2.4 : 1.85;
      for (let i = 0; i < arcCount; i += 1) {
        const a0 = i * step;
        ctx.beginPath();
        ctx.arc(0, 0, ringRx, a0, a0 + span);
        ctx.stroke();
      }
      ctx.restore();

      // Signo (+) flotante y translúcido en el centro sin base maciza debajo
      ctx.save();
      ctx.translate(0, floatY);

      const plusArm = active ? 5.6 : 4.7;
      const plusThick = active ? 3.1 : 2.6;
      ctx.fillStyle = isSelected ? 'rgba(120, 53, 15, 0.48)' : 'rgba(62, 32, 10, 0.34)';
      ctx.beginPath();
      ctx.roundRect(-plusArm, -plusThick * 0.5 + 1.2, plusArm * 2, plusThick, plusThick * 0.5);
      ctx.roundRect(-plusThick * 0.5, -plusArm + 1.2, plusThick, plusArm * 2, plusThick * 0.5);
      ctx.fill();

      ctx.fillStyle = isSelected
        ? '#fffbeb'
        : hasBrush
          ? '#fef08a'
          : `rgba(255, 253, 244, ${(0.78 + pulse * 0.2).toFixed(2)})`;
      ctx.beginPath();
      ctx.roundRect(-plusArm, -plusThick * 0.5, plusArm * 2, plusThick, plusThick * 0.5);
      ctx.roundRect(-plusThick * 0.5, -plusArm, plusThick, plusArm * 2, plusThick * 0.5);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }
  }

  drawAtmosphericLighting(ctx, themeId, width, height, time, bounds = null) {
    const b = bounds || { minX: 0, minY: 0, width, height };
    const sunColor =
      themeId === 'airport'
        ? 'rgba(255, 255, 255, 0.1)'
        : themeId === 'beach'
          ? 'rgba(255, 247, 200, 0.16)'
          : 'rgba(254, 249, 195, 0.12)';

    const sway = Math.sin(time * 0.6) * 14;
    const sunGlow = ctx.createRadialGradient(
      width * 0.18 + sway,
      height * 0.08,
      10,
      width * 0.18 + sway,
      height * 0.08,
      width * 0.92
    );
    sunGlow.addColorStop(0, sunColor);
    sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(b.minX - 2, b.minY - 2, b.width + 4, b.height + 4);
  }

  drawQaOverlay(ctx, engine) {
    ctx.save();
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';

    for (const slot of engine.slots) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(slot.x - 30, slot.y + 15, 60, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`${slot.id} (${slot.normX.toFixed(2)},${slot.normY.toFixed(2)})`, slot.x, slot.y + 25);
    }

    for (let i = 0; i < engine.pathGeometry.points.length; i += 1) {
      const pt = engine.pathGeometry.points[i];
      this.fillSoftSphere(ctx, pt.x, pt.y, 4.5, '#fda4af', '#f43f5e', '#9f1239');
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`W${i}`, pt.x + 12, pt.y - 4);
    }
    ctx.restore();
  }
}
