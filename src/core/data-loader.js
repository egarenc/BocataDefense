/**
 * Cargador y validador de datos JSON.
 * Soporta los 4 escenarios con 3 fases progresivas cada uno (12 fases en total).
 * Valida la coherencia de torres, enemigos, huecos y progresión de longitud de camino.
 */

import { buildPathGeometry, denormalizePoint, distancePointToSegment } from './path-utils.js';

async function defaultFetchJson(relativePath) {
  const response = await fetch(`./${relativePath}`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${relativePath} (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Carga todos los archivos JSON del juego y devuelve los escenarios agrupados
 * y la lista ordenada de fases jugables (order: 1..N).
 */
export async function loadGameData(fetchJson = defaultFetchJson, onProgress = null) {
  const report = (percent, label) => {
    if (typeof onProgress === 'function') {
      onProgress(percent, label);
    }
  };

  report(10, 'Cargando configuración general...');
  const config = await fetchJson('data/game-config.json');

  report(28, 'Cargando catálogo de torres...');
  const towersFile = await fetchJson('data/towers.json');

  report(42, 'Cargando catálogo de enemigos...');
  const enemiesFile = await fetchJson('data/enemies.json');

  report(55, 'Cargando tema visual...');
  const themeManifest = await fetchJson('visual/theme-manifest.json');

  const rawScenarios = [];
  const totalFiles = config.levelsOrder.length;
  for (let i = 0; i < totalFiles; i += 1) {
    const levelPath = config.levelsOrder[i];
    const pct = 60 + Math.round(((i + 1) / totalFiles) * 32);
    report(pct, `Cargando escenario ${i + 1} de ${totalFiles}...`);
    const fileData = await fetchJson(levelPath);
    rawScenarios.push(fileData);
  }

  rawScenarios.sort((a, b) => (a.scenarioOrder ?? a.order ?? 0) - (b.scenarioOrder ?? b.order ?? 0));

  const scenarios = [];
  const levels = [];
  let globalOrder = 1;

  for (const raw of rawScenarios) {
    const scenarioId = raw.scenarioId || raw.id;
    const scenarioOrder = raw.scenarioOrder ?? raw.order ?? scenarios.length + 1;
    const scenarioName = raw.scenarioName || raw.name;
    const stageList = Array.isArray(raw.stages) && raw.stages.length > 0 ? raw.stages : [raw];
    const sortedStages = [...stageList].sort((a, b) => (a.stageNumber ?? 1) - (b.stageNumber ?? 1));

    const expandedStages = [];
    for (let idx = 0; idx < sortedStages.length; idx += 1) {
      const st = sortedStages[idx];
      const stageNumber = st.stageNumber ?? idx + 1;
      const expanded = {
        id: st.id || `${scenarioId}_${stageNumber}`,
        order: globalOrder++,
        scenarioId,
        scenarioOrder,
        scenarioName,
        stageNumber,
        stageTitle: st.stageTitle || `Día ${stageNumber}`,
        difficultyLabel: st.difficultyLabel || '',
        name: `${scenarioName} · Día ${stageNumber}`,
        subtitle: st.subtitle || raw.subtitle || '',
        themeId: st.themeId || raw.themeId,
        goalProp: st.goalProp || raw.goalProp,
        goalPoint: st.goalPoint || raw.goalPoint,
        backgroundSpritePath: st.backgroundSpritePath || raw.backgroundSpritePath || null,
        startingCoins: st.startingCoins,
        bocataLives: st.bocataLives,
        path: st.path,
        towerSlots: st.towerSlots,
        waves: st.waves
      };
      expandedStages.push(expanded);
      levels.push(expanded);
    }

    scenarios.push({
      scenarioId,
      scenarioOrder,
      scenarioName,
      subtitle: raw.subtitle || '',
      themeId: raw.themeId,
      goalProp: raw.goalProp,
      stages: expandedStages
    });
  }

  const towersById = Object.fromEntries(towersFile.towers.map((t) => [t.id, t]));
  const enemiesById = Object.fromEntries(enemiesFile.enemies.map((e) => [e.id, e]));

  const bundle = {
    config,
    towers: towersFile.towers,
    towersById,
    enemies: enemiesFile.enemies,
    enemiesById,
    scenarios,
    levels,
    themeManifest
  };

  const validation = validateGameData(bundle);
  if (!validation.valid) {
    throw new Error(`Datos inválidos:\n- ${validation.errors.join('\n- ')}`);
  }

  report(100, '¡Bocata listo para defender!');
  return bundle;
}

/**
 * Valida la coherencia de todos los JSON editables (muy útil para QA).
 */
export function validateGameData(bundle) {
  const errors = [];
  const warnings = [];

  const { config, towers, towersById, enemies, enemiesById, scenarios, levels } = bundle;

  if (!config?.logicalCanvas?.width || !config?.logicalCanvas?.height) {
    errors.push('game-config.json debe incluir logicalCanvas.width y height.');
  }

  if (!Array.isArray(towers) || towers.length === 0) {
    errors.push('towers.json debe contener al menos una torre.');
  } else {
    for (const tower of towers) {
      if (!tower.id || !tower.name) {
        errors.push(`Torre sin id o name: ${JSON.stringify(tower)}`);
      }
      if (!Array.isArray(tower.levels) || tower.levels.length === 0) {
        errors.push(`La torre "${tower.id}" no tiene niveles definidos.`);
      }
    }
  }

  if (!Array.isArray(enemies) || enemies.length === 0) {
    errors.push('enemies.json debe contener al menos un enemigo.');
  } else {
    for (const enemy of enemies) {
      if (!enemy.id || enemy.maxHp <= 0 || enemy.speed <= 0) {
        errors.push(`Enemigo mal configurado: "${enemy.id}"`);
      }
    }
  }

  const width = config?.logicalCanvas?.width || 360;
  const height = config?.logicalCanvas?.height || 520;
  const minClearance =
    (config?.gameplay?.pathHitWidthPx || 26) * 0.5 + (config?.gameplay?.slotRadiusPx || 20) * 0.55;

  if (!Array.isArray(levels) || levels.length === 0) {
    errors.push('No se han cargado fases.');
  } else {
    for (const level of levels) {
      if (!level.id || !level.name) {
        errors.push('Fase sin id o name.');
        continue;
      }
      if (!Array.isArray(level.path) || level.path.length < 2) {
        errors.push(`Fase "${level.id}" necesita al menos 2 puntos en path.`);
      } else {
        const startY = level.path[0].y;
        const endY = level.path[level.path.length - 1].y;
        if (startY <= endY) {
          warnings.push(`Fase "${level.id}": el inicio (y=${startY}) no está por debajo de la meta (y=${endY}).`);
        }

        const geom = buildPathGeometry(level.path, width, height);
        for (const slot of level.towerSlots || []) {
          const sp = denormalizePoint(slot, width, height);
          let minDist = Infinity;
          for (const seg of geom.segments) {
            const d = distancePointToSegment(sp.x, sp.y, seg.start.x, seg.start.y, seg.end.x, seg.end.y);
            if (d < minDist) {
              minDist = d;
            }
          }
          if (minDist < minClearance) {
            warnings.push(
              `Fase "${level.id}", hueco "${slot.id}" está muy cerca del camino (${minDist.toFixed(1)}px < ${minClearance.toFixed(1)}px).`
            );
          }
        }
      }

      if (!Array.isArray(level.towerSlots) || level.towerSlots.length === 0) {
        errors.push(`Fase "${level.id}" necesita huecos para torres (towerSlots).`);
      }

      if (!Array.isArray(level.waves) || level.waves.length === 0) {
        errors.push(`Fase "${level.id}" no tiene oleadas (waves).`);
      } else {
        for (const wave of level.waves) {
          for (const spawn of wave.spawns || []) {
            if (!enemiesById[spawn.enemyId]) {
              errors.push(`Fase "${level.id}", oleada ${wave.waveNumber}: enemigo desconocido "${spawn.enemyId}".`);
            }
          }
        }
      }
    }
  }

  // Comprueba que dentro de cada escenario la longitud del camino crece del Día 1 al Día 3
  for (const scenario of scenarios || []) {
    let prevLen = 0;
    for (const stage of scenario.stages || []) {
      const geom = buildPathGeometry(stage.path, width, height);
      if (prevLen > 0 && geom.totalLength <= prevLen) {
        warnings.push(
          `Escenario "${scenario.scenarioId}": el Día ${stage.stageNumber} (${geom.totalLength.toFixed(0)}px) no tiene un camino más largo que el día anterior (${prevLen.toFixed(0)}px).`
        );
      }
      prevLen = geom.totalLength;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      towersCount: Object.keys(towersById || {}).length,
      enemiesCount: Object.keys(enemiesById || {}).length,
      scenariosCount: scenarios?.length || 0,
      levelsCount: levels?.length || 0
    }
  };
}
