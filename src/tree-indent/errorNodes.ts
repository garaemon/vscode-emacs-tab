import { IIndentRules } from './indentRules';
import { listOpenings } from './openings';
import { ERROR_TYPE, IPosition, ISyntaxNode, moveOutward } from './syntaxNode';

/**
 * Treat the ERROR nodes around and in front of the position as one ERROR node, if one of them leaves
 * a bracket open. The parser often ends an ERROR node after "{" or starts another one before "}", so
 * the brackets of a pair can be in different nodes.
 */
export function flattenErrors(rules: IIndentRules, position: IPosition): IPosition {
  const { parent, index } = position;
  const outerPosition = moveOutward(position);
  const isInError = parent.type === ERROR_TYPE;
  if (isInError && outerPosition !== null && hasUnclosedError(rules, outerPosition)) {
    const { parent: outerParent, index: outerIndex } = flattenErrors(rules, outerPosition);
    return createFlatPosition(
      position,
      [...outerParent.listChildren().slice(0, outerIndex), ...parent.listChildren().slice(0, index)],
      [...parent.listChildren().slice(index), ...outerParent.listChildren().slice(outerIndex + 1)]);
  }
  return isInError || hasUnclosedError(rules, position) ? createFlatPosition(
    position, parent.listChildren().slice(0, index), parent.listChildren().slice(index)) : position;
}

function hasUnclosedError(rules: IIndentRules, { parent, index }: IPosition): boolean {
  return parent.type === ERROR_TYPE || parent.listChildren().slice(0, index).some((child) =>
    child.type === ERROR_TYPE &&
    listOpenings(rules, child, child.listChildren().length).length > 0);
}

function createFlatPosition(
  position: IPosition, precedingNodes: readonly ISyntaxNode[],
  followingNodes: readonly ISyntaxNode[]): IPosition {
  const precedingChildren = precedingNodes.flatMap(listErrorChildren);
  const flatParent: ISyntaxNode = {
    ...position.parent, type: ERROR_TYPE, listChildren: () => flatChildren,
  };
  const flatChildren: readonly ISyntaxNode[] = [...precedingChildren, ...followingNodes]
    .map((child, index) => ({ ...child, parent: flatParent, index }));
  const index = precedingChildren.length;
  return {
    ...position, parent: flatParent, index, child: position.child && (flatChildren[index] ?? null),
  };
}

function listErrorChildren(node: ISyntaxNode): readonly ISyntaxNode[] {
  return node.type === ERROR_TYPE ? node.listChildren().flatMap(listErrorChildren) : [node];
}
