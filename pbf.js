const canvas = document.getElementById("sim");
const ctx = canvas.getContext("2d");

const ui = {
  particleCount: document.getElementById("particleCount"),
  particleCountValue: document.getElementById("particleCountValue"),
  solverIters: document.getElementById("solverIters"),
  solverItersValue: document.getElementById("solverItersValue"),
  gravity: document.getElementById("gravity"),
  gravityValue: document.getElementById("gravityValue"),
  timeScale: document.getElementById("timeScale"),
  timeScaleValue: document.getElementById("timeScaleValue"),
  toggle: document.getElementById("toggle"),
  reset: document.getElementById("reset"),
  splash: document.getElementById("splash"),
};

const sim = {
  running: true,
  width: 0,
  height: 0,
  dt: 1 / 60,
  timeScale: Number(ui.timeScale.value),

  particleCount: Number(ui.particleCount.value),
  particleRadius: 3.2,
  mass: 1.0,
  h: 16.0,
  rho0: 2.2,
  lambdaEps: 280.0,
  solverIterations: Number(ui.solverIters.value),
  gravity: Number(ui.gravity.value),
  xsphC: 0.04,
  sCorrK: 0.0015,
  sCorrN: 4.0,
  boundaryDamping: -0.35,

  x: [],
  y: [],
  vx: [],
  vy: [],
  px: [],
  py: [],
  density: [],
  lambda: [],
  dx: [],
  dy: [],

  grid: new Map(),
  invH: 1 / 16.0,
};

const PI = Math.PI;

function poly6(r2, h) {
  if (r2 >= h * h) return 0.0;
  const t = h * h - r2;
  const c = 315.0 / (64.0 * PI * Math.pow(h, 9));
  return c * t * t * t;
}

function spikyGrad(rx, ry, h) {
  const r2 = rx * rx + ry * ry;
  if (r2 === 0 || r2 >= h * h) return { x: 0, y: 0 };
  const r = Math.sqrt(r2);
  const c = -45.0 / (PI * Math.pow(h, 6));
  const s = c * (h - r) * (h - r) / r;
  return { x: s * rx, y: s * ry };
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.floor(window.innerWidth);
  const h = Math.floor(window.innerHeight);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sim.width = w;
  sim.height = h;
}

function syncUI() {
  ui.particleCountValue.textContent = ui.particleCount.value;
  ui.solverItersValue.textContent = ui.solverIters.value;
  ui.gravityValue.textContent = ui.gravity.value;
  ui.timeScaleValue.textContent = Number(ui.timeScale.value).toFixed(1);
}

function makeArrays(n) {
  sim.x = new Array(n);
  sim.y = new Array(n);
  sim.vx = new Array(n);
  sim.vy = new Array(n);
  sim.px = new Array(n);
  sim.py = new Array(n);
  sim.density = new Array(n);
  sim.lambda = new Array(n);
  sim.dx = new Array(n);
  sim.dy = new Array(n);
}

function seedDamBreak() {
  const n = sim.particleCount;
  makeArrays(n);

  const pad = 28;
  const left = pad + 20;
  const top = 24;
  const regionW = sim.width * 0.37;
  const regionH = sim.height * 0.85;
  const spacing = sim.particleRadius * 1.9;
  const cols = Math.max(1, Math.floor(regionW / spacing));
  const rows = Math.max(1, Math.floor(regionH / spacing));

  let k = 0;
  for (let r = 0; r < rows && k < n; r += 1) {
    for (let c = 0; c < cols && k < n; c += 1) {
      const jitterX = (Math.random() - 0.5) * 0.2 * spacing;
      const jitterY = (Math.random() - 0.5) * 0.2 * spacing;
      sim.x[k] = left + c * spacing + jitterX;
      sim.y[k] = top + r * spacing + jitterY;
      sim.vx[k] = 0;
      sim.vy[k] = 0;
      sim.px[k] = sim.x[k];
      sim.py[k] = sim.y[k];
      sim.density[k] = sim.rho0;
      sim.lambda[k] = 0;
      sim.dx[k] = 0;
      sim.dy[k] = 0;
      k += 1;
    }
  }

  while (k < n) {
    sim.x[k] = left + Math.random() * regionW * 0.8;
    sim.y[k] = top + Math.random() * regionH * 0.8;
    sim.vx[k] = 0;
    sim.vy[k] = 0;
    sim.px[k] = sim.x[k];
    sim.py[k] = sim.y[k];
    sim.density[k] = sim.rho0;
    sim.lambda[k] = 0;
    sim.dx[k] = 0;
    sim.dy[k] = 0;
    k += 1;
  }
}

function confinePredicted(i) {
  const r = sim.particleRadius;
  const minX = r + 4;
  const maxX = sim.width - r - 4;
  const minY = r + 4;
  const maxY = sim.height - r - 4;
  sim.px[i] = clamp(sim.px[i], minX, maxX);
  sim.py[i] = clamp(sim.py[i], minY, maxY);
}

