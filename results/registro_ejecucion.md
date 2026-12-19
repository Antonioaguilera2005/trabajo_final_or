# Registro de ejecución de esta entrega

Fecha: 19 de diciembre de 2026. Ejecución local en Windows/PowerShell, desde la carpeta del proyecto. Los valores temporales corresponden a esta máquina y no son un benchmark de rendimiento.

## Inspección inicial y preparación

- La carpeta de trabajo estaba vacía. Se inspeccionaron archivos, `git status --short` y `git remote -v` antes de escribir.
- Ambos comandos Git descubrieron un repositorio antecesor de otro proyecto y terminaron con `detected dubious ownership`. En la fase inicial no se añadieron excepciones globales, no se cambió el remoto, no se inicializó un repositorio anidado y no se realizaron commits ni push.
- `python --version` no podía ejecutar el acceso de Microsoft Store; `py -0p` no encontraba el lanzador. No se halló un intérprete utilizable en las rutas de programas/runtime revisadas.
- Se descargó Python 3.12.10 embebido desde python.org dentro de `.tools/python`, y pip desde bootstrap.pypa.io. La primera descarga falló por la restricción de red del sandbox; la descarga con escalación fue aprobada y completó la instalación local. Se instalaron las dependencias de requirements desde PyPI. No se modificó PATH ni la configuración de Python del sistema.
- También se instalaron pypdf y PyMuPDF en ese entorno local para consultar el PDF v3 y renderizarlo. Esas herramientas de revisión no son dependencias del programa entregado.
- La primera comprobación del modelo detectó que un Set Pyomo no admite un diccionario como inicializador de conjunto escalar. Se corrigió usando listas de identificadores. No se cambió la formulación matemática ni un benchmark para hacer pasar las pruebas.

## Comandos de la ejecución final

```powershell
.\.tools\python\python.exe -X utf8 simulacion.py --all --out results --html-data docs/data.js
.\.tools\python\python.exe -X utf8 -m pytest -q
.\.tools\python\python.exe -X utf8 simulacion.py --reports-only
.\.tools\python\python.exe -X utf8 simulacion.py --package
```

La ejecución final del barrido comenzó a las 11:35:18 UTC (12:35:18 de Madrid). Versiones reales: Python 3.12.10, Pyomo 6.9.5, HiGHS/highspy 1.12.0, matplotlib 3.10.8 y pytest 9.0.2. Se utilizó Pyomo appsi_highs; no fue necesario recurrir a SciPy.

- 1.512 llamadas al solver, 2.546 fases de optimización (incluido desempate lexicográfico).
- 1.226 resultados óptimos y 286 infactibles, conservados explícitamente sin solución numérica inventada.
- Tiempo de experimentos: 83,892 s; suma de tiempos de construcción/solución: 83,008 s. Los intentos previos oscilaron alrededor de 58–62 s; la revisión de interfaz coincidió con parte de la última ejecución. No se interpretan estas variaciones como cambios del modelo.
- 97.942 comprobaciones de restricciones, dominios y descomposición de objetivos; cero incumplimientos en las soluciones extraídas.
- 40 combinaciones de sensibilidad q/K/regla. En todas se verifican óptimos simultáneos de coste/emisiones por diseño dentro de la tolerancia.
- Salida final de pytest: **155 passed in 5.55s**, cero fallos y cero errores. El hook de sesión registró 5,619 s. El registro reproducible está en `pytest_results.json`; la salida textual se conserva en `pytest_salida.txt`.

No se observaron discrepancias numéricas materiales con las tablas obligatorias del encargo y del v3. Los tests comprueban las cifras con tolerancia absoluta 1e-5. El estado óptimo se exige antes de extraer valores. La tolerancia del solver es 1e-8, la relajación lexicográfica absoluta 1e-7 y el gap relativo solicitado cero. Se conservan las cotas reales de cada fase y se deriva el gap cuando están disponibles.

## Revisión de documentos y web

Se consultó el PDF v3 local, con 22 páginas, especialmente las secciones 4.5–4.7 y conclusiones. No se copió el PDF ni sus datos personales al proyecto público. Se renderizó y revisó la página de la sección 4.7. Las cuatro figuras generadas se renderizaron desde sus PDF y se revisaron sin cortes o superposiciones de etiquetas. Los PNG se exportaron a 300 dpi.

La demo se abrió en Chrome mediante `file://`. Se verificaron PP, HP, corrección (5′), HH, las pestañas de incertidumbre/sensibilidad/conexiones, selección de HP desde el propio gráfico y promedio ponderado de flujos (rotulado como promedio, no un tercer escenario). La consola de Chrome no mostró errores JavaScript ni incidencias. Se revisó la composición de escritorio a 1.280 píxeles y una ventana estrecha; se ajustó la respuesta de los gráficos en una columna.

La comprobación adicional de sintaxis mediante `new Function` en el runtime JavaScript de herramientas no estaba permitida por ese entorno. No se usó como evidencia de validación; la carga y ejecución de la aplicación y su consola sí se comprobaron en Chrome. El proveedor específico de automatización de navegador no estaba disponible; se utilizó la interfaz nativa. Véase `verificacion_web.md`.

## Pendiente y alcance

Los experimentos obligatorios A–F están ejecutados. No se han realizado los opcionales G ni la variante opcional baja=(20,10). No se ha reproducido Tianjin, HGA ni ARIMA; la instancia es ficticia. La revisión web se limita a Chrome local y no es una batería automatizada en varios navegadores. Los textos para integrar el PDF están preparados, pero el PDF original no se modifica. GitHub Pages requiere activación independiente.

## Preparación de la subida autorizada

Tras la autorización expresa del usuario para subir el proyecto, se comprobó que el repositorio remoto estaba vacío y se clonó en un checkout aislado fuera del árbol del repositorio antecesor. Se prepara un commit en `main` con los archivos de entrega, incluyendo el ZIP actualizado. No se incluyen los documentos privados consultados, entornos, cachés ni temporales. El resultado del push se verifica comparando el commit local con la referencia remota.

## Revisión posterior de presentación

La primera entrega se subió y verificó en el commit `f9f3e55`. El encargo posterior sustituye la demo por una exposición científica de diez escenas y pide dejar la revisión local sin push. Se regeneraron los experimentos (45,066 s), se superaron de nuevo 155 pruebas Python y se añadieron 29 pruebas JavaScript. Los contadores y benchmarks numéricos permanecen iguales. La revisión visual offline, los viewports, las capturas y sus límites se documentan en `verificacion_presentacion.md`. El archivo de pytest y sus salidas se actualizan con esta última ejecución; los tiempos anteriores de este registro son históricos.
