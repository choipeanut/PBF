function formatNumber(value, digits = 3) {
  if (!Number.isFinite(value)) {
    return "NaN";
  }
  return value.toFixed(digits);
}

export class DebugPanel {
  constructor(container) {
    this.container = container;
  }

  update(metrics, isPaused) {
    this.container.textContent =
      `backend: ${metrics.backend ?? "N/A"}\n` +
      `paused: ${isPaused}\n` +
      `step time (ms): ${formatNumber(metrics.stepTimeMs, 2)}\n` +
      `speed avg/max: ${formatNumber(metrics.avgSpeed ?? 0, 3)} / ${formatNumber(metrics.maxSpeed ?? 0, 3)}\n` +
      `rest density: ${formatNumber(metrics.restDensity ?? 0, 2)}\n` +
      `density avg/min/max: ${formatNumber(metrics.avgDensity, 1)} / ${formatNumber(metrics.minDensity, 1)} / ${formatNumber(metrics.maxDensity, 1)}\n` +
      `neighbors avg/min/max: ${formatNumber(metrics.avgNeighborCount, 1)} / ${formatNumber(metrics.minNeighborCount, 0)} / ${formatNumber(metrics.maxNeighborCount, 0)}\n` +
      `constraint error: ${formatNumber(metrics.constraintError, 4)}`;
  }
}
