# Texto propuesto para integrar en el PDF v3

## Frase para el resumen

La implementación computacional del MILP verificó el caso reducido y confirmó un valor de la solución estocástica de 5 unidades monetarias en la variante sin sobreenvío.

## Metodología

Se ejecutó Python 3.12.10, Pyomo 6.9.5 y HiGHS 1.12.0 mediante appsi_highs. Se implementaron (2)–(8), (10)–(23) y los objetivos (25)–(31), distinguiendo (5)/(5') y demanda ≥/=. Se enumeró toda infraestructura base, resolviendo coste y emisiones por separado, y se contrastó con MILP libre. Se exigió estado optimal, mip_rel_gap=0, tolerancia del solver 1e-08, auditoría independiente absoluta 1e-05 y desempate lexicográfico con relajación 1e-07. Se realizaron 1512 llamadas y 2546 fases; tiempo de experimentos 45.066 s (suma de tiempos de construcción y solución: 44.626 s). El programa reproducible se entrega como simulacion.py con data/base.json y requirements.txt. pytest: 155 pruebas superadas, 0 fallos, 0 errores; 4.751 s.

## Comparación (orden: RP, EEV, WS, VSS, EVPI)

| Resultado analítico / v3 | Resultado computacional | Comparación |
|---|---|---|
| base, equality: 780, 780, 780, 0, 0 | 780, 780, 780, 0, -4.99999e-08 | Coincide |
| vss_positiva, equality: 672.5, 677.5, 605, 5, 67.5 | 672.5, 677.5, 605, 5, 67.5 | Coincide |
| sobreenvio, inequality: 680, 690, 605, 10, 75 | 680, 690, 605, 10, 75 | Coincide |
| sobreenvio, equality: 705, no finito (recurso infactible), 605, no finito (recurso infactible), 100 | 705, no finito (recurso infactible), 605, no finito (recurso infactible), 100 | Coincide |

## Conclusiones

Se completó la validación del ejemplo mediante enumeración de infraestructuras y ejecución del MILP libre, con auditoría independiente de sus restricciones. Se confirmó la pérdida de HP al corregir (5), su condición de eficiente no soportado y su recuperación por restricción épsilon. La variante γ=0,30 mostró VSS=5 sin exceso de envío; γ=0,10 puso de manifiesto la interacción entre (10) y (18) y la posible ausencia de recurso al exigir demanda exacta. Quedan para trabajo futuro las redes grandes, la validación empírica y la comparación de heurísticas. No se ha reproducido Tianjin.

## Figura preparada

Ruta: results/figures/pareto.pdf (vectorial; alternativa PNG a 300 dpi). Pie: «Conjuntos de diseños factibles y eficientes bajo (5) publicada y (5') corregida, ψ=2. Diamantes negros: eficientes; círculos grises: dominados. Elaboración propia a partir del MILP ejecutado; datos ficticios».
