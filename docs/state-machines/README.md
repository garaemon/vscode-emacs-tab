# State machines

A state machine decides the indent for these languages:

- C, C++, Objective-C, CUDA, and HLSL
- JavaScript and TypeScript, including JSX and TSX
- Java, C#, Go, Rust, Dart, Swift, Groovy, and PHP
- Shell scripts

The other languages still use the regular expressions of VS Code.

## Diagrams

`npm run docs:state-machines` draws these diagrams from the transition tables
that the extension runs. A test fails if a diagram differs from its table.

- "any state with code" stands for every state that reads code, not a string or
  a comment.
- An arrow is a token that opens a state. A closing token goes back to the state
  that was open before, and has no arrow.

### C, C++, Objective-C, CUDA, and HLSL

[cpp.md](cpp.md) lists the tokens that leave each state.

<!-- begin diagram: cpp -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> lineComment: #47;#47; before a line break after a backslash
    anyCode --> blockComment: #47;#42;
    anyCode --> directive: #35;if<br/>#35;else<br/>#35;endif<br/>#35;
    anyCode --> rawString: R#34;#40;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> switchBody: switch #40;#41; #123;
    anyCode --> namespace: namespace #123;
    anyCode --> list: #61; #123;
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: #58;
    caseBody --> caseLabel: case
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    directive --> blockComment: #47;#42;
```

<!-- end diagram: cpp -->

### JavaScript, JSX, and TSX

[javascript.md](javascript.md) lists the tokens that leave each state.

- `tag` is a tag that is not finished, and `children` is the inside of an
  element. `<a>` opens `tag`, and its `>` turns the state into `children`.
- [tree-sitter](https://tree-sitter.github.io/) decides which `<` opens a tag. See
  [Tags of JSX](#tags-of-jsx).

<!-- begin diagram: javascript -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> tag: #60;a
    anyCode --> blockComment: #47;#42;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> template: #96;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> switchBody: switch #40;#41; #123;
    anyCode --> block: #61;#62; #123;<br/>declaration #123;<br/>#123;
    anyCode --> object: #61; #123;
    object --> object: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: #58;
    caseBody --> caseLabel: case
    parentheses --> object: #123;
    brackets --> object: #123;
    typeArguments --> object: #123;
    hole --> object: #123;
    template --> hole: #36;#123;
    tag --> blockComment: #47;#42;
    tag --> children: #62;
    tag --> attributeString: quote
    tag --> hole: #123;
    tag --> tag: #61;#60;a
    tag --> typeArguments: #60; at the end of a line
    children --> tag: #60;a
    children --> hole: #123;
```

<!-- end diagram: javascript -->

### TypeScript

Files with the extension `.ts` have no JSX, because `<A>b` is a type assertion
there. [typescript.md](typescript.md) lists the tokens that leave each state.

<!-- begin diagram: typescript -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> template: #96;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> switchBody: switch #40;#41; #123;
    anyCode --> block: #61;#62; #123;<br/>declaration #123;<br/>#123;
    anyCode --> object: #61; #123;
    object --> object: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: #58;
    caseBody --> caseLabel: case
    parentheses --> object: #123;
    brackets --> object: #123;
    typeArguments --> object: #123;
    hole --> object: #123;
    template --> hole: #36;#123;
```

<!-- end diagram: typescript -->

### Java

[java.md](java.md) lists the tokens that leave each state.

<!-- begin diagram: java -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> textBlock: #34;#34;#34;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> list: #61; #123;
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
```

<!-- end diagram: java -->

### C#

[csharp.md](csharp.md) lists the tokens that leave each state.

<!-- begin diagram: csharp -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> directive: #35;if<br/>#35;else<br/>#35;endif<br/>#35;
    anyCode --> rawString: #34;#34;#34;
    anyCode --> interpolatedVerbatimString: #36;#64;#34;
    anyCode --> verbatimString: #64;#34;
    anyCode --> interpolatedString: #36;#34;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> list: #61; #123;
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
    hole --> list: #123;
    interpolatedVerbatimString --> hole: #123;
    interpolatedString --> hole: #123;
```

<!-- end diagram: csharp -->

### Go

[go.md](go.md) lists the tokens that leave each state.

<!-- begin diagram: go -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> rawString: #96;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
```

<!-- end diagram: go -->

### Rust

[rust.md](rust.md) lists the tokens that leave each state.

<!-- begin diagram: rust -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> rawString: r#35;#34;
    anyCode --> string: #34;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> block: #123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    blockComment --> blockComment: #47;#42;
```

<!-- end diagram: rust -->

### Dart

[dart.md](dart.md) lists the tokens that leave each state.

<!-- begin diagram: dart -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> rawString: r#39;
    anyCode --> multiLineString: #39;#39;#39;
    anyCode --> string: #39;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> list: #61; #123;
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
    hole --> list: #123;
    string --> hole: #36;#123;
    multiLineString --> hole: #36;#123;
```

<!-- end diagram: dart -->

### Swift

[swift.md](swift.md) lists the tokens that leave each state.

<!-- begin diagram: swift -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> rawString: #35;#34;
    anyCode --> multiLineString: #34;#34;#34;
    anyCode --> string: #34;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
    string --> parentheses: #92;#40;
    multiLineString --> parentheses: #92;#40;
