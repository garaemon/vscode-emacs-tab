import { IIndentRules } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const DART_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['type_arguments', 'type_parameters']),
  statementLists: new Set(['program', 'labeled_statement']),
  clauses: new Map([
    ['switch_statement_case', ':'], ['switch_statement_default', ':'],
    // "case" in an ERROR node
    ['case_builtin', ':'],
  ]),
  clauseStart: /^(?:case\b|default\s*(?::|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set(['if_statement', 'for_statement', 'while_statement', 'do_statement']),
  controlHeaderEnds: new Set([')', 'parenthesized_expression', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'for', 'while', 'do']),
  headers: new Map([
    ['class', 'code'], ['enum', 'code'], ['extension', 'code'], ['mixin', 'code'],
  ]),
  statementParts: new Set(['else', 'catch_clause', 'finally_clause', 'on', 'while']),
  bodies: new Set([
    'block', 'class_body', 'enum_body', 'extension_body', 'mixin_body', 'switch_block',
    'switch_expression',
  ]),
  flatBodies: new Set(),
  lambdas: new Set(['function_expression_body']),
  annotations: new Set(['annotation']),
  expressionBraces: new Set(['template_substitution']),
  operatorExpressions: new Set(),
  comments: new Set(['comment', 'documentation_comment']),
  texts: new Set(['string_literal']),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  rewriteCode: null,
  embeddedCode: null,
  directives: null,
  textDelimiters: [
    { opener: '/*', closer: '*/' }, { opener: "'''", closer: "'''" }, { opener: '"""', closer: '"""' },
  ],
  elements: null,
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    ...TRAILING_OPERATORS, '=>', '??', '?.', '..', 'return', 'new', 'throw', 'is', 'as', 'await',
    'extends', 'implements', 'with', 'in',
  ]),
  leadingOperator: new RegExp(
    String.raw`^(?:[?:=%&|^*<>]|\.\.?(?!\.)|\+(?!\+)|-(?!-)|\/(?![/*])|` +
    String.raw`(?:is|as|extends|implements|with|on|show|hide|async|sync)\b(?!\s*[=(.]))`),
  continuation: { levels: 2, oneLevelStart: /^\.\./ },
};
