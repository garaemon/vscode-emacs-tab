# Testing

The tests run the `emacs-tab.reindentCurrentLine` command in a real VS Code and
compare the text before and after. This document calls running the command
"pressing Tab".

## Run the tests

Run the following commands:

```sh
npm ci
npm test
```

- On Linux without a display, run `xvfb-run -a npm test`.
- Set `VSCODE_EXECUTABLE_PATH` to use an installed VS Code instead of
  downloading one.

CI runs the same tests on Ubuntu and Windows for every push.

## Test groups

The tests consist of the following groups:

| Group | Question | Code | Data |
| --- | --- | --- | --- |
| Source files | Does Tab respect well-formed code? | `languages.test.ts` | `test-fixtures/` |
| Known limitations | Which lines does Tab indent wrongly now? | `languages.test.ts` | `languageLimitations.ts` |
| Features and bug fixes | Does each feature or fixed issue work? | `extension.test.ts` | In the test |

The TypeScript files are in `src/test/suite/`.

## Source files

Each file in `test-fixtures/` holds well-formed code in one language. Two tests
visit every line of every file, except blank lines. Tab indents a blank line on
purpose, so a blank line can change.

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
| Add one level | 8 spaces |

The test skips a change that gives the same indent as another one. After each
press, the line must have its original indent again.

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

## Known limitations

The extension does not indent every construct by the convention of its language.
For example, Tab does not indent the body of `if` in a shell script.
`languageLimitations.ts` records each of these lines with the indent that Tab
gives it now, and with the number of the GitHub issue that tracks it. The source
files avoid these constructs.

The recorded indent is not the desired one. The record has two purposes:

- It shows which constructs do not work yet.
- It fails when a change of the extension affects one of them.

When a change fixes a limitation, delete the entry and add the code to the
source file of the language.
