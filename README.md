# Shark Sim

Juego de supervivencia submarina en el que controlás un tiburón. Comer cambia tu tamaño y tu forma de moverte. Competís por presas y territorio con tiburones de tu especie y de otras, y evitás amenazas humanas. La meta es que nadar, girar y perder impulso se sientan distintos a medida que crece el animal y cambia el agua que lo rodea.

Este repositorio comienza con un banco de hidrodinámica reproducible. Incluye tres controles analíticos con un cuerpo sumergido y dos ensayos 3D con una onda corporal prescrita y fuerzas distribuidas. El cuerpo 3D tiene seis grados de libertad. La cola transfiere impulso por su interacción con el agua y cada segmento muestrea el flujo en su posición. Los parámetros son sintéticos. El [plan técnico](docs/plan.md) define cómo probar los modelos y llevarlos hasta una partida completa.

## Arranque local

Desde la raíz del repositorio, con Node.js 22 o posterior:

```sh
npm test
node scripts/bench.js coast
```

El banco de consola escribe CSV. Los identificadores disponibles son `coast`, `current`, `buoyancy`, `rig-swim` y `rig-shear`. Por ejemplo, `node scripts/bench.js rig-shear > current.csv` guarda la trayectoria para compararla más adelante.

Para abrir el banco en el navegador, con Python 3:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abrí [el banco local](http://127.0.0.1:8000). Cambiá el escenario para recalcular su trayectoria. El navegador y la consola ejecutan el mismo código. Los comandos funcionan sin instalar paquetes ni acceder a internet.

## Estructura

| Ruta | Responsabilidad |
| --- | --- |
| `src/hydrodynamics.js` | Fuerzas y avance de un cuerpo a partir de su estado anterior. |
| `src/rig.js` y `src/spatial.js` | Dinámica traslacional y rotacional, onda corporal, torque y fuerzas por segmento. |
| `src/scenarios.js` | Parámetros de prueba y muestreo con paso fijo de 1/120 s. |
| `scripts/bench.js` y `web/` | Inspección por consola y navegador. |
| `test/` | Invariantes físicas, trayectoria reproducible y sensibilidad al paso temporal. |
| [`docs/plan.md`](docs/plan.md) | Hipótesis, investigación, criterios de avance y ruta hasta una partida completa. |

La simulación usa metros, segundos, kilogramos y newtons. X apunta hacia adelante al inicio, Y hacia arriba y Z hacia un lado. La trayectoria muestra desplazamientos con respecto al punto de partida. El cuerpo se mantiene sumergido por hipótesis. El control analítico fija la orientación y usa agua uniforme. El modelo 3D simula la orientación e interpola el perfil de agua por profundidad. Su onda es prescrita, con inercia global fija y acoplamiento unidireccional con el agua. La fidelidad anatómica, las colisiones y el ciclo jugable quedan abiertos en el plan.
