import { stepBody } from './hydrodynamics.js';
import { rigScenarios } from './rig-scenarios.js';

export const STEP_SECONDS = 1 / 120;
const DURATION_SECONDS = 12;
const STEPS = DURATION_SECONDS / STEP_SECONDS;
const SAMPLE_EVERY = 60;

const baseBody = Object.freeze({ mass: 102.5, volume: 0.1, area: 0.12, dragCoefficient: 0.85 });
const stillWater = Object.freeze({ density: 1025, currentX: 0, currentY: 0 });

export const traceColumns = Object.freeze([
  ['seconds', 'seconds'], ['x', 'x_m'], ['y', 'y_m'], ['z', 'z_m'],
  ['vx', 'vx_mps'], ['vy', 'vy_mps'], ['vz', 'vz_mps'],
].map(Object.freeze));

export const scenarios = Object.freeze([
  Object.freeze({
    id: 'coast',
    label: 'Impulso y planeo',
    description: 'Aplica 350 N durante cuatro segundos. Después, la resistencia reduce la velocidad.',
    body: baseBody,
    water: stillWater,
    thrustNewtons: 350,
    thrustSeconds: 4,
  }),
  Object.freeze({
    id: 'current',
    label: 'Deriva en corriente',
    description: 'Con impulso cero, la velocidad horizontal se acerca a la de la corriente (1,2 m/s).',
    body: baseBody,
    water: Object.freeze({ ...stillWater, currentX: 1.2 }),
    thrustNewtons: 0,
    thrustSeconds: 0,
  }),
  Object.freeze({
    id: 'buoyancy',
    label: 'Cambio de densidad',
    description: 'Sin corriente ni impulso, un aumento de la densidad del agua hace subir el cuerpo sumergido.',
    body: baseBody,
    water: Object.freeze({ ...stillWater, density: 1035 }),
    thrustNewtons: 0,
    thrustSeconds: 0,
  }),
  ...rigScenarios,
]);

export function runScenario(id) {
  const scenario = scenarios.find((entry) => entry.id === id);
  if (!scenario) throw new RangeError(`Unknown scenario: ${id}`);
  if (scenario.run) return scenario.run(STEPS, STEP_SECONDS, SAMPLE_EVERY);

  let state = { x: 0, y: 0, vx: 0, vy: 0 };
  const samples = [{ seconds: 0, ...state, z: 0, vz: 0 }];
  const poweredSteps = scenario.thrustSeconds / STEP_SECONDS;

  for (let tick = 0; tick < STEPS; tick += 1) {
    const thrust = tick < poweredSteps ? scenario.thrustNewtons : 0;
    state = stepBody(state, scenario.body, scenario.water, thrust, STEP_SECONDS);

    if ((tick + 1) % SAMPLE_EVERY === 0) {
      samples.push({ seconds: (tick + 1) * STEP_SECONDS, ...state, z: 0, vz: 0 });
    }
  }

  return samples;
}
