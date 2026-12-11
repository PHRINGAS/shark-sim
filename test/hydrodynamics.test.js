import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GRAVITY, stepBody } from '../src/hydrodynamics.js';
import { runScenario, STEP_SECONDS } from '../src/scenarios.js';

const body = { mass: 100, volume: 0.1, area: 0.2, dragCoefficient: 1 };
const water = { density: 1000, currentX: 0, currentY: 0 };
const rest = { x: 0, y: 0, vx: 0, vy: 0 };

function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${actual} close to ${expected}`);
}

test('neutral buoyancy and zero relative velocity preserve the resting state', () => {
  assert.deepEqual(stepBody(rest, body, water, 0, STEP_SECONDS), rest);
});

test('a current exerts zero drag when the body moves with the water', () => {
  const state = { ...rest, vx: 1, vy: -0.25 };
  const flow = { ...water, currentX: state.vx, currentY: state.vy };
  const result = stepBody(state, body, flow, 0, STEP_SECONDS);
  assert.equal(result.vx, state.vx);
  assert.equal(result.vy, state.vy);
});

test('drag opposes relative velocity and quadruples when speed doubles', () => {
  for (const velocity of [-2, -1, 1, 2]) {
    const state = { ...rest, vx: velocity };
    const result = stepBody(state, body, water, 0, STEP_SECONDS);
    const expectedAcceleration = -Math.sign(velocity) * velocity ** 2;
    near((result.vx - velocity) / STEP_SECONDS, expectedAcceleration);
  }
});

test('buoyancy follows displaced mass minus body mass', () => {
  for (const density of [990, 1010]) {
    const result = stepBody(rest, body, { ...water, density }, 0, STEP_SECONDS);
    near(result.vy / STEP_SECONDS, (density * 0.1 - 100) * GRAVITY / 100);
  }
});

test('under constant thrust, horizontal speed converges to the analytical equilibrium', () => {
  let state = rest;
  for (let tick = 0; tick < 1200; tick += 1) {
    state = stepBody(state, body, water, 400, STEP_SECONDS);
  }
  // With these fixtures, drag is 100 * v² and balances 400 N at 2 m/s.
  near(state.vx, 2, 1e-6);
});

test('scenario replay samples the same trajectory and slows after thrust ends', () => {
  const samples = runScenario('coast');
  assert.deepEqual(samples, runScenario('coast'));
  assert.equal(samples.length, 25);
  assert.equal(samples.at(-1).seconds, 12);
  assert.ok(samples[8].vx > samples[7].vx);
  assert.ok(samples[8].vx > samples[9].vx);
  assert.ok(samples[9].vx > samples.at(-1).vx && samples.at(-1).vx > 0);
  assert.throws(() => runScenario('unknown'), RangeError);
});
