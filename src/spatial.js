export const add = (a, b) => a.map((value, axis) => value + b[axis]);
export const subtract = (a, b) => a.map((value, axis) => value - b[axis]);
export const scale = (vector, factor) => vector.map((value) => value * factor);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function cross([ax, ay, az], [bx, by, bz]) {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

// Quaternions store the vector part first and map body coordinates to world coordinates.
export function rotate([x, y, z, w], vector) {
  const axis = [x, y, z];
  const twiceCross = scale(cross(axis, vector), 2);
  return add(vector, add(scale(twiceCross, w), cross(axis, twiceCross)));
}

export function inverseRotate([x, y, z, w], vector) {
  return rotate([-x, -y, -z, w], vector);
}

export function advanceOrientation(orientation, angularVelocity, dt) {
  const speed = Math.hypot(...angularVelocity);
  if (speed === 0) return orientation;

  const halfAngle = 0.5 * speed * dt;
  const axis = scale(angularVelocity, Math.sin(halfAngle) / speed);
  const scalar = Math.cos(halfAngle);
  const currentAxis = orientation.slice(0, 3);
  const currentScalar = orientation[3];
  const nextAxis = add(add(scale(axis, currentScalar), scale(currentAxis, scalar)), cross(currentAxis, axis));
  const result = [...nextAxis, currentScalar * scalar - dot(currentAxis, axis)];
  return scale(result, 1 / Math.hypot(...result));
}
