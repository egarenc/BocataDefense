/**
 * Controlador de la aplicación Bocata Defense.
 * Conecta:
 * - Datos editables (data/*.json)
 * - Motor puro (src/core/game-engine.js)
 * - Capa visual desacoplada (visual/renderers/*)
 * - Sistema de audio ligero (audio/sound-manager.js)
 * - Pantallas móviles verticales y barra opcional de QA.
 */

import { loadGameData } from './core/data-loader.js';
import { ProgressStorage } from './core/storage.js';
import { GameEngine } from './core/game-engine.js';
import { applyAppUpdateReload, checkForAppUpdate } from './core/update-checker.js';
import { SpriteLoader } from '../visual/renderers/sprite-loader.js';
import { SceneRenderer } from '../visual/renderers/scene-renderer.js';
import { EntityRenderer } from '../visual/renderers/entity-renderer.js';
import { BocataCinematic } from '../visual/renderers/bocata-cinematic.js';
import { SoundManager } from '../audio/sound-manager.js';
import { initAllTouchScrolls, refreshAllTouchScrolls } from './ui/touch-scroll.js';
import { hydrateStaticIcons, renderStarsHtml, uiIcon } from '../visual/ui-icons.js';
import {
  DEFAULT_SHARE_MESSAGE,
  buildShareLinks,
  canNativeShareWithFile,
  captureStartScreenPng,
  downloadCapturePng,
  shareNativeWithFile
} from './ui/share-manager.js';

/**
 * INTERRUPTOR MAESTRO DEL MODO QA (configuración interna en código).
 * - false (versión final): oculta y desactiva por completo el toggle de Modo QA,
 *   el botón de desbloquear los 12 días y la barra QA en partida.
 * - true (modo pruebas): habilita los accesos al Modo QA desde Ajustes y en partida.
 */
export const QA_FEATURES_ENABLED = false;

class BocataDefenseApp {
  constructor() {
    this.storage = new ProgressStorage();
    this.data = null;
    this.sprites = new SpriteLoader();
    this.sceneRenderer = null;
    this.entityRenderer = null;
    this.bocataCinematic = null;
    this.sound = null;

    this.engine = null;
    this.activeLevel = null;
    this.rafId = null;
    this.lastFrameTime = 0;

    // Estado de interacción táctil dentro de una partida
    this.uiState = {
      selectedSlotId: null,
      selectedTowerUid: null,
      previewTowerDefId: null,
      showQaOverlay: false
    };

    this.toastTimer = null;
    this.deferredInstallPrompt = null;
    this.isIosInstallAvailable = false;
    this.cinematicDismissPending = false;
    this.cacheDom();
    this.setupPwaInstall();
    this.bindEvents();
  }

