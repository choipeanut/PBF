function cellCoord(value, cellSize) {
  return Math.floor(value / cellSize);
}

function cellKey(ix, iy, iz) {
  return `${ix},${iy},${iz}`;
}

export class SpatialHash {
  constructor(cellSize) {
    if (!(cellSize > 0)) {
      throw new Error(`SpatialHash cellSize must be > 0, received ${cellSize}`);
    }
    this.cellSize = cellSize;
    this.cellToIndices = new Map();
  }

  clear() {
    this.cellToIndices.clear();
  }

  build(positions, count) {
    this.clear();

    for (let i = 0; i < count; i += 1) {
      const base = i * 3;
      const ix = cellCoord(positions[base], this.cellSize);
      const iy = cellCoord(positions[base + 1], this.cellSize);
      const iz = cellCoord(positions[base + 2], this.cellSize);
      const key = cellKey(ix, iy, iz);

      let bucket = this.cellToIndices.get(key);
      if (!bucket) {
        bucket = [];
        this.cellToIndices.set(key, bucket);
      }
      bucket.push(i);
    }
  }

  computeNeighbors(positions, count, radius, neighborIndices, neighborCounts, maxNeighbors = 128) {
    const radiusSq = radius * radius;

    for (let i = 0; i < count; i += 1) {
      const out = neighborIndices[i];
      out.length = 0;

      const base = i * 3;
      const px = positions[base];
      const py = positions[base + 1];
      const pz = positions[base + 2];
      const cix = cellCoord(px, this.cellSize);
      const ciy = cellCoord(py, this.cellSize);
      const ciz = cellCoord(pz, this.cellSize);

      for (let dz = -1; dz <= 1; dz += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const key = cellKey(cix + dx, ciy + dy, ciz + dz);
            const bucket = this.cellToIndices.get(key);
            if (!bucket) {
              continue;
            }

            for (let b = 0; b < bucket.length; b += 1) {
              const j = bucket[b];
              if (j === i) {
                continue;
              }

              const jBase = j * 3;
              const dxv = positions[jBase] - px;
              const dyv = positions[jBase + 1] - py;
              const dzv = positions[jBase + 2] - pz;
              const distSq = dxv * dxv + dyv * dyv + dzv * dzv;

              if (distSq <= radiusSq) {
                out.push(j);
                if (out.length >= maxNeighbors) {
                  break;
                }
              }
            }

            if (out.length >= maxNeighbors) {
              break;
            }
          }
          if (out.length >= maxNeighbors) {
            break;
          }
        }
        if (out.length >= maxNeighbors) {
          break;
        }
      }

      neighborCounts[i] = out.length;
    }
  }
}
