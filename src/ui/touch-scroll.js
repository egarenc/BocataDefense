/**
 * Indicador mínimo de scroll táctil (vertical u horizontal).
 * - Oculta por completo las barras de scroll grises con flechas del sistema.
 * - Muestra solo un indicador flotante mínimo y una suave señal táctil cuando
 *   existe contenido deslizable, desapareciendo al llegar al final.
 * - Permite también arrastrar con ratón en PC para simular el gesto táctil móvil.
 */

const controllers = new Set();

export function initTouchScroll(shellEl) {
  if (!shellEl || shellEl.dataset.touchScrollInit === '1') {
    return null;
  }

  const viewport = shellEl.querySelector('[data-scroll-viewport]');
  if (!viewport) {
    return null;
  }

  const axis = shellEl.dataset.touchScroll === 'horizontal' ? 'horizontal' : 'vertical';
  shellEl.dataset.touchScrollInit = '1';

  // Indicador mínimo flotante (sin carril gris ni flechas)
  const thumb = document.createElement('div');
  thumb.className = `touch-scroll-thumb touch-scroll-thumb--${axis}`;
  thumb.setAttribute('aria-hidden', 'true');

  // Señal mínima de que se puede deslizar más contenido
  const cue = document.createElement('div');
  cue.className = `touch-scroll-cue touch-scroll-cue--${axis}`;
  cue.setAttribute('aria-hidden', 'true');
  cue.innerHTML = axis === 'horizontal' ? '<span>›</span>' : '<span>⌄</span>';

  shellEl.appendChild(thumb);
  shellEl.appendChild(cue);

  let hideIdleTimer = null;

  const update = () => {
    const isH = axis === 'horizontal';
    const scrollSize = isH ? viewport.scrollWidth : viewport.scrollHeight;
    const clientSize = isH ? viewport.clientWidth : viewport.clientHeight;
    const scrollPos = isH ? viewport.scrollLeft : viewport.scrollTop;
    const maxScroll = Math.max(0, scrollSize - clientSize);

    const canScroll = maxScroll > 4;
    shellEl.classList.toggle('is-scrollable', canScroll);

    if (!canScroll) {
      shellEl.classList.remove('has-more-start', 'has-more-end');
      thumb.style.opacity = '0';
      return;
    }

    const hasMoreStart = scrollPos > 6;
    const hasMoreEnd = scrollPos < maxScroll - 6;
    shellEl.classList.toggle('has-more-start', hasMoreStart);
    shellEl.classList.toggle('has-more-end', hasMoreEnd);

    const pad = 8;
    const trackLen = Math.max(20, clientSize - pad * 2);
    const thumbLen = Math.max(22, Math.min(trackLen * 0.65, (clientSize / scrollSize) * trackLen));
    const ratio = scrollPos / maxScroll;
    const offset = pad + ratio * (trackLen - thumbLen);

    if (isH) {
      thumb.style.width = `${thumbLen}px`;
      thumb.style.transform = `translateX(${offset}px)`;
    } else {
      thumb.style.height = `${thumbLen}px`;
      thumb.style.transform = `translateY(${offset}px)`;
    }
    thumb.style.opacity = '';
  };

  viewport.addEventListener(
    'scroll',
    () => {
      shellEl.classList.add('is-scrolling');
      update();
      if (hideIdleTimer) clearTimeout(hideIdleTimer);
      hideIdleTimer = setTimeout(() => {
        shellEl.classList.remove('is-scrolling');
      }, 650);
    },
    { passive: true }
  );

  // Arrastrar con ratón en escritorio como si fuera pantalla táctil (sin romper botones)
  let dragging = false;
  let moved = false;
  let startCoord = 0;
  let startScroll = 0;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return; // En táctil el navegador ya hace scroll nativo fluido
    if (e.target.closest('button, input, a, label')) return;
    dragging = true;
    moved = false;
    startCoord = axis === 'horizontal' ? e.clientX : e.clientY;
    startScroll = axis === 'horizontal' ? viewport.scrollLeft : viewport.scrollTop;
    viewport.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const current = axis === 'horizontal' ? e.clientX : e.clientY;
    const delta = startCoord - current;
    if (Math.abs(delta) > 4) {
      moved = true;
    }
    if (axis === 'horizontal') {
      viewport.scrollLeft = startScroll + delta;
    } else {
      viewport.scrollTop = startScroll + delta;
    }
  });

  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
    if (moved) {
      setTimeout(() => {
        moved = false;
      }, 0);
    }
  });

  const observer = new MutationObserver(() => requestAnimationFrame(update));
  observer.observe(viewport, { childList: true, subtree: true });

  const controller = { shellEl, update };
  controllers.add(controller);
  requestAnimationFrame(update);
  return controller;
}

export function initAllTouchScrolls(root = document) {
  for (const el of root.querySelectorAll('[data-touch-scroll]')) {
    initTouchScroll(el);
  }
}

export function refreshAllTouchScrolls() {
  requestAnimationFrame(() => {
    for (const ctrl of controllers) {
      ctrl.update();
    }
  });
}
