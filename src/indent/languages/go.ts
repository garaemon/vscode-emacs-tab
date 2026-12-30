import { IMachine, IRule } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, createSwitchContexts, createSwitchRule, IBracketSyntax, ISwitchSyntax,
  QUOTE_CONTEXTS, QUOTE_RULES, QuoteContext, SwitchContext,
} from './bracketLanguage';
import { createMultiLineStringContext } from './common';

export type GoContext = BracketContext | SwitchContext | QuoteContext | 'rawString';

const SYNTAX: IBracketSyntax = {
  // A line break ends a statement in Go unless the line ends with an operator.
  leadingOperator: '(?!)',
  trailingOperator: String.raw`[*/%&|^=.(<>:!]|(?<!\+)\+|(?<!-)-`,
  trailingComma: ',',
  continuationLevels: 1,
  listStart: null,
  declaration: /^(?:if|for|func)\b/,
  labelRules: [{
    name: 'label:',
    match: /(?!default\b)[A-Za-z_]\w*:(?=\s*(?:\/[/*].*)?$)/,
    when: 'lineStart',
    action: { kind: 'label' },
  }],
};

const SWITCH: ISwitchSyntax = {
  header: /^(?:switch|select)\b/,
  caseStart: /case\b|default\s*:/,
  caseEnd: /:(?!=)/,
  caseLevels: 0,
};

const SHARED_RULES: readonly IRule<GoContext>[] = [
  ...COMMENT_RULES,
  { name: '`', match: /`/, action: { kind: 'push', to: 'rawString', anchor: 'line' } },
  ...QUOTE_RULES,
  // Elements of a list and fields. The commas of "a, b := f()" are not at the end of a line.
  {
    name: ', at the end of a line',
    match: /,(?=\s*(?:\/[/*].*)?$)/,
    after: /^(?!(?:return|var|const|case|for|if)\b)/,
    action: { kind: 'endStatement' },
  },
  // A semicolon also separates the parts of a header, such as "if a := b(); a {".
  { name: '; in a header', match: /;(?=.*\{\s*(?:\/[/*].*)?$)/, action: { kind: 'skip', leaves: ';' } },
  createSwitchRule(SWITCH),
  ...createBracketRules(SYNTAX),
  createClosingBraceRule<GoContext>(['switchBody'], ['caseLabel', 'caseBody']),
];

export const GO_MACHINE: IMachine<GoContext> = {
  start: 'file',
  controlHeader: null,
  sharedRules: SHARED_RULES,
  contexts: {
    ...createBracketContexts(SYNTAX),
    ...createSwitchContexts(SYNTAX, SWITCH),
    ...QUOTE_CONTEXTS,
    rawString: createMultiLineStringContext('rawString', /`/, []),
  },
};
