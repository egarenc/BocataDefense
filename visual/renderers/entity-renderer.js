/**
 * Renderizador 3D suave sin perfilados (estilo Moana / Inside Out) para:
 * - Torres redondeadas sobre pedestales de madera pulida.
 * - Proyectiles únicos y detallados para cada torre (chorro de agua, ráfaga de viento,
 *   nube de burbujas de spray y trozo de pan crujiente con migas).
 * - Enemigos expresivos, volumétricos y sin líneas oscuras de contorno.
 */

const ENEMY_RIG_SPECS = {
  ant: {
    leftLeg: { x0: 0.2, y0: 0.65, x1: 0.5, y1: 0.99, px: 0.41, py: 0.68, fade: { top: 0.24, right: 0.16 } },
    rightLeg: { x0: 0.49, y0: 0.65, x1: 0.8, y1: 0.99, px: 0.52, py: 0.68, fade: { top: 0.24, left: 0.16 } },
    body: { x0: 0.16, y0: 0.02, x1: 0.84, y1: 0.77, px: 0.5, py: 0.5, fade: { bottom: 0.16 } }
  },
  seagull: {
    leftWing: { x0: 0.02, y0: 0.22, x1: 0.4, y1: 0.56, px: 0.37, py: 0.48, fade: { right: 0.22, bottom: 0.12 } },
    rightWing: { x0: 0.57, y0: 0.22, x1: 0.98, y1: 0.56, px: 0.6, py: 0.46, fade: { left: 0.22, bottom: 0.12 } },
    body: {
      x0: 0.25,
      y0: 0.34,
      x1: 0.73,
      y1: 0.76,
      px: 0.5,
      py: 0.52,
      fade: { left: 0.08, right: 0.16 },
      eraseEllipses: [
        { cx: 0.23, cy: 0.34, rx: 0.16, ry: 0.13 },
        { cx: 0.75, cy: 0.36, rx: 0.2, ry: 0.14 }
      ]
    }
  },
  pigeon: {
    leftLeg: { x0: 0.34, y0: 0.76, x1: 0.52, y1: 0.98, px: 0.44, py: 0.79, fade: { top: 0.25 } },
    rightLeg: { x0: 0.54, y0: 0.76, x1: 0.8, y1: 0.98, px: 0.62, py: 0.79, fade: { top: 0.25 } },
    wing: { x0: 0.06, y0: 0.38, x1: 0.5, y1: 0.79, px: 0.4, py: 0.46, fade: { right: 0.2, top: 0.15 } },
    body: {
      x0: 0.14,
      y0: 0.35,
      x1: 0.92,
      y1: 0.84,
      px: 0.52,
      py: 0.58,
      fade: { top: 0.14, bottom: 0.18 },
      eraseEllipses: [{ cx: 0.25, cy: 0.58, rx: 0.16, ry: 0.18 }]
    },
    head: { x0: 0.36, y0: 0.03, x1: 0.84, y1: 0.46, px: 0.58, py: 0.41, fade: { bottom: 0.24 } }
  },
  hungry_dog: {
    tail: { x0: 0.04, y0: 0.16, x1: 0.29, y1: 0.54, px: 0.24, py: 0.48, fade: { right: 0.22, bottom: 0.18 } },
    backLegs: { x0: 0.04, y0: 0.62, x1: 0.47, y1: 0.87, px: 0.28, py: 0.66, fade: { top: 0.24, right: 0.14 } },
    frontLegs: { x0: 0.46, y0: 0.58, x1: 0.94, y1: 0.95, px: 0.62, py: 0.64, fade: { top: 0.24, left: 0.14 } },
    body: {
      x0: 0.16,
      y0: 0.07,
      x1: 0.96,
      y1: 0.72,
      px: 0.56,
      py: 0.46,
      fade: { bottom: 0.18, left: 0.1 },
      eraseEllipses: [{ cx: 0.16, cy: 0.34, rx: 0.12, ry: 0.17 }]
    },
    ear: { x0: 0.32, y0: 0.12, x1: 0.52, y1: 0.37, px: 0.46, py: 0.16, fade: { top: 0.22, left: 0.12, right: 0.16 } }
  },
  squirrel: {
    tail: { x0: 0.52, y0: 0.04, x1: 0.97, y1: 0.72, px: 0.6, py: 0.62, fade: { left: 0.2, bottom: 0.16 } },
    frontLegs: { x0: 0.03, y0: 0.62, x1: 0.46, y1: 0.96, px: 0.38, py: 0.68, fade: { top: 0.24, right: 0.18 } },
    backLegs: { x0: 0.5, y0: 0.62, x1: 0.92, y1: 0.92, px: 0.62, py: 0.66, fade: { top: 0.24, left: 0.18 } },
    body: {
      x0: 0.07,
      y0: 0.14,
      x1: 0.68,
      y1: 0.78,
      px: 0.38,
      py: 0.48,
      fade: { bottom: 0.18, right: 0.14 },
      eraseEllipses: [{ cx: 0.74, cy: 0.36, rx: 0.22, ry: 0.3 }]
    }
  },
  hungry_tourist: {
    leftLeg: { x0: 0.26, y0: 0.75, x1: 0.48, y1: 0.98, px: 0.38, py: 0.78, fade: { top: 0.22 } },
    rightLeg: { x0: 0.54, y0: 0.7, x1: 0.8, y1: 0.97, px: 0.64, py: 0.74, fade: { top: 0.22 } },
    iceArm: { x0: 0.67, y0: 0.23, x1: 0.88, y1: 0.56, px: 0.71, py: 0.44, fade: { left: 0.2 } },
    body: {
      x0: 0.14,
      y0: 0.04,
      x1: 0.74,
      y1: 0.81,
      px: 0.48,
      py: 0.46,
      fade: { bottom: 0.12, right: 0.1 },
      eraseEllipses: [{ cx: 0.79, cy: 0.39, rx: 0.12, ry: 0.17 }]
    }
  }
};

export class EntityRenderer {
  constructor(themeManifest, spriteLoader) {
    this.theme = themeManifest;
    this.sprites = spriteLoader;
    this.flyingCoins = [];
    this.enemyRigCache = new Map();
  }

  clearFlyingCoins() {
    this.flyingCoins = [];
  }

  spawnFlyingCoins(startX, startY, targetX, targetY, reward, onArrive = null, enemyDefId = null) {
    const startFlight = enemyDefId ? this.theme.enemies[enemyDefId]?.flightHeight || 0 : 0;
    const count = reward >= 50 ? 5 : reward >= 20 ? 3 : reward >= 12 ? 2 : 1;

    for (let i = 0; i < count; i += 1) {
      const spreadX = (i - (count - 1) / 2) * 14 + (Math.random() - 0.5) * 8;
      const spreadY = (Math.random() - 0.5) * 10;
      const p0 = {
        x: startX + spreadX * 0.35,
        y: startY - startFlight + spreadY * 0.35
      };
      this.flyingCoins.push({
        p0,
        ctrl: {
          x: (p0.x + targetX) * 0.5 + spreadX * 1.45,
          y: Math.min(p0.y, targetY) - 24 - Math.abs(spreadY)
        },
        target: { x: targetX, y: targetY },
        elapsed: 0,
        delay: i * 0.055,
        duration: 0.46 + i * 0.04,
        phase: Math.random() * Math.PI * 2,
        onArrive
      });
    }

    if (this.flyingCoins.length > 48) {
      this.flyingCoins.splice(0, this.flyingCoins.length - 48);
    }
  }

  updateFlyingCoins(dt) {
    if (this.flyingCoins.length === 0) return;
    const step = Math.min(Math.max(0, dt || 0), 0.1);
    for (let i = this.flyingCoins.length - 1; i >= 0; i -= 1) {
      const coin = this.flyingCoins[i];
      coin.elapsed += step;
      if (coin.elapsed >= coin.delay + coin.duration) {
        if (typeof coin.onArrive === 'function') {
          coin.onArrive();
        }
        this.flyingCoins.splice(i, 1);
      }
    }
  }

