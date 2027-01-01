import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';

/** The rules for JavaScript and TypeScript, with and without JSX. */
export const JAVASCRIPT_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']'], ['${', '}']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['type_arguments', 'type_parameters']),
  statementLists: new Set(['program']),
  clauses: new Map([['switch_case', ':'], ['switch_default', ':']]),
  clauseStart: /^(?:case\b|default\s*(?::|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set([
    'if_statement', 'else_clause', 'for_statement', 'for_in_statement', 'while_statement',
    'do_statement', 'with_statement',
  ]),
  controlHeaderEnds: new Set([')', 'parenthesized_expression', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'for', 'while', 'do', 'with']),
  headers: new Map(),
  statementParts: new Set(['else_clause', 'catch_clause', 'finally_clause', 'while']),
  bodies: new Set([
    'statement_block', 'class_body', 'switch_body', 'interface_body', 'enum_body',
  ]),
  flatBodies: new Set(),
  lambdas: new Set(['arrow_function', 'function_expression', 'generator_function']),
  annotations: new Set(['decorator']),
  expressionBraces: new Set(['jsx_expression', 'template_substitution']),
  operatorExpressions: new Set(['binary_expression', 'ternary_expression']),
  comments: new Set(['comment', 'html_comment']),
  texts: new Set(['string', 'string_fragment', 'template_string', 'regex']),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  rewriteCode: null,
  embeddedCode: null,
  directives: null,
  textDelimiters: [{ opener: '/*', closer: '*/' }, { opener: '`', closer: '`' }],
  elements: {
    elements: new Set(['jsx_element']),
    openingTag: 'jsx_opening_element',
    closingTag: 'jsx_closing_element',
    selfClosingTag: 'jsx_self_closing_element',
    flatStart: null,
    voidStart: null,
    textStart: null,
  },
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    '=', '+=', '-=', '*=', '/=', '%=', '&&', '||', '??', '+', '-', '*', '/', '%', '|', '&', '^',
    '==', '!=', '===', '!==', '?', ':', '.', '?.', '=>', 'extends', 'implements',
    'instanceof', 'in', 'of', 'typeof', 'await', 'new',
  ]),
  leadingOperator: new RegExp(
    String.raw`^(?:[?:=%&|^]|\.(?!\.)|\*(?!\w*\s*\()|\+(?!\+)|-(?!-)|\/(?![/*>])|` +
    String.raw`(?:instanceof|in|extends|implements)\b)`),
  continuation: ONE_LEVEL_CONTINUATION,
};
