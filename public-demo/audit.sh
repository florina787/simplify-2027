#!/usr/bin/env bash
# Confidentiality audit for the public demo. Fails (exit 1) if the build directory contains anything
# from the original case, private URLs, credentials, or file types that do not belong in the demo.
# Usage: bash public-demo/audit.sh <build-dir>
set -euo pipefail
DIR="${1:?build directory}"
fail=0
report() { echo "AUDIT FAIL: $1"; fail=1; }

# 1. Only approved file types.
bad_types=$(find "$DIR" -type f ! \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.md' -o -name '.nojekyll' -o -name '*.sh' \) -print)
[ -n "$bad_types" ] && report "unexpected file types: $bad_types"

# 2. No data files, documents or case fixtures.
found=$(find "$DIR" -type f \( -iname '*.pdf' -o -iname '*.docx' -o -iname '*.xlsx' -o -iname '*.csv' -o -iname '*.json' -o -iname '*.parquet' -o -iname '*.db' -o -iname '*.env' -o -iname '*.png' -o -iname '*.gif' \) -print)
[ -n "$found" ] && report "data, document or image files present: $found"

# Text files we wrote (the vendored Three.js build is checked for credentials only).
own=$(find "$DIR" -type f ! -path '*/vendor/*')

# 3. Case names, figures, titles and wording (case-insensitive phrases).
phrases='wells fargo|fargo|the flattening|operating committee|scharf|assessment brief|fact sheet|compliance matrix|decision memo|owbpa|warn act|194,?369|217,?502|6,?901|3,?450|3,?451|3,?261|52,?817|23,?327|30,?228|14,?092|132,?623|17,?640|5\.96 ?bn|1\.69 ?bn|6\.75 ?bn|1\.13 ?bn|426 ?m|31 dec(ember)? 2027|layer 7\b|localhost:8027|florina|yahoo\.com|github\.com/florina787'
hits=$(grep -rniE "$phrases" $own || true)
[ -n "$hits" ] && report "case wording or figures found:
$hits"

# 4. Case acronyms and executive titles (whole words, case-sensitive).
acr=$(grep -rnwE 'IRM|CIB|CBL|WIM|CFO|CRO|CHRO|COO|CEO|WFC|EEO-1' $own || true)
[ -n "$acr" ] && report "case unit names or executive titles found:
$acr"

# 5. Credentials and secrets, in every file including vendor code.
secrets=$(grep -rnE 'AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|ghp_[0-9A-Za-z]{36}|github_pat_|sk-[A-Za-z0-9]{20,}|xox[bpar]-|-----BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key *[:=] *["'"'"'][A-Za-z0-9]{12,}' "$DIR" || true)
[ -n "$secrets" ] && report "possible credentials found:
$secrets"

# 6. No network calls to private or backend endpoints.
calls=$(grep -rnE "fetch\(|XMLHttpRequest|/api/|localhost|127\.0\.0\.1" $own || true)
[ -n "$calls" ] && report "backend or network calls found:
$calls"

if [ "$fail" = 0 ]; then
  echo "AUDIT PASS: $(find "$DIR" -type f | wc -l) files checked in $DIR"
  find "$DIR" -type f -printf '  %P (%s bytes)\n' | sort
fi
exit $fail
