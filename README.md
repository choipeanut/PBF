# PBF (Particle-Based Fluids) Simulator

Simple browser-based 2D fluid simulation using Position Based Fluids.

## Run

1. Open `index.html` in a browser.
2. Adjust sliders in the top-left panel.
3. Press `Reset` to re-seed particles.

## Implemented Core Steps

- Predict positions from velocity + gravity
- Solve density constraints with iterative lambda updates
- Apply position corrections including `s_corr` term
- Update velocity from corrected positions
- Apply XSPH viscosity smoothing
- Confine particles with boundary collisions

## Notes

- This is a real-time educational implementation (not a production CFD solver).
- The simulation is tuned for visual stability and interactive control.
