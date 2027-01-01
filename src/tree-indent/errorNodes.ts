import { IIndentRules } from './indentRules';
import { listOpenings } from './openings';
import { ERROR_TYPE, IPosition, ISyntaxNode, moveOutward } from './syntaxNode';

/** The children of a node, with the children of its ERROR nodes in place of these nodes. */
interface IFlatNode {
  readonly node: ISyntaxNode;
  /** The index in the flat node for each index in the original node. */
  readonly flatIndexes: readonly number[];
}

/** The lines of a long list share their parent, so each parent is flattened only once. */
const flatNodes = new WeakMap<ISyntaxNode, IFlatNode>();
const firstUnclosedErrors = new WeakMap<ISyntaxNode, number>();

/**
 * Treat the ERROR nodes around and in front of the position as one ERROR node, if one of them leaves
 * a bracket open. The parser often ends an ERROR node after "{" or starts another one before "}", so
 * the brackets of a pair can be in different nodes.
 */
export function flattenErrors(rules: IIndentRules, position: IPosition): IPosition {
  if (!hasUnclosedError(rules, position)) {
    return position;
  }
  const { parent, index, child } = position;
  const { node, flatIndexes } = flattenNode(rules, parent);
  const flatIndex = flatIndexes[index];
  return {
    ...position, parent: node, index: flatIndex,
    child: child && { ...child, parent: node, index: flatIndex },
  };
}

function hasUnclosedError(rules: IIndentRules, { parent, index }: IPosition): boolean {
  return parent.type === ERROR_TYPE || findFirstUnclosedError(rules, parent) < index;
}

/** Return the index of the child, or infinity if each ERROR node closes its brackets. */
function findFirstUnclosedError(rules: IIndentRules, parent: ISyntaxNode): number {
  const knownIndex = firstUnclosedErrors.get(parent);
  if (knownIndex !== undefined) {
    return knownIndex;
  }
  const index = parent.listChildren().findIndex((child) => child.type === ERROR_TYPE &&
    listOpenings(rules, child, child.listChildren().length).length > 0);
  const unclosedIndex = index < 0 ? Infinity : index;
  firstUnclosedErrors.set(parent, unclosedIndex);
  return unclosedIndex;
}

function flattenNode(rules: IIndentRules, parent: ISyntaxNode): IFlatNode {
  const knownNode = flatNodes.get(parent);
  if (knownNode !== undefined) {
    return knownNode;
  }
  const outerPosition = moveOutward({ parent, index: 0, child: null, isAtChildStart: false });
  const outerNode =
    parent.type === ERROR_TYPE && outerPosition && hasUnclosedError(rules, outerPosition) ?
      flattenNode(rules, outerPosition.parent) : null;
  const childLists = parent.listChildren().map(createFlatLister(rules));
  const firstIndex = outerNode?.flatIndexes[parent.index] ?? 0;
  const flatIndexes = [firstIndex];
  childLists.forEach(({ length }, index) => flatIndexes.push(flatIndexes[index] + length));
  const flatNode = {
    node: outerNode === null ? createFlatNode(parent, childLists.flat()) :
      { ...parent, listChildren: outerNode.node.listChildren },
    flatIndexes,
  };
  flatNodes.set(parent, flatNode);
  return flatNode;
}

function createFlatNode(parent: ISyntaxNode, children: readonly ISyntaxNode[]): ISyntaxNode {
  const flatParent: ISyntaxNode = {
    ...parent, type: ERROR_TYPE, listChildren: () => flatChildren,
  };
  const flatChildren: readonly ISyntaxNode[] =
    children.map((child, index) => ({ ...child, parent: flatParent, index }));
  return flatParent;
}

/**
 * Create a function that lists the children of an ERROR node, or the node itself if it is none. A
 * part such as "else" can be a node of its own there, but it ends the bracket in front of it.
 */
function createFlatLister(
  { statementParts, bracketSeparators }: IIndentRules): (node: ISyntaxNode) => readonly ISyntaxNode[] {
  const listFlatNodes = (node: ISyntaxNode): readonly ISyntaxNode[] => {
    const isPart = node.parent?.type === ERROR_TYPE && statementParts.has(node.type) &&
      bracketSeparators.has(node.listChildren()[0]?.type ?? '');
    return node.type === ERROR_TYPE || isPart ? node.listChildren().flatMap(listFlatNodes) : [node];
  };
  return listFlatNodes;
}
