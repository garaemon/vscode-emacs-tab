import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

/** The rules for C, C++, and the languages that extend them. */
export const CPP_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']'], ['[[', ']]']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['template_argument_list', 'template_parameter_list']),
  statementLists: new Set(['translation_unit', 'labeled_statement']),
  clauses: new Map([['case_statement', ':']]),
  clauseStart: /^(?:case\b|default\s*(?::|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: new RegExp(
    String.raw`^(?:(?:public|protected|private|signals|Q_SIGNALS)\b[^;({]*:(?!:)|` +
    String.raw`(?!default\b)[A-Za-z_]\w*\s*:(?!:)\s*(?:\/[/*].*)?$)`),
  controls: new Set([
    'if_statement', 'else_clause', 'for_statement', 'for_range_loop', 'while_statement',
    'do_statement',
  ]),
  controlHeaderEnds: new Set([')', 'condition_clause', 'parenthesized_expression', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'for', 'while', 'do']),
  headers: new Map(),
  // The name of a function can be in the line after its type.
  statementParts: new Set(['else_clause', 'catch_clause', 'while', 'function_declarator']),
  bodies: new Set([
    'compound_statement', 'declaration_list', 'field_declaration_list', 'enumerator_list',
    'initializer_list',
  ]),
  flatBodies: new Set(['namespace_definition', 'linkage_specification', 'namespace', 'extern']),
  lambdas: new Set(['lambda_expression']),
  annotations: new Set(['template_parameter_list', 'attribute_declaration']),
  expressionBraces: new Set(),
  operatorExpressions: new Set(['binary_expression', 'conditional_expression', 'concatenated_string']),
  comments: new Set(['comment']),
  texts: new Set(['raw_string_literal', 'raw_string_content', 'string_literal', 'char_literal']),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  rewriteCode: null,
  embeddedCode: null,
  directives: {
    start: /^#/,
    texts: new RegExp([
      String.raw`\/\/(?:\\\n|.)*`, String.raw`\/\*[^]*?(?:\*\/|$)`,
      String.raw`R"([^()\\\s"]{0,16})\([^]*?\)\1"`, String.raw`"(?:\\[^]|[^"\\\n])*"`,
      String.raw`'(?:\\.|[^'\\\n])+'`,
    ].join('|'), 'g'),
    macro: /^[A-Z][A-Z\d_]{2,}(?:\(.*\))?$/,
  },
  textDelimiters: [{ opener: '/*', closer: '*/' }],
  elements: null,
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    ...TRAILING_OPERATORS, '<<', '->', '::', 'return', 'new', 'delete', 'throw', 'co_return',
  ]),
  leadingOperator: new RegExp(
    String.raw`^(?:[?=%|^,"]|:(?!:)|\.(?!\.)|->|&&|<<|>>|\/(?![/*])|\+(?!\+)|-(?!-)|` +
    String.raw`(?:final|override|noexcept)\b)`),
  continuation: ONE_LEVEL_CONTINUATION,
};
