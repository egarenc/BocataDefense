/**
 * Kit unificado de iconos UI en estilo cartoon 3D redondeado (sin emojis básicos del sistema).
 * - Todos los iconos comparten la misma estética cálida, volumen suave y brillo especular
 *   que las flechas, los tablones de madera y los sprites 3D del juego.
 * - Reutiliza el sprite real `bocata.png` para las vidas y avisos del bocata.
 */

const SVG_ICONS = {
  coin: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gCoin" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#fffef0"/>
          <stop offset="45%" stop-color="#fde047"/>
          <stop offset="82%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </radialGradient>
      </defs>
      <circle cx="18" cy="18" r="15.5" fill="#92400e"/>
      <circle cx="18" cy="17" r="14.5" fill="url(#gCoin)"/>
      <circle cx="18" cy="17" r="10.2" fill="none" stroke="#fef3c7" stroke-width="2" opacity="0.72"/>
      <path d="M18 10.2l1.8 3.9 4.3.5-3.2 2.9.8 4.2-3.7-2.1-3.7 2.1.8-4.2-3.2-2.9 4.3-.5z" fill="#fffbeb" opacity="0.92"/>
    </svg>`,

  heart: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gHeart" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#fecdd3"/>
          <stop offset="38%" stop-color="#fb7185"/>
          <stop offset="78%" stop-color="#e11d48"/>
          <stop offset="100%" stop-color="#881337"/>
        </radialGradient>
      </defs>
      <path d="M18 31.5C17 30.8 4.5 22.8 4.5 13.4 4.5 8.6 8.3 5 12.9 5c2.7 0 4.5 1.3 5.1 2.7C18.6 6.3 20.4 5 23.1 5c4.6 0 8.4 3.6 8.4 8.4 0 9.4-12.5 17.4-13.5 18.1z" fill="url(#gHeart)"/>
      <ellipse cx="12.2" cy="11.2" rx="3.4" ry="2.1" transform="rotate(-28 12.2 11.2)" fill="#ffffff" opacity="0.62"/>
    </svg>`,

  heart_broken: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gHeartB" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#fda4af"/>
          <stop offset="55%" stop-color="#e11d48"/>
          <stop offset="100%" stop-color="#881337"/>
        </radialGradient>
      </defs>
      <path d="M16.6 31C14.8 29.8 4.5 22.4 4.5 13.4 4.5 8.6 8.3 5 12.9 5c2.2 0 3.9.9 4.8 2.2L15 13.8l4.2 3.2-3.6 6.2 1 7.8z" fill="url(#gHeartB)"/>
      <path d="M19.4 31c1.8-1.2 12.1-8.6 12.1-17.6 0-4.8-3.8-8.4-8.4-8.4-2.1 0-3.7.8-4.6 2l2.6 5.2-4 3.4 3.8 6.4-1.5 9z" fill="url(#gHeartB)"/>
    </svg>`,

  sound_on: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gSpkBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#7dd3fc"/>
          <stop offset="52%" stop-color="#0ea5e9"/>
          <stop offset="100%" stop-color="#0369a1"/>
        </linearGradient>
        <linearGradient id="gSpkRim" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fffef2"/>
          <stop offset="52%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <!-- Altavoz abombado cartoon 3D -->
      <rect x="3.5" y="12.5" width="9" height="11" rx="4.2" fill="url(#gSpkBody)"/>
      <path d="M9.5 12.8L18.8 6.4c1.9-1.3 4.5.1 4.5 2.4v18.4c0 2.3-2.6 3.7-4.5 2.4l-9.3-6.4V12.8z" fill="url(#gSpkBody)"/>
      <!-- Boca/campana dorada redondeada -->
      <ellipse cx="22.4" cy="18" rx="3.2" ry="10.2" fill="url(#gSpkRim)"/>
      <ellipse cx="22.6" cy="18" rx="1.6" ry="5.2" fill="#92400e" opacity="0.65"/>
      <!-- Brillo especular superior -->
      <ellipse cx="14.2" cy="13.2" rx="4.4" ry="1.8" transform="rotate(-24 14.2 13.2)" fill="#ffffff" opacity="0.58"/>
      <!-- Ondas de sonido gruesas y redondeadas -->
      <path d="M27.6 13.4c2.1 2.5 2.1 6.7 0 9.2" fill="none" stroke="#fffbeb" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M31.4 9.6c3.4 4.5 3.4 12.3 0 16.8" fill="none" stroke="#fde047" stroke-width="3.4" stroke-linecap="round"/>
    </svg>`,

  sound_off: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gSpkMute" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#e2e8f0"/>
          <stop offset="55%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#475569"/>
        </linearGradient>
      </defs>
      <!-- Altavoz cartoon silenciado -->
      <rect x="3.5" y="12.5" width="9" height="11" rx="4.2" fill="url(#gSpkMute)"/>
      <path d="M9.5 12.8L18.8 6.4c1.9-1.3 4.5.1 4.5 2.4v18.4c0 2.3-2.6 3.7-4.5 2.4l-9.3-6.4V12.8z" fill="url(#gSpkMute)"/>
      <ellipse cx="22.4" cy="18" rx="3" ry="9.8" fill="#cbd5e1"/>
      <ellipse cx="14.2" cy="13.2" rx="4.2" ry="1.7" transform="rotate(-24 14.2 13.2)" fill="#ffffff" opacity="0.5"/>
      <!-- Aspa coral 3D de silencio -->
      <path d="M26.2 13.2l7 9.6m0-9.6l-7 9.6" fill="none" stroke="#881337" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M26.2 13.2l7 9.6m0-9.6l-7 9.6" fill="none" stroke="#fb7185" stroke-width="3.4" stroke-linecap="round"/>
    </svg>`,

  settings: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gGearGold" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#fffef0"/>
          <stop offset="48%" stop-color="#facc15"/>
          <stop offset="84%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#92400e"/>
        </radialGradient>
        <radialGradient id="gGearBronze" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#fef3c7"/>
          <stop offset="48%" stop-color="#c97a32"/>
          <stop offset="84%" stop-color="#8b4717"/>
          <stop offset="100%" stop-color="#4e2408"/>
        </radialGradient>
      </defs>
      <!-- Engranaje secundario arriba-derecha (6 dientes redondeados, bronce/marrón) -->
      <g transform="translate(25.2 11.2)">
        <g transform="translate(0 1.2)" fill="#451a03" opacity="0.58">
          <rect x="-2.1" y="-8.2" width="4.2" height="16.4" rx="1.8"/>
          <rect x="-2.1" y="-8.2" width="4.2" height="16.4" rx="1.8" transform="rotate(60)"/>
          <rect x="-2.1" y="-8.2" width="4.2" height="16.4" rx="1.8" transform="rotate(120)"/>
          <circle cx="0" cy="0" r="6"/>
        </g>
        <g fill="url(#gGearBronze)">
          <rect x="-2.1" y="-8.2" width="4.2" height="16.4" rx="1.8"/>
          <rect x="-2.1" y="-8.2" width="4.2" height="16.4" rx="1.8" transform="rotate(60)"/>
          <rect x="-2.1" y="-8.2" width="4.2" height="16.4" rx="1.8" transform="rotate(120)"/>
          <circle cx="0" cy="0" r="6"/>
        </g>
        <circle cx="0" cy="0" r="3" fill="#451a03"/>
        <circle cx="-0.4" cy="-0.4" r="1.4" fill="#fde68a" opacity="0.85"/>
      </g>
      <!-- Engranaje principal abajo-izquierda (8 dientes redondeados, dorado 3D) -->
      <g transform="translate(13.8 22.2)">
        <g transform="translate(0 1.4)" fill="#5c2407" opacity="0.62">
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1"/>
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1" transform="rotate(45)"/>
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1" transform="rotate(90)"/>
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1" transform="rotate(135)"/>
          <circle cx="0" cy="0" r="8.2"/>
        </g>
        <g fill="url(#gGearGold)">
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1"/>
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1" transform="rotate(45)"/>
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1" transform="rotate(90)"/>
          <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.1" transform="rotate(135)"/>
          <circle cx="0" cy="0" r="8.2"/>
        </g>
        <circle cx="0" cy="0" r="4.3" fill="#5c2407"/>
        <circle cx="-0.5" cy="-0.5" r="2.1" fill="#fffbeb" opacity="0.85"/>
      </g>
    </svg>`,

  book: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gPicnicBook" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
      </defs>
      <!-- Hojas crema gruesas del diario de campo -->
      <rect x="7" y="6.5" width="24" height="25" rx="5.5" fill="#fef3c7"/>
      <!-- Portada a cuadros de mantel de picnic -->
      <rect x="5" y="4.5" width="23.5" height="24.5" rx="5.5" fill="url(#gPicnicBook)"/>
      <rect x="10.5" y="4.5" width="4.5" height="24.5" fill="#fff1f2" opacity="0.32"/>
      <rect x="20" y="4.5" width="4.5" height="24.5" fill="#fff1f2" opacity="0.32"/>
      <rect x="5" y="10.5" width="23.5" height="4.2" fill="#fff1f2" opacity="0.32"/>
      <rect x="5" y="20" width="23.5" height="4.2" fill="#fff1f2" opacity="0.32"/>
      <!-- Lomo cálido -->
      <rect x="5" y="4.5" width="5.5" height="24.5" rx="3" fill="#881337"/>
      <!-- Emblema central de etiqueta de bocata -->
      <rect x="12.5" y="11" width="13" height="10.5" rx="4" fill="#fffbeb"/>
      <ellipse cx="19" cy="16.2" rx="4.8" ry="2.6" fill="#f59e0b"/>
      <rect x="15.5" y="15.8" width="7" height="1.3" rx="0.6" fill="#22c55e"/>
      <!-- Marcapáginas dorado -->
      <path d="M22.5 29v5l2-1.6 2 1.6v-5z" fill="#facc15"/>
    </svg>`,

  play: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gSignWood" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="58%" stop-color="#fef9c3"/>
          <stop offset="100%" stop-color="#fde047"/>
        </linearGradient>
        <linearGradient id="gLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#bbf7d0"/>
          <stop offset="100%" stop-color="#15803d"/>
        </linearGradient>
      </defs>
      <!-- Hojita tropical verde viva brotando sobre la señal -->
      <path d="M13 11.5C13 6.2 18.2 3.5 22.8 5.4c-.6 4.4-4.2 7.2-9.8 6.1z" fill="url(#gLeaf)"/>
      <path d="M12.5 11.5C9.2 9.4 7.8 6.4 9.2 4.5c2.8.8 4.4 3.4 3.3 7z" fill="#22c55e"/>
      <!-- Sombra/borde cálido inferior para alto contraste sobre tablón dorado -->
      <path d="M5.5 13.6c0-2 1.6-3.6 3.6-3.6h13.2c1.1 0 2.1.5 2.8 1.3l6.2 7c1.1 1.3 1.1 3.2 0 4.5l-6.2 7c-.7.8-1.7 1.3-2.8 1.3H9.1c-2 0-3.6-1.6-3.6-3.6V13.6z" fill="#7c2d12"/>
      <!-- Señal-flecha luminosa apuntando a la aventura -->
      <path d="M5.5 11.8c0-2 1.6-3.6 3.6-3.6h13.2c1.1 0 2.1.5 2.8 1.3l6.2 7c1.1 1.3 1.1 3.2 0 4.5l-6.2 7c-.7.8-1.7 1.3-2.8 1.3H9.1c-2 0-3.6-1.6-3.6-3.6V11.8z" fill="url(#gSignWood)"/>
      <!-- Remache cálido -->
      <circle cx="10.8" cy="18.8" r="2.4" fill="#b45309"/>
      <circle cx="10.2" cy="18.2" r="0.9" fill="#fffbeb"/>
    </svg>`,

  pause: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gPause" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fffef5"/>
          <stop offset="60%" stop-color="#fde68a"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect x="8.5" y="6.5" width="7.2" height="23" rx="3.6" fill="url(#gPause)"/>
      <rect x="20.3" y="6.5" width="7.2" height="23" rx="3.6" fill="url(#gPause)"/>
    </svg>`,

  restart: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M27.5 19.5a9.6 9.6 0 1 1-2.8-8.2" fill="none" stroke="#fef3c7" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M26.2 5.2l3.8 8.4-9.1-.8c-1.2-.1-1.7-1.6-.8-2.5l4-4c.7-.7 1.7-1.5 2.1-1.1z" fill="#fde047"/>
    </svg>`,

  close: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M10 10l16 16M26 10L10 26" fill="none" stroke="#fffbeb" stroke-width="5" stroke-linecap="round"/>
    </svg>`,

  upgrade: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gUp" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ecfccb"/>
          <stop offset="55%" stop-color="#4ade80"/>
          <stop offset="100%" stop-color="#15803d"/>
        </linearGradient>
      </defs>
      <path d="M16.1 5.4c1-1.1 2.8-1.1 3.8 0l10 10.6c1.3 1.4.3 3.7-1.6 3.7h-4.8v8.4c0 2-1.6 3.6-3.6 3.6h-3.8c-2 0-3.6-1.6-3.6-3.6v-8.4H7.7c-1.9 0-2.9-2.3-1.6-3.7l10-10.6z" fill="url(#gUp)"/>
    </svg>`,

  sell: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gBag" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="55%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#92400e"/>
        </radialGradient>
      </defs>
      <path d="M13 7l2.5 4h5L23 7c.8-1.2 2.7-.6 2.3.8l-1.5 4.8C28.4 15.2 30 20 30 23.6 30 28.8 25.2 31.5 18 31.5S6 28.8 6 23.6c0-3.6 1.6-8.4 6.2-11L10.7 7.8C10.3 6.4 12.2 5.8 13 7z" fill="url(#gBag)"/>
      <rect x="12.5" y="10.5" width="11" height="3.2" rx="1.6" fill="#dc2626"/>
      <circle cx="18" cy="22" r="4.5" fill="#fffbeb" opacity="0.88"/>
    </svg>`,

  star_full: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gStar" cx="36%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="35%" stop-color="#fef08a"/>
          <stop offset="75%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </radialGradient>
      </defs>
      <path d="M18 3.6c.9 0 1.7.5 2.1 1.3l3.6 7.3 8.1 1.2c1.9.3 2.7 2.6 1.3 4l-5.8 5.7 1.4 8c.3 1.9-1.7 3.4-3.4 2.5L18 29.8l-7.3 3.8c-1.7.9-3.7-.6-3.4-2.5l1.4-8-5.8-5.7c-1.4-1.4-.6-3.7 1.3-4l8.1-1.2 3.6-7.3c.4-.8 1.2-1.3 2.1-1.3z" fill="url(#gStar)"/>
    </svg>`,

  star_empty: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 4.8l3.7 7.6 8.4 1.2-6.1 5.9 1.4 8.3L18 23.9l-7.4 3.9 1.4-8.3-6.1-5.9 8.4-1.2L18 4.8z" fill="rgba(48, 22, 6, 0.55)" stroke="rgba(254, 240, 138, 0.35)" stroke-width="2" stroke-linejoin="round"/>
    </svg>`,

  lock: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gLock" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fde68a"/>
          <stop offset="55%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#78350f"/>
        </linearGradient>
      </defs>
      <path d="M12 16v-4.2c0-3.4 2.7-6.2 6-6.2s6 2.8 6 6.2V16" fill="none" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
      <rect x="7" y="15" width="22" height="16.5" rx="5.5" fill="url(#gLock)"/>
      <circle cx="18" cy="22" r="2.6" fill="#451a03"/>
      <rect x="16.8" y="22.8" width="2.4" height="4.2" rx="1.2" fill="#451a03"/>
    </svg>`,

  unlock: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gUnlock" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#bbf7d0"/>
          <stop offset="55%" stop-color="#22c55e"/>
          <stop offset="100%" stop-color="#15803d"/>
        </linearGradient>
      </defs>
      <path d="M12 15v-4.5c0-3.4 2.7-6.1 6-6.1 2.7 0 4.9 1.7 5.7 4.1" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
      <rect x="7" y="15" width="22" height="16.5" rx="5.5" fill="url(#gUnlock)"/>
      <circle cx="18" cy="22" r="2.6" fill="#052e16"/>
      <rect x="16.8" y="22.8" width="2.4" height="4.2" rx="1.2" fill="#052e16"/>
    </svg>`,

  trophy: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gTrophy" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fffef0"/>
          <stop offset="45%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <path d="M9 8H5.5c0 5.5 2.5 8.5 6.5 9.2M27 8h3.5c0 5.5-2.5 8.5-6.5 9.2" fill="none" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M9.5 6h17v8.2c0 5.2-3.8 9.2-8.5 9.2s-8.5-4-8.5-9.2V6z" fill="url(#gTrophy)"/>
      <rect x="15.5" y="22.8" width="5" height="5" rx="1.5" fill="#d97706"/>
      <rect x="10.5" y="27" width="15" height="4.5" rx="2.2" fill="url(#gTrophy)"/>
    </svg>`,

  volume: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect x="4" y="15.5" width="28" height="5" rx="2.5" fill="#78350f"/>
      <rect x="4" y="15.5" width="18" height="5" rx="2.5" fill="#facc15"/>
      <circle cx="22" cy="18" r="6.2" fill="#fffbeb"/>
      <circle cx="22" cy="18" r="3.4" fill="#f59e0b"/>
    </svg>`,

  qa: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gFlask" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#a5f3fc"/>
          <stop offset="100%" stop-color="#0284c7"/>
        </linearGradient>
      </defs>
      <rect x="13" y="4.5" width="10" height="3.8" rx="1.9" fill="#e2e8f0"/>
      <path d="M14.8 8h6.4v5.5l7.4 12.2c1.4 2.3-.3 5.3-3 5.3H10.4c-2.7 0-4.4-3-3-5.3l7.4-12.2V8z" fill="#e0f2fe"/>
      <path d="M11 21.5h14l3 4.8c.9 1.5-.2 3.4-2 3.4H10c-1.8 0-2.9-1.9-2-3.4l3-4.8z" fill="url(#gFlask)"/>
      <circle cx="15.5" cy="25" r="1.8" fill="#ffffff" opacity="0.8"/>
      <circle cx="20.5" cy="23.5" r="1.3" fill="#ffffff" opacity="0.7"/>
    </svg>`,

  trash: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect x="7" y="9" width="22" height="4" rx="2" fill="#fecaca"/>
      <rect x="13.5" y="5.5" width="9" height="3.8" rx="1.9" fill="#fca5a5"/>
      <path d="M9.5 14h17l-1.5 14.2c-.2 1.8-1.7 3.2-3.5 3.2h-7c-1.8 0-3.3-1.4-3.5-3.2L9.5 14z" fill="#fca5a5"/>
      <path d="M14.5 17.5v9M18 17.5v9M21.5 17.5v9" stroke="#991b1b" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,

  share: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gPlaneShare" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#bae6fd"/>
          <stop offset="100%" stop-color="#0284c7"/>
        </linearGradient>
      </defs>
      <!-- Avión de papel cartoon 3D volando con estela dorada -->
      <path d="M4.5 16.5L30.2 6.2c1.6-.6 3.1.9 2.4 2.5L22.2 31c-.7 1.5-2.9 1.3-3.3-.3l-2.4-8.4-9.8-2.2c-1.7-.4-1.9-2.9-.2-3.6z" fill="url(#gPlaneShare)"/>
      <path d="M16.5 22.3L30.5 7.5 14 19.6l2.5 2.7z" fill="#0369a1" opacity="0.5"/>
      <circle cx="7.5" cy="27.5" r="2.2" fill="#fde047"/>
      <circle cx="12" cy="30.5" r="1.5" fill="#fef08a"/>
    </svg>`,

  mail: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gMail" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fffef5"/>
          <stop offset="60%" stop-color="#fde68a"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect x="4" y="8" width="28" height="20" rx="5.5" fill="url(#gMail)"/>
      <path d="M6.5 10.5L18 19.5l11.5-9" fill="none" stroke="#b45309" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="18" cy="19.5" r="3" fill="#e11d48"/>
    </svg>`,

  install_app: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id="gPhoneBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
        <linearGradient id="gPhoneScreen" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#0369a1"/>
        </linearGradient>
        <linearGradient id="gDownArrow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fffef5"/>
          <stop offset="50%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect x="8.5" y="3.5" width="19" height="29" rx="4.8" fill="url(#gPhoneBody)"/>
      <rect x="11" y="7" width="14" height="20" rx="2.4" fill="url(#gPhoneScreen)"/>
      <circle cx="18" cy="29.8" r="1.4" fill="#334155"/>
      <path d="M18 10.5v8.2M14 15.8l4 4.1 4-4.1" fill="none" stroke="url(#gDownArrow)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="13.5" y="22.5" width="9" height="2.4" rx="1.2" fill="#fef08a"/>
    </svg>`,

  whatsapp: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gWa" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#86efac"/>
          <stop offset="55%" stop-color="#22c55e"/>
          <stop offset="100%" stop-color="#15803d"/>
        </radialGradient>
      </defs>
      <path d="M18 4.2c-7.6 0-13.8 6-13.8 13.4 0 2.6.8 5.1 2.2 7.2L4.6 31.4l7-1.8c2 1.1 4.1 1.6 6.4 1.6 7.6 0 13.8-6 13.8-13.4S25.6 4.2 18 4.2z" fill="url(#gWa)"/>
      <path d="M13.6 12.2c.5-.2 1.1 0 1.4.5l1.3 2.5c.3.5.1 1.1-.3 1.5l-.8.7c.9 1.6 2.2 2.9 3.8 3.8l.7-.8c.4-.4 1-.6 1.5-.3l2.5 1.3c.5.3.7.9.5 1.4-.5 1.4-2 2.4-3.6 2.1-4.8-.9-8.8-4.9-9.7-9.7-.3-1.6.7-3.1 2.1-3.6z" fill="#ffffff"/>
    </svg>`,

  telegram: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gTg" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#7dd3fc"/>
          <stop offset="55%" stop-color="#0ea5e9"/>
          <stop offset="100%" stop-color="#0369a1"/>
        </radialGradient>
      </defs>
      <circle cx="18" cy="18" r="14.2" fill="url(#gTg)"/>
      <path d="M9.6 17.8l14.6-5.8c.9-.4 1.8.4 1.6 1.4l-2.5 11.7c-.2.9-1.2 1.3-2 .8l-4.2-3.1-2.2 2.1c-.5.5-1.4.2-1.5-.5l-.4-3.7 8.4-5.4-9.8 4.1-2-1.1c-.7-.3-.7-1.2 0-1.5z" fill="#ffffff"/>
    </svg>`,

  x_social: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect x="4" y="4" width="28" height="28" rx="9" fill="#1e293b"/>
      <path d="M10.5 10h4.2l4.1 5.8L23.5 10h2.8l-6.1 7.3L26.5 26h-4.2l-4.4-6.2L12.7 26H9.9l6.5-7.7L10.5 10z" fill="#f8fafc"/>
    </svg>`,

  facebook: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="gFb" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#60a5fa"/>
          <stop offset="55%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#1e3a8a"/>
        </radialGradient>
      </defs>
      <circle cx="18" cy="18" r="14.2" fill="url(#gFb)"/>
      <path d="M20.2 31.8V20.5h3.8l.6-4.4h-4.4v-2.8c0-1.3.4-2.1 2.2-2.1h2.4V7.3c-.4-.1-1.8-.2-3.4-.2-3.4 0-5.7 2.1-5.7 5.8v3.2h-3.8v4.4h3.8v11.3h4.5z" fill="#ffffff"/>
    </svg>`,

  download: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 6v15.5m0 0l-6-6m6 6l6-6" fill="none" stroke="#fef08a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8 27.5h20" fill="none" stroke="#fffbeb" stroke-width="4" stroke-linecap="round"/>
    </svg>`,

  copy: `
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <rect x="12" y="10" width="16" height="20" rx="4" fill="#fde68a"/>
      <rect x="8" y="6" width="16" height="20" rx="4" fill="#fffbeb"/>
      <rect x="11.5" y="11" width="9" height="2.4" rx="1.2" fill="#b45309"/>
      <rect x="11.5" y="15.5" width="7" height="2.4" rx="1.2" fill="#b45309"/>
    </svg>`
};

let svgInstanceCounter = 0;

export function uiIcon(name, size = 'md') {
  if (name === 'bocata') {
    return `<img class="ui-icon ui-icon--${size} ui-icon--img" src="./visual/assets/sprites/bocata.png" alt="" aria-hidden="true" />`;
  }
  const rawSvg = SVG_ICONS[name];
  if (!rawSvg) return '';
  // Asigna IDs únicos a los <defs> de cada instancia para evitar conflictos cuando hay pantallas ocultas
  const suffix = `_${++svgInstanceCounter}`;
  const svg = rawSvg
    .replace(/id="([^"]+)"/g, `id="$1${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1${suffix})`);
  return `<span class="ui-icon ui-icon--${size}" aria-hidden="true">${svg}</span>`;
}

export function renderStarsHtml(earned, max = 3, size = 'sm') {
  const parts = [];
  for (let i = 0; i < max; i += 1) {
    parts.push(uiIcon(i < earned ? 'star_full' : 'star_empty', size));
  }
  return `<span class="stars-row">${parts.join('')}</span>`;
}

/**
 * Reemplaza automáticamente los marcadores `<span data-ui-icon="nombre" data-size="md"></span>`
 * en el HTML estático para mantener index.html limpio y sin emojis básicos.
 */
export function hydrateStaticIcons(root = document) {
  for (const el of root.querySelectorAll('[data-ui-icon]')) {
    const name = el.dataset.uiIcon;
    const size = el.dataset.size || 'md';
    el.outerHTML = uiIcon(name, size);
  }
}
