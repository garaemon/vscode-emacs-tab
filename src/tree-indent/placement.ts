import { flattenErrors } from './errorNodes';
import { placeInError } from './errorPlacement';
import { placeInForm } from './forms';
import { IIndentRules } from './indentRules';
import {
  countContinuationLevels, findAnchorLine, findContinuationLine, ICode, IPlacement, isFirstInLine,
} from './lineContext';
import { findHeader, findOpening, IOpening, isFlatBody, isFinishedClause, startsWithCloser } from './openings';
import {
  findBodyOwner, findPreviousChild, findSiblingLine, findStatement, isControlBody, isElementWithStart,
  isStatement, isTagOrElement,
} from './statements';
import {
  ERROR_TYPE, findChildBefore, findChildFrom, findOutermostPosition, IPosition, ISyntaxNode, moveOutward,
} from './syntaxNode';

type PlaceAtPosition = (code: ICode, position: IPosition, line: number) => IPlacement | null;

/** The first function that knows the place wins. */
const PLACE_FUNCTIONS: readonly PlaceAtPosition[] = [
  placeAfterMissingCloser,
  placeInTagOrElement,
  placeInForm,
  (code, position, line) =>
    isInError(code, position, line) ? placeInError(code, position, line) : null,
  placeStatementPart,
  placeInOpening,
  (code, position, line) =>
    isNextClause(code, position, line) ? null : placeInClause(code, position),
  placeInStatementList,
  placeControlBody,
  placeAfterAnnotation,
  placeContinuation,
];

/**
 * Place a line. The search starts at the innermost node around the line, and goes outward until a
 * node decides.
 */
export function placeLine(code: ICode, line: number): IPlacement {
  let position: IPosition | null = leaveVoidElement(
    code.rules, findOutermostPosition(code.root, { row: line, column: 0 }));
  while (position !== null) {
    const { parent } = position;
    if (parent.start.row < line || parent.parent === null) {
      const flatPosition = flattenErrors(code.rules, position);
      for (const place of PLACE_FUNCTIONS) {
        const placement = place(code, flatPosition, line);
        // In code with an error, the statement around the line can start in the line itself.
        if (placement !== null && (placement.place.baseLine ?? -1) < line) {
          return placement;
        }
      }
    }
    position = moveOutward(position);
  }
  return createPlacement(null, 0);
}

/** The parser puts the text after "<br>" in the element, but the text is behind the element. */
function leaveVoidElement(rules: IIndentRules, position: IPosition): IPosition {
  const { parent } = position;
  return parent.parent !== null && isElementWithStart(rules, parent, 'voidStart') ?
    { parent: parent.parent, index: parent.index + 1, child: null, isAtChildStart: false } :
    position;
}

function isInError(
  { rules, lines }: ICode, { parent, child }: IPosition, line: number): boolean {
  // The parser can end a statement too early, such as in front of the second method of a chain.
  const isContinuation = child?.type === ERROR_TYPE && /^\??\.\w/.test(lines[line]);
  return parent.type === ERROR_TYPE || rules.tokenLists.has(parent.type) || isContinuation;
}

function createPlacement(
  baseLine: number | null, levels: number, continuedNodeId: number | null = null): IPlacement {
  return { place: { baseLine, levels }, continuedNodeId };
}

function placeInTagOrElement(
  code: ICode, { parent, index, child }: IPosition, line: number): IPlacement | null {
  const { elements, templateBlocks } = code.rules;
  if (!isTagOrElement(code.rules, parent)) {
    return null;
  }
  const anchorLine = findAnchorLine(code, parent.start);
  const text = code.lines[line];
  const isBlock = parent.type === templateBlocks?.block;
  if (!isBlock && !elements?.elements.has(parent.type)) {
    const isTag = parent.type === elements?.openingTag || parent.type === elements?.selfClosingTag;
    const isEnd = (isTag ? /^\/?>/ : /^~?\}\}/).test(text);
    const siblingLine = findSiblingLine(code, parent, 2, index);
    return isEnd || siblingLine === null ?
      createPlacement(anchorLine, isEnd ? 0 : 1) : createPlacement(siblingLine, 0);
  }
  if (isBlock ? templateBlocks.partStart.test(text) :
    child?.type === elements?.closingTag || text.startsWith('</')) {
    return createPlacement(anchorLine, 0);
  }
  const siblingLine = findLineOfPreviousElement(code, parent, line);
  const levels = isElementWithStart(code.rules, parent, 'flatStart') ? 0 : 1;
  return createPlacement(siblingLine ?? anchorLine, siblingLine === null ? levels : 0);
}

