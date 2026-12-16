# Marco europeo adyacente al AI Act para un producto de software con agentes LLM

**Fecha de corte de la investigación:** 2026-11-21.
**Alcance:** todo lo que no es el AI Act (Reglamento (UE) 2024/1689) y cómo se solapa con él. El AI Act en sí lo cubre el informe hermano.
**Aviso:** esto es una investigación documental, no asesoramiento jurídico. Varias conclusiones dependen de hechos de cada caso (si hay monetización, quién decide los fines del tratamiento, tamaño de la empresa, sector del cliente).

## Cómo leer este informe

Cada afirmación lleva una marca de verificación:

| Marca | Significado |
|---|---|
| **[P]** | Verificado en esta sesión leyendo la fuente primaria (texto del DOUE, BOE, EDPB, AEPD, Comisión, Consejo, TJUE). |
| **[S]** | Solo consta en fuente secundaria (despachos, blogs, prensa) o en el extracto que devuelve un buscador de un documento primario que no llegué a abrir. |
| **[N]** | No verificado en esta sesión. Procede de conocimiento previo o es una inferencia mía; se dice expresamente. |

Nota de método sobre EUR-Lex: `eur-lex.europa.eu` bloquea el acceso automatizado (devuelve una página vacía tras un reto anti-bot). Los textos legales se leyeron en su versión oficial en español a través del repositorio de la Oficina de Publicaciones (`http://publications.europa.eu/resource/celex/<CELEX>`), que sirve el mismo documento del DOUE. Los enlaces que doy son los ELI oficiales, que resuelven a EUR-Lex.

Los tres papeles que se analizan en todo el informe:

- **(a) Autor**: quien publica una plantilla o herramienta open source (repositorio en GitHub, paquete en npm o PyPI) sin venderla.
- **(b) Constructor**: quien usa la plantilla para construir un producto y lo vende (licencia, SaaS, proyecto a medida).
- **(c) Operador**: quien despliega el producto y lo pone a disposición de sus usuarios finales. Con frecuencia (b) y (c) son la misma empresa.

---

## 1. Resumen ejecutivo

1. **La norma que más obliga en el día a día no es el AI Act sino el RGPD**, y recae casi entera sobre (c), el operador, como responsable del tratamiento, y sobre (b) cuando presta el servicio como encargado. El autor (a) no es ni responsable ni encargado por el hecho de publicar código: el RGPD solo «alienta» a los productores de software (considerando 78) **[P]**. Lo que la plantilla puede aportar es que el operador pueda cumplir: plazos de conservación configurables, borrado por usuario y por tenant en memoria, trazas y vectores, registro de encargados y de transferencias.
2. **El Cyber Resilience Act no alcanza a un proyecto open source no monetizado publicado por una persona física.** La guía de la Comisión publicada en el DOUE el 17-11-2026 lo dice con un ejemplo que es prácticamente este caso: un desarrollador individual que publica una biblioteca en un repositorio de paquetes, con enlace de donaciones, «no tiene ninguna obligación» **[P]**. Si quien publica es una persona jurídica que da soporte sostenido a software destinado a uso comercial, pasa a ser «administrador de comunidad de programas informáticos de código abierto» (steward), con obligaciones ligeras y sin multas **[P]**. Si se monetiza, es fabricante con todas las obligaciones.
3. **El CRA sí alcanza a (b) cuando entrega software que se ejecuta del lado del cliente** (CLI, aplicación instalable, imagen que el cliente despliega), y no a un SaaS al que solo se accede por navegador **[P]**. Fechas: notificación de vulnerabilidades explotadas e incidentes graves desde el 11-9-2026 (ya en vigor), resto desde el 11-12-2027 **[P]**. El fabricante responde de la diligencia debida sobre los componentes open source que integra (art. 13.5) **[P]**: la carga se desplaza del autor al integrador.
4. **La nueva Directiva de productos defectuosos trata el software, incluido el SaaS y los sistemas de IA, como producto con responsabilidad objetiva**, para productos introducidos en el mercado después del 9-12-2026 **[P]**. Excluye el software libre desarrollado o suministrado fuera de una actividad comercial (art. 2.2) y, si un fabricante lo integra en su producto, responde el fabricante y no el autor (considerando 15) **[P]**. Las presunciones de defecto se activan, entre otras cosas, si el demandado no exhibe las pruebas pertinentes o si incumple requisitos obligatorios de seguridad (art. 10.2) **[P]**: el registro y la trazabilidad dejan de ser solo buena práctica y pasan a ser defensa procesal.
5. **La Directiva de responsabilidad en materia de IA está retirada.** La retirada se publicó en el DOUE el 6-10-2025 **[S]**. No hay propuesta sustituta localizada.
6. **El Digital Omnibus que reforma el RGPD no es Derecho vigente.** Propuesta de la Comisión de 19-11-2025 (COM(2025) 837); el Consejo fijó su mandato el 21-10-2026 (doc. 14756/26); el Parlamento sigue en «Awaiting committee decision» y no hay diálogo tripartito **[P]**. No se debe diseñar contando con sus rebajas. La parte de IA del Omnibus sí es ley: Reglamento (UE) 2026/1744, publicado el 24-7-2026 **[P]**.
7. **Las transferencias a proveedores de EE. UU. siguen apoyándose en el Data Privacy Framework, que está vigente pero en su momento más frágil.** El 31-7-2026 el CEPD pidió por carta a la Comisión que evalúe si la sentencia *Trump v. Slaughter* del Tribunal Supremo de EE. UU. (29-6-2026) afecta a la decisión de adecuación **[P]**. El recurso Latombe (C-703/25 P) sigue pendiente **[S]**. Conviene tener siempre cláusulas contractuales tipo como respaldo.
8. **NIS2 y DORA llegan al proveedor de software sobre todo por contrato**, a través de la obligación de sus clientes de asegurar la cadena de suministro (NIS2 art. 21.2.d; DORA art. 30) **[P]**. NIS2 obliga directamente a (b)/(c) si es proveedor de computación en nube (SaaS incluido) o de servicios gestionados y es mediana empresa o mayor **[P]**.
9. **España llega tarde y con el Parlamento disuelto.** Cortes disueltas por Real Decreto 806/2026 (BOE 6-10-2026), elecciones el 29-11-2026 **[P]**. NIS2 sigue sin transponer y la Comisión llevó a España ante el TJUE el 8-7-2026 **[P]**. El proyecto de Ley Orgánica de buen uso y gobernanza de la IA caducó con la disolución **[S]**. No consta ningún paso público para transponer la Directiva de productos defectuosos **[S]**.
10. **Para RAG, la excepción de minería de textos y datos (art. 4 de la Directiva 2019/790) exige acceso lícito y respetar la reserva de derechos legible por máquina** **[P]**. El Abogado General Szpunar (C-250/25, 3-11-2026) propone que el entrenamiento cabe en principio en la excepción, pero que un chatbot que recupera artículos en tiempo real y reproduce su expresión de forma reconocible puede infringir **[P]**. No es vinculante y falta la sentencia.

---

## 2. Tabla: norma, estado, fechas y a quién aplica

Leyenda de las tres últimas columnas: **Sí** = obligación legal directa; **Cond.** = solo si se cumple la condición indicada; **Contr.** = no hay obligación legal directa pero llega por contrato con el cliente; **No** = fuera de ámbito.

| Norma | Estado a 2026-11-21 | Fechas clave | (a) Autor OSS | (b) Constructor que vende | (c) Operador |
|---|---|---|---|---|---|
| RGPD (2016/679) | Vigente. Reforma (Digital Omnibus) en tramitación, sin trílogo **[P]** | Aplicable desde 25-5-2018 | No, salvo datos que trate el propio proyecto (telemetría, web, lista de correo) | Sí como encargado (art. 28) si opera el servicio; Sí como responsable de sus propios fines | **Sí**, responsable del tratamiento |
| Data Privacy Framework (Decisión 2023/1795) | Vigente; bajo revisión política y recurso C-703/25 P pendiente **[P]/[S]** | 10-7-2023 | No | Sí si subcontrata en EE. UU. | Sí si exporta datos |
| Cyber Resilience Act (2024/2847) | Vigente; aplicación escalonada **[P]** | Cap. IV: 11-6-2026. Art. 14: 11-9-2026. Resto: 11-12-2027 | **No** si es persona física sin monetizar. **Cond.** steward si es persona jurídica con soporte sostenido | **Sí** si entrega software ejecutable al cliente; **No** si es SaaS puro por navegador | No (es usuario), salvo modificación sustancial y comercialización |
| Directiva productos defectuosos (2024/2853) | Vigente; transposición hasta 9-12-2026; España sin pasos públicos **[P]/[S]** | Productos introducidos en el mercado después del 9-12-2026 | **No** fuera de actividad comercial (art. 2.2) | **Sí**, fabricante (también en SaaS) | Cond.: si modifica sustancialmente, importa o presta servicio conexo |
| Directiva responsabilidad IA (propuesta) | Retirada **[S]** | Retirada publicada 6-10-2025 | — | — | — |
| NIS2 (2022/2555) | Vigente; España sin transponer, demandada ante TJUE **[P]** | Transposición 17-10-2024; aplicación 18-10-2024 | No | Cond.: nube/servicios gestionados y mediana o mayor. Si no, Contr. | Cond.: sector de anexos I/II y tamaño |
| DORA (2022/2554) | Vigente **[P]** | Aplicable desde 17-1-2025 | No | Contr. si el cliente es entidad financiera (art. 30) | Sí si es entidad financiera |
| Data Act (2023/2854) | Vigente **[P]** | 12-9-2025; art. 3.1: 12-9-2026; sin costes de cambio: 12-1-2027 | No | Cond.: si ofrece un «servicio de tratamiento de datos» (IaaS/PaaS/SaaS) | Cond.: ídem; además es cliente con derecho a cambiar |
| Data Governance Act (2022/868) | Vigente; propuesta su absorción en el Data Act **[P]** | 24-9-2023 | No | No, salvo intermediación de datos | No, salvo intermediación de datos |
| DSA (2022/2065) | Vigente **[P]** | 17-2-2024 | No | Cond.: si es prestador intermediario | Cond.: si aloja y difunde contenido de usuarios |
| Directiva 2019/790, arts. 3-4 | Vigente; transpuesta en España (RDL 24/2021, art. 67) **[P]** | Transposición 7-6-2021 | No (no realiza actos de reproducción) | Sí si indexa o entrena | **Sí** si indexa contenido de terceros |
| Accesibilidad (2019/882) | Vigente; España: Ley 11/2023 **[P]** | Aplicable desde 28-6-2025; transitorio hasta 28-6-2030 | No | Contr. | Cond.: servicio del art. 2.2 a consumidores y no microempresa |
| Convenio Marco CoE sobre IA (STCE 225) | **No en vigor**; 2 ratificaciones localizadas (UE y Bosnia y Herzegovina) **[S]** | Abierto a firma 5-9-2024; UE lo aprobó por Decisión 2026/1080 **[P]** | No (obliga a Estados) | No directamente | No directamente |
| ENS (RD 311/2022) | Vigente **[P]** | En vigor 5-5-2022 | No | Cond.: si provee al sector público | Cond.: sector público o su proveedor |

