/**
 * Gestor de compartir de Bocata Defense.
 * - Genera una captura PNG real de alta nitidez (720x1100) de la pantalla de inicio
 *   usando los propios sprites 3D e iconos del juego (sin dependencias externas).
 * - Construye los enlaces para WhatsApp, Telegram, X, Facebook y correo electrónico.
 * - En móviles/navegadores compatibles con Web Share API adjunta directamente la imagen PNG;
 *   en escritorio o clientes mailto: descarga la captura automáticamente para adjuntarla con un clic.
 */

export const DEFAULT_SHARE_MESSAGE =
  'Mira qué juego más divertido para defender nuestros bocadillos en las excursiones';

export const CAPTURE_FILENAME = 'bocata-defense-inicio.png';

export function buildShareLinks({ message = DEFAULT_SHARE_MESSAGE, url = '' } = {}) {
  const cleanMsg = String(message || DEFAULT_SHARE_MESSAGE).trim();
  const cleanUrl = String(url || '').trim();
  const fullText = cleanUrl ? `${cleanMsg} — ${cleanUrl}` : cleanMsg;

  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(fullText)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(cleanUrl)}&text=${encodeURIComponent(cleanMsg)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(cleanMsg)}${cleanUrl ? `&url=${encodeURIComponent(cleanUrl)}` : ''}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cleanUrl || 'https://bocatadefense.app')}&quote=${encodeURIComponent(cleanMsg)}`,
    email: `mailto:?subject=${encodeURIComponent('Bocata Defense - ¡Mira qué juego más divertido!')}&body=${encodeURIComponent(
      `${fullText}\n\n(Adjunto la captura de la pantalla de inicio del juego)`
    )}`
  };
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Renderiza una captura PNG vertical fiel a la pantalla de inicio de Bocata Defense.
 */
export async function captureStartScreenPng() {
  const W = 720;
  const H = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fondo cinematográfico igual al menú principal
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1b6b93');
  bg.addColorStop(0.5, '#24577a');
  bg.addColorStop(1, '#2e3f5e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Luces bokeh cálidas y tropicales
  for (const [bx, by, br, col] of [
    [160, 160, 290, 'rgba(254, 240, 138, 0.25)'],
    [600, 240, 320, 'rgba(103, 232, 249, 0.24)'],
    [360, 990, 360, 'rgba(251, 146, 60, 0.26)']
  ]) {
    const g = ctx.createRadialGradient(bx, by, 10, bx, by, br);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carga los sprites 3D reales del logo y los 4 iconos de escenarios
  const [bocata, tower, ant, dog, icBeach, icForest, icPark, icAirport] = await Promise.all([
    loadImg('./visual/assets/sprites/bocata.png'),
    loadImg('./visual/assets/sprites/tower_water_gun.png'),
    loadImg('./visual/assets/sprites/enemy_ant.png'),
    loadImg('./visual/assets/sprites/enemy_hungry_dog.png'),
    loadImg('./visual/assets/icons/icon_beach.png'),
    loadImg('./visual/assets/icons/icon_forest.png'),
    loadImg('./visual/assets/icons/icon_playground.png'),
    loadImg('./visual/assets/icons/icon_airport.png')
  ]);

  // Emblema solar central del logo
  const cx = W / 2;
  const cy = 320;
  const sunG = ctx.createRadialGradient(cx - 24, cy - 30, 18, cx, cy, 185);
  sunG.addColorStop(0, '#fffbeb');
  sunG.addColorStop(0.4, '#fde047');
  sunG.addColorStop(0.75, '#f59e0b');
  sunG.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.fill();

  // 3 Miniaturas alrededor (torre arriba, hormiga izquierda, perro derecha)
  const minis = [
    { x: cx, y: 146, r: 74, c1: '#e0f2fe', c2: '#38bdf8', c3: '#0369a1', img: tower },
    { x: cx - 186, y: 312, r: 70, c1: '#ffedd5', c2: '#fb923c', c3: '#c2410c', img: ant },
    { x: cx + 186, y: 312, r: 70, c1: '#dcfce7', c2: '#4ade80', c3: '#15803d', img: dog }
  ];

  for (const m of minis) {
    ctx.save();
    ctx.shadowColor = 'rgba(10, 20, 34, 0.45)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    const mg = ctx.createRadialGradient(m.x - 18, m.y - 20, 8, m.x, m.y, m.r);
    mg.addColorStop(0, m.c1);
    mg.addColorStop(0.55, m.c2);
    mg.addColorStop(1, m.c3);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (m.img) {
      const sz = m.r * 1.65;
      ctx.drawImage(m.img, m.x - sz / 2, m.y - sz / 2, sz, sz);
    }
  }

  // Bocata 3D protagonista en el centro
  if (bocata) {
    ctx.save();
    ctx.shadowColor = 'rgba(68, 28, 6, 0.55)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(bocata, cx - 140, cy - 125, 280, 250);
    ctx.restore();
  }

  // Título divertido "Bocata" + cinta "DEFENSE"
  ctx.save();
  ctx.translate(cx, 536);
  ctx.rotate(-0.04);
  ctx.font = '700 108px Fredoka, "Comic Sans MS", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5c1d08';
  ctx.fillText('Bocata', 0, 12);
  ctx.fillStyle = '#9a3412';
  ctx.fillText('Bocata', 0, 6);
  const titleG = ctx.createLinearGradient(0, -54, 0, 48);
  titleG.addColorStop(0, '#fffdf2');
  titleG.addColorStop(0.45, '#fef08a');
  titleG.addColorStop(1, '#f59e0b');
  ctx.fillStyle = titleG;
  ctx.fillText('Bocata', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(cx, 616);
  ctx.rotate(0.025);
  const pillG = ctx.createLinearGradient(0, -28, 0, 28);
  pillG.addColorStop(0, '#fb7185');
  pillG.addColorStop(0.6, '#e11d48');
  pillG.addColorStop(1, '#9f1239');
  ctx.fillStyle = pillG;
  ctx.beginPath();
  ctx.roundRect(-156, -28, 312, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  ctx.font = '700 34px Fredoka, "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('D E F E N S E', 0, 2);
  ctx.restore();

  // Subtítulo amistoso
  ctx.fillStyle = '#fef3c7';
  ctx.font = '600 28px Fredoka, "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Defiende tu bocadillo en tus excursiones', cx, 704);

  // 4 iconos 3D de escenarios
  const scenes = [
    { img: icBeach, label: 'Playa' },
    { img: icForest, label: 'Bosque' },
    { img: icPark, label: 'Parque' },
    { img: icAirport, label: 'Aeropuerto' }
  ];
  const startX = 126;
  const gap = 156;
  for (let i = 0; i < scenes.length; i += 1) {
    const sx = startX + i * gap;
    const sy = 810;
    if (scenes[i].img) {
      ctx.save();
      ctx.shadowColor = 'rgba(10, 18, 30, 0.45)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(scenes[i].img, sx - 52, sy - 52, 104, 104);
      ctx.restore();
    }
    ctx.fillStyle = '#fffbeb';
    ctx.font = '700 22px Fredoka, "Trebuchet MS", sans-serif';
    ctx.fillText(scenes[i].label, sx, sy + 76);
  }

  // Botón tablón de madera decorativo en la parte inferior de la captura
  const woodG = ctx.createLinearGradient(0, 948, 0, 1028);
  woodG.addColorStop(0, '#ffd275');
  woodG.addColorStop(0.55, '#e6922e');
  woodG.addColorStop(1, '#9c4f0d');
  ctx.fillStyle = '#662e06';
  ctx.beginPath();
  ctx.roundRect(140, 956, 440, 82, 26);
  ctx.fill();
  ctx.fillStyle = woodG;
  ctx.beginPath();
  ctx.roundRect(140, 946, 440, 82, 26);
  ctx.fill();
  ctx.fillStyle = '#fffef5';
  ctx.font = '700 32px Fredoka, "Trebuchet MS", sans-serif';
  ctx.fillText('¡Juega a Bocata Defense!', cx, 989);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const file =
    blob && typeof File !== 'undefined' ? new File([blob], CAPTURE_FILENAME, { type: 'image/png' }) : null;

  return { dataUrl, blob, file, filename: CAPTURE_FILENAME };
}

export function canNativeShareWithFile(file) {
  if (!file || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare === 'function') {
    try {
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  return false;
}

export async function shareNativeWithFile({ file, message, url }) {
  const payload = {
    title: 'Bocata Defense',
    text: message,
    files: [file]
  };
  if (url && /^https?:/i.test(url)) {
    payload.url = url;
  }
  await navigator.share(payload);
}

export function downloadCapturePng(dataUrl, filename = CAPTURE_FILENAME) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
