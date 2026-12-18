/**
 * Motor puro de simulación Tower Defense (Bocata Defense).
 *
 * IMPORTANTE PARA MANTENIMIENTO Y QA:
 * - Este módulo NO dibuja nada en pantalla ni manipula el DOM.
 * - Toda la lógica de combate, economía, oleadas, torres, enemigos y proyectiles vive aquí.
 * - Comunica sucesos hacia fuera mediante el callback `onEvent(evento)` para activar
 *   sonidos, efectos visuales o actualizar el HUD.
 */

import { buildPathGeometry, denormalizePoint, samplePathAtDistance } from './path-utils.js';

export class GameEngine {
  constructor({ config, towersById, enemiesById, level, onEvent = null }) {
    this.config = config;
    this.towersById = towersById;
    this.enemiesById = enemiesById;
    this.level = level;
    this.onEvent = onEvent;

    this.width = config.logicalCanvas.width;
    this.height = config.logicalCanvas.height;

    this.pathGeometry = buildPathGeometry(level.path, this.width, this.height);
    this.goalPosition = denormalizePoint(level.goalPoint, this.width, this.height);

    // Prepara los huecos donde el jugador puede construir torres
    this.slots = level.towerSlots.map((slot) => {
      const pos = denormalizePoint(slot, this.width, this.height);
      return {
        id: slot.id,
        normX: slot.x,
        normY: slot.y,
        x: pos.x,
        y: pos.y,
        towerId: null
      };
    });

    // Estado principal de la partida
    this.phase = 'preparing'; // 'preparing' | 'wave' | 'victory' | 'defeat'
    this.paused = false;
    this.speedMultiplier = 1;
    this.coins = level.startingCoins;
    this.maxBocataLives = level.bocataLives;
    this.bocataLives = level.bocataLives;
    this.score = 0;

    this.currentWaveIndex = -1; // -1 significa antes de iniciar la oleada 1
    this.totalWaves = level.waves.length;

    // Entidades activas
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.effects = [];
    this.spawnQueue = [];

    this.elapsedTime = 0;
    this.waveElapsed = 0;
    this.nextUid = 1;

    // Flags QA (desactivados en partida normal)
    this.qaInvulnerable = false;
  }

  emit(type, payload = {}) {
    if (typeof this.onEvent === 'function') {
      this.onEvent({ type, ...payload });
    }
  }

  getNextWaveInfo() {
    const nextIdx = this.currentWaveIndex + 1;
    if (nextIdx >= this.totalWaves) {
      return null;
    }
    return this.level.waves[nextIdx];
  }

  getSlotById(slotId) {
    return this.slots.find((s) => s.id === slotId) || null;
  }

  getTowerById(towerUid) {
    return this.towers.find((t) => t.uid === towerUid) || null;
  }

  getTowerOnSlot(slotId) {
    return this.towers.find((t) => t.slotId === slotId) || null;
  }

  canBuildNow() {
    if (this.phase === 'victory' || this.phase === 'defeat') {
      return false;
    }
    if (this.phase === 'preparing') {
      return true;
    }
    return Boolean(this.config.gameplay.allowBuildDuringWave);
  }

  /**
   * Construye una torre en un hueco vacío si el jugador tiene monedas suficientes.
   */
  placeTower(slotId, towerDefId) {
    if (!this.canBuildNow()) {
      return { ok: false, reason: 'No se puede construir en esta fase.' };
    }

    const slot = this.getSlotById(slotId);
    if (!slot) {
      return { ok: false, reason: 'Hueco de torre no encontrado.' };
    }
    if (slot.towerId) {
      return { ok: false, reason: 'Ese hueco ya tiene una torre.' };
    }

    const def = this.towersById[towerDefId];
    if (!def) {
      return { ok: false, reason: 'Tipo de torre desconocido.' };
    }

    const level1Stats = def.levels[0];
    if (this.coins < level1Stats.cost) {
      return { ok: false, reason: 'No tienes monedas suficientes.' };
    }

    this.coins -= level1Stats.cost;
    const uid = `tower_${this.nextUid++}`;
    const tower = {
      uid,
      defId: def.id,
      slotId: slot.id,
      x: slot.x,
      y: slot.y,
      levelIndex: 0, // 0 = nivel 1
      totalInvested: level1Stats.cost,
      cooldown: 0,
      angle: -Math.PI / 2,
      recoil: 0,
      spawnAnim: 1
    };

    slot.towerId = uid;
    this.towers.push(tower);
    this.addEffect('ring', tower.x, tower.y, { color: '#fbbf24', maxRadius: 28, duration: 0.35 });
    this.emit('tower_placed', { tower, def });

    return { ok: true, tower };
  }

