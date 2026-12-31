# Testing

The tests consist of two parts:

- The unit tests check the [indent rules](syntax-trees/README.md) and the
  [state machines](state-machines/README.md) in Node.js. They take about 20
  seconds.
- The other tests run the `emacs-tab.reindentCurrentLine` command in a real
  VS Code, and compare the text before and after. This document calls running
  the command "pressing Tab".

## Run the tests

Run the following commands:

```sh
npm ci
npm test
```

- On Linux without a display, run `xvfb-run -a npm test`.
- Set `VSCODE_EXECUTABLE_PATH` to use an installed VS Code instead of
  downloading one.
- Run `npm run compile-tests && npm run test:unit` to run only the unit tests.

CI runs the same tests on Ubuntu and Windows for every pull request, and for every
push to `master`.

## Measure the code coverage

Run the tests with coverage:

```sh
npm run test:coverage
```

The command runs the same tests as `npm test`, and reports the coverage in these
places:

- The terminal shows a table with the numbers of each file.
- `coverage/index.html` shows the source code with the lines that no test runs.
- In a pull request, CI writes the table in a comment. Each push updates the same
  comment. A pull request from a fork gets no comment.
- In CI, the summary page of the run shows the table.

Keep these points in mind when you read the numbers:

- Each file must reach 80 % in every column, and so must the total. A lower
  number fails the command and CI. The end of the output names the files.
- The unit tests measure the code that decides the indent: `src/indent/`,
  `src/syntax/`, `src/tree-indent/`, `src/indentDecider.ts`, and
  `src/indentDecision.ts`. The tests in VS Code do not add to these files.
