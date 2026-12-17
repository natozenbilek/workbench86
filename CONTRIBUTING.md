# Contributing to workbench86

Read `docs/KNOWN_ISSUES.md` first: it lists what is already known to be
broken or missing.

Report a bug in an issue, with the smallest program that shows it. If it
shows only on the board, add the program's Export (Settings, Export / Import).

Run the tests before a pull request:

    ./tests/run.sh

Every suite must report `"failed": 0`; `tests/README.md` says what each one
checks. A fix in `core/` comes with a case in `tests/engine.test.js`.

Three rules for the code:

- Plain HTML, JavaScript and CSS, loaded as they are: no build step, no
  framework, no dependency and no request to another host.
- Code and comments in English, two-space indent, single quotes. A comment
  says why, not what.
- A new script gets a `<script>` tag and a preload line at the same place in
  `index.html`, with the `?v=` the other tags have.

A change a user can see gets a line under Unreleased in `CHANGELOG.md`, and a
change to `docs/manual.md` the same change in `docs/manual.tr.md`. The dated
copies of older versions (such as `2026-12-10/`, see `WB_PREVIOUS` in
`app/serial/core.js`) keep their files in the same browser storage as this
one, so a change to what is stored must leave them working.

workbench86 is under the AGPL-3.0-only and under commercial licenses from its
author. A pull request is merged after each of its authors signs
[CLA.md](CLA.md), by commenting on it: "I have read CLA.md version 1 and I
agree to it."
