# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

## Overview

This repository is a VS Code extension that makes the Tab key indent the
current line the way Emacs does.

- `src/extension.ts` holds the command, and the estimation of the indent for the
  languages without a syntax tree or a state machine.
- `src/tree-indent/` indents JavaScript and TypeScript with the syntax tree of
  tree-sitter. `languages/` has one table of rules per syntax. Easy maintenance is
  its most important goal. Read
  [docs/syntax-trees/README.md](docs/syntax-trees/README.md) before you change it.
- `src/indent/` holds the state machines of the languages that do not use a syntax
  tree yet. `languages/` has one transition table per syntax. Read
  [docs/state-machines/README.md](docs/state-machines/README.md) before you
  change it.
- `src/syntax/` loads the grammars of tree-sitter. `scripts/copyGrammars.js`
  copies its WebAssembly files to `dist/`.
- `src/multi-line-literals.ts` finds the strings and comments that have several
  lines, so that the command does not treat their contents as code. Only the
  languages without a syntax tree or a state machine and the HTML in PHP files use it.
- `resources/<extension>/*language-configuration.json` holds copies of the
  language configurations that ship with VS Code. The extension falls back to
  them when no installed extension provides a configuration, such as in a
  remote window.
- `copy_language_configuration.py` refreshes `resources/` from a directory of
  VS Code extensions. Do not edit the copies by hand.

## Shared Instructions and Skills

The files below come from
[garaemon-settings](https://github.com/garaemon/garaemon-settings). Change
them there first, then copy the change here.

- `.claude/rules/general.md` applies to all work. The source is
  `dotfiles/dot_claude/CLAUDE.md`, without its pointers to per-language rules.
- `.claude/rules/typescript.md` and `.claude/rules/python.md` apply to files of
  that language. The source is `dotfiles/dot_claude/rules/`.
- `.claude/skills/` holds the skills for the pull request workflow. The source
  is `claude-skills/skills/`. The `improve-english` copy compares against
  `origin/master`, because this repository has no `main` branch.

## Build and Checks

Run these commands before each commit and before you open a pull request:

```sh
npm ci
npm test
```

- `npm test` type-checks, bundles, and lints the code. It then downloads
  VS Code and runs `src/test/suite/` in it.
- On Linux without a display, run `xvfb-run -a npm test`.
- `npm run test:coverage` runs the same tests and reports the code coverage. It fails
  if a file has less than 80 %.
- Set `VSCODE_EXECUTABLE_PATH` to test with an installed VS Code.
- `npm run compile-tests && npm run test:unit` runs only the fast tests, which do
  not need VS Code.
- `npm run docs:indent-rules` writes the diagrams in `docs/syntax-trees/` again. Run
  it when you change a table of rules, because a test compares them.
- `npm run docs:state-machines` writes the diagrams in `docs/state-machines/`
  again. Run it when you change a transition table, because a test compares them.
- [docs/testing.md](docs/testing.md) explains what the tests check, and how to
  add a language. Update it when you change how the tests work.
- The diagrams in `docs/testing.md` are examples for the
  [diagram rules](.claude/rules/general.md#diagrams). Their SVG files are in
  `docs/images/`.
- `npm ci` installs a pre-commit hook (`.husky/pre-commit`) that type-checks and
  lints the working tree. The hook does not run the test suite.
- Any ESLint finding, including a warning, fails the hook and CI.

## Existing Code

- Apply the rules to the code you add or change. Do not rewrite unrelated code
  to match them.
- `tsconfig.json` enables `strict` only. Enable the other flags that
  `.claude/rules/typescript.md` lists in a separate pull request.

## Release

Publishing a GitHub release runs `.github/workflows/release.yml`, which
publishes the extension to the Marketplace. The minor version in
`package.json` selects the channel: an even number is a stable release, and an
odd number is a pre-release.

The workflow publishes without a stored token, through
[Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace).
A policy on the Marketplace publisher page names this repository and
`release.yml`. If you rename the workflow file or add a GitHub environment to
the job, update the policy too.
