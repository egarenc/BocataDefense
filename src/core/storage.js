/**
 * Gestión de progreso del jugador y preferencias locales.
 * - Controla el desbloqueo progresivo de días y escenarios (empieza solo en Playa · Día 1).
 * - Migra automáticamente partidas guardadas de la v1 (ids antiguos 'playa', 'bosque'...)
 *   al formato actual por días ('playa_1', 'playa_2', ...).
 * - Guarda estrellas, mejor puntuación, estado de sonido y modo QA.
 */

const STORAGE_KEY = 'bocata_defense_save_v1';

const LEGACY_ID_MAP = {
  playa: 'playa_1',
  bosque: 'bosque_1',
  parque: 'parque_1',
  aeropuerto: 'aeropuerto_1'
};

export function createDefaultState() {
  return {
    version: 2,
    unlockedUpToOrder: 1, // Solo Playa · Día 1 desbloqueado inicialmente
    levelRecords: {},
    settings: {
      soundEnabled: true,
      soundVolume: 0.7,
      qaMode: false
    }
  };
}

function getBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Fallback a almacenamiento en memoria si el navegador restringe localStorage
  }
  return null;
}

export class ProgressStorage {
  constructor(storageBackend = getBrowserStorage()) {
    this.backend = storageBackend;
    this.state = this.load();
  }

  load() {
    const fallback = createDefaultState();
    if (!this.backend) {
      return fallback;
    }

    try {
      const raw = this.backend.getItem(STORAGE_KEY);
      if (!raw) {
        return fallback;
      }
      const parsed = JSON.parse(raw);
      const loaded = {
        ...fallback,
        ...parsed,
        unlockedUpToOrder: Math.max(1, Number(parsed.unlockedUpToOrder) || 1),
        levelRecords: parsed.levelRecords && typeof parsed.levelRecords === 'object' ? { ...parsed.levelRecords } : {},
        settings: {
          ...fallback.settings,
          ...(parsed.settings || {})
        }
      };

      const migrated = this.migrateLegacyState(loaded);
      if (migrated) {
        this.state = loaded;
        this.save();
      }
      return loaded;
    } catch {
      return fallback;
    }
  }

  /**
   * Migra partidas antiguas (v1 con 4 niveles sin días) al esquema de 12 días
   * para que los días ya completados cuenten correctamente en los indicadores X/3.
   */
  migrateLegacyState(state) {
    let changed = false;

    for (const [legacyId, newId] of Object.entries(LEGACY_ID_MAP)) {
      if (state.levelRecords[legacyId]) {
        if (!state.levelRecords[newId]) {
          state.levelRecords[newId] = { ...state.levelRecords[legacyId] };
        }
        delete state.levelRecords[legacyId];
        changed = true;
      }
    }

    // Si en v1 ya había desbloqueado el orden 2 pero no existía registro de playa_1, lo sincronizamos
    if ((Number(state.version) || 1) < 2) {
      if (state.unlockedUpToOrder >= 2 && !state.levelRecords.playa_1) {
        state.levelRecords.playa_1 = { completed: true, stars: 3, bestScore: 0 };
      }
      state.version = 2;
      changed = true;
    }

    return changed;
  }

  save() {
    if (!this.backend) {
      return;
    }
    try {
      this.backend.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignorar si no hay cuota disponible
    }
  }

  isLevelUnlocked(levelOrder) {
    return levelOrder <= this.state.unlockedUpToOrder;
  }

  getLevelRecord(levelId) {
    return this.state.levelRecords[levelId] || null;
  }

  isLevelCompleted(levelId) {
    return Boolean(this.state.levelRecords[levelId]?.completed);
  }

  getCompletedCount(levels) {
    if (!Array.isArray(levels)) return 0;
    return levels.filter((lvl) => this.isLevelCompleted(lvl.id)).length;
  }

  recordVictory(levelId, levelOrder, stars, score, totalLevels) {
    const prev = this.state.levelRecords[levelId] || { completed: false, stars: 0, bestScore: 0 };
    this.state.levelRecords[levelId] = {
      completed: true,
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score)
    };

    const nextOrder = Math.min(totalLevels, levelOrder + 1);
    const newlyUnlockedOrder = nextOrder > this.state.unlockedUpToOrder ? nextOrder : null;
    if (newlyUnlockedOrder) {
      this.state.unlockedUpToOrder = newlyUnlockedOrder;
    }

    this.save();
    return {
      record: this.state.levelRecords[levelId],
      newlyUnlockedOrder
    };
  }

  unlockAllLevels(totalLevels) {
    this.state.unlockedUpToOrder = Math.max(1, totalLevels);
    this.save();
  }

  resetProgress() {
    const preservedSettings = { ...this.state.settings };
    this.state = createDefaultState();
    this.state.settings = preservedSettings;
    this.save();
  }

  getSettings() {
    return { ...this.state.settings };
  }

  setSoundEnabled(enabled) {
    this.state.settings.soundEnabled = Boolean(enabled);
    this.save();
  }

  setSoundVolume(volume) {
    this.state.settings.soundVolume = Math.max(0, Math.min(1, Number(volume) || 0));
    this.save();
  }

  setQaMode(enabled) {
    this.state.settings.qaMode = Boolean(enabled);
    this.save();
  }
}
