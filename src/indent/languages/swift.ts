import { IMachine, IRule } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, createSwitchContexts, createSwitchRule, IBracketSyntax, ISwitchSyntax,
  SwitchContext,
} from './bracketLanguage';
import { ESCAPE } from './common';

export type SwiftContext = BracketContext | SwitchContext | 'string' | 'multiLineString' | 'rawString';

const SYNTAX: IBracketSyntax = {
  leadingOperator: String.raw`\?\?|[?:=%&|^*+-](?=\s)|\.(?!\.)|&&|\|\||->|\/(?![/*])|where\b`,
  trailingOperator: String.raw`[*/%&|^=.(+-]|(?<=\s)\?|->|\?.*:|(?<![\w$])(?:return|as|is|where|throws)`,
  trailingComma: ',',
  continuationLevels: 1,
  listStart: null,
  declaration: /^(?:\w+ )*(?:if|guard|while|for|func|init|class|struct|enum|extension|protocol)\b[^{]*$/,
};

const SWITCH: ISwitchSyntax = {
  header: /(?<![.\w$])switch\b[^{}]*$/,
  caseStart: /case\b|(?:@unknown\s+)?default\s*:/,
  caseEnd: /:/,
  caseLevels: 0,
};

const HOLE: IRule<SwiftContext> =
  { name: '\\(', match: /\\\(/, action: { kind: 'push', to: 'parentheses', anchor: 'line' } };

export const SWIFT_MACHINE: IMachine<SwiftContext> = {
  start: 'file',
  controlHeader: null,
  sharedRules: [
    ...COMMENT_RULES,
    {
      name: '#"',
      match: /#("(?:"")?)/,
      action: { kind: 'push', to: 'rawString', anchor: 'line', closer: '$1#' },
    },
    { name: '"""', match: /"""/, action: { kind: 'push', to: 'multiLineString', anchor: 'line' } },
    { name: '"', match: /"/, action: { kind: 'push', to: 'string', anchor: 'line' } },
    createSwitchRule(SWITCH),
    ...createBracketRules(SYNTAX),
    createClosingBraceRule<SwiftContext>(['switchBody'], ['caseLabel', 'caseBody']),
  ],
  contexts: {
    ...createBracketContexts(SYNTAX),
    ...createSwitchContexts(SYNTAX, SWITCH),
    string: {
      holds: 'string',
      summary: '""',
      endsAtLineBreak: true,
      rules: [
        HOLE,
        ESCAPE,
        { name: '"', match: /"/, action: { kind: 'close', closes: ['string'], through: [] } },
      ],
    },
    multiLineString: {
      holds: 'string',
      summary: '""',
      endsAtLineBreak: false,
      rules: [
        HOLE,
        ESCAPE,
        {
          name: '"""',
          match: /"""/,
          action: { kind: 'close', closes: ['multiLineString'], through: [] },
        },
      ],
    },
    rawString: { holds: 'string', summary: '""', endsAtLineBreak: false, rules: [] },
  },
};
