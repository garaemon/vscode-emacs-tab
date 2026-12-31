import { IIndentRules } from '../indentRules';

/** The rules for the shells with the syntax of the Bourne shell. */
export const SHELL_RULES: IIndentRules = {
  brackets: new Map([
    ['{', '}'], ['(', ')'], ['$(', ')'], ['`', '`'], ['then', 'fi'], ['else', 'fi'], ['do', 'done'],
    ['case', 'esac'],
  ]),
  bracketSeparators: new Map([['elif', 'fi'], ['else', 'fi']]),
  angleBrackets: new Set(),
  statementLists: new Set(['program']),
  clauses: new Map([['case_item', ')']]),
  clauseStart: /^(?!)/,
  clauseLevels: 1,
  clauseEnds: new Set([';;', ';&', ';;&']),
  outdentedStart: null,
  controls: new Set(),
  controlHeaderEnds: new Set(),
  controlKeywords: new Set(),
  statementParts: new Set(['then', 'elif_clause', 'else_clause', 'do_group']),
  bodies: new Set(['compound_statement']),
  flatBodies: new Set(),
  lambdas: new Set(),
  annotations: new Set(),
  expressionBraces: new Set(),
  operatorExpressions: new Set(),
  comments: new Set(['comment']),
  texts: new Set([
    'string', 'raw_string', 'ansi_c_string', 'string_content', 'heredoc_redirect', 'heredoc_body',
    'heredoc_content',
  ]),
  tokenLists: new Set(),
  markups: new Set(),
  directives: null,
  textDelimiters: [],
  elements: null,
  trailingOperators: new Set(['&&', '||', '|', '|&']),
  leadingOperator: /^(?:&&|\|)/,
};
