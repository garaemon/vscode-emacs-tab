import { IPlace } from '../indentDecision';
import { IIndentRules } from './indentRules';
import { findOpening } from './openings';
import { findPosition, IPoint, isBefore, ISyntaxNode, listChildrenInFront } from './syntaxNode';

/** The code that the rules read. */
export interface ICode {
  readonly rules: IIndentRules;
  readonly root: ISyntaxNode;
  /** The lines without their indents, because an indent must not affect a decision. */
  readonly lines: readonly string[];
  /** Place another line. It has to be above the line that asks. */
  readonly placeLine: (line: number) => IPlacement;
  /** The progress of findContinuationLine, by the statement and its first line. */
  readonly continuationSearches: Map<string, IContinuationSearch>;
}

/** The lines in front of `nextLine` are done. The last one of the statement is `lastLine`. */
export interface IContinuationSearch {
  readonly nextLine: number;
  readonly lastLine: number | null;
}

/** A place that can be between two levels. */
interface IAlignedPlace extends IPlace {
  readonly columns?: number;
}

/** Where a line belongs, and the statement that it continues. */
export interface IPlacement {
  readonly place: IAlignedPlace;
  /** The id of the node. null if the line does not continue a statement. */
  readonly continuedNodeId: number | null;
}

/**
 * Find the last line between the lines that continues the statement. Go from top to bottom, because
 * the place of a line depends on the lines above, and thousands of them would exceed the stack.
 */
export function findContinuationLine(
  code: ICode, statementId: number, firstLine: number, line: number): number | null {
  const key = `${statementId}:${firstLine}`;
  const knownSearch = code.continuationSearches.get(key);
  let search: IContinuationSearch = knownSearch && knownSearch.nextLine <= line ?
    knownSearch : { nextLine: firstLine + 1, lastLine: null };
  while (search.nextLine < line) {
    // Placing a line starts the same search, so it needs the progress up to that line.
    code.continuationSearches.set(key, search);
    const { nextLine, lastLine } = search;
    const isContinuation = code.lines[nextLine] !== '' &&
      code.placeLine(nextLine).continuedNodeId === statementId;
    search = { nextLine: nextLine + 1, lastLine: isContinuation ? nextLine : lastLine };
  }
  code.continuationSearches.set(key, search);
  return search.lastLine;
}

export function isFirstInLine({ start }: ISyntaxNode): boolean {
  return start.column === 0;
}

/**
 * Find the line whose indent stands for the point. In "}, {" the second brace belongs to the line
 * of the first statement, not to the line that closes it.
 */
export function findAnchorLine(code: ICode, point: IPoint): number {
  const closedPoint = findClosedPoint(code, point);
  return closedPoint === null ? point.row : findAnchorLine(code, closedPoint);
}

/** Find the last bracket of an earlier line that is closed in front of the point in its line. */
function findClosedPoint(code: ICode, point: IPoint): IPoint | null {
  // The nodes in front of the point, with the last one at the end.
  const pendingNodes = [findCommonAncestor(code, point)];
  for (let node = pendingNodes.pop(); node !== undefined; node = pendingNodes.pop()) {
    const start = node.start.row === point.row ? findStartOfClosedNode(code.rules, node) : null;
    if (start !== null && start.row < point.row) {
      return start;
    }
    pendingNodes.push(...listChildrenInFront(node, point));
  }
  return null;
}

/** Find the smallest node that holds the line from its start to the point. */
function findCommonAncestor(code: ICode, point: IPoint): ISyntaxNode {
  let node = findPosition(code.root, { row: point.row, column: 0 }).parent;
  while (node.parent && !(node.start.row < point.row && isBefore(point, node.end))) {
    node = node.parent;
  }
  return node;
}

function findStartOfClosedNode(rules: IIndentRules, token: ISyntaxNode): IPoint | null {
  const { parent, type } = token;
  if (parent === null) {
    return null;
  }
  if (type === rules.elements?.closingTag || type === rules.templateBlocks?.closingTag ||
    type === '/>' && parent.type === rules.elements?.selfClosingTag) {
    return parent.start;
  }
  const opening = token.isNamed ? null : findOpening(rules, parent, token.index);
  return opening?.closer === type ? opening.node.start : null;
}

/** Count how much deeper a line is than the statement that it continues. */
export function countContinuationLevels({ rules, lines }: ICode, line: number): number {
  const { levels, oneLevelStart } = rules.continuation;
  return oneLevelStart?.test(lines[line]) ? 1 : levels;
}
