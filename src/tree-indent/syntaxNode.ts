import { Node } from 'web-tree-sitter';

/** A place in the code. Both numbers start at zero. */
export interface IPoint {
  readonly row: number;
  readonly column: number;
}

/**
 * A node of the syntax tree that knows its place in its parent. A node of tree-sitter creates new
 * objects for the same parent and children each time, so nodes cannot be compared there.
 */
export interface ISyntaxNode {
  readonly id: number;
  readonly type: string;
  /** Whether the grammar has a name for the node. A keyword or a bracket has none. */
  readonly isNamed: boolean;
  /** Whether the parser added the node, because the code lacks it. */
  readonly isMissing: boolean;
  readonly start: IPoint;
  readonly end: IPoint;
  readonly parent: ISyntaxNode | null;
  readonly index: number;
  /** Find the role in the parent, such as "body". */
  readonly findFieldName: () => string | null;
  readonly listChildren: () => readonly ISyntaxNode[];
  readonly readText: () => string;
}

/** The type of a node with the code that the parser does not understand. */
export const ERROR_TYPE = 'ERROR';

/** A position between the children of a node. */
export interface IPosition {
  readonly parent: ISyntaxNode;
  /** The children with a smaller index end before the position. */
  readonly index: number;
  /** The child that contains the position or starts there. */
  readonly child: ISyntaxNode | null;
  readonly isAtChildStart: boolean;
}

/** Wrap the root of a tree. The wrapped nodes are valid until the tree is deleted. */
export function createSyntaxNode(
  source: Node, parent: ISyntaxNode | null = null, index = 0,
  findFieldName: () => string | null = () => null): ISyntaxNode {
  let children: readonly ISyntaxNode[] | null = null;
  const node: ISyntaxNode = {
    id: source.id,
    type: source.type,
    isNamed: source.isNamed,
    isMissing: source.isMissing,
    start: source.startPosition,
    end: source.endPosition,
    parent,
    index,
    findFieldName,
    listChildren: () => {
      children = children ?? source.children.flatMap((child) => child ?? [])
        .map((child, childIndex) => createSyntaxNode(
          child, node, childIndex, () => source.fieldNameForChild(childIndex)));
      return children;
    },
    readText: () => source.text,
  };
  return node;
}

export function isBefore(first: IPoint, second: IPoint): boolean {
  return first.row < second.row || first.row === second.row && first.column < second.column;
}

function isSamePoint(first: IPoint, second: IPoint): boolean {
  return first.row === second.row && first.column === second.column;
}

/**
 * Find the innermost position of a point. A long expression is a deep tree, so a recursion would
 * exceed the stack.
 */
export function findPosition(root: ISyntaxNode, point: IPoint): IPosition {
  let parent = root;
  for (;;) {
    const children = parent.listChildren();
    const index = skipMissingNodes(
      children, findFirstIndex(children, ({ end }) => isBefore(point, end)));
    const child = children[index];
    if (child === undefined || isBefore(point, child.start)) {
      return { parent, index, child: null, isAtChildStart: false };
    }
    if (child.listChildren().length === 0) {
      return { parent, index, child, isAtChildStart: isSamePoint(child.start, point) };
    }
    parent = child;
  }
}

/** Return the position of the same point among the siblings of the parent. */
export function moveOutward({ parent, index, child, isAtChildStart }: IPosition): IPosition | null {
  return parent.parent && {
    parent: parent.parent,
    index: parent.index,
    child: parent,
    isAtChildStart: isAtChildStart && index === 0 && child !== null,
  };
}

/** Find the outermost node that starts at the point. */
export function findOutermostPosition(root: ISyntaxNode, point: IPoint): IPosition {
  let position = findPosition(root, point);
  for (;;) {
    const outerPosition = moveOutward(position);
    if (!outerPosition?.isAtChildStart) {
      return position;
    }
    position = outerPosition;
  }
}

/** List the children that end in the row of the point or later, and start before the point. */
export function listChildrenInFront(parent: ISyntaxNode, point: IPoint): readonly ISyntaxNode[] {
  const children = parent.listChildren();
  return children.slice(
    findFirstIndex(children, ({ end }) => end.row >= point.row),
    findFirstIndex(children, ({ start }) => !isBefore(start, point)));
}

/** Find the last child in front of the index that matches. */
export function findChildBefore(
  parent: ISyntaxNode, index: number,
  isMatch: (child: ISyntaxNode) => boolean): ISyntaxNode | null {
  const children = parent.listChildren();
  for (let childIndex = index - 1; childIndex >= 0; --childIndex) {
    if (isMatch(children[childIndex])) {
      return children[childIndex];
    }
  }
  return null;
}

/** Find the first child from the index on that matches. */
export function findChildFrom(
  parent: ISyntaxNode, index: number,
  isMatch: (child: ISyntaxNode) => boolean): ISyntaxNode | null {
  const children = parent.listChildren();
  for (let childIndex = index; childIndex < children.length; ++childIndex) {
    if (isMatch(children[childIndex])) {
      return children[childIndex];
    }
  }
  return null;
}

/**
 * Find the first node that is after a point. The siblings have an order, so a binary search works.
 * A list can have thousands of siblings, and each line of it searches them.
 */
function findFirstIndex(
  nodes: readonly ISyntaxNode[], isAfter: (node: ISyntaxNode) => boolean): number {
  let low = 0;
  let high = nodes.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (isAfter(nodes[middle])) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  return low;
}

function skipMissingNodes(nodes: readonly ISyntaxNode[], firstIndex: number): number {
  let index = firstIndex;
  while (nodes[index]?.isMissing) {
    ++index;
  }
  return index;
}
