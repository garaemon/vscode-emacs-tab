# General Instructions

## Coding Style

### Function Length

Keep functions shorter than 90 lines.

### Naming

- Always start functions and methods with verbs.
- Always use descriptive names for variables.

### Immutability

- Do not reassign variables unless there is a specific reason. Prefer introducing new variables.
- Always use `const`-like qualifiers when available (`const` in JS/TS/C++, `final` in Java/Dart, `let` in Swift/Rust, `val` in Kotlin, etc.).

### Inheritance

Avoid class inheritance. Do not use inheritance to reduce duplicated code. Prefer composition (ownership) over inheritance for code reuse.

Exceptions:

- Libraries require inheritance.
- You need inheritance of types.

### Type-Driven Development

Design the types first, and let the type checker keep the program sound. Treat a type error as a design signal, not an obstacle to silence.

- Define the data types and function signatures before you write the function bodies.
- Define a named type for every record. Do not bundle related values in a tuple, a pair, or a loosely typed map, such as a multi-value return or `dict[str, Any]`.
- Give every field a name and a precise type.
- Make illegal states unrepresentable. Model each state as its own type, and combine them with a sum type (tagged union, `enum` with payload, sealed class) instead of a record with optional fields that are valid only in some states.
- Wrap a primitive in a domain type when mixing it up is a bug, such as a user ID versus an order ID, or meters versus seconds.
- Parse, do not validate. Convert untyped input, such as JSON, command-line arguments, or environment variables, into a typed value at the boundary where it enters the program. Pass only the typed value inward.
- Avoid escape hatches, such as `Any`, `interface{}`, `unknown` casts, `as`, `void*`, and unchecked casts. Narrow the type instead.
- Match a sum type exhaustively, so that the compiler reports every branch you forget when you add a variant.

A tuple is still fine for a homogeneous sequence, or for an API that requires one.

### Formatting

Do not add trailing spaces.

## Comments

### Principle

Prefer self-documenting code over comments. Use descriptive variable and function names to eliminate the need for "what" comments. Comments should focus on "why", not "what".

- BAD: `int n = 3; // number of retries`
- GOOD: `int maxRetryCount = 3;`
- BAD: `// Loop through users` or `// Initialize the counter`
- GOOD: `// Retry up to 3 times because the upstream API is flaky under load.`

Every comment must add precision or intuition:

- Precision: a detail the code cannot express, such as units, valid ranges, invariants, or lifetimes.
- Intuition: the reason, the trade-off, or a higher-level model of the code.

A comment that adds neither is noise. Delete it.

### Order

Lead with whatever the reader cannot recover from the code.

