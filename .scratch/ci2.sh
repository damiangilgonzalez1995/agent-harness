#!/bin/bash
# Uso: ci2.sh <rama>... — CI completo en Linux; lista solo fallos de test.
export PATH="$HOME/node20/bin:/usr/bin:/bin"
for B in "$@"; do
  D="$HOME/ci/$(echo "$B" | tr / -)"; rm -rf "$D"
  git clone -q /mnt/d/Usuario/Documents/GitHub/rsc-harness "$D" && cd "$D" && git checkout -q "$B" || { echo "$B: no clone"; continue; }
  npm ci --silent >/dev/null 2>&1 || echo "$B: npm ci FAIL"
  for s in validate manifest:check drift:check; do npm run -s $s >/dev/null 2>&1 || echo "$B: $s FAIL"; done
  bash scripts/eval-lint.sh >/dev/null 2>&1 || echo "$B: eval-lint FAIL"
  echo "== $B tests"; node --test 2>&1 | grep -E "^not ok|^# fail"
done
