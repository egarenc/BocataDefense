/**
 * Utilidades geométricas para caminos y posiciones en coordenadas normalizadas (0..1).
 * Mantiene la lógica independiente de la resolución real de pantalla.
 */

export function denormalizePoint(point, width, height) {
  return {
    x: point.x * width,
    y: point.y * height
  };
}

/**
 * Construye una estructura de camino con distancias acumuladas para mover enemigos
 * de forma fluida y constante a lo largo de cualquier ruta.
 */
export function buildPathGeometry(normalizedWaypoints, width, height) {
  const points = normalizedWaypoints.map((pt) => denormalizePoint(pt, width, height));
  const segments = [];
  let totalLength = 0;

  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i];
    const end = points[i + 1];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);

    segments.push({
      start,
      end,
      dx,
      dy,
      length,
      angle: Math.atan2(dy, dx),
      startDistance: totalLength,
      endDistance: totalLength + length
    });

    totalLength += length;
  }

  return {
    points,
    segments,
    totalLength
  };
}

/**
 * Calcula la posición (x, y), ángulo y progreso (0..1) a una distancia recorrida dada.
 */
export function samplePathAtDistance(pathGeometry, distance) {
  const { segments, points, totalLength } = pathGeometry;

  if (segments.length === 0) {
    const fallback = points[0] || { x: 0, y: 0 };
    return { x: fallback.x, y: fallback.y, angle: -Math.PI / 2, progress: 1, reachedEnd: true };
  }

  if (distance <= 0) {
    const first = segments[0];
    return { x: first.start.x, y: first.start.y, angle: first.angle, progress: 0, reachedEnd: false };
  }

  if (distance >= totalLength) {
    const last = segments[segments.length - 1];
    return { x: last.end.x, y: last.end.y, angle: last.angle, progress: 1, reachedEnd: true };
  }

  for (const seg of segments) {
    if (distance <= seg.endDistance && seg.length > 0) {
      const localRatio = (distance - seg.startDistance) / seg.length;
      return {
        x: seg.start.x + seg.dx * localRatio,
        y: seg.start.y + seg.dy * localRatio,
        angle: seg.angle,
        progress: distance / totalLength,
        reachedEnd: false
      };
    }
  }

  const last = segments[segments.length - 1];
  return { x: last.end.x, y: last.end.y, angle: last.angle, progress: 1, reachedEnd: true };
}

/**
 * Distancia mínima de un punto a un segmento (útil para validar que los huecos de torre
 * no invaden el camino en tests automatizados).
 */
export function distancePointToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;

  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }

  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const closestX = ax + t * abx;
  const closestY = ay + t * aby;
  return Math.hypot(px - closestX, py - closestY);
}