/** Find the last line above that starts in the element, not in one of its children. */
function findLineOfPreviousElement(
  code: ICode, element: ISyntaxNode, line: number): number | null {
  const firstLine = element.listChildren()[0].end.row + 1;
  for (let previousLine = line - 1; previousLine >= firstLine; --previousLine) {
    const { parent, child, isAtChildStart } = leaveVoidElement(
      code.rules, findOutermostPosition(code.root, { row: previousLine, column: 0 }));
    const isInComment = child !== null && !isAtChildStart && code.rules.comments.has(child.type);
    const text = code.lines[previousLine];
    if (text.trim() !== '' && !isInComment && parent.id === element.id &&
      !code.rules.outdentedStart?.test(text)) {
      return previousLine;
    }
  }
  return null;
}

/** The parser can add the "}" of an unfinished block in front of the lines in the block. */
function placeAfterMissingCloser(
  code: ICode, { parent, index }: IPosition, line: number): IPlacement | null {
  const closers = [...code.rules.brackets.values()];
  let node = findPreviousChild(code.rules, parent, index);
  while (node !== null) {
    const lastChild: ISyntaxNode | null =
      findChildBefore(node, node.listChildren().length, () => true);
    if (lastChild?.isMissing && closers.includes(lastChild.type)) {
      const position =
        { parent: node, index: lastChild.index, child: null, isAtChildStart: false };
      return placeInOpening(code, position, line);
    }
    node = lastChild;
  }
  return null;
}

function placeInOpening(code: ICode, position: IPosition, line: number): IPlacement | null {
  const { parent, index } = position;
  const opening = findOpening(code.rules, parent, index);
  if (opening === null || opening.node.start.row >= line) {
    return null;
  }
  const text = code.lines[line];
  const isClosed = startsWithCloser(code.rules, opening, text) ||
    opening.kind === 'tag' && text.startsWith('/>') ||
    opening.kind === 'clause' && code.rules.clauseStart.test(text);
  const clausePlacement = isClosed ? null : placeInUnfinishedClause(code, position, text);
  if (clausePlacement !== null) {
    return clausePlacement;
  }
  const isEdge = isClosed || isOutdented(code, position, opening, line);
  const siblingLine =
    // The name of the tag is not an attribute.
    findSiblingLine(code, parent, opening.node.index + (opening.kind === 'tag' ? 2 : 1), index);
  if (!isEdge && siblingLine !== null) {
    return createPlacement(siblingLine, 0);
  }
  const isClosingLine = startsWithCloser(code.rules, opening, text);
  const labelLine = isClosingLine || !isEdge ? null :
    findOutdentedSiblingLine(code, parent, opening.node.index + 1, index);
  return labelLine === null ? createPlacement(
    findLineOfOpening(code, parent, opening),
    isEdge || isFlatBody(code.rules, opening) ? 0 : 1) : createPlacement(labelLine, 0);
}

/** Find the last label in front of the index, because some styles indent "public:" or "case". */
function findOutdentedSiblingLine(
  { rules, lines }: ICode, parent: ISyntaxNode, firstIndex: number, index: number): number | null {
  const sibling = findChildBefore(parent, index, (child) => isFirstInLine(child) &&
    (rules.outdentedStart?.test(lines[child.start.row]) || rules.clauses.has(child.type)));
  return sibling === null || sibling.index < firstIndex ? null : sibling.start.row;
}

/** @return true if the line is as deep as the block around it, such as a label for "goto". */
function isOutdented(
  code: ICode, position: IPosition, opening: IOpening | null, line: number): boolean {
  return (code.rules.outdentedStart?.test(code.lines[line]) ?? false) ||
    startsClause(code, position, opening, line);
}

