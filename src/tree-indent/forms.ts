import { IFormRules } from './indentRules';
import { ICode, IPlacement } from './lineContext';
import { IOpening, listOpenings, startsWithCloser } from './openings';
import { findChildFrom, IPosition, ISyntaxNode } from './syntaxNode';

/** Place a line in a list of Lisp. The lines align with an element above, not with a level. */
export function placeInForm(
  code: ICode, { parent, index }: IPosition, line: number): IPlacement | null {
  const { forms } = code.rules;
  const openings = forms === null ? [] : listOpenings(code.rules, parent, index);
  const opening = openings[openings.length - 1];
  if (forms === null || opening === undefined || opening.node.start.row >= line) {
    return null;
  }
  const { node } = opening;
  const head = findElement(code, node, line);
  if (startsWithCloser(code.rules, opening, code.lines[line])) {
    return placeBehind(node, 0);
  }
  if (head === null) {
    return placeBehind(node, 1);
  }
  if (node.type !== '(' || !forms.names.has(head.type)) {
    return placeBehind(head, 0);
  }
  const name = head.readText();
  const argument = findElement(code, head, line);
  const hasPlainBody = forms.plainBodyStart.test(name);
  if (!hasPlainBody && (forms.bodyStart.test(name) ||
    isMethod(code, forms, head, findOuterOpening(code, openings, parent), line))) {
    return placeBehind(node, 2);
  }
  return argument?.start.row === head.start.row ?
    placeBehind(argument, 0) : placeBehind(node, hasPlainBody ? 2 : 1);
}

/** Put the line some columns behind the start of a node above. */
function placeBehind({ start }: ISyntaxNode, columns: number): IPlacement {
  return {
    place: { baseLine: start.row, levels: 0, columns: start.column + columns },
    continuedNodeId: null,
  };
}

/** Find the next element after the node that starts above the line. */
function findElement(
  { rules }: ICode, { parent, index }: ISyntaxNode, line: number): ISyntaxNode | null {
  const element = parent && findChildFrom(
    parent, index + 1, ({ type, isNamed }) => isNamed && !rules.comments.has(type));
  return element && element.start.row < line ? element : null;
}

/** Find the list around the innermost one. `parent` is the node with the brackets of that one. */
function findOuterOpening(
  code: ICode, openings: readonly IOpening[], parent: ISyntaxNode): IOpening | undefined {
  const siblings = openings.slice(0, -1);
  const outerOpenings = siblings.length > 0 || parent.parent === null ? siblings :
    listOpenings(code.rules, parent.parent, parent.index);
  const outerOpening = outerOpenings[outerOpenings.length - 1];
  // The functions of "letfn" are in a vector.
  return outerOpening?.node.type !== '[' || outerOpening.node.parent === null ? outerOpening :
    findOuterOpening(code, outerOpenings, outerOpening.node.parent);
}

/** @return true if the list is a method, such as "(a [b] c)" in "deftype". */
function isMethod(
  code: ICode, { methodOwnerStart }: IFormRules, name: ISyntaxNode,
  outerOpening: IOpening | undefined, line: number): boolean {
  const owner = outerOpening && findElement(code, outerOpening.node, line);
  return findElement(code, name, line)?.type === 'vec_lit' &&
    methodOwnerStart.test(owner?.readText() ?? '');
}
