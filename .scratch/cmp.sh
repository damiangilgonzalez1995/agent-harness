#!/bin/bash
export PATH="$HOME/node20/bin:/usr/bin:/bin"
cd ~/ci/fix-sessionstart-size || exit 1
f=$(grep -l "ks01 ·" tests/*.js); echo "$f"
git checkout -q fix/sessionstart-size
for i in 1 2 3; do node --test "$f" 2>&1 | grep -E "^# (pass|fail)"; done
