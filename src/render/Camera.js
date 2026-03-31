export class Camera {
  constructor() {
    this.yaw = 0.7;
    this.pitch = -0.35;
    this.distance = 4.0;
    this.focal = 500;
  }

  update(_dtSeconds) {
    // Autorotation disabled. Camera is driven by user interaction.
  }
}
