export function getXYZ(buffer, particleIndex) {
  const base = particleIndex * 3;
  return [buffer[base], buffer[base + 1], buffer[base + 2]];
}

export function setXYZ(buffer, particleIndex, x, y, z) {
  const base = particleIndex * 3;
  buffer[base] = x;
  buffer[base + 1] = y;
  buffer[base + 2] = z;
}