  getTowerCurrentStats(tower) {
    const def = this.towersById[tower.defId];
    return def.levels[tower.levelIndex];
  }

  getTowerNextStats(tower) {
    const def = this.towersById[tower.defId];
    return def.levels[tower.levelIndex + 1] || null;
  }

  getTowerSellValue(tower) {
    return Math.round(tower.totalInvested * (this.config.gameplay.sellRefundRatio ?? 0.7));
  }

  upgradeTower(towerUid) {
    if (!this.canBuildNow()) {
      return { ok: false, reason: 'No se puede mejorar ahora.' };
    }

    const tower = this.getTowerById(towerUid);
    if (!tower) {
      return { ok: false, reason: 'Torre no encontrada.' };
    }

    const nextStats = this.getTowerNextStats(tower);
    if (!nextStats) {
      return { ok: false, reason: 'La torre ya está al nivel máximo.' };
    }

    if (this.coins < nextStats.cost) {
      return { ok: false, reason: 'Monedas insuficientes para mejorar.' };
    }

    this.coins -= nextStats.cost;
    tower.levelIndex += 1;
    tower.totalInvested += nextStats.cost;
    tower.spawnAnim = 1;
    this.addEffect('ring', tower.x, tower.y, { color: '#38bdf8', maxRadius: 34, duration: 0.4 });
    this.emit('tower_upgraded', { tower, level: tower.levelIndex + 1 });

    return { ok: true, tower };
  }

  sellTower(towerUid) {
    if (!this.canBuildNow()) {
      return { ok: false, reason: 'No se puede vender ahora.' };
    }

    const idx = this.towers.findIndex((t) => t.uid === towerUid);
    if (idx === -1) {
      return { ok: false, reason: 'Torre no encontrada.' };
    }

    const [tower] = this.towers.splice(idx, 1);
    const slot = this.getSlotById(tower.slotId);
    if (slot) {
      slot.towerId = null;
    }

    const refund = this.getTowerSellValue(tower);
    this.coins += refund;
    this.addEffect('float_text', tower.x, tower.y - 10, { text: `+${refund}`, color: '#fde047', duration: 0.75 });
    this.emit('tower_sold', { tower, refund });

    return { ok: true, refund };
  }

  /**
   * Inicia la siguiente oleada programada en el JSON del nivel.
   */
  startNextWave() {
    if (this.phase !== 'preparing') {
      return { ok: false, reason: 'Ya hay una oleada en curso o la partida terminó.' };
    }

    const nextIndex = this.currentWaveIndex + 1;
    if (nextIndex >= this.totalWaves) {
      return { ok: false, reason: 'No quedan más oleadas.' };
    }

    this.currentWaveIndex = nextIndex;
    const wave = this.level.waves[this.currentWaveIndex];
    this.waveElapsed = 0;
    this.spawnQueue = [];

    // Convierte los grupos de spawns del JSON en eventos individuales ordenados por tiempo
    for (const group of wave.spawns) {
      const startDelay = Number(group.startDelay || 0);
      const interval = Math.max(0.1, Number(group.interval || 1));
      const count = Math.max(1, Number(group.count || 1));

      for (let i = 0; i < count; i += 1) {
        this.spawnQueue.push({
          spawnAt: startDelay + i * interval,
          enemyId: group.enemyId
        });
      }
    }

    this.spawnQueue.sort((a, b) => a.spawnAt - b.spawnAt);
    this.phase = 'wave';
    this.emit('wave_started', {
      waveNumber: wave.waveNumber,
      title: wave.title,
      totalWaves: this.totalWaves
    });

    return { ok: true, wave };
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
  }

  setSpeedMultiplier(multiplier) {
    const allowed = this.config.gameplay.speedMultipliers || [1, 2];
    this.speedMultiplier = allowed.includes(multiplier) ? multiplier : allowed[0];
  }

