import { skillsForProfile } from './manifest.js';

// Skills every installation path equips, even when the user picks a profile,
// adds one skill directly, or browses the catalog by hand.
//
// `orient` and `suggest` are runtime always-on. `bro` is installed by default
// but remains conditionally loaded: its description routes human-language asks
// without paying for its body on unrelated turns. `tunel-ngrok` y `hardening` son
// obligatorias por decisión del usuario: van al suelo para que también lleguen con
// el update a los proyectos que ya existían, no solo a las instalaciones nuevas. `overview`
// también: su hook de registro está siempre cableado y calla sin docs/overview/overview.json.
// `sweep`, `redesign` (con la galería de Inspo), `pr` y `retro` son obligatorias por decisión del
// usuario: son las «skills útiles» del README y llegan con el update a todos los proyectos.
// `copypasta` (el recetario) igual: entró en la base y, sin estar aquí, solo la recibían los
// proyectos nuevos. `buenas-noches`, `eval-agentes` y `presentaciones-web` entraron en la base como «skills útiles»
// del README y llegan igual con el update. Toda skill que entre en la base va aquí (lo vigila tests/base-install.test.js).
export const DEFAULT_SKILL_FLOOR = Object.freeze(['orient', 'suggest', 'bro', 'tunel-ngrok', 'hardening', 'no-me-rayes', 'overview', 'sweep', 'redesign', 'pr', 'retro', 'copypasta', 'buenas-noches', 'eval-agentes', 'presentaciones-web']);

export function withDefaultSkillFloor(skillIds = []) {
  return [...new Set([...DEFAULT_SKILL_FLOOR, ...skillIds])];
}

// Las skills del flujo que nombra el gate de código (targets/hook-once.mjs), más `retro` y las que ellas llaman.
// `grilling` y no solo `grill-me`: `grill-me` lleva `disable-model-invocation` (es el /comando de la persona) y el
// gate tiene que poder encadenar la skill él solo.
// Un proyecto con el gate conectado tiene que tenerlas todas: si el gate cambia y nombra una
// skill nueva (`implement-spec`, `pr`), el update la trae en vez de dejar el gate apuntando a
// algo que no está. Un proyecto sin gate (`codeHooks: false`) no recibe ninguna.
export const CODE_FLOW_FLOOR = Object.freeze([
  'grilling', 'grill-me', 'grill-with-docs', 'wayfinder', 'to-spec', 'write-adr', 'to-tickets',
  'implement-spec', 'implement', 'code-review', 'pr', 'retro',
  // Externas de mattpocock/skills (ADR-002): sustituyen al plugin retirado. `codebase-design` no la nombra el gate,
  // pero `tdd` la llama cuando la forma de la interfaz está en duda, y sin ella apuntaría a algo que no está.
  'tdd', 'diagnosing-bugs', 'codebase-design',
]);

// Una skill del suelo del flujo puede ser EXTERNA (se descarga de su repo, ADR-001): `applyInstall` trata todos
// los ids igual, así que llegan por `install`, `update` y `add` sin camino aparte. `floor` se inyecta solo en
// los tests; en producción es siempre CODE_FLOW_FLOOR.
export function withCodeFlowFloor(skillIds = [], policy, floor = CODE_FLOW_FLOOR) {
  if (policy?.codeHooks === false) return skillIds;
  return [...new Set([...skillIds, ...floor])];
}

// Los ids que instala `agent-harness install --profile <perfil>`: el perfil, el suelo por defecto y, cuando el perfil
// cablea el gate de código (todos menos `minimal`), el suelo del flujo, que es el mismo que `update` aplica.
// Una externa llega por aquí si declara ese perfil en su entrada o si está en el suelo del flujo; una externa
// sin perfiles que no está en el suelo no entra nunca por un perfil. `without` quita lo que la persona no quiere.
export function profileInstallIds(manifest, profile, { without = [], floor = CODE_FLOW_FLOOR } = {}) {
  const ids = withCodeFlowFloor(
    withDefaultSkillFloor(skillsForProfile(manifest, profile)),
    { codeHooks: profile !== 'minimal' },
    floor,
  );
  return ids.filter((id) => !without.includes(id));
}