/** @return true if the line starts the next clause, and clauses are as deep as "switch". */
function startsClause(
  { rules, lines }: ICode, { parent, index }: IPosition, opening: IOpening | null,
  line: number): boolean {
  // A comment belongs to the clause after it.
  const nextChild = findChildFrom(parent, index, ({ type }) => !rules.comments.has(type));
  const header = opening && findHeader(rules, opening.node);
  if (rules.clauseLevels === 1 || header !== null && rules.headers.get(header.type) === 'code' ||
    nextChild !== null && startsDeclaration(rules, nextChild)) {
    return false;
  }
  return rules.clauseStart.test(lines[line]) ||
    lines[line] !== '' && nextChild !== null && rules.clauses.has(nextChild.type);
}

/**
 * @return true if the node starts with a keyword and is not a clause, such as "case" in an enum in
 * Swift. The parser reads the label after an empty clause as a name.
 */
function startsDeclaration({ clauses }: IIndentRules, node: ISyntaxNode): boolean {
  const firstChild = node.listChildren()[0];
  return node.type !== ERROR_TYPE && !clauses.has(node.type) &&
    firstChild !== undefined && !firstChild.isNamed;
}

/**
 * Find the line that the lines in a bracket are relative to. The header of a declaration can have
 * several lines. The body belongs to the first one.
 */
function findLineOfOpening(code: ICode, parent: ISyntaxNode, opening: IOpening): number {
  const { node } = opening;
  const { bodies, lambdas, statementParts } = code.rules;
  if (/^\w/.test(node.type) && parent.type !== ERROR_TYPE) {
    // The header in front of a word such as "then" can have several lines.
    // An ERROR node starts at any statement above, so "else" in it has no known owner.
    const owner = statementParts.has(parent.type) && parent.parent &&
      parent.parent.type !== ERROR_TYPE ? findPartOwner(code.rules, parent.parent) : parent;
    return findAnchorLine(code, owner.start);
  }
  const header = findHeader(code.rules, opening.node);
  if (header !== null) {
    return findAnchorLine(code, header.start);
  }
  const isBody = parent.parent !== null && bodies.has(parent.type) &&
    !lambdas.has(parent.parent.type);
  return findAnchorLine(code, isBody ? findBodyOwner(code, parent).start : node.start);
}

/** The parser ends a clause before a comment or a blank line, but the next label ends it. */
function placeInUnfinishedClause(
  code: ICode, { parent, index, child }: IPosition, text: string): IPlacement | null {
  const { rules } = code;
  // The user types ";" first when a clause ends with ";;".
  const isPartOfEnd = text !== '' && [...rules.clauseEnds].some((end) => end.startsWith(text));
  const isGap = child === null || rules.comments.has(child.type) || isPartOfEnd;
  const clause = findPreviousChild(rules, parent, index);
  return isGap && clause && rules.clauses.has(clause.type) && !isFinishedClause(rules, clause) ?
    placeInClause(code, { parent: clause, index: clause.listChildren().length }) : null;
}

function placeInClause(
  code: ICode, { parent, index }: Pick<IPosition, 'parent' | 'index'>): IPlacement | null {
  const labelEnd = code.rules.clauses.get(parent.type);
  // Every line comes here, so do not search the thousands of children of a long file.
  if (labelEnd === undefined) {
    return null;
  }
  const labelEndIndex = parent.listChildren().findIndex(({ type }) => type === labelEnd);
  if (labelEndIndex < 0 || index <= labelEndIndex) {
    return null;
  }
  const siblingLine = findSiblingLine(code, parent, labelEndIndex + 1, index);
  return siblingLine === null ?
    createPlacement(findAnchorLine(code, parent.start), 1) : createPlacement(siblingLine, 0);
}

/** The parser can put the label after an empty clause in that clause. */
function isNextClause(code: ICode, position: IPosition, line: number): boolean {
  return code.rules.clauses.has(position.parent.type) && startsClause(code, position, null, line);
}

function placeInStatementList(
  code: ICode, position: IPosition, line: number): IPlacement | null {
  const { parent, index, child } = position;
  // The grammar for Ruby puts the "end" of "while" in the list of statements.
  const isCloser = child !== null && [...code.rules.brackets.values()].includes(child.type);
  const isList = code.rules.statementLists.has(parent.type) && !isCloser;
  if (!isList && parent.type !== ERROR_TYPE || isOutdented(code, position, null, line)) {
    return null;
  }
  const siblingLine = findSiblingLine(code, parent, 0, index);
  return siblingLine === null ? null : createPlacement(siblingLine, 0);
}

