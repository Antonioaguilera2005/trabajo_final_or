# Puertos secos bajo demanda incierta: presentación

Presentación del proyecto final de Optimización en Redes. El informe y el código están en
[trabajo_final_or](https://github.com/Antonioaguilera2005/trabajo_final_or).

## Verla

- **Solo verla:** descarga `entrega/presentacion.html` y ábrelo con doble clic. No necesita internet ni instalar nada.
- **Con el modo presentador** (guion, cronómetro y controles): descarga el repositorio completo
  (Code → Download ZIP), descomprímelo y haz doble clic en `iniciar.bat`, en esta carpeta. Hace falta Windows, Python 3 y Chrome.

GitHub enseña el código de los `.html`, no la página: hay que descargarlos.

## Teclas

| Tecla | Qué hace |
|---|---|
| P o N | Abre el presentador. Después, P va y vuelve entre las dos ventanas |
| ← → , AvPág / RePág | Cambia de sección |
| R | Entra en las secciones de reserva y vuelve |
| T | Pone en marcha el cronómetro |
| F11 | Pantalla completa |

Al exponer, usad Win+P → Extender. Con Duplicar se vería el guion.

## Cambiar algo

- `js/textos.js`: lo que se ve en pantalla.
- `js/guion.js`: lo que se dice, quién lo dice y cuánto dura cada sección.
- `python herramientas/generar_entrega.py`: vuelve a crear `entrega/presentacion.html` después de editar.
- `python herramientas/extraer_datos.py`: vuelve a leer `results/experimentos.json` del trabajo.

El guion suma **9 min 35 s**, con 25 s de margen hasta diez minutos. Antonio presenta las secciones 1 a 6 (4 min 40 s) y Pablo, 7 a 12 (4 min 55 s). Se han destinado 70 s adicionales a los objetivos y a las restricciones, recortando ese tiempo de otras secciones. El reparto conserva la narrativa y el diseño de Pablo.

El modelo se presenta como un programa lineal entero mixto (MILP), estocástico de dos etapas y biobjetivo. Después de sus variables y funciones objetivo hay una sección con cuatro familias de restricciones: apertura/conexión, demanda/conservación, capacidad/activación y mínimos/presupuesto. Las expresiones completas siguen en la reserva.

Los valores iniciales coinciden con el informe: λ = 5, ε = 435 y PP recomendada. Antes de ensayar, pulsa «Restablecer controles» en el presentador; las ventanas recuerdan los cambios realizados durante una sesión. El guion completo también está exportado en `../GUION_PRESENTACION.md`.

`iniciar.bat` reconoce el Python portátil situado en `../.tools/python/` en este ordenador; en otros equipos utiliza Python 3 instalado. El entorno portátil no se incluye en Git ni en el ZIP.

Tipografías: Barlow y STIX Two Math, ambas con licencia SIL Open Font License.
