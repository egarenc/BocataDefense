import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadGameData, validateGameData } from '../src/core/data-loader.js';
import { buildPathGeometry } from '../src/core/path-utils.js';
import { ProgressStorage } from '../src/core/storage.js';
import { GameEngine } from '../src/core/game-engine.js';
import { DEFAULT_SHARE_MESSAGE, buildShareLinks } from '../src/ui/share-manager.js';
import { uiIcon } from '../visual/ui-icons.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function readLocalJson(relativePath) {
  const fullPath = path.join(ROOT, relativePath);
  const raw = await fs.readFile(fullPath, 'utf8');
  return JSON.parse(raw);
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('Los 4 escenarios × 3 fases (12 fases) cargan y validan con caminos crecientes y sin avisos', async () => {
  const bundle = await loadGameData(readLocalJson);
  const report = validateGameData(bundle);

  assert.equal(report.valid, true, `Errores de validación: ${report.errors.join('; ')}`);
  assert.deepEqual(report.warnings, [], `Avisos detectados: ${report.warnings.join('; ')}`);
  assert.equal(bundle.scenarios.length, 4);
  assert.equal(bundle.levels.length, 12);
  assert.deepEqual(
    bundle.scenarios.map((s) => s.scenarioId),
    ['playa', 'bosque', 'parque', 'aeropuerto']
  );

  const { width, height } = bundle.config.logicalCanvas;

  for (const scenario of bundle.scenarios) {
    assert.equal(scenario.stages.length, 3, `${scenario.scenarioId} debe tener 3 fases`);

    const lengths = scenario.stages.map((st) => buildPathGeometry(st.path, width, height).totalLength);
    assert.ok(
      lengths[0] < lengths[1] && lengths[1] < lengths[2],
      `${scenario.scenarioId}: las longitudes deben crecer (${lengths.map((n) => n.toFixed(0)).join(' < ')})`
    );

    for (const stage of scenario.stages) {
      const startPoint = stage.path[0];
      const endPoint = stage.path[stage.path.length - 1];
      assert.ok(startPoint.y > 0.85, `${stage.id}: el inicio debería estar abajo`);
      assert.ok(endPoint.y < 0.25, `${stage.id}: la meta debería estar arriba`);
      assert.ok(stage.goalPoint.y < 0.2, `${stage.id}: el bocata debería estar arriba`);

      // Verifica que existe el fondo 3D horneado para cada fase
      const bgFullPath = path.join(ROOT, stage.backgroundSpritePath);
      const stat = await fs.stat(bgFullPath);
      assert.ok(stat.size > 10000, `${stage.id}: fondo PNG faltante o vacío`);
    }
  }
});

test('El desbloqueo progresivo recorre las 12 fases y desbloquea los 4 escenarios al completar sus 3 fases', () => {
  const storage = new ProgressStorage(createMemoryStorage());

  // Al inicio solo Playa · Fase 1 (orden 1) está desbloqueada
  assert.equal(storage.isLevelUnlocked(1), true);
  assert.equal(storage.isLevelUnlocked(2), false);
  assert.equal(storage.isLevelUnlocked(4), false); // Bosque Fase 1 bloqueado

  // Completar Playa 1 -> desbloquea Playa 2; Playa 2 -> Playa 3; Playa 3 -> Bosque 1 (orden 4)
  assert.equal(storage.recordVictory('playa_1', 1, 2, 1100, 12).newlyUnlockedOrder, 2);
  assert.equal(storage.recordVictory('playa_2', 2, 3, 1600, 12).newlyUnlockedOrder, 3);
  assert.equal(storage.isLevelUnlocked(4), false);
  assert.equal(storage.recordVictory('playa_3', 3, 3, 2200, 12).newlyUnlockedOrder, 4);
  assert.equal(storage.isLevelUnlocked(4), true);

  // Repetir Playa 1 mejora récord sin romper el progreso
  const replay = storage.recordVictory('playa_1', 1, 3, 1800, 12);
  assert.equal(replay.newlyUnlockedOrder, null);
  assert.equal(storage.getLevelRecord('playa_1').stars, 3);

  // QA: desbloquear las 12 fases y luego reiniciar
  storage.unlockAllLevels(12);
  assert.equal(storage.isLevelUnlocked(12), true);

  storage.setSoundEnabled(false);
  storage.resetProgress();
  assert.equal(storage.isLevelUnlocked(1), true);
  assert.equal(storage.isLevelUnlocked(2), false);
  assert.equal(storage.getSettings().soundEnabled, false);
});

test('Migración v1 y contador X/3 de días completados (1/3 -> 2/3 con los 3 días accesibles -> 3/3)', async () => {
  const bundle = await loadGameData(readLocalJson);
  const playaStages = bundle.scenarios[0].stages;
  const bosqueStages = bundle.scenarios[1].stages;

  // Simula partida guardada v1 donde el jugador ya había completado "playa"
  const mem = createMemoryStorage();
  mem.setItem(
    'bocata_defense_save_v1',
    JSON.stringify({
      version: 1,
      unlockedUpToOrder: 2,
      levelRecords: {
        playa: { completed: true, stars: 3, bestScore: 1500 }
      }
    })
  );

  const storage = new ProgressStorage(mem);

  // Debe marcar 1/3 en Playa, Día 1 y Día 2 accesibles, Día 3 bloqueado
  assert.equal(storage.getCompletedCount(playaStages), 1);
  assert.equal(storage.isLevelUnlocked(1), true);
  assert.equal(storage.isLevelUnlocked(2), true);
  assert.equal(storage.isLevelUnlocked(3), false);

  // Al superar Día 2 debe marcar 2/3 y los 3 días accesibles para completar el Día 3 difícil
  storage.recordVictory('playa_2', 2, 3, 1900, 12);
  assert.equal(storage.getCompletedCount(playaStages), 2);
  assert.equal(storage.isLevelUnlocked(1), true);
  assert.equal(storage.isLevelUnlocked(2), true);
  assert.equal(storage.isLevelUnlocked(3), true);
  assert.equal(storage.isLevelUnlocked(4), false);

  // Al superar Día 3 debe marcar 3/3 y desbloquear Bosque Día 1 (0/3 en Bosque)
  storage.recordVictory('playa_3', 3, 2, 2400, 12);
  assert.equal(storage.getCompletedCount(playaStages), 3);
  assert.equal(storage.isLevelUnlocked(4), true);
  assert.equal(storage.getCompletedCount(bosqueStages), 0);
});

