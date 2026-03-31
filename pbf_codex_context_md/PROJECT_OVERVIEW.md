This project implements a real-time 3D Position Based Fluids (PBF) simulator.

Target environment:
- Normal laptop (32GB RAM)
- CPU-based implementation (no GPU for first version)

Goals:
- Stable and debuggable PBF solver
- Real-time or near real-time execution
- Clear architecture for future extension

Priorities:
1. Numerical stability
2. Debuggability
3. Simplicity and clarity
4. Performance (secondary)
5. Visual quality (low priority)

Particle count target:
- 2000 ~ 4000 (baseline)
- up to ~8000 (stretch goal)

First milestone scope:
- Gravity
- Neighbor search
- Density constraint
- Iterative position correction
- Velocity update
- Axis-aligned box boundary
- Basic visualization (points)

Out of scope (for now):
- Advanced rendering
- GPU compute shaders
- Rigid-fluid coupling
- Multiphase fluids
- Surface tension (advanced)
- Adaptive timestep
