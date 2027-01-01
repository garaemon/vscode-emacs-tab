# Significant indent: Python, YAML, Markdown, and makefiles

The indent is a part of the syntax in these languages. The same line is correct at several
depths, so Tab cannot know the right one:

```python
if a:
    if b:
        c()
d()    # The depth can be 8, 4, or 0.
```

The first Tab chooses the most likely depth. Each further Tab goes to the next depth:

```mermaid
flowchart LR
    start["d() at any depth"] -->|Tab| first["depth 8<br/>after c()"]
    first -->|Tab| second["depth 4<br/>after if b"]
    second -->|Tab| third["depth 0<br/>after if a"]
    third -->|Tab| first
```

## How Tab finds the depths

The other languages use the tree of the whole file without its indents. That does not work
here, because the parser needs the indents. The indent of the code below also depends on the
line. So the extension reads only the code above the line:

```mermaid
flowchart LR
    above["Lines above<br/>with their indents"] -->|tree-sitter| tokens[Tokens]
    tokens -->|read in order| state["Open brackets and<br/>enclosing lines"]
    state -->|first rule that applies| first["Depth for<br/>the first Tab"]
    state -->|less deep lines| further["Depths for<br/>further Tabs"]
```

The first rule that applies decides the depth for the first Tab:

| Position of the line | Depth |
| --- | --- |
| In a string, in a YAML text after `\|` or `>`, or in a code block of Markdown | As deep as the line above |
| At the end of a fenced code block | As deep as its start |
| In a bracket | As deep as the first line in the bracket, or aligned with the code behind the bracket, or one level deeper |
| After a `\` in Python or a makefile | One level deeper, or as deep as the line above if that one also continues |
| `else`, `elif`, `except`, `finally`, `case`, `endif`, or `endef` | As deep as the nearest line that can own it |
| A target, a variable, or a directive in a makefile, or a heading in Markdown | As deep as the nearest line of this kind |
| After a `:` at the end of a statement, or after a target | One level deeper |
| A list item, such as `-` | As deep as the nearest item |
| After `return`, `raise`, `break`, `continue`, or `pass` | As deep as the block around it |
| Other lines | As deep as the statement above, or as the contents of the item above |

A comment above the line changes the depth if it is in the new block, or less deep than the
statement.

Tab on a selection moves all lines together. The first line gets the depth of the first Tab.

## Incomplete code

An error in the code above must not change the depth of later statements:

- A line that is not deeper than the statement around a bracket ends the bracket. So a missing
  `)` affects only its own statement.
- The parser skips lines after some errors. If the last lines have no tokens, the extension
  parses them again without the lines above them. It does so at most seven times.

## Code

| File in `src/significant-indent/` | Purpose |
| --- | --- |
| `languages.ts` | The table of each language |
| `rules.ts` | The type of a table. Its comments explain the fields |
| `codeAbove.ts` | Parses the code above, and finds the open brackets and the statements |
| `indentCandidates.ts` | The rules in the table above |

To change a rule, add a sample to `src/test/unit/significantIndent.test.ts` first.
