import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleWater, stationPose, stepRig } from '../src/rig.js';
import { rigScenarios } from '../src/rig-scenarios.js';
import { runScenario, STEP_SECONDS } from '../src/scenarios.js';
import { advanceOrientation, inverseRotate, rotate } from '../src/spatial.js';

const stillWater = { density: 1000, densityChange: 0, layerDepth: 20, surfaceCurrent: [0, 0, 0], currentChange: [0, 0, 0] };
const neutralBody = { mass: 100, inertia: [5, 10, 20], tailLength: 1, stations: [
  { offset: [0, 0, 0], volume: 0.1, dragAreas: [0.1, 0.2, 0.3] },
] };
const noGait = { frequency: 0, amplitude: 0, phaseLag: 0 };
const state = { position: [0, -10, 0], velocity: [0, 0, 0], angularVelocity: [0, 0, 0], orientation: [0, 0, 0, 1] };

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${actual} close to ${expected}`);
}

test('water sampling interpolates inside its layer and clamps outside', () => {
  const profile = { ...stillWater, densityChange: 6, currentChange: [1, 0, -2] };
  assert.deepEqual(sampleWater(profile, 4), { density: 1000, current: [0, 0, 0] });
  assert.deepEqual(sampleWater(profile, -10), { density: 1003, current: [0.5, 0, -1] });
  assert.deepEqual(sampleWater(profile, -50), { density: 1006, current: [1, 0, -2] });
});

test('gait point velocity agrees with the derivative of station displacement', () => {
  const station = { offset: [-1, 0, 0], finPitch: 0.4 };
  const gait = { frequency: 1.2, amplitude: 0.15, phaseLag: 2.4 };
  const time = 0.7;
  const delta = 1e-5;
  const earlier = stationPose(station, neutralBody, gait, time - delta);
  const later = stationPose(station, neutralBody, gait, time + delta);
  const now = stationPose(station, neutralBody, gait, time);
  near(now.velocity[2], (later.offset[2] - earlier.offset[2]) / (2 * delta), 1e-8);
});

test('quaternion integration maps body-forward to the expected world axis', () => {
  const orientation = advanceOrientation(state.orientation, [0, Math.PI / 2, 0], 1);
  const world = rotate(orientation, [1, 0, 0]);
  const roundTrip = inverseRotate(orientation, world);
  near(world[0], 0);
  near(world[2], -1);
  near(roundTrip[0], 1);
  near(roundTrip[2], 0);
});

test('a centered neutrally buoyant rig follows uniform flow without acceleration', () => {
  const moving = { ...state, velocity: [1, 0.25, -0.3] };
  const water = { ...stillWater, surfaceCurrent: moving.velocity };
  const result = stepRig(moving, neutralBody, water, noGait, 0, STEP_SECONDS);
  assert.deepEqual(result.velocity, moving.velocity);
  assert.deepEqual(result.angularVelocity, state.angularVelocity);
});

test('off-center buoyancy generates the expected angular acceleration', () => {
  const offsetBody = { ...neutralBody, stations: [{ ...neutralBody.stations[0], offset: [1, 0, 0] }] };
  const result = stepRig(state, offsetBody, stillWater, noGait, 0, STEP_SECONDS);
  near(result.angularVelocity[2] / STEP_SECONDS, 100 * 9.81 / 20);
  assert.deepEqual(result.velocity, state.velocity);
});

test('wet gait advances in calm water and a cross-current deflects it laterally', () => {
  const still = runScenario('rig-swim');
  const current = runScenario('rig-shear');
  assert.deepEqual(still, runScenario('rig-swim'));
  for (const sample of [...still, ...current]) {
    assert.ok([sample.x, sample.y, sample.z, sample.vx, sample.vy, sample.vz].every(Number.isFinite));
    near(Math.hypot(...sample.orientation), 1);
  }
  assert.ok(still.at(-1).x > 1);
  assert.ok(current.at(-1).z - still.at(-1).z > 1);
});

test('halving the timestep keeps the synthetic rig close over twelve seconds', () => {
  for (const scenario of rigScenarios) {
    const standard = scenario.run(1440, STEP_SECONDS, 1440).at(-1);
    const refined = scenario.run(2880, STEP_SECONDS / 2, 2880).at(-1);
    for (const axis of ['x', 'y', 'z']) near(standard[axis], refined[axis], 0.05);
  }
});
