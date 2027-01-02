import * as fc from 'fast-check';
import { INDENT_WIDTH } from './indentLines';

/** How a language writes the statements that the generator prints. */
interface ISyntax {
  /** The lines before the code. */
  readonly prologue: readonly string[];
  /** The function around the code, or null if the statements can be outside a function. */
  readonly wrapper: IBlock | null;
  readonly simpleStatements: readonly string[];
  /** The statement at the end of each body, or null if a body can be empty. */
  readonly bodyEnd: string | null;
  /** Statements with a body, except for "if" and "switch". */
  readonly blocks: readonly IBlock[];
  /** null if the language has no such statement. */
  readonly ifStatement: IIfSyntax | null;
  /** null if the language has no such statement. */
  readonly switchStatement: ISwitchSyntax | null;
  /** A control statement whose body is the next statement. null if the body needs brackets. */
  readonly bracelessHeader: string | null;
}

interface IBlock {
  readonly start: string;
  readonly end: string;
}

interface IIfSyntax {
  readonly firstLine: string;
  readonly secondLine: string;
  /** The depth of the second line of the header. */
  readonly conditionLevels: number;
  readonly elseLine: string;
  readonly end: string;
}

interface ISwitchSyntax {
  readonly start: string;
  readonly caseLevels: number;
  readonly createCaseLine: (index: number) => string;
  /** The last line of each case, or null if the next case ends the previous one. */
  readonly caseEnd: string | null;
  readonly end: string;
}

const C_IF: IIfSyntax = {
  firstLine: 'if (a &&',
  secondLine: 'b) {',
  conditionLevels: 1,
  elseLine: '} else {',
  end: '}',
};

const C_SWITCH: ISwitchSyntax = {
  start: 'switch (a) {',
  caseLevels: 1,
  createCaseLine: (index) => `case ${index}:`,
  caseEnd: null,
  end: '}',
};

const C_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements:
    ['a();', 'b = "}{(";', "c = '[';", '// } {', '/* ( */ d();', 'e(1, [2]);'],
  bodyEnd: null,
  blocks: [
    { start: 'if (a) {', end: '}' },
    { start: 'while (b) {', end: '}' },
    { start: 'for (;;) {', end: '}' },
    { start: 'do {', end: '} while (a);' },
  ],
  ifStatement: C_IF,
  switchStatement: C_SWITCH,
  bracelessHeader: 'while (a)',
};

const PHP_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  prologue: ['<?php'],
  simpleStatements:
    ['a();', '$b = "}{(";', "$c = '[';", '// } {', '# (', '/* ( */ d();', 'e(1, [2]);'],
};

const GO_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  simpleStatements: ['a()', 'b = "}{("', "c = '['", '// } {', 'd := []int{1, 2}', 'e(1, `{`)'],
  blocks: [
    { start: 'if a := b(); a {', end: '}' },
    { start: 'for i := range c {', end: '}' },
    { start: 'go func() {', end: '}()' },
  ],
  ifStatement: { ...C_IF, firstLine: 'if a &&', secondLine: 'b {' },
  switchStatement: { ...C_SWITCH, start: 'switch a {', caseLevels: 0 },
  bracelessHeader: null,
};

const RUST_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  simpleStatements:
    ['a();', 'b = "}{(";', "c = '[';", '// } {', "d::<'a>();", 'e(r#"{"#);', '#[f]'],
  blocks: [
    { start: 'loop {', end: '}' },
    { start: 'if let Some(a) = b {', end: '}' },
    { start: 'fn a<T>() -> B {', end: '}' },
  ],
  ifStatement: { ...C_IF, firstLine: 'if a(' },
  switchStatement: {
    ...C_SWITCH, start: 'match a {', createCaseLine: (index) => `${index} => {`, caseEnd: '}',
  },
  bracelessHeader: null,
};

