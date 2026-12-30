import { IMachine, IRule } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, createHoleContext, createSwitchContexts, createSwitchRule,
  IBracketSyntax, ISwitchSyntax, SwitchContext,
} from './bracketLanguage';
import { CONTROL_HEADER, createQuotedContext, ESCAPE } from './common';

export type GroovyContext = BracketContext | SwitchContext | 'hole' | 'singleQuoted' | 'string' | 'multiLineString';

const SYNTAX: IBracketSyntax = {
  leadingOperator: String.raw`[?:=%&|^*+-](?!\+|-)|\.(?!\.)|\/(?![/*])|[<>]|` +
    String.raw`(?:instanceof|extends|implements|throws|as|in)\b`,
  // "->" ends the parameters of a closure, so the next line starts a statement.
  trailingOperator: String.raw`[*/%&|^=?.(]|(?<!\+)\+|(?<!-)-|\?.*:|` +
    String.raw`(?<![\w$])(?:return|new|throw|instanceof|extends|implements|throws|as|in)`,
  trailingComma: ',',
  continuationLevels: 1,
  listStart: /(?<![.\w$])enum \w+(?: implements .*)?$/,
  declaration: /^(?:\w+ )*(?:class|interface|trait|void|def)\b[^=?]*$|^(?:\w+ )+\w+ ?\(\)(?: throws .*)?$/,
};

const SWITCH: ISwitchSyntax = {
  header: /(?<![.\w$])switch \(\)$/,
  caseStart: /case\b|default\s*(?::|->)/,
  caseEnd: /:(?!:)|->/,
  caseLevels: 1,
};

const HOLE: IRule<GroovyContext> =
  { name: '${', match: /\$\{/, action: { kind: 'push', to: 'hole', anchor: 'line' } };

export const GROOVY_MACHINE: IMachine<GroovyContext> = {
  start: 'file',
  controlHeader: CONTROL_HEADER,
  sharedRules: [
    ...COMMENT_RULES,
    { name: '#!', match: /#!.*/, when: 'lineStart', action: { kind: 'skip', leaves: '' } },
    {
      name: '/regex/',
      match: /\/(?:\\.|[^/\\])+\//,
      after: /(?:[=(,:~&|?]|^|(?<![\w$])(?:return|case|in))$/,
      action: { kind: 'skip', leaves: '""' },
    },
    {
      name: "'''",
      match: /('''|""")/,
      action: { kind: 'push', to: 'multiLineString', anchor: 'line', closer: '$1' },
    },
    { name: "'", match: /'/, action: { kind: 'push', to: 'singleQuoted', anchor: 'line' } },
    {
      name: '"',
      match: /(")/,
      action: { kind: 'push', to: 'string', anchor: 'line', closer: '$1' },
    },
    createSwitchRule(SWITCH),
    ...createBracketRules(SYNTAX),
    createClosingBraceRule<GroovyContext>(['switchBody', 'hole'], ['caseLabel', 'caseBody']),
  ],
  contexts: {
    ...createBracketContexts(SYNTAX),
    ...createSwitchContexts(SYNTAX, SWITCH),
    hole: createHoleContext(SYNTAX),
    singleQuoted: createQuotedContext('singleQuoted', "'"),
    string: { holds: 'string', summary: '""', endsAtLineBreak: true, rules: [ESCAPE, HOLE] },
    multiLineString: {
      holds: 'string', summary: '""', endsAtLineBreak: false, rules: [ESCAPE, HOLE],
    },
  },
};
