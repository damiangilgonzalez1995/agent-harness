# Third-party notices

## Emil Kowalski — skills

The skills `emil-design-eng`, `review-animations`, `improve-animations`, `find-animation-opportunities`,
`remove-animations`, `choreograph`, `animation-performance`, `animate-expo`, `break-ui`, `mobile-native`,
`ask-sonner`, `pick-ui-library` and `write-swift` come from https://github.com/emilkowalski/skills
(copied unchanged except for the frontmatter, which is adapted to this catalog). Each declares
`upstream: "emilkowalski/skills (MIT)"`.

```
MIT License

Copyright (c) 2026 Emil Kowalski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The skills `animar`, `vocabulario-animacion` and `diseno-apple` are Spanish adaptations of the
same author's `animate`, `animation-vocabulary` and `apple-design`.

## mattpocock/skills (MIT) — adapted skills

These skills are adaptations (translated and edited for this catalog) of the same-named skills in
https://github.com/mattpocock/skills, taken from commit `6634aff3416b6cd9cc6ac825ab68349096ff35eb` (2026-12-19).
Each declares `upstream: "mattpocock/skills (MIT)"` in its frontmatter: `code-review`, `domain-modeling`,
`grill-me`, `grill-with-docs`, `grilling`, `handoff`, `implement`, `implement-spec`, `pr`, `prototype`,
`research`, `retro`, `teach`, `to-questionnaire`, `to-spec`, `to-tickets`, `wait-what`, `wayfinder` and
`writing-for-agents`. `tests/third-party-notices.test.js` fails when one of them loses its declaration or this
notice. (`pr` also carries a second credit, in `skills/pr/CREDITS.md`.)

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## mattpocock/skills (MIT) — pinned skills, not distributed here

Not distributed here. `tdd`, `diagnosing-bugs` and `codebase-design` come from the same repository,
https://github.com/mattpocock/skills (MIT, licence above), and replace the `superpowers` plugin the harness used
to enable (`docs/adr/ADR-002-superpowers-fuera-del-harness.md`). The package carries only where each one comes
from: the commit `6634aff3416b6cd9cc6ac825ab68349096ff35eb`, the file list and the sha256 of every file, in
`external/skills.json`. They are downloaded from that commit when someone installs them, and every file is
checked against its hash first. They keep their original text and licence.

## impeccable

Not distributed here. `flujo-interfaz` and the session-start hint only point to
https://github.com/pbakaus/impeccable (Apache-2.0), which the user installs with `npx impeccable install`.

## VoltAgent/awesome-design-md

Downloaded on demand, not distributed here. `skills/design/scripts/design-md.mjs` fetches one `DESIGN.md`
at a time from https://github.com/VoltAgent/awesome-design-md, pinned to the commit
`f263c872e7ca1d41581cfee762df0017ce9018cc` recorded in `skills/design/references/design-md-index.json`,
and checks its sha256 before writing it to the user's `.agent-harness/design-md/`. The package carries only that index
(brand slugs, the one-line descriptions copied from the repository's README, sizes and hashes) and never a
file of the collection. Each downloaded file starts with a provenance header naming the repository, the
commit and the licence. The collection is MIT:

```
MIT License

Copyright (c) 2026 VoltAgent

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Externally pinned skills

The skills listed in `external/skills.json` are **not distributed here**. The package carries only where each one
comes from (repository, full commit SHA, file list and the sha256 of every file), a description written for this
catalog and its license identifier. They are downloaded from the original repository, at that commit, when someone
installs them, and every file is verified against its hash first. Each keeps its own license, which lives in its
repository at the pinned commit; `node scripts/external-pin.js` prints it for the maintainer to confirm before an entry
is added or bumped. See `docs/adr/ADR-001-entradas-externas-en-el-catalogo.md`.

### In the catalog today

Not distributed here. Each one is downloaded from its repository at the commit pinned in `external/skills.json`
(`agent-harness catalog` and `docs/catalogo.md` show `repo@commit` and the license next to it).

| Skill | Repository | License | What `agent-harness` fetches |
| --- | --- | --- | --- |
| `gemini-frontend-design` | https://github.com/google-gemini/demolab (`skills/gemini-frontend-design`) | Apache-2.0 | `SKILL.md` |
| `modern-web-guidance` | https://github.com/GoogleChrome/modern-web-guidance (`skills/modern-web-guidance`) | Apache-2.0 | `SKILL.md` only. The guide corpus is not pinned: the skill reads it through the `modern-web-guidance` npm package |
| `stitch-extract-design-md` | https://github.com/google-labs-code/stitch-skills (`plugins/stitch-design/skills/extract-design-md`) | Apache-2.0 | `SKILL.md`, its references, the example and the live-URL script (not the repository's tests) |
| `humanizer` | https://github.com/blader/humanizer (`skills/humanizer`) | MIT | `SKILL.md` |
| `ego-browser` | https://github.com/citrolabs/ego-lite (`skills/ego-browser`) | MIT | `SKILL.md`, its references and install scripts (not the logos). It needs the ego lite browser, which is installed separately and is not part of this package |

## Third-party Claude Code plugins

Not distributed here. `targets/claude.js` (`OPTIONAL_PLUGINS`) only declares them in `.claude/settings.json`, with the
marketplace pinned to the commit below, and Claude Code installs them from their own repository; `plugin-check` prints
the exact command while they are missing. They are declared only when the skill of their domain is in the install,
or when the plan asks for them by name. Each keeps its own license, checked in its repository at the pinned commit.

| Plugin | Repository | Pinned commit | License | Declared with |
| --- | --- | --- | --- | --- |
| `floorplan@floorplan` | https://github.com/haydenschmitty/floorplan | `94f81b4` | MIT | `codebase-onboarding` |
| `openaeo@jam` | https://github.com/wespreadjam/openaeo | `c2ceed6` | MIT | `seo-geo` |
| `web-agent-testers@web-agent-testers` | https://github.com/pierridotite/web-agent-testers | `af82597` | MIT | `revision-interfaz` |

## Chrome DevTools MCP

Not distributed here, and not connected by the harness. When a front-end project needs to debug a live page,
`targets/session-start.mjs` prints the command to add https://github.com/ChromeDevTools/chrome-devtools-mcp
(BSD-3-Clause) with the version pinned (`chrome-devtools-mcp@1.17.0`); the person runs it. The package is fetched
by `npx` from npm when Claude Code starts the server.
