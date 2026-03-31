export function bindControls({
  onTogglePause,
  onStep,
  onReset,
  onBackendChange = null,
  onRenderModeChange = null
}) {
  const pauseBtn = document.getElementById("pauseBtn");
  const stepBtn = document.getElementById("stepBtn");
  const resetBtn = document.getElementById("resetBtn");
  const backendSelect = document.getElementById("backendSelect");
  const renderModeSelect = document.getElementById("renderModeSelect");

  pauseBtn.addEventListener("click", () => {
    const paused = onTogglePause();
    pauseBtn.textContent = paused ? "Resume" : "Pause";
  });

  stepBtn.addEventListener("click", () => {
    onStep();
  });

  resetBtn.addEventListener("click", () => {
    onReset();
  });

  if (backendSelect && onBackendChange) {
    backendSelect.addEventListener("change", () => {
      onBackendChange(backendSelect.value);
    });
  }

  if (renderModeSelect && onRenderModeChange) {
    renderModeSelect.addEventListener("change", () => {
      onRenderModeChange(renderModeSelect.value);
    });
  }
}
