# CutOrganizer

Herramientas para organizar piezas de corte (láser/CNC) en placas de acrílico y calcular cuánto material hace falta.

## Contenido

- `index.html`: app web (un solo archivo, se abre con doble clic en el navegador).
  - Lee **SVG** y **PDF** (también `.ai` guardado con compatibilidad PDF). EPS no se puede leer en el navegador: guardalo como SVG o PDF desde Illustrator.
  - Detecta las piezas por contornos (los contornos interiores son agujeros) o por grupos del archivo; se pueden quitar piezas y definir cantidades.
  - Acomoda por la **forma real** de cada pieza (encaja medialunas, círculos y agujeros), con rotaciones de 0/90/180/270° (o cada 45°), margen de borde y separación configurables, y optimización por tiempo.
  - Informa cantidad de placas, m² de acrílico y aprovechamiento real, y avisa si la última placa se puede cortar de un retazo.
  - Exporta **SVG por placa** y **DXF por placa** (en un .zip, capa `CORTE` y capa `MESA` opcional) y un **PDF** con todas las placas.
  - Para leer PDF necesita internet (carga pdf.js 3.11.174 desde cdnjs). El SVG funciona sin conexión.
- `Ordenar en mesas de acrilico.jsx`: script de Adobe Illustrator que hace un acomodo más simple (por caja contenedora) directamente sobre los objetos seleccionados.
- `ejemplos/ejemplo.svg`: archivo de prueba con 42 piezas.

## Notas

- Las unidades se detectan del archivo; si el SVG no indica un tamaño real se asume 1 px = 1 pt (como exporta Illustrator). Se puede cambiar en "Unidades del archivo".
- "Precisión" es el tamaño de celda del acomodo: más chico es más justo pero más lento. La separación mínima garantizada se muestra debajo de los controles.
- El archivo exportado a láser debe llevar solo la capa de corte: dejá apagada la opción "incluir el contorno de la placa".
