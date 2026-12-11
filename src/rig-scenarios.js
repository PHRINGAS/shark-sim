import { sampleWater, stepRig } from './rig.js';

// Invented values for exercising the model. Drag areas are Cd × area in m² by station axis.
const body = {
  mass: 102.5,
  inertia: [5, 44, 48],
  tailLength: 1.5,
  stations: [
    { offset: [0.78, 0.05, 0], volume: 0.018, dragAreas: [0.022, 0.07, 0.07] },
    { offset: [0.24, 0.06, 0], volume: 0.045, dragAreas: [0.016, 0.13, 0.11] },
    { offset: [-0.38, 0.045, 0], volume: 0.028, dragAreas: [0.013, 0.09, 0.1] },
    { offset: [-0.95, 0.02, 0], volume: 0.009, dragAreas: [0.008, 0.035, 0.06] },
    { offset: [-1.5, 0.09, 0], volume: 0, dragAreas: [0.003, 0.03, 0.16], finPitch: 0.65 },
  ],
};

const gait = { frequency: 1.25, amplitude: 0.16, phaseLag: 2.4 };
const uniformWater = { density: 1025, densityChange: 0, layerDepth: 30, surfaceCurrent: [0, 0, 0], currentChange: [0, 0, 0] };
const shearWater = { ...uniformWater, density: 1023, densityChange: 4, surfaceCurrent: [-0.3, 0, 0.1], currentChange: [0.2, 0.04, 0.95] };
const initialPosition = [0, -12, 0];

export const rigScenarios = [
  { id: 'rig-swim', label: 'Batido 3D · agua en calma', description: 'La onda lateral mueve los segmentos y la aleta. Las fuerzas del agua generan el avance y los giros del cuerpo.', profile: uniformWater },
  { id: 'rig-shear', label: 'Batido 3D · corriente variable', description: 'La densidad y la corriente cambian con la profundidad. Cada segmento recibe el flujo de su posición.', profile: shearWater },
].map((scenario) => Object.freeze({
  id: scenario.id,
  label: scenario.label,
  description: scenario.description,
  initialDensity: sampleWater(scenario.profile, initialPosition[1]).density,
  run: (steps, dt, sampleEvery) => runRig(scenario.profile, steps, dt, sampleEvery),
}));

function runRig(profile, steps, dt, sampleEvery) {
  let state = { position: initialPosition, velocity: [0, 0, 0], orientation: [0, 0, 0, 1], angularVelocity: [0, 0, 0] };
  const samples = [sample(state, 0)];
  for (let tick = 0; tick < steps; tick += 1) {
    state = stepRig(state, body, profile, gait, tick * dt, dt);
    if ((tick + 1) % sampleEvery === 0) samples.push(sample(state, (tick + 1) * dt));
  }
  return samples;
}

function sample(state, seconds) {
  const [x, y, z] = state.position.map((value, axis) => value - initialPosition[axis]);
  const [vx, vy, vz] = state.velocity;
  return { seconds, x, y, z, vx, vy, vz, orientation: state.orientation };
}
