# Guion de exposición · versión de Pablo revisada

Duración prevista: **9 min 35 s**, con 25 s de margen hasta diez minutos. Antonio: secciones 1–6, 4 min 40 s. Pablo: secciones 7–12, 4 min 55 s. Habla una persona cada vez.

Se mantiene la narrativa de Pablo. El bloque de modelo pasa de 75 a 95 s y se añaden 50 s de restricciones; se recuperan 70 s de otras secciones. El guion del presentador es `presentacion/js/guion.js`, del que se ha exportado este documento.

Antes de exponer: ejecutar `presentacion/iniciar.bat`, pulsar P y usar «Restablecer controles». Se parte de λ=5, ε=435 y PP. Con R se entra y sale de la reserva; las flechas cambian de sección. T inicia el cronómetro y F11 activa pantalla completa. El guion y el cronómetro permanecen en la ventana del presentador; `presentacion/entrega/presentacion.html` permite ver las diapositivas sin guion ni servidor.

| Sección | Tiempo | Persona |
|---|---|---|
| 1. La pregunta | 0:00–0:30 | Antonio |
| 2. El problema | 0:30–1:05 | Antonio |
| 3. Literatura | 1:05–1:40 | Antonio |
| 4. Modelo y funciones objetivo | 1:40–3:15 | Antonio |
| 5. Restricciones | 3:15–4:05 | Antonio |
| 6. Tianjin | 4:05–4:40 | Antonio |
| 7. Instancia propia | 4:40–5:25 | Pablo |
| 8. Coste y emisiones | 5:25–6:25 | Pablo |
| 9. El mínimo de feeders | 6:25–7:15 | Pablo |
| 10. Valor de los escenarios | 7:15–8:15 | Pablo |
| 11. Sobreenvío | 8:15–9:05 | Pablo |
| 12. Conclusiones | 9:05–9:35 | Pablo |

## Qué decir y qué tocar

### 1. La pregunta · Antonio · 0:00–0:30

Las indicaciones entre corchetes son acciones del orador.

Buenos días. Somos Antonio y Pablo.

Imaginad que tenéis que decidir hoy dónde construir terminales de tren para los próximos años, y no sabéis cuántos contenedores van a llegar. [Señala los nodos vacíos] Cada hueco es una terminal que se podría abrir.

Ese es el problema del artículo que hemos elegido, de Irawan y otros autores, publicado en 2024.

### 2. El problema · Antonio · 0:30–1:05

Las indicaciones entre corchetes son acciones del orador.

Un puerto seco es una terminal de interior: recibe contenedores en camión y los manda al puerto en tren.

[Recorre la red de izquierda a derecha] A la izquierda, las ciudades. Los feeders recogen la carga de alrededor. Los hubs juntan la de varios feeders. Y todo acaba en un único puerto.

[Señala el arco naranja largo] También se puede ir directo en camión, con otros costes y emisiones.

Así que no buscamos solo una ruta. Decidimos la red entera: qué abrir, cómo conectarlo y por dónde enviar.

### 3. Literatura · Antonio · 1:05–1:40

Las indicaciones entre corchetes son acciones del orador.

El modelo junta tres líneas que ya existían.

[Recorre las tres líneas] Localización de hubs, puertos secos e incertidumbre: dónde consolidar, cómo combinar carretera y tren, y cómo decidir antes de conocer la demanda.

[Señala el nodo de 2024] La aportación de Irawan es ponerlo todo en un mismo modelo. No inventa las piezas, las combina.

Y el tema sigue vivo: en 2025 y 2026 se ha aplicado un enfoque parecido a la red española.

### 4. Modelo y funciones objetivo · Antonio · 1:40–3:15

Las indicaciones entre corchetes son acciones del orador.

Es programación lineal entera mixta: lineal porque no hay productos entre variables, solo coeficientes conocidos; mixta porque combina aperturas binarias y flujos continuos.

[Señala las etapas y pulsa «Demanda alta»] La infraestructura se decide antes de conocer la demanda y vale para todos los escenarios. Después cambian los flujos. [Vuelve a baja]

[Señala el coste] Minimizamos aperturas y enlaces más transporte, manipulación y penalizaciones de actividad.

