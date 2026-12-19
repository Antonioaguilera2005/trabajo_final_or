# Guion de exposición · diez minutos

Antonio: escenas 1–4 (0:00–4:00). Pablo: escenas 5–10 (4:00–10:00). Antonio abre preguntas después del cierre; habla una persona cada vez. Si una ecuación genera una pregunta larga, se consulta al terminar para respetar los diez minutos.

Antes de exponer: abrir `docs/index.html` con doble clic, comprobar zoom normal del navegador y pulsar **Restablecer ejemplo** en escena 8. Queda PP, publicada, ψ=2, ≥ demanda, escenario bajo, λ=5, ε=435, q=0,5 y K=110. Volver a escena 1 con el selector. Cerrar todos los detalles. El HTML no contiene notas de orador: se consultan en este documento. «Presentar» o F solicita pantalla completa; Esc sale. Flechas / RePág / AvPág y el selector cambian de escena; la barra inferior solo contiene «Siguiente». No hay avance automático. Las flechas no se interceptan al editar una entrada. Se puede desplazar libremente si una pantalla baja necesita más espacio.

| Escena | Tiempo | Quién | Qué decir y tocar |
|---|---|---|---|
| 1. Diseñar la red | 0:00–0:40 | Antonio | «No elegimos solo una ruta: elegimos terminales, conexiones y flujos». FDP recoge, HDP consolida. Activar Ferrocarril y volver a Todas. El dibujo es conceptual. |
| 2. Tres líneas | 0:40–2:00 | Antonio | Hubs: abrir/asignar. Intermodalidad: costes/emisiones. Incertidumbre: estrategia y operación. Irawan integra esas líneas; no las inventa. Abrir una referencia y cerrar; mencionar España 2025/2026. |
| 3. Dos etapas | 2:00–3:00 | Antonio | «Antes de la demanda fijamos Y, Ŷ y L. Después cambian flujos y déficits». Pulsar Alto: las aperturas permanecen. U no es demanda sin servir. No leer todo el glosario. |
| 4. Objetivos | 3:00–4:00 | Antonio | Activar coste fijo y operación. «Fijo una vez más media ponderada; también emisiones fijas». Hay conflicto, dominancia y varias soluciones eficientes. Ceder la palabra a Pablo. |
| 5. Restricción (5) | 4:00–5:00 | Pablo | Estado conceptual inicial ψ=3, un enlace. Leer 3·1≥1 y 1≥3. Mover a tres enlaces: ambas cumplen. Nuestra corrección cuenta enlaces; no sabemos qué ecuación ejecutó el código privado de los autores. |
| 6. Operación | 5:00–6:20 | Pablo | Recorrer demanda/balance, capacidades, mínimos y presupuesto. Volumen 20: faltan 15 y solo se permiten 12 de penalización. Ajustar volumen a 23. «La desigualdad deja entrar tres unidades que pueden no existir». Todas las ecuaciones quedan en consulta. |
| 7. Paper | 6:20–7:00 | Pablo | ARIMA → escenarios → agrupamiento → CPLEX/HGA. Leer el 0,82 % como diferencia de evaluación simulada, no VSS exacto. No presentar nuestras cuentas como reproducción de Tianjin. Transición al caso pequeño. |
| 8. Instancia propia | 7:00–8:00 | Pablo | Restablecer. PP cuesta 780 y emite 435; ahorra 120 y 285 frente a 00, abre dos feeders y cierra el hub. Alternar baja/alta: cambia carga, no infraestructura ni coste esperado. Volver a baja. Explicar las dos letras. |
| 9. Elegir | 8:00–9:00 | Pablo | PP inicial por λ y ε. Pulsar λ=8 (empate), λ=10 (HH), λ=5/ε=430 (HP) y Corregir (5) (HH por ε). Seleccionar HP no cambia preferencias; al volverse infactible se informa sin inventar flujos. Si se quiere mostrarlo como explorado, seleccionarlo antes de corregir. No abrir sensibilidad en el minuto principal. |
| 10. Cierre | 9:00–10:00 | Pablo | A: VSS cero. B: RP=P0, EV=PP; VSS=5 sin sobreenvío. C: alternar ≥/=; EEV no finito es un estado. «PP es la recomendación inicial; preferencias y restricciones pueden cambiarla. El MILP demuestra por qué». Terminar y abrir preguntas. |

