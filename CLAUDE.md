# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

## Overview

This repository is a VS Code extension that makes the Tab key indent the
current line the way Emacs does.

- `src/extension.ts` holds the whole implementation.
- `resources/<language>/language-configuration.json` holds copies of the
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

Run these commands before you open a pull request:

```sh
npm ci
npm test
```

- `npm test` type-checks, bundles, and lints the code. It then downloads
  VS Code and runs `src/test/suite/` in it.
- On Linux without a display, run `xvfb-run -a npm test`.
- Set `VSCODE_EXECUTABLE_PATH` to test with an installed VS Code.
- `test-fixtures/<language id>.<extension>` holds well-formed source code. The
  tests press Tab on every line and expect no change.
- `src/test/suite/languageLimitations.ts` records the lines that the extension
  indents wrongly now. When a change fixes one, move the code to the fixture.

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
