# Sincronización con upstream

El fork `damiangilgonzalez1995/rsc-harness` se sincroniza con `ericrisco/rsc-harness`, el remoto `upstream`.

## Último punto revisado

- **Upstream revisado hasta:** `6984b2e` (2026-12-02).
- **Merge-base anterior:** `20cab12` (v2.0.15, 2026-09-24).
- **Fecha de la sincronización:** 2026-12-03 a 2026-12-05.

La próxima vez, revisa solo `git log 6984b2e..upstream/main`.

## Método

- Las skills de upstream no se traen tal cual, y **nunca se crean skills nuevas**. Lo bueno de una skill de upstream se funde en la equivalente del fork.
- Se trabaja por tandas temáticas, con una PR por tanda.
- Cada tanda se verifica en local con los mismos pasos del CI:
  - `validate`, `manifest:check`, `drift:check`;
  - eval-lint con `PYTHONUTF8=1`;
  - `npm test`, comparando contra los fallos de entorno Windows que ya tenía `main`.

## Qué entró (PRs #50 a #58)

| PR | Tanda | Skills |
|---|---|---|
| #50 | Núcleo | orient, suggest, harness, init, implement |
| #51 | Metodología | to-spec, to-tickets, implement-spec |
| #52 | Revisión y cierre | code-review, pr, git-workflow y enlaces rotos a ship/review/worktrees |
| #55 | Seguridad | hardening, secure-coding, security-scan, agent-safety (ideas de security-audit) |
| #56 | Diseño | design, ui-engineering, design-loop, design-dna, flujo-interfaz, redesign (ideas de design/ux) |
| #54 | Varias | sweep (tidy), harness (connect-tool), show-me, eli5, unslop, sitios-calidad-premio (scroll-film) |
| #53 | Marketing | marketing (customer-research, offer-design, sales-funnel, vsl-script como referencias) |
| #57 | Catálogo | 88 skills: 70 traídas tal cual y revisadas, 18 fusionadas a mano |
| #58 | Motor | guarda de PowerShell (#380), coste de hooks de memoria (#336), bootstrap de hooks (#361), shell-unwrap en el ship-guard |
| #59 | Arreglo | ai-tells.md recortado a 85 líneas (test de ≤ 90 que rompió la tanda 5) |

## Descartado a propósito

- ASDD/SDD y los carriles Answer/FTD/ASDD.
- Main abierta/cerrada, el sello y `rsc risk`/tiers.
- Retirar el dial L0–L3 y la voz `technical_level` de orient.
- El modo sin emoji y el auto-update.
- Otros asistentes: MiniMax, Pi, OpenCode, Codex y DeepSeek.
- Las rutas `02-DOCS`; el fork usa `docs/`.
- La puerta de frases prohibidas, que depende de `rsc copy check`.
- Las skills nuevas de upstream como tales (security-audit, ux, tidy, connect-tool, scroll-film, las 4 de marketing): sus ideas sí se trajeron a las del fork.

## Pendiente

- El CI de GitHub Actions no arranca en este repo desde el 2026-11-27. Para fusionar se usó la excepción de admin en el ruleset «Proteger main».
- `worktrees new` crea en `.claude/worktrees` y la skill git-workflow documenta `.worktrees/`: hay que alinearlos.
- Hay que decidir si los commits llevan la línea de atribución a Claude.