```

<!-- end diagram: swift -->

### Groovy

[groovy.md](groovy.md) lists the tokens that leave each state.

<!-- begin diagram: groovy -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> blockComment: #47;#42;
    anyCode --> multiLineString: #39;#39;#39;
    anyCode --> singleQuoted: #39;
    anyCode --> string: #34;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> list: #61; #123;
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
    hole --> list: #123;
    string --> hole: #36;#123;
    multiLineString --> hole: #36;#123;
```

<!-- end diagram: groovy -->

### PHP

[php.md](php.md) lists the tokens that leave each state.
The machine reads the HTML around the code, but does not indent it. The
extension uses the rules of VS Code for the lines of HTML.

<!-- begin diagram: php -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> document
    anyCode --> html: #63;#62;
    anyCode --> blockComment: #47;#42;
    anyCode --> hereDocument: #60;#60;#60;
    anyCode --> singleQuotedLines: #39;
    anyCode --> doubleQuotedLines: #34;
    anyCode --> alternativeBlock: if #40;#41;#58;
    anyCode --> switchBody: switch #123;
    anyCode --> parentheses: #40;
    anyCode --> brackets: #91;
    anyCode --> typeArguments: #60; at the end of a line
    anyCode --> list: #61; #123;
    anyCode --> block: declaration #123;<br/>#123;
    list --> list: #123;
    parentheses --> list: #123;
    brackets --> list: #123;
    typeArguments --> list: #123;
    switchBody --> caseLabel: case
    caseLabel --> caseBody: end of the label
    caseBody --> caseLabel: case
    document --> file: #60;#63;php
```

<!-- end diagram: php -->

### Shell scripts

[shell.md](shell.md) lists the tokens that leave each state.

<!-- begin diagram: shell -->

```mermaid
stateDiagram-v2
    direction LR
    state "any state with code" as anyCode
    [*] --> file
    anyCode --> escapedQuoted: #36;#39;
    anyCode --> singleQuoted: #39;
    anyCode --> doubleQuoted: #34;
    anyCode --> arithmetic: #36;#40;#40;<br/>#40;#40;
    anyCode --> parentheses: #36;#40;<br/>#40;
    anyCode --> backquotes: #96;
    anyCode --> parameter: #36;#123;
    anyCode --> hereDocument: #60;#60;#45;<br/>#60;#60;
    anyCode --> header: if#44; while#44; for<br/>if#44; while#44; for after an operator
    anyCode --> caseHeader: case<br/>case after an operator
    anyCode --> braces: #123;<br/>#123; after an operator<br/>function #123;
    header --> body: then#44; do
    body --> header: elif
    body --> body: else
    caseHeader --> caseItems: in
    caseItems --> caseClause: pattern#41;
    arithmetic --> arithmeticGroup: #40;
    arithmeticGroup --> arithmeticGroup: #40;
    parameter --> escapedQuoted: #36;#39;
    parameter --> singleQuoted: #39;
    parameter --> doubleQuoted: #34;
    parameter --> arithmetic: #36;#40;#40;
    parameter --> parentheses: #36;#40;
    parameter --> backquotes: #96;
    parameter --> parameter: #36;#123;
    doubleQuoted --> arithmetic: #36;#40;#40;
    doubleQuoted --> parentheses: #36;#40;
    doubleQuoted --> backquotes: #96;
    doubleQuoted --> parameter: #36;#123;
```

<!-- end diagram: shell -->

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

## Tags of JSX

A `<` can start a tag, a comparison, or a type parameter. The extension parses
the lines down to the cursor with tree-sitter, and asks the syntax tree:

```mermaid
flowchart LR
    token["< in the code"] --> tree{"syntax tree"}
    tree -->|"tag"| open["open the state tag"]
    tree -->|"comparison or type"| skip["open nothing"]
    tree -->|"unknown"| table{"rule of the table"}
    table -->|"an expression can start here"| open
    table -->|"otherwise"| skip
```

- The tree does not know a tag without its `>`. The state machine then decides
  alone, so Tab works in code that is not finished.
- `src/syntax/jsxTags.ts` reads the tree. `node` in a rule of the table asks it.
- `scripts/copyGrammars.js` copies the grammars from `node_modules/` to `dist/`.
  They are WebAssembly files, so every operating system uses the same ones.
- If the grammar does not load, the state machine decides alone.

## Change a table

1. Add a sample to `src/test/unit/scopeIndenter.test.ts`.
2. Change the table in `src/indent/languages/`. The comments in
   `src/indent/machine.ts` explain the fields.
3. Run `npm run docs:state-machines`.
4. Run `npm test`.

## Add a language

1. Create a table in `src/indent/languages/`, or reuse one. `bracketLanguage.ts`
   has the parts that the languages with `{}` around blocks share. Register the
   table in `index.ts`.
2. Give a new table a section with a place for its diagram under
   [Diagrams](#diagrams), and run `npm run docs:state-machines`.
3. Add the grammar of the language to `src/test/unit/syntaxTree.test.ts`, if
   `@vscode/tree-sitter-wasm` has one.
4. If the syntax is not like C, describe it in `src/test/unit/codeGenerator.ts`
   for the random input.
5. Extend the file of the language in `test-fixtures/`.
