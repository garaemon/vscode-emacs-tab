/** An indent relative to the current indent of another line. */
export interface IPlace {
  /** null stands for the first column. */
  readonly baseLine: number | null;
  readonly levels: number;
}

/**
 * - indent: put the line `levels` levels and `columns` columns deeper than the base line.
 * - keep: do not touch the line, because its indent is a part of a string.
 * - unknown: the line is not in the language of the rules.
 * - follow: keep the distance to another line, because the line has a shape of its own.
 */
export type IndentDecision =
  | (IPlace & { readonly kind: 'indent'; readonly columns: number })
  | { readonly kind: 'keep' }
  | { readonly kind: 'unknown' }
  | { readonly kind: 'follow'; readonly line: number };

/** A decision that gives the line an indent. */
export type PlacedIndent = Extract<IndentDecision, { kind: 'indent' }>;

/** Decide the indent of every line from `firstLine` to `lastLine`. */
export type DecideIndents = (
  lines: readonly string[], firstLine: number, lastLine: number) => IndentDecision[];

/**
 * Align the lines of a comment whose lines all start with "*". Other comments keep their shape,
 * such as a comment that contains a drawing.
 */
export function decideCommentIndent(
  lines: readonly string[], openingLine: number, line: number): IndentDecision {
  const isAligned = /^\s*\/\*/.test(lines[openingLine]) &&
    lines.slice(openingLine + 1, line + 1)
      .every((commentLine) => /^\s*(?:\*|$)/.test(commentLine));
  if (!isAligned && lines[line].trim() !== '') {
    return { kind: 'follow', line: openingLine };
  }
  let previousLine = line - 1;
  while (previousLine > openingLine && lines[previousLine].trim() === '') {
    --previousLine;
  }
  return {
    kind: 'indent',
    baseLine: previousLine,
    levels: 0,
    columns: isAligned && previousLine === openingLine ? 1 : 0,
  };
}
