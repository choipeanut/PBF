import { SimulationApp } from "./SimulationApp.js";
import { GPUSimulationApp } from "../sim/GPUSimulationApp.js";
import { Renderer } from "../render/Renderer.js";
import { bindControls } from "./controls.js";
import { computeDebugMetrics } from "../debug/DebugMetrics.js";
import { DebugPanel } from "../debug/DebugPanel.js";
import { FluidInteractor } from "../render/FluidInteractor.js";

const canvas = document.getElementById("simCanvas");
const backendSelect = document.getElementById("backendSelect");
const renderModeSelect = document.getElementById("renderModeSelect");
const backendStatus = document.getElementById("backendStatus");
const debugPanelNode = document.getElementById("debugPanel");
const renderer = new Renderer(canvas);
const debugPanel = new DebugPanel(debugPanelNode);

let app = null;
let paused = false;
let stepRequested = false;
let switchingBackend = false;
let lastTime = performance.now();

let latestMetrics = {
  backend: "CPU",
  avgDensity: 0,
  minDensity: 0,
  maxDensity: 0,
  avgNeighborCount: 0,
  minNeighborCount: 0,
  maxNeighborCount: 0,
  constraintError: 0,
  stepTimeMs: 0,
  restDensity: 0,
  avgSpeed: 0,
  maxSpeed: 0
};

function updateBackendStatus(message) {
  backendStatus.textContent = `${message} | 좌클릭: 물 휘젓기 | 우클릭: 카메라 회전 | 휠: 줌`;
}

function getRestDensity(currentApp) {
  return currentApp.solver?.restDensity ?? currentApp.config?.restDensity ?? 0;
}

function computeVelocityStats(particles) {
  const { velocities, count } = particles;
  let sum = 0;
  let max = 0;

  for (let i = 0; i < count; i += 1) {
    const base = i * 3;
    const speed = Math.hypot(velocities[base], velocities[base + 1], velocities[base + 2]);
    sum += speed;
    if (speed > max) {
      max = speed;
    }
  }

  return {
    avgSpeed: count > 0 ? sum / count : 0,
    maxSpeed: max
  };
}

function buildMetrics(currentApp, stepTimeMs) {
  const isCpu = currentApp.backendName === "cpu";
  const baseMetrics = isCpu
    ? computeDebugMetrics(currentApp.config, currentApp.particles, stepTimeMs, getRestDensity(currentApp))
    : {
        avgDensity: 0,
        minDensity: 0,
        maxDensity: 0,
        avgNeighborCount: 0,
        minNeighborCount: 0,
        maxNeighborCount: 0,
        constraintError: 0,
        stepTimeMs
      };
  const speed = computeVelocityStats(currentApp.particles);
  return {
    ...baseMetrics,
    backend: currentApp.backendName.toUpperCase(),
    restDensity: getRestDensity(currentApp),
    avgSpeed: speed.avgSpeed,
    maxSpeed: speed.maxSpeed
  };
}

async function createAppForBackend(backend) {
  if (backend === "gpu") {
    updateBackendStatus("GPU backend 초기화 중...");
    try {
      const gpuApp = await GPUSimulationApp.create({
        particleCount: 12000
      });
      updateBackendStatus("GPU(WebGPU) 사용 중");
      return gpuApp;
    } catch (error) {
      console.warn("GPU backend unavailable. Falling back to CPU.", error);
      backendSelect.value = "cpu";
      updateBackendStatus("GPU 사용 불가, CPU로 폴백");
      return new SimulationApp({
        particleCount: 2800
      });
    }
  }

  updateBackendStatus("CPU(PBF) 사용 중");
  return new SimulationApp({
    particleCount: 2800
  });
}

async function switchBackend(backend) {
  if (switchingBackend) {
    return;
  }

  switchingBackend = true;
  paused = true;
  stepRequested = false;
  const pauseBtn = document.getElementById("pauseBtn");
  pauseBtn.textContent = "Resume";
  app = await createAppForBackend(backend);
  latestMetrics = buildMetrics(app, 0);
  switchingBackend = false;
}

bindControls({
  onTogglePause: () => {
    paused = !paused;
    return paused;
  },
  onStep: () => {
    paused = true;
    stepRequested = true;
    const pauseBtn = document.getElementById("pauseBtn");
    pauseBtn.textContent = "Resume";
  },
  onReset: () => {
    if (!app) {
      return;
    }
    void app.reset();
  },
  onBackendChange: (backend) => {
    void switchBackend(backend);
  },
  onRenderModeChange: (mode) => {
    renderer.setRenderMode(mode);
  }
});

new FluidInteractor(
  canvas,
  () => app,
  () => renderer.camera,
  (activeApp) => {
    if (activeApp?.backendName === "gpu" && typeof activeApp.syncVelocitiesFromCPU === "function") {
      activeApp.syncVelocitiesFromCPU();
    }
  }
);

async function tick(now) {
  const dtSeconds = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (app && !switchingBackend && (!paused || stepRequested)) {
    const stepTimeMs = await app.step();
    latestMetrics = buildMetrics(app, stepTimeMs);
    stepRequested = false;
  }

  if (app) {
    renderer.render(app.particles, dtSeconds);
  }
  debugPanel.update(latestMetrics, paused);
  requestAnimationFrame((nextNow) => {
    void tick(nextNow);
  });
}

async function bootstrap() {
  renderer.setRenderMode(renderModeSelect.value);
  await switchBackend(backendSelect.value);
  requestAnimationFrame((now) => {
    void tick(now);
  });
}

void bootstrap();