const SWIFT_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  simpleStatements: ['a()', 'b = "}{("', 'c = "\\(d("["))"', '// } {', 'e(1, [2])', 'f = g!'],
  blocks: [
    { start: 'if let a = b, c {', end: '}' },
    { start: 'a.forEach { b in', end: '}' },
    { start: 'func a() -> B {', end: '}' },
  ],
  ifStatement: { ...C_IF, firstLine: 'if let a = b,', secondLine: 'c {' },
  bodyEnd: 'break',
  switchStatement: { ...C_SWITCH, start: 'switch a {', caseLevels: 0 },
  bracelessHeader: null,
};

const DART_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  // The grammar reads a statement outside a function as a declaration.
  wrapper: { start: 'void main() {', end: '}' },
  ifStatement: { ...C_IF, conditionLevels: 2 },
};

const SHELL_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements:
    ['a', 'b="}{("', "c='[' if", '# } {', 'echo if case ${#d}', 'e $((1 << 2))', 'f=$(g "$(h)")'],
  bodyEnd: ':',
  blocks: [
    { start: 'while a; do', end: 'done' },
    { start: 'for a in b c; do', end: 'done < d' },
    { start: 'a() {', end: '}' },
    // The grammar misreads "a | { ... } | b". treeLanguages.test.ts records it.
    { start: 'a | {', end: '}' },
    { start: '{', end: '} | b' },
  ],
  ifStatement: {
    firstLine: 'if a &&', secondLine: 'b; then', conditionLevels: 1, elseLine: 'else', end: 'fi',
  },
  switchStatement: {
    start: 'case "$a" in',
    caseLevels: 1,
    createCaseLine: (index) => `${index} | "a)")`,
    caseEnd: ';;',
    end: 'esac',
  },
  bracelessHeader: null,
};

const LUA_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements:
    ['a()', 'b = "}{("', "c = '['", '-- } function', '--[[ ( ]] d()', 'e(1, {2})', 'f = [[ do ]]'],
  bodyEnd: null,
  blocks: [
    { start: 'while a do', end: 'end' },
    { start: 'for a = 1, 2 do', end: 'end' },
    { start: 'repeat', end: 'until a' },
    { start: 'local function a()', end: 'end' },
    { start: 'a(function()', end: 'end)' },
  ],
  ifStatement: {
    firstLine: 'if a and', secondLine: 'b then', conditionLevels: 1, elseLine: 'else', end: 'end',
  },
  switchStatement: null,
  bracelessHeader: null,
};

const JULIA_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements: ['a()', 'b = "}{("', "c = '['", '# } function', '#= ( =# d()', 'e(1, [2])', 'f[end]'],
  bodyEnd: null,
  blocks: [
    { start: 'while a', end: 'end' },
    { start: 'for a in b', end: 'end' },
    { start: 'function a(b)', end: 'end' },
    { start: 'let a = 1', end: 'end' },
    { start: 'a(b) do c', end: 'end' },
  ],
  ifStatement: {
    firstLine: 'if a &&', secondLine: 'b', conditionLevels: 1, elseLine: 'else', end: 'end',
  },
  switchStatement: null,
  bracelessHeader: null,
};

const CLOJURE_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements: ['(a)', '"}{("', '\\[', '; (defn', '#_(b [c]) d', '(e 1 [2])'],
  bodyEnd: null,
  // The spaces align the lines at the width of a level.
  blocks: [{ start: '[   a', end: ']' }, { start: '{   :a b', end: '}' }, { start: '(a  b', end: ')' }],
  ifStatement: null,
  switchStatement: null,
  bracelessHeader: null,
};

const DOCKERFILE_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements: ['FROM a AS b', 'RUN c && d', 'CMD ["e", "f"]', 'ENV G="}{("', '# RUN h \\'],
  bodyEnd: null,
  blocks: [],
  ifStatement: null,
  switchStatement: null,
  bracelessHeader: null,
};