- When the code states its own effect, write only the reason.
- When the call hides its effect, such as a registration, a property assignment, or a framework hook, state the effect in one sentence, then the reason. That sentence translates the call instead of repeating it, so it is not the redundant "what" that [Principle](#principle) rejects.
- Never make the reader hold a reason in mind before knowing what it justifies.
- BAD: `// The prompt on every visit is tedious.` above a call whose effect the reader cannot see.
- GOOD: `// Accept a list of strings from .dir-locals.el without confirmation. Emacs otherwise prompts on every visit.`

### Volume

Comments spend the reader's attention. Spend it on the few places that need it.

- Write at most one comment per 10 lines of ordinary code.
- Never attach a comment to every line, every block, or every field.
- Keep a standalone comment to 3 lines or fewer. Put longer explanations in the doc comment or a design doc.
- If a function needs many comments to follow, split the function or rename its variables instead.

### When to Comment

Add comments for: non-obvious business logic, workarounds, implicit assumptions, and performance trade-offs.
Do not add comments to self-explanatory code. Clear naming and types are preferred over comments.

Always comment these cases:

- Bug fixes and workarounds. State the bug, and link the issue.
- Unidiomatic code. Explain it so that nobody "fixes" it back.
- Copied code. Link the original source.
- Incomplete work. Write `TODO(<owner>): <what is missing>`, and link the issue.

### Never Write These Comments

- Comments that restate the code or repeat the identifier names.
- Changelog comments, such as `// Now uses the new API` or `// Added error handling`. Git records history.
- Comments about the task or the conversation, such as `// As requested` or `// Per review feedback`.
- Banner or divider comments, such as `// ===== Helpers =====`.
- Commented-out code. Delete it. Git remembers it.
- Vague claims, such as `// for performance` or `// handle edge cases`. Name the actual case.
- Digressions. Cut any fact that does not change how the reader reads or edits this code, however interesting the fact is. Background about the tool, the history, or the alternatives you rejected belongs in a design doc, unless a reader is likely to try one of those alternatives here.

### Wording

- Use different words from the name of the entity you describe. Repeating the name adds nothing.
- Name the subject of every sentence. A pronoun such as "it" or "this" that points back at the previous sentence reads as ambiguous the moment a comment covers two subjects.
- Name the specific system, failure, or constraint. Prefer `// S3 returns 404 for a few seconds after a PUT.` over `// Handle eventual consistency.`
- Standalone comments must be full sentences. Inline comments (end of line) should be short fragments.
- When a comment contains multiple related sentences, prefer a list over a run-on paragraph. See [Technical Writing](#technical-writing).

### Format

- Put a standalone comment on its own line above the code, indented to the same level as that code.
- Put one space after the comment marker.
- Wrap comment lines at the file's line-length limit, or at 80 columns when the project sets none. A URL may exceed the limit.

### Doc Comments

Document all exported/public functions and types with doc comments (e.g., JSDoc, GoDoc, docstring).

- Start with one sentence that tells the caller what the function returns or does.
- Document what the signature cannot say: units, error conditions, side effects, ownership, and valid ranges.
- Skip parameter lines that only repeat the parameter name.

### Maintenance

- Update or delete nearby comments whenever you change the code they describe. A stale comment misleads the reader worse than no comment.
- If you cannot write a clear comment, the code is probably unclear. Fix the code first.

## Technical Writing

Follow Google's [Technical Writing](https://developers.google.com/tech-writing) style in all prose: README, design docs, PR descriptions, commit messages, doc comments, and code comments. Always apply these core rules:

- Express one idea per sentence, and keep sentences short.
- Prefer active voice and strong verbs over passive voice.
- Replace a run-on paragraph of related items with a bulleted or numbered list.
- Introduce each list with a sentence that ends in a colon, and keep items parallel.

Keep every explanation short and easy to scan. This rule also covers replies in the chat:

- Lead with a one-sentence summary.
- Put parallel facts in a bulleted list, one fact per bullet.
- Cut details the reader does not need, or link to the document that holds them.
- When you add a fact to existing prose, add a bullet instead of extending a sentence.

For the full checklist (word choice, pronouns, paragraphs, lists and tables, audience), load the `technical-writing` skill.

## Diagrams

### Documents

A reader understands a picture faster than a paragraph. Add a diagram when a document explains one of these subjects:

- A visible behavior, such as how a command changes its input.
- A process with several steps.
- States, or components that interact.

Follow these rules for each diagram:

- Show the states from left to right, such as the original state, the action, and the result. Label each arrow with the action.
- Use a short, concrete example, and highlight the part that matters.
- Draw one diagram per behavior, and put it directly under the heading of that behavior. Keep the exact conditions in the text.
- Use Mermaid for a flowchart, a sequence, or a state machine. Use an SVG file for a picture that Mermaid cannot draw, such as code before and after a change.
- Give an SVG file a solid background, so that it is readable in light and dark themes. Describe the picture in its alt text.
- Render the diagram and look at it before you commit it.
- Update the diagram in the same pull request as the behavior it shows.

### Pull Request Descriptions

A diagram is recommended, not required, in a pull request description. Add one when it shows the change faster than text.

- Prefer a Mermaid block or a before/after code block, because GitHub renders both without an image file.
- To show an image from the repository, use an absolute URL that contains the commit hash. A relative path does not work in a description.
- Skip the diagram for a small or obvious change.

## Development Workflow

### Approach

Implement top-down: start with the overall structure and high-level functions first, even if the internals are empty stubs. Fill in the details afterward. Do not start from low-level details.

### Incremental Development

Don't implement many things at once. Always compile programs or run test codes after you modify the code.

### Branching

Make a branch first before you modify the code if you are on the default branch.

### Bug Reproduction

When the user reports an error or bug, first try to reproduce it with automated code (a script or a failing test) before attempting a fix. Once reproduced, add the reproduction as a test eventually, so the bug stays covered by the test suite.

### PR

Before you make a PR, always run tests including linters. Ignore test programs in linter.

### PR Description Content

Introduce every key type that the PR adds, such as a class, struct, enum, protocol, or module that holds state or makes decisions. Give each one a bullet with its name and its role, so that the reviewer can follow the design before reading the diff. Skip test classes and private helpers.

### PR Granularity

Keep one feature per PR.

- Add one option per PR. For example, two new command-line options go to two separate PRs.
- Combine features in one PR only when they are closely related or cannot be separated, such as an option that depends on another new option.
- When a task contains several features, split it into a series of PRs instead of one large PR.

### PR Description Updates

Fetch the current PR description right before you update it, for example with `gh pr view <number> --json body -q .body`. Never rewrite it from your own earlier copy.

- Humans and other agents may have edited the description since you last read it.
- Uploaded images and attachments live only as links in the description. Overwriting the body with a stale copy drops those links for good.
- Edit the fetched body in place, and keep every part you do not intend to change, including image links, checklists, and sections others added.

## Git

### Branch Naming

Add YYYY.MM.DD- prefix to the branch name.

### Staging

Do not use `git add .`. Specify files to add to git explicitly always.

### Commit Granularity

- Think about commit units at the hunk level, not the file level.
- When one file contains changes for different purposes, split them into separate commits with `git add -p` (or `git apply --cached` with a partial patch).
- Group hunks by purpose: one logical change per commit (e.g., a refactor and a feature change must not share a commit even if they touch the same file).

### Commit and PR Language

Use English for commit messages and pull request descriptions.

## Response Language

Answer in Japanese even if the user uses English. Use Japanese for the following too:

- Todo items.
- Implementation plans, including plan mode output.
- Crit review comments and replies, such as `crit comment` text.

## File Content

Do not include Japanese in files.

## Testing Conventions

### TDD Workflow

- Always write failing tests BEFORE implementation
- Use AAA pattern: Arrange-Act-Assert
- One assertion per test when possible
- Test names describe behavior: "should_return_empty_when_no_items"

### Test-First Rules

- When I ask for a feature, write tests first
- Tests should FAIL initially (no implementation exists)
- Only after tests are written, implement minimal code to pass