  cacheDom() {
    this.el = {
      // Pantallas
      screenLoading: document.getElementById('screen-loading'),
      screenMenu: document.getElementById('screen-menu'),
      screenLevels: document.getElementById('screen-levels'),
      screenGame: document.getElementById('screen-game'),

      // Carga
      loadingBar: document.getElementById('loading-bar'),
      loadingStatus: document.getElementById('loading-status'),

      // Menú
      menuProgressPill: document.getElementById('menu-progress-pill'),
      btnPlayAdventure: document.getElementById('btn-play-adventure'),
      btnOpenGuide: document.getElementById('btn-open-guide'),
      btnOpenShare: document.getElementById('btn-open-share'),
      btnOpenSettings: document.getElementById('btn-open-settings'),
      btnInstallApp: document.getElementById('btn-install-app'),
      btnCheckUpdate: document.getElementById('btn-check-update'),

      // Escenarios
      btnLevelsBack: document.getElementById('btn-levels-back'),
      btnLevelsSettings: document.getElementById('btn-levels-settings'),
      levelList: document.getElementById('level-list'),

      // Partida HUD & Canvas
      hudWave: document.getElementById('hud-wave'),
      hudCoins: document.getElementById('hud-coins'),
      hudLives: document.getElementById('hud-lives'),
      btnSpeed: document.getElementById('btn-speed'),
      btnPause: document.getElementById('btn-pause'),
      canvas: document.getElementById('game-canvas'),
      gameToast: document.getElementById('game-toast'),

      // Dock inferior
      dockWaveHint: document.getElementById('dock-wave-hint'),
      btnStartWave: document.getElementById('btn-start-wave'),
      towerShopContainer: document.getElementById('tower-shop-container'),
      towerShop: document.getElementById('tower-shop'),

      // Inspector de torre
      towerInspector: document.getElementById('tower-inspector'),
      inspectorTitle: document.getElementById('inspector-title'),
      inspectorStats: document.getElementById('inspector-stats'),
      btnCloseInspector: document.getElementById('btn-close-inspector'),
      btnUpgradeTower: document.getElementById('btn-upgrade-tower'),
      btnSellTower: document.getElementById('btn-sell-tower'),

      // Barra QA
      qaBar: document.getElementById('qa-bar'),
      qaAddCoins: document.getElementById('qa-add-coins'),
      qaSkipWave: document.getElementById('qa-skip-wave'),
      qaToggleGrid: document.getElementById('qa-toggle-grid'),
      qaToggleGod: document.getElementById('qa-toggle-god'),
      qaWin: document.getElementById('qa-win'),
      qaLose: document.getElementById('qa-lose'),

      // Modales
      modalPause: document.getElementById('modal-pause'),
      pauseLevelName: document.getElementById('pause-level-name'),
      pauseSoundEnabled: document.getElementById('pause-sound-enabled'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartLevel: document.getElementById('btn-restart-level'),
      btnPauseToLevels: document.getElementById('btn-pause-to-levels'),

      modalResult: document.getElementById('modal-result'),
      resultTitle: document.getElementById('result-title'),
      resultStars: document.getElementById('result-stars'),
      resultSummary: document.getElementById('result-summary'),
      resultUnlockBanner: document.getElementById('result-unlock-banner'),
      btnResultNext: document.getElementById('btn-result-next'),
      btnResultRetry: document.getElementById('btn-result-retry'),
      btnResultLevels: document.getElementById('btn-result-levels'),

      modalSettings: document.getElementById('modal-settings'),
      settingSoundEnabled: document.getElementById('setting-sound-enabled'),
      settingQaRow: document.getElementById('setting-qa-row'),
      settingQaMode: document.getElementById('setting-qa-mode'),
      settingsQaActions: document.getElementById('settings-qa-actions'),
      btnQaUnlockAll: document.getElementById('btn-qa-unlock-all'),
      btnSettingsCheckUpdate: document.getElementById('btn-settings-check-update'),
      settingsVersionLabel: document.getElementById('settings-version-label'),
      btnResetProgress: document.getElementById('btn-reset-progress'),
      btnCloseSettings: document.getElementById('btn-close-settings'),

      modalGuide: document.getElementById('modal-guide'),
      guideContent: document.getElementById('guide-content'),
      btnCloseGuide: document.getElementById('btn-close-guide'),

      modalShare: document.getElementById('modal-share'),
      sharePreviewImg: document.getElementById('share-preview-img'),
      shareMessageInput: document.getElementById('share-message-input'),
      shareStatusNote: document.getElementById('share-status-note'),
      btnShareWhatsapp: document.getElementById('btn-share-whatsapp'),
      btnShareTelegram: document.getElementById('btn-share-telegram'),
      btnShareX: document.getElementById('btn-share-x'),
      btnShareFacebook: document.getElementById('btn-share-facebook'),
      btnShareEmail: document.getElementById('btn-share-email'),
      btnCloseShare: document.getElementById('btn-close-share'),

      modalInstallIos: document.getElementById('modal-install-ios'),
      btnCloseInstallIos: document.getElementById('btn-close-install-ios'),

      modalUpdate: document.getElementById('modal-update'),
      updateStatusText: document.getElementById('update-status-text'),
      btnApplyUpdate: document.getElementById('btn-apply-update'),
      btnCloseUpdate: document.getElementById('btn-close-update')
    };

    this.shareCapture = null;
    this.shareCapturePromise = null;
    this.canvasViewport = { cssW: 360, cssH: 520, dpr: 1, scaleX: 1, scaleY: 1 };

    this.ctx = this.el.canvas.getContext('2d');
  }

  async init() {
    try {
      this.data = await loadGameData(undefined, (pct, msg) => {
        this.el.loadingBar.style.width = `${pct}%`;
        this.el.loadingStatus.textContent = msg;
      });

      await this.sprites.preloadFromManifest(this.data.themeManifest);

      this.sceneRenderer = new SceneRenderer(this.data.themeManifest, this.sprites);
      this.entityRenderer = new EntityRenderer(this.data.themeManifest, this.sprites);
      this.bocataCinematic = new BocataCinematic(this.data.themeManifest, this.sprites);

      const settings = this.storage.getSettings();
      this.sound = new SoundManager({
        enabled: settings.soundEnabled,
        volume: 1,
        customFiles: this.data.themeManifest?.sounds?.customFiles || {}
      });

      // Desbloquea el audio móvil con el primer gesto en cualquier punto de la pantalla
      const unlockAudioOnce = () => this.sound?.unlock();
      window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
      window.addEventListener('touchstart', unlockAudioOnce, { passive: true });

      this.uiState.previewTowerDefId = this.data.towers[0]?.id || null;
      if (this.el.settingsVersionLabel && this.data?.config?.version) {
        this.el.settingsVersionLabel.textContent = `Versión ${this.data.config.version}`;
      }
      hydrateStaticIcons(document);
      this.syncSettingsUi();
      this.renderGuideModal();
      this.updateMenuSummary();
      initAllTouchScrolls(document);

      // Pregenera en segundo plano la captura para compartir sin ningún salto ni demora al abrir el diálogo
      this.ensureShareCapture();

      // Breve transición para que la pantalla de carga sea visible y fluida
      setTimeout(() => {
        this.showScreen('menu');
      }, 280);
    } catch (err) {
      this.el.loadingStatus.textContent = `Error al cargar datos: ${err.message}`;
      this.el.loadingBar.style.background = '#ef4444';
      console.error(err);
    }
  }

  bindEvents() {
    // Menú principal
    this.el.btnPlayAdventure.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.renderLevelSelector();
      this.showScreen('levels');
    });

