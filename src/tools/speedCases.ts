import * as fs from 'fs';
import * as path from 'path';
import { MACHINES, listLanguages } from '../indent/languages';
import { RULES_FOR_LANGUAGE } from '../tree-indent/languages';

const FIXTURE_DIRECTORY = path.resolve(__dirname, '../../test-fixtures');

export type Operation = 'oneLine' | 'unfinishedCode' | 'wholeFile';

/** The ways of pressing Tab that the speed checks cover. */
export const OPERATIONS: readonly Operation[] = ['oneLine', 'unfinishedCode', 'wholeFile'];

/** One press of Tab on the lines from `firstLine` to `lastLine`. */
export interface ISpeedCase {
  readonly languageId: string;
  readonly operation: Operation;
  readonly lines: readonly string[];
  readonly firstLine: number;
  readonly lastLine: number;
}

/** Return the key of the case in the output of the tools, such as "go: wholeFile". */
export function nameSpeedCase(languageId: string, operation: Operation): string {
  return `${languageId}: ${operation}`;
}

/** List the languages with their own indent rules and a file in test-fixtures/. */
export function listMeasuredLanguages(): string[] {
  const languageIds = [...RULES_FOR_LANGUAGE.keys(), ...[...MACHINES.keys()].flatMap(listLanguages)];
  return languageIds.filter((languageId) => findFixture(languageId) !== null).sort();
}

/** Create one case for each operation. The code repeats a source file `copyCount` times. */
export function createSpeedCases(languageId: string, copyCount: number): ISpeedCase[] {
  const fixture = findFixture(languageId);
  if (fixture === null) {
    throw new Error(`${languageId} has no file in test-fixtures/.`);
  }
  const copy = fs.readFileSync(fixture, 'utf8').trimEnd().split(/\r?\n/);
  const lines = Array.from({ length: copyCount }, () => copy).flat();
  const unfinishedLines = lines.slice(0, lines.length - Math.floor(copy.length / 2));
  const lastLine = lines.length - 1;
  const lastUnfinishedLine = unfinishedLines.length - 1;
  return [
    { languageId, operation: 'oneLine', lines, firstLine: lastLine, lastLine },
    {
      languageId, operation: 'unfinishedCode', lines: unfinishedLines,
      firstLine: lastUnfinishedLine, lastLine: lastUnfinishedLine,
    },
    { languageId, operation: 'wholeFile', lines, firstLine: 0, lastLine },
  ];
}

function findFixture(languageId: string): string | null {
  const filename = fs.readdirSync(FIXTURE_DIRECTORY)
    .find((name) => path.parse(name).name === languageId);
  return filename === undefined ? null : path.join(FIXTURE_DIRECTORY, filename);
}
