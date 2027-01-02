import { Parser } from 'web-tree-sitter';
import { decideCommentIndent, IndentDecision } from '../indentDecision';
import { findDirectives, keepOneBranch } from './directives';
import { decideEmbeddedLines, EmbeddedDeciders, findEmbeddedLanguage, LineDecision, readEmbeddedLine } from './embeddedCode';
import { IDirectiveRules, IIndentRules, ITextDelimiters } from './indentRules';
import { ICode, IPlacement } from './lineContext';
import { placeLine } from './placement';
import { isElementWithStart } from './statements';
import { createSyntaxNode, findPosition, isBefore, ISyntaxNode, moveOutward } from './syntaxNode';

/** A word that the parser reads in place of a blank line. */
const PLACEHOLDER = 'x';

/**
 * Decide the indent of every line from `firstLine` to `lastLine` with the syntax tree of the whole
 * code. A decision refers only to the lines above, and does not depend on the indent of any line.
 */
export function decideIndentsWithTree(
  parser: Parser, rules: IIndentRules, embeddedDeciders: EmbeddedDeciders,
  lines: readonly string[], firstLine: number, lastLine: number): IndentDecision[] {
  const lineNumbers =
    Array.from({ length: lastLine - firstLine + 1 }, (_, index) => firstLine + index);
  // The indent of a line must not affect its decision, so the parser does not see it. The error
  // recovery of tree-sitter counts the spaces that it skips.
  const trimmedLines = lines.map((line) => line.trimStart());
  const flatLines = rules.rewriteCode === null ? trimmedLines :
    rules.rewriteCode(trimmedLines.join('\n')).split('\n');
  const decisions = rules.directives === null ?
    decideCodeIndents(parser, rules, flatLines, lines, lineNumbers) :
    decideWithDirectives(parser, rules, rules.directives, flatLines, lines, lineNumbers);
  return decideEmbeddedLines(embeddedDeciders, lines, firstLine, decisions);
}

/** Decide the indents of the directives, and parse the code once for each branch of "#if". */
function decideWithDirectives(
  parser: Parser, rules: IIndentRules, directiveRules: IDirectiveRules,
  flatLines: readonly string[], lines: readonly string[],
  lineNumbers: readonly number[]): LineDecision[] {
  const directives = findDirectives(directiveRules, flatLines);
  const decisions = new Map<number, LineDecision>();
  for (const line of lineNumbers) {
    const startLine = directives.startForLine.get(line);
    if (startLine !== undefined) {
      decisions.set(line, startLine === line ?
        { kind: 'indent', baseLine: null, levels: 0, columns: 0 } :
        { kind: 'follow', line: startLine });
    }
  }
  let pendingLines = lineNumbers.filter((line) => !decisions.has(line));
  while (pendingLines.length > 0) {
    const keptLines = keepOneBranch(directives, flatLines, pendingLines);
    const placedLines = pendingLines.filter((line) => keptLines[line] !== null);
    const code = keptLines.map((text) => text ?? '');
    decideCodeIndents(parser, rules, code, lines, placedLines)
      .forEach((decision, index) => decisions.set(placedLines[index], decision));
    pendingLines = pendingLines.filter((line) => !decisions.has(line));
  }
  return lineNumbers.flatMap((line) => decisions.get(line) ?? []);
}

function decideCodeIndents(
  parser: Parser, rules: IIndentRules, flatLines: readonly string[], lines: readonly string[],
  lineNumbers: readonly number[]): LineDecision[] {
  const [firstLine] = lineNumbers;
  const isBlank = lineNumbers.length === 1 && flatLines[firstLine] === '';
  return withTree(parser, flatLines, (root, hasError) => {
    const decisions = hasError ?
      decideWithUnclosedText(parser, rules, flatLines, lines, lineNumbers) : null;
    if (decisions !== null) {
      return decisions;
    }
    // An ERROR node often ends before a blank line, so the parser needs a token there. HTML has
    // no error at the end of the file, because the end tags of some elements are optional.
    if (isBlank && (hasError || rules.elements?.voidStart)) {
      const filledLines = flatLines.map((text, line) => line === firstLine ? PLACEHOLDER : text);
      return withTree(parser, filledLines, (filledRoot) =>
        decideWithRoot(createCode(rules, filledRoot, filledLines), lines, lineNumbers));
    }
    return decideWithRoot(createCode(rules, root, flatLines), lines, lineNumbers);
  });
}