test('Motor de juego: colocar, mejorar, vender torres y construir durante la oleada', async () => {
  const bundle = await loadGameData(readLocalJson);
  const playa1 = bundle.levels[0];
  const engine = new GameEngine({
    config: bundle.config,
    towersById: bundle.towersById,
    enemiesById: bundle.enemiesById,
    level: playa1
  });

  const slotA = playa1.towerSlots[0].id;
  const slotB = playa1.towerSlots[1].id;
  const initialCoins = engine.coins;

  const placed = engine.placeTower(slotA, 'water_gun');
  assert.equal(placed.ok, true);
  assert.equal(engine.coins, initialCoins - 50);

  const duplicate = engine.placeTower(slotA, 'water_gun');
  assert.equal(duplicate.ok, false);

  const upgraded = engine.upgradeTower(placed.tower.uid);
  assert.equal(upgraded.ok, true);
  assert.equal(placed.tower.levelIndex, 1);

  const started = engine.startNextWave();
  assert.equal(started.ok, true);
  assert.equal(engine.phase, 'wave');

  engine.qaAddCoins(100);
  const placedDuringWave = engine.placeTower(slotB, 'mini_fan');
  assert.equal(placedDuringWave.ok, true);

  const coinsBeforeSell = engine.coins;
  const sold = engine.sellTower(placed.tower.uid);
  assert.equal(sold.ok, true);
  assert.equal(engine.coins, coinsBeforeSell + sold.refund);
  assert.equal(engine.getSlotById(slotA).towerId, null);
});

test('Motor de juego: defensa exitosa supera oleada y sin defensa el bocata pierde vidas hasta derrota', async () => {
  const bundle = await loadGameData(readLocalJson);
  const playa1 = bundle.levels[0];

  const eventsWin = [];
  const defendedEngine = new GameEngine({
    config: bundle.config,
    towersById: bundle.towersById,
    enemiesById: bundle.enemiesById,
    level: playa1,
    onEvent: (e) => eventsWin.push(e)
  });

  defendedEngine.placeTower(playa1.towerSlots[1].id, 'water_gun');
  defendedEngine.placeTower(playa1.towerSlots[4].id, 'water_gun');
  defendedEngine.startNextWave();

  for (let i = 0; i < 600; i += 1) {
    defendedEngine.update(0.05);
    if (defendedEngine.phase === 'preparing') break;
  }

  assert.equal(defendedEngine.phase, 'preparing');
  assert.equal(defendedEngine.bocataLives, playa1.bocataLives);
  assert.ok(eventsWin.some((e) => e.type === 'wave_cleared'));

  const weakLevel = { ...playa1, bocataLives: 2 };
  const eventsLose = [];
  const undefendedEngine = new GameEngine({
    config: bundle.config,
    towersById: bundle.towersById,
    enemiesById: bundle.enemiesById,
    level: weakLevel,
    onEvent: (e) => eventsLose.push(e)
  });

  undefendedEngine.startNextWave();
  for (let i = 0; i < 800; i += 1) {
    undefendedEngine.update(0.05);
    if (undefendedEngine.phase === 'defeat') break;
  }

  assert.equal(undefendedEngine.phase, 'defeat');
  assert.equal(undefendedEngine.bocataLives, 0);
  assert.ok(eventsLose.some((e) => e.type === 'bocata_bitten'));
  assert.ok(eventsLose.some((e) => e.type === 'defeat'));
});

test('Compartir juego: genera enlaces válidos para redes sociales y correo con el mensaje por defecto', () => {
  const links = buildShareLinks({
    message: DEFAULT_SHARE_MESSAGE,
    url: 'https://bocatadefense.example'
  });

  assert.ok(DEFAULT_SHARE_MESSAGE.includes('bocadillos en las excursiones'));
  assert.ok(links.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(links.telegram.startsWith('https://t.me/share/url?'));
  assert.ok(links.x.startsWith('https://twitter.com/intent/tweet?'));
  assert.ok(links.facebook.startsWith('https://www.facebook.com/sharer/sharer.php?'));
  assert.ok(links.email.startsWith('mailto:?subject='));
  assert.ok(decodeURIComponent(links.email).includes(DEFAULT_SHARE_MESSAGE));
  assert.ok(decodeURIComponent(links.whatsapp).includes(DEFAULT_SHARE_MESSAGE));
});

test('Iconos SVG UI: cada instancia genera IDs de degradado únicos para no desaparecer tras pantallas ocultas', () => {
  const first = uiIcon('play', 'sm');
  const second = uiIcon('play', 'sm');

  const id1 = first.match(/id="(gSignWood_[^"]+)"/)?.[1];
  const id2 = second.match(/id="(gSignWood_[^"]+)"/)?.[1];

  assert.ok(id1 && id2, 'Ambos SVG deben tener ID único de degradado');
  assert.notEqual(id1, id2, 'Los IDs de degradado no deben colisionar entre instancias');
  assert.ok(first.includes(`url(#${id1})`));
  assert.ok(second.includes(`url(#${id2})`));
});
