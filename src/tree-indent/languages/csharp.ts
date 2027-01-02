import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const CSHARP_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['type_argument_list', 'type_parameter_list']),
  statementLists: new Set(['compilation_unit', 'global_statement', 'labeled_statement']),
  clauses: new Map([['switch_section', ':']]),
  clauseStart: /^(?:case\b|default\s*(?::|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set([
    'if_statement', 'for_statement', 'foreach_statement', 'while_statement', 'do_statement',
    'using_statement', 'lock_statement', 'fixed_statement',
  ]),
  controlHeaderEnds: new Set([')', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'for', 'foreach', 'while', 'do', 'using', 'lock', 'fixed']),
  headers: new Map(),
  statementParts: new Set(['else', 'catch_clause', 'finally_clause', 'while']),
  bodies: new Set([
    'block', 'declaration_list', 'enum_member_declaration_list', 'accessor_list', 'switch_body',
    'initializer_expression', 'switch_expression', 'property_pattern_clause',
    'anonymous_object_creation_expression',
  ]),
  flatBodies: new Set(),
  lambdas: new Set(['lambda_expression', 'anonymous_method_expression']),
  annotations: new Set(['attribute_list']),
  expressionBraces: new Set(['interpolation']),
  operatorExpressions: new Set(),
  comments: new Set(['comment']),
  texts: new Set([
    'string_literal', 'verbatim_string_literal', 'raw_string_literal', 'raw_string_content',
    'interpolated_string_expression', 'string_content',
  ]),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  rewriteCode: null,
  embeddedCode: null,
  directives: {
    // The sections of a file are as deep as the code in them, unlike the other directives.
    start: /^#(?!\s*(?:end)?region\b)/,
    texts: new RegExp([
      String.raw`\/\/.*`, String.raw`\/\*[^]*?(?:\*\/|$)`, String.raw`("{3,})[^]*?\1`,
      String.raw`(?:@\$?|\$@)"(?:""|[^"])*"`, String.raw`"(?:\\.|[^"\\\n])*"`,
      String.raw`'(?:\\.|[^'\\\n])+'`,
    ].join('|'), 'g'),
    macro: null,
  },
  textDelimiters: [{ opener: '/*', closer: '*/' }],
  elements: null,
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    ...TRAILING_OPERATORS, '=>', '??', '?.', 'return', 'new', 'throw', 'is', 'as', 'in', 'and', 'or',
  ]),
  leadingOperator: new RegExp(
    String.raw`^(?:[?:=%&|^*<>]|\.(?!\.)|\+(?!\+)|-(?!-)|\/(?![/*])|` +
    String.raw`(?:is|as|where|select|orderby|group|join)\b(?!\s*[=(.]))`),
  continuation: ONE_LEVEL_CONTINUATION,
};