function confineFinal(i) {
  const r = sim.particleRadius;
  const minX = r + 4;
  const maxX = sim.width - r - 4;
  const minY = r + 4;
  const maxY = sim.height - r - 4;

  if (sim.x[i] < minX) {
    sim.x[i] = minX;
    sim.vx[i] *= sim.boundaryDamping;
  } else if (sim.x[i] > maxX) {
    sim.x[i] = maxX;
    sim.vx[i] *= sim.boundaryDamping;
  }

  if (sim.y[i] < minY) {
    sim.y[i] = minY;
    sim.vy[i] *= sim.boundaryDamping;
  } else if (sim.y[i] > maxY) {
    sim.y[i] = maxY;
    sim.vy[i] *= sim.boundaryDamping;
  }
}

function cellKey(cx, cy) {
  return `${cx},${cy}`;
}

function buildGrid() {
  sim.grid.clear();
  const inv = 1.0 / sim.h;
  for (let i = 0; i < sim.particleCount; i += 1) {
    const cx = Math.floor(sim.px[i] * inv);
    const cy = Math.floor(sim.py[i] * inv);
    const key = cellKey(cx, cy);
    const bucket = sim.grid.get(key);
    if (bucket) {
      bucket.push(i);
    } else {
      sim.grid.set(key, [i]);
    }
  }
}

function getNeighbors(i, out) {
  out.length = 0;
  const inv = 1.0 / sim.h;
  const cx = Math.floor(sim.px[i] * inv);
  const cy = Math.floor(sim.py[i] * inv);
  const h2 = sim.h * sim.h;

  for (let oy = -1; oy <= 1; oy += 1) {
    for (let ox = -1; ox <= 1; ox += 1) {
      const key = cellKey(cx + ox, cy + oy);
      const bucket = sim.grid.get(key);
      if (!bucket) continue;
      for (let k = 0; k < bucket.length; k += 1) {
        const j = bucket[k];
        const rx = sim.px[i] - sim.px[j];
        const ry = sim.py[i] - sim.py[j];
        if (rx * rx + ry * ry < h2) {
          out.push(j);
        }
      }
    }
  }
}

const tempNeighbors = [];

function solveDensityConstraints() {
  const deltaQ = 0.3 * sim.h;
  const wDeltaQ = poly6(deltaQ * deltaQ, sim.h);

  for (let iter = 0; iter < sim.solverIterations; iter += 1) {
    buildGrid();

    for (let i = 0; i < sim.particleCount; i += 1) {
      let rho = 0.0;
      getNeighbors(i, tempNeighbors);
      for (let t = 0; t < tempNeighbors.length; t += 1) {
        const j = tempNeighbors[t];
        const rx = sim.px[i] - sim.px[j];
        const ry = sim.py[i] - sim.py[j];
        rho += sim.mass * poly6(rx * rx + ry * ry, sim.h);
      }
      sim.density[i] = rho;
    }

    for (let i = 0; i < sim.particleCount; i += 1) {
      const c = sim.density[i] / sim.rho0 - 1.0;
      let gradIx = 0.0;
      let gradIy = 0.0;
      let sumGradSq = 0.0;

      getNeighbors(i, tempNeighbors);
      for (let t = 0; t < tempNeighbors.length; t += 1) {
        const j = tempNeighbors[t];
        if (j === i) continue;
        const rx = sim.px[i] - sim.px[j];
        const ry = sim.py[i] - sim.py[j];
        const g = spikyGrad(rx, ry, sim.h);
        const gx = (sim.mass / sim.rho0) * g.x;
        const gy = (sim.mass / sim.rho0) * g.y;
        gradIx += gx;
        gradIy += gy;
        sumGradSq += gx * gx + gy * gy;
      }
      sumGradSq += gradIx * gradIx + gradIy * gradIy;
      sim.lambda[i] = -c / (sumGradSq + sim.lambdaEps);
    }

    for (let i = 0; i < sim.particleCount; i += 1) {
      let dpx = 0.0;
      let dpy = 0.0;

      getNeighbors(i, tempNeighbors);
      for (let t = 0; t < tempNeighbors.length; t += 1) {
        const j = tempNeighbors[t];
        if (j === i) continue;
        const rx = sim.px[i] - sim.px[j];
        const ry = sim.py[i] - sim.py[j];
        const r2 = rx * rx + ry * ry;
        const g = spikyGrad(rx, ry, sim.h);

        const scorrBase = poly6(r2, sim.h) / wDeltaQ;
        const sCorr = -sim.sCorrK * Math.pow(scorrBase, sim.sCorrN);
        const term = sim.lambda[i] + sim.lambda[j] + sCorr;
        dpx += term * g.x;
        dpy += term * g.y;
      }

      sim.dx[i] = dpx / sim.rho0;
      sim.dy[i] = dpy / sim.rho0;
    }

    for (let i = 0; i < sim.particleCount; i += 1) {
      sim.px[i] += sim.dx[i];
      sim.py[i] += sim.dy[i];
      confinePredicted(i);
    }
  }
}

