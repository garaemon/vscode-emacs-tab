import { IIndentRules, ONE_LEVEL_CONTINUATION } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const GROOVY_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(['generics', 'type_arguments']),
  statementLists: new Set(['source_file']),
  clauses: new Map([['case', ':']]),
  clauseStart: /^(?:case\b|default\s*(?::|->|$))/,
  clauseLevels: 1,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set(['if_statement', 'for_loop', 'for_in_loop', 'while_loop', 'do_while_loop']),
  controlHeaderEnds: new Set([')', 'parenthesized_expression', 'else', 'do']),
  controlKeywords: new Set(['if', 'else', 'for', 'while', 'do']),
  headers: new Map(),
  statementParts: new Set(['else', 'catch', 'finally', 'while']),
  bodies: new Set(['closure', 'switch_block']),
  flatBodies: new Set(),
  lambdas: new Set(['argument_list', 'function_call', 'juxt_function_call']),
  annotations: new Set(['annotation']),
  expressionBraces: new Set(['interpolation']),
  operatorExpressions: new Set(),
  comments: new Set(['comment', 'groovy_doc']),
  texts: new Set(['string', 'string_content']),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  // After ";", the grammar reads "else" as a name.
  rewriteCode: (code) => code.replace(/;(?=\nelse\b)/g, ''),
  embeddedCode: null,
  directives: null,
  textDelimiters: [
    { opener: '/*', closer: '*/' }, { opener: "'''", closer: "'''" }, { opener: '"""', closer: '"""' },
  ],
  elements: null,
  forms: null,
  templateBlocks: null,
  trailingOperators: new Set([
    ...TRAILING_OPERATORS, 'return', 'new', 'throw', 'instanceof', 'extends', 'implements', 'throws',
    'as', 'in',
  ]),
  leadingOperator: new RegExp(
    String.raw`^(?:[?:=%&|^*<>]|\.(?!\.)|\+(?!\+)|-(?!-)|\/(?![/*])|` +
    String.raw`(?:instanceof|extends|implements|throws|as|in)\b)`),
  continuation: ONE_LEVEL_CONTINUATION,
};
