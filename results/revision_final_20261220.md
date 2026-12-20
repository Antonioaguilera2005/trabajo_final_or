# Revisión de la entrega y de la exposición

Revisión del 20 de diciembre de 2026 frente al enunciado facilitado por el grupo. El informe revisado es `Proyecto_Final_Optimizacion_en_Redes_Entrega.pdf`: 21 páginas, de las que 19 son contenido y dos bibliografía. Se ha cambiado el nombre de entrega sin alterar los bytes del archivo recibido.

## Correspondencia con el enunciado

| Requisito | Evidencia en el PDF | Valoración |
|---|---|---|
| Introducción: contexto, motivación, objetivos y estructura | Sección 1, página 1 | Cubierto; diferencia diseño de red y camino mínimo. |
| Literatura: antecedentes, referencias actuales y contribución | Sección 2, páginas 2-3, tabla 1 | Cubierto; incluye trabajos de 2025 y 2026 y distingue sus enfoques. |
| Conjuntos, parámetros, variables y significado operativo | Secciones 3.1-3.3, tablas 2-4, páginas 3-5 | Cubierto; explicita la no anticipatividad y el significado de las holguras. |
| Funciones objetivo exactas e interpretación | Secciones 3.4 y 3.7, expresiones (1), (9), (24)-(31), páginas 5 y 8-9 | Cubierto; coste fijo una vez, operación ponderada por escenarios y emisiones separadas. |
| Cada restricción y su interpretación práctica | Secciones 3.5-3.6, expresiones (2)-(8) y (10)-(23), páginas 5-8 | Cubierto; separa la ecuación publicada (5) y la corrección propia (5'). |
| Tipo de problema, dificultad y extensiones | Secciones 3.8-3.9, páginas 9-10 | Cubierto; MILP lineal, estocástico de dos etapas y biobjetivo, complejidad combinatoria y extensiones. |
| Resultados, figuras, discusión y límites | Sección 4, páginas 10-18 | Cubierto; distingue Tianjin, cálculos sobre cifras publicadas e instancia ficticia propia. |
| Conclusiones y trabajo futuro | Sección 5, página 19 | Cubierto; incluye utilidad, límites de la aplicación y ampliaciones. |
| Bibliografía homogénea APA | Sección 6, páginas 20-21 | Formato homogéneo con autores, año, título, publicación y DOI. |
| PDF, mínimo de seis páginas y primera página con nombres y NP | PDF de 21 páginas y portada en página 1 | Cubierto. |
| Código separado si hay implementación | `simulacion.py`, `requirements.txt`, datos y `entrega_codigo.zip` | Disponible; el PDF se entrega como archivo separado del ZIP. |

El apartado 3, señalado como prioritario por el profesor, está desarrollado de forma sustancial. La redacción es más natural y mantiene las expresiones, las interpretaciones y las advertencias matemáticas. Se inspeccionaron visualmente las 21 páginas renderizadas, incluidas las páginas de objetivos, restricciones, resultados y bibliografía; no se observaron recortes u otros defectos de maquetación.

## Consistencia con la presentación de Pablo

- Los nueve pares coste/emisiones de la tabla 12 coinciden con `presentacion/js/datos.js`. PP: 780/435; HP: 945/430; HH: 980/410.
- Con la ecuación publicada son factibles nueve topologías; con la corregida y ψ=2, cinco. HP es eficiente con la publicada y queda excluida al corregir.
- Se conserva el empate PP/HH en λ=8 y el caso de ε=430 que recupera HP con la regla publicada.
- La variante con γ=0,30 conserva RP=672,5, EEV=677,5 y VSS=5. El estrés con γ=0,10 distingue sobreenvío y falta de recurso con demanda exacta.
- La presentación parte de λ=5 y ε=435, tal como indica el informe.
- El 0,82 % de Tianjin se explica como diferencia de evaluación simulada, sin atribuirlo a una reproducción propia ni identificarlo con un VSS exacto.

## Presentación

La presentación tiene doce secciones y conserva la narrativa y el diseño de Pablo.

La ampliación explica por qué el problema es lineal entero mixto, la infraestructura común entre escenarios, los componentes de cada objetivo y la dificultad combinatoria. La nueva pantalla muestra ocho expresiones agrupadas en apertura/conexión, demanda/conservación, capacidad/activación y mínimos/presupuesto. Las expresiones completas se conservan en la reserva.

## Validación realizada

- 155 pruebas Python superadas en 5,00 segundos; no se modificó la formulación ni los resultados del solver.
- Sintaxis de los scripts JavaScript y compilación de los archivos Python modificados comprobadas.
- 22 comprobaciones funcionales de navegador: doce secciones, fórmulas renderizadas, navegación, valores iniciales, PP/HH en λ=8, HH en λ=10, HP con ε=430, cinco redes al corregir y solución 00 con demanda exacta en el estrés.
- HTML de entrega regenerado y abierto con `file://` en Chrome. El generador comprueba que contiene únicamente las diapositivas y sus interacciones, sin recursos externos.
- Revisión visual a 1600x900 de las diapositivas ampliadas, sin errores de composición observados.
- Resultados estructurados de las comprobaciones en `verificacion_presentacion_pablo.json`. El ZIP se regenera para incluir también `presentacion/` y se comprueba contra los archivos actuales.

SHA-256 del PDF de entrega: `A991BF0FF1C403F1A8E55810439D912283A700E495D81CE7EC6CC7D81433C791`.
