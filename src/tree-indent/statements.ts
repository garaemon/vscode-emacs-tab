import { IIndentRules } from './indentRules';
import { ICode, isFirstInLine } from './lineContext';
import { findOpening, isTagWithStart, TagPattern } from './openings';
import { ERROR_TYPE, findChildBefore, ISyntaxNode } from './syntaxNode';

/** Find the statement, or the element of a list, that contains the node. */
export function findStatement(code: ICode, node: ISyntaxNode): ISyntaxNode {
  let statement = node;
  while (statement.parent && !isStatement(code, statement, statement.parent)) {
    statement = statement.parent;
  }
  return statement;
}

/**
 * Find the node whose line the body of the node is relative to. It is the statement around the
 * node, or a part of it that starts a line, such as "new A" in the line after "a =".
 */
export function findBodyOwner(code: ICode, node: ISyntaxNode): ISyntaxNode {
  let owner = node;
  while (!isFirstInLine(owner) && owner.parent && !isStatement(code, owner, owner.parent)) {
    owner = owner.parent;
  }
  return owner;
}

/** @return true if the node is a statement or an element of a list. */
export function isStatement(code: ICode, node: ISyntaxNode, parent: ISyntaxNode): boolean {
  const { rules } = code;
  return parent.type === ERROR_TYPE ||
    rules.statementLists.has(parent.type) ||
    rules.clauses.has(parent.type) ||
    isTagOrElement(rules, parent) ||
    findOpening(rules, parent, node.index) !== null ||
    isControlBody(code, node);
}

export function isTagOrElement(
  { elements, templateBlocks }: IIndentRules, { type }: ISyntaxNode): boolean {
  return templateBlocks !== null && (type === templateBlocks.block ||
    type === templateBlocks.openingTag || type === templateBlocks.singleTag) ||
    elements !== null && (elements.elements.has(type) ||
    type === elements.openingTag || type === elements.selfClosingTag);
}

/** @return true if the node is an element whose opening tag fits the pattern. */
export function isElementWithStart(
  rules: IIndentRules, node: ISyntaxNode, pattern: TagPattern): boolean {
  const isElement = rules.elements?.elements.has(node.type) ?? false;
  return isElement && isTagWithStart(rules, node.listChildren()[0], pattern);
}

/** @return true if the node is the body of a control statement, and has no braces. */
export function isControlBody(code: ICode, node: ISyntaxNode): boolean {
  const { rules, lines } = code;
  const { parent, start } = node;
  if (parent === null || !rules.controls.has(parent.type) || !node.isNamed ||
    rules.statementParts.has(node.type) || lines[start.row][start.column] === '{') {
    return false;
  }
  const fieldName = node.findFieldName();
  if (fieldName === 'alternative' || parent.type === 'else_clause') {
    // "else if" in one line is one header.
    return !rules.comments.has(node.type) &&
      (!rules.controls.has(node.type) || isFirstInLine(node));
  }
  return fieldName === 'body' || fieldName === 'consequence';
}

/** Find the last child in front of the index that is not a comment. */
export function findPreviousChild(
  { comments }: IIndentRules, parent: ISyntaxNode, index: number): ISyntaxNode | null {
  return findChildBefore(
    parent, index, ({ type, isMissing }) => !comments.has(type) && !isMissing);
}

/**
 * Find the keyword of the control statement whose header ends in front of the index, such as "if"
 * after "if (a)". It is for the tokens in an ERROR node.
 */
export function findControlKeyword(
  rules: IIndentRules, parent: ISyntaxNode, index: number): ISyntaxNode | null {
  const headerEnd = findPreviousChild(rules, parent, index);
  if (headerEnd === null || !rules.controlHeaderEnds.has(headerEnd.type)) {
    return null;
  }
  if (rules.controlKeywords.has(headerEnd.type)) {
    return headerEnd;
  }
  const headerStart = headerEnd.type === rules.brackets.get('(') ?
    findOpening(rules, parent, headerEnd.index)?.node : headerEnd;
  const keyword = headerStart && findPreviousChild(rules, parent, headerStart.index);
  return keyword && rules.controlKeywords.has(keyword.type) ? keyword : null;
}

/**
 * Find the last sibling between the indexes that starts a line. The next statement is as deep as
 * this one. Return null if an error is in between, because the start of a statement is unclear.
 */
export function findSiblingLine(
  code: ICode, parent: ISyntaxNode, firstIndex: number, index: number): number | null {
  const siblings = parent.listChildren();
  for (let siblingIndex = index - 1; siblingIndex >= firstIndex; --siblingIndex) {
    const sibling = siblings[siblingIndex];
    if (sibling.type === ERROR_TYPE) {
      return null;
    }
    const isCandidate = !sibling.isMissing && !code.rules.comments.has(sibling.type) &&
      !code.rules.hereDocuments.has(sibling.type) &&
      (parent.type === ERROR_TYPE ||
        sibling.isNamed && !code.rules.statementParts.has(sibling.type));
    // The body of "if (a)" is deeper than the next statement.
    const isBody = parent.type === ERROR_TYPE &&
      findControlKeyword(code.rules, parent, sibling.index) !== null;
    if (code.rules.markups.has(sibling.type)) {
      // Code after HTML is as deep as the tag in front of the code.
      return sibling.end.row;
    }
    if (isCandidate && !isBody && isFirstInLine(sibling) &&
      !code.rules.outdentedStart?.test(code.lines[sibling.start.row]) &&
      !isContinuationInTokens(code.rules, siblings, siblingIndex, code.lines[sibling.start.row])) {
      return sibling.start.row;
    }
  }
  return null;
}

/** @return true if the token continues the statement in front of it, which has no node. */
function isContinuationInTokens(
  rules: IIndentRules, siblings: readonly ISyntaxNode[], index: number, text: string): boolean {
  return rules.tokenLists.has(siblings[index].parent?.type ?? '') &&
    (rules.leadingOperator.test(text) || rules.trailingOperators.has(siblings[index - 1]?.type));
}
