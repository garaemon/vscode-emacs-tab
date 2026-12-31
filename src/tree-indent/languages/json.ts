import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const JSON_RULES: IIndentRules = {
  ...BRACKET_RULES,
  statementLists: new Set(['document']),
  textDelimiters: [{ opener: '/*', closer: '*/' }],
};
