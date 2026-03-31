function clamp(value, minValue, maxValue) {
  return Math.max(minValue, Math.min(maxValue, value));
}

export class OrbitController {
  constructor(canvas, camera) {
    this.canvas = canvas;
    this.camera = camera;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.rotateSpeed = 0.005;
    this.zoomSpeed = 0.0015;

    this.canvas.addEventListener("pointerdown", (event) => this.onPointerDown(event));
    this.canvas.addEventListener("pointermove", (event) => this.onPointerMove(event));
    this.canvas.addEventListener("pointerup", () => this.onPointerUp());
    this.canvas.addEventListener("pointerleave", () => this.onPointerUp());
    this.canvas.addEventListener("wheel", (event) => this.onWheel(event), { passive: false });
    this.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  onPointerDown(event) {
    if (event.button !== 2) {
      return;
    }
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.canvas.setPointerCapture(event.pointerId);
  }

  onPointerMove(event) {
    if (!this.dragging) {
      return;
    }

    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;

    this.camera.yaw += dx * this.rotateSpeed;
    this.camera.pitch = clamp(this.camera.pitch + dy * this.rotateSpeed, -1.25, 1.25);
  }

  onPointerUp() {
    this.dragging = false;
  }

  onWheel(event) {
    event.preventDefault();
    const nextDistance = this.camera.distance + event.deltaY * this.zoomSpeed;
    this.camera.distance = clamp(nextDistance, 1.2, 10.0);
  }
}
