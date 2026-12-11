export const GRAVITY = 9.81;

// A fully submerged body of fixed orientation in uniform water. Y points up.
// Positions, velocities, forces, volume and mass are in SI units.
export function stepBody(state, body, water, thrustNewtons, dtSeconds) {
  const relativeX = state.vx - water.currentX;
  const relativeY = state.vy - water.currentY;
  const relativeSpeed = Math.hypot(relativeX, relativeY);
  const dragFactor = 0.5 * water.density * body.dragCoefficient * body.area * relativeSpeed;

  const netX = thrustNewtons - dragFactor * relativeX;
  const netY = (water.density * body.volume - body.mass) * GRAVITY - dragFactor * relativeY;
  const vx = state.vx + (netX / body.mass) * dtSeconds;
  const vy = state.vy + (netY / body.mass) * dtSeconds;

  // Semi-implicit Euler uses the updated velocity for the displacement.
  return { x: state.x + vx * dtSeconds, y: state.y + vy * dtSeconds, vx, vy };
}
