# Contributing to workbench86

Thank you for considering a contribution. workbench86 is a small educational
project; pull requests are welcome and reviewed within a week. The
guidelines below keep the codebase small and the review turnaround
short.

Before filing anything, read `docs/KNOWN_ISSUES.md`. It lists what is
already known to be broken or missing, so you can tell a new defect from
a documented one.

## What we accept

- **Bug reports.** Open an issue with a minimal reproduction. If the bug
  shows up only on the physical board, include the assembled hex dump
  (the Export / Import tab of Settings in workbench86).
- **New 8086 instructions.** A complete instruction touches four places:
  the mnemonic list in `isInstruction()` (`core/assembler/parser.js`) so
  the token is not mistaken for a label; the encoder branch in
  `encodeInstruction()` (`core/assembler/encoder.js`); the opcode branch
  in `execOne()` (`core/cpu/exec.js`), reusing the helpers in
  `core/cpu/alu.js` and `core/cpu/decode.js` for flags, ModR/M and
  string operations; and the keyword set in
  `app/highlighter/constants.js`. Also add the tooltip in
  `app/editor/tooltips.js`, a line in the in-app ISA reference
  (`app/guide/data.js`) and the instruction list in `README.md` and
  `README.tr.md`. Ship a test program in `examples/` with an entry in
  `examples/manifest.json`, add a case to `tests/engine.test.js`, and add
  rows to `tests/assembler.test.js` with the bytes NASM gives for each form
  (see `tests/README.md`). Operands are read in `core/assembler/operands.js`
  and numbers and expressions in `core/assembler/expr.js`; give the mnemonic
  its operand count in `OPERAND_COUNTS` (`core/assembler/encoder.js`), and
  reject a form you do not encode with an error instead of assembling
  something close to it.
- **New peripherals.** Add the port address constant and the backing
  state variables to `core/io/state.js`, the read and write behaviour to
  `core/io/ports.js` (`ioRead` / `ioWrite` and their per-port helpers),
  and a readout to `app/render/io.js` (the I/O log and its timeline)
  or `app/panels/display.js` if the peripheral needs its own panel. A new
  MUART register also goes into `PORT_DEFS` in `app/editor/features.js`,
  which builds the Ports tab of Settings. Document the port assignment in
  `app/guide/data.js`.
- **UI polish.** Accessibility fixes (ARIA, keyboard navigation), better
  diagnostics, command-palette entries.
- **Examples.** Practical assignments, algorithm demos and hardware
  sketches under `examples/{assignments,demos,hardware,scripts}/`. Add
  the file to `examples/manifest.json` (see `examples/README.md`).
- **Translations and documentation.** `README.md` (English),
  `README.tr.md` (Turkish), `docs/KNOWN_ISSUES.md`,
  `docs/hardware-guide.md`, `docs/lab-hizli-kullanim.md` (the Turkish lab
  handout, which stays in Turkish), the How to use page
  (`howto/index.html`) and the in-app guide (`app/guide/data.js`). The How
  to use page carries both languages: every card has a `data-l="tr"` and a
  `data-l="en"` version, and each diagram a `.tr.svg` and an `.en.svg`
  file. Keep the two in step.

## What we will not accept

- Build steps, package managers, bundlers or any runtime dependency.
  The project is plain HTML / JS / CSS and stays that way.
- Frameworks (React, Vue, Angular, jQuery and the rest). The DOM is
  small enough to drive directly.
- Online telemetry, analytics, remote loaders. The page must keep
  working offline. It makes no remote request: the fonts of the app and
  the How to use page are in `fonts/`, and the fallback fonts in
  `styles/variables.css` apply if they do not load. The
  Content Security Policy at the top of both pages keeps it so.
- Code obfuscation or minification in the source tree. Commit readable
  code; minify at deploy time if needed.

## Code conventions

