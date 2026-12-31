import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const LUA_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([
    ...BRACKET_RULES.brackets, ['function', 'end'], ['then', 'end'], ['else', 'end'], ['do', 'end'],
    ['repeat', 'until'],
  ]),
  bracketSeparators: new Map([['elseif', 'end'], ['else', 'end']]),
  statementLists: new Set(['chunk', 'block']),
  statementParts: new Set(['elseif_statement', 'else_statement']),
  texts: new Set(['string', 'string_content']),
  textDelimiters: [{ opener: '[[', closer: ']]' }],
  trailingOperators: new Set([
    '=', '..', 'and', 'or', 'not', '+', '-', '*', '/', '%', '^', '==', '~=', '<', '>', '<=', '>=',
    'return',
  ]),
  leadingOperator: /^(?:(?:and|or)\b|\.\.|[-+*/%^=<>:.])/,
};