/**
 * Decide the indents if a comment or a string lacks its end. The parser reads it as code, unless
 * the end follows the last line. Return null if the code has no such text.
 */
function decideWithUnclosedText(
  parser: Parser, rules: IIndentRules, flatLines: readonly string[], lines: readonly string[],
  lineNumbers: readonly number[]): LineDecision[] | null {
  for (const delimiters of rules.textDelimiters) {
    const closedLines = [...flatLines, delimiters.closer];
    const decisions = canBeUnclosed(delimiters, flatLines) ?
      withTree(parser, closedLines, (root) => {
        const code = createCode(rules, root, closedLines);
        return findTextAround(code, flatLines.length) === null ?
          null : decideWithRoot(code, lines, lineNumbers);
      }) : null;
    if (decisions !== null) {
      return decisions;
    }
  }
  return null;
}

/** Look at the characters only, because parsing the code again takes longer. */
function canBeUnclosed({ opener, closer }: ITextDelimiters, lines: readonly string[]): boolean {
  const code = lines.join('\n');
  return opener === closer ?
    code.split(opener).length % 2 === 0 : code.lastIndexOf(opener) > code.lastIndexOf(closer);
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
    continuationSearches: new Map(),
    placeLine: (line) => {
      const placement = placements.get(line) ?? placeLine(code, line);
      placements.set(line, placement);
      return placement;
    },
  };
  return code;
}

function decideWithRoot(
  code: ICode, lines: readonly string[], lineNumbers: readonly number[]): LineDecision[] {
  return lineNumbers.map((line) => {
    const text = findTextAround(code, line);
    if (text !== null && code.rules.markups.has(text.type)) {
      return { kind: 'unknown' };
    }
    if (text !== null && code.rules.embeddedCode !== null && isEmbeddedCode(code.rules, text)) {
      return readEmbeddedLine(code.rules.embeddedCode, text);
    }
    if (text === null) {
      return { kind: 'indent', columns: 0, ...code.placeLine(line).place };
    }
    return code.rules.comments.has(text.type) ?
      decideCommentIndent(lines, text.start.row, line) : { kind: 'keep' };
  });
}

/** Find the string, the comment or the embedded code that holds the line, and starts in a line above. */
function findTextAround(code: ICode, line: number): ISyntaxNode | null {
  const { rules, root } = code;
  const lineStart = { row: line, column: 0 };
  let position = findPosition(root, lineStart);
  if (position.child && position.isAtChildStart && rules.hereDocuments.has(position.child.type)) {
    return position.child;
  }
  const isText = (node: ISyntaxNode) => isTextNode(code, node);
  if (position.child && !position.isAtChildStart && position.child.start.row < line &&
    isText(position.child)) {
    return position.child;
  }
  if (position.isAtChildStart && position.index > 0 && position.child &&
    rules.markups.has(position.child.type) && position.child.listChildren().length === 0) {
    // HTML is in front of the line, such as "<ul>" in front of "<?php".
    return position.child;
  }
  // The start of the line can be a child, such as "${" in a template.
  while (!isBefore(position.parent.start, lineStart) || isText(position.parent)) {
    if (isText(position.parent) &&
      (position.parent.start.row < line || rules.hereDocuments.has(position.parent.type))) {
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

function isEmbeddedCode({ embeddedCode }: IIndentRules, node: ISyntaxNode): boolean {
  return embeddedCode !== null && findEmbeddedLanguage(embeddedCode, node) !== null;
}

/** @return true if the rules for code do not apply to the lines in the node. */
function isTextNode(code: ICode, node: ISyntaxNode): boolean {
  const { rules } = code;
  const { type } = node;
  return rules.comments.has(type) || rules.texts.has(type) || rules.markups.has(type) ||
    isEmbeddedCode(rules, node) || isElementWithStart(code.rules, node, 'textStart');
}