const R_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  // Outside of braces, "else" cannot start a line.
  simpleStatements: ['a()', 'b <- "}{("', "c <- '['", '# } {', 'd(1, e[[2]])', 'f %>% g()'],
  blocks: [
    { start: 'while (b) {', end: '}' },
    { start: 'for (a in b) {', end: '}' },
    { start: 'a <- function(b) {', end: '}' },
    { start: 'a(b, function(c) {', end: '})' },
  ],
  switchStatement: null,
};

const RUBY_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: null,
  simpleStatements:
    ['a', 'b = "}{("', "c = '['", '# } if', 'd if e', 'f(1, [2])', 'g { |h| h }', 'i = "#{j("}")}"'],
  bodyEnd: null,
  blocks: [
    { start: 'while a', end: 'end' },
    { start: 'def a(b)', end: 'end' },
    { start: 'a.b do |c|', end: 'end' },
    { start: 'class A < B', end: 'end' },
    { start: 'a.b { |c|', end: '}' },
  ],
  ifStatement: {
    firstLine: 'if a &&', secondLine: 'b', conditionLevels: 1, elseLine: 'else', end: 'end',
  },
  switchStatement: {
    start: 'case a', caseLevels: 0, createCaseLine: (index) => `when ${index}`, caseEnd: null,
    end: 'end',
  },
  bracelessHeader: null,
};

const PERL_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  simpleStatements:
    ['a();', '$b = "}{(";', "$c = '[';", '# } {', 'd(1, [2]);', 'e() if $f;', '@g = qw(h i);'],
  blocks: [
    { start: 'while ($b) {', end: '}' },
    { start: 'foreach my $a (@b) {', end: '}' },
    { start: 'sub a {', end: '}' },
    { start: 'a(sub {', end: '});' },
  ],
  ifStatement: { ...C_IF, firstLine: 'if ($a &&', secondLine: '$b) {' },
  switchStatement: null,
  bracelessHeader: null,
};

const POWERSHELL_SYNTAX: ISyntax = {
  ...C_SYNTAX,
  simpleStatements: ['Get-A', '$b = "}{("', "$c = '['", '# } {', 'Set-D -E @(1, 2)', '$f = @{}'],
  blocks: [
    { start: 'while ($b) {', end: '}' },
    { start: 'foreach ($a in $b) {', end: '}' },
    { start: 'function Get-A {', end: '}' },
  ],
  ifStatement: { ...C_IF, firstLine: 'if ($a -and', secondLine: '$b) {' },
  switchStatement: null,
  bracelessHeader: null,
};

const CSS_SYNTAX: ISyntax = {
  prologue: [],
  wrapper: { start: 'a {', end: '}' },
  simpleStatements: ['b: c;', 'd: "}{(";', '/* } { */', 'e: f(1, 2);', '--g: 1px;'],
  bodyEnd: null,
  blocks: [
    { start: '&:b {', end: '}' },
    { start: '@media (c: 1px) {', end: '}' },
    { start: '.d > .e, #f {', end: '}' },
  ],
  ifStatement: null,
  switchStatement: null,
  bracelessHeader: null,
};

const JSON_SYNTAX: ISyntax = {
  ...CSS_SYNTAX,
  wrapper: { start: '{', end: '}' },
  simpleStatements: ['"a": 1,', '"b": "}{(",', '"c": [1, {}],', '// } {'],
  blocks: [{ start: '"a": {', end: '},' }],
};

const XML_SYNTAX: ISyntax = {
  ...CSS_SYNTAX,
  wrapper: { start: '<a>', end: '</a>' },
  simpleStatements: ['b', '<c/>', '<d e="}>">f</d>', '<!-- <g> -->', '<h>i</h> j'],
  blocks: [
    { start: '<b>', end: '</b>' },
    { start: '<c d="e" f=\'"\'>', end: '</c>' },
  ],
};

