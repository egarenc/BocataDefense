/**
 * Comprobador ligero de actualizaciones PWA para BocataDefense.
 * Compara versiones semánticas (ej. "1.2.0" vs "1.3.0") contra data/game-config.json
 * evitando caché del navegador, y fuerza la revisión del Service Worker.
 */

export function parseSemver(versionStr) {
  const parts = String(versionStr || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

export function isNewerVersion(currentVersion, remoteVersion) {
  const cur = parseSemver(currentVersion);
  const rem = parseSemver(remoteVersion);
  for (let i = 0; i < 3; i += 1) {
    if (rem[i] > cur[i]) return true;
    if (rem[i] < cur[i]) return false;
  }
  return false;
}

/**
 * Consulta la versión publicada en el servidor sin caché y dispara registration.update()
 * en el Service Worker si está registrado.
 */
export async function checkForAppUpdate(currentVersion, fetchImpl = fetch) {
  let swUpdated = false;

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        if (reg.waiting || reg.installing) {
          swUpdated = true;
        }
      }
    } catch {
      // Continuamos igualmente comprobando la versión en game-config.json
    }
  }

  const url = `./data/game-config.json?check=${Date.now()}`;
  const response = await fetchImpl(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`No se pudo comprobar la versión (HTTP ${response.status})`);
  }

  const remoteConfig = await response.json();
  const remoteVersion = remoteConfig?.version || currentVersion;
  const hasUpdate = swUpdated || isNewerVersion(currentVersion, remoteVersion);

  return {
    hasUpdate,
    currentVersion,
    remoteVersion
  };
}

/**
 * Limpia posibles cachés del navegador y recarga la app desde cero para aplicar la nueva versión.
 */
export async function applyAppUpdateReload() {
  if (typeof caches !== 'undefined' && caches?.keys) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {
      // Ignoramos si el navegador restringe Cache Storage
    }
  }

  if (typeof window !== 'undefined') {
    const cleanUrl = `${window.location.origin}${window.location.pathname}?updated=${Date.now()}`;
    window.location.replace(cleanUrl);
  }
}
