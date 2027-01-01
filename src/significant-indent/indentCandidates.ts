import { Parser } from 'web-tree-sitter';
import { PlacedIndent } from '../indentDecision';
import { ICodeAbove, ILogicalLine, IOpenBracket, readCodeAbove } from './codeAbove';
import { findLastIndex } from './findLastIndex';
import { ISignificantIndentRules } from './rules';

/** List the indents that a line can have. The most likely one comes first. */
export type ListIndentCandidates = (
  lines: readonly string[], line: number) => readonly PlacedIndent[];

/** An indent, and where the shallower ones are. */
interface ICandidate {
  readonly decision: PlacedIndent;
  /** The other candidates must be in front of this column. */
  readonly limit: number;
}

/**
 * List the indents of a line with the code above it. The code below does not matter, because its
 * indent depends on the one of the line.
 */
export function listIndentCandidatesWithTree(
  parser: Parser, rules: ISignificantIndentRules, lines: readonly string[],
  line: number): readonly PlacedIndent[] {
  const linesAbove = lines.slice(0, line);
  const code = readCodeAbove(parser, rules, linesAbove);
  const { decision, limit } = findDeepestCandidate(rules, code, lines, line);
  return [decision, ...listShallowerPlaces(code.logicalLines, limit)];
}

function findDeepestCandidate(
  rules: ISignificantIndentRules, { logicalLines, openBrackets, openTextRow }: ICodeAbove,
  lines: readonly string[], line: number): ICandidate {
  const text = lines[line].trimStart();
  const statementIndex = findLastIndex(logicalLines, ({ isComment }) => !isComment);
  const lastLine = logicalLines[logicalLines.length - 1];
  if (lastLine === undefined) {
    return { decision: { kind: 'indent', baseLine: null, levels: 0, columns: 0 }, limit: 0 };
  }
  const statement = logicalLines[statementIndex];
  if (statement === undefined) {
    return placeAt(lastLine, lastLine.column);
  }
  const textRow = openTextRow ?? findIndentedText(rules, statement);
  if (textRow !== null) {
    return placeInText(rules, statement, textRow, lines, line);
  }
  const openBracket = openBrackets[openBrackets.length - 1];
  if (openBracket !== undefined) {
    return placeInBracket(statement, openBracket, lines, text);
  }
  if (rules.lineContinuation !== null && lines[line - 1].endsWith(rules.lineContinuation)) {
    return placeInside(statement);
  }
  const enclosingLines = listEnclosingLines(logicalLines.slice(0, statementIndex + 1), Infinity);
  const isOpener = opensBlock(rules, statement);
  const owners = rules.partOwners.get(/^\w*/.exec(text)?.[0] ?? '');
  const owner = owners && enclosingLines.find((enclosingLine) =>
    owners.has(enclosingLine.firstWord) && !(isOpener && enclosingLine === statement));
  if (owner !== undefined) {
    return placeAt(owner, owner.column);
  }
  if (isOpener) {
    return lastLine.isComment && lastLine.column > statement.contentColumn ?
      placeAt(lastLine, lastLine.column) : placeInside(statement);
  }
  if (lastLine.isComment && lastLine.column < statement.column) {
    return placeAt(lastLine, lastLine.column);
  }
  if (rules.itemMarker !== null && isItemText(rules.itemMarker, text)) {
    const item = enclosingLines.find(({ column, contentColumn }) => contentColumn > column);
    return placeAt(item ?? statement, (item ?? statement).column);
  }
  if (rules.blockEnds.has(statement.firstWord)) {
    const block = enclosingLines[1] ?? statement;
    return placeAt(block, block.column);
  }
  return placeAt(statement, statement.contentColumn);
}

/** Put a line of a text below the line above it. */
function placeInText(
  rules: ISignificantIndentRules, statement: ILogicalLine, textRow: number,
  lines: readonly string[], line: number): ICandidate {
  const previousRow = findLastIndex(lines.slice(0, line), (text) => text.trim() !== '');
  return previousRow === textRow && rules.isQuotedTextIndented ?
    placeInside(statement) : placeLikeLine(lines, previousRow);
}

function placeInBracket(
  statement: ILogicalLine, { token, firstRow, codeColumn }: IOpenBracket,
  lines: readonly string[], text: string): ICandidate {
  const { row } = token.start;
  if (/^[)\]}]/.test(text)) {
    return row === statement.row ?
      placeAt(statement, statement.contentColumn) : placeLikeLine(lines, row);
  }
  if (firstRow !== null) {
    return placeLikeLine(lines, firstRow);
  }
  const indentWidth = countIndentWidth(lines[row]);
  if (codeColumn !== null) {
    return {
      decision: { kind: 'indent', baseLine: row, levels: 0, columns: codeColumn - indentWidth },
      limit: codeColumn,
    };
  }
  return row === statement.row ? placeInside(statement) : {
    decision: { kind: 'indent', baseLine: row, levels: 1, columns: 0 }, limit: indentWidth + 1,
  };
}

/** Return the row where a text at the end of the statement starts, whose end depends on the indent. */
function findIndentedText(
  rules: ISignificantIndentRules, { tokens }: ILogicalLine): number | null {
  const lastToken = tokens[tokens.length - 1];
  return rules.indentedTexts.has(lastToken.type) ? lastToken.start.row : null;
}

function opensBlock(rules: ISignificantIndentRules, { tokens }: ILogicalLine): boolean {
  const lastIndex = findLastIndex(tokens, ({ type }) => !rules.blockLabels.has(type));
  return tokens[lastIndex]?.type === rules.blockOpener;
}

function isItemText(itemMarker: string, text: string): boolean {
  return text.trimEnd() === itemMarker || text.startsWith(`${itemMarker} `);
}

function placeAt({ row, column }: ILogicalLine, targetColumn: number): ICandidate {
  return {
    decision: { kind: 'indent', baseLine: row, levels: 0, columns: targetColumn - column },
    limit: targetColumn,
  };
}

function placeInside({ row, column, contentColumn }: ILogicalLine): ICandidate {
  return {
    decision: { kind: 'indent', baseLine: row, levels: 1, columns: contentColumn - column },
    limit: contentColumn + 1,
  };
}

function placeLikeLine(lines: readonly string[], line: number): ICandidate {
  return {
    decision: { kind: 'indent', baseLine: line, levels: 0, columns: 0 },
    limit: countIndentWidth(lines[line]),
  };
}

/** List the depths of the blocks that contain the end of the code. */
function listShallowerPlaces(
  logicalLines: readonly ILogicalLine[], limit: number): PlacedIndent[] {
  const decisions: PlacedIndent[] = [];
  let nextLimit = limit;
  for (const enclosingLine of listEnclosingLines(logicalLines, limit)) {
    for (const column of new Set([enclosingLine.contentColumn, enclosingLine.column])) {
      if (column < nextLimit) {
        decisions.push(placeAt(enclosingLine, column).decision);
        nextLimit = column;
      }
    }
  }
  return decisions;
}

/** List the lines from the last one up that are less deep than all lines after them. */
function listEnclosingLines(
  logicalLines: readonly ILogicalLine[], limit: number): ILogicalLine[] {
  const enclosingLines: ILogicalLine[] = [];
  let nextLimit = limit;
  for (let index = logicalLines.length - 1; index >= 0 && nextLimit > 0; --index) {
    const logicalLine = logicalLines[index];
    if (logicalLine.column < nextLimit) {
      enclosingLines.push(logicalLine);
      nextLimit = logicalLine.column;
    }
  }
  return enclosingLines;
}

function countIndentWidth(text: string): number {
  return text.length - text.trimStart().length;
}