[Señala las emisiones] Minimizamos emisiones fijas de instalaciones y emisiones del transporte; las holguras no tienen emisiones propias.

La parte fija se cuenta una vez y la operación se pondera con las probabilidades. Los dos objetivos comparten restricciones, pero pueden entrar en conflicto.

Fijadas las binarias, cada escenario es un programa lineal. La combinación de aperturas y conexiones introduce la dificultad combinatoria.

### 5. Restricciones · Antonio · 3:15–4:05

Las indicaciones entre corchetes son acciones del orador.

Las restricciones convierten esas funciones en una red que pueda funcionar. [Señala arriba a la izquierda] Un feeder abierto tiene una salida y solo se conecta a un hub abierto.

[Arriba a la derecha] Hay que atender la demanda y conservar el flujo: todo lo que entra en una terminal sale.

[Abajo a la izquierda] La capacidad limita los contenedores. Si la apertura o el enlace valen cero, el flujo también vale cero.

[Abajo a la derecha] Si falta actividad respecto al mínimo, U cubre ese déficit; no es demanda sin servir. Se penaliza y, en cada escenario, la penalización no puede superar una fracción del coste fijo.

Así, las ecuaciones conectan la infraestructura común con la operación de cada escenario. Luego veremos dos consecuencias concretas.

### 6. Tianjin · Antonio · 4:05–4:40

Las indicaciones entre corchetes son acciones del orador.

Los autores lo aplican al puerto de Tianjin, en China, con 86 ciudades candidatas.

[Señala la red y el porcentaje] El diseño con 30 escenarios abre 22 feeders y 6 hubs. En la evaluación simulada cuesta un 0,82 % menos que el determinista: unos 64 millones de unidades monetarias.

Estas cifras son del artículo, nosotros no las hemos reproducido. Lo que hicimos fue poner a prueba sus ecuaciones, y eso os lo cuenta Pablo.

### 7. Instancia propia · Pablo · 4:40–5:25

Las indicaciones entre corchetes son acciones del orador.

Para entender bien un modelo, lo mejor es probarlo en un caso que puedas resolver entero.

[Señala la red] Dos ciudades, dos feeders, un hub y un puerto, con datos ficticios. Cada rectángulo es un contenedor.

[Señala la tabla] Cada feeder tiene tres opciones: cerrado, al puerto o al hub. Tres por tres, nueve redes. Las resolvimos todas con Python.

[Pulsa 00 y vuelve a PP] Todo por carretera cuesta 900. Abriendo los dos feeders y yendo en tren al puerto, 780, y además emite mucho menos. A esta red la llamamos PP, y es la más barata.

### 8. Coste y emisiones · Pablo · 5:25–6:25

Las indicaciones entre corchetes son acciones del orador.

La más barata no es la más limpia. [Señala los tres puntos] PP es la barata. HH, la que pasa por el hub, es la que menos emite. HP queda en medio. Ninguna de las tres mejora a otra en todo.

Partimos de λ = 5 y ε = 435, como en el informe. [Sube λ hasta 8 y después a 10] Poner precio a las emisiones elige PP por debajo de 8, empata PP y HH en 8, y elige HH por encima. HP no sale nunca.

La otra es poner un límite. [Baja ε hasta 430] Si no se puede emitir más de 430, ahora sí, la mejor es HP.

Son los mismos datos y las mismas redes. Solo con cambiar la forma de preguntar, cambia la respuesta.

### 9. El mínimo de feeders · Pablo · 6:25–7:15

Las indicaciones entre corchetes son acciones del orador.

Y aquí viene lo primero que encontramos. El artículo dice que cada hub abierto necesita un mínimo de feeders. En nuestro caso, dos.

[Señala la red] HP solo tiene uno conectado. No debería valer.

[Señala la ecuación publicada] Pero en su ecuación el mínimo multiplica al número de enlaces. Dos por uno, dos, mayor que uno: se cumple. Con un solo feeder basta siempre.

[Pulsa «Corregida»] Si lo ponemos al otro lado, sí cuenta. Quedan cinco redes de nueve, y HP desaparece.

No sabemos qué ecuación usaron en su código, así que no decimos que sus resultados estén mal.

### 10. Valor de los escenarios · Pablo · 7:15–8:15

Las indicaciones entre corchetes son acciones del orador.

