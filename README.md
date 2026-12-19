# Optimización de una red de puertos secos

Implementación computacional del ejemplo propio asociado al estudio de Irawan, Salhi, Jones, Dai y Liu (2024), *A dry port hub-and-spoke network design: An optimization model, solution method, and application*, Computers & Operations Research 167, 106646, DOI 10.1016/j.cor.2024.106646.

Los datos son ficticios y las unidades monetarias y de CO₂ abstractas. Se implementa el MILP de dos etapas y se ejecutan experimentos A–F del encargo. No se reproduce Tianjin ni se implementan HGA o ARIMA. El informe y el artículo originales son documentos privados y no se incluyen en esta carpeta ni en el ZIP de entrega.

## Ejecutar ahora en VS Code (este ordenador)

Abrir esta carpeta y seleccionar una terminal PowerShell. Se preparó un Python 3.12.10 portátil en `.tools/python/`, porque `python` apuntaba a Microsoft Store y `py` no estaba instalado. Las dependencias ya están instaladas allí. Ese entorno es local, está ignorado y no se entrega:

```powershell
.\.tools\python\python.exe simulacion.py --all --out results --html-data docs/data.js
.\.tools\python\python.exe -m pytest -q
.\.tools\python\python.exe simulacion.py --reports-only
```

En VS Code: `Python: Select Interpreter` → `Enter interpreter path` → `.tools\python\python.exe`. Si falta la extensión Python se pueden ejecutar igualmente los comandos anteriores desde la terminal.

## Instalación reproducible en otro ordenador

