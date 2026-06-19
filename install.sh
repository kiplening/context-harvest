#!/usr/bin/env sh
# Install the context-harvest workflow into a target repo.
#
#   bash install.sh /path/to/your-repo        # install into your repo
#   bash install.sh /path/to/your-repo --ci   # …and add a GitHub Actions gate
#   bash install.sh                           # install into the current directory
#
# Copies the scripts + template, creates docs/decisions/ with an index, and wires
# CLAUDE.md so the next agent session loads the records. Idempotent — safe to re-run.
set -eu

SRC="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
TARGET=""
WANT_CI=0

for a in "$@"; do
  case "$a" in
    --ci) WANT_CI=1 ;;
    -h|--help)
      sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
      exit 0 ;;
    -*) echo "✗ unknown option: $a" >&2; exit 2 ;;
    *) [ -z "$TARGET" ] && TARGET="$a" ;;
  esac
done
[ -z "$TARGET" ] && TARGET="$(pwd)"
[ -d "$TARGET" ] || { echo "✗ target directory not found: $TARGET" >&2; exit 1; }
TARGET="$(CDPATH= cd -- "$TARGET" && pwd)"

command -v node >/dev/null 2>&1 || { echo "✗ node (>=18) is required and was not found on PATH" >&2; exit 1; }

echo "Installing context-harvest into: $TARGET"

# 1. Machinery: scripts + template.
mkdir -p "$TARGET/scripts" "$TARGET/templates" "$TARGET/docs/decisions"
cp "$SRC/scripts/lib.mjs" "$SRC/scripts/new.mjs" "$SRC/scripts/index.mjs" "$SRC/scripts/validate.mjs" "$TARGET/scripts/"
cp "$SRC/templates/0000-template.md" "$SRC/templates/CLAUDE.md.snippet" "$TARGET/templates/"
chmod +x "$TARGET/scripts/"*.mjs 2>/dev/null || true
echo "✓ scripts/ + templates/"

# 2. docs/decisions/ with a generated (empty) index.
( cd "$TARGET" && node scripts/index.mjs --dir docs/decisions >/dev/null )
echo "✓ docs/decisions/ + index (README.md)"

# 3. Wire CLAUDE.md so every agent session loads the records.
CLAUDE="$TARGET/CLAUDE.md"
if [ -f "$CLAUDE" ] && grep -q "Decision records (read before changing" "$CLAUDE"; then
  echo "• CLAUDE.md already wired — skipped"
else
  [ -f "$CLAUDE" ] && printf '\n' >> "$CLAUDE"
  cat "$SRC/templates/CLAUDE.md.snippet" >> "$CLAUDE"
  echo "✓ CLAUDE.md (appended decision-records section)"
fi

# 4. Optional CI gate (tailored to docs/decisions only).
if [ "$WANT_CI" = "1" ]; then
  mkdir -p "$TARGET/.github/workflows"
  cat > "$TARGET/.github/workflows/harvest-validate.yml" <<'YAML'
name: validate decision records

on:
  pull_request:
  push:
    branches: [main]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0 # full history so the immutability check can diff against the base
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Validate decision records
        run: |
          if [ -n "${{ github.base_ref }}" ]; then
            git fetch --no-tags --depth=1 origin "${{ github.base_ref }}"
            BASE="origin/${{ github.base_ref }}"
          else
            BASE="HEAD^"
          fi
          node scripts/validate.mjs --dir docs/decisions --base "$BASE"
YAML
  echo "✓ .github/workflows/harvest-validate.yml"
fi

cat <<EOF

Done. Next:

  1. Build a feature as usual.
  2. At the end, capture each constraint / one-way-door decision:
       node scripts/new.mjs "<title = the answer>" --reversibility one-way --feature <area>
     …then fill the template (constraint-first). In Claude Code, run /harvest instead.
  3. Reindex + validate, then commit in the SAME PR as the code:
       node scripts/index.mjs   --dir docs/decisions
       node scripts/validate.mjs --dir docs/decisions

Records are immutable: never edit an accepted one — write a new record that supersedes it.
EOF