---

## 3. RGPD aplicado a sistemas con LLM

Texto: Reglamento (UE) 2016/679, <http://data.europa.eu/eli/reg/2016/679/oj>.

### 3.1 Quién es qué

- **(c) Operador = responsable del tratamiento**: decide fines y medios (art. 4.7). Le corresponden base jurídica, información, derechos, registro, seguridad, EIPD y transferencias **[N: lectura estándar del texto; artículos citados abajo verificados en su literalidad solo donde se indica]**.
- **(b) Constructor**: encargado (art. 28) cuando aloja u opera el servicio para el cliente; responsable cuando reutiliza datos para fines propios (mejorar el producto, analítica, entrenamiento). Si entrega software que el cliente instala y nunca accede a los datos, no es ni lo uno ni lo otro, aunque el contrato le exigirá garantías.
- **(a) Autor**: fuera del RGPD respecto de los despliegues ajenos. El considerando 78 dice que «ha de alentarse a los productores de los productos, servicios y aplicaciones a que tengan en cuenta el derecho a la protección de datos» y a que se aseguren de que responsables y encargados «están en condiciones de cumplir» **[P]**. Es un considerando, no una obligación. Sí es responsable de los datos que trate el propio proyecto: telemetría del CLI, analítica de la web de documentación, direcciones de correo de contribuyentes.
- **Proveedor del modelo (API de LLM)**: normalmente subencargado del operador; hace falta contrato de encargo y autorización de subencargados (art. 28.2 y 28.4) **[N]**.

### 3.2 Obligaciones concretas y su traducción a una plantilla

| Obligación | Artículo | Qué significa en un backend con agentes |
|---|---|---|
| Base jurídica | Art. 6; categorías especiales art. 9 | El operador debe elegirla por finalidad. El interés legítimo exige la prueba de tres pasos (interés, necesidad, ponderación), según el Dictamen 28/2024 del CEPD **[P]**. Los prompts de usuario pueden contener datos de salud u otras categorías especiales sin que el operador lo busque. |
| Minimización | Art. 5.1.c | No registrar el prompt y la respuesta completos en trazas por defecto si no hace falta; redacción de datos personales antes de enviar a observabilidad. |
| Limitación de la conservación | Art. 5.1.e | Plazo definido y aplicado para: historial de conversación en SQL, memoria a largo plazo del agente, trazas (Langfuse/Opik/LangSmith), audio de STT/TTS, feedback, embeddings y documentos indexados. La AEPD recomienda expresamente «plazos de retención estrictos» y control de la memoria a corto y largo plazo en IA agéntica **[P]**. |
| Acceso y supresión | Arts. 15 y 17 | Hay que poder localizar y borrar los datos de una persona en todos los almacenes, incluidos el vector store y las trazas del proveedor de observabilidad. Las excepciones del art. 17.3 (obligación legal, defensa de reclamaciones) permiten conservar lo necesario, no todo. |
| Decisiones automatizadas | Art. 22 | Si el agente toma decisiones con efectos jurídicos o similares sin intervención humana, aplica la prohibición con sus excepciones y salvaguardas. Jurisprudencia de referencia: C-634/21 *SCHUFA* y C-203/22 *Dun & Bradstreet* **[N: no reabiertas en esta sesión]**. |
| Protección de datos desde el diseño y por defecto | Art. 25 | Obliga al responsable, no al autor de la plantilla. El mandato del Consejo sobre el Omnibus lo extendería también a los encargados **[S]**. |
| Encargados | Art. 28 | Contrato con cada proveedor (LLM, observabilidad, STT/TTS, vector DB, hosting) y lista de subencargados. |
| Registro de actividades | Art. 30 | Exención para menos de 250 empleados que **no** aplica si el tratamiento «no sea ocasional» o incluye categorías especiales (art. 30.5) **[P]**. Un servicio de chat en producción no es ocasional: en la práctica hay que llevar el registro. |
| Seguridad | Art. 32 | Aislamiento por tenant en RAG y memoria, cifrado, control de acceso, gestión de secretos; la inyección de prompts es un riesgo de confidencialidad. |
| Brechas | Arts. 33-34 | Notificación a la autoridad en 72 horas. El Omnibus propone 96 horas y umbral de «alto riesgo», pero no está en vigor **[P: mandato del Consejo, doc. 14756/26]**. |
| EIPD | Art. 35 | Probable cuando hay uso innovador de tecnología, gran escala, categorías especiales o evaluación sistemática. El CEPD sometió a consulta una plantilla de EIPD (abril-junio de 2026) **[P: listado de consultas del CEPD]**. |
| Transferencias | Arts. 44-49 | Véase 3.5. |

### 3.3 El choque entre retención de logs y derechos

No hay conflicto irresoluble, pero hay que resolverlo por diseño:

- La obligación de registro del AI Act para sistemas de alto riesgo (conservación mínima de registros) y la limitación de la conservación del RGPD apuntan en sentidos opuestos **[N: los artículos y plazos concretos del AI Act corresponden al informe hermano]**. La salida es separar registros: un log técnico mínimo y, a ser posible, seudonimizado, con plazo propio y justificado, distinto del historial de conversación completo.
- Para una reclamación de responsabilidad civil conviene conservar pruebas (véase la sección 5), lo que encaja en el art. 17.3.e del RGPD (formulación, ejercicio o defensa de reclamaciones), pero solo para lo necesario y con plazo.
- La AEPD propone, para sistemas agénticos, gestión de memoria con búsqueda, borrado, limitación de tratamiento y trazabilidad de accesos, compartimentación de la memoria por tratamiento y una política de «no log» selectiva a nivel de componente **[P]**.

### 3.4 Directrices y dictámenes de las autoridades