- The tests in VS Code measure the other files.
- The numbers do not include the dependencies.
- A covered line is not always a correct line. The tests of the
  [known limitations](#known-limitations) also run code.

[mcr.config.js](../mcr.config.js) holds the settings, such as the minimum.

## Measure the speed

Two checks keep Tab fast. Both use the source files of the languages with a
syntax tree or a state machine, and repeat each file to get a long one. They
press Tab on one line, on one line in unfinished code, and on the whole file.

| Check | What it compares | Effect in CI |
| --- | --- | --- |
| Work limits | Counts with fixed limits | A count above its limit fails the tests |
| Speed report | Milliseconds with the base branch | A comment, but never a failure |

Neither check covers the code in `src/extension.ts`, which needs VS Code.

### Work limits

`workLimits.test.ts` counts the work of one press of Tab. The counts are the same
on every computer, unlike the time. It has these limits:

- How often tree-sitter parses the code.
- How many functions of the extension run for each line of the file.
- How much this number grows if the file is twice as long. A higher number means
  that each line reads the other lines again.

If a test fails, look for repeated work first. Raise a limit only if the work is
necessary, and explain it in the pull request.

### Speed report

For each pull request, CI measures the base branch and the pull request in turns
on the same computer. The result is in the same comment as the coverage. The
comment names the cases that take at least 1.5 times as long.

To compare two versions on your computer, compile another checkout and run the
tool:

```sh
git worktree add ../base master
(cd ../base && npm ci && npm run compile-tests && npm run copy-grammars)
npm run compile-tests && npm run copy-grammars
node out/tools/compareSpeed.js ../base speed-details.md
```

## Test groups

The tests consist of the following groups:

| Group | Question | Code | Data |
| --- | --- | --- | --- |
| Source files | Does Tab respect well-formed code? | `languages.test.ts` | `test-fixtures/` |
| Known limitations | Which lines does Tab indent wrongly now? | `languages.test.ts` | `languageLimitations.ts` |
| Features and bug fixes | Does each feature or fixed issue work? | `extension.test.ts` | In the test |
| Indent rules | Do the rules for syntax trees work, also in incomplete code? | `src/test/unit/` | See [below](#indent-rules) |
| Work limits | Does Tab avoid repeated work? | `src/test/unit/` | See [above](#work-limits) |
| State machines | Are the state machines sound? | `src/test/unit/` | See [below](#state-machines) |

The other TypeScript files are in `src/test/suite/`.

## Source files

Each file in `test-fixtures/` holds well-formed code in one language. The tests
visit every line of every file, except blank lines. Tab indents a blank line on
purpose, so a blank line can change.

Some tests run twice, with the original style and with a converted style. The
converted style has hard tabs and Windows line endings (CRLF). A file that
already has hard tabs, such as `go.go`, gets spaces instead.

| Test | Converted style |
| --- | --- |
| Tab keeps a correct line | Yes |
| Tab restores a broken line | Only without the whole indent |
| Tab on a selection | Only after every line moves right |
| Tab pressed repeatedly | No |

In the diagrams below, the colored line is the line under test, and a dot is a
space.

### Tab keeps a correct line

![Original file, press Tab, unchanged file](images/keep-correct-line.svg)

The test presses Tab at these positions of each line:

1. The end of the line
2. The middle of the text
3. The first character of the text
4. The middle of the indent
5. The start of the line

After each press, the test checks two results:

- The text of the line is the same.
- The cursor is on the first character if it was in the indent. Otherwise, the
  cursor did not move.

### Tab restores a broken line

![Original file, break the indent, press Tab, same as the original file](images/restore-broken-line.svg)

The test breaks the indent of each line in these ways, and presses Tab at the
start of the line after each one:

| Change | Example for a line with 4 spaces |
| --- | --- |
| Remove the whole indent | 0 spaces |
| Remove one level | 0 spaces |
| Add one space | 5 spaces |

The test skips a change that gives the same indent as another one. After each
press, the line must have its original indent again.

### Tab on a selection

These tests select several lines and press Tab once:

| Selection | Change before Tab |
| --- | --- |
| From each line to the end of the file | None |
| The whole file | Every line moves one level to the right |
| The whole file | Every line loses its indent |

The file must be the same as the original after Tab. The last test skips Python,
SQL, YAML, and the languages without a configuration. Tab moves the selected
lines together in these languages, because it cannot estimate their indent.

### Tab pressed repeatedly

The test presses Tab twice on each line, and expects no change. The test skips
the same languages as above.

### Multi-line strings

Most source files have multi-line strings with odd indents and unbalanced
brackets, because Tab on a selection must not change a string. Every line that
starts inside a string contains the word `literal`. No other line does, except
the line that opens a here document, such as `cat <<LITERAL`:

```js
const usage = `
        literal {
  literal`;
```

- The selection tests move only the other lines, and compare the whole file.
- The tests that press Tab on one line skip the lines with this word. Tab still
  indents a single line inside a string in the languages without a syntax tree or a
  state machine.

### Bundled configurations

In a remote window, the extension uses the copies in `resources/`. A test checks
that the language of each source file has a copy there.

### Languages without a configuration

VS Code opens a file as plain text if it does not know the file extension. It
also has languages without a configuration, such as BibTeX. Tab uses only
brackets there. `plaintext.txt` and `bibtex.bib` cover these cases, and a test
checks that the extension finds no configuration for them.

### Add a language or more code

1. Create `test-fixtures/<language id>.<extension>`, or edit the existing file.
   The file name selects the
   [language id](https://code.visualstudio.com/docs/languages/identifiers) of
   VS Code.
2. Indent the code by the convention of the language. The first indented line
   sets the indent unit for the whole file, such as 2 spaces or a tab.
3. Run `npm test`. The tests find the file by themselves.
4. If Tab indents a line wrongly, fix the extension, or move the line to the
   known limitations and open an issue for it.

A failure lists every wrong line:

```text
line 7: "struct Point {" became "    struct Point {"
```

## Indent rules

These checks cover the languages that use [syntax trees](syntax-trees/README.md):

| Check | What it finds | Code |
| --- | --- | --- |
| Samples | Wrong indents of single constructs | `treeIndenter.test.ts`, `treeLanguages.test.ts` |
| Incomplete code | Lines that lose their indent because of an error | `incompleteCode.test.ts` |
| Random input | Broken properties, such as a result that depends on the current indent | `properties.test.ts` |

### Incomplete code

```mermaid
flowchart LR
    complete[Complete file] -->|break the code around a line| broken[Incomplete file]
    broken -->|indent the line| result[Indent]
    result -->|compare| complete
```

The test takes about 300 lines of real code for each language, and breaks the file
around each line. `incompleteCode.ts` lists the ways:

- The file ends after the line, or in the middle of it.
- The line is not finished, but the code below it is there.
- The line is blank.
- A closing bracket is missing, around the line or above it.
- A line above or below has an error.

The line must get the same indent as in the complete file. A few lines cannot, because
the missing code decides their indent. `minAccuracy` sets the share of the lines
that must be right, such as 0.99. `tolerance` lowers it for a language with little code. `limitations`
lowers it for one scenario with an open issue. Up to two wrong lines never fail a scenario,
because the indent of a few lines depends on the missing code.

## State machines

Four checks cover the languages with a [state machine](state-machines/README.md):

| Check | What it finds | Code |
| --- | --- | --- |
| Table check | States that nothing opens or leaves, and rules that never match | `tableProblems.test.ts` |
| Samples | Wrong indents of single constructs | `scopeIndenter.test.ts` |
| Random input | Broken properties, such as a result that depends on the lines below | `properties.test.ts` |
| Comparison with tree-sitter | Brackets, strings, and comments that the machine reads wrongly | `syntaxTree.test.ts` |

The comparison covers the languages whose grammar is in
`@vscode/tree-sitter-wasm`. It reads the source files, this repository, and some
packages in `node_modules/`. It checks two facts at the start of every line:

- Which brackets are open.
- Whether the line starts in a string or a comment.

It skips a file if tree-sitter finds a syntax error there. If a difference is a
bug of the machine, add the smallest example to `scopeIndenter.test.ts`.

## Known limitations

The extension does not indent every construct by the convention of its language.
For example, Tab does not indent the children of XML elements.
`languageLimitations.ts` records each of these lines with the indent that Tab
gives it now, and with the number of the GitHub issue that tracks it. The source
files avoid these constructs.

The unit tests record the constructs that a grammar of tree-sitter misreads, with the
number of the issue.

The recorded indent is not the desired one. The record has two purposes:

- It shows which constructs do not work yet.
- It fails when a change of the extension affects one of them.

When a change fixes a limitation, delete the entry and add the code to the
source file of the language.
