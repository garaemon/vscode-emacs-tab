import { IMachine, IRule } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, createHoleContext, createSwitchContexts, createSwitchRule,
  IBracketSyntax, ISwitchSyntax, QUOTE_CONTEXTS, QUOTE_RULES, QuoteContext, SwitchContext,
} from './bracketLanguage';
import { CONTROL_HEADER, createMultiLineStringContext, ESCAPE } from './common';

export type CSharpContext =
  | BracketContext | SwitchContext | QuoteContext | 'hole' | 'verbatimString' | 'rawString' | 'interpolatedString'
  | 'interpolatedVerbatimString' | 'directive';

const SYNTAX: IBracketSyntax = {
  leadingOperator: String.raw`[?:=%&|^*,+-](?!\+|-)|\.(?!\.)|=>|\/(?![/*])|[<>]|` +
    String.raw`(?:is|as|where|select|orderby|group|join)\b(?!\s*[=(.])`,
  trailingOperator: String.raw`[*/%&|^=?.(]|=>|(?<!\+)\+|(?<!-)-|\?.*:|` +
    String.raw`(?<![\w$])(?:return|new|throw|is|as|where|in|and|or)`,
  trailingComma: ',',
  continuationLevels: 1,
  listStart: /(?:[=(,\]?:]|(?<![.\w$])(?:enum \w+(?: : \w+)?|switch|with|is|new(?: [\w.<>, ]+(?:\(\)|\[\])?)?))$/,
  declaration: /^(?!return\b)[^=?]*$/,
};

const SWITCH: ISwitchSyntax = {
  header: /(?<![.\w$])switch \(\)$/,
  caseStart: /case\b|default\s*:/,
  caseEnd: /:(?!:)/,
  caseLevels: 1,
};

const ESCAPED_HOLE: IRule<never> =
  { name: '{{', match: /\{\{/, action: { kind: 'skip', leaves: '' } };
const HOLE: IRule<CSharpContext> =
  { name: '{', match: /\{/, action: { kind: 'push', to: 'hole', anchor: 'line' } };
const ESCAPED_QUOTE: IRule<never> =
  { name: '""', match: /""/, action: { kind: 'skip', leaves: '' } };

export const CSHARP_MACHINE: IMachine<CSharpContext> = {
  start: 'file',
  controlHeader: CONTROL_HEADER,
  sharedRules: [
    ...COMMENT_RULES,
    // The sections of a file are as deep as the code in them, unlike the other directives.
    { name: '#region', match: /#\s*(?:end)?region\b.*/, action: { kind: 'skip', leaves: '#;' } },
    {
      name: '#if',
      match: /#\s*if\b/,
      when: 'lineStart',
      action: { kind: 'push', to: 'directive', anchor: 'line', branch: 'start' },
    },
    {
      name: '#else',
      match: /#\s*(?:else|elif)\b/,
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
      name: '"""',
      match: /\$*("{3,})/,
      action: { kind: 'push', to: 'rawString', anchor: 'line', closer: '$1' },
    },
    {
      name: '$@"',
      match: /(?:\$@|@\$)"/,
      action: { kind: 'push', to: 'interpolatedVerbatimString', anchor: 'line' },
    },
    { name: '@"', match: /@"/, action: { kind: 'push', to: 'verbatimString', anchor: 'line' } },
    {
      name: '$"',
      match: /\$"/,
      action: { kind: 'push', to: 'interpolatedString', anchor: 'line' },
    },
    ...QUOTE_RULES,
    createSwitchRule(SWITCH),
    ...createBracketRules(SYNTAX),
    createClosingBraceRule<CSharpContext>(['switchBody', 'hole'], ['caseLabel', 'caseBody']),
  ],
  contexts: {
    ...createBracketContexts(SYNTAX),
    ...createSwitchContexts(SYNTAX, SWITCH),
    ...QUOTE_CONTEXTS,
    hole: createHoleContext(SYNTAX),
    verbatimString: createMultiLineStringContext('verbatimString', /"/, [ESCAPED_QUOTE]),
    interpolatedVerbatimString: createMultiLineStringContext<CSharpContext>(
      'interpolatedVerbatimString', /"/, [ESCAPED_QUOTE, ESCAPED_HOLE, HOLE]),
    rawString: { holds: 'string', summary: '""', endsAtLineBreak: false, rules: [] },
    interpolatedString: {
      ...createMultiLineStringContext<CSharpContext>(
        'interpolatedString', /"/, [ESCAPE, ESCAPED_HOLE, HOLE]),
      endsAtLineBreak: true,
    },
    directive: { holds: 'directive', summary: '', endsAtLineBreak: true, rules: [] },
  },
};
