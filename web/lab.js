import { runScenario, scenarios, traceColumns } from '../src/scenarios.js';

const selector = document.querySelector('#scenario');
const number = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 3 });

for (const scenario of scenarios) {
  selector.add(new Option(scenario.label, scenario.id));
}

function renderScenario() {
  const scenario = scenarios[selector.selectedIndex];
  const samples = runScenario(scenario.id);
  const last = samples.at(-1);

  document.querySelector('#description').textContent = scenario.description;
  const density = scenario.initialDensity ?? scenario.water.density;
  document.querySelector('#density').textContent = `${number.format(density)} kg/m³`;
  document.querySelector('#velocity').textContent = `${number.format(Math.hypot(last.vx, last.vy, last.vz))} m/s`;
  document.querySelector('#height').textContent = `${number.format(last.y)} m`;

  const rows = samples.map((sample) => {
    const row = document.createElement('tr');
    for (const [key] of traceColumns) {
      row.insertCell().textContent = number.format(sample[key]);
    }
    return row;
  });
  document.querySelector('#samples').replaceChildren(...rows);
}

selector.addEventListener('change', renderScenario);
renderScenario();
