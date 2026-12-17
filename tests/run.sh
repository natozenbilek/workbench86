#!/bin/sh
# Run the headless engine tests.
#
#   ./tests/run.sh              run every *.test.js
#   ./tests/run.sh engine       run tests/engine.test.js only
#
# The engine files are concatenated with tests/stubs.js and executed outside a
# browser. node is used when it is available, otherwise osascript falls back to
# JavaScriptCore, which is present on any macOS install. Exits non zero if a
# suite reports a failure, or while a version heading of CHANGELOG.md has no
# whole date, such as YYYY-MM-DD or 2026-12-DD (WB_VERSION, app/serial/core.js).

set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# Tests that read example files need the repo root, and JavaScriptCore has no
# equivalent of __dirname, so it is injected here.
printf 'var TEST_ROOT = "%s";\n' "$ROOT" > "$TMP/root.js"

# The engine files are named relative to the repo root, and every path is
# quoted, so a space in the path to the repo does not split them.
cd "$ROOT"

if [ -n "$1" ]; then
  set -- "tests/$1.test.js"
else
  set -- tests/*.test.js
fi

STATUS=0
for suite in "$@"; do
  name=$(basename "$suite" .test.js)
  # Load order matters: core.js first, then everything that depends on it. The
  # engine's files and their order are in tests/engine-files.txt, which
  # grader/grade.js reads too. The page files after it use nothing of a page:
  # the Markdown reader and the paths of My files' folders.
  {
    cat "$TMP/root.js" tests/stubs.js
    while IFS= read -r f; do [ -n "$f" ] && cat "$f"; done < tests/engine-files.txt
    cat grader/runner.js grader/check.js app/render/markdown.js app/files/paths.js "$suite"
  } > "$TMP/$name.js"
  if command -v node >/dev/null 2>&1; then
    out=$(node "$TMP/$name.js")
  else
    out=$(osascript -l JavaScript "$TMP/$name.js")
  fi
  echo "$out"
  case "$out" in
    *'"failed": 0'*) ;;
    *) STATUS=1 ;;
  esac
done

# A version is deployed with the day it goes live in its heading: every
# "## vN" heading ends in a whole date, as "## v4.1 (2026-12-10)", and no
# heading holds a date still to fill in, such as (YYYY-MM-DD) or (2026-12-dd).
if grep -n '^#' CHANGELOG.md | grep -E '^[0-9]+:## v|[(-](YYYY|yyyy|MM|mm|DD|dd)[)-]' |
   grep -vE '^[0-9]+:## v[0-9][0-9.]* \([0-9]{4}-[0-9]{2}-[0-9]{2}\)$'; then
  echo 'CHANGELOG.md: give these headings the day the version goes live, as (2026-12-10).'
  STATUS=1
fi
# The note above the editor links to the dated copy of the version before this one.
if grep -n '^const WB_PREVIOUS' app/serial/core.js | grep -E '(YYYY|yyyy|MM|mm|DD|dd)[-/]'; then
  echo 'app/serial/core.js: give WB_PREVIOUS the day of its dated copy, as 2026-12-10/.'
  STATUS=1
fi

exit $STATUS
