import { Parser } from 'web-tree-sitter';
import { ISyntaxHints } from '../indent/machine';

/**
 * Parse the lines, and find the "<" that start a tag. The result is "unknown" for a "<" that the
 * tree has only as a part of an error, such as the one of a tag without ">".
 */
export function findJsxTags(parser: Parser, lines: readonly string[]): ISyntaxHints {
  const tree = parser.parse(lines.join('\n'));
  const isTagAtPosition = new Map<string, boolean>();
  if (tree !== null) {
    try {
      for (const node of tree.rootNode.descendantsOfType('<')) {
        const parentType = node?.parent?.type;
        if (node && parentType !== undefined && parentType !== 'ERROR' && !node.isMissing) {
          const { row, column } = node.startPosition;
          isTagAtPosition.set(createKey(row, column), parentType.startsWith('jsx_'));
        }
      }
    } finally {
      tree.delete();
    }
  }
  return {
    startsNode: (_node, line, column) =>
      isTagAtPosition.get(createKey(line, column)) ?? 'unknown',
  };
}

function createKey(line: number, column: number): string {
  return `${line}:${column}`;
}
