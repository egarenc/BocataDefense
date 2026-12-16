/**
 * Renderizador 3D suave sin perfilados (estilo Moana / Inside Out) para:
 * - Torres redondeadas sobre pedestales de madera pulida.
 * - Proyectiles únicos y detallados para cada torre (chorro de agua, ráfaga de viento,
 *   nube de burbujas de spray y trozo de pan crujiente con migas).
 * - Enemigos expresivos, volumétricos y sin líneas oscuras de contorno.
 */

export class EntityRenderer {
  constructor(themeManifest, spriteLoader) {
    this.theme = themeManifest;
    this.sprites = spriteLoader;
  }

  drawEntities(ctx, engine, uiState = {}) {
    this.drawSelectedRange(ctx, engine, uiState);

    for (const tower of engine.towers) {
      this.drawTower(ctx, tower, engine, uiState.selectedTowerUid === tower.uid);
    }

    for (const enemy of engine.enemies) {
      this.drawEnemy(ctx, enemy, engine.elapsedTime);
    }

    for (const proj of engine.projectiles) {
      this.drawProjectile(ctx, proj, engine.elapsedTime);
    }

    this.drawEffects(ctx, engine.effects);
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

    if (uiState.selectedSlotId && uiState.previewTowerDefId) {
      const slot = engine.getSlotById(uiState.selectedSlotId);
      const def = engine.towersById[uiState.previewTowerDefId];
      if (slot && !slot.towerId && def) {
        this.drawSoftRangeAura(ctx, slot.x, slot.y, def.levels[0].range, '251, 191, 36');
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

  drawTower(ctx, tower, engine, isSelected) {
    const visual = this.theme.towers[tower.defId] || {
      primaryLight: '#7dd3fc',
      primaryColor: '#0ea5e9',
      primaryDark: '#0369a1',
      accentColor: '#fde047'
    };
    const customSprite = this.sprites.get(visual.spritePath);
    const levelNumber = tower.levelIndex + 1;

    ctx.save();
    ctx.translate(tower.x, tower.y);

    // Aura dorada suave cuando está seleccionada
    if (isSelected) {
      const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, 29);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sombra suave y cuerpo principal
    this.fillSoftShadow(ctx, 1, 9, 22, 14, 0.32);

    if (customSprite) {
      // Sprite 3D en perspectiva 3/4: se mantiene erguido y voltea izquierda/derecha hacia el objetivo
      const facingLeft = Math.cos(tower.angle) < 0;
      const aimTilt = Math.max(-0.18, Math.min(0.18, Math.sin(tower.angle) * 0.16));
      const scaleX = (facingLeft ? -1 : 1) * (1 - tower.recoil * 0.08);
      const scaleY = 1 + tower.recoil * 0.08;
      const kickX = (facingLeft ? 1 : -1) * tower.recoil * 3.5;

      ctx.save();
      ctx.translate(kickX, -4 - tower.recoil * 1.5);
      ctx.scale(scaleX, scaleY);
      ctx.rotate(aimTilt);
      ctx.drawImage(customSprite, -25, -25, 50, 50);
      ctx.restore();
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

        // Depósito de burbuja de agua cristalina arriba
        this.fillSoftSphere(ctx, -2, 0, 6.2, '#ffffff', '#bae6fd', '#0284c7');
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
        // Lanzamigas Pro: mortero cálido redondeado de madera y cobre brillante
        const baseG = ctx.createLinearGradient(-10, -10, 10, 10);
        baseG.addColorStop(0, '#fbbf24');
        baseG.addColorStop(0.5, '#d97706');
        baseG.addColorStop(1, '#78350f');
        ctx.fillStyle = baseG;
        ctx.beginPath();
        ctx.roundRect(-10, -9, 20, 18, 8);
        ctx.fill();

        // Cañón redondeado estilo cobre pulido
        const barrelG = ctx.createLinearGradient(0, -7, 0, 7);
        barrelG.addColorStop(0, '#fed7aa');
        barrelG.addColorStop(0.45, visual.primaryColor);
        barrelG.addColorStop(1, visual.primaryDark);
        ctx.fillStyle = barrelG;
        ctx.beginPath();
        ctx.roundRect(3, -6.5, 18, 13, 6);
        ctx.fill();

        // Aro dorado de la boca + miga lista
        this.fillSoftSphere(ctx, 19, 0, 4.4, '#fef9c3', '#f59e0b', '#92400e');
      }
      ctx.restore();
    }

    // Gemas doradas de nivel en el borde inferior de la torre
    for (let i = 0; i < levelNumber; i += 1) {
      const offset = (i - (levelNumber - 1) / 2) * 8;
      this.fillSoftSphere(ctx, offset, 18.5, 3.6, '#ffffff', '#fde047', '#d97706');
    }

    ctx.restore();
  }

  // ===== Enemigos adorables 3D sin contornos =====

  drawEnemy(ctx, enemy, time) {
    const visual = this.theme.enemies[enemy.defId] || {
      bodyLight: '#fca5a5',
      bodyColor: '#ef4444',
      bodyDark: '#991b1b',
      accentColor: '#fde047'
    };
    const customSprite = this.sprites.get(visual.spritePath);
    const bounce = Math.sin(enemy.wobblePhase) * 2.2;
    const squash = 1 + Math.sin(enemy.wobblePhase * 2) * 0.05;
    const isSlowed = enemy.slowTimer > 0;

    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // Sombra suave bajo el enemigo
    this.fillSoftShadow(ctx, 1, enemy.radius * 0.72, enemy.radius * 0.95, enemy.radius * 0.5, 0.25);

    // Brillo azul escarchado si está ralentizado por el ventilador
    if (isSlowed) {
      const frost = ctx.createRadialGradient(0, 0, enemy.radius * 0.5, 0, 0, enemy.radius + 7);
      frost.addColorStop(0, 'rgba(125, 211, 252, 0.08)');
      frost.addColorStop(0.75, 'rgba(56, 189, 248, 0.45)');
      frost.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = frost;
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius + 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(0, bounce * 0.5);
    ctx.scale(squash, 2 - squash);

    if (customSprite) {
      const baseScale = enemy.isBoss
        ? 3.25
        : enemy.defId === 'seagull'
          ? 3.55
          : enemy.defId === 'hungry_dog'
            ? 3.05
            : 3.3;
      const size = Math.max(34, enemy.radius * baseScale);
      const movingLeft = Math.cos(enemy.angle) < -0.15;
      const movingRight = Math.cos(enemy.angle) > 0.15;
      const defaultLeft = visual.defaultFacing === 'left';
      const flipX = (movingLeft && !defaultLeft) || (movingRight && defaultLeft) ? -1 : 1;
      const walkTilt = Math.sin(enemy.wobblePhase) * (enemy.defId === 'seagull' ? 0.06 : 0.08);
      const hopY = -Math.abs(Math.sin(enemy.wobblePhase)) * (enemy.defId === 'seagull' ? 4.5 : 3.2);

      if (enemy.isBoss) {
        const aura = ctx.createRadialGradient(0, 0, enemy.radius * 0.6, 0, 0, enemy.radius * 1.6);
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
        aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(0, hopY - 3);
      ctx.rotate(walkTilt);
      ctx.scale(flipX, 1);
      ctx.drawImage(customSprite, -size / 2, -size / 2, size, size);
      ctx.restore();
    } else {
      this.drawAnimatedEnemyBody(ctx, enemy, visual, time);
    }
    ctx.restore();

    // Destello suave al recibir impacto
    if (enemy.hitFlash > 0) {
      const flashG = ctx.createRadialGradient(0, 0, 1, 0, 0, enemy.radius * 1.1);
      flashG.addColorStop(0, 'rgba(255,255,255,0.75)');
      flashG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flashG;
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Barra de vida redondeada (solo si ha recibido daño o es Jefe)
    if (enemy.hp < enemy.maxHp || enemy.isBoss) {
      const barW = enemy.isBoss ? 40 : 28;
      const barH = enemy.isBoss ? 5.5 : 4.2;
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      const barY = -Math.max(18, enemy.radius * 1.45) - 9;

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

  drawAnimatedEnemyBody(ctx, enemy, visual, time) {
    const r = enemy.radius;
    const id = enemy.defId;

    if (id === 'ant') {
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
      const flap = Math.sin(enemy.wobblePhase * 1.7) * 0.35;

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

  drawProjectile(ctx, proj, time) {
    const visual = this.theme.towers[proj.towerDefId] || {
      projectileLight: '#ffffff',
      projectileColor: '#38bdf8'
    };
    const angle = Math.atan2(proj.targetY - proj.y, proj.targetX - proj.x);

    ctx.save();
    ctx.translate(proj.x, proj.y);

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
      // TROZO CRUJIENTE DE PAN / MIGA DORADA GIRANDO + MIGUITAS EN ESTELA
      ctx.rotate(angle);

      // Miguitas pequeñas siguiendo detrás
      this.fillSoftSphere(ctx, -11, -3, 2.2, '#fef3c7', '#f59e0b', '#92400e');
      this.fillSoftSphere(ctx, -14, 2.5, 1.8, '#fef9c3', '#d97706', '#78350f');

      // Trozo de pan regordete girando sobre sí mismo
      ctx.save();
      ctx.rotate(time * 12);
      const crustG = ctx.createRadialGradient(-2, -2.5, 1, 0, 0, 8.5);
      crustG.addColorStop(0, '#fef3c7');
      crustG.addColorStop(0.55, '#f59e0b');
      crustG.addColorStop(1, '#92400e');
      ctx.fillStyle = crustG;
      ctx.beginPath();
      ctx.roundRect(-7.5, -5.5, 15, 11, 5.2);
      ctx.fill();

      // Corteza dorada brillante arriba
      ctx.fillStyle = 'rgba(255, 251, 235, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-1.5, -2, 4.2, 1.7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ===== Efectos suaves y luminosos =====

  drawEffects(ctx, effects) {
    for (const fx of effects) {
      const progress = Math.min(1, fx.elapsed / fx.duration);
      const alpha = 1 - progress;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.kind === 'ring') {
        const radius = 8 + fx.maxRadius * progress;
        const g = ctx.createRadialGradient(fx.x, fx.y, radius * 0.45, fx.x, fx.y, radius);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.75, fx.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'burst') {
        for (let i = 0; i < 7; i += 1) {
          const angle = (i * Math.PI * 2) / 7;
          const dist = fx.maxRadius * progress;
          const pr = Math.max(1.2, 4.2 * (1 - progress * 0.65));
          this.fillSoftSphere(
            ctx,
            fx.x + Math.cos(angle) * dist,
            fx.y + Math.sin(angle) * dist,
            pr,
            '#ffffff',
            fx.color,
            fx.color
          );
        }
      } else if (fx.kind === 'float_text') {
        ctx.font = '800 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(45, 24, 10, 0.72)';
        ctx.fillText(fx.text, fx.x + 1, fx.y - progress * 24 + 1.5);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, fx.x, fx.y - progress * 24);
      }

      ctx.restore();
    }
  }
}