Con una instalación completa de Python 3.11 o 3.12:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe simulacion.py --all --out results --html-data docs/data.js
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe simulacion.py --reports-only
```

También se puede activar con `.\.venv\Scripts\Activate.ps1` y usar `python`. Los comandos con ruta completa no necesitan activar el entorno. Python portátil embebido se usó solo para resolver la ausencia de intérprete en este ordenador; no sirve para crear un venv normal. La ejecución utiliza Pyomo 6.9.5, HiGHS/highspy 1.12.0, matplotlib 3.10.8 y pytest 9.0.2. No se precisan licencias comerciales. Los tiempos y versiones realmente obtenidos se guardan en `results/experimentos.json`.

## Ejecuciones individuales

Cambiar el ejecutable `python` por el del entorno si no está activado:

```powershell
python simulacion.py --objective min_cost --hub-rule published --demand-rule inequality
python simulacion.py --objective min_emissions --hub-rule corrected --demand-rule equality
python simulacion.py --objective weighted --weight 8
python simulacion.py --objective epsilon --epsilon 430
python simulacion.py --instance data/base.json --objective min_cost
```

Sin `--all`, el comando imprime JSON con solución, descomposición, estados y auditoría; no sobrescribe el barrido. `--all` ejecuta todos los experimentos A–F y regenera resultados, figuras y `docs/data.js`. La salida se selecciona con `--out`; `--html-data` controla el archivo que usa la demo. Los tests del proyecto verifican los resultados estándar en `results/`; por tanto, generar allí el barrido antes de ejecutar pytest. El informe de tests se guarda automáticamente en `results/pytest_results.json`; `--reports-only` lo incorpora a los textos sin volver a optimizar.

## Formulación y reglas

Primera etapa: aperturas `Y`, `Yhat` y conexiones `L`, binarias y comunes a todos los escenarios. Segunda etapa: flujos `x`, `z`, `w` y déficits de actividad `u`, `v`, continuos por escenario. Los déficits no son demanda insatisfecha. El coste fijo se cuenta una vez; los costes y emisiones operativos se ponderan por las probabilidades.

- `hub_rule=published`: ψΣLdh ≥ Ŷh. Con ψ entero positivo basta un feeder conectado.
- `hub_rule=corrected`: ΣLdh ≥ ψŶh. Representa el número mínimo declarado.
- `demand_rule=inequality`: transporte ≥ demanda, como en la publicación. Puede inducir exceso artificial.
- `demand_rule=equality`: transporte = demanda. Puede cambiar la factibilidad cuando el presupuesto de penalizaciones es restrictivo.
- (18) se aplica **por escenario**, contra γ por el coste **fijo**. No contra el coste total esperado.

`data/base.json` es el origen de los datos. Solo existen los arcos enumerados; no se usan costes enormes para prohibir arcos. `opening=110` y `link=0` del hub desagregan convencionalmente el coste conjunto K=110. Las funciones aceptan más ciudades, feeders y hubs, arcos cruzados y accesos directos ciudad–hub. La enumeración genérica puede crecer exponencialmente; el MILP no depende de enumerar.

`min_cost`, `min_emissions` y `epsilon` usan desempate lexicográfico: se optimiza el objetivo primario y se permite una relajación absoluta de 1e-7 antes del secundario. El solver usa tolerancias 1e-8 y gap relativo solicitado cero. La auditoría y dominancia usan tolerancia absoluta 1e-5. El gap se deriva de las cotas devueltas por el solver; si no existen se guarda null. Solo se extraen soluciones con estado óptimo; los diseños infactibles llevan `solution: null`. Un fallo del segundo pase se informa explícitamente.

El comprobador `audit` recibe únicamente datos y valores numéricos; vuelve a calcular restricciones y objetivos sin acceder al modelo Pyomo. Las pruebas incluyen alteraciones deliberadas por cada familia de restricciones, una red con tres ciudades y dos hubs y flujos fraccionarios. La enumeración fija todas las variables estratégicas y resuelve los flujos con HiGHS; se contrasta con MILP libre.

## Experimentos y resultados

| Experimento | Qué se ejecuta | Archivos principales |
|---|---|---|
| A | Nueve topologías, ambas reglas, ψ=1,2,3, demanda ≥/=, coste y emisiones por separado; extremos libres | configuraciones.csv, flujos.csv, escenarios.csv, restricciones.csv |
| B | Pareto, nueve valores λ, siete ε, ambas reglas y demanda ≥/= | pareto.csv, ponderaciones.csv, epsilon.csv |
| D | Base y variante baja (20,11), γ=0,30: RP/EV/EEV/WS; EV también enumerado | estocastico.csv, experimentos.json |
| E | Misma demanda, γ=0,10: topologías fijas y MILP libre, desigualdad/igualdad | estocastico.csv, escenarios.csv |
| F | Todas las aperturas a uno; conexiones PH/HP/HH, escenarios y demanda media | conexiones.csv, experimentos.json |
| C | Malla q={0;0,25;0,5;0,75;1}, K={60;80;110;160}; ambas reglas, enumeración de dos objetivos y MILP ponderado libre | sensibilidad.csv |

Las variantes se derivan en Python de la instancia base y quedan exportadas con sus parámetros. Se mantienen los escenarios de probabilidad cero y su factibilidad. No se eliminan silenciosamente. En sensibilidad se comprueban globalmente λ=0,8,20 y el umbral por pares para cada combinación. La propiedad de óptimos simultáneos se vuelve a verificar; fuera de ella no se certifica un frente completo a partir de una solución por topología.

Resultados confirmados:

- Publicada, ψ=2: 9 diseños; corregida: 5. Con ψ=1: 9/9; ψ=3: 9/4.
- Frente publicado: PP=(780,435), HP=(945,430), HH=(980,410). Corregido: PP y HH.
- λ=8 empata PP/HH; HP es eficiente no soportada. ε=430 obtiene HP en publicada y HH en corregida; ε=409 es infactible.
- Base: RP=EV=EEV=WS=780; VSS=EVPI=0.
- γ=0,30: RP=P0=672,5; EV=PP=663 único; EEV=677,5; WS=605; VSS=5; EVPI=67,5. No necesita exceso de envío.
- γ=0,10 y ≥: PP envía cinco adicionales, P0 tres; RP=680; EV=663; EEV=690; WS=605; VSS=10; EVPI=75. Son indicadores formales con sobreenvío.
- γ=0,10 y =: RP=705 en 00; EV=663 en PP; EEV sin recurso factible en baja; VSS sin valor finito; WS=605; EVPI=100.

Los benchmarks analíticos solo viven en `tests/test_model.py`: nunca se usan para producir las soluciones. La malla de sensibilidad recalcula Pareto y distingue comparación PP–HH de decisiones globales. La exactitud del frente base usa la enumeración y los óptimos simultáneos; no se extrapola a redes continuas genéricas. El registro actualizado de pruebas está en `results/pytest_results.json` y en los textos para el informe.

## Demo HTML y figuras

Abrir directamente `docs/index.html` en Chrome, Edge o Firefox. Funciona con `file://`: `data.js` asigna JSON a una variable global, sin fetch, CDN, backend o llamadas de red. El enlace al repositorio es opcional; la demo no necesita abrirlo.

