# State machines

A state machine decides the indent for C, C++, Objective-C, JavaScript, and
TypeScript. The other languages still use the regular expressions of VS Code.

These documents are generated from the transition tables:

- [C, C++, and Objective-C](cpp.md)
- [JavaScript and TypeScript](javascript.md)

## How Tab works

```mermaid
flowchart LR
    table["Transition table<br/>languages/*.ts"] --> scanner
    table --> diagram["Diagram<br/>docs/state-machines/"]
    lines["Lines above the cursor"] --> scanner["lineScanner.ts<br/>reads line by line"]
    scanner -->|"open frames"| indenter["scopeIndenter.ts"]
    current["Line of the cursor"] --> indenter
    indenter -->|"base line and levels"| extension["extension.ts<br/>edits the line"]
```

- **Frame:** a bracket, a string, or a comment that is open. The frames form a
  stack, so the machine can read code inside a string inside code.
- **Statement:** each frame remembers the code of its current statement. Closed
  brackets in it are shortened, so `if (a &&` and `b)` in two lines read as
  `if ()`.
- **Decision:** the indent is relative to another line, not to the first
  column. A statement follows the one before it in the same frame. The first
  statement of a frame is one level deeper than the line that opens the frame.
  A file with another style, such as an indented `namespace`, keeps its style.

The decision does not depend on the lines below, or on the current indent of the
line.

## Change a table

1. Add a sample to `src/test/unit/scopeIndenter.test.ts`.
2. Change the table in `src/indent/languages/`. The comments in
   `src/indent/machine.ts` explain the fields.
3. Run `npm run docs:state-machines`.
4. Run `npm test`.

## Add a language

1. Create a table, or reuse one, in `src/indent/languages/index.ts`.
2. Add the grammar of the language to `src/test/unit/syntaxTree.test.ts`, if
   `@vscode/tree-sitter-wasm` has one.
3. Extend the file of the language in `test-fixtures/`.
