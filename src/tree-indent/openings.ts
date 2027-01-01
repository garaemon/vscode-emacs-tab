import { IIndentRules, ITemplateBlockRules } from './indentRules';
import { ERROR_TYPE, findChildBefore, ISyntaxNode } from './syntaxNode';

/** A bracket, a tag, or a label whose end is not before a position. */
export interface IOpening {
  /**
   * - bracket: a token such as "{".
   * - tag: "<a" without ">".
   * - children: an element without its closing tag.
   * - clause: a label such as "case 1:". It ends at the next one.
   */
  readonly kind: 'bracket' | 'tag' | 'children' | 'clause';
  readonly node: ISyntaxNode;
  /** The start of the text that ends the opening. null if no text of its own does. */
  readonly closer: string | null;
}

/** The name of the closing tag of a template block. Its text varies. */
const BLOCK_CLOSER = 'template block';

/** Find the innermost opening in front of the child with the index. */
export function findOpening(
  rules: IIndentRules, parent: ISyntaxNode, index: number): IOpening | null {
  const openings = listOpenings(rules, parent, index);
  return openings[openings.length - 1] ?? null;
}

/**
 * The openings in front of each child. Each line in a list asks for them, so reading all children
 * again would take seconds in a list with thousands of lines.
 */
const openingsByParent = new WeakMap<ISyntaxNode, (readonly IOpening[])[]>();

/** List the openings among the first children of the node. The outermost one comes first. */
export function listOpenings(
  rules: IIndentRules, parent: ISyntaxNode, index: number): readonly IOpening[] {
  const readChild = parent.type === ERROR_TYPE ? readErrorChild : readBracket;
  const children = parent.listChildren();
  const openingsByIndex = openingsByParent.get(parent) ?? [[]];
  openingsByParent.set(parent, openingsByIndex);
  while (openingsByIndex.length <= index) {
    const child = children[openingsByIndex.length - 1];
    const openings = openingsByIndex[openingsByIndex.length - 1];
    openingsByIndex.push(child.isMissing ? openings : readChild(rules, openings, child));
  }
  return openingsByIndex[index];
}

/** Leave the innermost opening that the token closes, and the unclosed ones in it. */
function closeOpening(openings: readonly IOpening[], closer: string): readonly IOpening[] {
  const index = openings.map((opening) => opening.closer).lastIndexOf(closer);
  return index < 0 ? openings : openings.slice(0, index);
}

/** @return true if the line starts with the token that closes the opening, or with a separator. */
export function startsWithCloser(
  { bracketSeparators, templateBlocks }: IIndentRules, { closer }: IOpening, text: string): boolean {
  const word = /^\w+/.exec(text)?.[0];
  if (closer === BLOCK_CLOSER) {
    return templateBlocks?.partStart.test(text) ?? false;
  }
  // "find" does not start with the closer "fi".
  return word === undefined ? closer !== null && text.startsWith(closer) :
    word === closer || closer !== null && bracketSeparators.get(word) === closer;
}

function readBracket(
  rules: IIndentRules, openings: readonly IOpening[], child: ISyntaxNode): readonly IOpening[] {
  if (child.isNamed) {
    return openings;
  }
  const closer = rules.brackets.get(child.type);
  const isSameAsCloser =
    closer === child.type && openings.some((opening) => opening.closer === closer);
  const separatedCloser = rules.bracketSeparators.get(child.type);
  const outerOpenings =
    separatedCloser === undefined ? openings : closeOpening(openings, separatedCloser);
  if (closer !== undefined && !isSameAsCloser) {
    return [...outerOpenings, { kind: 'bracket', node: child, closer }];
  }
  return child.type === '<' && child.parent && rules.angleBrackets.has(child.parent.type) ?
    [...openings, { kind: 'bracket', node: child, closer: '>' }] :
    closeOpening(outerOpenings, child.type);
}

/**
 * Read a child of an ERROR node. The parser leaves the tokens there without a structure, so a tag
 * or a label can be a row of tokens.
 */
function readErrorChild(
  rules: IIndentRules, openings: readonly IOpening[], child: ISyntaxNode): readonly IOpening[] {
  if (rules.clauseEnds.has(child.type) && openings[openings.length - 1]?.kind === 'clause') {
    return readTag(rules, openings.slice(0, -1), child);
  }
  if (isFinishedClause(rules, child)) {
    return openings;
  }
  // The parser reads "else:" in PHP as two tokens, unless "endif" follows.
  const isAfterElse = child.type === ':' && findSibling(child, -1)?.type === 'else';
  const isLabelToken = isAfterElse || !child.isNamed && child.start.column === 0 &&
    !rules.brackets.has(child.type) && rules.clauseStart.test(child.type);
  if (rules.clauses.has(child.type) || isLabelToken) {
    const isInClause = openings[openings.length - 1]?.kind === 'clause';
    return [
      ...isInClause ? openings.slice(0, -1) : openings,
      { kind: 'clause', node: child, closer: null },
    ];
  }
  return readTag(rules, openings, child);
}

