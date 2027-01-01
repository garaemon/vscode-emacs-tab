import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const JAVA_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['type_arguments', 'type_parameters']),
  statementLists: new Set(['program', 'enum_body_declarations']),
  clauses: new Map([['switch_block_statement_group', ':'], ['switch_rule', '->']]),
  clauseStart: /^(?:case\b|default\s*(?::|->|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set([
    'if_statement', 'for_statement', 'enhanced_for_statement', 'while_statement', 'do_statement',
  ]),
  controlHeaderEnds: new Set([')', 'parenthesized_expression', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'for', 'while', 'do']),
  headers: new Map(),
  statementParts: new Set(['else', 'catch_clause', 'finally_clause', 'while']),
  bodies: new Set([
    'block', 'class_body', 'interface_body', 'enum_body', 'annotation_type_body', 'switch_block',
    'constructor_body',
  ]),
  flatBodies: new Set(),
  lambdas: new Set(['lambda_expression', 'object_creation_expression', 'switch_expression']),
  annotations: new Set(['modifiers', 'annotation', 'marker_annotation']),
  expressionBraces: new Set(),
  operatorExpressions: new Set(),
  comments: new Set(['line_comment', 'block_comment']),
  texts: new Set(['string_literal', 'multiline_string_fragment']),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  rewriteCode: null,
  embeddedCode: null,
  directives: null,
  textDelimiters: [{ opener: '/*', closer: '*/' }, { opener: '"""', closer: '"""' }],
  elements: null,
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    ...TRAILING_OPERATORS, '->', 'extends', 'implements', 'throws', 'instanceof', 'return', 'new',
  ]),
  leadingOperator:
    /^(?:[?:=%&|^*]|\.(?!\.)|\+(?!\+)|-(?!-)|\/(?![/*])|(?:instanceof|extends|implements|throws)\b)/,
  continuation: ONE_LEVEL_CONTINUATION,
};
