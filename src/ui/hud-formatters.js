/**
 * Utilidades puras de formato para HUD, tarjetas de tienda e inspector de torres.
 * Mantiene el texto claro, compacto y legible sin tocar el motor ni el DOM directamente.
 */

const ROLE_BADGES = {
  single: 'Rápida',
  slow: 'Freno',
  splash: 'Área',
  sniper: 'Largo'
};

export function getTowerRoleBadge(role) {
  return ROLE_BADGES[role] || '';
}

export function buildInspectorStatPills(stats, nextStats = null) {
  const pills = [];

  const dmgDelta = nextStats ? Math.round(nextStats.damage - stats.damage) : 0;
  pills.push({
    label: 'Daño',
    value: `${stats.damage}`,
    delta: dmgDelta > 0 ? `+${dmgDelta}` : ''
  });

  if (stats.splashRadius) {
    const splashDelta = nextStats?.splashRadius ? Math.round(nextStats.splashRadius - stats.splashRadius) : 0;
    pills.push({
      label: 'Área',
      value: `${stats.splashRadius}`,
      delta: splashDelta > 0 ? `+${splashDelta}` : ''
    });
  } else if (stats.slowFactor) {
    const slowPct = Math.round((1 - stats.slowFactor) * 100);
    const nextSlowPct = nextStats?.slowFactor ? Math.round((1 - nextStats.slowFactor) * 100) : slowPct;
    const slowDelta = nextSlowPct - slowPct;
    pills.push({
      label: 'Freno',
      value: `${slowPct}%`,
      delta: slowDelta > 0 ? `+${slowDelta}%` : ''
    });
  } else {
    const rateDelta = nextStats ? Number((nextStats.fireRate - stats.fireRate).toFixed(2)) : 0;
    pills.push({
      label: 'Ritmo',
      value: `${stats.fireRate}/s`,
      delta: rateDelta > 0 ? `+${rateDelta}` : ''
    });
  }

  const rangeDelta = nextStats ? Math.round(nextStats.range - stats.range) : 0;
  pills.push({
    label: 'Rango',
    value: `${stats.range}`,
    delta: rangeDelta > 0 ? `+${rangeDelta}` : ''
  });

  return pills;
}

export function buildWaveBannerData(waveNumber, totalWaves, title) {
  const isFinalWave = totalWaves > 0 && waveNumber >= totalWaves;
  return {
    isFinalWave,
    heading: isFinalWave ? `¡OLEADA FINAL ${waveNumber}/${totalWaves}!` : `Oleada ${waveNumber} de ${totalWaves}`,
    subtitle: title || '¡Protege el bocata!'
  };
}
