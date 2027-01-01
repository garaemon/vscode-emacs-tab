import { Node, Parser } from 'web-tree-sitter';
import { IPoint } from '../tree-indent/syntaxNode';
import { findLastIndex } from './findLastIndex';
import { ISignificantIndentRules } from './rules';

/** A leaf of the syntax tree, or a whole text. */
interface IToken {
  readonly type: string;
  readonly start: IPoint;
  readonly end: IPoint;
}

/** A statement of Python, or an entry of YAML. It can have several lines. */
export interface ILogicalLine {
  readonly row: number;
  /** The width of the indent. */
  readonly column: number;
  /** The column behind the item markers. It equals `column` without an item marker. */
  readonly contentColumn: number;
  readonly firstWord: string;
  readonly isComment: boolean;
  readonly tokens: readonly IToken[];
}

export interface IOpenBracket {
  readonly token: IToken;
  /** The first line that starts in the bracket. */
  readonly firstRow: number | null;
  /** The column of the code behind the bracket in the same line. */
  readonly codeColumn: number | null;
}

/** What the code above a line leaves open. */
export interface ICodeAbove {
  readonly logicalLines: readonly ILogicalLine[];
  readonly openBrackets: readonly IOpenBracket[];
  /** The row where a text without its end starts. */
  readonly openTextRow: number | null;
}

/**
 * How often the code is parsed again after an error. Every further parse starts closer to the end,
 * so a file full of errors would take a parse for each line.
 */
const MAX_PARSE_COUNT = 8;

const CLOSER_FOR_BRACKET: ReadonlyMap<string, string> = new Map([['(', ')'], ['[', ']'], ['{', '}']]);
const CLOSERS: ReadonlySet<string> = new Set(CLOSER_FOR_BRACKET.values());

export function readCodeAbove(
  parser: Parser, rules: ISignificantIndentRules, lines: readonly string[]): ICodeAbove {
  const tokenGroups: IToken[][] = [];
  const openBrackets: IOpenBracket[] = [];
  let openTextRow: number | null = null;
  for (const token of parseTokens(parser, rules, lines)) {
    const isLineStart = lines[token.start.row].slice(0, token.start.column).trim() === '';
    const [statementStart] = tokenGroups[tokenGroups.length - 1] ?? [];
    // Nothing in a bracket is as shallow as the statement around it, so an end is missing above.
    const isOutdented = statementStart !== undefined && isLineStart &&
      !CLOSERS.has(token.type) && token.start.column <= statementStart.start.column;
    if (isOutdented) {
      openBrackets.length = 0;
      openTextRow = rules.isQuotedTextIndented ? null : openTextRow;
    }
    const isQuote = isMultiLineQuote(rules, token, lines);
    if (openTextRow !== null) {
      openTextRow = isQuote ? null : openTextRow;
      continue;
    }
    openTextRow = isQuote ? token.start.row : null;
    const isContinued = rules.lineContinuation !== null &&
      (lines[token.start.row - 1] ?? '').endsWith(rules.lineContinuation);
    if (tokenGroups.length === 0 || isLineStart && openBrackets.length === 0 && !isContinued) {
      tokenGroups.push([]);
    }
    tokenGroups[tokenGroups.length - 1].push(token);
    if (!rules.comments.has(token.type)) {
      updateBrackets(openBrackets, token, isLineStart);
    }
  }
  return {
    logicalLines: tokenGroups.map((tokens) => createLogicalLine(rules, tokens, lines)),
    openBrackets,
    openTextRow,
  };
}

/** Whether the token is a quote without its pair. The parser reads other texts as one node. */
function isMultiLineQuote(
  { multiLineQuotes }: ISignificantIndentRules, { start, end }: IToken,
  lines: readonly string[]): boolean {
  // A quote can have a prefix, such as in f""".
  const text = lines[start.row].slice(start.column, end.column).replace(/^[a-z]+/i, '');
  return start.row === end.row && multiLineQuotes.has(text);
}

/**
 * Parse the code. The parser skips lines after some errors, so parse the skipped lines at the end
 * again without the lines above them.
 */
