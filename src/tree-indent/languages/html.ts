import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const HTML_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map(),
  statementLists: new Set(['document']),
  embeddedCode: {
    node: 'raw_text',
    languages: [
      { openingTag: /^<style\b/i, languageId: 'css' },
      { openingTag: /\btype\s*=\s*["']?(?:application\/(?:ld\+)?json|importmap)\b/i, languageId: 'json' },
      // Another type is a template, or a language without rules here.
      { openingTag: /\btype\s*=\s*["']?(?!["'\s>]|module\b|(?:text|application)\/(?:x-)?(?:java|ecma)script\b)/i, languageId: null },
      { openingTag: /^/, languageId: 'javascript' },
    ],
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
    voidStart: new RegExp(
      String.raw`^<(?:area|base|br|col|embed|frame|hr|img|input|link|meta|param|source|track|wbr)\b`,
      'i'),
    textStart: /^<(?:pre|textarea)\b/i,
  },
};
