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

## impeccable

Not distributed here. `flujo-interfaz` and the session-start hint only point to
https://github.com/pbakaus/impeccable (Apache-2.0), which the user installs with `npx impeccable install`.

## VoltAgent/awesome-design-md

Downloaded on demand, not distributed here. `skills/design/scripts/design-md.mjs` fetches one `DESIGN.md`
at a time from https://github.com/VoltAgent/awesome-design-md, pinned to the commit
`f263c872e7ca1d41581cfee762df0017ce9018cc` recorded in `skills/design/references/design-md-index.json`,
and checks its sha256 before writing it to the user's `.rsc/design-md/`. The package carries only that index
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
