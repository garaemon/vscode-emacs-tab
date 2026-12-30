import { IIndentRules } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const RUST_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['type_arguments', 'type_parameters']),
  statementLists: new Set(['source_file', 'or_pattern']),
  clauses: new Map([['where_clause', 'where']]),
  clauseStart: /^(?:where\b|\{)/,
  clauseLevels: 1,
  clauseEnds: new Set(['{', ';']),
  outdentedStart: null,
  controls: new Set(),
  controlHeaderEnds: new Set(),
  controlKeywords: new Set(),
  statementParts: new Set(['else_clause', 'where_clause']),
  bodies: new Set([
    'block', 'declaration_list', 'field_declaration_list', 'enum_variant_list', 'match_block',
  ]),
  lambdas: new Set(['closure_expression']),
  annotations: new Set(['attribute_item']),
  expressionBraces: new Set(),
  operatorExpressions: new Set(),
  comments: new Set(['line_comment', 'block_comment']),
  texts: new Set(['string_literal', 'raw_string_literal', 'string_content']),
  tokenLists: new Set(['token_tree']),
  markups: new Set(),
  textDelimiters: [{ opener: '/*', closer: '*/' }],
  elements: null,
  trailingOperators: new Set([...TRAILING_OPERATORS, '=>', '->', 'return', 'in']),
  leadingOperator: /^(?:[?=%^*+/-](?![/*])|&&|\|\|?(?!\|)|\.(?!\.)|as\b)/,
};
