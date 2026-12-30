import { IContinuation, ICodeContext, IMachine, IRule } from '../machine';
import { CONTROL_HEADER, createBlockCommentContext, createQuotedContext } from './common';

export type CContext =
  | 'file' | 'block' | 'namespace' | 'list' | 'switchBody' | 'caseLabel' | 'caseBody'
  | 'parentheses' | 'brackets' | 'typeArguments' | 'singleQuoted' | 'doubleQuoted' | 'rawString'
  | 'lineComment' | 'blockComment' | 'directive';

// "*" and "&" also start a statement, such as "*a = 1;".
const LEADING_OPERATOR =
  String.raw`[?=%|^,"]|:(?!:)|\.(?!\.)|->|&&|<<|>>|\/(?![/*])|(?:final|override|noexcept)\b`;
const TRAILING_OPERATOR = String.raw`[*/%|^=?.(]|&&|<<|->|\?.*:|\) :|class.* :|` +
  String.raw`(?<!\+)\+|(?<!-)-|(?<![\w$])(?:return|sizeof|new|delete|throw|co_return|typename)`;
/** A comma after a declarator or in a template, unlike a comma after an element of a list. */
const DECLARATION_COMMA = String.raw`^template <.*,|^[\w:]+(?: ?<.*>)?[ *&]+\w+.*,|` +
  String.raw`^\w[^=]*\) ?(?:const )?: .*,`;

