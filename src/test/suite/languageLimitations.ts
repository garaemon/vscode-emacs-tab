/**
 * A line which the extension does not indent in the conventional way. `indent` is the number of
 * spaces which it gives to `line` now.
 */
export interface ILanguageLimitation {
  readonly language: string;
  readonly behavior: string;
  readonly issueNumber: number;
  readonly previousLines: string;
  readonly line: string;
  readonly indent: number;
}

/**
 * Current behavior which differs from the convention of the language. If a change of the extension
 * fixes one of them, move the code to test-fixtures/.
 */
export const LANGUAGE_LIMITATIONS: readonly ILanguageLimitation[] = [
  {
    language: 'java',
    behavior: 'does not indent the arguments that follow a line with arguments',
    issueNumber: 53,
    previousLines: 'foo(a,',
    line: 'b);',
    indent: 0,
  },
  {
    language: 'javascriptreact',
    behavior: 'does not indent the children of JSX elements',
    issueNumber: 57,
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'typescriptreact',
    behavior: 'does not indent the children of JSX elements',
    issueNumber: 57,
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'php',
    behavior: 'closes switch one level too deep',
    issueNumber: 55,
    previousLines: 'switch ($a) {\n    case 1:\n        foo();',
    line: '}',
    indent: 4,
  },
  {
    language: 'python',
    behavior: 'keeps else as deep as the previous statement',
    issueNumber: 60,
    previousLines: 'if a:\n    b()',
    line: 'else:',
    indent: 4,
  },
  {
    language: 'python',
    behavior: 'does not indent the body after a multi-line signature',
    issueNumber: 60,
    previousLines: 'def foo(\n    a,\n):',
    line: 'return a',
    indent: 0,
  },
  {
    language: 'clojure',
    behavior: 'does not indent the body of forms',
    issueNumber: 61,
    previousLines: '(defn add [a b]',
    line: '(+ a b))',
    indent: 0,
  },
  {
    language: 'coffeescript',
    behavior: 'does not indent the body of functions',
    issueNumber: 61,
    previousLines: 'square = (x) ->',
    line: 'x * x',
    indent: 0,
  },
  {
    language: 'coffeescript',
    behavior: 'does not indent the body of if',
    issueNumber: 61,
    previousLines: 'if ready',
    line: 'start()',
    indent: 0,
  },
  {
    language: 'dockerfile',
    behavior: 'does not indent continued lines',
    issueNumber: 53,
    previousLines: 'RUN apt-get update && \\',
    line: 'apt-get install -y git',
    indent: 0,
  },
  {
    language: 'fsharp',
    behavior: 'does not indent the body of let',
    issueNumber: 61,
    previousLines: 'let add a b =',
    line: 'a + b',
    indent: 0,
  },
  {
    language: 'handlebars',
    behavior: 'does not indent the children of elements',
    issueNumber: 57,
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'handlebars',
    behavior: 'does not indent the body of blocks',
    issueNumber: 57,
    previousLines: '{{#if foo}}',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'makefile',
    behavior: 'does not indent recipes',
    issueNumber: 61,
    previousLines: 'all: foo',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'markdown',
    behavior: 'keeps list items at the same level',
    issueNumber: 60,
    previousLines: '- a',
    line: '- b',
    indent: 0,
  },
  {
    language: 'jade',
    behavior: 'does not indent the children of elements',
    issueNumber: 57,
    previousLines: 'div',
    line: 'p foo',
    indent: 0,
  },
  {
    language: 'razor',
    behavior: 'does not indent the children of elements',
    issueNumber: 57,
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'restructuredtext',
    behavior: 'does not indent the body of directives',
    issueNumber: 61,
    previousLines: '.. note::',
    line: 'foo',
    indent: 0,
  },
  {
    language: 'xml',
    behavior: 'does not indent the children of elements',
    issueNumber: 57,
    previousLines: '<a>',
    line: '<b>c</b>',
    indent: 0,
  },
  {
    language: 'yaml',
    behavior: 'keeps keys as deep as the previous line',
    issueNumber: 60,
    previousLines: 'a:\n  b: 1',
    line: 'c:',
    indent: 2,
  },
];
