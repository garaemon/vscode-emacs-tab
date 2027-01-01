import { BRACKET_RULES, IIndentRules } from '../indentRules';

/** The keywords between two parts of a block. "end" closes the last part. */
const BLOCK_PARTS: readonly string[] = ['elseif', 'else', 'catch', 'finally'];

const BLOCK_STARTS: readonly string[] = [
  'module', 'baremodule', 'struct', 'type', 'function', 'macro', 'if', 'for', 'while', 'try', 'let',
  'begin', 'quote', 'do',
];

export const JULIA_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([
    ...BRACKET_RULES.brackets,
    ...[...BLOCK_STARTS, ...BLOCK_PARTS].map((word): [string, string] => [word, 'end']),
  ]),
  bracketSeparators: new Map(BLOCK_PARTS.map((word) => [word, 'end'])),
  statementLists: new Set(['source_file', 'block']),
  statementParts: new Set(['elseif_clause', 'else_clause', 'catch_clause', 'finally_clause']),
  flatBodies: new Set(['module', 'baremodule']),
  comments: new Set(['line_comment', 'block_comment']),
  texts: new Set([
    'string_literal', 'command_literal', 'prefixed_string_literal', 'prefixed_command_literal',
    'content',
  ]),
  textDelimiters: [{ opener: '#=', closer: '=#' }, { opener: '"""', closer: '"""' }],
  trailingOperators: new Set(['=', 'operator', '&&', '||', '?', ':', '->', '::']),
  leadingOperator: /^(?:&&|\|\||[?:]\s|[-+*/=|])/,
};
