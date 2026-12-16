#!/bin/bash
# Uso: ci.sh <rama>  — replica .github/workflows/ci.yml (job build) en Linux.
set -u
export PATH="$HOME/node20/bin:$PATH"
B="$1"; D="$HOME/ci/$(echo "$B" | tr / -)"
rm -rf "$D"; mkdir -p "$HOME/ci"
git clone -q /mnt/d/Usuario/Documents/GitHub/rsc-harness "$D" && cd "$D" && git checkout -q "$B" || exit 9
fail=0; step(){ echo "--- $1"; shift; "$@" > /tmp/ci-step.log 2>&1 && echo OK || { echo FAIL; tail -25 /tmp/ci-step.log; fail=1; }; }
step "npm ci" npm ci --silent
step validate npm run -s validate
step manifest:check npm run -s manifest:check
step test npm test
step eval-lint bash scripts/eval-lint.sh
step drift npm run -s drift:check
step cleanup bash -c '! grep -rIn -E "sync-bundles|\.claude-plugin/marketplace|/plugin install [^\"'"'"' ]*@rsc-skills" . --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=docs --exclude-dir=skill-build --exclude-dir=.github'
echo "RESULT $B: $([ $fail = 0 ] && echo GREEN || echo RED)"
