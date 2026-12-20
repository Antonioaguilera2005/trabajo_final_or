# Puertos secos bajo demanda incierta: presentación

Presentación del proyecto final de Optimización en Redes. El informe y el código están en
[trabajo_final_or](https://github.com/Antonioaguilera2005/trabajo_final_or).

## Verla

- **Abrir directamente:** descarga `entrega/presentacion.html` y ábrelo con doble clic. No necesita internet ni instalar nada.
- **Con servidor local:** descarga el repositorio completo
  (Code → Download ZIP), descomprímelo y haz doble clic en `iniciar.bat`, en esta carpeta. Hace falta Windows, Python 3 y Chrome.

GitHub enseña el código de los `.html`, no la página: hay que descargarlos.

## Teclas

| Tecla | Qué hace |
|---|---|
| ← → , AvPág / RePág | Cambia de sección |
| R | Entra en las secciones de reserva y vuelve |
| F11 | Pantalla completa |

## Cambiar algo

- `js/textos.js`: lo que se ve en pantalla.
- `python herramientas/generar_entrega.py`: vuelve a crear `entrega/presentacion.html` después de editar.
- `python herramientas/extraer_datos.py`: vuelve a leer `results/experimentos.json` del trabajo.

La presentación recorre doce secciones y contiene un bloque dedicado a las funciones objetivo y a las restricciones.

El modelo se presenta como un programa lineal entero mixto (MILP), estocástico de dos etapas y biobjetivo. Después de sus variables y funciones objetivo hay una sección con cuatro familias de restricciones: apertura/conexión, demanda/conservación, capacidad/activación y mínimos/presupuesto. Las expresiones completas siguen en la reserva.

Los valores iniciales coinciden con el informe: λ = 5, ε = 435 y PP recomendada. Los controles recuerdan los cambios realizados durante una sesión.

`iniciar.bat` reconoce el Python portátil situado en `../.tools/python/` en este ordenador; en otros equipos utiliza Python 3 instalado. El entorno portátil no se incluye en Git ni en el ZIP.

Tipografías: Barlow y STIX Two Math, ambas con licencia SIL Open Font License.
