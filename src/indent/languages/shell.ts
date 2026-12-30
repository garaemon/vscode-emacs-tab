import { ICodeContext, IContinuation, IMachine, IRule } from '../machine';
import { createMultiLineStringContext, ESCAPE } from './common';

export type ShellContext =
  | 'file' | 'header' | 'body' | 'caseHeader' | 'caseItems' | 'caseClause' | 'braces'
  | 'parentheses' | 'backquotes' | 'arithmetic' | 'arithmeticGroup' | 'parameter' | 'singleQuoted'
  | 'escapedQuoted' | 'doubleQuoted' | 'hereDocument';

const CONTINUATION: IContinuation = {
  after: /(?:\\|&&|\|\|?&?)$/,
  levelsAfter: 1,
  before: /^(?:&&|\|)/,
  levelsBefore: 1,
};

const COMMENT_RULE: IRule<ShellContext> =
  { name: '#', match: /(?<![^\s;(&|])#.*/, action: { kind: 'skip', leaves: '' } };

/**
 * Create the rules for a word that is a keyword at the start of a command only. "echo if" does not
 * start a condition.
 */
function createKeywordRules(
  name: string, words: string, action: IRule<ShellContext>['action'],
): readonly IRule<ShellContext>[] {
  const match = new RegExp(`(?:${words})(?=$|[\\s;()&|<>])`);
  return [
    { name, match, when: 'statementStart', action },
    { name: `${name} after an operator`, match, after: /(?:&&|\|\|?|!)$/, action },
  ];
}

const EXPANSION_RULES: readonly IRule<ShellContext>[] = [
  { name: '$((', match: /\$\(\(/, action: { kind: 'push', to: 'arithmetic', anchor: 'line' } },
  { name: '$(', match: /\$\(/, action: { kind: 'push', to: 'parentheses', anchor: 'line' } },
  { name: '`', match: /`/, action: { kind: 'push', to: 'backquotes', anchor: 'line' } },
  { name: '${', match: /\$\{/, action: { kind: 'push', to: 'parameter', anchor: 'line' } },
];

const QUOTE_RULES: readonly IRule<ShellContext>[] = [
  { name: "$'", match: /\$'/, action: { kind: 'push', to: 'escapedQuoted', anchor: 'line' } },
  { name: "'", match: /'/, action: { kind: 'push', to: 'singleQuoted', anchor: 'line' } },
  { name: '"', match: /"/, action: { kind: 'push', to: 'doubleQuoted', anchor: 'line' } },
];

const SHARED_RULES: readonly IRule<ShellContext>[] = [
  COMMENT_RULE,
  { name: 'escape', match: /\\[^]/, action: { kind: 'skip', leaves: 'x' } },
  ...QUOTE_RULES,
  ...EXPANSION_RULES,
  {
    name: '<<-',
    match: /(?<!<)<<-\s*(?:["'\\])?([\w.-]+)["']?/,
    action: { kind: 'awaitText', to: 'hereDocument', closer: '^\\t*$1$' },
  },
  {
    name: '<<',
    match: /(?<!<)<<(?!<)\s*(?:["'\\])?([\w.-]+)["']?/,
    action: { kind: 'awaitText', to: 'hereDocument', closer: '^$1$' },
  },
  ...createKeywordRules(
    'if, while, for', 'if|while|until|for|select', { kind: 'push', to: 'header', anchor: 'line' }),
  ...createKeywordRules('case', 'case', { kind: 'push', to: 'caseHeader', anchor: 'line' }),
  ...createKeywordRules('{', '\\{', { kind: 'push', to: 'braces', anchor: 'line' }),
  {
    name: 'function {',
    match: /\{(?=\s|$)/,
    after: /\(\)$|^function \S+$/,
    action: { kind: 'push', to: 'braces', anchor: 'line' },
  },
  { name: '((', match: /\(\(/, action: { kind: 'push', to: 'arithmetic', anchor: 'line' } },
  { name: '(', match: /\(/, action: { kind: 'push', to: 'parentheses', anchor: 'line' } },
  {
    name: ')',
    match: /\)/,
    action: { kind: 'close', closes: ['parentheses'], through: ['header', 'body', 'braces'] },
  },
  { name: ';', match: /;/, action: { kind: 'endStatement' } },
  { name: '&', match: /(?<![<>&|])&(?![>&])/, action: { kind: 'endStatement' } },
];

function createContext(
  summary: string, levels: 0 | 1,
  rules: readonly IRule<ShellContext>[]): ICodeContext<ShellContext> {
  return { holds: 'code', summary, levels, continuation: CONTINUATION, rules };
}

/** The shells with the syntax of the Bourne shell. */
export const SHELL_MACHINE: IMachine<ShellContext> = {
  start: 'file',
  controlHeader: null,
  sharedRules: SHARED_RULES,
  contexts: {
    file: createContext('', 0, []),
    header: createContext('', 1, [{
      name: 'then, do',
      match: /(?:then|do)(?=$|[\s;])/,
      when: 'statementStart',
      action: { kind: 'replace', to: 'body' },
    }]),
    body: createContext('done', 1, [
      {
        name: 'elif',
        match: /elif(?=\s|$)/,
        when: 'statementStart',
        action: { kind: 'replace', to: 'header' },
      },
      {
        name: 'else',
        match: /else(?=\s|$)/,
        when: 'statementStart',
        action: { kind: 'replace', to: 'body' },
      },
      {
        name: 'fi, done',
        match: /(?:fi|done)(?=$|[\s;()&|<>])/,
        when: 'statementStart',
        action: { kind: 'close', closes: ['body'], through: [] },
      },
    ]),
    caseHeader: createContext('', 1, [
      { name: 'in', match: /in(?=\s|$)/, action: { kind: 'replace', to: 'caseItems' } },
    ]),
    caseItems: createContext('esac', 1, [
      COMMENT_RULE,
      {
        name: 'esac',
        match: /esac(?=$|[\s;()&|<>])/,
        after: /^$|clause$/,
        action: { kind: 'close', closes: ['caseItems'], through: [] },
      },
      {
        name: 'pattern)',
        // A pattern starts at its first character, so that the indent of a line has no effect.
        match: /(?!\s)\(?(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[@?*+!]\([^)]*\)|[^()"'\\])+\)/,
        after: /^$|clause$/,
        action: { kind: 'push', to: 'caseClause', anchor: 'line' },
      },
    ]),
    caseClause: createContext('clause', 1, [
      {
        name: ';;',
        match: /;;&?|;&/,
        action: { kind: 'close', closes: ['caseClause'], through: [], isInBody: true },
      },
      {
        name: 'esac',
        match: /esac(?=$|[\s;()&|<>])/,
        when: 'statementStart',
        action: { kind: 'close', closes: ['caseItems'], through: ['caseClause'] },
      },
    ]),
    braces: createContext('{}', 1, [{
      name: '}',
      match: /\}/,
      when: 'statementStart',
      action: { kind: 'close', closes: ['braces'], through: [] },
    }]),
    parentheses: createContext('()', 1, []),
    backquotes: createContext('``', 1, [{
      name: '`',
      match: /`/,
      action: { kind: 'close', closes: ['backquotes'], through: ['header', 'body', 'braces'] },
    }]),
    arithmetic: createMultiLineStringContext<ShellContext>('arithmetic', /\)\)/, [
      { name: '(', match: /\(/, action: { kind: 'push', to: 'arithmeticGroup', anchor: 'line' } },
    ]),
    arithmeticGroup: createMultiLineStringContext<ShellContext>('arithmeticGroup', /\)/, [
      { name: '(', match: /\(/, action: { kind: 'push', to: 'arithmeticGroup', anchor: 'line' } },
    ]),
    parameter: createMultiLineStringContext<ShellContext>(
      'parameter', /\}/, [ESCAPE, ...QUOTE_RULES, ...EXPANSION_RULES]),
    singleQuoted: createMultiLineStringContext('singleQuoted', /'/, []),
    escapedQuoted: createMultiLineStringContext('escapedQuoted', /'/, [ESCAPE]),
    doubleQuoted: createMultiLineStringContext<ShellContext>(
      'doubleQuoted', /"/, [ESCAPE, ...EXPANSION_RULES]),
    hereDocument: { holds: 'string', summary: '', endsAtLineBreak: false, rules: [] },
  },
};
