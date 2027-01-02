# Syntax trees

The extension parses these languages with
[tree-sitter](https://tree-sitter.github.io/):

- JavaScript and TypeScript, including JSX and TSX
- C, C++, Objective-C, CUDA, and HLSL
- Java, C#, Go, Rust, and PHP
- Dart, Swift, and Groovy
- Shell scripts
- CSS, SCSS, and Less
- JSON, Lua, and R
- Julia, Clojure, and Dockerfile
- Ruby, Perl, and PowerShell
- HTML, Handlebars, and XML
- Python, YAML, Markdown, and makefiles

A table of rules then maps the nodes of the syntax tree to an indent.

## Priority: easy maintenance

Easy maintenance is the most important goal of the indent logic. It comes before
a small gain in accuracy or in the size of the package.

That is why the extension uses tree-sitter:

- The extension does not have to know the syntax of a language. The community of
  tree-sitter maintains the grammars, including strings, comments, and new syntax.
- A language needs only a short list of node names. A state machine would need
  regular expressions for every token that opens or closes something.
- All languages share the code that finds the indent, so a fix there helps all of
  them.

The choice has a price:

- The accuracy is about the same as before, not better.
- Less uses the grammar of SCSS, because the packages have no grammar for Less. The parser
  finds errors in complete Less code, but the brackets in the `ERROR` nodes are enough.
- The package is larger, because it contains a grammar for each syntax.
- An error in the code can change how tree-sitter reads other lines, even lines
  above the error. The tests with
  [incomplete code](../testing.md#incomplete-code) limit this effect.

Follow these rules to keep the logic easy to maintain:

- Describe a language only with its table. Do not add a condition for one language
  to the shared code.
- Do not add a second way to indent a language, such as a fallback. Python, YAML,
  Markdown, and makefiles have [their own way](significant-indent.md), because their indent is a
  part of the syntax.
- Leave a rare construct as a
  [known limitation](../testing.md#known-limitations) if it needs complex code.

## How Tab works

```mermaid
flowchart LR
    lines["Lines without<br/>their indents"] -->|tree-sitter| tree[Syntax tree]
    tree -->|start of the line| node[Innermost node<br/>around the line]
    node -->|rule for the node| decision["Indent relative to<br/>a line above"]
    node -->|no rule applies| outer[Node around it]
    outer --> node
```

- The indent is relative to another line, not to the first column. The other lines
  of a file can have another style.
- The parser does not see the indents, so the current indent of a line never
  affects the result.
- The rules use the whole file, because code below the line can complete a
  statement.

These documents show the rules as a diagram, with an example:

- [javascript.md](javascript.md)
- [cpp.md](cpp.md)
- [objective-c.md](objective-c.md)
- [java.md](java.md)
- [csharp.md](csharp.md)
- [go.md](go.md)
- [rust.md](rust.md)
- [php.md](php.md)
- [dart.md](dart.md)
- [swift.md](swift.md)
- [groovy.md](groovy.md)
- [shellscript.md](shellscript.md)
- [css.md](css.md)
- [json.md](json.md)
- [clojure.md](clojure.md)
- [dockerfile.md](dockerfile.md)
- [julia.md](julia.md)
- [lua.md](lua.md)
- [r.md](r.md)
- [ruby.md](ruby.md)
- [perl.md](perl.md)
- [powershell.md](powershell.md)
- [handlebars.md](handlebars.md)
- [html.md](html.md)
- [xml.md](xml.md)
- [significant-indent.md](significant-indent.md) for Python, YAML, Markdown, and makefiles

`npm run docs:indent-rules` draws the diagrams from the table that the extension
runs. A test fails if a diagram differs from its table.

## Incomplete code

Code is rarely complete while the user types. tree-sitter puts the parts that it
does not understand in `ERROR` nodes:

```mermaid
flowchart LR
    code["if (a) {<br/>b("] -->|tree-sitter| error["ERROR: if, (a), {, b, ("]
    error -->|read the brackets in order| open["{ and ( are open"]
    open --> decision["The next line is one level<br/>deeper than the line of ("]
```

- An `ERROR` node keeps its tokens in order, so the open brackets, tags, and labels
  are known. `openings.ts` lists them.
- The brackets of a pair can be in different `ERROR` nodes. `errorNodes.ts` puts
  the nodes together first.
- The parser can add a missing `}` directly after its `{`. The lines after it still belong
  to the block.
- A header without parentheses can have several lines, such as `guard let a = b,` in Swift.
  The `headers` field lists the words that start one.
- A blank line has no token. If the code has an error, the extension parses it again
  with a word in that line.
- The parser reads a comment or a template string without its end as code. If the
  characters in `textDelimiters` show that an end can be missing, the extension parses
  the code again with the end after the last line.
- Parsing takes most of the time, so code with an error is parsed again only in these
  two cases. Each line of a long list reads the same parent node, so `openings.ts` and
  `errorNodes.ts` keep their results for each node.

## Preprocessor

The grammars of C, C++, and C# expect complete statements between `#if` and `#endif`.
Real code often has only a part of a statement there, such as a second `if (b) {`.
So the extension parses one branch at a time:

```mermaid
flowchart LR
    code["#if A<br/>if (a) {<br/>#else<br/>if (b) {<br/>#endif<br/>c(); }"]
    code -->|keep the first branch| first["if (a) {<br/>c(); }"]
    code -->|keep the second branch| second["if (b) {<br/>c(); }"]
    first -->|tree-sitter| firstIndent["Indent of if (a) and c()"]
    second -->|tree-sitter| secondIndent["Indent of if (b)"]
```

- Tab puts a directive at the first column. Only `#region` in C# is as deep as the code.
- A selection needs one more parse for each further branch that it contains. A single
  line needs only its own branch.
- A line with nothing but a macro, such as `Q_OBJECT`, has no `;` in C and C++. The
  parser sees a blank line instead, because the macro would break the tree.

`directives.ts` finds the branches and the macros. The `directives` field of a table
describes how they look.

## Code

The code is in `src/tree-indent/`, and does not know VS Code:

| File | Purpose |
| --- | --- |
| `languages/` | The table of each syntax, and the languages that use it |
| `indentRules.ts` | The type of a table. Its comments explain the fields |
| `treeIndenter.ts` | The entry point. It parses the lines, and handles strings and comments |
| `directives.ts` | The branches of `#if`, and the macros |
| `placement.ts` | The rules for complete code |
| `errorPlacement.ts`, `errorNodes.ts` | The rules for `ERROR` nodes |
| `openings.ts`, `statements.ts` | The open brackets and the statements around a node |
| `forms.ts` | The lists of Clojure, whose lines align with an element |
| `lineContext.ts`, `syntaxNode.ts` | The types and the positions that the other files share |

`src/significant-indent/` holds the code for
[languages with a significant indent](significant-indent.md#code).

`src/syntax/parsers.ts` loads the grammars. `scripts/copyGrammars.js` copies them
from `node_modules/` to `dist/`. Most of them come from `@vscode/tree-sitter-wasm`. The other
ones come from the `@lumis-sh/wasm-*` packages, whose versions are fixed in `package.json`. They are WebAssembly files, so every operating
system uses the same ones. If a grammar does not load, Tab uses the regular
expressions of VS Code.

## Change a rule

1. Add a sample to `src/test/unit/treeIndenter.test.ts` for JavaScript, or to
   `treeLanguages.test.ts` for another language.
2. Look at the tree of the sample in the
   [playground](https://tree-sitter.github.io/tree-sitter/7-playground.html).
3. Change the table in `src/tree-indent/languages/`.
4. Run `npm run docs:indent-rules`.
5. Run `npm test`.

## Add a language

1. Add the grammar to `scripts/copyGrammars.js`.
2. Create a table in `src/tree-indent/languages/`, or reuse one. Start with
   `...BRACKET_RULES`, and add only what the language needs. Register the table in
   `index.ts`.
3. Add samples to `src/test/unit/treeLanguages.test.ts`.
4. Add the table to `src/tools/indentRuleDocuments.ts`, and run
   `npm run docs:indent-rules`.
5. Add real code to `src/test/unit/incompleteCode.test.ts`.
6. Extend the file of the language in `test-fixtures/`.