function applyXSPH() {
  buildGrid();
  const viscX = new Array(sim.particleCount).fill(0);
  const viscY = new Array(sim.particleCount).fill(0);

  for (let i = 0; i < sim.particleCount; i += 1) {
    getNeighbors(i, tempNeighbors);
    let corrX = 0.0;
    let corrY = 0.0;
    for (let t = 0; t < tempNeighbors.length; t += 1) {
      const j = tempNeighbors[t];
      if (j === i) continue;
      const rx = sim.px[i] - sim.px[j];
      const ry = sim.py[i] - sim.py[j];
      const w = poly6(rx * rx + ry * ry, sim.h);
      corrX += (sim.vx[j] - sim.vx[i]) * w;
      corrY += (sim.vy[j] - sim.vy[i]) * w;
    }
    viscX[i] = corrX;
    viscY[i] = corrY;
  }

  for (let i = 0; i < sim.particleCount; i += 1) {
    sim.vx[i] += sim.xsphC * viscX[i];
    sim.vy[i] += sim.xsphC * viscY[i];
  }
}

function step(dt) {
  for (let i = 0; i < sim.particleCount; i += 1) {
    sim.vy[i] += sim.gravity * dt;
    sim.px[i] = sim.x[i] + sim.vx[i] * dt;
    sim.py[i] = sim.y[i] + sim.vy[i] * dt;
    confinePredicted(i);
  }

  solveDensityConstraints();

  for (let i = 0; i < sim.particleCount; i += 1) {
    sim.vx[i] = (sim.px[i] - sim.x[i]) / dt;
    sim.vy[i] = (sim.py[i] - sim.y[i]) / dt;
  }

  applyXSPH();

  for (let i = 0; i < sim.particleCount; i += 1) {
    sim.x[i] = sim.px[i];
    sim.y[i] = sim.py[i];
    confineFinal(i);
  }
}

function draw() {
  const w = sim.width;
  const h = sim.height;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#173957");
  bg.addColorStop(1, "#0b1623");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(49, 177, 248, 0.27)";
  for (let i = 0; i < sim.particleCount; i += 1) {
    ctx.beginPath();
    ctx.arc(sim.x[i], sim.y[i], sim.particleRadius * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(143, 227, 255, 0.85)";
  for (let i = 0; i < sim.particleCount; i += 1) {
    ctx.beginPath();
    ctx.arc(sim.x[i], sim.y[i], sim.particleRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

let prev = performance.now();
function frame(ts) {
  const elapsed = Math.min(0.033, (ts - prev) / 1000);
  prev = ts;

  if (sim.running) {
    const dt = sim.dt * sim.timeScale;
    const accumulator = Math.max(1, Math.round(elapsed / sim.dt));
    const substeps = Math.min(3, accumulator);
    for (let s = 0; s < substeps; s += 1) {
      step(dt / substeps);
    }
  }

  draw();
  requestAnimationFrame(frame);
}

function injectSplash() {
  const cx = sim.width * (0.45 + Math.random() * 0.2);
  const cy = sim.height * (0.25 + Math.random() * 0.35);
  const strength = 380;

  for (let i = 0; i < sim.particleCount; i += 1) {
    const rx = sim.x[i] - cx;
    const ry = sim.y[i] - cy;
    const r2 = rx * rx + ry * ry;
    if (r2 < 180 * 180) {
      const r = Math.sqrt(r2) + 1e-5;
      const f = (1.0 - r / 180.0) * strength;
      sim.vx[i] += (rx / r) * f;
      sim.vy[i] += (ry / r) * f;
    }
  }
}

function resetSimulation() {
  sim.particleCount = Number(ui.particleCount.value);
  sim.solverIterations = Number(ui.solverIters.value);
  sim.gravity = Number(ui.gravity.value);
  sim.timeScale = Number(ui.timeScale.value);
  seedDamBreak();
}

ui.particleCount.addEventListener("input", syncUI);
ui.solverIters.addEventListener("input", () => {
  syncUI();
  sim.solverIterations = Number(ui.solverIters.value);
});
ui.gravity.addEventListener("input", () => {
  syncUI();
  sim.gravity = Number(ui.gravity.value);
});
ui.timeScale.addEventListener("input", () => {
  syncUI();
  sim.timeScale = Number(ui.timeScale.value);
});

ui.toggle.addEventListener("click", () => {
  sim.running = !sim.running;
  ui.toggle.textContent = sim.running ? "Pause" : "Resume";
});

ui.reset.addEventListener("click", () => {
  resetSimulation();
});

ui.splash.addEventListener("click", injectSplash);

window.addEventListener("resize", () => {
  resize();
  resetSimulation();
});

resize();
syncUI();
resetSimulation();
requestAnimationFrame(frame);
