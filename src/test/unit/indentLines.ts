import { IMachine } from '../../indent/machine';
import { decideIndents } from '../../indent/scopeIndenter';

export const INDENT_WIDTH = 4;

function countLeadingSpaces(line: string): number {
  return line.length - line.trimStart().length;
}

/**
 * Give every line the indent that the machine decides. A blank line stays as it is.
 */
export function reindentLines(machine: IMachine<string>, lines: readonly string[]): string[] {
  const nextLines = [...lines];
  decideIndents(machine, lines, 0, lines.length - 1).forEach((decision, line) => {
    if (lines[line].trim() === '' || decision.kind === 'keep' ||
      decision.kind === 'unknown') {
      return;
    }
    const width = decision.kind === 'follow' ?
      countLeadingSpaces(lines[line]) + countLeadingSpaces(nextLines[decision.line]) -
        countLeadingSpaces(lines[decision.line]) :
      (decision.baseLine === null ? 0 : countLeadingSpaces(nextLines[decision.baseLine])) +
        decision.levels * INDENT_WIDTH + decision.columns;
    nextLines[line] = ' '.repeat(Math.max(width, 0)) + lines[line].trimStart();
  });
  return nextLines;
}