- Code and comments are written in English, including example programs.
  The Turkish material is intentional: `README.tr.md`,
  `docs/lab-hizli-kullanim.md` and the Turkish half of `howto/` (the
  `data-l="tr"` blocks, the speaker notes and the `*.tr.svg` diagrams).
- Two-space indent. Single-quote strings. Semicolons consistent with
  the surrounding file.
- Engine functions live at module-level scope, because the core scripts
  are loaded as plain globals from `index.html` with no module system.
  The self-contained UI add-ons in `app/ui/` wrap themselves in an IIFE
  instead.
- Names: `lowerCamelCase` for functions and variables;
  `UPPER_SNAKE_CASE` for module-level constants (`PORT_PORT1`,
  `TIMER_CYCLES_PER_TICK`).
- Files are short: aim for 300 LOC per file or fewer. Split into
  siblings when a file grows past that.
- Comments are sparse and explain *why*, not *what*. Section
  separators are a single line of `// === TITLE ===` followed by a
  blank line.
- New files must be added to `index.html` as a `<script>` or `<link>`
  tag carrying the current `?v=N` query string. The same goes for files
  that `howto/index.html` loads.
- Everything the page keeps in the browser has a name that starts with
  `workbench86`: the IndexedDB database `workbench86`
  (`app/files/store.js`), the `localStorage` keys (`workbench86_theme`,
  `workbench86_panel_sizes`, `workbench86_howto_lang`,
  `workbench86_pending`, `workbench86_clock_mhz`, `workbench86_bytes_col`,
  `workbench86_mem_view`, `workbench86_stack_view`, `workbench86_cards`,
  `workbench86_card_strip`, `workbench86_explorer`, `workbench86_live_check`,
  `workbench86_debug_panel`, `workbench86_mem_link`, `workbench86_breakpoints`,
  `workbench86_watch`, `workbench86_version_note`) and the
  `BroadcastChannel`. The live site's origin, natozenbilek.github.io, is
  shared with other sites.
- Older builds open the same database, the dated copies at
  `/workbench86/<date>/` among them, so a change to what is stored must
  leave them working. The folders of My files are an example: a file in a
  folder is a record named by its path (`lab3/odev1.asm`), which an older
  build shows whole, and the empty folders are one record, `dirs` in the
  `state` store (`{v: 1, paths: [...]}`, `app/files/dirs.js`), which an
  older build does not read. A build that changes its form gives it another
  `v`; this one then only reads it. Other tabs hear of a change through the
  `BroadcastChannel` (`{workbench86: 'dirs'}`).
- Browser storage can be missing, or fail at any moment: blocked site data,
  private windows, a full disk. The page then works as it would without it,
  says so once, and never drops text the user typed.

## Pull request flow

1. Open an issue first if the change touches more than one file. We
   prefer to align on the design before code review.
2. Branch from `main`. Keep the diff focused, one PR per logical
   change.
3. Run `./tests/run.sh` before pushing (see `tests/README.md`). Every
   suite must report `"failed": 0`; the script then exits with status 0,
   unless a version heading of `CHANGELOG.md` has no whole date yet (see
   Releases).
   GitHub runs the same script on every push and pull request.
   A fix in `core/` comes with a pinned case in `tests/engine.test.js`.
   The suites cover `core/`, the grader and a few parts of `app/`: the
   Markdown reader, the paths of My files' folders, go to definition, the
   Problems tab, and the editor's word lists, tooltips, ISA guide and the
   lines breakpoints follow (`tests/README.md` lists the files).
   `tests/html.test.js` also covers the highlighters, the Memory card's
   ASCII column, the tables of the examples and the zip reader.
   The project ships no automated browser test suite, so check other changes
   under `app/` by hand in a browser.
4. If the change touches the ISA or the I/O bus, also re-validate
   against a physical DIGIAC 2000 trainer when one is available.
