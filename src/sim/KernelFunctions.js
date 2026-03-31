const PI = Math.PI;

export function poly6(r2, h) {
  const h2 = h * h;
  if (r2 < 0 || r2 > h2) {
    return 0;
  }

  const diff = h2 - r2;
  const h9 = h2 * h2 * h2 * h2 * h;
  const coeff = 315 / (64 * PI * h9);
  return coeff * diff * diff * diff;
}

export function spikyGradient(dx, dy, dz, r, h) {
  if (r <= 1e-8 || r > h) {
    return [0, 0, 0];
  }

  const h6 = h * h * h * h * h * h;
  const coeff = -45 / (PI * h6);
  const scale = coeff * (h - r) * (h - r) / r;
  return [scale * dx, scale * dy, scale * dz];
}