const EXPRESSION_START = /(?:[=(,:?&|!<+-]|(?<![\w$])(?:return|enum(?: (?:class|struct))?(?: \w+)?(?: : [\w: ]+)?))$/;

function createCMachine(leadingOperator: string): IMachine<CContext> {
  const blockContinuation: IContinuation = {
    after: new RegExp(`(?:${TRAILING_OPERATOR}|${DECLARATION_COMMA})$`),
    levelsAfter: 1,
    before: new RegExp(`^(?:${leadingOperator})`),
    levelsBefore: 1,
  };
  const listContinuation: IContinuation = {
    ...blockContinuation, after: new RegExp(`(?:${TRAILING_OPERATOR})$`),
  };
  const createContext = (
    summary: string, levels: 0 | 1, continuation: IContinuation,
    rules: readonly IRule<CContext>[]): ICodeContext<CContext> =>
    ({ holds: 'code', summary, levels, continuation, rules });
  const elementRules: readonly IRule<CContext>[] = [
    { name: ',', match: /,/, action: { kind: 'endStatement' } },
    { name: '{', match: /\{/, after: /^$/, action: { kind: 'push', to: 'list', anchor: 'line' } },
  ];
  const caseRule = { name: 'case', match: /case\b|default\s*:/, when: 'statementStart' } as const;
  return {
    start: 'file',
    controlHeader: CONTROL_HEADER,
    sharedRules: SHARED_RULES,
    contexts: {
      file: createContext('', 0, blockContinuation, []),
      block: createContext('{}', 1, blockContinuation, LABEL_RULES),
      // Most styles do not indent the declarations in a namespace. The next lines follow the first
      // one, so the other style works, too.
      namespace: createContext('{}', 0, blockContinuation, []),
      list: createContext('{}', 1, listContinuation, elementRules),
      switchBody: createContext('{}', 1, blockContinuation, [
        { ...caseRule, action: { kind: 'push', to: 'caseLabel', anchor: 'line' } },
      ]),
      caseLabel: createContext('', 1, blockContinuation, [
        { name: '::', match: /::/, action: { kind: 'skip', leaves: '::' } },
        { name: ':', match: /:/, action: { kind: 'replace', to: 'caseBody' } },
      ]),
      caseBody: createContext('', 1, blockContinuation, [
        { ...caseRule, action: { kind: 'replace', to: 'caseLabel' } },
      ]),
      parentheses: createContext(
        '()', 1, { ...listContinuation, levelsAfter: 0, levelsBefore: 0 }, elementRules),
      brackets: createContext(
        '[]', 1, { ...listContinuation, levelsAfter: 0, levelsBefore: 0 }, elementRules),
      typeArguments: createContext('<>', 1, listContinuation, [
        ...elementRules,
        // A comparison, not a type, was open.
        { name: ';', match: /;/, action: { kind: 'close', closes: ['typeArguments'], through: [] } },
        {
          name: '> at the start of a line',
          match: />/,
          when: 'lineStart',
          action: { kind: 'close', closes: ['typeArguments'], through: [] },
        },
      ]),
      singleQuoted: createQuotedContext('singleQuoted', "'"),
      doubleQuoted: createQuotedContext('doubleQuoted', '"'),
      rawString: { holds: 'string', summary: '""', endsAtLineBreak: false, rules: [] },
      lineComment: { holds: 'comment', summary: '', endsAtLineBreak: true, rules: [] },
      blockComment: createBlockCommentContext('blockComment'),
      directive: {
        holds: 'directive',
        summary: '',
        endsAtLineBreak: true,
        rules: [
          { name: '//', match: /\/\/.*/, action: { kind: 'skip', leaves: '' } },
          { name: '"', match: /"(?:\\.|[^"\\])*"/, action: { kind: 'skip', leaves: '' } },
          { name: '/*', match: /\/\*/, action: { kind: 'push', to: 'blockComment', anchor: 'line' } },
        ],
      },
    },
  };
}

const LABEL_RULES: readonly IRule<CContext>[] = [{
  name: 'public:',
  match: /(?:(?:public|protected|private)(?:\s+(?:Q_SLOTS|slots))?|signals|Q_SIGNALS)\s*:(?!:)/,
  when: 'lineStart',
  action: { kind: 'label' },
}, {
  name: 'label:',
  match: /(?!default\b)[A-Za-z_]\w*\s*:(?=\s*(?:\/[/*].*)?$)/,
  when: 'lineStart',
  after: /^[^?]*$/,
  action: { kind: 'label' },
}];

const SHARED_RULES: readonly IRule<CContext>[] = [
  {
    name: '// before a line break after a backslash',
    match: /\/\/(?=.*\\$)/,
    action: { kind: 'push', to: 'lineComment', anchor: 'line' },
  },
  { name: '//', match: /\/\/.*/, action: { kind: 'skip', leaves: '' } },
  { name: '/*', match: /\/\*/, action: { kind: 'push', to: 'blockComment', anchor: 'line' } },
  {
    name: '#if',
    match: /#\s*if(?:n?def)?\b/,
    when: 'lineStart',
    action: { kind: 'push', to: 'directive', anchor: 'line', branch: 'start' },
  },
  {
    name: '#else',
    match: /#\s*(?:else|elif(?:n?def)?)\b/,
    when: 'lineStart',
    action: { kind: 'push', to: 'directive', anchor: 'line', branch: 'alternative' },
  },
  {
    name: '#endif',
    match: /#\s*endif\b/,
    when: 'lineStart',
    action: { kind: 'push', to: 'directive', anchor: 'line', branch: 'end' },
  },
  {
    name: '#',
    match: /#/,
    when: 'lineStart',
    action: { kind: 'push', to: 'directive', anchor: 'line' },
  },
  {
    name: 'R"(',
    match: /(?:u8|[uUL])?R"([^()\\\s"]{0,16})\(/,
    action: { kind: 'push', to: 'rawString', anchor: 'line', closer: '\\)$1"' },
  },
  // A quote can separate the digits of a number, such as "1'000".
  { name: 'number', match: /\d(?:'?\w)*/, action: { kind: 'skip', leaves: '0' } },
  { name: "'", match: /'/, action: { kind: 'push', to: 'singleQuoted', anchor: 'line' } },
  { name: '"', match: /"/, action: { kind: 'push', to: 'doubleQuoted', anchor: 'line' } },
  { name: '(', match: /\(/, action: { kind: 'push', to: 'parentheses', anchor: 'line' } },
  { name: '[', match: /\[/, action: { kind: 'push', to: 'brackets', anchor: 'line' } },
  {
    name: '< at the end of a line',
    match: /<(?=\s*$)/,
    after: /(?<!<)$/,
    action: { kind: 'push', to: 'typeArguments', anchor: 'line' },
  },
  {
    name: 'switch () {',
    match: /\{/,
    after: /\bswitch \(\)$/,
    action: { kind: 'push', to: 'switchBody', anchor: 'statement' },
  },
  {
    name: 'namespace {',
    match: /\{/,
    after: /^(?:(?:inline )?namespace\b[^=()]*|extern "")$/,
    action: { kind: 'push', to: 'namespace', anchor: 'statement' },
  },
  {
    name: '= {',
    match: /\{/,
    after: EXPRESSION_START,
    action: { kind: 'push', to: 'list', anchor: 'line' },
  },
  // The header of a declaration can have several lines. The body belongs to the first one.
  {
    name: 'declaration {',
    match: /\{/,
    after: /^(?!return\b)(?:template <.*>)?[^=?]*$/,
    action: { kind: 'push', to: 'block', anchor: 'statement' },
  },
  { name: '{', match: /\{/, action: { kind: 'push', to: 'block', anchor: 'line' } },
  {
    name: '}',
    match: /\}/,
    action: {
      kind: 'close',
      closes: ['block', 'namespace', 'list', 'switchBody'],
      through: ['parentheses', 'brackets', 'typeArguments', 'caseLabel', 'caseBody'],
    },
  },
  {
    name: ')',
    match: /\)/,
    action: { kind: 'close', closes: ['parentheses'], through: ['brackets', 'typeArguments'] },
  },
  {
    name: ']',
    match: /\]/,
    action: { kind: 'close', closes: ['brackets'], through: ['parentheses', 'typeArguments'] },
  },
  { name: ';', match: /;/, action: { kind: 'endStatement' } },
];

export const CPP_MACHINE: IMachine<CContext> = createCMachine(LEADING_OPERATOR);
