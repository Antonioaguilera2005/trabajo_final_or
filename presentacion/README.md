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

El guion supone 10 minutos. Reparto provisional: Antonio, secciones 1 a 5; Pablo, 6 a 11.

Tipografías: Barlow y STIX Two Math, ambas con licencia SIL Open Font License.
