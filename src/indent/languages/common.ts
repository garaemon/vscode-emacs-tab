import { IRule, ITextContext } from '../machine';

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
