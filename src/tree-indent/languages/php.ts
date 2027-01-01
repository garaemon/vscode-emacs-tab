import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const PHP_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']'], ['#[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(),
  statementLists: new Set(['program']),
  clauses: new Map([
    ['case_statement', ':'], ['default_statement', ':'], ['colon_block', ':'],
    ['switch_block', ':'], ['for_statement', ':'],
  ]),
  clauseStart: /^(?:case\b|default\s*(?::|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set([
    'if_statement', 'else_clause', 'else_if_clause', 'for_statement', 'foreach_statement',
    'while_statement', 'do_statement',
  ]),
  controlHeaderEnds: new Set([')', 'parenthesized_expression', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'elseif', 'for', 'foreach', 'while', 'do']),
  headers: new Map(),
  statementParts: new Set([
    'else_clause', 'else_if_clause', 'catch_clause', 'finally_clause', 'while', 'endif', 'endfor',
    'endforeach', 'endwhile', 'endswitch',
  ]),
  bodies: new Set([
    'compound_statement', 'declaration_list', 'enum_declaration_list', 'switch_block', 'match_block',
  ]),
  flatBodies: new Set(),
  lambdas: new Set(['anonymous_function', 'anonymous_class', 'match_expression']),
  annotations: new Set(['attribute_list']),
  expressionBraces: new Set(),
  operatorExpressions: new Set(['binary_expression']),
  comments: new Set(['comment']),
  texts: new Set([
    'string', 'encapsed_string', 'string_content', 'heredoc', 'heredoc_body', 'nowdoc',
    'nowdoc_body', 'nowdoc_string',
  ]),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(['text', 'text_interpolation', 'php_tag']),
  rewriteCode: null,
  embeddedCode: null,
  directives: null,
  textDelimiters: [{ opener: '/*', closer: '*/' }],
  elements: null,
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    ...TRAILING_OPERATORS, '.=', '??', '===', '!==', '->', '=>', 'extends', 'implements',
    'instanceof', 'return', 'echo',
  ]),
  leadingOperator:
    /^(?:\?(?!>)|[:=%&|^*]|\.(?!\.)|\+(?!\+)|-(?!-)|\/(?![/*])|(?:instanceof|extends|implements)\b)/,
  continuation: ONE_LEVEL_CONTINUATION,
};