    this.el.btnOpenGuide.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.modalGuide.classList.remove('hidden');
      refreshAllTouchScrolls();
    });
    this.el.btnCloseGuide.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.modalGuide.classList.add('hidden');
    });

    // Compartir juego
    this.el.btnOpenShare.addEventListener('click', () => this.openShareModal());
    this.el.btnCloseShare.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.modalShare.classList.add('hidden');
    });
    this.el.btnShareWhatsapp.addEventListener('click', () => this.handleShareChannel('whatsapp'));
    this.el.btnShareTelegram.addEventListener('click', () => this.handleShareChannel('telegram'));
    this.el.btnShareX.addEventListener('click', () => this.handleShareChannel('x'));
    this.el.btnShareFacebook.addEventListener('click', () => this.handleShareChannel('facebook'));
    this.el.btnShareEmail.addEventListener('click', () => this.handleShareChannel('email'));

    this.el.btnOpenSettings.addEventListener('click', () => this.openSettings());
    this.el.btnInstallApp?.addEventListener('click', () => this.handleInstallAppClick());
    this.el.btnCheckUpdate?.addEventListener('click', () => this.handleCheckUpdate());
    this.el.btnSettingsCheckUpdate?.addEventListener('click', () => {
      this.el.modalSettings.classList.add('hidden');
      this.handleCheckUpdate();
    });
    this.el.btnApplyUpdate?.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.updateStatusText.textContent = 'Aplicando nueva versión...';
      this.el.btnApplyUpdate.disabled = true;
      applyAppUpdateReload();
    });
    this.el.btnCloseUpdate?.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.modalUpdate?.classList.add('hidden');
    });
    this.el.btnCloseInstallIos?.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.modalInstallIos?.classList.add('hidden');
    });
    this.el.btnLevelsSettings.addEventListener('click', () => this.openSettings());
    this.el.btnCloseSettings.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.el.modalSettings.classList.add('hidden');
    });

    // Ajustes
    const onSoundToggleChange = (e) => {
      this.storage.setSoundEnabled(e.target.checked);
      this.sound?.setEnabled(e.target.checked);
      this.syncSettingsUi();
      if (e.target.checked) this.sound?.play('ui_click');
    };
    this.el.settingSoundEnabled.addEventListener('change', onSoundToggleChange);
    this.el.pauseSoundEnabled.addEventListener('change', onSoundToggleChange);

    if (QA_FEATURES_ENABLED) {
      this.el.settingQaMode.addEventListener('change', (e) => {
        this.storage.setQaMode(e.target.checked);
        this.syncSettingsUi();
        this.sound?.play('ui_click');
      });

      this.el.btnQaUnlockAll.addEventListener('click', () => {
        this.storage.unlockAllLevels(this.data.levels.length);
        this.renderLevelSelector();
        this.updateMenuSummary();
        this.sound?.play('tower_upgrade');
        this.showToast(`QA: ${this.data.levels.length} días desbloqueados`);
      });
    }

    this.el.btnResetProgress.addEventListener('click', () => {
      const confirmed = window.confirm('¿Seguro que quieres borrar el progreso y volver a Playa · Día 1?');
      if (!confirmed) return;
      this.storage.resetProgress();
      this.renderLevelSelector();
      this.updateMenuSummary();
      this.sound?.play('ui_click');
      this.el.modalSettings.classList.add('hidden');
    });

    // Selector de niveles
    this.el.btnLevelsBack.addEventListener('click', () => {
      this.sound?.play('ui_click');
      this.updateMenuSummary();
      this.showScreen('menu');
    });

    // Bloquea cualquier botón de la pantalla de partida mientras dure una celebración/animación:
    // el primer toque en cualquier parte solo cierra la animación y el siguiente ya actúa normal.
    this.el.screenGame.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.bocataCinematic?.isActive()) return;
        e.preventDefault();
        e.stopPropagation();
        this.cinematicDismissPending = true;
        setTimeout(() => {
          this.cinematicDismissPending = false;
        }, 400);
        this.bocataCinematic.dismissNow();
      },
      true
    );
    this.el.screenGame.addEventListener(
      'click',
      (e) => {
        if (this.bocataCinematic?.isActive() || this.cinematicDismissPending) {
          e.preventDefault();
          e.stopPropagation();
          this.cinematicDismissPending = false;
        }
      },
      true
    );

    // Controles de partida
    this.el.btnStartWave.addEventListener('click', () => this.handleStartWave());
    this.el.btnSpeed.addEventListener('click', () => this.handleToggleSpeed());
    this.el.btnPause.addEventListener('click', () => this.openPauseModal());

    // Canvas (táctil / ratón)
    this.el.canvas.addEventListener('pointerdown', (e) => this.handleCanvasTap(e));

    // Inspector de torre
    this.el.btnCloseInspector.addEventListener('click', () => {
      this.uiState.selectedTowerUid = null;
      this.updateDockUi();
    });
    this.el.btnUpgradeTower.addEventListener('click', () => this.handleUpgradeSelectedTower());
    this.el.btnSellTower.addEventListener('click', () => this.handleSellSelectedTower());

    // Modal Pausa
    this.el.btnResume.addEventListener('click', () => this.closePauseModal());
    this.el.btnRestartLevel.addEventListener('click', () => {
      this.el.modalPause.classList.add('hidden');
      this.startLevel(this.activeLevel);
    });
    this.el.btnPauseToLevels.addEventListener('click', () => {
      this.el.modalPause.classList.add('hidden');
      this.stopGameLoop();
      this.renderLevelSelector();
      this.showScreen('levels');
    });

    // Modal Resultado
    this.el.btnResultRetry.addEventListener('click', () => {
      this.el.modalResult.classList.add('hidden');
      this.startLevel(this.activeLevel);
    });
    this.el.btnResultLevels.addEventListener('click', () => {
      this.el.modalResult.classList.add('hidden');
      this.stopGameLoop();
      this.renderLevelSelector();
      this.showScreen('levels');
    });
    this.el.btnResultNext.addEventListener('click', () => {
      this.el.modalResult.classList.add('hidden');
      const next = this.data.levels.find((l) => l.order === this.activeLevel.order + 1);
      if (next) {
        this.startLevel(next);
      }
    });

    // Botones Barra QA (solo activos si QA_FEATURES_ENABLED = true)
    if (QA_FEATURES_ENABLED) {
      this.el.qaAddCoins.addEventListener('click', () => {
        if (!this.engine) return;
        this.engine.qaAddCoins(200);
        this.updateHud();
        this.updateDockUi();
        this.showToast('QA: +200 monedas');
      });
      this.el.qaSkipWave.addEventListener('click', () => {
        if (!this.engine) return;
        this.engine.qaSkipWave();
        this.updateHud();
        this.updateDockUi();
      });
      this.el.qaToggleGrid.addEventListener('click', () => {
        this.uiState.showQaOverlay = !this.uiState.showQaOverlay;
        this.el.qaToggleGrid.textContent = this.uiState.showQaOverlay ? 'Coords: ON' : 'Coords';
      });
      this.el.qaToggleGod.addEventListener('click', () => {
        if (!this.engine) return;
        const on = this.engine.qaToggleInvulnerable();
        this.el.qaToggleGod.textContent = `Inmune: ${on ? 'ON' : 'OFF'}`;
      });
      this.el.qaWin.addEventListener('click', () => this.engine?.qaForceVictory());
      this.el.qaLose.addEventListener('click', () => this.engine?.qaForceDefeat());
    }

    window.addEventListener('resize', () => {
      this.resizeCanvas();
      refreshAllTouchScrolls();
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        this.resizeCanvas();
      });
    }
  }

  isRunningStandalone() {
    if (typeof window === 'undefined') return false;
    return (
      Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator?.standalone === true
    );
  }

  setupPwaInstall() {
    if (typeof window === 'undefined') return;

    // Registra el Service Worker ligero para habilitar la instalación nativa PWA en producción
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/i.test(ua) && !window.MSStream;
    this.isIosInstallAvailable = isIos && !this.isRunningStandalone();

    // Captura el aviso nativo del navegador (Chrome / Edge / Android) para lanzarlo desde nuestro botón
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredInstallPrompt = event;
      this.updateInstallButtonUi();
    });

    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.isIosInstallAvailable = false;
      this.updateInstallButtonUi();
    });

    this.updateInstallButtonUi();
  }

  updateInstallButtonUi() {
    const standalone = this.isRunningStandalone();
    if (this.el.btnInstallApp) {
      const canShowInstall = !standalone && (Boolean(this.deferredInstallPrompt) || this.isIosInstallAvailable);
      this.el.btnInstallApp.classList.toggle('hidden', !canShowInstall);
    }
    if (this.el.btnCheckUpdate) {
      // En versión app instalada a pantalla completa mostramos el botón "Actualizar app" bajo Ajustes
      this.el.btnCheckUpdate.classList.toggle('hidden', !standalone);
    }
  }

  async handleCheckUpdate() {
    this.sound?.play('ui_click');
    if (!this.el.modalUpdate) return;

    const currentVer = this.data?.config?.version || '1.2.0';
    this.el.updateStatusText.textContent = 'Comprobando si hay una versión nueva...';
    this.el.btnApplyUpdate.classList.add('hidden');
    this.el.btnApplyUpdate.disabled = false;
    this.el.modalUpdate.classList.remove('hidden');

    try {
      const res = await checkForAppUpdate(currentVer);
      if (res.hasUpdate) {
        this.el.updateStatusText.textContent =
          res.remoteVersion !== currentVer
            ? `¡Nueva versión v${res.remoteVersion} disponible! (tienes v${currentVer})`
            : '¡Hay una actualización lista para instalar!';
        this.el.btnApplyUpdate.classList.remove('hidden');
      } else {
        this.el.updateStatusText.textContent = `¡Ya tienes la última versión (v${currentVer})!`;
      }
    } catch {
      this.el.updateStatusText.textContent = 'No se pudo comprobar ahora. Revisa tu conexión e inténtalo de nuevo.';
    }
  }

  async handleInstallAppClick() {
    this.sound?.play('ui_click');
    if (this.deferredInstallPrompt) {
      const promptEvent = this.deferredInstallPrompt;
      this.deferredInstallPrompt = null;
      try {
        await promptEvent.prompt();
        await promptEvent.userChoice;
      } catch {
        // Ignora cancelación o error de navegador
      }
      this.updateInstallButtonUi();
      return;
    }

    if (this.isIosInstallAvailable && this.el.modalInstallIos) {
      this.el.modalInstallIos.classList.remove('hidden');
    }
  }

  showScreen(name) {
    this.el.screenLoading.classList.toggle('hidden', name !== 'loading');
    this.el.screenMenu.classList.toggle('hidden', name !== 'menu');
    this.el.screenLevels.classList.toggle('hidden', name !== 'levels');
    this.el.screenGame.classList.toggle('hidden', name !== 'game');
    refreshAllTouchScrolls();
  }

  openSettings() {
    this.sound?.play('ui_click');
    this.syncSettingsUi();
    this.el.modalSettings.classList.remove('hidden');
  }

  ensureShareCapture() {
    if (this.shareCapture) {
      return Promise.resolve(this.shareCapture);
    }
    if (!this.shareCapturePromise) {
      this.shareCapturePromise = captureStartScreenPng()
        .then((res) => {
          this.shareCapture = res;
          return res;
        })
        .catch(() => null);
    }
    return this.shareCapturePromise;
  }

  async openShareModal() {
    this.sound?.play('ui_click');
    if (!this.el.shareMessageInput.value.trim()) {
      this.el.shareMessageInput.value = DEFAULT_SHARE_MESSAGE;
    }

    // Espera la captura ANTES de mostrar el diálogo para evitar cualquier parpadeo o cambio de altura
    const capture = await this.ensureShareCapture();
    if (capture?.dataUrl) {
      this.el.sharePreviewImg.src = capture.dataUrl;
    }
    this.el.shareStatusNote.textContent = '';
    this.el.modalShare.classList.remove('hidden');
  }

  getSharePayload() {
    const message = this.el.shareMessageInput.value.trim() || DEFAULT_SHARE_MESSAGE;
    const url = typeof window !== 'undefined' && /^https?:/i.test(window.location.href) ? window.location.href : '';
    return { message, url };
  }

  async tryCopyCaptureToClipboard() {
    if (!this.shareCapture?.blob || typeof navigator === 'undefined' || !navigator.clipboard?.write) {
      return false;
    }
    if (typeof ClipboardItem === 'undefined') {
      return false;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': this.shareCapture.blob })]);
      return true;
    } catch {
      return false;
    }
  }

  async handleShareChannel(channel) {
    this.sound?.play('ui_click');
    const capture = await this.ensureShareCapture();
    if (capture?.dataUrl && !this.el.sharePreviewImg.src) {
      this.el.sharePreviewImg.src = capture.dataUrl;
    }

    const payload = this.getSharePayload();

    // En móvil (Web Share API con archivos), envía texto + captura directo a la app elegida (correo o red social)
    // sin descargar ni guardar ninguna copia en la galería del dispositivo
    if (capture?.file && canNativeShareWithFile(capture.file)) {
      try {
        await shareNativeWithFile({ file: capture.file, ...payload });
        this.el.shareStatusNote.textContent = '¡Mensaje y captura compartidos!';
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    const links = buildShareLinks(payload);
    const targetUrl = links[channel];
    if (!targetUrl) return;

    // Copia la captura al portapapeles para pegarla en el cuerpo del mensaje/correo (sin guardarla en galería)
    const copiedImg = await this.tryCopyCaptureToClipboard();

    if (channel === 'email') {
      window.location.href = targetUrl;
      this.el.shareStatusNote.textContent = copiedImg
        ? 'Correo abierto: captura copiada al portapapeles para pegar en el cuerpo.'
        : 'Correo abierto con tu mensaje.';
    } else {
      // En escritorio donde no existe Web Share de archivos, permite adjuntar desde portapapeles o descarga
      if (!copiedImg && capture?.dataUrl && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')) {
        downloadCapturePng(capture.dataUrl, capture.filename);
      }
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      this.el.shareStatusNote.textContent = copiedImg
        ? 'Red abierta con tu mensaje: captura copiada al portapapeles para pegar.'
        : 'Red abierta con tu mensaje.';
    }
  }

  syncSettingsUi() {
    const settings = this.storage.getSettings();
    const qaAllowed = QA_FEATURES_ENABLED;
    const qaActive = qaAllowed && settings.qaMode;

    this.el.settingSoundEnabled.checked = settings.soundEnabled;
    this.el.pauseSoundEnabled.checked = settings.soundEnabled;

    if (this.el.settingQaRow) {
      this.el.settingQaRow.classList.toggle('hidden', !qaAllowed);
      this.el.settingQaRow.style.display = qaAllowed ? '' : 'none';
    }
    this.el.settingQaMode.checked = qaActive;

    this.el.settingsQaActions.classList.toggle('hidden', !qaActive);
    this.el.settingsQaActions.style.display = qaActive ? 'flex' : 'none';
    this.el.qaBar.classList.toggle('hidden', !qaActive);
    if (!qaActive) {
      this.uiState.showQaOverlay = false;
    }
  }

  updateMenuSummary() {
    if (!this.data) return;
    const completedCount = this.storage.getCompletedCount(this.data.levels);
    this.el.menuProgressPill.textContent = `Días: ${completedCount}/${this.data.levels.length}`;
  }

  renderGuideModal() {
    const scenarioItems = this.data.scenarios.map((s) => {
      const vis = this.data.themeManifest.scenes[s.themeId] || {};
      const thumb = vis.badgeImagePath
        ? `<img class="guide-thumb guide-thumb--scene" src="./${vis.badgeImagePath}" alt="${s.scenarioName}" />`
        : uiIcon('bocata', 'lg');
      return `<div class="guide-item">${thumb}<div><strong>${s.scenarioOrder}. ${s.scenarioName}</strong> (${s.stages.length} días)<br/>${s.subtitle}</div></div>`;
    });

    const towerItems = this.data.towers.map((t) => {
      const vis = this.data.themeManifest.towers[t.id] || {};
      const thumb = vis.spritePath
        ? `<img class="guide-thumb" src="./${vis.spritePath}" alt="${t.name}" />`
        : uiIcon('upgrade', 'lg');
      const lv1 = t.levels[0];
      return `<div class="guide-item">${thumb}<div><strong>${t.name}</strong> <span class="inline-stat">(${uiIcon('coin', 'xs')} ${lv1.cost})</span><br/>${t.description}</div></div>`;
    });

    const enemyItems = this.data.enemies.map((e) => {
      const vis = this.data.themeManifest.enemies[e.id] || {};
      const thumb = vis.spritePath
        ? `<img class="guide-thumb" src="./${vis.spritePath}" alt="${e.name}" />`
        : uiIcon('heart', 'lg');
      return `<div class="guide-item">${thumb}<div><strong>${e.name}</strong> <span class="inline-stat">(${uiIcon('heart', 'xs')} ${e.maxHp} · ${uiIcon('bocata', 'xs')} -${e.bocataDamage})</span><br/>${e.description}</div></div>`;
    });

    this.el.guideContent.innerHTML = [
      '<strong style="font-size:13px;color:#bae6fd">Excursiones de aventura</strong>',
      ...scenarioItems,
      '<strong style="font-size:13px;color:#fde047;margin-top:6px">Torres defensivas</strong>',
      ...towerItems,
      '<strong style="font-size:13px;color:#fca5a5;margin-top:6px">Enemigos hambrientos</strong>',
      ...enemyItems
    ].join('');
  }

  renderLevelSelector() {
    this.el.levelList.innerHTML = '';

    for (const scenario of this.data.scenarios) {
      const firstStageOrder = scenario.stages[0]?.order ?? 1;
      const scenarioUnlocked = this.storage.isLevelUnlocked(firstStageOrder);
      const sceneVisual = this.data.themeManifest.scenes[scenario.themeId] || {};
      const [c1, c2] = sceneVisual.cardGradient || ['#334155', '#1e293b'];

      const completedStages = this.storage.getCompletedCount(scenario.stages);

      const card = document.createElement('article');
      card.className = `level-card ${scenarioUnlocked ? '' : 'locked'}`;

      const badgeContent = sceneVisual.badgeImagePath
        ? `<img class="level-badge-img" src="./${sceneVisual.badgeImagePath}" alt="${scenario.scenarioName}" />`
        : uiIcon('bocata', 'lg');
      const badgeStyle = sceneVisual.badgeImagePath ? '' : `style="background: linear-gradient(135deg, ${c1}, ${c2})"`;

      card.innerHTML = `
        <div class="level-card-top">
          <div class="level-badge ${sceneVisual.badgeImagePath ? 'level-badge--img' : ''}" ${badgeStyle}>
            ${badgeContent}
          </div>
          <div class="level-info">
            <h3>${scenario.scenarioOrder}. ${scenario.scenarioName}</h3>
            <p>${scenario.subtitle}</p>
          </div>
          <span class="scenario-count-pill" title="Días completados">${completedStages}/${scenario.stages.length}</span>
        </div>
        <div class="stage-grid"></div>
      `;

      const stageGrid = card.querySelector('.stage-grid');

      if (!scenarioUnlocked) {
        const lockNote = document.createElement('div');
        lockNote.className = 'scenario-locked-note';
        lockNote.innerHTML = `${uiIcon('lock', 'xs')} Completa los 3 días de la excursión anterior`;
        stageGrid.appendChild(lockNote);
      } else {
        for (const stage of scenario.stages) {
          const unlocked = this.storage.isLevelUnlocked(stage.order);
          const record = this.storage.getLevelRecord(stage.id);
          const starsHtml = record?.completed
            ? renderStarsHtml(record.stars, 3, 'xs')
            : unlocked
              ? `<span class="inline-stat">${uiIcon('play', 'sm')} Jugar</span>`
              : uiIcon('lock', 'sm');

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.disabled = !unlocked;
          btn.className = `btn stage-btn ${unlocked ? (record?.completed ? 'btn-secondary' : 'btn-primary') : 'btn-secondary'}`;
          btn.innerHTML = `
            <span class="stage-btn-num">Día ${stage.stageNumber}</span>
            <span class="stage-btn-diff">${stage.difficultyLabel || ''}</span>
            <span class="stage-btn-stars">${starsHtml}</span>
          `;

          if (unlocked) {
            btn.addEventListener('click', () => {
              this.sound?.play('ui_click');
              this.startLevel(stage);
            });
          }
          stageGrid.appendChild(btn);
        }
      }

      this.el.levelList.appendChild(card);
    }

    refreshAllTouchScrolls();
  }

  async startLevel(level) {
    this.stopGameLoop();
    this.activeLevel = level;

    // Precarga el fondo 3D específico de esta fase antes de dibujar el primer fotograma
    if (level.backgroundSpritePath) {
      await this.sprites.loadImage(level.backgroundSpritePath);
    }

    this.uiState.selectedSlotId = null;
    this.uiState.selectedTowerUid = null;
    this.uiState.previewTowerDefId = this.data.towers[0]?.id || null;

    this.engine = new GameEngine({
      config: this.data.config,
      towersById: this.data.towersById,
      enemiesById: this.data.enemiesById,
      level,
      onEvent: (evt) => this.handleEngineEvent(evt)
    });

    this.el.qaToggleGod.textContent = 'Inmune: OFF';
    this.el.btnSpeed.textContent = 'x1';
    this.el.modalPause.classList.add('hidden');
    this.el.modalResult.classList.add('hidden');

    this.showScreen('game');
    this.syncSettingsUi();
    this.resizeCanvas();
    this.renderTowerShop();
    this.updateHud();
    this.updateDockUi();
    this.showToast(`${level.scenarioName} · ${level.stageTitle}`);

    this.lastFrameTime = performance.now();
    const loop = (now) => {
      const dt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;

      this.engine.update(dt);
      if (!this.engine.paused) {
        this.bocataCinematic?.update(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stopGameLoop() {
    this.bocataCinematic?.cancel();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resizeCanvas() {
    if (!this.engine || !this.el.canvas) return;
    const wrapper = this.el.canvas.parentElement;
    if (!wrapper) return;

    const logicalW = this.engine.width;
    const logicalH = this.engine.height;
    const cssW = Math.max(100, Math.round(wrapper.clientWidth));
    const cssH = Math.max(100, Math.round(wrapper.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Llena el 100 % de ancho y alto de la pantalla sin bandas laterales ni cortes de mar/terreno
    const scaleX = cssW / logicalW;
    const scaleY = cssH / logicalH;

    this.canvasViewport = { cssW, cssH, dpr, scaleX, scaleY };

    this.el.canvas.style.width = `${cssW}px`;
    this.el.canvas.style.height = `${cssH}px`;
    this.el.canvas.width = Math.round(cssW * dpr);
    this.el.canvas.height = Math.round(cssH * dpr);
  }

  renderFrame() {
    if (!this.engine) return;
    const vp = this.canvasViewport;
    this.ctx.setTransform(vp.dpr * vp.scaleX, 0, 0, vp.dpr * vp.scaleY, 0, 0);
    this.ctx.clearRect(0, 0, this.engine.width, this.engine.height);

    this.uiState.hideGoalBocata = Boolean(this.bocataCinematic?.hidesGoalBocata());
    this.sceneRenderer.drawScene(this.ctx, this.engine, this.uiState);
    this.entityRenderer.drawEntities(this.ctx, this.engine, this.uiState);
    this.bocataCinematic?.draw(this.ctx);
  }

  handleEngineEvent(evt) {
    switch (evt.type) {
      case 'tower_placed':
        this.sound?.play('tower_place');
        this.updateHud();
        this.updateDockUi();
        break;
      case 'tower_upgraded':
        this.sound?.play('tower_upgrade');
        this.updateHud();
        this.updateDockUi();
        break;
      case 'tower_sold':
        this.sound?.play('tower_sell');
        this.updateHud();
        this.updateDockUi();
        break;
      case 'shot_fired':
        this.sound?.play(evt.soundEffect || 'shoot_water');
        break;
      case 'enemy_killed':
        this.sound?.play('enemy_killed');
        this.updateHud();
        this.updateDockUi();
        break;
      case 'bocata_bitten':
        this.sound?.play('bocata_bitten');
        this.updateHud();
        this.showToast('¡Ay! ¡Han mordido el bocata!');
        break;
      case 'wave_started':
        this.sound?.play('wave_start');
        this.updateHud();
        this.updateDockUi();
        this.showToast(`Oleada ${evt.waveNumber}: ${evt.title}`);
        break;
      case 'wave_cleared':
        this.sound?.play('wave_cleared');
        this.uiState.selectedTowerUid = null;
        this.updateHud();
        this.updateDockUi();
        if (this.bocataCinematic && this.engine) {
          this.bocataCinematic.startWaveVictory({
            startPos: this.engine.goalPosition,
            width: this.engine.width,
            height: this.engine.height,
            waveNumber: evt.waveNumber,
            bonusCoins: evt.bonusCoins,
            isFinalVictory: false
          });
        } else {
          this.showToast(`¡Oleada ${evt.waveNumber} superada! +${evt.bonusCoins} monedas`);
        }
        break;
      case 'victory':
        if (evt.levelOrder === this.data.levels.length) {
          this.sound?.play('grand_finale');
        } else {
          this.sound?.play('victory');
        }
        this.handleVictory(evt);
        break;
      case 'defeat':
        this.sound?.play('defeat');
        this.handleDefeat(evt);
        break;
      default:
        break;
    }
  }

  handleCanvasTap(event) {
    if (!this.engine || this.engine.paused) return;
    this.sound?.unlock();

    // Si hay una animación de bocata activa, el toque ya se ha gestionado para cerrarla sin tocar torres
    if (this.bocataCinematic?.isActive()) {
      return;
    }

    const rect = this.el.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * this.engine.width;
    const y = ((event.clientY - rect.top) / rect.height) * this.engine.height;

    const hitRadius = (this.data.config.gameplay.slotRadiusPx || 20) + 10;

    // 1. ¿Tocó una torre ya colocada?
    for (const tower of this.engine.towers) {
      if (Math.hypot(tower.x - x, tower.y - y) <= hitRadius) {
        this.uiState.selectedTowerUid = tower.uid;
        this.uiState.selectedSlotId = null;
        this.sound?.play('ui_click');
        this.updateDockUi();
        return;
      }
    }

    // 2. ¿Tocó un hueco libre?
    for (const slot of this.engine.slots) {
      if (!slot.towerId && Math.hypot(slot.x - x, slot.y - y) <= hitRadius) {
        this.uiState.selectedTowerUid = null;

        // Si ya tenía este hueco seleccionado y hay torre elegida en la tienda, la construye con el segundo toque
        if (this.uiState.selectedSlotId === slot.id && this.uiState.previewTowerDefId) {
          this.tryPlaceTower(slot.id, this.uiState.previewTowerDefId);
        } else {
          this.uiState.selectedSlotId = slot.id;
          this.sound?.play('ui_click');
          this.updateDockUi();
        }
        return;
      }
    }

    // 3. Toque en zona vacía: deselecciona
    this.uiState.selectedSlotId = null;
    this.uiState.selectedTowerUid = null;
    this.updateDockUi();
  }

  tryPlaceTower(slotId, towerDefId) {
    const res = this.engine.placeTower(slotId, towerDefId);
    if (!res.ok) {
      this.showToast(res.reason);
      return;
    }
    this.uiState.selectedSlotId = null;
    this.updateHud();
    this.updateDockUi();
  }

  renderTowerShop() {
    this.el.towerShop.innerHTML = '';

    for (const towerDef of this.data.towers) {
      const visual = this.data.themeManifest.towers[towerDef.id] || {};
      const cost = towerDef.levels[0].cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tower-card';
      btn.dataset.towerId = towerDef.id;
      const iconHtml = visual.spritePath
        ? `<img class="t-sprite" src="./${visual.spritePath}" alt="${towerDef.name}" />`
        : uiIcon('upgrade', 'lg');

      btn.innerHTML = `
        ${iconHtml}
        <span class="t-name">${towerDef.shortName || towerDef.name}</span>
        <span class="t-cost">${uiIcon('coin', 'xs')}${cost}</span>
      `;

      btn.addEventListener('click', () => {
        this.sound?.unlock();
        this.uiState.previewTowerDefId = towerDef.id;

        if (this.uiState.selectedSlotId) {
          this.tryPlaceTower(this.uiState.selectedSlotId, towerDef.id);
        } else {
          this.sound?.play('ui_click');
          this.showToast(`${towerDef.name}: toca un hueco (+) para colocarla`);
          this.updateDockUi();
        }
      });

      this.el.towerShop.appendChild(btn);
    }
  }

  updateHud() {
    if (!this.engine) return;
    const displayWave = Math.max(1, this.engine.currentWaveIndex + 1);
    this.el.hudWave.textContent = `Oleada ${displayWave}/${this.engine.totalWaves}`;
    this.el.hudCoins.innerHTML = `${uiIcon('coin', 'sm')} ${this.engine.coins}`;
    this.el.hudLives.innerHTML = `${uiIcon('bocata', 'sm')} ${this.engine.bocataLives}`;
  }

  updateDockUi() {
    if (!this.engine) return;

    // Inspector si hay torre seleccionada
    if (this.uiState.selectedTowerUid) {
      const tower = this.engine.getTowerById(this.uiState.selectedTowerUid);
      if (tower) {
        const def = this.data.towersById[tower.defId];
        const stats = this.engine.getTowerCurrentStats(tower);
        const nextStats = this.engine.getTowerNextStats(tower);
        const sellValue = this.engine.getTowerSellValue(tower);

        this.el.towerInspector.classList.remove('hidden');
        this.el.towerShopContainer.classList.add('hidden');

        this.el.inspectorTitle.textContent = `${def.name} · Nv.${tower.levelIndex + 1}`;
        this.el.inspectorStats.textContent = `Daño ${stats.damage} · Rango ${stats.range} · Cadencia ${stats.fireRate}/s`;

        if (nextStats) {
          this.el.btnUpgradeTower.disabled = this.engine.coins < nextStats.cost;
          this.el.btnUpgradeTower.innerHTML = `${uiIcon('upgrade', 'xs')} Mejorar (${uiIcon('coin', 'xs')}${nextStats.cost})`;
        } else {
          this.el.btnUpgradeTower.disabled = true;
          this.el.btnUpgradeTower.innerHTML = `${uiIcon('star_full', 'xs')} Nivel Máximo`;
        }

        this.el.btnSellTower.innerHTML = `${uiIcon('sell', 'xs')} Vender (+${sellValue})`;
        const wrapper = this.el.canvas?.parentElement;
        if (wrapper && Math.round(wrapper.clientHeight) !== this.canvasViewport.cssH) {
          this.resizeCanvas();
        }
        return;
      }
      this.uiState.selectedTowerUid = null;
    }

    // Tienda normal
    this.el.towerInspector.classList.add('hidden');
    this.el.towerShopContainer.classList.remove('hidden');

    const nextWave = this.engine.getNextWaveInfo();
    const waveReadyToStart = this.engine.phase === 'preparing' && Boolean(nextWave);
    this.el.btnStartWave.classList.toggle('btn-wave-ready', waveReadyToStart);

    if (waveReadyToStart) {
      this.el.btnStartWave.disabled = false;
      this.el.btnStartWave.innerHTML = `${uiIcon('play', 'xs')} Oleada ${nextWave.waveNumber}`;
      this.el.dockWaveHint.textContent = this.uiState.selectedSlotId
        ? 'Elige una torre abajo'
        : `Siguiente: ${nextWave.title}`;
    } else if (this.engine.phase === 'wave') {
      this.el.btnStartWave.disabled = true;
      this.el.btnStartWave.innerHTML = `${uiIcon('bocata', 'xs')} Defiende tu bocata`;
      this.el.dockWaveHint.textContent = this.uiState.selectedSlotId
        ? 'Elige una torre abajo'
        : 'Coloca o mejora torres';
    } else {
      this.el.btnStartWave.disabled = true;
    }

    // Actualiza estado visual de cada tarjeta de torre
    for (const card of this.el.towerShop.querySelectorAll('.tower-card')) {
      const id = card.dataset.towerId;
      const cost = this.data.towersById[id].levels[0].cost;
      card.classList.toggle('active', id === this.uiState.previewTowerDefId);
      card.classList.toggle('cant-afford', this.engine.coins < cost);
    }

    // Reajusta el canvas si el dock cambió de altura en algún dispositivo estrecho
    const wrapper = this.el.canvas?.parentElement;
    if (wrapper && Math.round(wrapper.clientHeight) !== this.canvasViewport.cssH) {
      this.resizeCanvas();
    }
  }

  handleStartWave() {
    if (!this.engine || this.bocataCinematic?.isActive()) return;
    this.sound?.unlock();
    const res = this.engine.startNextWave();
    if (!res.ok) {
      this.showToast(res.reason);
    }
    this.updateHud();
    this.updateDockUi();
  }

  handleToggleSpeed() {
    if (!this.engine || this.bocataCinematic?.isActive()) return;
    const speeds = this.data.config.gameplay.speedMultipliers || [1, 2];
    const currentIdx = speeds.indexOf(this.engine.speedMultiplier);
    const nextSpeed = speeds[(currentIdx + 1) % speeds.length];
    this.engine.setSpeedMultiplier(nextSpeed);
    this.el.btnSpeed.textContent = `x${nextSpeed}`;
    this.sound?.play('ui_click');
  }

  handleUpgradeSelectedTower() {
    if (!this.engine || !this.uiState.selectedTowerUid) return;
    const res = this.engine.upgradeTower(this.uiState.selectedTowerUid);
    if (!res.ok) {
      this.showToast(res.reason);
    }
    this.updateHud();
    this.updateDockUi();
  }

  handleSellSelectedTower() {
    if (!this.engine || !this.uiState.selectedTowerUid) return;
    const res = this.engine.sellTower(this.uiState.selectedTowerUid);
    if (res.ok) {
      this.uiState.selectedTowerUid = null;
      this.updateHud();
      this.updateDockUi();
    }
  }

  openPauseModal() {
    if (!this.engine || this.bocataCinematic?.isActive()) return;
    this.engine.setPaused(true);
    this.el.pauseLevelName.textContent = `${this.activeLevel.scenarioName} · ${this.activeLevel.stageTitle}`;
    this.el.modalPause.classList.remove('hidden');
    this.sound?.play('ui_click');
  }

  closePauseModal() {
    if (!this.engine) return;
    this.engine.setPaused(false);
    this.el.modalPause.classList.add('hidden');
    this.sound?.play('ui_click');
  }

  handleVictory(evt) {
    const saved = this.storage.recordVictory(
      evt.levelId,
      evt.levelOrder,
      evt.stars,
      evt.score,
      this.data.levels.length
    );

    this.el.resultTitle.innerHTML = `${uiIcon('trophy', 'md')} ¡Bocata a salvo!`;
    this.el.resultStars.innerHTML = renderStarsHtml(evt.stars, 3, 'xl');
    this.el.resultSummary.textContent = `Mordiscos restantes: ${evt.remainingLives}/${evt.maxLives} · Puntuación: ${evt.score}`;

    if (saved.newlyUnlockedOrder) {
      const unlockedLevel = this.data.levels.find((l) => l.order === saved.newlyUnlockedOrder);
      const isNewScenario = unlockedLevel && unlockedLevel.scenarioId !== this.activeLevel.scenarioId;
      this.el.resultUnlockBanner.innerHTML = isNewScenario
        ? `${uiIcon('trophy', 'sm')} ¡Nueva excursión desbloqueada: ${unlockedLevel.scenarioName}!`
        : `${uiIcon('unlock', 'sm')} ¡Desbloqueado: ${unlockedLevel?.name || 'Siguiente día'}!`;
      this.el.resultUnlockBanner.classList.remove('hidden');
    } else if (evt.levelOrder === this.data.levels.length) {
      this.el.resultUnlockBanner.innerHTML = `${uiIcon('trophy', 'sm')} ¡Has completado los 12 días de las 4 excursiones!`;
      this.el.resultUnlockBanner.classList.remove('hidden');
    } else {
      this.el.resultUnlockBanner.classList.add('hidden');
    }

    const nextLevel = this.data.levels.find((l) => l.order === evt.levelOrder + 1);
    const hasNext = Boolean(nextLevel);
    if (hasNext) {
      const nextLabel =
        nextLevel.scenarioId !== this.activeLevel.scenarioId
          ? `Ir a ${nextLevel.scenarioName}`
          : `Siguiente: Día ${nextLevel.stageNumber}`;
      this.el.btnResultNext.innerHTML = `${uiIcon('play', 'md')} ${nextLabel}`;
    }
    this.el.btnResultNext.classList.toggle('hidden', !hasNext);
    this.updateMenuSummary();

    const isGameComplete = evt.levelOrder === this.data.levels.length;
    const revealVictoryModal = () => {
      if (this.engine?.phase === 'victory') {
        this.el.modalResult.classList.remove('hidden');
      }
    };

    if (this.bocataCinematic && this.engine) {
      if (isGameComplete) {
        // Gran final: última oleada del último día del último escenario -> el bocata se envuelve en papel
        this.bocataCinematic.startGrandFinale({
          startPos: this.engine.goalPosition,
          width: this.engine.width,
          height: this.engine.height,
          onWrapSound: () => this.sound?.play('paper_wrap'),
          onSealSound: () => this.sound?.play('tower_upgrade'),
          onComplete: revealVictoryModal
        });
      } else {
        const upgraded = this.bocataCinematic.upgradeToFinalVictory({ onComplete: revealVictoryModal });
        if (!upgraded) {
          this.bocataCinematic.startWaveVictory({
            startPos: this.engine.goalPosition,
            width: this.engine.width,
            height: this.engine.height,
            waveNumber: this.engine.totalWaves,
            bonusCoins: 0,
            isFinalVictory: true,
            onComplete: revealVictoryModal
          });
        }
      }
    } else {
      revealVictoryModal();
    }
  }

  handleDefeat(evt) {
    this.el.resultTitle.textContent = '¡Se comieron el bocata!';
    this.el.resultStars.innerHTML = `<span class="stars-row">${uiIcon('bocata', 'xl')}</span>`;
    this.el.resultSummary.textContent = `Llegaste hasta la oleada ${evt.waveReached} · Puntuación: ${evt.score}`;
    this.el.resultUnlockBanner.classList.add('hidden');
    this.el.btnResultNext.classList.add('hidden');

    const revealDefeatModal = () => {
      if (this.engine?.phase === 'defeat') {
        this.el.modalResult.classList.remove('hidden');
      }
    };

    if (this.bocataCinematic && this.engine) {
      this.bocataCinematic.startDefeatBites({
        startPos: this.engine.goalPosition,
        width: this.engine.width,
        height: this.engine.height,
        onBiteSound: () => this.sound?.play('bocata_bitten'),
        onComplete: revealDefeatModal
      });
    } else {
      revealDefeatModal();
    }
  }

  showToast(message) {
    this.el.gameToast.textContent = message;
    this.el.gameToast.classList.add('visible');
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.el.gameToast.classList.remove('visible');
    }, 2200);
  }
}

const app = new BocataDefenseApp();
app.init();
