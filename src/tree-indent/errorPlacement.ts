import { IIndentRules } from './indentRules';
import { countContinuationLevels, findAnchorLine, findContinuationLine, ICode, IPlacement } from './lineContext';
import { findHeader, IOpening, listOpenings, startsWithCloser } from './openings';
import { findControlKeyword, findPreviousChild, findSiblingLine } from './statements';
import { findChildBefore, IPosition, ISyntaxNode } from './syntaxNode';

/**
 * Place a line in an ERROR node. The parser found no structure there, so only the tokens in front
 * of the line are known. Return null if they say nothing about the line.
 */
export function placeInError(
  code: ICode, position: IPosition, line: number): IPlacement | null {
  const { parent, index } = position;
  const openings = listOpenings(code.rules, parent, index);
  return placeClosingLine(code, openings, line) ??
    placeElse(code, position, line) ??
    placeAfterOperator(code, position, openings, line) ??
    placeAfterHeader(code, position, line);
}

/** A closing token can leave brackets that are not closed. */
function placeClosingLine(
  code: ICode, openings: readonly IOpening[], line: number): IPlacement | null {
  const text = code.lines[line];
  const closedOpenings = openings
    .filter((opening) => startsWithCloser(code.rules, opening, text));
  const opening = closedOpenings[closedOpenings.length - 1];
  return opening === undefined ? null : {
    place: { baseLine: findAnchorLine(code, opening.node.start), levels: 0 }, continuedNodeId: null,
  };
}

/** Place a line that continues an expression, such as the line after "a =". */
function placeAfterOperator(
  code: ICode, { parent, index }: IPosition, openings: readonly IOpening[],
  line: number): IPlacement | null {
  const { rules, lines } = code;
  const opening = openings[openings.length - 1] ?? null;
  const openingIndex = opening?.node.index ?? -1;
  const previousChild = findPreviousChild(rules, parent, index);
  if (previousChild === null || previousChild.index <= openingIndex) {
    return null;
  }
  const lastToken = findLastToken(previousChild);
  const isAfterOperator =
    endsWithOperator(rules, lastToken, opening) || isInHeader(rules, previousChild, opening);
  const isBeforeOperator = rules.leadingOperator.test(lines[line]);
  // An operator after a comma starts an element, such as the first "|" of a union.
  if (!isAfterOperator && (!isBeforeOperator || lastToken.type === ',')) {
    return null;
  }
  const previousLine = findAnchorLine(code, lastToken.start);
  if (lastToken.type === '=>' && lines[line].startsWith('{')) {
    return { place: { baseLine: previousLine, levels: 0 }, continuedNodeId: null };
  }
  const siblingLine = findSiblingLine(code, parent, openingIndex + 1, index);
  const isPreviousLineAlike = previousLine > (opening?.node.start.row ?? -1) &&
    (isBeforeOperator && rules.leadingOperator.test(lines[previousLine]) ||
      siblingLine !== null && previousLine ===
        findContinuationLine(code, parent.id, siblingLine, previousLine + 1));
  if (isPreviousLineAlike) {
    return { place: { baseLine: previousLine, levels: 0 }, continuedNodeId: parent.id };
  }
  const isAligned = isAfterOperator && siblingLine !== null && lastToken.type !== '=>' &&
    holdsExpression(openings);
  return {
    place: { baseLine: siblingLine ?? previousLine, levels: isAligned ? 0 : countContinuationLevels(code, line) },
    continuedNodeId: parent.id,
  };
}

function endsWithOperator(
  { trailingOperators }: IIndentRules, { type }: ISyntaxNode, opening: IOpening | null): boolean {
  // A colon ends a label among statements.
  return trailingOperators.has(type) && !(type === ':' && holdsStatements(opening));
}

/** @return true if the comma separates two conditions, such as "guard let a = b,". */
function isInHeader(rules: IIndentRules, child: ISyntaxNode, opening: IOpening | null): boolean {
  // Searching the header of each line in a long list would take seconds.
  return child.type === ',' && holdsStatements(opening) && findHeader(rules, child) !== null;
}

function holdsStatements(opening: IOpening | null): boolean {
  return opening === null || opening.closer === '}' || opening.kind === 'clause';
}

/** @return true if the innermost bracket holds an expression, not statements or a list. */
function holdsExpression(openings: readonly IOpening[]): boolean {
  const [outerOpening, opening] = [undefined, ...openings].slice(-2);
  const isInElement = outerOpening?.kind === 'tag' || outerOpening?.kind === 'children';
  return opening?.closer === ')' || opening?.closer === ']' ||
    opening?.closer === '}' && isInElement;
}

/** Place the body of a control statement without braces, such as the line after "if (a)". */
function placeAfterHeader(
  code: ICode, { parent, index }: IPosition, line: number): IPlacement | null {
  const keyword = findControlKeyword(code.rules, parent, index);
  const levels = code.lines[line].startsWith('{') ? 0 : 1;
  return keyword === null ? null : {
    place: { baseLine: findAnchorLine(code, keyword.start), levels }, continuedNodeId: null,
  };
}

/** Place "else" at the last "if" that has no "else" yet. */
function placeElse(
  code: ICode, { parent, index }: IPosition, line: number): IPlacement | null {
  if (!/^else(?:if)?\b/.test(code.lines[line])) {
    return null;
  }
  let elseCount = 0;
  for (const { type, start } of parent.listChildren().slice(0, index).reverse()) {
    if (type === 'if' && elseCount === 0) {
      return {
        place: { baseLine: findAnchorLine(code, start), levels: 0 }, continuedNodeId: null,
      };
    }
    elseCount += type === 'else' ? 1 : type === 'if' ? -1 : 0;
  }
  return null;
}

/** Skip the tokens that the parser added, because they are at the start of the next token. */
function findLastToken(node: ISyntaxNode): ISyntaxNode {
  let token = node;
  for (;;) {
    const lastChild =
      findChildBefore(token, token.listChildren().length, ({ isMissing }) => !isMissing);
    if (lastChild === null) {
      return token;
    }
    token = lastChild;
  }
}
