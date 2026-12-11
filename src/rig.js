import { GRAVITY } from './hydrodynamics.js';
import { add, advanceOrientation, cross, dot, inverseRotate, rotate, scale, subtract } from './spatial.js';

export function sampleWater(profile, height) {
  const depthFraction = Math.min(1, Math.max(0, -height / profile.layerDepth));
  return {
    density: profile.density + depthFraction * profile.densityChange,
    current: add(profile.surfaceCurrent, scale(profile.currentChange, depthFraction)),
  };
}

export function stationPose(station, body, gait, time) {
  const fraction = Math.max(0, -station.offset[0] / body.tailLength);
  const rate = 2 * Math.PI * gait.frequency;
  const phase = rate * time - gait.phaseLag * fraction;
  const amplitude = gait.amplitude * fraction ** 2;
  const offset = add(station.offset, [0, 0, amplitude * Math.sin(phase)]);
  const velocity = [0, 0, amplitude * rate * Math.cos(phase)];

  const slope = (-gait.amplitude / body.tailLength)
    * (2 * fraction * Math.sin(phase) - fraction ** 2 * gait.phaseLag * Math.cos(phase));
  const angle = Math.atan(slope) + (station.finPitch ?? 0) * Math.cos(phase);
  const forward = [Math.cos(angle), 0, Math.sin(angle)];
  return { offset, velocity, axes: [forward, [0, 1, 0], cross(forward, [0, 1, 0])] };
}

function stationWrench(station, body, profile, gait, state, time) {
  const { offset, velocity, axes } = stationPose(station, body, gait, time);
  const point = add(state.position, rotate(state.orientation, offset));
  const water = sampleWater(profile, point[1]);
  const rotationVelocity = cross(state.angularVelocity, offset);
  const relativeVelocity = inverseRotate(state.orientation, subtract(state.velocity, water.current));
  const pointVelocity = add(add(rotationVelocity, velocity), relativeVelocity);

  let force = inverseRotate(state.orientation, [0, water.density * station.volume * GRAVITY, 0]);
  for (const [i, axis] of axes.entries()) {
    const speed = dot(pointVelocity, axis);
    force = add(force, scale(axis, -0.5 * water.density * station.dragAreas[i] * Math.abs(speed) * speed));
  }
  return { force, torque: cross(offset, force) };
}

export function stepRig(state, body, profile, gait, time, dt) {
  let force = inverseRotate(state.orientation, [0, -body.mass * GRAVITY, 0]);
  let torque = [0, 0, 0];
  for (const station of body.stations) {
    const wrench = stationWrench(station, body, profile, gait, state, time);
    force = add(force, wrench.force);
    torque = add(torque, wrench.torque);
  }

  const momentum = body.inertia.map((value, i) => value * state.angularVelocity[i]);
  const angularNet = subtract(torque, cross(state.angularVelocity, momentum));
  const angularAcceleration = angularNet.map((value, i) => value / body.inertia[i]);
  const angularVelocity = add(state.angularVelocity, scale(angularAcceleration, dt));
  const velocity = add(state.velocity, scale(rotate(state.orientation, force), dt / body.mass));
  return {
    position: add(state.position, scale(velocity, dt)),
    velocity,
    angularVelocity,
    orientation: advanceOrientation(state.orientation, angularVelocity, dt),
  };
}
