# Resultados computacionales para el informe

Se ejecutó Python 3.12.10, Pyomo 6.9.5 y HiGHS 1.12.0 mediante appsi_highs. Se implementaron (2)–(8), (10)–(23) y los objetivos (25)–(31), distinguiendo (5)/(5') y demanda ≥/=. Se enumeró toda infraestructura base, resolviendo coste y emisiones por separado, y se contrastó con MILP libre. Se exigió estado optimal, mip_rel_gap=0, tolerancia del solver 1e-08, auditoría independiente absoluta 1e-05 y desempate lexicográfico con relajación 1e-07. Se realizaron 1512 llamadas y 2546 fases; tiempo de experimentos 83.892 s (suma de tiempos de construcción y solución: 83.008 s).

pytest: 155 pruebas superadas, 0 fallos, 0 errores; 5.619 s.

## Caso base

| Diseño | Coste | Emisiones | Fijo |
|---|---:|---:|---:|
| 00 | 900 | 720 | 0 |
| 0P | 860 | 595 | 120 |
| 0H | 1020 | 595 | 230 |
| P0 | 820 | 560 | 120 |
| PP | 780 | 435 | 240 |
| PH | 940 | 435 | 350 |
| H0 | 985 | 555 | 230 |
| HP | 945 | 430 | 350 |
| HH | 980 | 410 | 350 |

La regla publicada permite nueve diseños; la corregida con ψ=2 permite 00, 0P, P0, PP y HH. 0H, H0, PH y HP violan (5'): un FDP conectado no satisface el mínimo de dos. Con ψ=1 hay nueve en ambas; con ψ=3 hay nueve/cuatro. La demanda exacta no cambia los resultados base. No se observa sobreenvío. Los flujos óptimos de cada diseño usan íntegramente el FDP propio abierto; la comparación de coste/emisiones verifica óptimos simultáneos.

## Pareto y decisiones

El frente publicado contiene PP=(780,435), HP=(945,430), HH=(980,410); el corregido, PP y HH. La exactitud depende aquí de la enumeración y de los óptimos simultáneos; no se extiende a redes genéricas. HP requiere λ≥165/5=33 para superar PP y λ≤35/20=1,75 para superar HH: intervalos incompatibles. PP y HH empatan con λ=200/25=8. La enumeración informa el empate aunque el MILP elija un diseño. Épsilon 430 recupera HP en publicada y HH en corregida; épsilon 409 es infactible. Los puntos no se interpolan.

## Programación estocástica y sobreenvío

| Instancia | Demanda | RP | EV | EEV | WS | VSS | EVPI |
|---|---|---:|---:|---:|---:|---:|---:|
| base | inequality | 780 | 780 | 780 | 780 | 0 | 2.27374e-13 |
| base | equality | 780 | 780 | 780 | 780 | 0 | -4.99999e-08 |
| vss_positiva | inequality | 672.5 | 663 | 677.5 | 605 | 5 | 67.5 |
| vss_positiva | equality | 672.5 | 663 | 677.5 | 605 | 5 | 67.5 |
| sobreenvio | inequality | 680 | 663 | 690 | 605 | 10 | 75 |
| sobreenvio | equality | 705 | 663 | no finito (recurso infactible) | 605 | no finito (recurso infactible) | 100 |

Las reglas de hub producen los mismos indicadores. RP optimiza infraestructura común; EV usa demanda media y las mismas penalizaciones; EEV reevalúa la infraestructura EV en escenarios originales; WS adapta también la infraestructura. En la variante γ=0,30 RP=P0, EV=PP único, sin sobreenvío; VSS/EEV=5/677,5≈0,738%. En γ=0,10, PP exige cinco envíos adicionales y P0 tres con desigualdad. Los costes totales de baja son 480 y 380. Con igualdad son infactibles; 455 para PP sería el coste de un plan que viola (18), no un óptimo factible. En igualdad EV sigue siendo PP, pero EEV carece de recurso en baja: JSON null, VSS sin valor finito.

## Sensibilidad

Se recorrieron q∈{0,0,25,0,5,0,75,1}, K∈{60,80,110,160} y ambas reglas. Se mantuvo la factibilidad de todos los escenarios incluso cuando su probabilidad es cero. Se reenumeraron las nueve infraestructuras y resolvieron ambos objetivos, además de MILP libres ponderados en λ=0,8,20 y el umbral por pares. λ*=(K+M)/(0,5M−20), M=70+40q, compara solo PP–HH. Para K=110 los umbrales son 12; 9,5; 8; 7; 6,285714. Para q=0,5 son 6; 6,8; 8; 10 (K=60,80,110,160). Consultar sensibilidad.csv para factibilidad, Pareto recalculado y decisiones globales verificadas. No se interpola la topología óptima.

## Selección de conexiones

Con todas las instalaciones abiertas, publicada: PH cuesta 940 (435 emisiones), HP 945 (430), HH 980 (410). A demanda media PH/HP empatan a coste 940 y HH cuesta 980. Con corregida solo HH cumple (5'). La selección exclusiva por coste puede eliminar opciones eficientes para estos coeficientes. No se implementó ni evaluó el HGA completo.

## Figuras y límites

Insertar figures/pareto.pdf, figures/redes.pdf, figures/sensibilidad.pdf y figures/valor_estocastico.pdf; también PNG a 300 dpi. Procedencia: elaboración propia a partir de la implementación. Datos ficticios, unidades abstractas; no se reproduce Tianjin ni los resultados empíricos del artículo. No se implementan HGA ni ARIMA; futuras líneas: redes grandes, validación empírica y comparación de heurísticas. La malla de sensibilidad es finita. Auditorías y estados completos están en experimentos.json y restricciones.csv.
