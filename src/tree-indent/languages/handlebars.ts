import { BRACKET_RULES, IEmbeddedLanguage, IIndentRules } from '../indentRules';
import { ELEMENT_LANGUAGES, VOID_START } from './html';

/** Other elements can have a "type" too, such as "<input>". */
const LANGUAGES: readonly IEmbeddedLanguage[] = ELEMENT_LANGUAGES.map(
  ({ openingTag, languageId }) => ({
    openingTag: new RegExp(`(?=^<(?:script|style)\\b)[^]*?(?:${openingTag.source})`, 'i'), languageId,
  }));

/** The start of "{{else}}", "{{^}}", or a closing tag. */
const PART_START = /^\{\{~?(?:\/|\^|else\b)/;

const VOID_TAGS = new RegExp(`(${VOID_START.source.replace('^', '')}[^<>]*?)/?>`, 'gi');

/**
 * Rewrite the code that the parser misreads:
 * - Empty the lines in "<script>" and "<style>", because the parser expects a template there. Without
 *   a closing tag, add one behind a letter, which keeps the last line in the element.
 * - Close elements such as "<br>".
 * - Replace "{{{a}}}" with "{{a}}".
 */
function rewriteCode(code: string): string {
  return code
    .replace(/(<(script|style)\b[^<>]*>)([^]*?)(<\/\2\b|<\/\w*$|$)/gi,
      (_, tag: string, name: string, content: string, end: string) =>
        tag + content.replace(/./g, '') + (end === '' ? `x</${name}>` : end))
    .replace(VOID_TAGS, '$1/>')
    .replace(/\{(?=\{\{)|\}(?=\}\})/g, '');
}

export const HANDLEBARS_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([['(', ')'], ['{{', '}}'], ['{{#', '}}']]),
  statementLists: new Set(['template']),
  comments: new Set(['comment_statement']),
  outdentedStart: PART_START,
  rewriteCode,
  templateBlocks: {
    block: 'block_statement',
    openingTag: 'block_statement_start',
    closingTag: 'block_statement_end',
    singleTag: 'mustache_statement',
    partStart: PART_START,
    closingTagStart: /^\{\{~?\//,
  },
  embeddedCode: { node: 'text_node', languages: LANGUAGES },
  textDelimiters: [
    { opener: '<!--', closer: '-->' },
    { opener: '{{!--', closer: '--}}' },
  ],
  elements: {
    elements: new Set(['element_node']),
    openingTag: 'element_node_start',
    closingTag: 'element_node_end',
    selfClosingTag: 'element_node_void',
    flatStart: /^<html\b/i,
    voidStart: null,
    textStart: /^<(?:pre|textarea)\b/i,
  },
};
