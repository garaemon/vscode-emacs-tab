import { IDirectiveRules } from './indentRules';

/** The lines between two directives such as "#if" and "#else". */
interface IBranch {
  readonly firstLine: number;
  readonly lastLine: number;
}

/** Where the directives are, and which lines belong together. */
export interface IDirectives {
  /** The first line of the directive for each line of it. A directive can have several lines. */
  readonly startForLine: ReadonlyMap<number, number>;
  /** The branches of each "#if". An outer "#if" comes before the ones in it. */
  readonly conditionals: readonly (readonly IBranch[])[];
  /** The lines with a macro in place of a statement. */
  readonly macroLines: readonly number[];
}

/** Find the directives in lines without their indents. */
export function findDirectives(rules: IDirectiveRules, lines: readonly string[]): IDirectives {
  const startForLine = findDirectiveLines(rules, lines);
  return {
    startForLine,
    conditionals: findConditionals(lines, startForLine),
    macroLines: findMacroLines(rules, lines, startForLine),
  };
}

/** Find the macros between statements. A macro in an expression must stay in the code. */
function findMacroLines(
  { macro }: IDirectiveRules, lines: readonly string[],
  startForLine: ReadonlyMap<number, number>): number[] {
  const macroLines: number[] = [];
  let isAfterStatement = true;
  lines.forEach((text, line) => {
    const isMacro = isAfterStatement && (macro?.test(text) ?? false);
    if (isMacro) {
      macroLines.push(line);
    } else if (text !== '' && !startForLine.has(line)) {
      isAfterStatement = /[;{}:]$|^\/\/|\*\/$/.test(text);
    }
  });
  return macroLines;
}

function findDirectiveLines(
  { start, texts }: IDirectiveRules, lines: readonly string[]): ReadonlyMap<number, number> {
  const startForLine = new Map<number, number>();
  if (!lines.some((line) => start.test(line))) {
    return startForLine;
  }
  // A line in a comment or a string can look like a directive.
  const code = lines.join('\n')
    .replace(texts, (text) => text.replace(/[^\n]+/g, (line) => ' '.repeat(line.length)));
  let continuedLine: number | null = null;
  code.split('\n').forEach((text, line) => {
    const startLine: number | null = continuedLine ?? (start.test(text) ? line : null);
    if (startLine !== null) {
      startForLine.set(line, startLine);
    }
    continuedLine = lines[line].endsWith('\\') ? startLine : null;
  });
  return startForLine;
}

function findConditionals(
  lines: readonly string[], startForLine: ReadonlyMap<number, number>): IBranch[][] {
  const conditionals: IBranch[][] = [];
  const openConditionals: { branches: IBranch[]; firstLine: number }[] = [];
  for (const [line, startLine] of startForLine) {
    const keyword = line === startLine ? /^#\s*(if|el|endif)/.exec(lines[line])?.[1] : undefined;
    const conditional = openConditionals[openConditionals.length - 1];
    if (keyword === 'if') {
      const branches: IBranch[] = [];
      conditionals.push(branches);
      openConditionals.push({ branches, firstLine: line });
    } else if (keyword !== undefined && conditional !== undefined) {
      conditional.branches.push({ firstLine: conditional.firstLine, lastLine: line - 1 });
      conditional.firstLine = line;
      if (keyword === 'endif') {
        openConditionals.pop();
      }
    }
  }
  for (const { branches, firstLine } of openConditionals) {
    branches.push({ firstLine, lastLine: lines.length - 1 });
  }
  return conditionals;
}

/**
 * Blank the directives, the macros, and all branches of each "#if" but one. The brackets of two branches
 * together are often not balanced. Keep the first branch that holds one of the lines.
 */
export function keepOneBranch(
  { startForLine, conditionals, macroLines }: IDirectives, lines: readonly string[],
  wantedLines: readonly number[]): readonly (string | null)[] {
  const keptLines: (string | null)[] =
    lines.map((text, line) => startForLine.has(line) ? null : text);
  for (const branches of conditionals) {
    const wantedBranch = branches.find(({ firstLine, lastLine }) =>
      wantedLines.some((line) => line >= firstLine && line <= lastLine));
    for (const branch of branches) {
      if (branch !== (wantedBranch ?? branches[0])) {
        keptLines.fill(null, branch.firstLine, branch.lastLine + 1);
      }
    }
  }
  for (const line of macroLines) {
    keptLines[line] = keptLines[line] === null ? null : '';
  }
  return keptLines;
}
