import { IIndentRules } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const GO_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(),
  statementLists: new Set(['source_file', 'statement_list', 'labeled_statement']),
  clauses: new Map([
    ['expression_case', ':'], ['type_case', ':'], ['communication_case', ':'],
    ['default_case', ':'],
  ]),
  clauseStart: /^(?:case\b|default\s*(?::|$))/,
  clauseLevels: 0,
  clauseEnds: new Set(),
  outdentedStart: /^(?!default\b)\w+:(?!=)\s*(?:\/[/*].*)?$/,
  controls: new Set(),
  controlHeaderEnds: new Set(),
  controlKeywords: new Set(),
  statementParts: new Set(['else']),
  bodies: new Set(['block']),
  lambdas: new Set(['func_literal']),
  annotations: new Set(),
  expressionBraces: new Set(),
  operatorExpressions: new Set(),
  comments: new Set(['comment']),
  texts: new Set(['raw_string_literal', 'raw_string_literal_content']),
  tokenLists: new Set(),
  markups: new Set(),
  textDelimiters: [{ opener: '/*', closer: '*/' }, { opener: '`', closer: '`' }],
  elements: null,
  trailingOperators: new Set([...TRAILING_OPERATORS, ':=', '<-']),
  leadingOperator: /^(?!)/,
};
