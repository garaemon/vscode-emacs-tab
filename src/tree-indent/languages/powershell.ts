import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const POWERSHELL_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([...BRACKET_RULES.brackets, ['@{', '}'], ['@(', ')'], ['$(', ')']]),
  statementLists: new Set([
    'program', 'statement_list', 'switch_clauses', 'script_block', 'script_block_body',
    'hash_literal_body', 'parameter_list', 'attribute_list', 'array_literal_expression',
  ]),
  statementParts: new Set([
    'elseif_clauses', 'elseif_clause', 'else_clause', 'catch_clauses', 'catch_clause',
    'finally_clause',
  ]),
  bodies: new Set([
    'statement_block', 'function_statement', 'switch_body', 'class_statement', 'enum_statement',
  ]),
  annotations: new Set(['attribute_list']),
  texts: new Set([
    'string_literal', 'expandable_string_literal', 'expandable_here_string_literal',
    'verbatim_string_characters', 'verbatim_here_string_characters',
  ]),
  // The grammar does not know these lines, and does not expect "param" after them.
  rewriteCode: (code) => code.replace(/^using\s+(?:assembly|module|namespace)\b.*$/gim, ''),
  textDelimiters: [{ opener: '<#', closer: '#>' }],
  trailingOperators: new Set(['|', '=', '+=', ',', '+', '-', '-and', '-or', '&&', '||']),
  leadingOperator: /^(?:\||\.(?=\w)|&&|-(?:and|or)\b)/,
};