const HTML_SYNTAX: ISyntax = {
  ...XML_SYNTAX,
  wrapper: { start: '<body>', end: '</body>' },
  simpleStatements: ['b', 'c<br>', '<hr>', '<b d="}>">e</b>', '<!-- <g> -->', '{% if h %}'],
  blocks: [
    { start: '<div>', end: '</div>' },
    { start: '<section class="a" hidden>', end: '</section>' },
  ],
};

const HANDLEBARS_SYNTAX: ISyntax = {
  ...HTML_SYNTAX,
  simpleStatements: ['b', '{{c d="e"}}', '{{{f}}}', '<hr>', '<b d="g">e</b>', '{{!-- {{#h}} --}}'],
  blocks: [
    { start: '<div>', end: '</div>' },
    { start: '{{#if a}}', end: '{{/if}}' },
    { start: '{{#each b as |c|}}', end: '{{/each}}' },
  ],
};

/** The languages that are not here have the syntax of C. */
const SYNTAX_FOR_NAME: ReadonlyMap<string, ISyntax> = new Map([
  ['css', CSS_SYNTAX],
  ['dart', DART_SYNTAX],
  ['go', GO_SYNTAX],
  ['handlebars', HANDLEBARS_SYNTAX],
  ['html', HTML_SYNTAX],
  ['clojure', CLOJURE_SYNTAX],
  ['dockerfile', DOCKERFILE_SYNTAX],
  ['json', JSON_SYNTAX],
  ['jsonc', JSON_SYNTAX],
  ['jsonl', JSON_SYNTAX],
  ['less', CSS_SYNTAX],
  ['julia', JULIA_SYNTAX],
  ['lua', LUA_SYNTAX],
  ['perl', PERL_SYNTAX],
  ['php', PHP_SYNTAX],
  ['powershell', POWERSHELL_SYNTAX],
  ['r', R_SYNTAX],
  ['ruby', RUBY_SYNTAX],
  ['rust', RUST_SYNTAX],
  ['scss', CSS_SYNTAX],
  ['shellscript', SHELL_SYNTAX],
  ['snippets', JSON_SYNTAX],
  ['swift', SWIFT_SYNTAX],
  ['xml', XML_SYNTAX],
  ['xsl', XML_SYNTAX],
]);

export function findSyntax(name: string): ISyntax {
  return SYNTAX_FOR_NAME.get(name) ?? C_SYNTAX;
}

/** A tree of statements, printed with the right indent. */
type Print = (depth: number) => string[];

function indentText(depth: number, text: string): string {
  return ' '.repeat(depth * INDENT_WIDTH) + text;
}

function printAll(statements: readonly Print[], depth: number): string[] {
  return statements.flatMap((print) => print(depth));
}

function createSwitch(syntax: ISwitchSyntax, body: fc.Arbitrary<Print[]>): fc.Arbitrary<Print> {
  return fc.array(body, { minLength: 1, maxLength: 3 }).map((clauses): Print => (depth) => {
    const caseDepth = depth + syntax.caseLevels;
    // ";;" is as deep as the statements, but a bracket is as deep as the case.
    const endDepth = caseDepth + (syntax.caseEnd === ';;' ? 1 : 0);
    return [
      indentText(depth, syntax.start),
      ...clauses.flatMap((clause, index) => [
        indentText(caseDepth, syntax.createCaseLine(index)),
        ...printAll(clause, caseDepth + 1),
        ...syntax.caseEnd === null ? [] : [indentText(endDepth, syntax.caseEnd)],
      ]),
      indentText(depth, syntax.end),
    ];
  });
}

function createBlock(
  blocks: readonly IBlock[], body: fc.Arbitrary<Print[]>): fc.Arbitrary<Print> {
  return fc.tuple(fc.constantFrom(...blocks), body)
    .map(([{ start, end }, statements]): Print => (depth) => [
      indentText(depth, start), ...printAll(statements, depth + 1), indentText(depth, end),
    ]);
}

