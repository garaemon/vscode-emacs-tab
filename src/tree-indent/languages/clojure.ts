import { BRACKET_RULES, IIndentRules } from '../indentRules';

/** The names with arguments and then a body, as in clojure-mode of Emacs. */
const BODY_NAMES: readonly string[] = [
  'def[^/]*', 'with-[^/]*', 'when[^/]*', 'if(?:-[^/]*)?', 'let(?:fn)?', 'ns', 'doseq', 'dotimes',
  'loop', '(?:bound-)?fn', 'for', 'while', 'catch', 'binding', 'testing', 'are', '[^/]*case',
  'condp', 'cond->>?', 'as->', 'doto', 'reify', 'proxy', 'extend[^/]*', 'go-loop', 'locking',
];

/** The names with nothing but a body. */
const PLAIN_BODY_NAMES: readonly string[] = [
  'do', 'try', 'finally', 'cond', 'delay', 'future', 'comment', 'go', 'thread', 'with-out-str',
];

/** Match one of the names. A namespace can be in front of them. */
function matchNames(names: readonly string[]): RegExp {
  return new RegExp(`^(?:[^/]*/)?(?:${names.join('|')})$`);
}

export const CLOJURE_RULES: IIndentRules = {
  ...BRACKET_RULES,
  statementLists: new Set(['source']),
  texts: new Set(['str_lit', 'regex_lit']),
  forms: {
    names: new Set(['sym_lit', 'kwd_lit']),
    bodyStart: matchNames(BODY_NAMES),
    plainBodyStart: matchNames(PLAIN_BODY_NAMES),
    methodOwnerStart: /^(?:def(?:type|record|protocol)|extend-.*|reify|proxy|letfn)$/,
  },
};
