/**
 * Cargador opcional de sprites personalizados definidos en visual/theme-manifest.json.
 * Si un recurso tiene spritePath = null o falla al cargar, el renderizador usa
 * automáticamente el arte vectorial incorporado.
 */

export class SpriteLoader {
  constructor() {
    this.images = new Map();
  }

  async preloadFromManifest(themeManifest) {
    const paths = new Set();

    if (themeManifest?.bocata?.spritePath) {
      paths.add(themeManifest.bocata.spritePath);
    }
    for (const scene of Object.values(themeManifest?.scenes || {})) {
      if (scene?.backgroundSpritePath) {
        paths.add(scene.backgroundSpritePath);
      }
    }
    for (const tower of Object.values(themeManifest?.towers || {})) {
      if (tower?.spritePath) {
        paths.add(tower.spritePath);
      }
    }
    for (const enemy of Object.values(themeManifest?.enemies || {})) {
      if (enemy?.spritePath) {
        paths.add(enemy.spritePath);
      }
    }
    for (const propPath of Object.values(themeManifest?.props || {})) {
      if (propPath) {
        paths.add(propPath);
      }
    }

    const tasks = [...paths].map((src) => this.loadImage(src));
    await Promise.allSettled(tasks);
  }

  loadImage(src) {
    if (this.images.has(src)) {
      return Promise.resolve(this.images.get(src));
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(src, img);
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = `./${src}`;
    });
  }

  get(src) {
    if (!src) {
      return null;
    }
    return this.images.get(src) || null;
  }
}