function createIf(syntax: IIfSyntax, body: fc.Arbitrary<Print[]>): fc.Arbitrary<Print> {
  return fc.tuple(body, body).map(([thenBody, elseBody]): Print => (depth) => [
    indentText(depth, syntax.firstLine),
    indentText(depth + syntax.conditionLevels, syntax.secondLine),
    ...printAll(thenBody, depth + 1),
    indentText(depth, syntax.elseLine),
    ...printAll(elseBody, depth + 1),
    indentText(depth, syntax.end),
  ]);
}

function createBraceless(header: string, statement: fc.Arbitrary<Print>): fc.Arbitrary<Print> {
  return statement.map((print): Print => (depth) => {
    const statementLines = print(depth + 1);
    // The body of a control statement without braces is one statement, not a comment.
    return statementLines[0].trimStart().match(/^(?:\/\/|#)/) ?
      statementLines.map((text) => text.substring(INDENT_WIDTH)) :
      [indentText(depth, header), ...statementLines];
  });
}

/** Create code that has the right indent. */
export function createValidCode(syntax: ISyntax): fc.Arbitrary<string[]> {
  const { statement } = fc.letrec<{ statement: Print }>((tie) => {
    const { bodyEnd } = syntax;
    const body = fc.array(tie('statement'), { maxLength: 3 }).map((statements): Print[] =>
      bodyEnd === null ? statements : [...statements, (depth) => [indentText(depth, bodyEnd)]]);
    return {
      statement: fc.oneof(
        { maxDepth: 4, withCrossShrink: true },
        fc.constantFrom(...syntax.simpleStatements)
          .map((text): Print => (depth) => [indentText(depth, text)]),
        ...syntax.blocks.length === 0 ? [] : [createBlock(syntax.blocks, body)],
        ...syntax.ifStatement === null ? [] : [createIf(syntax.ifStatement, body)],
        ...syntax.switchStatement === null ? [] : [createSwitch(syntax.switchStatement, body)],
        ...syntax.bracelessHeader === null ?
          [] : [createBraceless(syntax.bracelessHeader, tie('statement'))],
      ),
    };
  });
  return fc.array(statement, { minLength: 1, maxLength: 4 })
    .map((statements) => {
      const { prologue, wrapper } = syntax;
      return wrapper === null ? [...prologue, ...printAll(statements, 0)] :
        [...prologue, wrapper.start, ...printAll(statements, 1), wrapper.end];
    });
}

const { element } = fc.letrec<{ element: Print }>((tie) => {
  const attribute = fc.constantFrom('b="}>"', "c='<d'", 'e={f}', 'g', '{...h}', 'i={(j) => j > 1}');
  const children = fc.array(fc.oneof({ maxDepth: 4, withCrossShrink: true },
    fc.constantFrom("it's (", 'if a', 'else // b', '{c}', '{/* < */}', '<d />', '<e f="g">h</e>')
      .map((text): Print => (depth) => [indentText(depth, text)]),
    tie('element'),
    tie('element').map((print): Print => (depth) => [
      indentText(depth, '{a && ('), ...print(depth + 1), indentText(depth, ')}')]),
  ), { maxLength: 3 });
  return {
    element: fc.tuple(fc.array(attribute, { maxLength: 3 }), fc.boolean(), children)
      .map(([attributes, isSplit, prints]): Print => (depth) => [
        ...isSplit ? [
          indentText(depth, '<a'),
          ...attributes.map((text) => indentText(depth + 1, text)),
          indentText(depth, '>'),
        ] : [indentText(depth, `<${['a', ...attributes].join(' ')}>`)],
        ...prints.flatMap((print) => print(depth + 1)),
        indentText(depth, '</a>'),
      ]),
  };
});
/** An expression with nested elements. */
export const validJsx = element.map((print) => ['a = (', ...print(1), ');', 'b();']);
