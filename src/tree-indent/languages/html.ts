import { BRACKET_RULES, IEmbeddedLanguage, IIndentRules } from '../indentRules';

/** The start of an element without children, such as "<br>". */
export const VOID_START =
  /^<(?:area|base|br|col|embed|frame|hr|img|input|link|meta|param|source|track|wbr)\b/i;

/** The languages in "<style>" and "<script>". */
export const ELEMENT_LANGUAGES: readonly IEmbeddedLanguage[] = [
  { openingTag: /^<style\b/i, languageId: 'css' },
  { openingTag: /\btype\s*=\s*["']?(?:application\/(?:ld\+)?json|importmap)\b/i, languageId: 'json' },
  // Another type is a template, or a language without rules here.
  { openingTag: /\btype\s*=\s*["']?(?!["'\s>]|module\b|(?:text|application)\/(?:x-)?(?:java|ecma)script\b)/i, languageId: null },
  { openingTag: /^<script\b/i, languageId: 'javascript' },
];

export const HTML_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map(),
  statementLists: new Set(['document']),
  embeddedCode: {
    node: 'raw_text',
    languages: ELEMENT_LANGUAGES,
  },
  textDelimiters: [
    { opener: '<!--', closer: '-->' },
    { opener: '<script', closer: '</script>' },
    { opener: '<style', closer: '</style>' },
  ],
  elements: {
    elements: new Set(['element', 'script_element', 'style_element']),
    openingTag: 'start_tag',
    closingTag: 'end_tag',
    selfClosingTag: 'self_closing_tag',
    // VS Code does not indent "<head>" and "<body>" either.
    flatStart: /^<html\b/i,
    voidStart: VOID_START,
    textStart: /^<(?:pre|textarea)\b/i,
  },
};
