import { IMachine, IRule } from '../machine';
import {
  BracketContext, createBracketContexts, createBracketRules, createClosingBraceRule,
  createSwitchContexts, createSwitchRule, IBracketSyntax, ISwitchSyntax, SwitchContext,
} from './bracketLanguage';
import { CONTROL_HEADER, createMultiLineStringContext, ESCAPE } from './common';

export type PhpContext =
  | BracketContext | SwitchContext | 'document' | 'html' | 'alternativeBlock' | 'singleQuotedLines'
  | 'doubleQuotedLines' | 'hereDocument';

const SYNTAX: IBracketSyntax = {
  leadingOperator: String.raw`\?(?!>)|[:=%&|^*,+-](?!\+|-)|\.(?!\.)|->|=>|\/(?![/*])|[<>](?!\?)|` +
    String.raw`(?:instanceof|extends|implements|and|or)\b`,
  trailingOperator: String.raw`[*/%&|^=?.(]|=>|->|(?<!\+)\+|(?<!-)-|\?.*:|` +
    String.raw`(?<![\w$])(?:return|new|throw|instanceof|extends|implements|echo|and|or)`,
  trailingComma: ',',
  continuationLevels: 1,
  listStart: /(?<![\w$])match ?\(\)$/,
  declaration: /^(?!return\b)[^=?]*$/,
};

const SWITCH: ISwitchSyntax = {
  header: /(?<![\w$])switch ?\(\)$/,
  caseStart: /case\b|default\s*:/,
  caseEnd: /:(?!:)|;/,
  caseLevels: 1,
};

const BRACKET_CONTEXTS = createBracketContexts(SYNTAX);

const SHARED_RULES: readonly IRule<PhpContext>[] = [
  { name: '?>', match: /\?>/, action: { kind: 'push', to: 'html', anchor: 'line' } },
  // The end tag also ends a comment, but "#[" starts an attribute.
  { name: '//', match: /(?:\/\/|#(?!\[)).*?(?=\?>|$)/, action: { kind: 'skip', leaves: '' } },
  { name: '/*', match: /\/\*/, action: { kind: 'push', to: 'blockComment', anchor: 'line' } },
  {
    name: '<<<',
    match: /<<<\s*["']?(\w+)["']?/,
    action: { kind: 'awaitText', to: 'hereDocument', closer: '(?<=^\\s*)$1\\b' },
  },
  { name: "'", match: /'/, action: { kind: 'push', to: 'singleQuotedLines', anchor: 'line' } },
  { name: '"', match: /"/, action: { kind: 'push', to: 'doubleQuotedLines', anchor: 'line' } },
  {
    name: 'if ():',
    match: /:(?!:)/,
    after: /(?<![\w$>])(?:if|else|elseif|for|foreach|while|switch)(?: ?\(\))?$/,
    action: { kind: 'push', to: 'alternativeBlock', anchor: 'statement' },
  },
  createSwitchRule(SWITCH),
  ...createBracketRules(SYNTAX),
  createClosingBraceRule<PhpContext>(
    ['switchBody'], ['caseLabel', 'caseBody', 'alternativeBlock']),
];

/** PHP. The machine reads the HTML around the code, but does not indent it. */
export const PHP_MACHINE: IMachine<PhpContext> = {
  start: 'document',
  controlHeader: CONTROL_HEADER,
  sharedRules: SHARED_RULES,
  contexts: {
    ...BRACKET_CONTEXTS,
    ...createSwitchContexts(SYNTAX, SWITCH),
    document: {
      holds: 'markup',
      summary: '',
      endsAtLineBreak: false,
      rules: [{
        name: '<?php',
        match: /<\?(?!xml)(?:php\b|=)?/,
        action: { kind: 'replace', to: 'file' },
      }],
    },
    html: {
      holds: 'markup',
      summary: '',
      endsAtLineBreak: false,
      rules: [{
        name: '<?php',
        match: /<\?(?!xml)(?:php\b|=)?/,
        action: { kind: 'close', closes: ['html'], through: [] },
      }],
    },
    alternativeBlock: {
      holds: 'code',
      // "else (): " after the block opens the next one.
      summary: 'else',
      levels: 1,
      continuation: {
        after: new RegExp(`(?:${SYNTAX.trailingOperator}|${SYNTAX.trailingComma})$`),
        levelsAfter: 1,
        before: new RegExp(`^(?:${SYNTAX.leadingOperator})`),
        levelsBefore: 1,
      },
      rules: [
        {
          name: 'endif',
          match: /end(?:if|for|foreach|while|switch)\b|else(?:\s*if)?\b(?=.*:\s*(?:\?>.*|\/\/.*)?$)/,
          when: 'statementStart',
          action: { kind: 'close', closes: ['alternativeBlock'], through: [] },
        },
      ],
    },
    singleQuotedLines: createMultiLineStringContext('singleQuotedLines', /'/, [ESCAPE]),
    doubleQuotedLines: createMultiLineStringContext('doubleQuotedLines', /"/, [ESCAPE]),
    hereDocument: { holds: 'string', summary: '""', endsAtLineBreak: false, rules: [] },
  },
};
