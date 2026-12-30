import { Parser } from 'web-tree-sitter';
import { decideCommentIndent, IndentDecision } from '../indentDecision';
import { IIndentRules } from './indentRules';
import { ICode, IPlacement } from './lineContext';
import { placeLine } from './placement';
import { createSyntaxNode, findPosition, isBefore, ISyntaxNode, moveOutward } from './syntaxNode';

/** A word that the parser reads in place of a blank line. */
const PLACEHOLDER = 'x';

/**
 * Decide the indent of every line from `firstLine` to `lastLine` with the syntax tree of the whole
 * code. A decision refers only to the lines above, and does not depend on the indent of any line.
 */
export function decideIndentsWithTree(
  parser: Parser, rules: IIndentRules, lines: readonly string[], firstLine: number,
  lastLine: number): IndentDecision[] {
  const lineNumbers =
    Array.from({ length: lastLine - firstLine + 1 }, (_, index) => firstLine + index);
  // The indent of a line must not affect its decision, so the parser does not see it. The error
  // recovery of tree-sitter counts the spaces that it skips.
  const flatLines = lines.map((line) => line.trimStart());
  return withTree(parser, flatLines, (root, hasError) => hasError ?
    decideInIncompleteCode(parser, rules, flatLines, lines, lineNumbers) :
    decideWithRoot(createCode(rules, root, flatLines), lines, lineNumbers));
}

function decideInIncompleteCode(
  parser: Parser, rules: IIndentRules, flatLines: readonly string[], lines: readonly string[],
  lineNumbers: readonly number[]): IndentDecision[] {
  const [firstLine] = lineNumbers;
  const isBlank = lineNumbers.length === 1 && flatLines[firstLine] === '';
  // An ERROR node often ends before a blank line, so the parser needs a token there.
  const filledLines = isBlank ?
    flatLines.map((text, line) => line === firstLine ? PLACEHOLDER : text) : flatLines;
  for (const closer of rules.textClosers) {
    // The parser reads an unclosed comment as code, unless its end follows the last line.
    const closedLines = [...filledLines, closer];
    const decisions = withTree(parser, closedLines, (root) => {
      const code = createCode(rules, root, closedLines);
      return findTextAround(code, filledLines.length) === null ?
        null : decideWithRoot(code, lines, lineNumbers);
    });
    if (decisions !== null) {
      return decisions;
    }
  }
  return withTree(parser, filledLines, (root) =>
    decideWithRoot(createCode(rules, root, filledLines), lines, lineNumbers));
}

function withTree<T>(
  parser: Parser, lines: readonly string[],
  read: (root: ISyntaxNode, hasError: boolean) => T): T {
  const tree = parser.parse(lines.join('\n'));
  if (tree === null) {
    throw new Error('The parser has no language.');
  }
  try {
    return read(createSyntaxNode(tree.rootNode), tree.rootNode.hasError);
  } finally {
    tree.delete();
  }
}

function createCode(
  rules: IIndentRules, root: ISyntaxNode, flatLines: readonly string[]): ICode {
  const placements = new Map<number, IPlacement>();
  const code: ICode = {
    rules,
    root,
    lines: flatLines,
    placeLine: (line) => {
      const placement = placements.get(line) ?? placeLine(code, line);
      placements.set(line, placement);
      return placement;
    },
  };
  return code;
}

function decideWithRoot(
  code: ICode, lines: readonly string[], lineNumbers: readonly number[]): IndentDecision[] {
  return lineNumbers.map((line) => {
    const text = findTextAround(code, line);
    if (text === null) {
      return { kind: 'indent', columns: 0, ...code.placeLine(line).place };
    }
    return code.rules.comments.has(text.type) ?
      decideCommentIndent(lines, text.start.row, line) : { kind: 'keep' };
  });
}

/** Find the string or the comment that holds the line, and starts in a line above. */
function findTextAround(code: ICode, line: number): ISyntaxNode | null {
  const { rules, root } = code;
  const lineStart = { row: line, column: 0 };
  let position = findPosition(root, lineStart);
  const isText = ({ type }: ISyntaxNode) => rules.comments.has(type) || rules.texts.has(type);
  if (position.child && !position.isAtChildStart && position.child.start.row < line &&
    isText(position.child)) {
    return position.child;
  }
  // The start of the line can be a child, such as "${" in a template.
  while (!isBefore(position.parent.start, lineStart) || isText(position.parent)) {
    if (isText(position.parent) && position.parent.start.row < line) {
      return position.parent;
    }
    const outerPosition = moveOutward(position);
    if (outerPosition === null) {
      return null;
    }
    position = outerPosition;
  }
  return null;
}
