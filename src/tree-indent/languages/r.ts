import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const R_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([...BRACKET_RULES.brackets, ['[[', ']]']]),
  statementLists: new Set(['program', 'braced_expression']),
  controls: new Set([
    'if_statement', 'for_statement', 'while_statement', 'repeat_statement', 'function_definition',
  ]),
  controlHeaderEnds: new Set([')', 'else', 'repeat']),
  controlKeywords: new Set(['if', 'for', 'while', 'repeat', 'function', 'else']),
  statementParts: new Set(['else']),
  bodies: new Set(['braced_expression']),
  texts: new Set(['string', 'string_content']),
  trailingOperators: new Set([
    // "special" is an operator such as "%>%".
    'special', '|>', '<-', '<<-', '=', '+', '-', '*', '/', '^', '&', '&&', '|', '||', '~', '==', '!=',
    '<', '>', '<=', '>=',
  ]),
  leadingOperator: /^(?:%[^%]*%|\|>|[-+*/^&|~=<>])/,
};