| Documento | Fecha y estado | Qué aporta | Verif. |
|---|---|---|---|
| CEPD, Dictamen 28/2024 sobre modelos de IA | Adoptado 17-12-2024 | Un modelo entrenado con datos personales no es anónimo por defecto: hay que demostrar que la extracción y la obtención por consultas son insignificantes. Prueba de tres pasos para el interés legítimo en desarrollo y despliegue. Efectos de un entrenamiento ilícito sobre el despliegue posterior. | **[P]** <https://www.edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf> |
| CEPD, Directrices 02/2026 sobre anonimización | Adoptadas 7/8-7-2026; consulta pública hasta 30-10-2026; **no definitivas** | Tres criterios: no singularización, no vinculación, no inferencia. | **[P]** <https://www.edpb.europa.eu/news/edpb-sheds-light-on-anonymisation-and-web-scraping-for-generative-ai-and-adopts-final-version_en> |
| CEPD, Directrices 03/2026 sobre web scraping para IA generativa | Versión 1.0 de 7-7-2026; consulta hasta 30-10-2026; **no definitivas** | El RGPD aplica al scraping con datos personales; «no hay exención general» del art. 9; limitado a entidades privadas y a entrenamiento. | **[P]** <https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_2020603_webscraping_v1_en_0.pdf> |
| CEPD, Directrices 1/2026 (investigación científica) y 04/2026 (multas) | En consulta en 2026 | Contexto. | **[P]** <https://www.edpb.europa.eu/our-work-tools/general-guidance/guidelines-recommendations-best-practices_en> |
| Directrices conjuntas CEPD-Comisión sobre la relación AI Act-RGPD | **No publicadas** a la fecha de corte; figuran en el programa de trabajo 2026-2027 del CEPD | Será el documento de referencia para el solapamiento. | **[S]** para el estado; programa en <https://www.edpb.europa.eu/system/files/2026-02/edpb_work-programme_2026-2027_en.pdf> |
| CEPD-SEPD, Dictamen conjunto 2/2026 sobre el Digital Omnibus | Febrero de 2026 | Apoya una excepción limitada para tratamiento incidental de categorías especiales en IA, sin extenderla a datos recogidos en prompts durante el despliegue. | **[S]** (extracto de buscador) <https://www.edpb.europa.eu/system/files/documents/2026-02/edpb_edps_jointopinion_202602_digitalomnibus_en.pdf> |
| AEPD, «Inteligencia artificial agéntica desde la perspectiva de protección de datos» | Nota de prensa 18-2-2026; el PDF indica V1.2 de febrero de 2026; 76 páginas | Memoria, retención, registro de actividades, transferencias, trazabilidad, amenazas y medidas para responsables y encargados. Es la guía más directamente aplicable a este recetario. | **[P]** <https://www.aepd.es/guias/orientaciones-ia-agentica.pdf> |
| AEPD, «Resumen básico de obligaciones y recomendaciones» sobre IA generativa | Enero de 2026 | Evaluar metadatos, logs y uso para entrenamiento antes de contratar. | **[S]** (existencia del PDF comprobada; contenido vía buscador) <https://www.aepd.es/guias/sumario-recomendaciones-iag-aepd.pdf> |
| AEPD, «Exactitud, idoneidad y calidad de los datos en tratamientos con IA» | 21-7-2026 | Nota técnica de calidad de datos. | **[P]** listado de guías <https://www.aepd.es/guias-y-herramientas/guias> |
| AEPD, «Asistentes y agentes de IA: que la IA actúe por ti, no sin ti» (decálogo) | 27-10-2026 | Permisos mínimos, aprobación final humana, historial de acciones, forma de detener al agente, borrado de memoria. | **[P]** listado; contenido **[S]** |
| AEPD, «Adecuación al RGPD de tratamientos que incorporan IA» (2020) y «Requisitos para auditorías de tratamientos que incluyan IA» (2021) | Siguen publicadas | Marco general. | **[S]** (URL responde; fechas de conocimiento previo) <https://www.aepd.es/guias/adecuacion-rgpd-ia.pdf> |
| CNIL, recomendaciones para el desarrollo de sistemas de IA (fichas 0 a 13, incluida la 8 bis de interés legítimo) | Página de síntesis fechada 5-1-2026 | Cubren **solo la fase de desarrollo**, «no la de despliegue». Incluyen conservación, anotación, seguridad y estatus del modelo frente al RGPD. | **[P]** <https://www.cnil.fr/en/ai-system-development-cnils-recommendations-to-comply-gdpr> |
| CNIL, estudio sobre IA agéntica | Julio de 2026 | Señala que las directrices AI Act-RGPD se esperaban para finales de 2026. | **[S]** <https://www.cnil.fr/sites/default/files/2026-07/ia-cianum-cnil.pdf> |

### 3.5 Transferencias internacionales y Data Privacy Framework

