/** The number of lines between an error and the line that needs an indent. */
const ERROR_DISTANCE = 4;

/** Code with an error, and the line that needs an indent. */
export interface IIncompleteCode {
  readonly lines: readonly string[];
  readonly line: number;
}

export interface IScenario {
  readonly name: string;
  /** How many of the lines get the same indent as in the complete file, from 0 to 1. */
  readonly minAccuracy: number;
  /** Break the code around the line. Return null if the scenario does not fit the line. */
  readonly breakCode: (lines: readonly string[], line: number) => IIncompleteCode | null;
}

function countIndent(line: string): number {
  return line.length - line.trimStart().length;
}

/** Remove the second half of the words and symbols in a line, as if the user still typed it. */
function cutLine(line: string): string | null {
  const tokens = [...line.matchAll(/\w+|[^\s\w]/g)];
  const token = tokens[Math.ceil(tokens.length / 2)];
  return token === undefined ? null : line.substring(0, token.index).trimEnd();
}

function replaceLine(lines: readonly string[], line: number, text: string): string[] {
  return [...lines.slice(0, line), text, ...lines.slice(line + 1)];
}

function deleteLine(lines: readonly string[], line: number): string[] {
  return [...lines.slice(0, line), ...lines.slice(line + 1)];
}

/** Find the closing line of the block around the line. The code has the right indent. */
function findClosingLine(lines: readonly string[], line: number): number | null {
  const indent = countIndent(lines[line]);
  const closingLine = lines.findIndex((text, index) =>
    index > line && text.trim() !== '' && countIndent(text) < indent);
  return closingLine >= 0 && /^\s*(?:[)\]}]|end\b|<\/)/.test(lines[closingLine]) ? closingLine : null;
}

/** @return true if the user can open a new line above the line to add a statement. */
function startsStatement(lines: readonly string[], line: number): boolean {
  const isElement = line > 0 && /<[^<>]*>$/.test(lines[line - 1]) && /^\s*<\w/.test(lines[line]);
  return isElement || line > 0 && /(?:[{;}]|\b(?:then|do|end|else|begin|ensure))\s*$/.test(lines[line - 1]) &&
    /^\s*(?!(?:else(?:if)?|elseif|end\w*|until|catch|finally|while|case|default|esac|fi|done|elif|elsif|when|rescue|ensure)\b|\w+ ?\w*:)[\w$]/.test(lines[line]);
}

function breakOtherLine(
  lines: readonly string[], line: number, otherLine: number): IIncompleteCode | null {
  const text = lines[otherLine] === undefined ? null : cutLine(lines[otherLine]);
  // A line without its bracket is another scenario.
  return text === null || /[()[\]{}<>'"`]|\/\*|\*\//.test(lines[otherLine]) ?
    null : { lines: replaceLine(lines, otherLine, text), line };
}

/** The ways in which code is incomplete while the user types. */
export const SCENARIOS: readonly IScenario[] = [
  {
    name: 'the file ends after the line',
    minAccuracy: 0.99,
    breakCode: (lines, line) => ({ lines: lines.slice(0, line + 1), line }),
  },
  {
    name: 'the file ends in the middle of the line',
    minAccuracy: 0.98,
    breakCode: (lines, line) => {
      const text = cutLine(lines[line]);
      return text === null ? null : { lines: [...lines.slice(0, line), text], line };
    },
  },
  {
    name: 'the line is not finished',
    minAccuracy: 0.98,
    breakCode: (lines, line) => {
      const text = cutLine(lines[line]);
      return text === null ? null : { lines: replaceLine(lines, line, text), line };
    },
  },
  {
    name: 'the block around the line has no closing bracket',
    minAccuracy: 0.99,
    breakCode: (lines, line) => {
      const closingLine = findClosingLine(lines, line);
      return closingLine === null ? null : { lines: deleteLine(lines, closingLine), line };
    },
  },
  {
    name: 'the line is blank',
    minAccuracy: 0.99,
    breakCode: (lines, line) => startsStatement(lines, line) ?
      { lines: [...lines.slice(0, line), '', ...lines.slice(line)], line } : null,
  },
  {
    name: 'the line is blank, and the file ends there',
    minAccuracy: 0.99,
    breakCode: (lines, line) => startsStatement(lines, line) ?
      { lines: [...lines.slice(0, line), ''], line } : null,
  },
  {
    name: 'a line above has an error',
    minAccuracy: 0.95,
    breakCode: (lines, line) => breakOtherLine(lines, line, line - ERROR_DISTANCE),
  },
  {
    name: 'a line below has an error',
    minAccuracy: 0.99,
    breakCode: (lines, line) => breakOtherLine(lines, line, line + ERROR_DISTANCE),
  },
  {
    // Nothing in the code tells which bracket lost its partner, so some lines get another indent.
    name: 'a block above has no closing bracket',
    minAccuracy: 0.9,
    breakCode: (lines, line) => {
      const isMarkup = lines[0].startsWith('<') && !lines[0].startsWith('<?php');
      const closer = isMarkup ? /^\s*<\/[\w:.-]+>$/ : /^\s*(?:\}|end\b)[;,)]*$/;
      const closingLines = [...lines.keys()].slice(0, Math.max(line - ERROR_DISTANCE, 0))
        .filter((index) => closer.test(lines[index]));
      const closingLine = closingLines[Math.floor(closingLines.length / 2)];
      return closingLine === undefined ?
        null : { lines: deleteLine(lines, closingLine), line: line - 1 };
    },
  },
];
