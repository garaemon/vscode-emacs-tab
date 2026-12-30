import { IContinuation, IMachine, IRule } from '../machine';
import { CONTROL_HEADER, createBlockCommentContext, createQuotedContext, ESCAPE } from './common';

export type JavaScriptContext =
  | 'file' | 'block' | 'object' | 'switchBody' | 'caseLabel' | 'caseBody' | 'parentheses'
  | 'brackets' | 'typeArguments' | 'templateHole' | 'singleQuoted' | 'doubleQuoted' | 'template'
  | 'blockComment';

const LEADING_OPERATOR = String.raw`[?:=%&|^,]|\.(?!\.)|\*(?!\w*\s*\()|\+(?!\+)|-(?!-)|\/(?![/*])|` +
  String.raw`(?:instanceof|in|extends|implements)\b`;
const TRAILING_OPERATOR = String.raw`[*/%&|^=?:.(]|=>|(?<!\+)\+|(?<!-)-|` +
  String.raw`(?<![.\w$])(?:typeof|new|delete|in|of|instanceof|extends|implements|await|case)`;

const BLOCK_CONTINUATION: IContinuation = {
  after: new RegExp(`(?:${TRAILING_OPERATOR}|,)$`),
  before: new RegExp(`^(?:${LEADING_OPERATOR})`),
  levelsAfter: 1,
  levelsBefore: 1,
};
// A comma separates the elements here, so it does not continue one.
const LIST_CONTINUATION: IContinuation = {
  after: new RegExp(`(?:${TRAILING_OPERATOR})$`),
  before: new RegExp(`^(?:${LEADING_OPERATOR})`),
  levelsAfter: 1,
  levelsBefore: 1,
};
const EXPRESSION_CONTINUATION: IContinuation = { ...LIST_CONTINUATION, levelsAfter: 0 };

