/**
 * Utilidades geométricas para caminos y posiciones en coordenadas normalizadas (0..1).
 * Mantiene la lógica independiente de la resolución real de pantalla y traza
 * curvas suaves en las esquinas para que los enemigos giren de forma orgánica.
 */

export function denormalizePoint(point, width, height) {
  return {
    x: point.x * width,
    y: point.y * height
  };
}

function pushCurvePiece(pieces, start, end, totalDistanceRef) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-4) {
    return;
  }
  const startDistance = totalDistanceRef.value;
  totalDistanceRef.value += length;
  pieces.push({
    start,
    end,
    dx,
    dy,
    length,
    angle: Math.atan2(dy, dx),
    startDistance,
    endDistance: totalDistanceRef.value
  });
}

/**
 * Construye la geometría del camino:
 * - `segments`: tramos rectos originales (usados por el validador de huecos).
 * - `curveSegments`: subtramos suaves con esquinas redondeadas por curvas Bézier
 *   cuadráticas (coinciden con la curva orgánica pintada en el escenario).
 */
export function buildPathGeometry(normalizedWaypoints, width, height, cornerRadius = 26) {
  const points = normalizedWaypoints.map((pt) => denormalizePoint(pt, width, height));
  const segments = [];
  let straightTotal = 0;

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
      startDistance: straightTotal,
      endDistance: straightTotal + length
    });

    straightTotal += length;
  }

  const curveSegments = [];
  const curveDistRef = { value: 0 };

  if (points.length >= 2) {
    let cursor = points[0];
    const arcSteps = 10;

    for (let i = 1; i < points.length - 1; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      const next = points[i + 1];

      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const d1 = Math.hypot(v1x, v1y);
      const d2 = Math.hypot(v2x, v2y);

      if (d1 < 1e-4 || d2 < 1e-4) {
        continue;
      }

      const r = Math.min(cornerRadius, d1 * 0.42, d2 * 0.42);
      const entry = {
        x: curr.x - (v1x / d1) * r,
        y: curr.y - (v1y / d1) * r
      };
      const exit = {
        x: curr.x + (v2x / d2) * r,
        y: curr.y + (v2y / d2) * r
      };

      pushCurvePiece(curveSegments, cursor, entry, curveDistRef);

      let prevArc = entry;
      for (let s = 1; s <= arcSteps; s += 1) {
        const t = s / arcSteps;
        const omt = 1 - t;
        const arcPt = {
          x: omt * omt * entry.x + 2 * omt * t * curr.x + t * t * exit.x,
          y: omt * omt * entry.y + 2 * omt * t * curr.y + t * t * exit.y
        };
        pushCurvePiece(curveSegments, prevArc, arcPt, curveDistRef);
        prevArc = arcPt;
      }

      cursor = exit;
    }

    pushCurvePiece(curveSegments, cursor, points[points.length - 1], curveDistRef);
  }

  return {
    points,
    segments,
    curveSegments: curveSegments.length > 0 ? curveSegments : segments,
    totalLength: curveSegments.length > 0 ? curveDistRef.value : straightTotal
  };
}

/**
 * Calcula la posición (x, y), ángulo y progreso (0..1) siguiendo las curvas suaves del camino.
 */
export function samplePathAtDistance(pathGeometry, distance) {
  const activeSegments = pathGeometry.curveSegments || pathGeometry.segments;
  const { points, totalLength } = pathGeometry;

  if (!activeSegments || activeSegments.length === 0) {
    const fallback = points[0] || { x: 0, y: 0 };
    return { x: fallback.x, y: fallback.y, angle: -Math.PI / 2, progress: 1, reachedEnd: true };
  }

  if (distance <= 0) {
    const first = activeSegments[0];
    return { x: first.start.x, y: first.start.y, angle: first.angle, progress: 0, reachedEnd: false };
  }

  if (distance >= totalLength) {
    const last = activeSegments[activeSegments.length - 1];
    return { x: last.end.x, y: last.end.y, angle: last.angle, progress: 1, reachedEnd: true };
  }

  for (const seg of activeSegments) {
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

  const last = activeSegments[activeSegments.length - 1];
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
