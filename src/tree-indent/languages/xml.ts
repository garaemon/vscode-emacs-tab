import { BRACKET_RULES, IIndentRules } from '../indentRules';

export const XML_RULES: IIndentRules = {
  ...BRACKET_RULES,
  brackets: new Map([['[', ']']]),
  statementLists: new Set(['document', 'prolog', 'content']),
  comments: new Set(['Comment']),
  texts: new Set(['CDSect', 'AttValue']),
  textDelimiters: [{ opener: '<!--', closer: '-->' }, { opener: '<![CDATA[', closer: ']]>' }],
  elements: {
    elements: new Set(['element']),
    openingTag: 'STag',
    closingTag: 'ETag',
    selfClosingTag: 'EmptyElemTag',
    flatStart: null,
    voidStart: null,
    textStart: null,
  },
};
