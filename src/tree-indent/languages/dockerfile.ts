import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const DOCKERFILE_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([['[', ']']]),
  statementLists: new Set(['source_file']),
  texts: new Set(['heredoc_block', 'heredoc_line']),
  trailingOperators: new Set(['\\', 'line_continuation']),
};
