# CutOrganizer

Herramientas para organizar piezas de corte (láser/CNC) en mesas de acrílico y calcular cuánto material hace falta.

## Contenido

- `Ordenar en mesas de acrilico.jsx`: script para Adobe Illustrator. Acomoda los objetos seleccionados en mesas de 60 x 30 cm (editable) usando la caja contenedora de cada pieza, con rotación de 90°, margen de borde, separación entre piezas y optimización por tiempo. Crea una capa de guías, una capa con las piezas ordenadas y, opcionalmente, una mesa de trabajo por mesa. Al terminar muestra el resumen: cantidad de mesas, m² de acrílico y aprovechamiento.

## Uso

1. Abrí el documento en Illustrator y seleccioná los objetos de corte.
2. Archivo > Scripts > Otra secuencia de comandos y elegí el `.jsx`.
3. Ajustá medidas, margen y separación, y presioná Ordenar.

## Pendiente

- App web para cargar SVG/PDF, detectar las piezas y acomodarlas por su forma real (no por caja contenedora), con exportación a SVG, DXF y PDF.
