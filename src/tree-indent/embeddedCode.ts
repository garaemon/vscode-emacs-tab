import { DecideIndents, IndentDecision } from '../indentDecision';
import { IEmbeddedCodeRules, IEmbeddedLanguage } from './indentRules';
import { IPoint, ISyntaxNode } from './syntaxNode';

/** A line in the code of another language, such as JavaScript in HTML. */
export interface IEmbeddedLine {
  readonly kind: 'embedded';
  readonly languageId: string;
  /** The line with the start of the opening tag. */
  readonly tagLine: number;
  /** The code starts after the opening tag, and ends before the closing one. */
  readonly start: IPoint;
  readonly end: IPoint;
}

export type LineDecision = IndentDecision | IEmbeddedLine;

/** The deciders of the embedded languages, by the identifier that VS Code gives the language. */
export type EmbeddedDeciders = ReadonlyMap<string, DecideIndents>;

/** Find the language of the code in the node. */
export function findEmbeddedLanguage(
  { node, languages }: IEmbeddedCodeRules, code: ISyntaxNode): IEmbeddedLanguage | null {
  const tagText = code.type === node ? findPreviousSibling(code)?.readText() : undefined;
  return tagText === undefined ? null :
    languages.find(({ openingTag }) => openingTag.test(tagText)) ?? null;
}

function findPreviousSibling({ parent, index }: ISyntaxNode): ISyntaxNode | null {
  return parent?.listChildren()[index - 1] ?? null;
}

/** Describe a line in embedded code, whose node is `code`. */
export function readEmbeddedLine(
  rules: IEmbeddedCodeRules, code: ISyntaxNode): LineDecision {
  const tag = findPreviousSibling(code) ?? code;
  const languageId = findEmbeddedLanguage(rules, code)?.languageId ?? null;
  return languageId === null ? { kind: 'keep' } : {
    kind: 'embedded', languageId, tagLine: tag.start.row, start: code.start, end: code.end,
  };
}

/** Decide the lines in embedded code with the rules of their languages. */
export function decideEmbeddedLines(
  deciders: EmbeddedDeciders, lines: readonly string[], firstLine: number,
  decisions: readonly LineDecision[]): IndentDecision[] {
  const results: IndentDecision[] = [];
  while (results.length < decisions.length) {
    const decision = decisions[results.length];
    if (decision.kind !== 'embedded') {
      results.push(decision);
      continue;
    }
    const line = firstLine + results.length;
    const nextIndex = decisions.findIndex((next, index) => index > results.length &&
      (next.kind !== 'embedded' || next.tagLine !== decision.tagLine));
    const lastLine = firstLine + (nextIndex < 0 ? decisions.length : nextIndex) - 1;
    results.push(...decideInCode(deciders, lines, decision, line, lastLine));
  }
  return results;
}

function decideInCode(
  deciders: EmbeddedDeciders, lines: readonly string[],
  { languageId, tagLine, start, end }: IEmbeddedLine, firstLine: number,
  lastLine: number): IndentDecision[] {
  const decideIndents = deciders.get(languageId);
  if (decideIndents === undefined) {
    return Array.from({ length: lastLine - firstLine + 1 }, () => ({ kind: 'keep' }));
  }
  const codeLines = lines.slice(start.row, end.row + 1).map((line, index) => {
    const row = start.row + index;
    return line.trimStart()
      .slice(row === start.row ? start.column : 0, row === end.row ? end.column : undefined);
  });
  return decideIndents(codeLines, firstLine - start.row, lastLine - start.row)
    .map((decision) => moveToDocument(decision, tagLine, start.row));
}

/** Count the lines from the start of the document. The code is one level deeper than its tag. */
function moveToDocument(
  decision: IndentDecision, tagLine: number, firstLine: number): IndentDecision {
  if (decision.kind === 'follow') {
    return { ...decision, line: decision.line + firstLine };
  }
  if (decision.kind !== 'indent') {
    return decision;
  }
  return decision.baseLine === null ?
    { ...decision, baseLine: tagLine, levels: decision.levels + 1 } :
    { ...decision, baseLine: decision.baseLine + firstLine };
}
