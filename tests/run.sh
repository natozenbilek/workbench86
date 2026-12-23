#!/bin/sh
# Run the headless engine tests.
#
#   ./tests/run.sh              run every *.test.js
#   ./tests/run.sh engine       run tests/engine.test.js only
#
# The engine files are concatenated with tests/stubs.js and executed outside a
# browser. node is used when it is available, otherwise osascript falls back to
# JavaScriptCore, which is present on any macOS install. Exits non zero if a
# suite reports a failure, or while a heading of CHANGELOG.md is not the whole
# date of a release (WB_DATE, app/serial/core.js).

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

# A release is named for the day it goes live: every "## " heading is that day,
# as "## 2026-12-10", with words after a comma where a day has two. Unreleased
# stands for the next one, and "Before" for the builds of before the first.
if grep -n '^## ' CHANGELOG.md | grep -vE '^[0-9]+:## (Unreleased|Before )?([0-9]{4}-[0-9]{2}-[0-9]{2}(, .+)?)?$'; then
  echo 'CHANGELOG.md: give these headings the day the release goes live, as ## 2026-12-10.'
  STATUS=1
fi
# The note above the editor links to the dated copy of the version before this one.
if grep -n '^const WB_PREVIOUS' app/serial/core.js | grep -E '(YYYY|yyyy|MM|mm|DD|dd)[-/]'; then
  echo 'app/serial/core.js: give WB_PREVIOUS the day of its dated copy, as 2026-12-10/.'
  STATUS=1
fi

exit $STATUS
