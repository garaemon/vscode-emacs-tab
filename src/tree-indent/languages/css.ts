import { BRACKET_RULES, IIndentRules } from '../indentRules';

/**
 * The rules for CSS, SCSS, and Less. They share the grammar of SCSS. It reads unfinished CSS better
 * than the grammar of CSS, and Less has no grammar in the packages that this extension uses.
 */
export const CSS_RULES: IIndentRules = {
  ...BRACKET_RULES,
  // The selectors in front of a block are alike. So are the lines of a comment with "///".
  statementLists: new Set(['stylesheet', 'selectors', 'keyframe_block', 'sassdoc_block']),
  statementParts: new Set(['else_clause']),
  bodies: new Set(['block', 'mixin_block', 'keyframe_block_list']),
  comments: new Set(['comment', 'js_comment', 'single_line_comment']),
  textDelimiters: [{ opener: '/*', closer: '*/' }],
};