5. Update the documentation:
   - `README.md` and `README.tr.md` for user-visible changes
   - `docs/hardware-guide.md`, `docs/lab-hizli-kullanim.md` and
     `howto/index.html` if the change affects uploading or the steps
     they show
   - `docs/KNOWN_ISSUES.md` if the change fixes a listed defect or adds
     a new limitation
   - `CHANGELOG.md` under an "Unreleased" heading
6. Open the PR. CI runs nothing yet, so include a brief reviewer
   checklist in the PR body. The PR is merged after you sign
   [CLA.md](CLA.md) (see below).

## License of contributions

workbench86 is distributed under the GNU Affero General Public License,
version 3 only (AGPL-3.0-only), and under commercial licenses from the
project's author. So that a contribution can be offered under both, a pull
request is merged only after its contributor has signed the contributor
license agreement in [CLA.md](CLA.md), which lets the project's author
relicense the contribution. To sign, comment on the pull request:
"I have read CLA.md version 1 and I agree to it." Sign it before starting
a large piece of work.

## Reviewer checklist (for maintainers)

- [ ] Every author of a commit in this pull request has signed CLA.md
      version 1, here or on an earlier pull request.
- [ ] Code reads in the project style, and is written in English.
- [ ] `./tests/run.sh` passes. While a fix between two releases waits
      for its deploy, it fails on that fix's date alone (see Releases).
- [ ] No new runtime dependency, no new build step.
- [ ] Documentation updated where appropriate.
- [ ] Diff stays under a few hundred lines, or is split into smaller
      PRs.

## Releases

A release is a deploy of the static directory. Its version is the build
number in `CHANGELOG.md` (`v1`, `v2`, and so on). The repository has no
release tags, and the public history does not have one commit per build.

Bump the version in the same commit as the release, everywhere it appears:

- the `?v=N` query string on every `<link>` and `<script>` tag in
  `index.html` (67 of them). If you forget, returning visitors
  keep running the previously cached build, which is exactly what
  happened between build 14 and v1;
- `WB_VERSION` in `app/serial/core.js`, which heads the terminal's Copy
  log;
- `WB_PREVIOUS` next to it: the version before this one and its dated
  copy, `YYYY-MM-DD/` with the day of the deploy, which the note above the
  editor links to. `./tests/run.sh` fails while the day is not filled in;
- in `howto/index.html`: the `?v=N` on its stylesheets and script, the
  two `<code>vN</code>` tags on the first card, and the speaker notes
  that name the current version;
- the version drawn in `howto/img/d-version-check.en.svg` and `.tr.svg`
  and in `howto/img/doodles/doodle-cizirti.en.svg` and `.tr.svg`;
- the heading in `CHANGELOG.md`, which turns the "Unreleased" entries
  into `vN (date)`, with the day the release goes live. Then run
  `./tests/run.sh`: it fails while a `## v` heading has no whole date.

To list these places, run `grep -rnE 'v=?19' index.html app/ howto/`
with the old number in place of 19. Notes that tell what changed in an
older build keep their number.

A fix deployed between two releases keeps the version: `WB_VERSION`, the
How to use page and the README still say vN. Only the files it changes get
a new query string, `?v=N.1` for the first such fix and `?v=N.2` for the
next, so that returning visitors fetch them again; the other tags keep the
query string they have. In `CHANGELOG.md` it gets its own heading,
`## vN.1 (date)`, between the "Unreleased" entries and the heading below
them, so that the next release does not take it into its own. Until it
goes live the heading has `YYYY-MM-DD`. On the day of the deploy, put that
day in its place, as `## v4.1 (2026-12-10)`, and run `./tests/run.sh`
before the deploy: it fails while a `## v` heading has no whole date
(`YYYY-MM-DD`, `2026-12-DD`, `yyyy-mm-dd` and the like), and
`grep -n '^## v' CHANGELOG.md` shows them. The next release puts
`?v=N+1` on every tag.

## Code of conduct

Be kind. Assume the other person is also tired. If a review feels
adversarial, take a break and come back to it.
