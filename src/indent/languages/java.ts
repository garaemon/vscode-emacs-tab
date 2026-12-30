import { IMachine } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, createSwitchContexts, createSwitchRule, IBracketSyntax, ISwitchSyntax,
  QUOTE_CONTEXTS, QUOTE_RULES, QuoteContext, SwitchContext,
} from './bracketLanguage';
import { CONTROL_HEADER, createMultiLineStringContext, ESCAPE } from './common';

export type JavaContext = BracketContext | SwitchContext | QuoteContext | 'textBlock';

const SYNTAX: IBracketSyntax = {
  leadingOperator: String.raw`[?:=%&|^*,+-](?!\+|-)|\.(?!\.)|->|\/(?![/*])|[<>]|` +
    String.raw`(?:instanceof|extends|implements|throws|permits)\b`,
  trailingOperator: String.raw`[*/%&|^=?.(]|->|(?<!\+)\+|(?<!-)-|\?.*:|` +
    String.raw`(?<![\w$])(?:return|new|throw|instanceof|extends|implements|throws|permits)`,
  trailingComma: ',',
  continuationLevels: 1,
  listStart: /(?:[=(,\]]|(?<![.\w$])enum \w+(?: implements .*)?)$/,
  declaration: /^(?!return\b)[^=?]*(?<!->)$/,
};

const SWITCH: ISwitchSyntax = {
  header: /(?<![.\w$])switch \(\)$/,
  caseStart: /case\b|default\s*(?::|->)/,
  caseEnd: /:(?!:)|->/,
  caseLevels: 1,
};

export const JAVA_MACHINE: IMachine<JavaContext> = {
  start: 'file',
  controlHeader: CONTROL_HEADER,
  sharedRules: [
    ...COMMENT_RULES,
    { name: '"""', match: /"""/, action: { kind: 'push', to: 'textBlock', anchor: 'line' } },
    ...QUOTE_RULES,
    createSwitchRule(SWITCH),
    ...createBracketRules(SYNTAX),
    createClosingBraceRule<JavaContext>(['switchBody'], ['caseLabel', 'caseBody']),
  ],
  contexts: {
    ...createBracketContexts(SYNTAX),
    ...createSwitchContexts(SYNTAX, SWITCH),
    ...QUOTE_CONTEXTS,
    textBlock: createMultiLineStringContext('textBlock', /"""/, [ESCAPE]),
  },
};
