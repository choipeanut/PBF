PBF pipeline:

1. Apply external forces:
   v += dt * gravity

2. Predict positions:
   p* = p + dt * v

3. Build spatial grid

4. Find neighbors

5. Iterate solver:
   - density
   - constraint
   - lambda
   - delta position
   - apply correction
   - boundary constraint

6. Update velocity:
   v = (p* - p) / dt

7. Update position:
   p = p*

Kernel:
- Poly6 (density)
- Spiky gradient (constraint)

Neighbor:
- uniform grid or spatial hash
- no O(n^2)

Boundary:
- axis-aligned box
- clamp + optional damping