function placeControlBody(
  code: ICode, { parent, index, child, isAtChildStart }: IPosition): IPlacement | null {
  const { rules } = code;
  const isBody = isAtChildStart && child !== null && !rules.comments.has(child.type) ?
    isControlBody(code, child) :
    rules.controls.has(parent.type) &&
      rules.controlHeaderEnds.has(findPreviousChild(rules, parent, index)?.type ?? '');
  return isBody ? createPlacement(findAnchorLine(code, parent.start), 1) : null;
}

/** Place "else", a comment in front of it, and an opening brace. */
function placeStatementPart(
  code: ICode, { parent, index, child }: IPosition, line: number): IPlacement | null {
  const { rules } = code;
  if (parent.type === ERROR_TYPE) {
    return null;
  }
  const nextChild = findChildFrom(parent, index, ({ type }) => !rules.comments.has(type));
  // A comment between "then" and "else" belongs to the lines after "then".
  const isInBody = nextChild !== child && findOpening(rules, parent, index) !== null;
  if (nextChild && !isInBody && rules.statementParts.has(nextChild.type)) {
    return createPlacement(findAnchorLine(code, findPartOwner(rules, parent).start), 0);
  }
  const isBody = child !== null &&
    // A switch expression in C# holds its braces itself.
    (rules.bodies.has(child.type) || child.type === '{' && rules.bodies.has(parent.type));
  return isBody && parent.start.row < line &&
    !isStatement(code, child, parent) && code.lines[line].startsWith('{') ?
    createPlacement(findAnchorLine(code, findBodyOwner(code, parent).start), 0) : null;
}

/**
 * Find the statement that a part such as "else" belongs to. The body of a method in Ruby holds
 * "rescue" after its statements.
 */
function findPartOwner({ statementLists }: IIndentRules, parent: ISyntaxNode): ISyntaxNode {
  return statementLists.has(parent.type) && parent.parent || parent;
}

function placeAfterAnnotation(code: ICode, { parent, index }: IPosition): IPlacement | null {
  const previousChild = findPreviousChild(code.rules, parent, index);
  return previousChild && code.rules.annotations.has(previousChild.type) ?
    createPlacement(parent.start.row, 0) : null;
}

function placeContinuation(code: ICode, position: IPosition, line: number): IPlacement | null {
  const { parent } = position;
  const statement = findStatement(code, parent);
  if (statement.start.row >= line || parent.parent === null || !hasNextChild(code, position) ||
    code.rules.statementLists.has(parent.type) || isNextClause(code, position, line)) {
    return null;
  }
  if (code.lines[line].startsWith(';')) {
    // Code without semicolons puts one in front of "[" or "(". It ends the previous statement.
    return createPlacement(findAnchorLine(code, statement.start), 0);
  }
  const previousLine = findContinuationLine(code, statement.id, statement.start.row, line);
  if (previousLine !== null) {
    return createPlacement(previousLine, 0, statement.id);
  }
  const opening = findExpressionBracket(code, statement);
  if (opening !== null && !isFirstInLine(statement)) {
    return createPlacement(
      findAnchorLine(code, opening.node.start), countContinuationLevels(code, line), statement.id);
  }
  const isAligned = opening !== null && code.rules.operatorExpressions.has(parent.type) &&
    !code.rules.leadingOperator.test(code.lines[line]);
  // The first line of a union can start with the operator, too.
  const isAlike = [statement.start.row, line]
    .every((operatorLine) => code.rules.leadingOperator.test(code.lines[operatorLine]));
  return createPlacement(
    findAnchorLine(code, statement.start),
    isAligned || isAlike ? 0 : countContinuationLevels(code, line), statement.id);
}

/** Find the bracket around an expression, unless it is the brace of a block or an object. */
function findExpressionBracket({ rules }: ICode, { parent, index }: ISyntaxNode): IOpening | null {
  const opening = parent && findOpening(rules, parent, index);
  return parent && opening && (opening.closer !== '}' || rules.expressionBraces.has(parent.type)) ?
    opening : null;
}

/** A comment or a blank line after the last child does not continue the node. */
function hasNextChild({ rules }: ICode, { parent, index }: IPosition): boolean {
  return findChildFrom(
    parent, index, ({ type, isMissing }) => !isMissing && !rules.comments.has(type)) !== null;
}
