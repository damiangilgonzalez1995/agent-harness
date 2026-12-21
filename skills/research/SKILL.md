---
name: research
description: "Researches a question against high-confidence primary sources and captures the findings as a Markdown file in the repo. Use when the person wants to research a topic, gather facts from documentation or an API, or delegate the reading work to a background agent."
tags: ["research", "documentation", "background-agent"]
profiles: [core, ui, full]
origin: damiangil
upstream: "mattpocock/skills (MIT)"
---

Levanta un **agente en segundo plano** para hacer la investigación, así sigues trabajando mientras él lee.

Su trabajo:

1. Investigar la pregunta contra **fuentes primarias** — documentación oficial, código fuente, especificaciones, APIs de primera parte — no un resumen secundario de ellas. Sigue cada afirmación hasta la fuente que la posee.
2. Escribir los hallazgos en un único fichero Markdown, citando la fuente de cada afirmación.
3. Guardarlo donde el repo ya guarde ese tipo de notas; imita la convención existente, y si no hay ninguna, ponlo en un sitio sensato y di dónde.
