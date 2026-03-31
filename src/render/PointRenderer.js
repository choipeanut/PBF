import { projectParticle } from "./Projection.js";

export function drawParticles(ctx, particles, camera, width, height) {
  const { positions, count } = particles;

  ctx.fillStyle = "rgba(15, 95, 115, 0.85)";
  for (let i = 0; i < count; i += 1) {
    const projected = projectParticle(positions, i, camera, width, height);
    if (!projected) {
      continue;
    }

    const [sx, sy, scale] = projected;
    const radius = Math.max(1.8, Math.min(3.6, 1.8 * (scale / 120)));

    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
