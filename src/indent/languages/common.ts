import { IRule, ITextContext } from '../machine';

/** Control statements without braces in C and the languages with a similar syntax. */
export const CONTROL_HEADER = new RegExp(
  String.raw`(?<![.\w$])(?:(?:if|while|with|switch)(?: (?:constexpr|consteval))?|` +
  String.raw`\w*(?:for_?each\w*|FOREACH)|for(?: (?:await|each))?) ?\(\)$|(?<![.\w$])(?:else|do)$`);

export const ESCAPE: IRule<never> =
  { name: 'escape', match: /\\[^]/, action: { kind: 'skip', leaves: '' } };

export function createBlockCommentContext<C extends string>(name: C): ITextContext<C> {
  return {
    holds: 'comment',
    summary: '',
    endsAtLineBreak: false,
    rules: [{ name: '*/', match: /\*\//, action: { kind: 'close', closes: [name], through: [] } }],
  };
}

/** Create the context of a string whose quote is not in the string without a backslash. */
export function createQuotedContext<C extends string>(name: C, quote: '"' | "'"): ITextContext<C> {
  return {
    holds: 'string',
    summary: '""',
    endsAtLineBreak: true,
    rules: [
      ESCAPE,
      {
        name: quote,
        match: new RegExp(quote),
        action: { kind: 'close', closes: [name], through: [] },
      },
    ],
  };
}

/** Create the context of a string that can have several lines. */
export function createMultiLineStringContext<C extends string>(
  name: C, closer: RegExp, rules: readonly IRule<C>[]): ITextContext<C> {
  return {
    holds: 'string',
    summary: '""',
    endsAtLineBreak: false,
    rules: [
      ...rules,
      {
        name: closer.source.replace(/\\/g, ''),
        match: closer,
        action: { kind: 'close', closes: [name], through: [] },
      },
    ],
  };
}
