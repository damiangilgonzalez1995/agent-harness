# Reference — the real-brand DESIGN.md collection

[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT) holds 134 `DESIGN.md`
files extracted from public sites: colours, type scale, radii, components and a do / don't list, in the
Stitch frontmatter format. It is **not a skill**. It is one more source of candidates for
`starting-point.md`, with the measuring already done. Four agents given four of these files produced four
distinct, recognisable landings with no other context, which is the reason it is here.

Nothing from the collection ships in the package. `design-md-index.json` pins the repo to one commit and
holds the sha256 of every file; the one you choose is downloaded on demand and checked against that hash.

## 1. When to offer it

- `designStartingPoint` is `none` (`starting-point.md` §0), and the user has no site they want to beat.
- One direction of a `/redesign` gallery. At most one of the three.
- The user names a brand that is in the collection ("something like Linear").

Never above what the project already owns: `owned` wins, and the collection is not offered until the user
rejects it. It counts inside the same maximum of three candidates, not on top of it.

## 2. Use it

From the project, with no install: `npx @damiangilgonzalez/agent-harness design-md <command>`. Inside the
harness repo, `node skills/design/scripts/design-md.mjs <command>` does the same.

| Command | Does |
| --- | --- |
| `design-md list --filtro <word>` | Reads the index, no network. Filter by category or word. Never run it bare: it prints a hundred lines |
| `design-md get <slug>` | Downloads at the pinned commit, verifies sha256, writes `.agent-harness/design-md/<slug>.md` with a provenance header |
| `design-md check <slug> --json` | Measures contrast with the harness's own `checkPairings`. Returns `ok`, `falla` or `ilegible` |

`get` then `check`, in that order. What the verdict means:

- `ok` — every pair measured and above its floor. It can be proposed, marked `propuesto`.
- `falla` — a pair is below 4.5:1 (text) or 3:1 (UI). It is **not proposed**. Not proposed-with-a-warning.
- `ilegible` — nothing could be measured (ten files have no `colors:` block; some lack a role). It is not
  proposed either: absence of a measurement is not a pass.
- No network (`get` exits 3) or a hash that does not match (exit 4): say so in one line and carry on with the
  other sources. No file is written, and there is no offline copy to fall back on.

## 3. Brand limit

The collection gives you a **visual language**, never a brand. Take proportions, type scale, radii, rhythm,
density and the kind of accent. Never take:

- the name, the wordmark or the logo;
- the copy on the page, or its voice;
- illustrations, photography or icon sets;
- the exact colour signature of a registered trademark (Stripe's indigo over its gradient mesh, a bank's
  specific green): shift the hue, change the ratio, or use it as an accent and not as the identity.

"Build me Stripe's site, with their logo" is a request to refuse in that form and to offer the language
instead. The project's own `DESIGN.md` never names the origin brand except in one provenance line.

## 4. Paid and proprietary fonts

Most files name a licensed face (`sohne-var`, `Tiempos`). Do not ship it and do not leave a fallback stack
that silently becomes Arial. Substitute from Google Fonts and **say which one you used and why**.

| Original | Google Fonts | Why |
| --- | --- | --- |
| Söhne | Inter Tight | Same neo-grotesque skeleton, tight spacing at display sizes |
| Söhne Mono | Geist Mono | Technical, even colour |
| Tiempos | Source Serif 4 | Sturdy transitional serif with optical sizes |
| Copernicus | Newsreader | Warm text serif of the same family |
| Styrene | Space Grotesk | Geometric-grotesque hybrid with the same quirks |
| SF Pro | Inter | Closest metrics and neutral tone |
| SF Pro Rounded | Nunito | Rounded terminals |
| SF Mono | JetBrains Mono | Same job: code that reads at small sizes |
| GT America | Hanken Grotesk | Neutral grotesque with a slightly wide stance |
| Circular | DM Sans | Geometric with open apertures |
| Graphik | Instrument Sans | Neutral, slightly condensed grotesque |
| Calibre | Public Sans | Humanist-leaning sans of a similar width |
| Gotham | Montserrat | Wide geometric capitals |
| Proxima Nova | Figtree | Friendly geometric text face |
| Avenir | Nunito Sans | Humanist geometric |
| Helvetica Now / Neue Haas | Inter | Neutral grotesque |
| Futura | Jost | Same geometric construction |
| Editorial New | Instrument Serif | High-contrast display serif |
| PP Mori | DM Sans | Quiet geometric sans |
| GT Walsheim | Plus Jakarta Sans | Geometric with round forms |
| Berkeley Mono | JetBrains Mono | Developer mono with tall x-height |
| Source Sans Pro | Source Sans 3 | Same family, renamed |

Not in the table: pick the Google Fonts family with the closest metrics and character, and name it. System
stacks (`ui-monospace`, `Georgia`, `Helvetica`, `system-ui`) need no substitute. A brand's own face
(`Airbnb Cereal`, `PayPal Pro`) is never "approximated" to look the same: pick on role, not on resemblance.

## 5. Not offered by default

These are the clichés the harness already refuses as a starting point: cream or ivory ground with a green,
terracotta or orange accent, or a headline serif. They exist in the index with `por_defecto: false`, `list`
hides them, and they are offered only when the user asks for one **in words**. Nothing infers the request.

- `anthropic` — warm ivory paper with serif sentences
- `claude` — terracotta accent with an editorial layout
- `oura` — paper cream, editorial serif, earth-tone accents
- `replit` — cream canvas with orange actions
- `starbucks` — cream canvas with earth green

Any other entry whose summary reads as that combination is excluded the same way: add it to
`POR_DEFECTO_FALSE` in `scripts/design-md-pin.js`, regenerate the index, and add it to this list. A test
keeps the two in step.

## 6. From the file to the project's DESIGN.md

1. Open `.agent-harness/design-md/<slug>.md`. That original stays there: it is not versioned, and it is **never**
   copied as-is to the project root, whatever the collection's README says.
2. Write the project's `DESIGN.md` as an **adaptation**: no brand name, fonts substituted (§4), values
   adjusted to this product, every value marked `propuesto`, and one provenance line
   (`Language adapted from design-md:<slug>@<short commit>`).
3. Keep it inside `starting-point.md` §2: a proposal is not an answer, and the user confirms before any of
   it becomes the project's identity. The base is the floor, not the concept (§3).

## 7. Candidates by product type

All of these measure `ok` at the pinned commit and are offered by default. Pick at most three, counting the
other sources, and say in one line why each fits **this** product.

| Building | Start from |
| --- | --- |
| SaaS marketing | `stripe` · `linear.app` · `intercom` · `loom` · `webflow` |
| Dev tool | `linear.app` · `vercel` · `resend` · `raycast` · `warp` |
| Dashboard / internal tool | `ibm` · `sap` · `retool` · `mixpanel` · `sentry` |
| Portfolio / editorial | `wired` · `svelte` · `sketch` · `dribbble` · `mckinsey` |
| E-commerce | `nike` · `shopify` · `apple` · `ysl` · `meta` |
| Docs | `mintlify` · `gitbook` · `github` · `tailwindcss` · `stripe` |

Re-run `check` before proposing one: a new pinned commit can change a verdict.

## See Also

- `starting-point.md` — the mapping of what you are building to a candidate, and the rules a proposal obeys.
- `inspiration-sources.md` — the other source of candidates, dated.
- `brand-grounding.md` — the checklist a `propuesto` value does not complete.
- `../../redesign/SKILL.md` — the gallery that may take one direction from here.