const EXPRESSION_START =
  /(?:^|[=(,:;!&|?+~<>%^*/-]|(?<![.\w$])(?:return|typeof|case|in|of|new|delete|void|throw|yield|await))$/;
/** The code before the braces of an object, a pattern, an enum, or a list of names. */
const OBJECT_START =
  /(?:[=(,:?&|!<~+-]|(?<![.\w$])(?:return|yield|throw|in|of|typeof|await|import|export|default|const|let|var|import type|export type|enum [\w$]+))$/;
const DECLARATION =
  /^(?:(?:export|default|declare|abstract|async) )*(?:class|interface|function|namespace|module)\b|^(?!(?:return|const|let|var)\b)[^=?]*$/;

const comma: IRule<JavaScriptContext> =
  { name: ',', match: /,/, action: { kind: 'endStatement' } };
const openObject: IRule<JavaScriptContext> =
  { name: '{', match: /\{/, after: /^$/, action: { kind: 'push', to: 'object', anchor: 'line' } };

const sharedRules: readonly IRule<JavaScriptContext>[] = [
  { name: '//', match: /\/\/.*/, action: { kind: 'skip', leaves: '' } },
  { name: '/*', match: /\/\*/, action: { kind: 'push', to: 'blockComment', anchor: 'line' } },
  {
    name: '/regex/',
    match: /\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\[])+\/\w*/,
    after: EXPRESSION_START,
    action: { kind: 'skip', leaves: '""' },
  },
  { name: "'", match: /'/, action: { kind: 'push', to: 'singleQuoted', anchor: 'line' } },
  { name: '"', match: /"/, action: { kind: 'push', to: 'doubleQuoted', anchor: 'line' } },
  { name: '`', match: /`/, action: { kind: 'push', to: 'template', anchor: 'line' } },
  { name: '(', match: /\(/, action: { kind: 'push', to: 'parentheses', anchor: 'line' } },
  { name: '[', match: /\[/, action: { kind: 'push', to: 'brackets', anchor: 'line' } },
  {
    name: '< at the end of a line',
    match: /<(?=\s*$)/,
    after: /[\w$]$/,
    action: { kind: 'push', to: 'typeArguments', anchor: 'line' },
  },
  {
    name: 'switch () {',
    match: /\{/,
    after: /(?<![.\w$])switch \(\)$/,
    action: { kind: 'push', to: 'switchBody', anchor: 'statement' },
  },
  {
    name: '=> {',
    match: /\{/,
    after: /=>$/,
    action: { kind: 'push', to: 'block', anchor: 'line' },
  },
  {
    name: '= {',
    match: /\{/,
    after: OBJECT_START,
    action: { kind: 'push', to: 'object', anchor: 'line' },
  },
  // The header of a declaration can have several lines. The body belongs to the first one.
  {
    name: 'declaration {',
    match: /\{/,
    after: DECLARATION,
    action: { kind: 'push', to: 'block', anchor: 'statement' },
  },
  { name: '{', match: /\{/, action: { kind: 'push', to: 'block', anchor: 'line' } },
  {
    name: '}',
    match: /\}/,
    action: {
      kind: 'close',
      closes: ['block', 'object', 'switchBody', 'templateHole'],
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

const caseRule = { name: 'case', match: /case\b|default\s*:/, when: 'statementStart' } as const;

/**
 * JavaScript and TypeScript. The tags of JSX are read as operators, so they do not open a frame.
 */
export const JAVASCRIPT_MACHINE: IMachine<JavaScriptContext> = {
  start: 'file',
  controlHeader: CONTROL_HEADER,
  sharedRules,
  contexts: {
    file: {
      holds: 'code', summary: '', levels: 0, continuation: BLOCK_CONTINUATION, rules: [],
    },
    block: {
      holds: 'code', summary: '{}', levels: 1, continuation: BLOCK_CONTINUATION, rules: [],
    },
    object: {
      holds: 'code',
      summary: '{}',
      levels: 1,
      continuation: LIST_CONTINUATION,
      rules: [comma, openObject],
    },
    switchBody: {
      holds: 'code',
      summary: '{}',
      levels: 1,
      continuation: BLOCK_CONTINUATION,
      rules: [{ ...caseRule, action: { kind: 'push', to: 'caseLabel', anchor: 'line' } }],
    },
    caseLabel: {
      holds: 'code',
      summary: '',
      levels: 1,
      continuation: BLOCK_CONTINUATION,
      rules: [{ name: ':', match: /:/, action: { kind: 'replace', to: 'caseBody' } }],
    },
    caseBody: {
      holds: 'code',
      summary: '',
      levels: 1,
      continuation: BLOCK_CONTINUATION,
      rules: [{ ...caseRule, action: { kind: 'replace', to: 'caseLabel' } }],
    },
    parentheses: {
      holds: 'code',
      summary: '()',
      levels: 1,
      continuation: EXPRESSION_CONTINUATION,
      rules: [comma, openObject],
    },
    brackets: {
      holds: 'code',
      summary: '[]',
      levels: 1,
      continuation: EXPRESSION_CONTINUATION,
      rules: [comma, openObject],
    },
    typeArguments: {
      holds: 'code',
      summary: '<>',
      levels: 1,
      continuation: LIST_CONTINUATION,
      rules: [
        comma,
        openObject,
        // A comparison, not a type, was open.
        { name: ';', match: /;/, action: { kind: 'close', closes: ['typeArguments'], through: [] } },
        {
          name: '> at the start of a line',
          match: />/,
          when: 'lineStart',
          action: { kind: 'close', closes: ['typeArguments'], through: [] },
        },
      ],
    },
    templateHole: {
      holds: 'code',
      summary: '',
      levels: 1,
      continuation: EXPRESSION_CONTINUATION,
      rules: [openObject],
    },
    singleQuoted: createQuotedContext('singleQuoted', "'"),
    doubleQuoted: createQuotedContext('doubleQuoted', '"'),
    template: {
      holds: 'string',
      summary: '""',
      endsAtLineBreak: false,
      rules: [
        ESCAPE,
        { name: '${', match: /\$\{/, action: { kind: 'push', to: 'templateHole', anchor: 'line' } },
        { name: '`', match: /`/, action: { kind: 'close', closes: ['template'], through: [] } },
      ],
    },
    blockComment: createBlockCommentContext('blockComment'),
  },
};