## Para las preguntas

- Formulación completa: detalles en escenas 4, 5 y 6. El glosario de escena 3 explica la notación de Python frente al artículo.
- HP no soportada: λ≥33 frente a PP y λ≤1,75 frente a HH, incompatibles. ε sí la recupera bajo (5) publicada.
- Sensibilidad: escena 9, panel secundario. Deslizadores = fórmula PP–HH; selectores discretos = MILP ya ejecutado. Mantener escenarios incluso cuando su probabilidad es cero.
- Conexiones: misma apertura, PH/HP/HH. La demanda media empata PH/HP a 940; no es una prueba de fallo del HGA completo.
- Definiciones y estrés: escena 10, detalle RP/EV/EEV/WS. Nunca confundir EV=663 con EEV=677,5; nunca representar EEV infactible con valor cero.
- Las cifras grandes de Tianjin proceden del artículo. Las cifras de las nueve redes proceden de `window.NETWORK_DATA`. El navegador no ejecuta Pyomo ni HiGHS.

## Notas de orador (separadas del HTML)

Estas son las diez notas retiradas de la presentación. Se conservan aquí junto al guion; no se cargan desde JavaScript ni se incluyen como contenido oculto en la web.

### Escena 1 · 0:00–0:40 · Diseñar la red

Antonio · 40 s. Presentar la pregunta y distinguir diseño de red de camino mínimo. Activar brevemente «Ferrocarril».

### Escena 2 · 0:40–2:00 · Tres líneas de literatura

Antonio · 80 s. Recorrer las tres líneas. Abrir una referencia, cerrar. Terminar con la integración de 2024 y mencionar una actualización posterior.

### Escena 3 · 2:00–3:00 · Dos etapas

Antonio · 60 s. Cambiar a «Alto». Señalar la infraestructura invariable, las tres binarias y el significado de U.

### Escena 4 · 3:00–4:00 · Objetivos

Antonio · 60 s. Activar un sumando fijo y otro operativo. Cerrar: los objetivos pueden entrar en conflicto. Ceder la palabra a Pablo.

### Escena 5 · 4:00–5:00 · Restricción (5)

Pablo · 60 s. Partir de ψ=3 y un enlace. Leer 3·1≥1 y 1≥3. Conectar tres y mostrar que ambas cumplen.

### Escena 6 · 5:00–6:20 · Operación

Pablo · 80 s. Recorrer las familias. En volumen 20, déficit 15 supera presupuesto 12. Ajustar a 23: ¿de dónde salen las tres unidades? Preparar el experimento de estrés.

### Escena 7 · 6:20–7:00 · Método y resultados del artículo

Pablo · 40 s. Leer el flujo de método y el 0,82 %. Aclarar «evaluación simulada, no VSS exacto». No abrir las tablas del HGA salvo pregunta.

### Escena 8 · 7:00–8:00 · Instancia propia

Pablo · 60 s. Restablecer antes de empezar. Mostrar PP: 780/435, dos feeders y hub cerrado. Cambiar baja/alta y destacar aperturas invariables. Volver a baja.

### Escena 9 · 8:00–9:00 · Pareto y elección

Pablo · 60 s. PP inicial; λ=8 y λ=10; volver a λ=5 y poner ε=430; corregir (5). HP deja de ser factible y ε recomienda HH. No abrir sensibilidad en el minuto principal.

### Escena 10 · 9:00–10:00 · Incertidumbre y cierre

Pablo · 60 s. A: incertidumbre sin cambio de diseño. B: VSS=5 sin exceso. C: alternar ≥/=. Terminar con la frase de cierre y abrir preguntas.