Segunda prueba: ¿hace falta trabajar con escenarios o basta con la demanda media?

[Señala la red] Hacemos que la demanda baja sea muy baja. Con la media, el modelo abre los dos feeders.

Pero cuando llega poca carga, D2 se queda a medias: 11 contenedores, y su mínimo es 25.

[Pulsa «Con escenarios»] Con los dos escenarios a la vista, el modelo abre solo uno. Si la demanda es alta, pierde 80. Si es baja, gana 90.

[Señala la columna «Esperado»] En promedio ahorra 5. Eso es lo que vale tener en cuenta la incertidumbre.

### 11. Sobreenvío · Pablo · 8:15–9:05

Las indicaciones entre corchetes son acciones del orador.

Y lo más curioso. El artículo también limita cuánta penalización se puede pagar. Si apretamos ese límite, pasa esto.

[Señala los rectángulos huecos] La ciudad tiene 20 contenedores y la solución óptima envía 23. Tres no existen.

¿Por qué? Porque la ecuación dice enviar «al menos» la demanda, y al modelo le sirve rellenar la terminal para no pasarse del límite.

[Pulsa «Enviar justo la demanda»] Si exigimos igualdad, ya no hay trampa. Pero entonces ninguna red con puertos secos cumple, y lo óptimo es no abrir nada.

### 12. Conclusiones · Pablo · 9:05–9:35

Las indicaciones entre corchetes son acciones del orador.

Nos quedamos con una idea: la mejor red depende de cómo escribas las ecuaciones.

Un mínimo mal escrito, un «mayor o igual» o usar la demanda media cambian lo que el modelo te dice que construyas.

Nuestro caso es pequeño y ficticio, pero justo por eso se puede comprobar todo. Muchas gracias. [Espera las preguntas. R abre la reserva]

## Reserva para preguntas

### estrategia

Si preguntan por la formulación o por el coste fijo.

F¹ reúne aperturas y enlaces, y se paga una vez. La (3) obliga a que cada feeder abierto tenga una única salida. La (4) impide conectarse a un hub cerrado.

La (5) es la que discutimos: con ψ entero y positivo equivale a pedir un solo enlace.

### operacion

Si preguntan por los flujos, los mínimos o el límite de penalización.

U es el hueco que le falta a la terminal para llegar a su mínimo. No es demanda sin servir: toda la carga llega al puerto.

La (18) se exige en cada escenario, no en promedio. Junto con el «≥» de la (10), es lo que provoca los contenedores inventados.

Con PP pasa lo mismo: le faltan 29, el límite es 24 y tendría que enviar 5 de más.

### sensibilidad

Si preguntan qué pasa al cambiar los datos.

Con más demanda alta, HH ahorra más emisiones y el precio de equilibrio baja: de 12 a 6,3 con K = 110.

Con un hub más caro, sube: de 6 a 10 con q = 0,5.

La fórmula es λ* = (K + M) / (0,5 M − 20), donde M = 70 + 40q es la demanda media total.

### hga

Si preguntan por el algoritmo genético.

Cada individuo dice qué terminales abrir. Las conexiones se fijan minimizando coste y los flujos los resuelve CPLEX.

Gana en 18 de 24 comparaciones, pero con población 20 la media favorece a NSGA-II.

Es una heurística: no garantiza el frente exacto de Tianjin.

### conexiones

Si preguntan qué criticamos del algoritmo.

El HGA fija las conexiones por coste. En nuestro caso, con las mismas terminales abiertas, eso nunca daría HH, que es la más limpia.

Cuidado: es un contraejemplo, no una prueba de que falle en Tianjin. El algoritmo también parte de soluciones orientadas a emisiones.

### indicadores

Si preguntan por VSS y EVPI.

En el caso base los dos son cero, porque PP es la mejor en cualquier escenario. Por eso hicimos la variante.

EV = 663 no es un coste real: es lo que creerías que cuesta si la demanda fuera siempre la media. Al evaluarlo de verdad sale 677,5.

El 0,82 % de Tianjin es una diferencia parecida, pero medida por simulación. No es un VSS exacto.

### referencias

Si preguntan por las fuentes. En el informe están todas, con su DOI.

El código, los datos y los resultados están en el repositorio del proyecto.
