# Verificación de la presentación científica

Revisión del 19/12/2026, sobre la base `f9f3e55`. La validación se completó localmente antes de preparar la publicación de esta versión, autorizada posteriormente por el usuario.

## Qué cambió

Se sustituyó la interfaz de pestañas por diez escenas consecutivas con navegación, tiempos orientativos y notas de orador. Se conservaron los resultados del solver y la lógica de dominancia, suma ponderada, restricción épsilon y promedios; esa lógica ahora está en `docs/model-view.js`, con pruebas JavaScript independientes del DOM. El navegador no ejecuta un MILP.

Las únicas modificaciones Python afectan a la exportación de contadores reales de validación, a su actualización con `--reports-only` y al empaquetado del guion. No se modifican formulación, instancias, objetivos, reglas, tolerancias ni benchmarks científicos.

## Reproducibilidad ejecutada

```powershell
.\.tools\python\python.exe simulacion.py --all --out results --html-data docs/data.js
.\.tools\python\python.exe -m pytest -q
.\.tools\python\python.exe simulacion.py --reports-only
.\.tools\node.exe --check docs/model-view.js
.\.tools\node.exe --check docs/app.js
.\.tools\node.exe --test tests/presentation.test.cjs
.\.tools\python\python.exe simulacion.py --package
```

La regeneración del MILP terminó con 1.512 llamadas, 2.546 fases, 1.226 óptimas, 286 infactibles y 97.942 comprobaciones sin incumplimientos. Tiempo de experimentos de esta ejecución: 45,066 s. No es un benchmark de rendimiento. Python 3.12.10, Pyomo 6.9.5, HiGHS/highspy 1.12.0.

Python: **155 pruebas superadas, cero fallos**; salida `155 passed in 4.69s`. JavaScript: **29 pruebas superadas, cero fallos**, con Node.js 22.16.0; última ejecución registrada 0,522 s. Salidas textuales: `pytest_salida.txt` y `javascript_salida.txt`. No se precisan Node, npm ni paquetes JavaScript para abrir la presentación.

## Prueba real en Chrome

Se abrió `docs/index.html` directamente con `file://`. Se activó **Offline en DevTools** y se recargó desde disco; se observaron el contenido, los datos, los gráficos y las recomendaciones iniciales. Los recursos son locales; las referencias y el enlace al repositorio son enlaces opcionales. Se restauró «No throttling» y se cerraron las herramientas al terminar.

Se configuraron y comprobaron viewports CSS **1366×768**, **1920×1080** y **390×844**, primero a DPR 2 y después a DPR 1 para guardar páginas completas sin el límite técnico de 16.384 píxeles de captura. La medición de anchura de contenido coincidió con 1366, 1920 y 390 respectivamente: no se detectó desbordamiento horizontal de la página. Los diagramas anchos tienen desplazamiento horizontal propio en móvil.

Capturas finales completas en `results/presentation/`:

- `portatil_1366.png`: 1366×9098, recorrido completo con viewport 1366×768.
- `proyector_1920.png`: 1920×10796, recorrido completo con viewport 1920×1080.
- `estrecha_390.png`: 390×14388, recorrido completo con viewport 390×844.

Las capturas de página completa pueden situar barras fijas en la posición correspondiente al desplazamiento en el momento de capturar; no equivalen a una única diapositiva de esa altura. La revisión de estados y navegación se realizó también en la ventana nativa, con desplazamiento normal. El tamaño de pantalla completa disponible físicamente fue 1280×720; los tamaños mayores se probaron mediante la emulación de viewport de Chrome, no cambiando la resolución del sistema.

Se revisaron las diez escenas en las capturas: jerarquía, literatura, etapas, objetivos, restricciones, método del artículo, ejemplo y cierre. Se corrigieron rutas conceptuales que visualmente pasaban por un hub sin conectarse, la identificación de conjuntos en pantallas estrechas y la tipografía de los identificadores de topología. PH y HP tienen etiquetas separadas con líneas de referencia; no se trazan segmentos como frente factible.

## Estados comprobados

