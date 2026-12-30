import { IMachine, IRule } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, createHoleContext, createSwitchContexts, createSwitchRule,
  IBracketSyntax, ISwitchSyntax, SwitchContext,
} from './bracketLanguage';
import { CONTROL_HEADER, ESCAPE } from './common';

export type DartContext = BracketContext | SwitchContext | 'hole' | 'string' | 'multiLineString' | 'rawString';

const SYNTAX: IBracketSyntax = {
  leadingOperator: String.raw`[?:=%&|^*,+-](?!\+|-)|\.\.?|=>|\/(?![/*])|[<>]|['"]|` +
    String.raw`(?:is|as|extends|implements|with|on|show|hide|async|sync)\b(?!\s*[=(.])`,
  trailingOperator: String.raw`[*/%&|^=?.(]|=>|(?<!\+)\+|(?<!-)-|\?.*:|` +
    String.raw`(?<![\w$])(?:return|new|throw|is|as|await|extends|implements|with|in)`,
  trailingComma: ',',
  continuationLevels: 2,
  oneLevelOperator: /^\.\./,
  listStart: /(?:[=(,:?[>]|(?<![.\w$])(?:return|const|enum \w+(?: .*)?))$/,
  declaration: /^(?!return\b)(?:[^=?]*|[\w.]+ ?\(\) : .*)(?<!=>)$/,
};

const SWITCH: ISwitchSyntax = {
  header: /(?<![.\w$])switch \(\)$/,
  caseStart: /case\b|default\s*:/,
  caseEnd: /:/,
  caseLevels: 1,
};

const HOLE: IRule<DartContext> =
  { name: '${', match: /\$\{/, action: { kind: 'push', to: 'hole', anchor: 'line' } };

export const DART_MACHINE: IMachine<DartContext> = {
  start: 'file',
  controlHeader: CONTROL_HEADER,
  sharedRules: [
    ...COMMENT_RULES,
    {
      name: "r'",
      match: /r('''|"""|'|")/,
      action: { kind: 'push', to: 'rawString', anchor: 'line', closer: '$1' },
    },
    {
      name: "'''",
      match: /('''|""")/,
      action: { kind: 'push', to: 'multiLineString', anchor: 'line', closer: '$1' },
    },
    {
      name: "'",
      match: /(['"])/,
      action: { kind: 'push', to: 'string', anchor: 'line', closer: '$1' },
    },
    createSwitchRule(SWITCH),
    ...createBracketRules(SYNTAX),
    createClosingBraceRule<DartContext>(['switchBody', 'hole'], ['caseLabel', 'caseBody']),
  ],
  contexts: {
    ...createBracketContexts(SYNTAX),
    ...createSwitchContexts(SYNTAX, SWITCH),
    hole: createHoleContext(SYNTAX),
    string: { holds: 'string', summary: '""', endsAtLineBreak: true, rules: [ESCAPE, HOLE] },
    multiLineString: {
      holds: 'string', summary: '""', endsAtLineBreak: false, rules: [ESCAPE, HOLE],
    },
    rawString: { holds: 'string', summary: '""', endsAtLineBreak: false, rules: [] },
  },
};