Opcionalmente:

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abrir `http://localhost:8000`. Con el entorno portátil usar `.\.tools\python\python.exe -m http.server 8000 --bind 127.0.0.1 --directory docs`. Terminar con Ctrl+C.

Recorrido: PP → Ver HP → ε=430 y λ=8 → Corregir (5) → HP queda infactible → Ver HH → Incertidumbre y exceso. Los controles de reglas consultan resultados MILP. Los controles λ/ε calculan decisiones en los pares exactos verificados; los deslizadores continuos de sensibilidad aplican solo la fórmula PP–HH. El promedio de flujos se identifica explícitamente y no se trata como un tercer escenario. Los puntos eficientes no se unen por segmentos de supuestas soluciones factibles.

En `results/figures/`: Pareto, redes PP/HH en baja, sensibilidad y comparación RP/EEV/WS. Se exportan PDF vectorial y PNG a 300 dpi. `results/resumen_para_informe.md` contiene metodología y resultados; `results/integracion_pdf_v3.md` contiene texto para insertar, tabla de comparación y pie de figura. El PDF original no se modifica.

## Archivos de entrega al Aula Virtual

Adjuntar **`simulacion.py` por separado**, junto al PDF final. Adjuntar también **`entrega_codigo.zip`**, que contiene el código, `data/base.json`, dependencias, tests, demo y resultados. El programa necesita `data/base.json`; por tanto el archivo .py por sí solo no contiene los datos de entrada. No necesita otros módulos Python de producción.

El ZIP no incluye `.tools`, `.venv`, temporales, repositorios Git ni documentos privados. Para regenerarlo desde PowerShell:

```powershell
python simulacion.py --package
```

Los CSV/JSON completos conservan auditorías también de los barridos, por lo que ocupan más que las tablas del informe; no se incluyen dependencias vendorizadas.

## Repositorio y GitHub Pages

Repositorio de entrega: [Antonioaguilera2005/trabajo_final_or](https://github.com/Antonioaguilera2005/trabajo_final_or). Rama de publicación del código: `main`. Se incluyen código, datos ficticios, pruebas, resultados, figuras, demo HTML y `entrega_codigo.zip`. Se excluyen entornos Python, cachés, temporales e informes privados.

La carpeta de trabajo pertenece a un repositorio antecesor de otro proyecto. Para conservarlo, la subida se prepara en un checkout independiente fuera de ese árbol; no se modifica el remoto del otro proyecto ni se crea un repositorio anidado. Para continuar en otra máquina:

```powershell
git clone https://github.com/Antonioaguilera2005/trabajo_final_or.git
cd trabajo_final_or
```

La subida del código no activa automáticamente GitHub Pages. Para publicar la demo, si la configuración lo permite: Settings → Pages → Deploy from a branch → `main` → `/docs`. Hasta entonces se puede abrir `docs/index.html` localmente.

## Alcance y limitaciones

No se ejecutaron los experimentos opcionales G ni la variante opcional baja=(20,10), cuyo EV tiene empate. Se priorizaron todos los casos obligatorios. Los tiempos son de esta máquina, no una comparación de rendimiento. Las tolerancias pueden generar diferencias en los últimos decimales. No hay datos empíricos ni validación de una política logística real. La interfaz muestra solo la red reducida; el modelo Python admite otras instancias.