  drawFlyingCoins(ctx) {
    if (this.flyingCoins.length === 0) return;
    for (const coin of this.flyingCoins) {
      if (coin.elapsed < coin.delay) continue;
      const t = Math.min(1, (coin.elapsed - coin.delay) / coin.duration);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const omt = 1 - e;
      const x = omt * omt * coin.p0.x + 2 * omt * e * coin.ctrl.x + e * e * coin.target.x;
      const y = omt * omt * coin.p0.y + 2 * omt * e * coin.ctrl.y + e * e * coin.target.y;

      // Estela cálida detrás de la moneda volando
      if (t > 0.06 && t < 0.96) {
        const prevE = Math.max(0, e - 0.08);
        const prevOmt = 1 - prevE;
        const tx = prevOmt * prevOmt * coin.p0.x + 2 * prevOmt * prevE * coin.ctrl.x + prevE * prevE * coin.target.x;
        const ty = prevOmt * prevOmt * coin.p0.y + 2 * prevOmt * prevE * coin.ctrl.y + prevE * prevE * coin.target.y;
        const trail = ctx.createRadialGradient(tx, ty, 0.5, tx, ty, 7);
        trail.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        trail.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = trail;
        ctx.beginPath();
        ctx.arc(tx, ty, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      const popScale = t < 0.2 ? 0.65 + (t / 0.2) * 0.45 : 1.1 - (t - 0.2) * 0.32;
      const spinX = Math.max(0.28, Math.abs(Math.cos(t * Math.PI * 3.5 + coin.phase)));

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(popScale * spinX, popScale);
      this.fillSoftSphere(ctx, 0, 0, 6.2, '#fffbeb', '#facc15', '#b45309');
      ctx.fillStyle = 'rgba(255, 251, 235, 0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawEntities(ctx, engine, uiState = {}) {
    this.drawSelectedRange(ctx, engine, uiState);

    // Pasada 1: sombras suaves sobre el terreno (aves y saltadores separados de su sombra)
    for (const tower of engine.towers) {
      this.fillSoftShadow(ctx, tower.x + 1, tower.y + 11, 22, 13, 0.32);
    }
    for (const enemy of engine.enemies) {
      const flightHeight = this.theme.enemies[enemy.defId]?.flightHeight || 0;
      const gait = this.computeEnemyGaitState(enemy, flightHeight);
      if (flightHeight > 0) {
        this.fillSoftShadow(
          ctx,
          enemy.x + 2,
          enemy.y + enemy.radius * 0.8 + 4,
          enemy.radius * 0.78 * gait.shadowScale,
          enemy.radius * 0.4 * gait.shadowScale,
          0.2
        );
      } else {
        this.fillSoftShadow(
          ctx,
          enemy.x + 1,
          enemy.y + enemy.radius * 0.72,
          enemy.radius * 0.95 * gait.shadowScale,
          enemy.radius * 0.5 * gait.shadowScale,
          0.25 * (0.65 + 0.35 * gait.shadowScale)
        );
      }
    }

    // Pasada 2: ordenación por profundidad (Y-sorting) entre meta+bocata, torres y enemigos
    const renderItems = [];
    if (typeof uiState.drawGoalAtDepth === 'function' && engine.goalPosition) {
      renderItems.push({
        kind: 'goal',
        sortY: engine.goalPosition.y + 6,
        tieOrder: 0
      });
    }
    for (const tower of engine.towers) {
      renderItems.push({
        kind: 'tower',
        sortY: tower.y + 10,
        tieOrder: 1,
        tower
      });
    }
    for (const enemy of engine.enemies) {
      const isFlying = (this.theme.enemies[enemy.defId]?.flightHeight || 0) > 0;
      renderItems.push({
        kind: 'enemy',
        sortY: enemy.y + (enemy.isBoss ? 12 : isFlying ? 18 : 7),
        tieOrder: 2,
        enemy
      });
    }
    renderItems.sort((a, b) => (a.sortY - b.sortY) || (a.tieOrder - b.tieOrder));

    for (const item of renderItems) {
      if (item.kind === 'goal') {
        uiState.drawGoalAtDepth(ctx);
      } else if (item.kind === 'tower') {
        this.drawTower(ctx, item.tower, engine, uiState.selectedTowerUid === item.tower.uid, true);
      } else if (item.kind === 'enemy') {
        this.drawEnemy(ctx, item.enemy, engine.elapsedTime, true);
      }
    }

    for (const proj of engine.projectiles) {
      this.drawProjectile(ctx, proj, engine.elapsedTime, engine);
    }

    this.drawEffects(ctx, engine.effects);
    this.drawFlyingCoins(ctx);
  }

  // ===== Primitivas suaves sin contornos =====

  fillSoftSphere(ctx, x, y, r, lightCol, midCol, darkCol) {
    const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.08, x, y, r);
    g.addColorStop(0, lightCol);
    g.addColorStop(0.55, midCol);
    g.addColorStop(1, darkCol);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  fillSoftShadow(ctx, x, y, rx, ry, alpha = 0.24) {
    const maxR = Math.max(rx, ry);
    const g = ctx.createRadialGradient(x, y, maxR * 0.1, x, y, maxR);
    g.addColorStop(0, `rgba(24, 18, 14, ${alpha})`);
    g.addColorStop(1, 'rgba(24, 18, 14, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGlossyEyes(ctx, x1, y1, x2, y2, r = 2.4) {
    for (const [ex, ey] of [
      [x1, y1],
      [x2, y2]
    ]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(ex, ey - r * 0.2, r * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.25, ey - r * 0.42, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ===== Rango suave (luminoso, sin trazo técnico duro) =====

  drawSelectedRange(ctx, engine, uiState) {
    if (uiState.selectedTowerUid) {
      const tower = engine.getTowerById(uiState.selectedTowerUid);
      if (tower) {
        const stats = engine.getTowerCurrentStats(tower);
        this.drawSoftRangeAura(ctx, tower.x, tower.y, stats.range, '56, 189, 248');
      }
      return;
    }

    if (uiState.selectedSlotId) {
      const slot = engine.getSlotById(uiState.selectedSlotId);
      const def = uiState.previewTowerDefId ? engine.towersById[uiState.previewTowerDefId] : null;
      if (slot && !slot.towerId) {
        const previewRange = def ? def.levels[0].range : 96;
        this.drawSoftRangeAura(ctx, slot.x, slot.y, previewRange, '251, 191, 36');
      }
    }
  }

  drawSoftRangeAura(ctx, x, y, radius, rgb) {
    ctx.save();
    const grad = ctx.createRadialGradient(x, y, radius * 0.15, x, y, radius);
    grad.addColorStop(0, `rgba(${rgb}, 0.04)`);
    grad.addColorStop(0.84, `rgba(${rgb}, 0.14)`);
    grad.addColorStop(0.96, `rgba(${rgb}, 0.36)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ===== Torres 3D redondeadas =====

  drawTowerPedestal(ctx, levelNumber, elapsedTime) {
    const tier = Math.max(1, Math.min(3, levelNumber));
    const rx = tier === 1 ? 20 : tier === 2 ? 21.5 : 23.5;
    const ry = tier === 1 ? 11.5 : tier === 2 ? 12.5 : 13.5;
    const baseY = 9.2;

    if (tier === 3) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.4);
      const aura = ctx.createRadialGradient(0, baseY + 1, 10, 0, baseY + 1, 29);
      aura.addColorStop(0, `rgba(253, 224, 71, ${(0.28 + pulse * 0.16).toFixed(2)})`);
      aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, baseY + 1, 29, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Canto inferior biselado del pedestal
    const skirtGrad = ctx.createLinearGradient(-rx, baseY, rx, baseY + 4);
    if (tier === 1) {
      skirtGrad.addColorStop(0, '#78350f');
      skirtGrad.addColorStop(0.5, '#5c2e0e');
      skirtGrad.addColorStop(1, '#3e1e09');
    } else if (tier === 2) {
      skirtGrad.addColorStop(0, '#64748b');
      skirtGrad.addColorStop(0.5, '#475569');
      skirtGrad.addColorStop(1, '#334155');
    } else {
      skirtGrad.addColorStop(0, '#d97706');
      skirtGrad.addColorStop(0.5, '#b45309');
      skirtGrad.addColorStop(1, '#78350f');
    }
    ctx.fillStyle = skirtGrad;
    ctx.beginPath();
    ctx.ellipse(0, baseY + 3.4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Superficie superior redondeada estilo Pixar
    const topGrad = ctx.createRadialGradient(-rx * 0.3, baseY - ry * 0.35, 2, 0, baseY, rx + 2);
    if (tier === 1) {
      topGrad.addColorStop(0, '#f3ca8c');
      topGrad.addColorStop(0.6, '#c27b3c');
      topGrad.addColorStop(1, '#854d1e');
    } else if (tier === 2) {
      topGrad.addColorStop(0, '#f8fafc');
      topGrad.addColorStop(0.55, '#cbd5e1');
      topGrad.addColorStop(1, '#64748b');
    } else {
      topGrad.addColorStop(0, '#fef9c3');
      topGrad.addColorStop(0.5, '#facc15');
      topGrad.addColorStop(1, '#d97706');
    }
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(0, baseY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anillo interior y detalles metálicos/dorados por nivel
    ctx.fillStyle =
      tier === 1
        ? 'rgba(120, 53, 15, 0.25)'
        : tier === 2
          ? 'rgba(14, 165, 233, 0.24)'
          : 'rgba(180, 83, 9, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, baseY + 0.3, rx * 0.78, ry * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    if (tier >= 2) {
      ctx.strokeStyle =
        tier === 2 ? 'rgba(224, 242, 254, 0.85)' : 'rgba(255, 251, 235, 0.92)';
      ctx.lineWidth = tier === 3 ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.ellipse(0, baseY - 0.2, rx * 0.88, ry * 0.84, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (tier === 3) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, baseY, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const rivetOffsets = [
        [-rx * 0.72, -ry * 0.2],
        [rx * 0.72, -ry * 0.2],
        [-rx * 0.45, ry * 0.6],
        [rx * 0.45, ry * 0.6]
      ];
      for (const [rvX, rvY] of rivetOffsets) {
        this.fillSoftSphere(
          ctx,
          rvX,
          baseY + rvY,
          tier === 3 ? 2.1 : 1.8,
          '#ffffff',
          tier === 3 ? '#fef08a' : '#e2e8f0',
          tier === 3 ? '#b45309' : '#475569'
        );
      }
    }
  }

  drawMiniStar(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const sx = cx + Math.cos(angle) * r;
      const sy = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
    grad.addColorStop(0, '#fffbeb');
    grad.addColorStop(0.5, '#fde047');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  drawTowerLevelBadge(ctx, levelNumber) {
    const count = Math.max(1, Math.min(3, levelNumber));
    const pillW = 10 + count * 9.5;
    const pillH = 10.5;
    const py = 19.8;
    const r = pillH / 2;
    const x0 = -pillW / 2;
    const y0 = py - pillH / 2;

    // Broche cálido de madera oscura en el frente del pedestal
    ctx.fillStyle = 'rgba(54, 24, 8, 0.9)';
    ctx.beginPath();
    ctx.roundRect(x0, y0, pillW, pillH, r);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 237, 213, 0.22)';
    ctx.beginPath();
    ctx.roundRect(x0 + 1, y0 + 0.8, pillW - 2, pillH * 0.42, r * 0.7);
    ctx.fill();

    for (let i = 0; i < count; i += 1) {
      const offsetX = (i - (count - 1) / 2) * 9;
      this.drawMiniStar(ctx, offsetX, py, 4.1, 1.9);
    }
  }

  drawTower(ctx, tower, engine, isSelected, skipShadow = false) {
    const visual = this.theme.towers[tower.defId] || {
      primaryLight: '#7dd3fc',
      primaryColor: '#0ea5e9',
      primaryDark: '#0369a1',
      accentColor: '#fde047'
    };
    const customSprite = this.sprites.get(visual.spritePath);
    const levelNumber = tower.levelIndex + 1;
    const elapsedTime = engine ? engine.elapsedTime : 0;

    ctx.save();
    ctx.translate(tower.x, tower.y);

    // Aura dorada suave cuando está seleccionada
    if (isSelected) {
      const halo = ctx.createRadialGradient(0, 4, 14, 0, 4, 31);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(0, 5, 31, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sombra suave bajo la torre si se invoca de forma aislada
    if (!skipShadow) {
      this.fillSoftShadow(ctx, 1, 11, 22, 13, 0.32);
    }

    // Pequeño rebote elástico al colocar o mejorar la torre
    if (tower.spawnAnim > 0) {
      const p = 1 - tower.spawnAnim;
      const overshoot = Math.sin(p * Math.PI) * 0.16;
      const popX = 0.74 + p * 0.26 + overshoot * 0.55;
      const popY = 0.7 + p * 0.3 + overshoot;
      const dropY = -Math.sin((1 - p) * Math.PI * 0.5) * 9;
      ctx.translate(0, dropY);
      ctx.scale(popX, popY);
    }

    // Pedestal sólido anclado al terreno (sin balanceo lateral)
    this.drawTowerPedestal(ctx, levelNumber, elapsedTime);

    if (customSprite) {
      // Sprite 3D en perspectiva 3/4: base firme sin aimTilt; voltea hacia el objetivo con retroceso elástico
      const facingLeft = Math.cos(tower.angle) < -0.05;
      const spriteSize = levelNumber === 1 ? 48 : levelNumber === 2 ? 52 : 56;
      const halfSize = spriteSize / 2;
      const anchorY = -5 - (spriteSize - 48) * 0.45;
      const scaleX = (facingLeft ? -1 : 1) * (1 - tower.recoil * 0.11);
      const scaleY = 1 + tower.recoil * 0.11;
      const kickX = -Math.cos(tower.angle) * tower.recoil * 3.2;
      const kickY = -Math.sin(tower.angle) * tower.recoil * 1.4 - tower.recoil * 1.2;

      ctx.save();
      ctx.translate(kickX, anchorY + kickY);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(customSprite, -halfSize, -halfSize, spriteSize, spriteSize);
      this.drawTowerSpriteAnimation(ctx, tower, spriteSize, elapsedTime);
      ctx.restore();

      // Destello breve en la boca al disparar
      if (tower.recoil > 0.65) {
        const flashT = (tower.recoil - 0.65) / 0.35;
        const mx = Math.cos(tower.angle) * 18;
        const my = -7 + Math.sin(tower.angle) * 14;
        const glowR = 9 + flashT * 7;
        const glow = ctx.createRadialGradient(mx, my, 1, mx, my, glowR);
        glow.addColorStop(0, `rgba(255, 255, 255, ${(0.85 * flashT).toFixed(2)})`);
        glow.addColorStop(0.5, visual.projectileLight || visual.accentColor || '#fde047');
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.save();
        ctx.globalAlpha = Math.min(1, flashT * 0.9);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      this.fillSoftSphere(ctx, 0, 1, 18.5, '#e8b574', '#b76c2a', '#6d3910');
      this.fillSoftSphere(ctx, 0, -1, 14.5, '#f6d5a3', '#d08b46', '#8d4d1a');

      // Cuerpo principal de la torre (orientado hacia el objetivo)
      ctx.save();
      ctx.rotate(tower.angle);
      const kick = -tower.recoil * 3.2;
      ctx.translate(kick, 0);

      if (tower.defId === 'water_gun') {
        // Pistola de agua redondeada brillante con depósito transparente
        const bodyG = ctx.createLinearGradient(0, -10, 0, 10);
        bodyG.addColorStop(0, visual.primaryLight);
        bodyG.addColorStop(0.55, visual.primaryColor);
        bodyG.addColorStop(1, visual.primaryDark);
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        ctx.roundRect(-10, -8.5, 22, 17, 8.5);
        ctx.fill();

        // Boquilla amarilla redondeada
        const nozzleG = ctx.createLinearGradient(8, -5, 20, 5);
        nozzleG.addColorStop(0, '#fef9c3');
        nozzleG.addColorStop(0.5, visual.accentColor);
        nozzleG.addColorStop(1, '#ca8a04');
        ctx.fillStyle = nozzleG;
        ctx.beginPath();
        ctx.roundRect(9, -4.5, 11.5, 9, 4.5);
        ctx.fill();

        // Depósito de burbuja de agua cristalina arriba con burbujas subiendo
        this.fillSoftSphere(ctx, -2, 0, 6.2, '#ffffff', '#bae6fd', '#0284c7');
        this.drawTowerWaterBubbles(ctx, -2, 0, 5.2, engine.elapsedTime, tower);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-4, -2, 2.5, 1.4, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (tower.defId === 'mini_fan') {
        // Ventilador de mano 3D mullido con aspas suaves girando
        this.fillSoftSphere(ctx, 0, 0, 12.5, visual.primaryLight, visual.primaryColor, visual.primaryDark);

        // Anillo exterior luminoso de aire
        ctx.save();
        ctx.rotate(engine.elapsedTime * 9.5);
        for (let i = 0; i < 4; i += 1) {
          ctx.rotate(Math.PI / 2);
          const bladeG = ctx.createLinearGradient(0, -3, 12, 3);
          bladeG.addColorStop(0, '#ffffff');
          bladeG.addColorStop(1, '#bae6fd');
          ctx.fillStyle = bladeG;
          ctx.beginPath();
          ctx.ellipse(6.5, 0, 6.5, 3.3, 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Centro brillante
        this.fillSoftSphere(ctx, 0, 0, 4.8, '#ffffff', '#e0f2fe', '#0284c7');
      } else if (tower.defId === 'repellent_spray') {
        // Bote de spray redondeado verde menta brillante con cabezal pulverizador
        this.fillSoftSphere(ctx, -2, 0, 11.5, visual.primaryLight, visual.primaryColor, visual.primaryDark);

        // Reflejo curvo tipo plástico 3D
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-5, -4, 4.5, 2.2, -0.6, 0, Math.PI * 2);
        ctx.fill();

        // Cabezal blanco suave
        const capG = ctx.createLinearGradient(4, -7, 16, 7);
        capG.addColorStop(0, '#ffffff');
        capG.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = capG;
        ctx.beginPath();
        ctx.roundRect(5, -6.5, 11, 13, 5.5);
        ctx.fill();

        // Boquilla coral brillante
        this.fillSoftSphere(ctx, 15, 0, 3.8, '#fda4af', '#f43f5e', '#9f1239');
      } else {
        // Cámara Súper Flash: cuerpo cálido redondeado con lente azul animada y reflector superior
        const camG = ctx.createLinearGradient(-10, -9, 10, 9);
        camG.addColorStop(0, '#fed7aa');
        camG.addColorStop(0.5, visual.primaryColor);
        camG.addColorStop(1, visual.primaryDark);
        ctx.fillStyle = camG;
        ctx.beginPath();
        ctx.roundRect(-10, -9, 18, 18, 6.5);
        ctx.fill();

        // Objetivo telescópico animado con zoom in/out
        const zoomOut = (0.5 + 0.5 * Math.sin(engine.elapsedTime * 2.8)) * 3.2;
        const lensG = ctx.createLinearGradient(4, -6, 17 + zoomOut, 6);
        lensG.addColorStop(0, '#fde68a');
        lensG.addColorStop(0.45, '#0284c7');
        lensG.addColorStop(1, '#38bdf8');
        ctx.fillStyle = lensG;
        ctx.beginPath();
        ctx.roundRect(5, -6, 10 + zoomOut, 12, 5);
        ctx.fill();

        this.fillSoftSphere(ctx, 14 + zoomOut, 0, 4.4, '#ffffff', '#bae6fd', '#0369a1');
        // Reflector superior de flash
        this.fillSoftSphere(
          ctx,
          0,
          -10,
          tower.recoil > 0.2 ? 6.2 : 4.2,
          '#ffffff',
          '#fef08a',
          '#d97706'
        );
      }
      ctx.restore();
    }

    // Estrellas de nivel en el broche frontal del pedestal
    this.drawTowerLevelBadge(ctx, levelNumber);

    // Flecha verde-dorada flotante en torres que se pueden mejorar ahora mismo
    const nextStats =
      engine && typeof engine.getTowerNextStats === 'function'
        ? engine.getTowerNextStats(tower)
        : null;
    const canBuild =
      engine && typeof engine.canBuildNow === 'function' ? engine.canBuildNow() : true;
    if (canBuild && nextStats && engine.coins >= nextStats.cost) {
      this.drawTowerUpgradeBadge(ctx, tower, levelNumber, elapsedTime);
    }

    ctx.restore();
  }

  drawTowerSpriteAnimation(ctx, tower, size, elapsedTime) {
    const id = tower.defId;
    if (id === 'water_gun') {
      // Esfera cristalina superior (0.396, 0.263): agua ondulante + burbujas subiendo
      const dx = -0.104 * size;
      const dy = -0.237 * size;
      const r = 0.158 * size;
      this.drawTowerWaterBubbles(ctx, dx, dy, r, elapsedTime, tower);
      return;
    }

    if (id === 'mini_fan') {
      // Aspas girando dentro de la tobera 3/4 + cubo azul delantero (0.643, 0.379) + estela de aire
      const hubX = 0.125 * size;
      const hubY = -0.112 * size;
      const capX = 0.143 * size;
      const capY = -0.121 * size;
      const rx = 0.155 * size;
      const ry = 0.21 * size;
      const spinSpeed = 11.5 + (tower.recoil || 0) * 18;
      const spinAngle = elapsedTime * spinSpeed + (tower.y || 0) * 0.05;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(hubX, hubY, rx, ry, -0.08, 0, Math.PI * 2);
      ctx.clip();

      // Fondo sombreado suave dentro de la carcasa para que las aspas giratorias resalten limpias
      const cavG = ctx.createRadialGradient(hubX, hubY, 1, hubX, hubY, ry);
      cavG.addColorStop(0, 'rgba(12, 74, 110, 0.62)');
      cavG.addColorStop(1, 'rgba(21, 94, 117, 0.45)');
      ctx.fillStyle = cavG;
      ctx.fillRect(hubX - rx - 2, hubY - ry - 2, rx * 2 + 4, ry * 2 + 4);

      ctx.save();
      ctx.translate(hubX, hubY);
      ctx.rotate(-0.08);
      ctx.scale(0.68, 1);
      ctx.rotate(spinAngle);

      const bladeR = ry * 0.92;
      for (let i = 0; i < 4; i += 1) {
        ctx.rotate(Math.PI / 2);
        const bg = ctx.createLinearGradient(0, -bladeR * 0.3, bladeR, bladeR * 0.3);
        bg.addColorStop(0, '#ecfeff');
        bg.addColorStop(0.55, '#67e8f9');
        bg.addColorStop(1, '#0891b2');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(bladeR * 0.48, -bladeR * 0.45, bladeR * 0.95, -bladeR * 0.08);
        ctx.quadraticCurveTo(bladeR * 0.65, bladeR * 0.38, 0, 0);
        ctx.fill();
      }

      // Halo sutil de velocidad en el borde de las aspas
      ctx.strokeStyle = 'rgba(236, 254, 255, 0.42)';
      ctx.lineWidth = Math.max(1, size * 0.025);
      ctx.beginPath();
      ctx.arc(0, 0, bladeR * 0.78, 0.1, 1.35);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // Domo central azul brillante sobre el eje de las aspas
      this.fillSoftSphere(ctx, capX, capY, 0.072 * size, '#e0f2fe', '#60a5fa', '#1d4ed8');

      // Onditas suaves de brisa saliendo por delante
      for (let w = 0; w < 2; w += 1) {
        const flow = (elapsedTime * 1.45 + w * 0.5 + (tower.x || 0) * 0.01) % 1;
        const wx = capX + 0.11 * size + flow * 0.15 * size;
        const wy = capY + (w === 0 ? -0.05 : 0.05) * size + Math.sin(elapsedTime * 7 + w) * 1.2;
        ctx.strokeStyle = `rgba(224, 242, 254, ${(0.72 * (1 - flow)).toFixed(2)})`;
        ctx.lineWidth = Math.max(1, size * 0.024);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wx - 2.5, wy - 1.5);
        ctx.quadraticCurveTo(wx + 1.5, wy, wx - 1.5, wy + 2);
        ctx.stroke();
      }
      return;
    }

    if (id === 'repellent_spray') {
      // Botella verde con hoja aromática y nubecitas de spray en la boquilla (0.636, 0.19)
      const glowPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.1 + (tower.x || 0) * 0.05);
      const leafG = ctx.createRadialGradient(-0.04 * size, 0.06 * size, 1, -0.04 * size, 0.06 * size, 0.18 * size);
      leafG.addColorStop(0, `rgba(187, 247, 208, ${(0.18 + glowPulse * 0.2).toFixed(2)})`);
      leafG.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = leafG;
      ctx.beginPath();
      ctx.arc(-0.04 * size, 0.06 * size, 0.18 * size, 0, Math.PI * 2);
      ctx.fill();

      const nx = 0.175 * size;
      const ny = -0.31 * size;
      const wisps = (tower.recoil || 0) > 0.2 ? 5 : 3;
      for (let i = 0; i < wisps; i += 1) {
        const cycle = (elapsedTime * (0.95 + (tower.recoil || 0) * 1.6) + i / wisps) % 1;
        const px = nx + cycle * (0.14 + (tower.recoil || 0) * 0.12) * size;
        const py = ny - cycle * 0.1 * size + Math.sin(cycle * 6 + i) * 1.4;
        const pr = (1.1 + cycle * 2.4) * (size / 50);
        ctx.save();
        ctx.globalAlpha = 0.78 * (1 - cycle);
        this.fillSoftSphere(ctx, px, py, pr, '#ffffff', '#bbf7d0', '#4ade80');
        ctx.restore();
      }
      return;
    }

    if (id === 'flash_camera') {
      // 1) Objetivo telescópico zoom in/out girando en (0.657, 0.672)
      const lx = 0.157 * size;
      const ly = 0.172 * size;
      const zoomPhase = elapsedTime * 2.6 + (tower.x || 0) * 0.04;
      const zoomCycle = 0.5 + 0.5 * Math.sin(zoomPhase);
      const focusRot = Math.sin(zoomPhase * 0.85) * 0.85 + elapsedTime * 0.45;
      const extend = zoomCycle * 0.06 * size;
      const cx = lx + extend * 0.86;
      const cy = ly + extend * 0.24;
      const rx = 0.118 * size * (0.94 + zoomCycle * 0.09);
      const ry = 0.158 * size * (0.94 + zoomCycle * 0.09);

      // Sombra proyectada por el objetivo al salir hacia delante
      ctx.fillStyle = 'rgba(15, 32, 48, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx - 0.015 * size, cy + 0.018 * size, rx * 1.06, ry * 1.04, -0.16, 0, Math.PI * 2);
      ctx.fill();

      // Anillo dorado estriado girando al enfocar
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.16);
      ctx.scale(0.75, 1);
      ctx.rotate(focusRot);
      const ringR = ry;
      const ringG = ctx.createRadialGradient(-ringR * 0.25, -ringR * 0.25, ringR * 0.2, 0, 0, ringR);
      ringG.addColorStop(0, '#fef9c3');
      ringG.addColorStop(0.65, '#f59e0b');
      ringG.addColorStop(1, '#92400e');
      ctx.fillStyle = ringG;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.fill();

      // Muescas del anillo de enfoque rotando
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
      ctx.lineWidth = Math.max(1, size * 0.022);
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * ringR * 0.76, Math.sin(a) * ringR * 0.76);
        ctx.lineTo(Math.cos(a) * ringR * 0.96, Math.sin(a) * ringR * 0.96);
        ctx.stroke();
      }

      // Bisel cyan del objetivo + cristal interior con iris animado
      this.fillSoftSphere(ctx, 0, 0, ringR * 0.78, '#7dd3fc', '#0284c7', '#0c4a6e');
      this.fillSoftSphere(ctx, 0, 0, ringR * 0.58, '#0f4c6b', '#0b2d42', '#061a29');

      // Láminas del obturador/iris abriendo y cerrando con el zoom
      const irisOpen = 0.28 + (1 - zoomCycle) * 0.26;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = Math.max(0.8, size * 0.015);
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3 + focusRot * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * ringR * irisOpen, Math.sin(a) * ringR * irisOpen);
        ctx.lineTo(Math.cos(a + 0.65) * ringR * 0.56, Math.sin(a + 0.65) * ringR * 0.56);
        ctx.stroke();
      }

      // Reflejo móvil en la lente de cristal
      ctx.fillStyle = 'rgba(224, 242, 254, 0.68)';
      ctx.beginPath();
      ctx.ellipse(-ringR * 0.18, -ringR * 0.22, ringR * 0.24, ringR * 0.12, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2) Reflector superior de flash en (0.548, 0.218): carga suave + destello estrella al disparar
      const fx = 0.048 * size;
      const fy = -0.282 * size;
      const charge = tower.cooldown > 0 ? Math.max(0, 1 - tower.cooldown) : 1;
      const chargePulse = 0.5 + 0.5 * Math.sin(elapsedTime * 5.2 + (tower.y || 0) * 0.04);
      const idleR = (0.09 + charge * 0.05 + chargePulse * 0.025) * size;
      const idleGlow = ctx.createRadialGradient(fx, fy, 1, fx, fy, idleR);
      idleGlow.addColorStop(0, `rgba(255, 251, 235, ${(0.45 + charge * 0.35).toFixed(2)})`);
      idleGlow.addColorStop(0.55, `rgba(253, 224, 71, ${(0.25 + charge * 0.25).toFixed(2)})`);
      idleGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = idleGlow;
      ctx.beginPath();
      ctx.arc(fx, fy, idleR, 0, Math.PI * 2);
      ctx.fill();

      if ((tower.recoil || 0) > 0.15) {
        const flashT = Math.min(1, (tower.recoil - 0.15) / 0.85);
        const flareR = (0.18 + flashT * 0.32) * size;
        const flareG = ctx.createRadialGradient(fx + 0.02 * size, fy, 1, fx + 0.02 * size, fy, flareR);
        flareG.addColorStop(0, `rgba(255, 255, 255, ${(0.98 * flashT).toFixed(2)})`);
        flareG.addColorStop(0.42, `rgba(254, 240, 138, ${(0.82 * flashT).toFixed(2)})`);
        flareG.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = flareG;
        ctx.beginPath();
        ctx.arc(fx + 0.02 * size, fy, flareR, 0, Math.PI * 2);
        ctx.fill();

        // Puntas de destello en estrella sobre el reflector al disparar
        this.drawFlashStarburst(ctx, fx + 0.02 * size, fy, (0.28 + flashT * 0.22) * size, flashT);
      }
    }
  }

  drawFlashStarburst(ctx, cx, cy, outerR, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(cx, cy);
    for (let pass = 0; pass < 2; pass += 1) {
      const arms = 4;
      const rLong = pass === 0 ? outerR : outerR * 0.56;
      const rThin = pass === 0 ? outerR * 0.16 : outerR * 0.11;
      ctx.save();
      if (pass === 1) ctx.rotate(Math.PI / 4);
      ctx.fillStyle = pass === 0 ? '#ffffff' : '#fef08a';
      ctx.beginPath();
      for (let i = 0; i < arms * 2; i += 1) {
        const a = (i * Math.PI) / arms;
        const r = i % 2 === 0 ? rLong : rThin;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawTowerWaterBubbles(ctx, dx, dy, r, elapsedTime, tower) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.clip();

    // Superficie del agua balanceándose suavemente dentro del depósito de cristal
    const slosh = Math.sin(elapsedTime * 3.4 + (tower.x || 0) * 0.05) * (1.1 + (tower.recoil || 0) * 1.8);
    const meniscusY = dy - r * 0.28 + slosh * 0.45;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.moveTo(dx - r - 2, meniscusY);
    ctx.quadraticCurveTo(dx, meniscusY + slosh, dx + r + 2, meniscusY - slosh * 0.4);
    ctx.lineTo(dx + r + 2, dy + r + 2);
    ctx.lineTo(dx - r - 2, dy + r + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = Math.max(0.8, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(dx - r, meniscusY);
    ctx.quadraticCurveTo(dx, meniscusY + slosh, dx + r, meniscusY - slosh * 0.4);
    ctx.stroke();

    // Burbujas subiendo continuamente dentro de la cámara de agua
    const speedBoost = 1 + (tower.recoil || 0) * 1.9;
    for (let i = 0; i < 6; i += 1) {
      const cycle = (elapsedTime * (0.68 + (i % 3) * 0.22) * speedBoost + i * 0.17 + (tower.x || 0) * 0.01) % 1;
      const bx = dx + (i - 2.5) * r * 0.22 + Math.sin(elapsedTime * 4.2 + i * 1.9) * r * 0.22;
      const by = dy + r * 0.74 - cycle * (r * 1.08);
      const br = Math.max(0.9, r * (0.14 + (i % 3) * 0.045) * (1 - cycle * 0.22));

      ctx.save();
      ctx.globalAlpha = cycle > 0.84 ? (1 - cycle) * 6 : 0.92;
      this.fillSoftSphere(ctx, bx, by, br, '#ffffff', '#e0f2fe', '#0ea5e9');
      ctx.restore();
    }
    ctx.restore();

    // Reflejo curvo del cristal por encima de las burbujas
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(dx - r * 0.34, dy - r * 0.4, r * 0.34, r * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTowerUpgradeBadge(ctx, tower, levelNumber, elapsedTime) {
    const bob = Math.sin(elapsedTime * 5.2 + tower.x * 0.04) * 2.2;
    const bx = 18.5;
    const by = -20 - (levelNumber - 1) * 1.5 + bob;

    const halo = ctx.createRadialGradient(bx, by, 2, bx, by, 13.5);
    halo.addColorStop(0, 'rgba(74, 222, 128, 0.52)');
    halo.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(bx, by, 13.5, 0, Math.PI * 2);
    ctx.fill();

    this.fillSoftShadow(ctx, bx, by + 2.5, 7.8, 5.4, 0.28);
    this.fillSoftSphere(ctx, bx, by, 8.2, '#bbf7d0', '#22c55e', '#15803d');

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(bx - 2.3, by - 4.2, 3.2, 1.5, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Sombra sutil y flecha de subida en crema dorado
    ctx.fillStyle = 'rgba(12, 58, 24, 0.48)';
    this.traceUpArrow(ctx, bx, by + 0.9, 1);
    ctx.fill();

    const arrowG = ctx.createLinearGradient(bx, by - 5, bx, by + 5);
    arrowG.addColorStop(0, '#fffef5');
    arrowG.addColorStop(1, '#fde047');
    ctx.fillStyle = arrowG;
    this.traceUpArrow(ctx, bx, by, 1);
    ctx.fill();
  }

  traceUpArrow(ctx, cx, cy, scale = 1) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4.7 * scale);
    ctx.lineTo(cx + 4.4 * scale, cy);
    ctx.lineTo(cx + 1.8 * scale, cy);
    ctx.lineTo(cx + 1.8 * scale, cy + 4.4 * scale);
    ctx.lineTo(cx - 1.8 * scale, cy + 4.4 * scale);
    ctx.lineTo(cx - 1.8 * scale, cy);
    ctx.lineTo(cx - 4.4 * scale, cy);
    ctx.closePath();
  }

  // ===== Enemigos adorables 3D con animación propia por especie =====

  computeEnemyGaitState(enemy, flightHeight = 0) {
    const id = enemy.defId;
    const phase = enemy.wobblePhase || 0;

    if (id === 'seagull') {
      const flapPhase = phase * 1.15;
      const flap = Math.sin(flapPhase);
      const bodyLift = -Math.sin(flapPhase - 0.55) * 3.8;
      const squashX = 1 + flap * 0.03;
      return {
        bodyLift,
        flap,
        shadowScale: 1 - flap * 0.08,
        squashX,
        squashY: 2 - squashX,
        pitch: Math.cos(flapPhase) * 0.035
      };
    }

    if (id === 'pigeon') {
      const strutPhase = phase * 1.35;
      const step = Math.sin(strutPhase);
      const hover = Math.sin(phase * 0.9) * 3.2;
      const squashX = 1 + Math.abs(step) * 0.025;
      return {
        bodyLift: hover,
        headFwd: Math.max(0, step) * 3.8,
        headNod: step * 0.11,
        wingFlutter: Math.sin(phase * 2.4) * 0.16,
        legSwing: step * 0.36,
        shadowScale: 1 - Math.sin(phase * 0.9) * 0.07,
        squashX,
        squashY: 2 - squashX,
        pitch: 0
      };
    }

    if (id === 'hungry_dog') {
      const hopCycle = phase * 0.85;
      const hop = Math.abs(Math.sin(hopCycle));
      const jumpLift = Math.pow(hop, 0.82) * 9.5;
      const squashX = hop < 0.18 ? 1.07 : 1 - hop * 0.05;
      return {
        bodyLift: jumpLift,
        hop,
        pitch: -Math.sin(hopCycle * 2) * 0.12,
        tailWag: Math.sin(phase * 2.3) * 0.32,
        frontLegRot: -hop * 0.42,
        backLegRot: hop * 0.44,
        earFlop: hop * 0.11,
        shadowScale: 1 - hop * 0.26,
        squashX,
        squashY: 2 - squashX
      };
    }

    if (id === 'squirrel') {
      const hopCycle = phase * 1.15;
      const hop = Math.abs(Math.sin(hopCycle));
      const jumpLift = hop * 6.5;
      const squashX = hop < 0.18 ? 1.06 : 1 - hop * 0.04;
      return {
        bodyLift: jumpLift,
        hop,
        pitch: Math.sin(hopCycle * 2) * 0.09,
        tailSwish: Math.sin(phase * 1.65) * 0.24,
        frontLegRot: hop * 0.34,
        backLegRot: -hop * 0.38,
        shadowScale: 1 - hop * 0.22,
        squashX,
        squashY: 2 - squashX
      };
    }

    if (id === 'ant') {
      const walkPhase = phase * 1.35;
      const stride = Math.sin(walkPhase);
      const stepBounce = Math.abs(Math.cos(walkPhase)) * 2.1;
      const squashX = 1 + (stepBounce < 0.45 ? 0.03 : -0.02);
      return {
        bodyLift: stepBounce,
        legSwing: stride * 0.38,
        liftL: Math.max(0, -stride) * 2.6,
        liftR: Math.max(0, stride) * 2.6,
        pitch: -stride * 0.03,
        shadowScale: 1 - (stepBounce / 2.1) * 0.06,
        squashX,
        squashY: 2 - squashX
      };
    }

    // hungry_tourist (o fallback caminante)
    const walkPhase = phase * 1.15;
    const stride = Math.sin(walkPhase);
    const stepBounce = Math.abs(Math.cos(walkPhase)) * 2.8;
    const squashX = 1 + (stepBounce < 0.55 ? 0.04 : -0.02);
    return {
      bodyLift: flightHeight > 0 ? Math.sin(phase * 0.9) * 3.5 : stepBounce,
      legSwing: stride * 0.32,
      liftL: Math.max(0, stride) * 2.8,
      liftR: Math.max(0, -stride) * 2.8,
      armSwing: stride * 0.15,
      pitch: -stride * 0.03,
      shadowScale: 1 - (stepBounce / 2.8) * 0.05,
      squashX,
      squashY: 2 - squashX
    };
  }

  buildFeatheredPartCanvas(img, spec) {
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const sx = Math.max(0, Math.floor(spec.x0 * imgW));
    const sy = Math.max(0, Math.floor(spec.y0 * imgH));
    const ex = Math.min(imgW, Math.ceil(spec.x1 * imgW));
    const ey = Math.min(imgH, Math.ceil(spec.y1 * imgH));
    const sw = Math.max(1, ex - sx);
    const sh = Math.max(1, ey - sy);

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const pctx = canvas.getContext('2d');
    pctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    const fade = spec.fade || {};
    pctx.globalCompositeOperation = 'destination-in';

    if (fade.left) {
      const w = Math.max(2, sw * fade.left);
      const g = pctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      pctx.fillStyle = g;
      pctx.fillRect(0, 0, sw, sh);
    }
    if (fade.right) {
      const w = Math.max(2, sw * fade.right);
      const g = pctx.createLinearGradient(sw - w, 0, sw, 0);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = g;
      pctx.fillRect(0, 0, sw, sh);
    }
    if (fade.top) {
      const h = Math.max(2, sh * fade.top);
      const g = pctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      pctx.fillStyle = g;
      pctx.fillRect(0, 0, sw, sh);
    }
    if (fade.bottom) {
      const h = Math.max(2, sh * fade.bottom);
      const g = pctx.createLinearGradient(0, sh - h, 0, sh);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = g;
      pctx.fillRect(0, 0, sw, sh);
    }

    if (Array.isArray(spec.eraseEllipses)) {
      pctx.globalCompositeOperation = 'destination-out';
      for (const hole of spec.eraseEllipses) {
        const hx = hole.cx * imgW - sx;
        const hy = hole.cy * imgH - sy;
        const rMax = Math.max(hole.rx * imgW, hole.ry * imgH);
        const ryScale = (hole.ry * imgH) / Math.max(1, rMax);
        const rxScale = (hole.rx * imgW) / Math.max(1, rMax);
        pctx.save();
        pctx.translate(hx, hy);
        pctx.scale(rxScale, ryScale);
        const hg = pctx.createRadialGradient(0, 0, rMax * 0.45, 0, 0, rMax);
        hg.addColorStop(0, 'rgba(0,0,0,1)');
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        pctx.fillStyle = hg;
        pctx.beginPath();
        pctx.arc(0, 0, rMax, 0, Math.PI * 2);
        pctx.fill();
        pctx.restore();
      }
    }

    pctx.globalCompositeOperation = 'source-over';
    return { canvas, sx, sy, sw, sh, px: spec.px, py: spec.py, imgW, imgH };
  }

  getEnemyRigParts(defId, customSprite) {
    if (!customSprite || typeof document === 'undefined') return null;
    const imgW = customSprite.naturalWidth || customSprite.width;
    if (!imgW) return null;
    const specs = ENEMY_RIG_SPECS[defId];
    if (!specs) return null;

    const cacheKey = `${defId}_${customSprite.src || imgW}`;
    if (this.enemyRigCache.has(cacheKey)) {
      return this.enemyRigCache.get(cacheKey);
    }

    const parts = {};
    for (const [partName, spec] of Object.entries(specs)) {
      parts[partName] = this.buildFeatheredPartCanvas(customSprite, spec);
    }
    this.enemyRigCache.set(cacheKey, parts);
    return parts;
  }

  drawRigPart(ctx, part, size, { dx = 0, dy = 0, rot = 0, sx = 1, sy = 1 } = {}) {
    if (!part) return;
    const scale = size / part.imgW;
    const px = part.px * part.imgW;
    const py = part.py * part.imgH;
    const jx = (part.px - 0.5) * size + dx;
    const jy = (part.py - 0.5) * size + dy;

    ctx.save();
    ctx.translate(jx, jy);
    if (rot) ctx.rotate(rot);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(
      part.canvas,
      (part.sx - px) * scale,
      (part.sy - py) * scale,
      part.sw * scale,
      part.sh * scale
    );
    ctx.restore();
  }

  drawArticulatedEnemy(ctx, enemy, customSprite, rig, size, gait) {
    const id = enemy.defId;
    if (id === 'seagull') {
      const wingScaleY = 0.74 + 0.26 * Math.cos(gait.flap);
      this.drawRigPart(ctx, rig.leftWing, size, { rot: gait.flap * 0.56, sy: wingScaleY });
      this.drawRigPart(ctx, rig.rightWing, size, { rot: -gait.flap * 0.56, sy: wingScaleY });
      this.drawRigPart(ctx, rig.body, size, { rot: gait.pitch });
      return;
    }

    if (id === 'ant') {
      this.drawRigPart(ctx, rig.leftLeg, size, { dy: -gait.liftL, rot: gait.legSwing });
      this.drawRigPart(ctx, rig.rightLeg, size, { dy: -gait.liftR, rot: -gait.legSwing });
      this.drawRigPart(ctx, rig.body, size, { rot: gait.pitch });
      return;
    }

    if (id === 'pigeon') {
      this.drawRigPart(ctx, rig.leftLeg, size, { rot: gait.legSwing });
      this.drawRigPart(ctx, rig.rightLeg, size, { rot: -gait.legSwing });
      this.drawRigPart(ctx, rig.body, size);
      this.drawRigPart(ctx, rig.wing, size, { rot: gait.wingFlutter });
      this.drawRigPart(ctx, rig.head, size, { dx: gait.headFwd, rot: gait.headNod });
      return;
    }

    if (id === 'hungry_dog') {
      this.drawRigPart(ctx, rig.tail, size, { rot: gait.tailWag });
      this.drawRigPart(ctx, rig.backLegs, size, { rot: gait.backLegRot });
      this.drawRigPart(ctx, rig.frontLegs, size, { rot: gait.frontLegRot });
      this.drawRigPart(ctx, rig.body, size, { rot: gait.pitch });
      this.drawRigPart(ctx, rig.ear, size, { rot: gait.earFlop + gait.pitch });
      return;
    }

    if (id === 'squirrel') {
      this.drawRigPart(ctx, rig.tail, size, { rot: gait.tailSwish });
      this.drawRigPart(ctx, rig.backLegs, size, { rot: gait.backLegRot });
      this.drawRigPart(ctx, rig.frontLegs, size, { rot: gait.frontLegRot });
      this.drawRigPart(ctx, rig.body, size, { rot: gait.pitch });
      return;
    }

    if (id === 'hungry_tourist') {
      this.drawRigPart(ctx, rig.leftLeg, size, { dy: -gait.liftL, rot: gait.legSwing });
      this.drawRigPart(ctx, rig.rightLeg, size, { dy: -gait.liftR, rot: -gait.legSwing });
      this.drawRigPart(ctx, rig.iceArm, size, { rot: gait.armSwing });
      this.drawRigPart(ctx, rig.body, size, { rot: gait.pitch });
      return;
    }

    ctx.drawImage(customSprite, -size / 2, -size / 2, size, size);
  }

  drawEnemy(ctx, enemy, time, skipShadow = false) {
    const visual = this.theme.enemies[enemy.defId] || {
      bodyLight: '#fca5a5',
      bodyColor: '#ef4444',
      bodyDark: '#991b1b',
      accentColor: '#fde047'
    };
    const customSprite = this.sprites.get(visual.spritePath);
    const flightHeight = visual.flightHeight || 0;
    const isFlying = flightHeight > 0;
    const gait = this.computeEnemyGaitState(enemy, flightHeight);
    const liftY = flightHeight + gait.bodyLift;
    const isSlowed = enemy.slowTimer > 0;

    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // Sombra suave bajo el enemigo si se invoca de forma aislada
    if (!skipShadow) {
      if (isFlying) {
        this.fillSoftShadow(
          ctx,
          2,
          enemy.radius * 0.8 + 4,
          enemy.radius * 0.78 * gait.shadowScale,
          enemy.radius * 0.4 * gait.shadowScale,
          0.2
        );
      } else {
        this.fillSoftShadow(
          ctx,
          1,
          enemy.radius * 0.72,
          enemy.radius * 0.95 * gait.shadowScale,
          enemy.radius * 0.5 * gait.shadowScale,
          0.25 * (0.65 + 0.35 * gait.shadowScale)
        );
      }
    }

    // Brillo azul escarchado si está ralentizado por el ventilador (centrado en el cuerpo elevado)
    if (isSlowed) {
      const frostY = -liftY;
      const frost = ctx.createRadialGradient(0, frostY, enemy.radius * 0.5, 0, frostY, enemy.radius + 7);
      frost.addColorStop(0, 'rgba(125, 211, 252, 0.08)');
      frost.addColorStop(0.75, 'rgba(56, 189, 248, 0.45)');
      frost.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = frost;
      ctx.beginPath();
      ctx.arc(0, frostY, enemy.radius + 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(0, -liftY);
    ctx.scale(gait.squashX, gait.squashY);

    if (customSprite) {
      const baseScale = enemy.isBoss
        ? 3.25
        : enemy.defId === 'seagull'
          ? 3.55
          : enemy.defId === 'hungry_dog'
            ? 2.75
            : 3.3;
      const size = Math.max(34, enemy.radius * baseScale);
      const movingLeft = Math.cos(enemy.angle) < -0.15;
      const movingRight = Math.cos(enemy.angle) > 0.15;
      const defaultLeft = visual.defaultFacing === 'left';
      const flipX = (movingLeft && !defaultLeft) || (movingRight && defaultLeft) ? -1 : 1;

      if (enemy.isBoss) {
        const aura = ctx.createRadialGradient(0, 0, enemy.radius * 0.6, 0, 0, enemy.radius * 1.6);
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
        aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      const rig = this.getEnemyRigParts(enemy.defId, customSprite);
      ctx.save();
      ctx.translate(0, -3);
      ctx.scale(flipX, 1);
      if (rig) {
        this.drawArticulatedEnemy(ctx, enemy, customSprite, rig, size, gait);
      } else {
        ctx.rotate(gait.pitch || 0);
        ctx.drawImage(customSprite, -size / 2, -size / 2, size, size);
      }
      ctx.restore();
    } else {
      this.drawAnimatedEnemyBody(ctx, enemy, visual, time, gait);
    }
    ctx.restore();

    // Destello suave al recibir impacto
    if (enemy.hitFlash > 0) {
      const flashG = ctx.createRadialGradient(0, -liftY, 1, 0, -liftY, enemy.radius * 1.1);
      flashG.addColorStop(0, 'rgba(255,255,255,0.75)');
      flashG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flashG;
      ctx.beginPath();
      ctx.arc(0, -liftY, enemy.radius * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Barra de vida redondeada (acompaña altura si es ave voladora)
    if (enemy.hp < enemy.maxHp || enemy.isBoss) {
      const barW = enemy.isBoss ? 40 : 28;
      const barH = enemy.isBoss ? 5.5 : 4.2;
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      const barY = -liftY - Math.max(18, enemy.radius * 1.45) - 9;

      ctx.fillStyle = 'rgba(28, 22, 18, 0.58)';
      ctx.beginPath();
      ctx.roundRect(-barW / 2 - 1, barY - 1, barW + 2, barH + 2, 4);
      ctx.fill();

      const hpG = ctx.createLinearGradient(-barW / 2, barY, barW / 2, barY);
      if (ratio > 0.5) {
        hpG.addColorStop(0, '#86efac');
        hpG.addColorStop(1, '#22c55e');
      } else if (ratio > 0.25) {
        hpG.addColorStop(0, '#fde047');
        hpG.addColorStop(1, '#f59e0b');
      } else {
        hpG.addColorStop(0, '#fca5a5');
        hpG.addColorStop(1, '#ef4444');
      }
      ctx.fillStyle = hpG;
      ctx.beginPath();
      ctx.roundRect(-barW / 2, barY, Math.max(3, barW * ratio), barH, 3);
      ctx.fill();
    }

    ctx.restore();
  }

  drawAnimatedEnemyBody(ctx, enemy, visual, time, gait = {}) {
    const r = enemy.radius;
    const id = enemy.defId;

    if (id === 'ant') {
      // Patitas animadas al ritmo de la marcha
      const swing = gait.legSwing || 0;
      ctx.strokeStyle = visual.bodyDark;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const footAngle = side * 0.4 + side * swing;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.35, 3);
        ctx.lineTo(side * r * 0.72 + Math.sin(footAngle) * 4, 10);
        ctx.stroke();
      }

      // Hormiga simpática 3D de 3 esferas brillantes + antenitas con punta redonda
      this.fillSoftSphere(ctx, 0, 6.2, r * 0.56, visual.bodyLight, visual.bodyColor, visual.bodyDark);
      this.fillSoftSphere(ctx, 0, 0.5, r * 0.45, visual.bodyLight, visual.bodyColor, visual.bodyDark);
      this.fillSoftSphere(ctx, 0, -5.2, r * 0.52, visual.bodyLight, visual.bodyColor, visual.bodyDark);

      // Antenas con bolitas naranjas
      this.fillSoftSphere(ctx, -4.5, -11, 2.1, '#fed7aa', visual.accentColor, '#9a3412');
      this.fillSoftSphere(ctx, 4.5, -11, 2.1, '#fed7aa', visual.accentColor, '#9a3412');

      this.drawGlossyEyes(ctx, -2.5, -5.8, 2.5, -5.8, 2.1);
    } else if (id === 'seagull' || id === 'pigeon') {
      // Ave esponjosa 3D con alas redondeadas que baten
      const flap = id === 'seagull' ? (gait.flap || 0) * 0.55 : (gait.wingFlutter || Math.sin(enemy.wobblePhase * 1.7) * 0.35);

      // Alas redondeadas con volumen
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * r * 0.45, 0);
        ctx.rotate(dir * flap);
        const wingG = ctx.createLinearGradient(0, -5, dir * r * 1.1, 5);
        wingG.addColorStop(0, visual.bodyLight);
        wingG.addColorStop(1, visual.bodyDark);
        ctx.fillStyle = wingG;
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.48, 0, r * 0.68, r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Cuerpo perlado
      this.fillSoftSphere(ctx, 0, 1, r * 0.78, visual.bodyLight, visual.bodyColor, visual.bodyDark);

      // Detalle iridiscente en el cuello si es paloma
      if (id === 'pigeon') {
        const neckG = ctx.createRadialGradient(0, -3, 1, 0, -3, r * 0.6);
        neckG.addColorStop(0, '#99f6e4');
        neckG.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = neckG;
        ctx.beginPath();
        ctx.arc(0, -3, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pico redondeado 3D
      this.fillSoftSphere(ctx, 0, -r * 0.72, 3.6, '#fef08a', visual.accentColor, '#b45309');
      this.drawGlossyEyes(ctx, -3.5, -2.5, 3.5, -2.5, 2.3);
    } else if (id === 'squirrel') {
      // Cola mullida esponjosa de 3 bolitas caramelo
      const tailWag = Math.sin(time * 9 + enemy.wobblePhase) * 2;
      this.fillSoftSphere(ctx, 5 + tailWag, 7, r * 0.62, '#fde68a', visual.bodyLight, visual.bodyColor);
      this.fillSoftSphere(ctx, 8 + tailWag, 2, r * 0.56, '#fef3c7', '#fbbf24', visual.bodyColor);

      // Orejas redondeadas
      this.fillSoftSphere(ctx, -5.5, -7, 3.8, visual.bodyLight, visual.bodyColor, visual.bodyDark);
      this.fillSoftSphere(ctx, 5.5, -7, 3.8, visual.bodyLight, visual.bodyColor, visual.bodyDark);

      // Cuerpo y mofletes adorables
      this.fillSoftSphere(ctx, 0, 0, r * 0.85, visual.bodyLight, visual.bodyColor, visual.bodyDark);
      this.fillSoftSphere(ctx, -3.8, -1, 3.5, '#fffbeb', visual.accentColor, '#fde68a');
      this.fillSoftSphere(ctx, 3.8, -1, 3.5, '#fffbeb', visual.accentColor, '#fde68a');
      this.drawGlossyEyes(ctx, -3.4, -3.8, 3.4, -3.8, 2.3);
    } else if (id === 'hungry_dog') {
      // Orejas caídas suaves
      ctx.fillStyle = visual.bodyDark;
      ctx.beginPath();
      ctx.ellipse(-r * 0.76, 1, 4.8, 8.8, 0.22, 0, Math.PI * 2);
      ctx.ellipse(r * 0.76, 1, 4.8, 8.8, -0.22, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza regordeta 3D
      this.fillSoftSphere(ctx, 0, 0, r * 0.92, visual.bodyLight, visual.bodyColor, visual.bodyDark);

      // Hocico crema mullido + lengüita rosa + naricita brillante
      this.fillSoftSphere(ctx, 0, -4.5, 6.2, '#ffffff', visual.accentColor, '#d6b488');
      this.fillSoftSphere(ctx, 0, -1, 3.2, '#fbcfe8', '#fb7185', '#be123c');
      this.fillSoftSphere(ctx, 0, -7.2, 2.9, '#64748b', '#1e293b', '#020617');
      this.drawGlossyEyes(ctx, -5.2, -5.2, 5.2, -5.2, 2.7);
    } else {
      // Jefe: Turista Hambriento estilo Pixar (sombrero de paja 3D, gafas con brillo, aura dorada)
      const aura = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.45);
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
      aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Hombros camisa tropical coral
      this.fillSoftSphere(ctx, 0, 3, r * 0.96, visual.bodyLight, visual.bodyColor, visual.bodyDark);

      // Sombrero de paja abombado 3D
      const brimG = ctx.createRadialGradient(-4, -6, 3, 0, -2, r * 0.96);
      brimG.addColorStop(0, '#fef9c3');
      brimG.addColorStop(0.65, '#facc15');
      brimG.addColorStop(1, '#b45309');
      ctx.fillStyle = brimG;
      ctx.beginPath();
      ctx.ellipse(0, -2, r * 0.92, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cinta roja y copa del sombrero
      this.fillSoftSphere(ctx, 0, -4, r * 0.56, '#fca5a5', '#ef4444', '#991b1b');
      this.fillSoftSphere(ctx, 0, -5, r * 0.44, '#fefce8', '#fde047', '#ca8a04');

      // Etiqueta suave de JEFE
      ctx.fillStyle = 'rgba(120, 53, 15, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-16, r - 2, 32, 11, 5.5);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 7.5px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JEFE', 0, r + 3.5);
    }
  }

  // ===== Proyectiles detallados con forma propia asociada a cada torre =====

  drawProjectile(ctx, proj, time, engine = null) {
    const visual = this.theme.towers[proj.towerDefId] || {
      projectileLight: '#ffffff',
      projectileColor: '#38bdf8'
    };
    const angle = Math.atan2(proj.targetY - proj.y, proj.targetX - proj.x);
    const targetEnemy = engine?.enemies?.find((e) => e.uid === proj.targetUid);
    const targetFlight = targetEnemy ? this.theme.enemies[targetEnemy.defId]?.flightHeight || 0 : 0;
    const progress = proj.flightProgress ?? 0.5;
    const visualLiftY = (proj.z || 0) + targetFlight * progress;

    // Sombra o reflejo cálido en el suelo bajo proyectiles elevados y ráfagas de luz
    if (proj.towerDefId === 'flash_camera') {
      const floorGlow = ctx.createRadialGradient(proj.x, proj.y + 4, 1, proj.x, proj.y + 4, 11);
      floorGlow.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
      floorGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = floorGlow;
      ctx.beginPath();
      ctx.ellipse(proj.x, proj.y + 4, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if ((proj.arcPeak || 0) > 0 || visualLiftY > 2) {
      const shadowAlpha = Math.max(0.1, 0.28 - visualLiftY * 0.0025);
      const baseShadowR = 5.2;
      const shadowR = Math.max(3.2, baseShadowR * (1 - Math.min(0.45, visualLiftY / 90)));
      this.fillSoftShadow(ctx, proj.x, proj.y + 4, shadowR, shadowR * 0.55, shadowAlpha);
    }

    ctx.save();
    ctx.translate(proj.x, proj.y - visualLiftY);
    if (visualLiftY > 1) {
      const aerialScale = 1 + Math.min(0.42, visualLiftY / 95);
      ctx.scale(aerialScale, aerialScale);
    }

    if (proj.towerDefId === 'water_gun') {
      // CHORRO / GOTA HIDRODINÁMICA DE AGUA + ESTELA DE GOTITAS
      ctx.rotate(angle);

      // Estela translúcida de agua
      const trailG = ctx.createLinearGradient(-16, 0, 6, 0);
      trailG.addColorStop(0, 'rgba(56, 189, 248, 0)');
      trailG.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
      ctx.fillStyle = trailG;
      ctx.beginPath();
      ctx.ellipse(-6, 0, 10, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Forma de lágrima alargada hidrodinámica
      const dropG = ctx.createRadialGradient(2, -1.8, 0.8, 0, 0, 8.5);
      dropG.addColorStop(0, '#ffffff');
      dropG.addColorStop(0.4, visual.projectileLight);
      dropG.addColorStop(0.85, visual.projectileColor);
      dropG.addColorStop(1, '#0284c7');
      ctx.fillStyle = dropG;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.quadraticCurveTo(3, 5.5, -5, 2.2);
      ctx.quadraticCurveTo(-9, 0, -5, -2.2);
      ctx.quadraticCurveTo(3, -5.5, 9, 0);
      ctx.closePath();
      ctx.fill();

      // Gotitas pequeñas salpicando detrás
      this.fillSoftSphere(ctx, -10, -2.6, 1.9, '#ffffff', '#bae6fd', '#38bdf8');
      this.fillSoftSphere(ctx, -13, 2.2, 1.5, '#ffffff', '#e0f2fe', '#38bdf8');
    } else if (proj.towerDefId === 'mini_fan') {
      // RÁFAGA DE VIENTO EN MEDIA LUNA + REMOLINO FRESCO
      ctx.rotate(angle);
      const pulse = 1 + Math.sin(time * 22) * 0.08;
      ctx.scale(pulse, pulse);

      // Media luna aerodinámica suave (sin contorno duro)
      const windG = ctx.createRadialGradient(4, 0, 2, 0, 0, 12);
      windG.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      windG.addColorStop(0.55, 'rgba(103, 232, 249, 0.78)');
      windG.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = windG;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.quadraticCurveTo(4, -10, -6, -9);
      ctx.quadraticCurveTo(1, -4, 1, 0);
      ctx.quadraticCurveTo(1, 4, -6, 9);
      ctx.quadraticCurveTo(4, 10, 9, 0);
      ctx.closePath();
      ctx.fill();

      // Remolino interior giratorio
      ctx.save();
      ctx.translate(-3, 0);
      ctx.rotate(time * 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      for (let i = 0; i < 3; i += 1) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(3.5, 0, 3.2, 1.3, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (proj.towerDefId === 'repellent_spray') {
      // NUBE BURBUJEANTE DE SPRAY VERDE MENTOLADO (racimo 3D de burbujas)
      const wobble = Math.sin(time * 18) * 1.1;
      const puffs = [
        [-4, -3 + wobble, 5.2],
        [4, -2 - wobble, 4.8],
        [0, 3.5, 5.4],
        [-5, 2.5, 3.8],
        [5, 3, 3.9],
        [0, -1, 5.8]
      ];
      for (const [px, py, pr] of puffs) {
        const g = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.35, 0.6, px, py, pr);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        g.addColorStop(0.45, 'rgba(134, 239, 172, 0.85)');
        g.addColorStop(1, 'rgba(22, 163, 74, 0.55)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // RÁFAGA DE LUZ CEGADORA YENDO A POR EL ENEMIGO + DESTELLOS EN ESTELA
      ctx.rotate(angle);
      const shimmer = 0.92 + Math.sin(time * 28) * 0.1;

      // Halo dorado amplio alrededor del haz
      const beamOuter = ctx.createLinearGradient(-28, 0, 12, 0);
      beamOuter.addColorStop(0, 'rgba(251, 191, 36, 0)');
      beamOuter.addColorStop(0.45, 'rgba(253, 224, 71, 0.72)');
      beamOuter.addColorStop(1, 'rgba(255, 255, 255, 0.96)');
      ctx.fillStyle = beamOuter;
      ctx.beginPath();
      ctx.ellipse(-6, 0, 19 * shimmer, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Núcleo blanco-celeste incandescente del rayo
      const coreG = ctx.createLinearGradient(-20, 0, 11, 0);
      coreG.addColorStop(0, 'rgba(186, 230, 253, 0)');
      coreG.addColorStop(0.5, '#fef9c3');
      coreG.addColorStop(1, '#ffffff');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 13, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza luminosa en estrella giratoria en la punta de la ráfaga
      ctx.save();
      ctx.translate(6, 0);
      ctx.rotate(time * 10);
      this.drawFlashStarburst(ctx, 0, 0, 9.5 * shimmer, 0.98);
      ctx.restore();

      // Chispas fotónicas rezagadas en la estela
      this.fillSoftSphere(ctx, -14, -3.2, 1.9, '#ffffff', '#fef08a', '#f59e0b');
      this.fillSoftSphere(ctx, -20, 2.4, 1.5, '#ffffff', '#bae6fd', '#38bdf8');
    }

    ctx.restore();
  }

  // ===== Efectos suaves y luminosos =====

  drawEffects(ctx, effects) {
    for (const fx of effects) {
      const progress = Math.min(1, fx.elapsed / fx.duration);
      const alpha = 1 - progress;
      const flightLift = fx.enemyDefId ? this.theme.enemies[fx.enemyDefId]?.flightHeight || 0 : 0;
      const cy = fx.y - flightLift;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.kind === 'ring') {
        const radius = 8 + fx.maxRadius * progress;
        const g = ctx.createRadialGradient(fx.x, cy, radius * 0.45, fx.x, cy, radius);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.75, fx.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx.x, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'impact') {
        this.drawTowerImpactEffect(ctx, fx, cy, progress);
      } else if (fx.kind === 'burst') {
        const count = fx.isBoss ? 11 : 7;
        for (let i = 0; i < count; i += 1) {
          const angle = (i * Math.PI * 2) / count;
          const dist = fx.maxRadius * progress * (fx.isBoss && i % 2 === 1 ? 1.25 : 1);
          const pr = Math.max(1.3, (fx.isBoss ? 5.2 : 4.2) * (1 - progress * 0.65));
          this.fillSoftSphere(
            ctx,
            fx.x + Math.cos(angle) * dist,
            cy + Math.sin(angle) * dist,
            pr,
            '#ffffff',
            fx.color,
            fx.color
          );
        }
      } else if (fx.kind === 'float_text') {
        ctx.font = '700 13px Fredoka, "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(45, 24, 10, 0.72)';
        ctx.fillText(fx.text, fx.x + 1, cy - progress * 24 + 1.5);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, fx.x, cy - progress * 24);
      }

      ctx.restore();
    }
  }

  drawTowerImpactEffect(ctx, fx, cy, progress) {
    const id = fx.towerDefId;
    if (id === 'water_gun') {
      // Salpicadura refrescante con gotitas azules curvando hacia abajo
      const r = 6 + fx.maxRadius * progress;
      const splash = ctx.createRadialGradient(fx.x, cy, r * 0.35, fx.x, cy, r);
      splash.addColorStop(0, 'rgba(255, 255, 255, 0)');
      splash.addColorStop(0.7, 'rgba(56, 189, 248, 0.7)');
      splash.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = splash;
      ctx.beginPath();
      ctx.arc(fx.x, cy, r, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 6; i += 1) {
        const angle = (i * Math.PI * 2) / 6 + 0.35;
        const dist = (6 + fx.maxRadius * 0.85) * progress;
        const dx = fx.x + Math.cos(angle) * dist;
        const dy = cy + Math.sin(angle) * dist * 0.75 + progress * progress * 8;
        const dropR = Math.max(1.2, 3.1 * (1 - progress * 0.6));
        this.fillSoftSphere(ctx, dx, dy, dropR, '#ffffff', '#7dd3fc', '#0284c7');
      }
      return;
    }

    if (id === 'mini_fan') {
      // Ráfagas giratorias de viento fresco y destellos celestes
      const radius = 8 + fx.maxRadius * progress;
      ctx.save();
      ctx.translate(fx.x, cy);
      ctx.rotate(progress * Math.PI * 1.4);
      for (let i = 0; i < 2; i += 1) {
        ctx.rotate(Math.PI);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
        ctx.lineWidth = Math.max(1.2, 3.2 * (1 - progress));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.72, -0.75, 0.75);
        ctx.stroke();
      }
      ctx.restore();

      for (let i = 0; i < 5; i += 1) {
        const angle = (i * Math.PI * 2) / 5 - progress * 2.2;
        const dist = radius * 0.85;
        this.fillSoftSphere(
          ctx,
          fx.x + Math.cos(angle) * dist,
          cy + Math.sin(angle) * dist,
          Math.max(1.1, 2.6 * (1 - progress)),
          '#ffffff',
          '#bae6fd',
          '#06b6d4'
        );
      }
      return;
    }

    if (id === 'repellent_spray') {
      // Nube de aerosol verde menta cubriendo el área real de daño
      const expand = 0.35 + progress * 0.65;
      const areaR = Math.max(18, fx.maxRadius) * expand;
      const mist = ctx.createRadialGradient(fx.x, cy, areaR * 0.15, fx.x, cy, areaR);
      mist.addColorStop(0, 'rgba(220, 252, 231, 0.62)');
      mist.addColorStop(0.65, 'rgba(74, 222, 128, 0.42)');
      mist.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(fx.x, cy, areaR, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 7; i += 1) {
        const angle = (i * Math.PI * 2) / 7 + progress * 0.4;
        const dist = areaR * 0.62;
        const pr = Math.max(2.2, 6.2 * (1 - progress * 0.45));
        this.fillSoftSphere(
          ctx,
          fx.x + Math.cos(angle) * dist,
          cy + Math.sin(angle) * dist - progress * 5,
          pr,
          '#f0fdf4',
          '#86efac',
          '#16a34a'
        );
      }
      return;
    }

    // flash_camera (o fallback): estallido deslumbrante de flash en estrella y chispas doradas
    const ringR = 8 + fx.maxRadius * progress;
    const flashRing = ctx.createRadialGradient(fx.x, cy - 2, ringR * 0.3, fx.x, cy - 2, ringR);
    flashRing.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    flashRing.addColorStop(0.55, 'rgba(254, 240, 138, 0.65)');
    flashRing.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = flashRing;
    ctx.beginPath();
    ctx.arc(fx.x, cy - 2, ringR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(fx.x, cy - 2);
    ctx.rotate(progress * 0.8);
    this.drawFlashStarburst(ctx, 0, 0, (12 + fx.maxRadius * 0.55) * (1 - progress * 0.35), 1 - progress);
    ctx.restore();

    for (let i = 0; i < 6; i += 1) {
      const angle = (i * Math.PI * 2) / 6 + progress * 0.4;
      const dist = (6 + fx.maxRadius * 0.88) * progress;
      const cx = fx.x + Math.cos(angle) * dist;
      const py = cy - 2 + Math.sin(angle) * dist * 0.78;
      const r = Math.max(1.3, 3.1 * (1 - progress * 0.6));
      this.fillSoftSphere(
        ctx,
        cx,
        py,
        r,
        '#ffffff',
        i % 2 === 0 ? '#fde047' : '#bae6fd',
        i % 2 === 0 ? '#f59e0b' : '#0284c7'
      );
    }
  }
}
