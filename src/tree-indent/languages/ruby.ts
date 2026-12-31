import { BRACKET_RULES, IIndentRules } from '../indentRules';

/** The keywords between two parts of a block. "end" closes the last part. */
const BLOCK_PARTS: readonly string[] = ['elsif', 'else', 'when', 'in', 'rescue', 'ensure'];

const BLOCK_STARTS: readonly string[] = [
  'class', 'module', 'def', 'if', 'unless', 'case', 'while', 'until', 'for', 'begin', 'do',
];

export const RUBY_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([
    ...BRACKET_RULES.brackets, ['#{', '}'], ['%w(', ')'], ['%i(', ')'],
    ...[...BLOCK_STARTS, ...BLOCK_PARTS].map((word): [string, string] => [word, 'end']),
  ]),
  bracketSeparators: new Map(BLOCK_PARTS.map((word) => [word, 'end'])),
  statementLists: new Set(['program', 'body_statement', 'block_body', 'then', 'do']),
  statementParts: new Set(['elsif', 'else', 'when', 'in_clause', 'rescue', 'ensure']),
  texts: new Set([
    'string', 'string_content', 'heredoc_body', 'heredoc_content', 'regex', 'subshell',
  ]),
  textDelimiters: [{ opener: '=begin', closer: '=end' }],
  trailingOperators: new Set([
    '=', '||=', '&&=', '+=', '<<', '&&', '||', 'and', 'or', 'not', '+', '-', '*', '/', '%', '|', '&',
    '==', '!=', '?', ':', '=>', '.', '&.',
  ]),
  leadingOperator: /^(?:&?\.(?!\.)|[?:](?=\s)|&&|\|\||(?:and|or)\b)/,
};