| Comprobación | Resultado observado / prueba |
|---|---|
| Carga y restablecimiento | PP, publicada, ψ=2, ≥ demanda, escenario bajo, λ=5, ε=435, ambas recomendaciones PP; 780/435 |
| Escenario alto | Operación de la vista cambia a 660; coste esperado permanece en 780 e infraestructura común |
| Explorar HP | Coste 945, emisiones 430; las recomendaciones continúan PP con λ=5 y ε=435 |
| λ=8 / λ=10 | PP/HH empatadas con J=4260 / HH con J=5080 |
| ε=430 publicada | HP; al corregir con ψ=2, HH |
| HP después de corregir | Se conserva «HP · infactible», se explica un enlace frente a dos exigidos y no se dibujan flujos inventados |
| ε=409 | Estado infactible, sin coste ni emisiones inventadas |
| ψ=1,2,3 | Pruebas JavaScript y Python: 9/9, 9/5 y 9/4, publicada/corregida |
| Concepto (5) | Pruebas de lógica: ψ=3 con un enlace cumple publicada y no corregida; tres cumplen ambas; estado independiente del ejemplo |
| Estrés con demanda exacta | RP=705, EEV y VSS «No finito», EVPI=100; no se crea una barra de valor cero |
| Pantalla completa | Entrada real: botón «Salir de pantalla completa», viewport físico 1280×720; Esc devuelve al modo normal |
| Notas y formulación | Notas aparecen y vuelven a ocultarse; panel (28)–(31) se abre y muestra índices y operadores renderizados, sin LaTeX crudo |
| Consola | Sin errores JavaScript visibles; indicador «No issues» |

Las pruebas JavaScript comprueban además tolerancias, ausencia de mutación al cambiar escenario, sensibilidad por pares frente a malla ejecutada, datos nulos y recursos locales. El código de navegación excluye entradas, selectores y contenido editable de sus atajos; se revisó el recorrido con selector y teclado, sin avance automático.

## Fuentes, PDF y límites

No se encontró el archivo con nombre exacto `Proyecto_Final_Optimizacion_en_Redes_FINAL.pdf` en Descargas o la carpeta del proyecto. Se utilizaron las especificaciones del nuevo encargo y el informe v3 previamente accesible para contrastar notación, bibliografía y procedencia de las cifras del artículo (tablas 2 y 3 originales para S30 e IGD+). No se descargó un PDF sustituto ni se alteró el informe.

No se detectaron discrepancias numéricas entre los datos propios verificados y las expectativas del encargo. Esta revisión no valida página a página el PDF final no disponible ni requiere cambiarlo por motivos visuales. Se distinguen cifras publicadas, cálculos propios sobre ellas y resultados del MILP propio. No se reproduce Tianjin, ARIMA ni HGA.

La prueba visual se limita a Chrome local y su emulación de tamaños; no se realizó una batería en varios navegadores ni se publicó GitHub Pages. El guion establece diez minutos orientativos; no se ha cronometrado una exposición real de los dos ponentes.

## Revisión: notas separadas (19 de diciembre de 2026)

Las diez notas de orador se trasladaron a el material local de exposici?n, junto al guion. Se retiraron los diez bloques del HTML, el botón «Notas», su manejador JavaScript y sus estilos. La formulación y los detalles científicos de consulta permanecen en la presentación.

Se superaron de nuevo las 29 pruebas JavaScript, con cero fallos (521,8648 ms), y la comprobación de sintaxis de `docs/app.js`. Tras recargar el archivo local en Chrome se comprobó la ausencia del botón y las notas, así como la carga del ejemplo PP con coste 780, emisiones 435 y ambas recomendaciones iniciales PP. No se modificaron el modelo ni los resultados numéricos.

Las capturas y la fila «Notas y formulación» anteriores documentan la revisión original, previa a esta separación; el HTML actual ya no incluye notas de orador.

## Revisión: barra inferior con «Siguiente» (19 de diciembre de 2026)

La barra inferior contiene únicamente el botón «Siguiente», alineado a la derecha. Se retiraron «Anterior», el contador, el tiempo y el título de la escena, junto con sus referencias JavaScript y estilos. El selector superior y los atajos de teclado conservan la navegación entre escenas.

Se comprobó la sintaxis de `docs/app.js` y la carga real desde disco en Chrome. La inspección visual y de accesibilidad mostró solo «Siguiente» en el pie; al pulsarlo, el selector pasó de «01 · Diseñar la red» a «02 · Tres líneas de literatura». El guion conserva los tiempos de exposición por separado.
