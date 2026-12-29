/**
 * A line which the extension does not indent in the conventional way. `indent` is the number of
 * spaces which it gives to `line` now.
 */
export interface ILanguageLimitation {
  readonly language: string;
  readonly behavior: string;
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
    language: 'c',
    behavior: 'does not indent the body of case',
    previousLines: 'switch (a) {\n    case 1:',
    line: 'foo();',
    indent: 4,
  },
  {
    language: 'c',
    behavior: 'keeps case as deep as the previous statement',
    previousLines: 'switch (a) {\n    case 1:\n        break;',
    line: 'default:',
    indent: 8,
  },
  {
    language: 'cpp',
    behavior: 'indents access specifiers like members',
    previousLines: 'class Foo {',
    line: 'public:',
    indent: 4,
  },
  {
    language: 'cpp',
    behavior: 'indents the body of namespace',
    previousLines: 'namespace a {',
    line: 'struct Foo {',
    indent: 4,
  },
  {
    language: 'javascript',
    behavior: 'does not indent the body of case',
    previousLines: 'switch (a) {\n    case 1:',
    line: 'foo();',
    indent: 4,
  },
  {
    language: 'javascript',
    behavior: 'keeps case as deep as the previous statement',
    previousLines: 'switch (a) {\n    case 1:\n        break;',
    line: 'default:',
    indent: 8,
  },
  {
    language: 'javascriptreact',
    behavior: 'does not indent the children of JSX elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'typescriptreact',
    behavior: 'does not indent the children of JSX elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'typescript',
    behavior: 'does not indent the members of a multi-line union',
    previousLines: 'type Foo =',
    line: '| Bar',
    indent: 0,
  },
  {
    language: 'swift',
    behavior: 'does not indent the body of closures with parameters',
    previousLines: 'foo.forEach { a in',
    line: 'print(a)',
    indent: 0,
  },
  {
    language: 'php',
    behavior: 'closes switch one level too deep',
    previousLines: 'switch ($a) {\n    case 1:\n        foo();',
    line: '}',
    indent: 4,
  },
  {
    language: 'python',
    behavior: 'keeps else as deep as the previous statement',
    previousLines: 'if a:\n    b()',
    line: 'else:',
    indent: 4,
  },
  {
    language: 'python',
    behavior: 'does not indent the body after a multi-line signature',
    previousLines: 'def foo(\n    a,\n):',
    line: 'return a',
    indent: 0,
  },
  {
    language: 'shellscript',
    behavior: 'does not indent the body of if',
    previousLines: 'if [ -n "$1" ]; then',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'shellscript',
    behavior: 'does not indent the body of for',
    previousLines: 'for i in 1 2; do',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'shellscript',
    behavior: 'does not indent the patterns of case',
    previousLines: 'case $1 in',
    line: 'a)',
    indent: 0,
  },
  {
    language: 'groovy',
    behavior: 'does not indent the body of closures with parameters',
    previousLines: 'foo.each { it ->',
    line: 'println it',
    indent: 0,
  },
  {
    language: 'clojure',
    behavior: 'does not indent the body of forms',
    previousLines: '(defn add [a b]',
    line: '(+ a b))',
    indent: 0,
  },
  {
    language: 'coffeescript',
    behavior: 'does not indent the body of functions',
    previousLines: 'square = (x) ->',
    line: 'x * x',
    indent: 0,
  },
  {
    language: 'coffeescript',
    behavior: 'does not indent the body of if',
    previousLines: 'if ready',
    line: 'start()',
    indent: 0,
  },
  {
    language: 'dockerfile',
    behavior: 'does not indent continued lines',
    previousLines: 'RUN apt-get update && \\',
    line: 'apt-get install -y git',
    indent: 0,
  },
  {
    language: 'fsharp',
    behavior: 'does not indent the body of let',
    previousLines: 'let add a b =',
    line: 'a + b',
    indent: 0,
  },
  {
    language: 'handlebars',
    behavior: 'does not indent the children of elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'handlebars',
    behavior: 'does not indent the body of blocks',
    previousLines: '{{#if foo}}',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'makefile',
    behavior: 'does not indent recipes',
    previousLines: 'all: foo',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'markdown',
    behavior: 'keeps list items at the same level',
    previousLines: '- a',
    line: '- b',
    indent: 0,
  },
  {
    language: 'jade',
    behavior: 'does not indent the children of elements',
    previousLines: 'div',
    line: 'p foo',
    indent: 0,
  },
  {
    language: 'razor',
    behavior: 'does not indent the children of elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'restructuredtext',
    behavior: 'does not indent the body of directives',
    previousLines: '.. note::',
    line: 'foo',
    indent: 0,
  },
  {
    language: 'xml',
    behavior: 'does not indent the children of elements',
    previousLines: '<a>',
    line: '<b>c</b>',
    indent: 0,
  },
  {
    language: 'yaml',
    behavior: 'keeps keys as deep as the previous line',
    previousLines: 'a:\n  b: 1',
    line: 'c:',
    indent: 2,
  },
];
