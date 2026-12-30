import { Context, ICodeContext, IContinuation, IRule } from '../machine';
import { createBlockCommentContext, createQuotedContext } from './common';

/** The contexts that the languages with brackets around blocks have in common. */
export type BracketContext =
  | 'file' | 'block' | 'list' | 'parentheses' | 'brackets' | 'typeArguments' | 'blockComment';

/** The contexts of a switch whose cases end with the next one. */
export type SwitchContext = 'switchBody' | 'caseLabel' | 'caseBody';

/** The contexts of strings without code in them. */
export type QuoteContext = 'singleQuoted' | 'doubleQuoted';

/**
 * What differs between the languages. The patterns for the code before a bracket see the text of
 * the statement, see IStatement.text.
 */
export interface IBracketSyntax {
  /** The start of a line that continues a statement, without "^". */
  readonly leadingOperator: string;
  /** The end of a line that the next line continues, without "$". */
  readonly trailingOperator: string;
  /** A comma that does not separate elements, such as "int a,". It has no "$" either. */
  readonly trailingComma: string;
  /** The depth of the first line that continues a statement. */
  readonly continuationLevels: 1 | 2;
  /** The start of a line that is one level deep in spite of `continuationLevels`. */
  readonly oneLevelOperator?: RegExp;
  /** The code before the "{" of an object, an array, or an enum. null if all are alike. */
  readonly listStart: RegExp | null;
  /**
   * The header of a declaration, whose "{" belongs to the first line of the header. It is null if
   * the last line of a header has the same indent as the first one.
   */
  readonly declaration: RegExp | null;
  /** The rules for the labels of "goto" and loops. */
  readonly labelRules?: readonly IRule<never>[];
}

export interface ISwitchSyntax {
  readonly header: RegExp;
  readonly caseStart: RegExp;
  readonly caseEnd: RegExp;
  /** The depth of "case" from the line of "switch". */
  readonly caseLevels: 0 | 1;
}

const COMMA_RULE: IRule<BracketContext> =
  { name: ',', match: /,/, action: { kind: 'endStatement' } };

