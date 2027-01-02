import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const SWIFT_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['type_arguments', 'type_parameters']),
  statementLists: new Set(['source_file', 'statements']),
  clauses: new Map([['switch_entry', ':']]),
  clauseStart: /^(?:case\b|(?:@unknown\s+)?default\s*(?::|$))/,
  clauseLevels: 0,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set(),
  controlHeaderEnds: new Set(),
  controlKeywords: new Set(),
  headers: new Map([
    ['if', 'code'], ['guard', 'code'], ['while', 'code'], ['for', 'code'], ['switch', 'clauses'],
    ['class', 'code'], ['struct', 'code'], ['enum', 'code'], ['extension', 'code'],
    ['protocol', 'code'], ['func', 'code'],
  ]),
  statementParts: new Set(['else', 'catch_block', 'while']),
  bodies: new Set([
    'function_body', 'class_body', 'enum_class_body', 'protocol_body', 'computed_property',
    'if_statement', 'guard_statement', 'for_statement', 'while_statement', 'repeat_while_statement',
    'do_statement', 'switch_statement', 'catch_block', 'computed_getter', 'computed_setter',
    'willset_didset_block', 'willset_clause', 'didset_clause', 'protocol_property_requirements',
  ]),
  flatBodies: new Set(),
  lambdas: new Set(),
  annotations: new Set(['modifiers', 'attribute']),
  expressionBraces: new Set(),
  operatorExpressions: new Set(),
  comments: new Set(['comment', 'multiline_comment']),
  texts: new Set(['line_string_literal', 'multi_line_string_literal', 'raw_string_literal']),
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
    // The "?" at the end of a line belongs to a type, such as "Int?".
    ...TRAILING_OPERATORS.filter((operator) => operator !== '?'), '->', '??', 'return', 'throw', 'throws', 'is', 'as', 'where', 'in',
  ]),
  leadingOperator: new RegExp(
    String.raw`^(?:\?\?|[?:=%&|^*+-](?=\s)|\.(?!\.)|&&|\|\||->|\/(?![/*])|(?:where|as|is)\b)`),
  continuation: ONE_LEVEL_CONTINUATION,
};