  /**
   * Avanza la simulación `dtSeconds` segundos.
   */
  update(dtSeconds) {
    if (this.paused || this.phase === 'victory' || this.phase === 'defeat') {
      return;
    }

    // Limita saltos grandes si el usuario cambia de pestaña
    const clampedDt = Math.min(dtSeconds, 0.08) * this.speedMultiplier;
    this.elapsedTime += clampedDt;

    this.updateEffects(clampedDt);
    for (const tower of this.towers) {
      if (tower.recoil > 0) {
        tower.recoil = Math.max(0, tower.recoil - clampedDt * 6);
      }
      if (tower.spawnAnim > 0) {
        tower.spawnAnim = Math.max(0, tower.spawnAnim - clampedDt * 4.5);
      }
    }

    if (this.phase !== 'wave') {
      return;
    }

    this.waveElapsed += clampedDt;
    this.processSpawns();
    this.updateEnemies(clampedDt);

    // Si en este frame llegó un enemigo y nos quedamos sin vidas, ya terminó
    if (this.phase === 'defeat') {
      return;
    }

    this.updateTowers(clampedDt);
    this.updateProjectiles(clampedDt);
    this.checkWaveCompletion();
  }

  processSpawns() {
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].spawnAt <= this.waveElapsed) {
      const item = this.spawnQueue.shift();
      this.spawnEnemy(item.enemyId);
    }
  }

  spawnEnemy(enemyDefId) {
    const def = this.enemiesById[enemyDefId];
    if (!def) {
      return;
    }

    const startSample = samplePathAtDistance(this.pathGeometry, 0);
    const enemy = {
      uid: `enemy_${this.nextUid++}`,
      defId: def.id,
      name: def.name,
      hp: def.maxHp,
      maxHp: def.maxHp,
      baseSpeed: def.speed,
      reward: def.reward,
      bocataDamage: def.bocataDamage,
      radius: def.radius,
      isBoss: Boolean(def.isBoss),
      distance: 0,
      progress: 0,
      x: startSample.x,
      y: startSample.y,
      angle: startSample.angle,
      slowFactor: 1,
      slowTimer: 0,
      hitFlash: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      alive: true
    };

    this.enemies.push(enemy);
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      if (!enemy.alive) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (enemy.slowTimer > 0) {
        enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
        if (enemy.slowTimer === 0) {
          enemy.slowFactor = 1;
        }
      }

      if (enemy.hitFlash > 0) {
        enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      }

      const currentSpeed = enemy.baseSpeed * enemy.slowFactor;
      enemy.distance += currentSpeed * dt;
      enemy.wobblePhase += dt * (enemy.isBoss ? 5 : 9) * (0.45 + 0.55 * enemy.slowFactor);

      const sample = samplePathAtDistance(this.pathGeometry, enemy.distance);
      enemy.x = sample.x;
      enemy.y = sample.y;
      enemy.angle = sample.angle;
      enemy.progress = sample.progress;

      if (sample.reachedEnd) {
        enemy.alive = false;
        this.enemies.splice(i, 1);
        this.handleEnemyReachedBocata(enemy);
      }
    }
  }

  handleEnemyReachedBocata(enemy) {
    const damage = this.qaInvulnerable ? 0 : enemy.bocataDamage;
    this.bocataLives = Math.max(0, this.bocataLives - damage);

    this.addEffect('ring', this.goalPosition.x, this.goalPosition.y, {
      color: '#ef4444',
      maxRadius: 42,
      duration: 0.45
    });
    this.addEffect('float_text', this.goalPosition.x, this.goalPosition.y - 16, {
      text: damage > 0 ? `-${damage} mordisco${damage > 1 ? 's' : ''}` : 'QA inmune',
      color: '#fca5a5',
      duration: 0.9
    });

    this.emit('bocata_bitten', {
      enemy,
      damage,
      remainingLives: this.bocataLives
    });

    if (this.bocataLives <= 0) {
      this.phase = 'defeat';
      this.emit('defeat', {
        levelId: this.level.id,
        waveReached: this.currentWaveIndex + 1,
        score: this.score
      });
    }
  }

  updateTowers(dt) {
    for (const tower of this.towers) {
      if (tower.cooldown > 0) {
        tower.cooldown = Math.max(0, tower.cooldown - dt);
      }
      if (tower.recoil > 0) {
        tower.recoil = Math.max(0, tower.recoil - dt * 6);
      }

      const stats = this.getTowerCurrentStats(tower);
      const target = this.findBestTarget(tower, stats.range);
      if (!target) {
        continue;
      }

      tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);

      if (tower.cooldown <= 0) {
        this.fireTower(tower, stats, target);
        tower.cooldown = 1 / stats.fireRate;
        tower.recoil = 1;
      }
    }
  }

  /**
   * Selecciona el enemigo más avanzado hacia el bocata dentro del rango de la torre.
   */
  findBestTarget(tower, range) {
    let best = null;
    let bestProgress = -1;

    for (const enemy of this.enemies) {
      if (!enemy.alive) {
        continue;
      }
      const dist = Math.hypot(enemy.x - tower.x, enemy.y - tower.y);
      if (dist <= range && enemy.progress > bestProgress) {
        bestProgress = enemy.progress;
        best = enemy;
      }
    }

    return best;
  }

  fireTower(tower, stats, target) {
    const def = this.towersById[tower.defId];
    const startX = tower.x + Math.cos(tower.angle) * 14;
    const startY = tower.y + Math.sin(tower.angle) * 14;
    const initialDist = Math.hypot(target.x - startX, target.y - startY);
    const arcPeak = def.attackType === 'splash' ? Math.min(18, Math.max(8, initialDist * 0.12)) : 0;

    const projectile = {
      uid: `proj_${this.nextUid++}`,
      towerDefId: def.id,
      attackType: def.attackType,
      startX,
      startY,
      x: startX,
      y: startY,
      targetUid: target.uid,
      targetX: target.x,
      targetY: target.y,
      speed: def.projectileSpeed || 320,
      damage: stats.damage,
      splashRadius: stats.splashRadius || 0,
      slowFactor: stats.slowFactor || null,
      slowDuration: stats.slowDuration || 0,
      arcPeak,
      traveled: 0,
      flightProgress: 0,
      z: 0
    };

    this.projectiles.push(projectile);
    this.emit('shot_fired', { tower, def, soundEffect: def.soundEffect });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const proj = this.projectiles[i];
      const liveTarget = this.enemies.find((e) => e.uid === proj.targetUid && e.alive);
      if (liveTarget) {
        proj.targetX = liveTarget.x;
        proj.targetY = liveTarget.y;
      }

      const dx = proj.targetX - proj.x;
      const dy = proj.targetY - proj.y;
      const dist = Math.hypot(dx, dy);
      const step = proj.speed * dt;

      if (dist <= step + 6) {
        proj.flightProgress = 1;
        proj.z = 0;
        this.resolveProjectileImpact(proj, liveTarget);
        this.projectiles.splice(i, 1);
      } else {
        proj.x += (dx / dist) * step;
        proj.y += (dy / dist) * step;
        proj.traveled += step;
        const remaining = Math.max(0, dist - step);
        const denom = proj.traveled + remaining;
        const progress = denom > 0 ? Math.min(1, proj.traveled / denom) : 1;
        proj.flightProgress = progress;
        proj.z = proj.arcPeak > 0 ? 4 * proj.arcPeak * progress * (1 - progress) : 0;
      }
    }
  }

  resolveProjectileImpact(proj, directTarget) {
    if (proj.splashRadius > 0) {
      this.addEffect('impact', proj.targetX, proj.targetY, {
        towerDefId: proj.towerDefId,
        enemyDefId: directTarget ? directTarget.defId : null,
        color: '#4ade80',
        maxRadius: proj.splashRadius,
        duration: 0.4
      });

      for (const enemy of this.enemies) {
        if (!enemy.alive) {
          continue;
        }
        const dist = Math.hypot(enemy.x - proj.targetX, enemy.y - proj.targetY);
        if (dist <= proj.splashRadius + enemy.radius) {
          this.damageEnemy(enemy, proj.damage, proj.slowFactor, proj.slowDuration);
        }
      }
      return;
    }

    if (directTarget && directTarget.alive) {
      this.addEffect('impact', directTarget.x, directTarget.y, {
        towerDefId: proj.towerDefId,
        enemyDefId: directTarget.defId,
        maxRadius: proj.towerDefId === 'flash_camera' ? 30 : 20,
        duration: proj.towerDefId === 'flash_camera' ? 0.34 : 0.3
      });
      this.damageEnemy(directTarget, proj.damage, proj.slowFactor, proj.slowDuration);
    }
  }

  damageEnemy(enemy, damage, slowFactor, slowDuration) {
    if (!enemy.alive) {
      return;
    }

    enemy.hp -= damage;
    enemy.hitFlash = 0.14;

    if (slowFactor && slowDuration > 0) {
      enemy.slowFactor = Math.min(enemy.slowFactor, slowFactor);
      enemy.slowTimer = Math.max(enemy.slowTimer, slowDuration);
      this.addEffect('ring', enemy.x, enemy.y, {
        color: '#7dd3fc',
        enemyDefId: enemy.defId,
        maxRadius: enemy.radius + 10,
        duration: 0.25
      });
    }

    this.emit('enemy_hit', { enemy, damage });

    if (enemy.hp <= 0) {
      enemy.alive = false;
      this.coins += enemy.reward;
      this.score += enemy.reward * 10;

      this.addEffect('burst', enemy.x, enemy.y, {
        color: enemy.isBoss ? '#f59e0b' : '#fef08a',
        enemyDefId: enemy.defId,
        maxRadius: enemy.radius + 14,
        duration: 0.36,
        isBoss: enemy.isBoss
      });
      this.addEffect('float_text', enemy.x, enemy.y - 12, {
        text: `+${enemy.reward}`,
        enemyDefId: enemy.defId,
        color: '#fde047',
        duration: 0.65
      });

      this.emit('enemy_killed', { enemy, reward: enemy.reward });
    }
  }

  checkWaveCompletion() {
    if (this.spawnQueue.length > 0 || this.enemies.length > 0) {
      return;
    }

    const completedWave = this.level.waves[this.currentWaveIndex];
    const bonus = completedWave?.bonusCoins || 0;
    this.coins += bonus;
    this.score += bonus * 15;

    const isFinalWave = this.currentWaveIndex + 1 >= this.totalWaves;
    // Actualizamos la fase ANTES de emitir 'wave_cleared' para que el botón de siguiente oleada
    // se habilite de inmediato sin depender de que el jugador pulse una torre o hueco.
    this.phase = isFinalWave ? 'victory' : 'preparing';

    this.emit('wave_cleared', {
      waveNumber: completedWave.waveNumber,
      bonusCoins: bonus,
      isFinalWave
    });

    if (isFinalWave) {
      const stars = this.computeStars();
      this.score += this.bocataLives * 100;
      this.emit('victory', {
        levelId: this.level.id,
        levelOrder: this.level.order,
        stars,
        score: this.score,
        remainingLives: this.bocataLives,
        maxLives: this.maxBocataLives
      });
    }
  }

  computeStars() {
    const ratio = this.maxBocataLives > 0 ? this.bocataLives / this.maxBocataLives : 0;
    const thresholds = this.config.gameplay.starThresholds || {
      threeStarsMinLifeRatio: 0.9,
      twoStarsMinLifeRatio: 0.5
    };

    if (ratio >= thresholds.threeStarsMinLifeRatio) {
      return 3;
    }
    if (ratio >= thresholds.twoStarsMinLifeRatio) {
      return 2;
    }
    return 1;
  }

  addEffect(kind, x, y, options = {}) {
    this.effects.push({
      kind,
      x,
      y,
      elapsed: 0,
      duration: options.duration || 0.35,
      color: options.color || '#ffffff',
      maxRadius: options.maxRadius || 24,
      text: options.text || '',
      towerDefId: options.towerDefId || null,
      enemyDefId: options.enemyDefId || null,
      isBoss: Boolean(options.isBoss)
    });
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i -= 1) {
      const fx = this.effects[i];
      fx.elapsed += dt;
      if (fx.elapsed >= fx.duration) {
        this.effects.splice(i, 1);
      }
    }
  }

  // ===== Utilidades QA para pruebas rápidas =====

  qaAddCoins(amount = 200) {
    this.coins += amount;
    this.emit('qa_action', { action: 'add_coins', amount });
  }

  qaToggleInvulnerable() {
    this.qaInvulnerable = !this.qaInvulnerable;
    this.emit('qa_action', { action: 'toggle_invulnerable', value: this.qaInvulnerable });
    return this.qaInvulnerable;
  }

  qaSkipWave() {
    if (this.phase === 'preparing') {
      this.startNextWave();
    }
    if (this.phase === 'wave') {
      this.spawnQueue = [];
      this.enemies = [];
      this.projectiles = [];
      this.checkWaveCompletion();
    }
  }

  qaForceVictory() {
    this.spawnQueue = [];
    this.enemies = [];
    this.projectiles = [];
    this.currentWaveIndex = this.totalWaves - 1;
    this.phase = 'victory';
    const stars = this.computeStars();
    this.emit('victory', {
      levelId: this.level.id,
      levelOrder: this.level.order,
      stars,
      score: this.score + this.bocataLives * 100,
      remainingLives: this.bocataLives,
      maxLives: this.maxBocataLives
    });
  }

  qaForceDefeat() {
    this.bocataLives = 0;
    this.phase = 'defeat';
    this.emit('defeat', {
      levelId: this.level.id,
      waveReached: Math.max(1, this.currentWaveIndex + 1),
      score: this.score
    });
  }
}