- La decisión de adecuación es la Decisión de Ejecución (UE) 2023/1795 de 10-7-2023 **[P: citada en la carta del CEPD]**. Solo cubre a empresas estadounidenses certificadas; hay que comprobar la certificación de cada proveedor.
- El Tribunal General desestimó el recurso de anulación de Latombe el 3-9-2025 (T-553/23). Hay recurso de casación C-703/25 P, interpuesto el 31-10-2025 (DOUE C/2025/6610, <https://eur-lex.europa.eu/eli/C/2025/6610/oj>) **[S: datos del extracto del buscador; no abrí el documento]**. No localicé sentencia ni conclusiones del Abogado General: lo trato como pendiente **[N]**.
- El 31-7-2026 la presidenta del CEPD escribió al comisario McGrath: la sentencia *Trump v. Slaughter* (29-6-2026) anula *Humphrey's Executor* y, con ello, la protección frente al cese de los comisarios de la FTC, en la que se apoya la decisión de adecuación (apartados 58-60). El CEPD pide a la Comisión que «evalúe detenidamente» si afecta al funcionamiento de la decisión **[P]** <https://www.edpb.europa.eu/system/files/2026-08/edpb_letter_20260731_us_supremecourt_judgment_trump_v_slaughter_en.pdf>.
- No localicé respuesta formal de la Comisión **[N]**. La situación de falta de quórum del PCLOB y la intención anunciada de una nueva impugnación solo constan en fuentes secundarias **[S]**.
- **Consecuencia práctica**: el DPF vale hoy, pero la plantilla debería tratar la región y el proveedor del modelo como configuración, documentar cláusulas contractuales tipo como respaldo y facilitar el uso de regiones de la UE.

### 3.6 Digital Omnibus: cambios propuestos al RGPD y estado

Estado **[P]**:

- Propuesta COM(2025) 837 de 19-11-2025, procedimiento 2025/0360(COD), «Digital Omnibus (Omnibus VII)». Ficha del Parlamento: <https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360(COD)>. Fase: **«Awaiting committee decision»**. Comisiones competentes conjuntas ITRE (Salla) y LIBE (Kaljurand).
- Consejo: mandato de negociación acordado por el Coreper el 21-10-2026, documento 14756/26 de 22-10-2026: <https://data.consilium.europa.eu/doc/document/ST-14756-2026-INIT/en/pdf>. Nota de prensa: <https://www.consilium.europa.eu/en/press/press-releases/2026/10/21/digital-rulebook-council-agrees-position-to-simplify-data-protection-privacy-and-cyber-reporting-rules/> (la nota devolvió 403; su contenido me consta por el extracto del buscador **[S]**).
- No hay trílogo: empieza cuando el Parlamento adopte su posición.

Contenido del mandato del Consejo frente a la propuesta:

| Punto | Mandato del Consejo | Verif. |
|---|---|---|
| Notificación de brechas | Plazo de 96 horas | **[P]** |
| IA e interés legítimo | Nuevo art. «88 bis» (sustituye al 88c de la Comisión): el tratamiento para desarrollar y operar IA «may be carried out» sobre interés legítimo | **[P]** |
| Normas de datos | Deroga el Reglamento 2022/868 (DGA) y lo integra en el Data Act | **[P]** |
| Definición de dato personal | Mantiene la actual; nuevo art. 25a sobre seudonimización | **[S]** |
| Art. 22 | Restaura la estructura de derecho a no ser objeto de decisión automatizada | **[S]** |
| Art. 9 e IA | Excepción limitada a tratamiento «incidental» y residual, con supresión sin dilación | **[S]** |
| EIPD | Listas a escala de la UE elaboradas por el CEPD | **[S]** |
| Abuso del derecho de acceso | Denegación solo con «intención abusiva» demostrada; se menciona el envío masivo mediante agentes de IA | **[S]** |
| Cookies | Reescribe el art. 5.3 de la Directiva ePrivacy; elimina las señales de navegador | **[S]** |
| Art. 25 | Se extiende a los encargados | **[S]** |

Fuente secundaria de la comparación: <https://euinternetpolicy.wordpress.com/2026/10/23/the-councils-digital-omnibus-mandate-what-it-would-change-in-the-gdpr/>.

**Aplicación a (a)/(b)/(c) del RGPD en su conjunto**: (a) no, salvo los datos del propio proyecto; (b) sí, como encargado y, para sus fines, como responsable; (c) sí, plenamente.

---

## 4. Cyber Resilience Act (Reglamento (UE) 2024/2847)

Texto: <http://data.europa.eu/eli/reg/2024/2847/oj>. Guía de la Comisión: Comunicación C/2026/6013, DOUE serie C de 17-11-2026, <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:C_202606013> (página de la Comisión: <https://digital-strategy.ec.europa.eu/en/library/commission-publishes-new-guidance-support-timely-cyber-resilience-act-implementation>). La guía no es vinculante: solo el TJUE interpreta con autoridad (apartado 8 de la guía) **[P]**.

### 4.1 A qué aplica

- A los «productos con elementos digitales» **comercializados**, es decir, suministrados en el mercado de la Unión «en el curso de una actividad comercial», ya sea de forma remunerada o gratuita (art. 2.1; art. 3, definiciones de producto, fabricante y comercialización) **[P]**.
- Software que el usuario obtiene y ejecuta en su lado: sí es producto. Software que se ejecuta en remoto y al que solo se accede: «no es, por ese solo motivo, un producto con elementos digitales»; es el caso típico de las aplicaciones web accedidas exclusivamente por navegador (guía, apartado 21, ejemplo 5) **[P]**. El tratamiento remoto entra solo como «tratamiento de datos a distancia» de un producto, cuando lo ha diseñado el fabricante y su ausencia impediría una función (art. 3.2) **[P]**.
- Un SaaS de terceros integrado en un producto (por ejemplo, un chat de soporte de un tercero) no es tratamiento de datos a distancia del fabricante, pero este debe tratarlo como componente en su análisis de riesgos (guía, sección 8, ejemplos de SaaS de terceros) **[P]**.

### 4.2 Fechas **[P]** (art. 71 y art. 69)

- Capítulo IV (organismos notificados): 11-6-2026.
- Art. 14 (notificación de vulnerabilidades aprovechadas activamente e incidentes graves): **11-9-2026**, y se aplica también a productos introducidos en el mercado antes del 11-12-2027 (art. 69.3).
- Resto del Reglamento: **11-12-2027**. Los productos anteriores solo quedan sujetos si sufren una modificación sustancial (art. 69.2).
- La Plataforma Única de Notificación de ENISA está operativa desde el 11-9-2026. Plazos: alerta temprana en 24 horas, notificación en 72 horas, informe final a los 14 días de disponer de medida correctora (vulnerabilidades) o un mes (incidentes graves) **[P]** <https://digital-strategy.ec.europa.eu/en/policies/cra-reporting>.
- Las obligaciones de notificación de los stewards (art. 24.3) aplican desde el 11-12-2027 **[P: misma página de la Comisión]**.

### 4.3 Qué exige al fabricante

- Requisitos esenciales de ciberseguridad del anexo I y evaluación de riesgos (art. 13).
- **SBOM**: «nomenclatura de materiales de los programas informáticos en un formato comúnmente utilizado y legible por máquina, que incluya, como mínimo, las dependencias de máximo nivel» (anexo I, parte II, punto 1). No hay obligación de publicarla; se entrega a la autoridad previa solicitud motivada **[P]**. La Comisión puede fijar formato por acto de ejecución (art. 13.24) **[P]**; no localicé que lo haya adoptado **[N]**.
- Gestión de vulnerabilidades durante un período de soporte de al menos cinco años, salvo vida útil menor (art. 13.8) **[P]**.
- **Diligencia debida al integrar componentes de terceros, «también cuando se integren componentes de programas informáticos libres y de código abierto que no se hayan comercializado»** (art. 13.5) **[P]**.
- Multas de hasta 15 millones de euros o el 2,5 % del volumen de negocio mundial por incumplir el anexo I y los arts. 13 y 14 (art. 64.2) **[P]**.

### 4.4 El régimen del software libre y de código abierto

Lo que dice el Reglamento **[P]**:

- Solo entra el software libre «comercializado», y el suministro no monetizado por su fabricante «no debe considerarse una actividad comercial» (considerando 18).
- Un componente open source destinado a ser integrado por otros fabricantes no se considera comercializado «salvo que el componente sea monetizado por su fabricante original» (considerando 18).
- El Reglamento no se aplica a quienes contribuyen código a productos que no están bajo su responsabilidad (considerando 18).
- Alojar productos en repositorios abiertos o gestores de paquetes «no constituye en sí mismo una comercialización», y los proveedores de esos servicios no son distribuidores salvo que comercialicen ese software (considerando 20).
- Indicios de actividad comercial (considerando 15): cobrar un precio, cobrar soporte más allá de recuperar costes, intención de monetizar mediante una plataforma, exigir datos personales para fines distintos de seguridad, compatibilidad o interoperabilidad, o donaciones que excedan los costes. «La aceptación de donaciones sin la intención de obtener un beneficio no debe considerarse una actividad comercial».
- **Steward** (en la versión española, «administrador de comunidad de programas informáticos de código abierto»): «persona jurídica, distinta de un fabricante», que da soporte sistemático y sostenido al desarrollo de productos concretos de software libre «destinados a actividades comerciales» y garantiza su viabilidad (art. 3.14).
- Obligaciones del steward (art. 24): política de ciberseguridad documentada de forma verificable, que cubra documentación, respuesta y subsanación de vulnerabilidades y fomente la notificación voluntaria; cooperación con las autoridades de vigilancia del mercado; notificación del art. 14.1 en la medida en que participe en el desarrollo, y del art. 14.3 y 14.8 si un incidente grave afecta a la infraestructura que proporciona.
- **Sin multas**: las multas administrativas no se aplican a «cualquier infracción del presente Reglamento por parte de administradores de comunidad de programas informáticos de código abierto» (art. 64.10.b). El steward no puede colocar el marcado CE (considerando 19).

Lo que añade la guía de la Comisión de 17-11-2026 **[P]**:

- Quien comparte código libre en repositorios públicos «generalmente no se considera» que lo introduce en el mercado (apartado 23).
- **El código de muestra o de demostración proporcionado como parte de tutoriales o materiales de formación tampoco se considera introducido en el mercado** (apartado 23). Es el supuesto más cercano a un recetario de plantillas.
- Si quien suministra una versión gratuita («community») es una persona jurídica, queda sujeta a las obligaciones de steward respecto de esa versión; **si es una persona física, la versión gratuita queda fuera del ámbito del CRA** (sección 3.2.1).
- Una persona física que publica software libre y ofrece asistencia técnica para cubrir costes, incluidos «gastos de vida razonables», no lo introduce en el mercado por ese solo hecho (sección 3.2.3).
- Un enlace a una plataforma de donaciones no implica ánimo de lucro, aunque lo recaudado supere los costes; un proyecto sostenido solo con donaciones es «improbable» que se considere introducido en el mercado. Pero si las donaciones son condición de acceso a versiones, binarios o parches, equivalen a un precio (sección 3.2.4, ejemplos 20 a 22).
- **Ejemplo 34**: un desarrollador individual publica una biblioteca en un repositorio público de paquetes, la mantiene y añade un enlace de donaciones; un fabricante la integra. «El desarrollador individual y el repositorio de paquetes no tienen ninguna obligación en virtud del CRA»; el fabricante debe ejercer la diligencia debida del art. 13.5.
- Una misma persona jurídica puede ser steward de un proyecto y fabricante de otro; se evalúa proyecto por proyecto (sección 3.3).
- La Comisión anuncia posible guía adicional sobre la relación entre el CRA y el AI Act y entre el CRA y DORA (apartado 9).

### 4.5 Aplicación a (a)/(b)/(c)

- **(a) Autor**: si es persona física y no monetiza, **fuera de ámbito**, tanto para el CLI del harness como para el recetario. Si el proyecto lo publica una persona jurídica (empresa, asociación, fundación) que le da soporte sostenido y el software está destinado a uso comercial por terceros, es **steward**: política de seguridad documentada, cooperación con autoridades y, desde el 11-12-2027, notificación en lo que le toque; sin multas. Si se monetiza el propio software (versión de pago, soporte con margen, acceso condicionado), es **fabricante**. El CLI distribuido por npm es software que se ejecuta en el lado del usuario, así que sí sería producto si hubiera actividad comercial.
- **(b) Constructor**: fabricante si entrega software que se instala o ejecuta en el entorno del cliente. Si solo ofrece SaaS por navegador, el CRA no le aplica como producto, y la ciberseguridad le llega por NIS2 y por contrato. En ambos casos, quien integra componentes open source asume la diligencia debida sobre ellos.
- **(c) Operador**: usuario, sin obligaciones propias, salvo que modifique sustancialmente y comercialice.

Qué hace bien una plantilla aunque no esté obligada: `SECURITY.md` con canal de reporte y política de divulgación coordinada, SBOM generado en CI, dependencias fijadas, avisos de seguridad publicados. Son exactamente las evidencias que el fabricante que integra necesitará para su diligencia debida.

---

## 5. Directiva (UE) 2024/2853 de responsabilidad por productos defectuosos

Texto: <http://data.europa.eu/eli/dir/2024/2853/oj>.

### 5.1 Lo que dice **[P]**

- **Producto** incluye «los programas informáticos» (art. 4.1). El considerando 13 aclara que lo son «independientemente de su modo de suministro o uso», también si se accede «a través de una red de comunicaciones o tecnologías en la nube» o como «programa informático como servicio», y menciona expresamente «los sistemas de IA». Un desarrollador de software, «incluidos los proveedores de sistemas de IA en el sentido del Reglamento (UE) 2024/1689», debe ser tratado como fabricante.
- **La información no es producto**: la Directiva no se aplica «al contenido de los archivos digitales» ni al «mero código fuente de los programas informáticos» (considerando 13).
- **Exención de open source** (art. 2.2): no se aplica al software libre y de código abierto «que se desarrolle o suministre fuera del contexto de una actividad comercial». El considerando 14 añade que el suministro en repositorios abiertos no es comercialización salvo que se haga en el curso de una actividad comercial, y que sí aplica cuando se suministra a cambio de precio o de datos personales para fines distintos de seguridad, compatibilidad o interoperabilidad.
- **Integración** (considerando 15): si un fabricante integra software libre no comercial como componente de un producto que comercializa, debe poder considerarse responsable a ese fabricante, «pero no así al fabricante de los programas».
- **Daños indemnizables** (art. 6): muerte o lesiones, incluidos daños a la salud psicológica médicamente reconocidos; daños a bienes no usados exclusivamente con fines profesionales; destrucción o corrupción de datos no usados con fines profesionales. Solo reclaman personas físicas (art. 5).
- **Responsables** (art. 8): fabricante del producto; fabricante del componente; importador, representante autorizado y prestador logístico si el fabricante está fuera de la UE; quien modifique sustancialmente el producto fuera del control del fabricante.
- **Control del fabricante y actualizaciones** (art. 11.2): el fabricante no se exonera alegando que el defecto no existía al comercializar si se debe a software, a sus actualizaciones o a la **falta de actualizaciones necesarias para mantener la seguridad**, cuando están bajo su control.
- **Exhibición de pruebas** (art. 9): si el demandante aporta hechos y pruebas suficientes para la verosimilitud, el demandado debe exhibir las pruebas pertinentes de que disponga, con protección de secretos comerciales.
- **Presunciones** (art. 10): se presume el defecto si (a) el demandado no exhibe las pruebas, (b) el producto incumple requisitos obligatorios de seguridad del Derecho de la Unión o nacional destinados a proteger frente al riesgo materializado, o (c) hay mal funcionamiento manifiesto en uso normal. Se presume el nexo causal si el daño es de un tipo compatible con el defecto. Y el juez presume defecto, nexo o ambos cuando el demandante afronta «dificultades excesivas, en particular debido a la complejidad técnica o científica» y demuestra que es probable. Todas son refutables.
- **Fechas**: aplicable a productos introducidos en el mercado o puestos en servicio **después del 9-12-2026** (art. 2.1); transposición a más tardar el 9-12-2026 (art. 22); la Directiva 85/374/CEE queda derogada desde esa fecha pero sigue aplicándose a productos anteriores (art. 21).

### 5.2 Relación con el registro y la trazabilidad

Es el punto que más interesa a una plantilla de backend:

1. Sin registros no se puede cumplir una orden de exhibición, y eso activa la presunción de defecto (art. 10.2.a).
2. Incumplir un requisito obligatorio de seguridad, por ejemplo del AI Act o del CRA, activa la presunción de defecto (art. 10.2.b). El cumplimiento regulatorio pasa a ser también defensa civil.
3. La complejidad técnica de un sistema con LLM es el supuesto para el que está pensado el art. 10.4.
4. Para refutar hace falta poder reconstruir qué versión de modelo, prompt, herramientas y documentos recuperados intervino en una respuesta concreta. Es un argumento a favor de conservar trazas, que hay que equilibrar con la limitación de la conservación del RGPD (sección 3.3).

### 5.3 Estado de la transposición

- A 30-10-2026 solo Hungría y Croacia la habían transpuesto; España figura entre los Estados sin pasos públicos significativos **[S]** (informes de Faegre Drinker, Jones Day y Reed Smith: <https://www.faegredrinker.com/en/insights/publications/2026/6/transposing-the-eus-new-product-liability-directive-a-member-state-progress-report>, <https://www.reedsmith.com/articles/eu-product-liability-directive-where-things-stand-with-member-state-transposition/>).
- No localicé ningún anteproyecto español **[N]**. Con las Cortes disueltas hasta la constitución de las nuevas cámaras (sección 12), la transposición en plazo por ley ordinaria es materialmente inviable; queda la vía del real decreto-ley **[N: inferencia mía]**.
- Mientras no haya transposición, en España sigue rigiendo el régimen vigente de productos defectuosos del texto refundido de consumidores (arts. 128 y siguientes) **[S]**. Una directiva no transpuesta no crea obligaciones directas entre particulares, pero los jueces deben interpretar el Derecho nacional de conformidad con ella **[N: doctrina general del TJUE, no verificada aquí]**.

### 5.4 Retirada de la Directiva de responsabilidad en materia de IA

La Comisión anunció la retirada en su programa de trabajo de 2025 y el aviso de retirada se publicó en el DOUE el 6-10-2025, tras la reunión de la Comisión de 16-7-2025 **[S]** (<https://eapil.org/2025/10/09/european-commission-withdraws-two-proposals-assignments-of-claims-regulation-and-ai-liability-directive/>; <https://www.euronews.com/2025/07/31/eu-commission-confirms-ditching-of-ai-liability-and-patents-proposals>). No abrí el aviso del DOUE **[N]**. Consecuencia: la responsabilidad por culpa por daños causados por IA sigue siendo Derecho nacional (en España, régimen general de responsabilidad extracontractual) **[N]**.

### 5.5 Aplicación a (a)/(b)/(c)

- **(a) Autor**: excluido mientras desarrolle y suministre fuera de una actividad comercial. Además, publicar plantillas se parece más a «mero código fuente» que a un producto.
- **(b) Constructor**: fabricante, con responsabilidad objetiva, también en SaaS y también por los componentes open source que integre. No tiene acción de regreso contra el autor del componente libre no comercial, porque este no es operador económico responsable (considerando 15).
- **(c) Operador**: no es fabricante por desplegar. Lo es si modifica sustancialmente el producto fuera del control del fabricante y lo pone en servicio (art. 8.2), supuesto verosímil cuando el operador ajusta el modelo, reescribe prompts del sistema o añade herramientas de forma que cambia el perfil de riesgo **[N: la calificación como modificación sustancial es interpretación mía]**. Responde además por culpa según el Derecho nacional.

---

## 6. NIS2 (Directiva (UE) 2022/2555) y DORA (Reglamento (UE) 2022/2554)

### 6.1 NIS2

Texto: <http://data.europa.eu/eli/dir/2022/2555/oj>.

- **Ámbito** (art. 2.1): entidades de los tipos de los anexos I o II que sean medianas empresas o mayores. Algunas entran con independencia del tamaño (art. 2.2 y art. 3.1.b) **[P]**.
- **Tipos relevantes para software** **[P]**: en «Infraestructura digital» (anexo I), los **proveedores de servicios de computación en nube**; en «Gestión de servicios de TIC (de empresa a empresa)», los **proveedores de servicios gestionados** y de seguridad gestionados. El considerando 33 enumera IaaS, PaaS, **SaaS** y NaaS como modelos de servicio en nube. La definición de proveedor de servicios gestionados abarca instalación, gestión, explotación o mantenimiento de productos, redes, infraestructuras o aplicaciones de TIC (art. 6).
- **Arrastre por cadena de suministro** (art. 21.2.d): las entidades sujetas deben gestionar «la seguridad de la cadena de suministro, incluidos los aspectos de seguridad relativos a las relaciones entre cada entidad y sus proveedores o prestadores de servicios directos» **[P]**. Esto se traduce en cláusulas, cuestionarios y auditorías al proveedor de software, sea cual sea su tamaño.
- **Fechas**: transposición a más tardar el 17-10-2024; aplicación desde el 18-10-2024 (art. 41) **[P]**.
- **Reformas en curso**: el Digital Omnibus modifica NIS2 para la ventanilla de notificación (el Consejo prefiere un punto de entrada nacional) **[S]**; y el paquete de ciberseguridad de enero de 2026 (revisión del Reglamento de Ciberseguridad y modificaciones puntuales de NIS2, procedimiento 2026/0012(COD)) sigue en tramitación **[S]** <https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1884097>.

**Aplicación**: (a) no. (b) directamente si presta SaaS o servicios gestionados y es mediana o mayor; por contrato en los demás casos. (c) directamente si pertenece a un sector de los anexos y cumple el umbral de tamaño.

### 6.2 DORA

Texto: <http://data.europa.eu/eli/reg/2022/2554/oj>.

- Aplicable desde el **17-1-2025** (art. 64) **[P]**.
- Obliga a las entidades financieras. Un «proveedor tercero de servicios de TIC» es «una empresa que presta servicios de TIC», y estos son «servicios digitales y de datos prestados a través de los sistemas de TIC a uno o varios usuarios internos o externos de forma continua» (art. 3) **[P]**. Un SaaS con agentes vendido a un banco o aseguradora encaja.
- El art. 30 fija «cláusulas contractuales fundamentales» que el contrato debe contener **[P]**: en la práctica, descripción de servicios, ubicación de los datos, niveles de servicio, asistencia en incidentes, derechos de acceso y auditoría, y estrategias de salida **[N: el detalle de la lista no lo transcribí]**.
- El régimen de supervisión directa solo afecta a los proveedores designados como críticos **[N]**.

**Aplicación**: (a) no. (b) por contrato si vende a entidades financieras. (c) directamente si es entidad financiera.

---

## 7. Data Act (Reglamento (UE) 2023/2854) y Data Governance Act (Reglamento (UE) 2022/868)

Textos: <http://data.europa.eu/eli/reg/2023/2854/oj> y <http://data.europa.eu/eli/reg/2022/868/oj>.

- **Fechas del Data Act** (art. 50) **[P]**: aplicable desde el 12-9-2025; la obligación de diseño del art. 3.1 se aplica a productos conectados y servicios relacionados introducidos en el mercado después del 12-9-2026; el capítulo IV (cláusulas abusivas entre empresas) a contratos posteriores al 12-9-2025 y, desde el 12-9-2027, a ciertos contratos anteriores.
- **Datos generados por el uso (capítulo II)**: se refiere a «productos conectados» (bienes que obtienen o generan datos sobre su uso o entorno) y a sus «servicios relacionados» (art. 2) **[P]**. Un backend de chat puro no es producto conectado. Solo aplica si el producto incluye hardware o es el servicio digital sin el cual un producto conectado no funciona.
- **Portabilidad y cambio de proveedor (capítulo VI)**: aplica a los «proveedores de servicios de tratamiento de datos», definidos como servicio digital que da acceso de red bajo demanda a recursos informáticos compartidos, configurables, modulables y elásticos (art. 2.8) **[P]**. El considerando 81 menciona IaaS, PaaS y **SaaS** **[P: la mención; el número de considerando es de conocimiento previo]**. Obligaciones: eliminar obstáculos al cambio (art. 23), cláusulas contractuales de cambio por escrito (art. 25), y **ningún coste por cambio desde el 12-1-2027** (art. 29.1) **[P]**.
- **Régimen específico** (art. 31): las obligaciones más gravosas no se aplican a servicios cuyas características principales se desarrollaron a medida para un cliente y que no se ofrecen a gran escala comercial, ni a versiones de prueba no destinadas a producción **[P]**.
- **Digital Omnibus**: propone eximir de casi todo el capítulo VI a los servicios a medida y a los prestados por pymes y pequeñas empresas de mediana capitalización para contratos anteriores al 12-9-2025, e integrar en el Data Act el DGA, la Directiva de datos abiertos y el Reglamento de libre circulación de datos no personales **[S]** <https://digital-strategy.ec.europa.eu/en/faqs/digital-package>. La derogación del DGA figura en el mandato del Consejo **[P]**.
- **DGA**: regula reutilización de datos del sector público, servicios de intermediación de datos y altruismo de datos; aplicable desde el 24-9-2023 **[P: fecha en el texto]**. Solo afecta a un producto con agentes si actúa como intermediario de datos entre terceros.

**Aplicación**: (a) no. (b) y (c) sí al capítulo VI si ofrecen un SaaS estándar a clientes: deben poder exportar los datos del cliente (conversaciones, documentos indexados, configuración) en formato utilizable y no cobrar por la salida desde el 12-1-2027. Que un SaaS de aplicación con agentes sea «servicio de tratamiento de datos» depende de si encaja en la definición; lo trato como probable pero no cerrado **[N]**.

---

## 8. DSA (Reglamento (UE) 2022/2065)

Texto: <http://data.europa.eu/eli/reg/2022/2065/oj>. Aplicable desde el 17-2-2024 (art. 93) **[P]**.

Relevancia limitada para este caso:

- El DSA regula a los prestadores de servicios intermediarios (mera transmisión, caching, alojamiento) y, con más intensidad, a las plataformas en línea. Un asistente conversacional que genera respuestas para un usuario no encaja de forma evidente en ninguna categoría, y su calificación sigue discutida **[N]**.
- Sí aplica si el producto **aloja y difunde al público contenido aportado por usuarios** (por ejemplo, conversaciones o agentes publicados y compartibles): entonces hay obligaciones de alojamiento (notificación y acción) y, si es plataforma, las de la sección correspondiente. Esa sección no se aplica a microempresas ni pequeñas empresas (art. 19) **[P]**.
- El etiquetado de contenido generado por IA no viene del DSA sino del art. 50 del AI Act (véase la sección 13). El DSA solo entra en juego para plataformas de muy gran tamaño, al evaluar riesgos sistémicos **[N]**.
- GitHub, npm y PyPI son ellos mismos prestadores intermediarios; eso no traslada obligaciones al autor.

**Aplicación**: (a) no. (b) y (c) solo si el producto tiene función de alojamiento o de plataforma.

---

## 9. Derechos de autor: Directiva (UE) 2019/790, artículos 3 y 4

Texto: <http://data.europa.eu/eli/dir/2019/790/oj>.

- **Art. 3**: excepción obligatoria para minería de textos y datos con fines de investigación científica, solo para organismos de investigación e instituciones de patrimonio cultural, sobre obras a las que tengan acceso lícito **[P]**. No sirve a una empresa.
- **Art. 4**: excepción general para reproducciones y extracciones de obras «accesibles de forma legítima» con fines de minería; las copias pueden conservarse «todo el tiempo que sea necesario» para esos fines; y solo aplica si el uso «no esté reservado expresamente por los titulares de derechos de manera adecuada, como medios de lectura mecánica en el caso del contenido puesto a la disposición del público en línea» (art. 4.3) **[P]**.
- **España**: art. 67 del Real Decreto-ley 24/2021, con el mismo esquema: no hace falta autorización para reproducciones con fines de minería de obras accesibles de forma legítima, salvo que los titulares «hayan reservado expresamente el uso de las obras a medios de lectura mecánica u otros medios que resulten adecuados»; la conservación debe respetar la normativa de protección de datos **[P]** <https://www.boe.es/buscar/act.php?id=BOE-A-2021-17910>.
- **Qué es «legible por máquina»**: no hay lista cerrada. La Comisión consultó sobre protocolos de reserva de derechos (diciembre de 2025 a enero de 2026) y prevé publicar una lista de soluciones acordadas; no localicé su publicación **[S]**. El Código de buenas prácticas de IA de uso general compromete a sus firmantes a respetar `robots.txt` **[S]**.

### Implicaciones para RAG e indexado de documentos

- La excepción cubre **reproducciones y extracciones para analizar**. No cubre comunicar al público el contenido ni devolver al usuario fragmentos sustanciales. El paso de indexar puede caber; el paso de mostrar no necesariamente.
- **Conclusiones del Abogado General Szpunar en C-250/25, *Like Company*, de 3-11-2026** **[P]** <https://curia.europa.eu/site/upload/docs/application/pdf/2026-11/cp260155en.pdf>:
  - Propone declarar inadmisibles las preguntas sobre entrenamiento, pero añade «en aras de la exhaustividad» que usar obras para entrenar un LLM está, por regla general, permitido por la excepción de minería de textos y datos.
  - Cuando un chatbot recupera una publicación de prensa, la reutiliza para generar una respuesta y la entrega al usuario (el comunicado lo llama expresamente «Retrieval-Augmented Generation»), el derecho del editor **puede infringirse en ciertas circunstancias**.
  - Dos factores: si se accedió ilícitamente, en particular eludiendo medidas técnicas eficaces como un muro de pago o medidas contra el scraping; y si la respuesta reproduce la forma de expresión de modo reconocible hasta dispensar al usuario de acudir al original. Los meros hechos no están protegidos.
  - El proveedor del chatbot responde cuando esos usos son inherentes a su modelo de negocio o no ha puesto medidas apropiadas para evitarlos de forma creíble y eficaz.
  - **No es vinculante; la sentencia está pendiente.**
- Documentos del propio tenant: si el tenant tiene derechos o licencia sobre lo que sube, no hace falta la excepción; el riesgo se desplaza a las condiciones de uso (el cliente declara tener derechos) y al contrato con el proveedor del modelo.

**Aplicación**: (a) no realiza actos de explotación por publicar una plantilla de RAG; puede incorporar por defecto el respeto de `robots.txt` y de señales de reserva, y el registro del origen de cada documento. (b) y (c) sí: quien rastrea, indexa y sirve respuestas es quien realiza los actos.

---

## 10. Accesibilidad: Directiva (UE) 2019/882

Texto: <http://data.europa.eu/eli/dir/2019/882/oj>. Transposición española: título I (arts. 1 a 31) de la Ley 11/2023, de 8 de mayo, <https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022> **[P]**.

- **Fechas** **[P]**: aplicable a productos introducidos en el mercado y servicios prestados a consumidores con posterioridad al 28-6-2025 (art. 2); periodo transitorio hasta el 28-6-2030 para seguir prestando servicios con productos ya usados lícitamente; los contratos de servicios anteriores al 28-6-2025 pueden continuar hasta su expiración, con un máximo de cinco años (art. 32).
- **Ámbito material** **[P]**: lista cerrada de productos y servicios (art. 2). Para software importa sobre todo «servicios de comercio electrónico», definidos como los prestados a distancia a través de sitios web y servicios para dispositivos móviles, a petición individual de un consumidor, «al objeto de celebrar un contrato con el consumidor» (art. 3). El considerando 43 extiende esas obligaciones «a la venta en línea de cualquier producto o servicio».
- **Exención** **[P]**: «las microempresas que presten servicios estarán exentas» de los requisitos de accesibilidad (art. 4.5; en España, artículo correspondiente del título I de la Ley 11/2023, que reproduce la exención).
- **Consecuencia para un frontend de chat**: no existe una categoría «chatbot». Queda sujeto cuando forma parte de un servicio de la lista prestado a consumidores (banca, comercio electrónico, transporte, comunicaciones electrónicas, libros electrónicos, acceso a medios audiovisuales) o cuando el propio producto se contrata en línea por consumidores. Un chat interno o puramente entre empresas queda fuera de esta Directiva. Que los chatbots de atención al cliente estén cubiertos como parte del servicio lo afirman fuentes secundarias **[S]**.
- **Sector público**: los sitios web y aplicaciones móviles de organismos públicos tienen su propio régimen (Directiva (UE) 2016/2102; en España, Real Decreto 1112/2018) **[N: no verificado en esta sesión]**.

**Aplicación**: (a) no. (b) por contrato: el cliente obligado exigirá conformidad. (c) sí, si presta a consumidores un servicio de la lista y no es microempresa. Una plantilla de frontend React accesible por defecto (teclado, lectores de pantalla, regiones vivas para el texto en streaming, alternativas al audio) ahorra el problema a quien sí está obligado.

---

## 11. Convenio Marco del Consejo de Europa sobre IA (STCE n.º 225)

- Abierto a la firma en Vilna el 5-9-2024. Entra en vigor el primer día del mes siguiente a la expiración de tres meses desde que **cinco signatarios, incluidos al menos tres Estados miembros del Consejo de Europa**, hayan expresado su consentimiento (art. 30.3) **[P]** <https://rm.coe.int/1680afae3c>.
- **UE**: Decisión (UE) 2026/1080 del Consejo, de 21-4-2026 (DOUE 13-5-2026), aprueba el Convenio en nombre de la Unión. El art. 3 dispone que se aplicará en la Unión «exclusivamente» mediante el Reglamento (UE) 2024/1689 y otro acervo pertinente. La Unión tiene competencia externa exclusiva, de modo que los Estados miembros no lo ratifican por separado **[P]** <http://data.europa.eu/eli/dec/2026/1080/oj>.
- **Ratificaciones localizadas**: Unión Europea (15-5-2026) y Bosnia y Herzegovina (28-10-2026); 21 signatarios en total **[S]**: base de tratados del Gobierno neerlandés, <https://treatydatabase.overheid.nl/en/Treaty/Details/013947_p.html>. La Oficina de Tratados del Consejo de Europa devolvió 403 o una página sin datos, así que **no pude contrastarlo con la fuente depositaria** **[N]**.
- **Conclusión**: con dos consentimientos y solo uno de un Estado miembro del Consejo de Europa, el umbral del art. 30.3 no se alcanza; **el Convenio no está en vigor** según los datos disponibles **[S]**.

**Aplicación**: obliga a los Estados parte, no a particulares. Para (a), (b) y (c) no genera obligaciones directas; en la UE su contenido llega a través del AI Act.

---

## 12. España

### 12.1 Contexto político que condiciona todo lo pendiente

- Real Decreto 806/2026, de 5 de octubre, de disolución del Congreso y del Senado y de convocatoria de elecciones para el **29-11-2026** (BOE núm. 248, de 6-10-2026, BOE-A-2026-20742); las nuevas cámaras se constituyen el 23-12-2026 **[P: BOE vía buscador oficial]** <https://www.boe.es/boe/dias/2026/10/06/pdfs/BOE-A-2026-20742.pdf>.
- Las iniciativas legislativas pendientes en el Congreso caducan con la disolución **[S]** (nota de Pérez-Llorca: <https://www.perezllorca.com/wp-content/uploads/2026/10/Tech-Law-Nota-Juridica-Efectos-de-la-disolucion-de-las-Cortes-sobre-la-legislacion-en-el-sector-audiovisual-2.pdf>). La regla es el art. 207 del Reglamento del Congreso **[N: no pude abrir el texto]**.

### 12.2 Estado por materia

| Materia | Estado | Verif. |
|---|---|---|
| Protección de datos | RGPD y Ley Orgánica 3/2018. La AEPD ha publicado en 2026 la guía de IA agéntica, la nota de calidad de datos y el decálogo de asistentes y agentes (sección 3.4). | **[P]** para las guías |
| NIS2 | **Sin transponer.** Anteproyecto de Ley de Coordinación y Gobernanza de la Ciberseguridad aprobado en primera vuelta el 14-1-2025; no llegó a las Cortes como proyecto. Dictamen motivado de la Comisión el 7-5-2025. **Remisión al TJUE el 8-7-2026**, con petición de suma a tanto alzado y multa diaria. | **[P]** dictamen y remisión: <https://digital-strategy.ec.europa.eu/en/policies/nis2-directive-spain>, <https://digital-strategy.ec.europa.eu/en/news/commission-refers-ireland-spain-france-and-netherlands-court-justice-failing-transpose-rules>. **[S]** estado del anteproyecto |
| NIS1 | El Real Decreto-ley 12/2018 sigue siendo la norma nacional aplicable. | **[S]** |
| CRA | Reglamento de aplicación directa. No verifiqué qué autoridad española de vigilancia del mercado ha sido designada. | **[N]** |
| Productos defectuosos | Sin anteproyecto público localizado; plazo 9-12-2026. | **[S]/[N]** |
| IA (designación de autoridades y sanciones) | El Proyecto de Ley Orgánica para el buen uso y la gobernanza de la IA (121/000096, remitido al Congreso tras el Consejo de Ministros de 26-5-2026) **caducó** con la disolución. El AI Act sigue siendo aplicable, pero el régimen sancionador nacional y la designación formal de autoridades quedan sin ley. | **[S]** <https://www.mobileworldlive.com/spanish/las-elecciones-espanolas-del-29-n-dejan-en-el-cajon-las-leyes-de-ia-menores-y-deepfakes/>; expediente: <https://www.congreso.es/public_oficiales/L15/CONG/BOCG/A/BOCG-15-A-97-1.PDF> |
| Accesibilidad | Transpuesta: Ley 11/2023, título I. | **[P]** |
| Derechos de autor | Transpuesta: Real Decreto-ley 24/2021, art. 67. | **[P]** |
| ENS | Véase 12.3. | **[P]** |

### 12.3 Esquema Nacional de Seguridad (Real Decreto 311/2022)

Texto: <https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191> **[P]**.

- Se aplica al sector público y **también** «a los sistemas de información de las entidades del sector privado [...] cuando, de acuerdo con la normativa aplicable y en virtud de una relación contractual, presten servicios o provean soluciones a las entidades del sector público para el ejercicio por estas de sus competencias y potestades administrativas» (art. 2.3).
- Los pliegos de contratación deben contemplar los requisitos de conformidad con el ENS, que puede exigirse mediante declaración o certificación de conformidad y extenderse a la cadena de suministro del contratista.
- Los sistemas preexistentes tuvieron 24 meses para adecuarse (disposición transitoria única); el plazo venció en mayo de 2024.

**Aplicación**: (a) no. (b) y (c) sí cuando el cliente final es una Administración: sin conformidad ENS en la categoría exigida no se puede contratar. Es, en la práctica, la puerta de entrada al sector público español para un producto con agentes.

---

## 13. Mapa de solapamientos con el AI Act

Las referencias a artículos concretos del AI Act son de conocimiento previo y deben contrastarse con el informe hermano; lo marco **[N]** salvo donde lo verifiqué en el Reglamento (UE) 2026/1744.

| Tema | AI Act | Norma adyacente | Cómo se resuelve |
|---|---|---|---|
| Calendario de alto riesgo | Tras el Reglamento (UE) 2026/1744: obligaciones de alto riesgo del anexo III desde el **2-12-2027** y del anexo I desde el **2-8-2028** **[P]** <http://data.europa.eu/eli/reg/2026/1744/oj> | CRA plenamente aplicable el 11-12-2027 **[P]** | Las dos fechas casi coinciden: un mismo calendario de preparación para ciberseguridad y alto riesgo. |
| Ciberseguridad de sistemas de alto riesgo | Art. 15 | CRA art. 12: un producto con elementos digitales que sea sistema de IA de alto riesgo y cumpla los requisitos esenciales del CRA se considera conforme con los requisitos de ciberseguridad del art. 15 del AI Act, en lo que cubra la declaración de conformidad **[P]** | Presunción de conformidad en un sentido. El considerando 51 del CRA pide incluir en la evaluación de riesgos el envenenamiento de datos y los ataques adversarios **[P]**. La Comisión anuncia guía específica CRA-AI Act **[P]**. |
| Registros y trazabilidad | Registro automático y conservación de logs en alto riesgo **[N]** | RGPD art. 5.1.e (limitación de la conservación); Directiva de productos defectuosos arts. 9-10 (exhibición y presunciones) **[P]** | Separar el log técnico mínimo del historial de conversación; plazo propio y justificado para cada uno. Conservar para defensa de reclamaciones cabe en el art. 17.3.e del RGPD. |
| Supervisión humana y decisiones automatizadas | Supervisión humana y derecho a explicación en alto riesgo **[N]** | RGPD art. 22 | No son equivalentes: el art. 22 aplica a cualquier decisión únicamente automatizada con efectos jurídicos o similares, sea o no «alto riesgo». |
| Evaluaciones de impacto | Evaluación de impacto en derechos fundamentales para ciertos responsables del despliegue **[N]** | RGPD art. 35 (EIPD) | Se complementan; conviene un único documento. Es uno de los temas anunciados para las directrices conjuntas CEPD-Comisión, aún sin publicar **[S]**. |
| Transparencia de contenido generado | Art. 50, aplicable desde el 2-8-2026; los proveedores con sistemas ya en el mercado antes de esa fecha tienen hasta el **2-12-2026** para el marcado del art. 50.2 **[P: Reglamento 2026/1744]** | RGPD arts. 13-14 (información); DSA (riesgos sistémicos en plataformas muy grandes) | Avisar de que se habla con una IA no sustituye la información del RGPD sobre el tratamiento. |
| Datos de entrenamiento y sesgo | Gobernanza de datos; tratamiento de categorías especiales para corregir sesgos **[N]** | RGPD art. 9; Dictamen 28/2024; Directrices 03/2026 en consulta **[P]** | «No hay exención general» del art. 9 **[P]**. La excepción propuesta en el Omnibus no está en vigor. |
| Derechos de autor | Obligaciones de los proveedores de modelos de uso general de respetar la reserva de derechos **[N]** | Directiva 2019/790 art. 4.3 **[P]** | El AI Act remite al art. 4.3; las consecuencias civiles siguen en el Derecho de autor. Pendiente C-250/25. |
| Responsabilidad civil | No regula la responsabilidad | Directiva 2024/2853: incumplir requisitos obligatorios de seguridad presume el defecto (art. 10.2.b) **[P]**; Directiva de responsabilidad por IA retirada **[S]** | El incumplimiento del AI Act o del CRA se convierte en ventaja probatoria del perjudicado. |
| Open source | Exenciones propias del AI Act **[N]** | CRA considerandos 18-20 y art. 24; Directiva 2024/2853 art. 2.2 **[P]** | Las tres normas usan el mismo eje: fuera de una actividad comercial no hay obligaciones; la monetización las activa. Los criterios de monetización no son idénticos entre normas. |
| Cadena de suministro | Obligaciones a lo largo de la cadena de valor **[N]** | NIS2 art. 21.2.d; DORA art. 30; ENS art. 2.3 **[P]** | Para un proveedor pequeño, casi todo llega por contrato antes que por ley. |
| Convenio del Consejo de Europa | — | Decisión 2026/1080 art. 3: se aplica en la UE «exclusivamente» a través del AI Act **[P]** | Sin obligaciones adicionales para operadores privados. |
| Ley española de IA | Régimen sancionador y autoridades nacionales | Proyecto de Ley Orgánica caducado **[S]** | Vacío nacional hasta la nueva legislatura. |

---

## 14. Síntesis por papel

### (a) Autor de plantilla o herramienta open source no comercial

- **Obligaciones legales directas: prácticamente ninguna** mientras no haya actividad comercial y, para el CRA, mientras quien publique sea una persona física.
- Excepción real: el RGPD respecto de los datos personales que trate el propio proyecto (telemetría, web, correo).
- Qué cambia el estatus: (1) publicar a través de una **persona jurídica** que da soporte sostenido a software destinado a uso comercial lo convierte en steward del CRA; (2) **monetizar** el software (precio, soporte con margen, acceso condicionado a donación, exigir datos personales) lo convierte en fabricante a efectos del CRA y lo saca de la exención de la Directiva de productos defectuosos.
- Valor que sí puede aportar: que (b) y (c) puedan cumplir. Es lo que justifica incorporar cumplimiento normativo al harness y al recetario aunque el autor no esté obligado.

### (b) Quien construye y vende un producto con la plantilla

- RGPD como encargado y, para fines propios, como responsable.
- CRA como fabricante si entrega software ejecutable al cliente; diligencia debida sobre todo el open source que integra, SBOM, gestión de vulnerabilidades, notificación desde el 11-9-2026.
- Responsabilidad objetiva por producto defectuoso para lo que comercialice después del 9-12-2026, también en SaaS.
- NIS2 directamente si es proveedor de nube o de servicios gestionados y mediana o mayor; DORA, NIS2 y ENS por contrato según el cliente.
- Data Act, capítulo VI, si ofrece un SaaS estándar.
- Derechos de autor si indexa o entrena con contenido de terceros.

### (c) Quien despliega para sus usuarios

- RGPD pleno como responsable: es el centro de gravedad.
- Transferencias internacionales por el uso de APIs de modelos.
- Accesibilidad si presta a consumidores un servicio de la lista y no es microempresa.
- NIS2, DORA o ENS según su sector.
- Derechos de autor por lo que indexe y por lo que sus respuestas reproduzcan.
- Responsabilidad por culpa según Derecho nacional, y objetiva si modifica sustancialmente el producto.

---

## 15. Incertidumbres abiertas

1. **Digital Omnibus (RGPD, ePrivacy, Data Act, NIS2)**: sin posición del Parlamento ni trílogo. No se sabe qué versión de interés legítimo para IA, art. 9, art. 22, brechas y derecho de acceso saldrá, ni cuándo.
2. **Data Privacy Framework**: sin respuesta localizada de la Comisión a la carta del CEPD de 31-7-2026; recurso C-703/25 P pendiente y sin fecha conocida; situación del PCLOB solo en fuentes secundarias.
3. **Directrices conjuntas CEPD-Comisión sobre AI Act y RGPD**: anunciadas para 2026, no publicadas a la fecha de corte. No comprobé la página de noticias del CEPD de los últimos días.
4. **Directrices 02/2026 (anonimización) y 03/2026 (web scraping)**: en consulta hasta el 30-10-2026; la versión final puede cambiar.
5. **C-250/25, *Like Company***: solo hay conclusiones del Abogado General; la sentencia puede apartarse. Afecta de lleno a RAG sobre contenido web.
6. **Lista de protocolos de reserva de derechos legibles por máquina**: no localicé su publicación por la Comisión.
7. **CRA y SaaS**: la guía excluye la aplicación web accedida solo por navegador, pero la frontera con el «tratamiento de datos a distancia» y con clientes locales (CLI, extensiones, agentes que se instalan) es casuística, y la guía no es vinculante.
8. **CRA, steward frente a mero publicador**: cuándo una persona jurídica pequeña «da soporte sistemático y sostenido» a software «destinado a actividades comerciales» no tiene umbral numérico. Para un proyecto personal no hay duda; para una sociedad limitada que publica un harness usado por empresas, sí.
9. **CRA, formato del SBOM y normas armonizadas**: no verifiqué si la Comisión ha adoptado el acto de ejecución del art. 13.24 ni el estado de las normas armonizadas.
10. **Directiva de productos defectuosos en España**: sin transposición a la vista y con el plazo a 18 días de la fecha de corte. Incierto el vehículo normativo y la fecha.
11. **Modificación sustancial por parte del operador** (cambiar modelo, prompts o herramientas): no hay criterio asentado sobre cuándo convierte al operador en fabricante.
12. **Data Act, capítulo VI**: si un SaaS de aplicación con agentes es «servicio de tratamiento de datos» es probable pero no está confirmado por una fuente que haya leído.
13. **DSA y asistentes conversacionales**: calificación como servicio intermediario no resuelta.
14. **NIS2 en España**: sin ley, con demanda ante el TJUE y legislatura nueva. Incierto cuándo y con qué umbrales; no verifiqué si el Reglamento de Ejecución (UE) 2024/2690 se está aplicando de facto a proveedores digitales establecidos en España.
15. **Convenio del Consejo de Europa**: el recuento de ratificaciones procede de una base de datos gubernamental neerlandesa, no de la Oficina de Tratados; puede estar desfasado.
16. **Retirada de la Directiva de responsabilidad por IA**: confirmada solo por fuentes secundarias; no abrí el aviso del DOUE. No consta iniciativa sustituta.
17. **Ley española de IA**: caducada; el régimen sancionador nacional del AI Act depende de la próxima legislatura.
18. **Artículos del AI Act citados en el mapa de solapamientos**: no verificados aquí; prevalece el informe hermano.

---

## 16. Fuentes primarias consultadas en esta sesión

**Diario Oficial de la UE (texto en español, vía Oficina de Publicaciones)**

- Reglamento (UE) 2016/679: <http://data.europa.eu/eli/reg/2016/679/oj>
- Directiva (UE) 2019/790: <http://data.europa.eu/eli/dir/2019/790/oj>
- Directiva (UE) 2019/882: <http://data.europa.eu/eli/dir/2019/882/oj>
- Reglamento (UE) 2022/868: <http://data.europa.eu/eli/reg/2022/868/oj>
- Reglamento (UE) 2022/2065: <http://data.europa.eu/eli/reg/2022/2065/oj>
- Reglamento (UE) 2022/2554: <http://data.europa.eu/eli/reg/2022/2554/oj>
- Directiva (UE) 2022/2555: <http://data.europa.eu/eli/dir/2022/2555/oj>
- Reglamento (UE) 2023/2854: <http://data.europa.eu/eli/reg/2023/2854/oj>
- Reglamento (UE) 2024/2847: <http://data.europa.eu/eli/reg/2024/2847/oj>
- Directiva (UE) 2024/2853: <http://data.europa.eu/eli/dir/2024/2853/oj>
- Reglamento (UE) 2026/1744: <http://data.europa.eu/eli/reg/2026/1744/oj>
- Decisión (UE) 2026/1080: <http://data.europa.eu/eli/dec/2026/1080/oj>
- Comunicación C/2026/6013 (guía del CRA): <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:C_202606013>

**Instituciones de la UE**

- Parlamento, ficha 2025/0360(COD): <https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360(COD)>
- Consejo, doc. 14756/26: <https://data.consilium.europa.eu/doc/document/ST-14756-2026-INIT/en/pdf>
- Comisión, notificación CRA: <https://digital-strategy.ec.europa.eu/en/policies/cra-reporting>
- Comisión, NIS2 España: <https://digital-strategy.ec.europa.eu/en/policies/nis2-directive-spain>
- Comisión, remisión al TJUE de 8-7-2026: <https://digital-strategy.ec.europa.eu/en/news/commission-refers-ireland-spain-france-and-netherlands-court-justice-failing-transpose-rules>
- TJUE, comunicado 155/26 (C-250/25): <https://curia.europa.eu/site/upload/docs/application/pdf/2026-11/cp260155en.pdf>

**Autoridades de protección de datos**

- CEPD, Dictamen 28/2024: <https://www.edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf>
- CEPD, Directrices 03/2026: <https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_2020603_webscraping_v1_en_0.pdf>
- CEPD, nota de 8-7-2026: <https://www.edpb.europa.eu/news/edpb-sheds-light-on-anonymisation-and-web-scraping-for-generative-ai-and-adopts-final-version_en>
- CEPD, carta de 31-7-2026: <https://www.edpb.europa.eu/system/files/2026-08/edpb_letter_20260731_us_supremecourt_judgment_trump_v_slaughter_en.pdf>
- AEPD, IA agéntica: <https://www.aepd.es/guias/orientaciones-ia-agentica.pdf> y nota de prensa <https://www.aepd.es/prensa-y-comunicacion/notas-de-prensa/la-agencia-publica-unas-orientaciones-sobre-inteligencia>
- AEPD, listado de guías: <https://www.aepd.es/guias-y-herramientas/guias>
- CNIL, recomendaciones de IA: <https://www.cnil.fr/en/ai-system-development-cnils-recommendations-to-comply-gdpr>

**España y Consejo de Europa**

- Real Decreto 311/2022 (ENS): <https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191>
- Ley 11/2023: <https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022>
- Real Decreto-ley 24/2021: <https://www.boe.es/buscar/act.php?id=BOE-A-2021-17910>
- Real Decreto 806/2026: <https://www.boe.es/boe/dias/2026/10/06/pdfs/BOE-A-2026-20742.pdf>
- Convenio Marco STCE 225, texto: <https://rm.coe.int/1680afae3c>

**Fuentes que no pude abrir y cuyo contenido consta solo de forma indirecta**

- `eur-lex.europa.eu` (bloqueo anti-bot; suplido con la Oficina de Publicaciones).
- Oficina de Tratados del Consejo de Europa, estado de firmas del STCE 225 (403 o página sin datos).
- Nota de prensa del Consejo de 21-10-2026 (403; suplida con el documento 14756/26).
- InfoCuria para el estado de C-703/25 P.