const ELEMENT_RULES: readonly IRule<BracketContext>[] = [
  COMMA_RULE,
  { name: '{', match: /\{/, after: /^$/, action: { kind: 'push', to: 'list', anchor: 'line' } },
];

const TYPE_ARGUMENT_RULES: readonly IRule<BracketContext>[] = [
  ...ELEMENT_RULES,
  // A comparison, not a type, was open.
  { name: ';', match: /;/, action: { kind: 'close', closes: ['typeArguments'], through: [] } },
  {
    name: '> at the start of a line',
    match: />/,
    when: 'lineStart',
    action: { kind: 'close', closes: ['typeArguments'], through: [] },
  },
];

interface IContinuations {
  readonly block: IContinuation;
  /** A comma separates the elements of a list. */
  readonly list: IContinuation;
  /** The rest of an expression after "foo(" is as deep as an expression in its own line. */
  readonly expression: IContinuation;
}

function createContinuations(syntax: IBracketSyntax): IContinuations {
  const { leadingOperator, trailingOperator, trailingComma, continuationLevels } = syntax;
  const block: IContinuation = {
    after: new RegExp(`(?:${trailingOperator}|${trailingComma})$`),
    levelsAfter: continuationLevels,
    before: new RegExp(`^(?:${leadingOperator})`),
    levelsBefore: continuationLevels,
    oneLevelBefore: syntax.oneLevelOperator,
  };
  const list = { ...block, after: new RegExp(`(?:${trailingOperator})$`) };
  return { block, list, expression: { ...list, levelsAfter: 0 } };
}

function createContext<C extends string>(
  summary: string, levels: 0 | 1, continuation: IContinuation,
  rules: readonly IRule<C>[]): ICodeContext<C> {
  return { holds: 'code', summary, levels, continuation, rules };
}

/** Create the contexts for the brackets and the comments. */
export function createBracketContexts(
  syntax: IBracketSyntax): Record<BracketContext, Context<BracketContext>> {
  const { block, list, expression } = createContinuations(syntax);
  return {
    file: createContext('', 0, block, []),
    block: createContext('{}', 1, block, syntax.labelRules ?? []),
    list: createContext('{}', 1, list, ELEMENT_RULES),
    parentheses: createContext('()', 1, expression, ELEMENT_RULES),
    brackets: createContext('[]', 1, expression, ELEMENT_RULES),
    typeArguments: createContext('<>', 1, list, TYPE_ARGUMENT_RULES),
    blockComment: createBlockCommentContext('blockComment'),
  };
}

export function createSwitchContexts(
  syntax: IBracketSyntax,
  { caseStart, caseEnd, caseLevels }: ISwitchSyntax,
): Record<SwitchContext, Context<BracketContext | SwitchContext>> {
  const { block, list } = createContinuations(syntax);
  const caseRule = { name: 'case', match: caseStart, when: 'statementStart' } as const;
  return {
    // The arms of a switch expression end with a comma.
    switchBody: createContext<BracketContext | SwitchContext>('{}', caseLevels, list, [
      { ...caseRule, action: { kind: 'push', to: 'caseLabel', anchor: 'line' } },
      COMMA_RULE,
    ]),
    caseLabel: createContext('', 1, block, [
      { name: 'end of the label', match: caseEnd, action: { kind: 'replace', to: 'caseBody' } },
    ]),
    caseBody: createContext<SwitchContext>('', 1, block, [
      ...syntax.labelRules ?? [],
      { ...caseRule, action: { kind: 'replace', to: 'caseLabel' } },
    ]),
  };
}

export const QUOTE_CONTEXTS: Record<QuoteContext, Context<QuoteContext>> = {
  singleQuoted: createQuotedContext('singleQuoted', "'"),
  doubleQuoted: createQuotedContext('doubleQuoted', '"'),
};

/** Create the context of the code in a string, such as "${a}". */
export function createHoleContext(syntax: IBracketSyntax): Context<BracketContext> {
  return createContext('', 1, createContinuations(syntax).expression, ELEMENT_RULES);
}

/** The comments of C, which most languages with brackets share. */
export const COMMENT_RULES: readonly IRule<BracketContext>[] = [
  { name: '//', match: /\/\/.*/, action: { kind: 'skip', leaves: '' } },
  { name: '/*', match: /\/\*/, action: { kind: 'push', to: 'blockComment', anchor: 'line' } },
];

export const QUOTE_RULES: readonly IRule<QuoteContext>[] = [
  { name: "'", match: /'/, action: { kind: 'push', to: 'singleQuoted', anchor: 'line' } },
  { name: '"', match: /"/, action: { kind: 'push', to: 'doubleQuoted', anchor: 'line' } },
];

export function createSwitchRule({ header }: ISwitchSyntax): IRule<SwitchContext> {
  return {
    name: 'switch {',
    match: /\{/,
    after: header,
    action: { kind: 'push', to: 'switchBody', anchor: 'statement' },
  };
}

/** Create the rule for "}". It names the contexts that only some of the languages have. */
export function createClosingBraceRule<C extends string>(
  closes: readonly C[], through: readonly C[]): IRule<BracketContext | C> {
  return {
    name: '}',
    match: /\}/,
    action: {
      kind: 'close',
      closes: ['block', 'list', ...closes],
      through: ['parentheses', 'brackets', 'typeArguments', ...through],
    },
  };
}

/**
 * Create the rules for the brackets, except for "}". They come after the rules for the texts and
 * for "switch {".
 */
export function createBracketRules({ listStart, declaration }: IBracketSyntax): readonly IRule<BracketContext>[] {
  return [
    { name: '(', match: /\(/, action: { kind: 'push', to: 'parentheses', anchor: 'line' } },
    { name: '[', match: /\[/, action: { kind: 'push', to: 'brackets', anchor: 'line' } },
    {
      name: '< at the end of a line',
      match: /(?<=[\w!:])<(?=\s*$)/,
      action: { kind: 'push', to: 'typeArguments', anchor: 'line' },
    },
    ...listStart === null ? [] : [{
      name: '= {',
      match: /\{/,
      after: listStart,
      action: { kind: 'push', to: 'list', anchor: 'line' },
    } as const],
    ...declaration === null ? [] : [{
      name: 'declaration {',
      match: /\{/,
      after: declaration,
      action: { kind: 'push', to: 'block', anchor: 'statement' },
    } as const],
    { name: '{', match: /\{/, action: { kind: 'push', to: 'block', anchor: 'line' } },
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
}
