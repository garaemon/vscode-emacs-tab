import { BRACKET_RULES, IIndentRules } from '../indentRules';
import { TRAILING_OPERATORS } from './operators';

export const PERL_RULES: IIndentRules = {
  ...BRACKET_RULES,
  // The elements of a list are alike.
  statementLists: new Set(['source_file', 'list_expression']),
  statementParts: new Set(['elsif', 'else', 'continue', 'catch', 'finally']),
  bodies: new Set(['block']),
  lambdas: new Set(['anonymous_subroutine_expression']),
  comments: new Set(['comment', 'pod']),
  texts: new Set([
    'string_literal', 'interpolated_string_literal', 'string_content', 'heredoc_content',
    'quoted_word_list', 'quoted_regexp', 'match_regexp', 'substitution_regexp',
    'regexp_content', 'command_string', 'data_section',
  ]),
  hereDocuments: new Set(['heredoc_content']),
  trailingOperators: new Set([...TRAILING_OPERATORS, '//', 'and', 'or', 'not', '=>', '->', '=~']),
  leadingOperator: /^(?:[?:=.|](?=\s)|&&|\|\||\/\/|->|[-+*](?=\s)|(?:and|or)\b)/,
};
