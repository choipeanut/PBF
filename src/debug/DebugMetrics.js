function safeStats(values) {
  if (!values || values.length === 0) {
    return { min: 0, max: 0, avg: 0 };
  }

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let sum = 0;

  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
  }

  return {
    min,
    max,
    avg: sum / values.length
  };
}

export function computeDebugMetrics(config, particles, stepTimeMs, restDensityOverride = null) {
  const restDensity = restDensityOverride ?? config.restDensity;
  const densityStats = safeStats(particles.densities);
  const neighborStats = safeStats(particles.neighborCounts);

  let constraintAbsSum = 0;
  for (let i = 0; i < particles.densities.length; i += 1) {
    const c = particles.densities[i] / restDensity - 1;
    constraintAbsSum += Math.abs(c);
  }

  const constraintError =
    particles.densities.length > 0 ? constraintAbsSum / particles.densities.length : 0;

  return {
    avgDensity: densityStats.avg,
    minDensity: densityStats.min,
    maxDensity: densityStats.max,
    avgNeighborCount: neighborStats.avg,
    minNeighborCount: neighborStats.min,
    maxNeighborCount: neighborStats.max,
    constraintError,
    stepTimeMs
  };
}
