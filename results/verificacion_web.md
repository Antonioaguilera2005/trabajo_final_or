# Verificación de la demo local

Registro histórico del laboratorio anterior. La verificación de la presentación actual de diez escenas está en `verificacion_presentacion.md`.

Revisión realizada en Chrome el 19/12/2026, abriendo directamente `docs/index.html` con `file://`. No se inició un servidor ni se publicó la web.

- Vista inicial: (5) publicada, ψ=2, ≥ demanda, PP. Coste 780, emisiones 435, fijo 240 y operación esperada 540.
- Selector de topología HP: coste 945, emisiones 430; ε=430 obtiene HP y λ=8 informa el empate PP/HH.
- Cambio a (5′), ψ=2: aparece «HP es infactible. 1 FDP conectado; (5′) exige 2»; se muestran cinco diseños factibles y HP desaparece del gráfico.
- HH: coste 980 y emisiones 410; actualización del grafo y de los flujos.
- Selección de HP desde el punto del gráfico: se actualizan selector y red; penalización/límite en baja 10/35. Vista promedio de HP: operación esperada 595 y penalización promedio 5/35, identificada explícitamente como promedio ponderado.
- Pestaña de incertidumbre: se observan RP=672,5, EV=663, EEV=677,5, WS=605, VSS=5 y EVPI=67,5 para γ=0,30.
- Demanda exacta en estrés: RP=705, EEV y VSS sin valor finito, mensaje de recurso infactible y EVPI=100.
- Sensibilidad: comparación analítica y decisiones de la malla visibles; q=0,5 y K=110 muestran λ*=8.
- Conexiones: PH/HP/HH muestran costes estocásticos 940/945/980 y costes de demanda media 940/940/980.
- Consola de Chrome abierta tras recorrer las pestañas: vacía, sin errores JavaScript visibles; indicador «No Issues». No se ejecutó código en la consola.
- Se corrigió el tamaño del SVG del logotipo y se mejoró el punto de ruptura para mostrar gráficos legibles en una columna en ventanas estrechas. Los puntos SVG del gráfico ofrecen nombres y roles de botón, además del selector de topología accesible con teclado.

El proveedor de automatización específica de navegador informó «browser access host is unavailable». La revisión se realizó mediante la interfaz nativa de Chrome. No se realizó una batería automática en varios navegadores ni se inspeccionó una publicación remota. La consistencia entre `data.js`, JSON y CSV se comprueba en pytest. No se necesitó un backend.
