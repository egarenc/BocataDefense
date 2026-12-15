# 🥪 Bocata Defense

Videojuego **Tower Defense** diseñado para móvil en formato vertical (inicio del camino abajo y meta con el bocata arriba), con arquitectura modular, datos 100% editables en JSON, capa visual desacoplada, sonido ligero activable y herramientas de prueba integradas para QA.

## Escenarios de Aventura (desbloqueo progresivo)
1. **Playa del Bocata** *(desbloqueado desde el inicio)* — El bocata reposa en la arena sobre una toalla a rayas.
2. **Claro del Bosque** — El bocata descansa sobre una silla plegable de camping.
3. **Parque Infantil** — El bocata aguarda sobre un banco de madera.
4. **Terminal de Aeropuerto** — El bocata está en el suelo sobre papel de aluminio junto al gran ventanal panorámico.

Al completar un escenario se desbloquea el siguiente automáticamente y puedes repetir cualquiera de los ya desbloqueados.

---

## Cómo ejecutarlo en tu equipo

No requiere instalar librerías pesadas para jugar ni para ejecutar los tests (usa Node.js puro):

```bash
node server.mjs
```
*(En terminales sin restricción de scripts PowerShell también puedes usar `npm run dev`.)*

Abre en tu navegador: `http://127.0.0.1:8080`

### Ejecutar pruebas automatizadas (QA)
```bash
node --test tests/game-data-and-engine.test.mjs
node tests/validate-data.mjs
```

---

## Estructura del proyecto (diseñada para personalizar y mantener con facilidad)

- `data/` — **Datos del juego (editables sin tocar código)**:
  - `data/game-config.json`: reglas globales, velocidad, reembolso de venta y orden de niveles.
  - `data/towers.json`: torres, costes, daño, rango, cadencia, ralentización y área por nivel.
  - `data/enemies.json`: vida, velocidad, recompensa y mordiscos al bocata de cada enemigo.
  - `data/levels/01-playa.json` ... `04-aeropuerto.json`: camino (`path`), huecos de torres (`towerSlots`) y oleadas (`waves`) de cada escenario.
- `visual/` — **Capa visual totalmente separada de la mecánica**:
  - `visual/theme-manifest.json`: colores, iconos y rutas opcionales (`spritePath`) para sustituir fondos, bocata, torres o enemigos por tus propios PNG/SVG.
  - `visual/ui-theme.css`: aspecto de menús, pantalla de carga y HUD (con variables CSS arriba del archivo).
  - `visual/renderers/`: renderizadores de escenarios, torres, enemigos y efectos.
  - `visual/assets/`: carpeta donde colocar tus imágenes o sonidos personalizados.
- `audio/` — **Sonido ligero y activable**:
  - `audio/sound-manager.js`: sintetizador en Web Audio API (0 KB de recursos) con botón de silencio, volumen y soporte opcional para archivos `.ogg`/`.mp3`.
- `src/core/` — **Mecánica pura (sin DOM ni gráficos)**:
  - `game-engine.js`, `path-utils.js`, `storage.js`, `data-loader.js`.
- `src/main.js` — Controlador de pantallas móviles y flujo de juego.

---

## Modo QA integrado

Desde **⚙️ Ajustes**, puedes activar **🧪 Modo QA (herramientas de test)** para disponer de:
- Desbloquear los 4 escenarios con un clic (o reiniciar el progreso al estado inicial).
- Barra QA en partida: `+200🪙`, `Saltar oleada`, `Coords` (muestra en pantalla las coordenadas normalizadas de cada hueco y punto del camino para editar los JSON fácilmente), `Inmune ON/OFF`, y botones directos de `Victoria` / `Derrota`.

---

## Cómo exportarlo a app de Android (Capacitor)

El proyecto ya incluye `capacitor.config.json` y `manifest.webmanifest`. Cuando quieras generar el proyecto nativo de Android (APK/AAB) con Android Studio:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
