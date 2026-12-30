# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

## Overview

This repository is a VS Code extension that makes the Tab key indent the
current line the way Emacs does.

- `src/extension.ts` holds the command and the estimation of the indent.
- `src/multi-line-literals.ts` finds the strings and comments that have several
  lines, so that the command does not treat their contents as code.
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
- Set `VSCODE_EXECUTABLE_PATH` to test with an installed VS Code.
- [docs/testing.md](docs/testing.md) explains what the tests check, and how to
  add a language. Update it when you change how the tests work.
- The diagrams in `docs/testing.md` are examples for [Diagrams](#diagrams).
  Their SVG files are in `docs/images/`.
- `npm ci` installs a pre-commit hook (`.husky/pre-commit`) that type-checks and
  lints the working tree. The hook does not run the test suite.
- Any ESLint finding, including a warning, fails the hook and CI.

## Diagrams

### Documents

A reader understands a picture faster than a paragraph. Add a diagram when a
document explains one of these subjects:

- A visible behavior, such as how a command changes its input.
- A process with several steps.
- States, or components that interact.

Follow these rules for each diagram:

- Show the states from left to right, such as the original state, the action,
  and the result. Label each arrow with the action.
- Use a short, concrete example, and highlight the part that matters.
- Draw one diagram per behavior, and put it directly under the heading of that
  behavior. Keep the exact conditions in the text.
- Use Mermaid for a flowchart, a sequence, or a state machine. Use an SVG file
  for a picture that Mermaid cannot draw, such as code before and after a
  change.
- Give an SVG file a solid background, so that it is readable in light and dark
  themes. Describe the picture in its alt text.
- Render the diagram and look at it before you commit it.
- Update the diagram in the same pull request as the behavior it shows.

### Pull Request Descriptions

A diagram is recommended, not required, in a pull request description. Add one
when it shows the change faster than text.

- Prefer a Mermaid block or a before/after code block, because GitHub renders
  both without an image file.
- To show an image from the repository, use an absolute URL that contains the
  commit hash. A relative path does not work in a description.
- Skip the diagram for a small or obvious change.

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
