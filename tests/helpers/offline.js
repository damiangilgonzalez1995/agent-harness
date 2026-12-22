// Importar en el primer import de un test que ejecuta una instalación REAL con el catálogo del paquete (applyInstall,
// syncInstalled, `agent-harness install|sync|onboard|add` por CLI). Desde ADR-002 el suelo del flujo y los perfiles con
// flujo traen skills externas (tdd, diagnosing-bugs, codebase-design) y el instalador las descarga de GitHub:
// un test no puede depender de la red. Con esto se saltan con el aviso de siempre (fail-open, ADR-001 D2) y los
// procesos hijos lo heredan por el entorno. Un test que sí prueba la descarga (external-*.test.js) inyecta su
// propio descargador, o fija la variable a lo que necesite.
if (process.env.AGENT_HARNESS_EXTERNAL_OFFLINE === undefined) process.env.AGENT_HARNESS_EXTERNAL_OFFLINE = '1';
