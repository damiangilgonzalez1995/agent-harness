# PROTOTIPO DESECHABLE — estudio de skills de diseño (28/11/2026)

Pregunta: ¿qué aporta cada skill/método al diseño de una web, con el MISMO encargo?

## El encargo (igual para todas las variantes)

Landing de **Symplia**, agencia que automatiza operaciones de pymes con IA
(agentes, automatizaciones n8n, paneles a medida). España, tono cercano y serio.

Secciones: 1) portada con nombre + frase corta + CTA «Agenda una llamada»;
2) qué hacemos (3 servicios: Agentes de IA, Automatizaciones, Paneles a medida);
3) cómo trabajamos (4 pasos: diagnóstico, prototipo en 2 semanas, despliegue, acompañamiento);
4) resultados (3 cifras: 1.200 h/año ahorradas de media, 14 días al primer prototipo, 38 clientes);
5) un testimonio; 6) FAQ (3 preguntas); 7) cierre con CTA + pie.

Restricciones comunes:
- UN solo archivo HTML autocontenido en `variantes/<letra>.html`; librerías por CDN permitidas.
- Sin fotos de personas inventadas; imágenes de Unsplash por enlace permitidas para objetos/espacios.
- Texto en español correcto (tildes). Debe verse bien a 1440 y a 390 px.
- Capturas en `capturas/<letra>-1440.png`, `<letra>-1440-scroll.png`, `<letra>-390.png` con Playwright
  (`node ../prototipo-glass-ui/node_modules/playwright` está instalado allí).
- Notas en `notas/<letra>.md`: qué aportó la skill/método, qué hiciste por tu cuenta, tiempo aproximado,
  problemas que encontró la propia skill, y una autocrítica honesta (qué sigue pareciendo «hecho con IA»).