function parseTokens(
  parser: Parser, rules: ISignificantIndentRules, lines: readonly string[]): IToken[] {
  // YAML does not allow tabs, so replace each of them with one space. The columns stay the same.
  const spacedLines =
    rules.hasSignificantTabs ? lines :
      lines.map((line) => line.replace(/^\s+/, (indent) => ' '.repeat(indent.length)));
  const lastRow = findLastIndex(lines, (line) => line.trim() !== '');
  const tokens: IToken[] = [];
  let firstRow = 0;
  for (let parseCount = 1; firstRow <= lastRow; ++parseCount) {
    const code = spacedLines.map((line, row) => row < firstRow ? '' : line);
    const tree = parser.parse(`${code.join('\n')}\n`);
    if (tree !== null) {
      tokens.push(...listTokens(rules, tree.rootNode));
      tree.delete();
    }
    const nextRow = Math.max(firstRow, (tokens[tokens.length - 1]?.end.row ?? 0)) + 1;
    firstRow = parseCount < MAX_PARSE_COUNT ? nextRow : Math.max(nextRow, lastRow);
  }
  return tokens;
}

/** List the leaves of the tree with a cursor, because it creates no object for the inner nodes. */
function listTokens(rules: ISignificantIndentRules, root: Node): IToken[] {
  const tokens: IToken[] = [];
  const cursor = root.walk();
  for (;;) {
    if (!rules.texts.has(cursor.nodeType) && cursor.gotoFirstChild()) {
      continue;
    }
    const { nodeType: type, startPosition: start, endPosition: end } = cursor;
    if (cursor.startIndex < cursor.endIndex && !rules.indentTokens.has(type)) {
      tokens.push({ type, start, end });
    }
    while (!cursor.gotoNextSibling()) {
      if (!cursor.gotoParent()) {
        cursor.delete();
        return tokens;
      }
    }
  }
}

function updateBrackets(openBrackets: IOpenBracket[], token: IToken, isLineStart: boolean): void {
  const bracket = openBrackets[openBrackets.length - 1];
  if (CLOSERS.has(token.type)) {
    const index = openBrackets.map(({ token: { type } }) => CLOSER_FOR_BRACKET.get(type))
      .lastIndexOf(token.type);
    openBrackets.splice(index < 0 ? openBrackets.length : index);
    return;
  }
  if (bracket !== undefined) {
    openBrackets[openBrackets.length - 1] = {
      token: bracket.token,
      firstRow: bracket.firstRow ?? (isLineStart ? token.start.row : null),
      codeColumn: bracket.codeColumn ??
        (token.start.row === bracket.token.start.row ? token.start.column : null),
    };
  }
  if (CLOSER_FOR_BRACKET.has(token.type)) {
    openBrackets.push({ token, firstRow: null, codeColumn: null });
  }
}

function createLogicalLine(
  rules: ISignificantIndentRules, tokens: readonly IToken[],
  lines: readonly string[]): ILogicalLine {
  const [{ type, start }] = tokens;
  const { row } = start;
  // Some texts contain the indent in front of them.
  const column = Math.max(start.column, lines[row].search(/\S|$/));
  const markerCount = tokens.findIndex((token) => !isItemMarker(rules, token, lines));
  const lastMarker = markerCount < 0 ? tokens[tokens.length - 1] : tokens[markerCount - 1];
  const contents = markerCount <= 0 ? undefined : tokens[markerCount];
  return {
    row,
    column,
    contentColumn: contents?.start.row === row || lastMarker === undefined ?
      contents?.start.column ?? column : lastMarker.start.column + 2,
    firstWord: /^\w*/.exec(lines[row].slice(column))?.[0] ?? '',
    isComment: rules.comments.has(type),
    tokens: tokens.filter((token) => !rules.comments.has(token.type)),
  };
}

function isItemMarker(
  { itemStart }: ISignificantIndentRules, { start, end }: IToken,
  lines: readonly string[]): boolean {
  return itemStart !== null && start.row === end.row &&
    itemStart.test(lines[start.row].slice(start.column, end.column).trim());
}
