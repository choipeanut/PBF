import { SimulationApp } from "./SimulationApp.js";

function main() {
  const app = new SimulationApp();
  for (let i = 0; i < 3; i += 1) {
    app.step();
  }
  const snapshot = app.getSnapshot();

  // Step 2 boot check for local development.
  console.log("PBF Simulation initialized");
  console.log(`particles=${snapshot.particleCount}`);
  console.log(
    `firstPosition=(${snapshot.firstPosition[0].toFixed(3)}, ${snapshot.firstPosition[1].toFixed(3)}, ${snapshot.firstPosition[2].toFixed(3)})`
  );
  console.log(
    `firstVelocity=(${snapshot.firstVelocity[0].toFixed(3)}, ${snapshot.firstVelocity[1].toFixed(3)}, ${snapshot.firstVelocity[2].toFixed(3)})`
  );
  console.log(`lastStepTimeMs=${snapshot.lastStepTimeMs}`);
}

main();
