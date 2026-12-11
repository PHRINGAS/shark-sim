import { runScenario, scenarios, traceColumns } from '../src/scenarios.js';

const id = process.argv[2] ?? scenarios[0].id;

if (scenarios.some((scenario) => scenario.id === id)) {
  process.stdout.write(`${traceColumns.map(([, header]) => header).join(',')}\n`);
  for (const sample of runScenario(id)) {
    process.stdout.write(`${traceColumns.map(([key]) => sample[key].toFixed(6)).join(',')}\n`);
  }
} else {
  console.error(`Escenario desconocido. Opciones: ${scenarios.map((scenario) => scenario.id).join(', ')}`);
  process.exitCode = 1;
}
