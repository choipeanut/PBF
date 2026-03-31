export function rotateY(x, y, z, yaw) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  return [cy * x - sy * z, y, sy * x + cy * z];
}

export function rotateX(x, y, z, pitch) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return [x, cp * y - sp * z, sp * y + cp * z];
}

export function projectToScreen(x, y, z, camera, width, height) {
  const zCam = z + camera.distance;
  if (zCam <= 1e-3) {
    return null;
  }

  const s = camera.focal / zCam;
  const sx = width * 0.5 + x * s;
  const sy = height * 0.5 - y * s;
  return [sx, sy, s];
}

export function projectParticle(positions, particleIndex, camera, width, height, yOffset = 1.0) {
  const base = particleIndex * 3;
  const x = positions[base];
  const y = positions[base + 1] - yOffset;
  const z = positions[base + 2];

  const [rx, ry, rz] = rotateY(x, y, z, camera.yaw);
  const [fx, fy, fz] = rotateX(rx, ry, rz, camera.pitch);
  return projectToScreen(fx, fy, fz, camera, width, height);
}
