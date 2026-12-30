import { IMachine } from '../machine';
import {
  BracketContext, COMMENT_RULES, createBracketContexts, createBracketRules,
  createClosingBraceRule, IBracketSyntax,
} from './bracketLanguage';
import { createMultiLineStringContext, ESCAPE } from './common';

export type RustContext = BracketContext | 'string' | 'rawString';

const SYNTAX: IBracketSyntax = {
  // "|" also separates the patterns of an arm, which are as deep as the first one.
  leadingOperator: String.raw`[?=%^+/-](?!\/|\*|>)|\.(?!\.)|\.\.=|->|&&|\|\||[<>]|as\b|else\b(?!)`,
  trailingOperator: String.raw`[*/%&|^=.(+]|=>|->|(?<!-)-|(?<![\w$])(?:return|in|as|where|let|else(?!))`,
  trailingComma: String.raw`^where\b.*,`,
  continuationLevels: 1,
  listStart: null,
  declaration: null,
};

const BRACKET_CONTEXTS = createBracketContexts(SYNTAX);

export const RUST_MACHINE: IMachine<RustContext> = {
  start: 'file',
  controlHeader: null,
  sharedRules: [
    ...COMMENT_RULES,
    {
      name: 'r#"',
      match: /(?:b|c)?r(#*)"/,
      action: { kind: 'push', to: 'rawString', anchor: 'line', closer: '"$1(?!#)' },
    },
    // A quote also starts a lifetime, such as "'a", which has no second quote.
    {
      name: "'a'",
      match: /'(?:\\(?:u\{\w*\}|x\w\w|.)|[^\\'])'/,
      action: { kind: 'skip', leaves: '""' },
    },
    { name: '"', match: /"/, action: { kind: 'push', to: 'string', anchor: 'line' } },
    {
      name: ',',
      match: /,/,
      after: /^(?!where\b)/,
      action: { kind: 'endStatement' },
    },
    ...createBracketRules(SYNTAX),
    createClosingBraceRule([], []),
  ],
  contexts: {
    ...BRACKET_CONTEXTS,
    string: createMultiLineStringContext('string', /"/, [ESCAPE]),
    rawString: { holds: 'string', summary: '""', endsAtLineBreak: false, rules: [] },
    blockComment: {
      ...BRACKET_CONTEXTS.blockComment,
      holds: 'comment',
      endsAtLineBreak: false,
      rules: [
        { name: '/*', match: /\/\*/, action: { kind: 'push', to: 'blockComment', anchor: 'line' } },
        ...BRACKET_CONTEXTS.blockComment.rules,
      ],
    },
  },
};