/** @return true if the bracket or the tag belongs to a body that does not indent its lines. */
export function isFlatBody(rules: IIndentRules, { kind, node }: IOpening): boolean {
  const { flatBodies } = rules;
  if (kind === 'children') {
    return isTagWithStart(rules, node, 'flatStart');
  }
  if (flatBodies.has(node.type)) {
    return true;
  }
  if (node.type !== '{' || node.parent === null) {
    return false;
  }
  return node.parent.type === ERROR_TYPE ?
    // "inline namespace a {" and "extern "C" {" have only a few tokens.
    node.parent.listChildren().slice(Math.max(node.index - 3, 0), node.index)
      .some(({ type }) => flatBodies.has(type)) :
    flatBodies.has(node.parent.parent?.type ?? '');
}

/** Find the first word of the header around a "{" or a "," in an ERROR node, such as "class". */
export function findHeader(
  { headers }: IIndentRules, { type: tokenType, parent, index }: ISyntaxNode): ISyntaxNode | null {
  const word = headers.size === 0 || !/^[{,]$/.test(tokenType) || parent?.type !== ERROR_TYPE ? null :
    findChildBefore(parent, index, ({ type }) => headers.has(type) || /^[({[};]$/.test(type));
  return word && headers.has(word.type) ? word : null;
}

/** @return true if the node is a clause that has a token such as ";;" at its end. */
export function isFinishedClause(rules: IIndentRules, { type, listChildren }: ISyntaxNode): boolean {
  const children = listChildren();
  return rules.clauses.has(type) &&
    rules.clauseEnds.has(children[children.length - 1]?.type ?? '');
}

/** The patterns for the start of a tag. */
export type TagPattern = 'flatStart' | 'voidStart' | 'textStart';

/** @return true if the node is an opening tag that fits the pattern. */
export function isTagWithStart(
  { elements }: IIndentRules, node: ISyntaxNode | undefined, pattern: TagPattern): boolean {
  const start = elements?.[pattern] ?? null;
  return start !== null && node?.type === elements?.openingTag && start.test(node?.readText() ?? '');
}

function readTag(
  rules: IIndentRules, openings: readonly IOpening[], child: ISyntaxNode): readonly IOpening[] {
  const innermost = openings[openings.length - 1];
  if (isTagWithStart(rules, child, 'voidStart')) {
    return openings;
  } else if (child.type === rules.templateBlocks?.openingTag) {
    return [...openings, { kind: 'children', node: child, closer: BLOCK_CLOSER }];
  } else if (rules.templateBlocks !== null && isTemplateClosingTag(rules.templateBlocks, child)) {
    return closeOpening(openings, BLOCK_CLOSER);
  } else if (child.type === rules.elements?.openingTag) {
    return isMisreadClosingTag(child) ? closeOpening(openings, '</') :
      [...openings, { kind: 'children', node: child, closer: '</' }];
  } else if (child.type === '<' && startsTag(child)) {
    return [...openings, { kind: 'tag', node: child, closer: '>' }];
  } else if (child.type === '>' && innermost?.kind === 'tag') {
    return [...openings.slice(0, -1), { ...innermost, kind: 'children', closer: '</' }];
  }
  return readAngleBracket(rules, openings, child);
}

function isTemplateClosingTag(
  { closingTag, singleTag, closingTagStart }: ITemplateBlockRules, node: ISyntaxNode): boolean {
  return node.type === closingTag ||
    node.type === singleTag && closingTagStart.test(node.readText());
}

/** After an unclosed bracket, the parser reads "</a>" as the opening tag "<a>" with an error. */
function isMisreadClosingTag(openingTag: ISyntaxNode): boolean {
  return openingTag.listChildren()[1]?.listChildren()[0]?.type === '/';
}

/** Read a "<" at the end of a line as a bracket, because an operator is rare there. */
function readAngleBracket(
  rules: IIndentRules, openings: readonly IOpening[], child: ISyntaxNode): readonly IOpening[] {
  const nextSibling = findSibling(child, 1);
  return child.type === '<' && (nextSibling === null || nextSibling.start.row > child.end.row) ?
    [...openings, { kind: 'bracket', node: child, closer: '>' }] :
    readBracket(rules, openings, child);
}

/** @return true if a name follows the "<", and no operand is before it in the line. */
function startsTag(child: ISyntaxNode): boolean {
  const previousSibling = findSibling(child, -1);
  const nextSibling = findSibling(child, 1);
  const hasOperand = previousSibling !== null && previousSibling.isNamed &&
    !previousSibling.type.startsWith('jsx_') && previousSibling.end.row === child.start.row;
  return !hasOperand && nextSibling !== null && nextSibling.start.row === child.end.row &&
    nextSibling.start.column === child.end.column;
}

function findSibling({ parent, index }: ISyntaxNode, offset: number): ISyntaxNode | null {
  return parent?.listChildren()[index + offset] ?? null;
}
