import { ISpeed } from './measurements';
import { nameSpeedCase, Operation, OPERATIONS } from './speedCases';

/** A difference below both limits is mostly noise of the computer. */
const MIN_SLOW_RATIO = 1.5;
const MIN_SLOW_MILLISECONDS = 1;

const TITLE_FOR_OPERATION: Readonly<Record<Operation, string>> = {
  oneLine: 'One line',
  unfinishedCode: 'One line in unfinished code',
  wholeFile: 'Whole file',
};

/** Find the median time of each case. Each list holds the times of one round. */
export function findMedianSpeeds(rounds: readonly (readonly ISpeed[])[]): Map<string, number> {
  const timesByName = new Map<string, number[]>();
  for (const { name, milliseconds } of rounds.flat()) {
    timesByName.set(name, [...timesByName.get(name) ?? [], milliseconds]);
  }
  return new Map([...timesByName].map(([name, times]) =>
    [name, times.sort((first, second) => first - second)[Math.floor(times.length / 2)]]));
}

/**
 * Write a Markdown report with the times in milliseconds before and after a change.
 * `baseSpeeds` is empty if the code before the change cannot be measured.
 */
export function createSpeedReport(
  languageIds: readonly string[], baseSpeeds: ReadonlyMap<string, number>,
  headSpeeds: ReadonlyMap<string, number>): string {
  const slowCases = languageIds.flatMap((languageId) => OPERATIONS
    .filter((operation) => {
      const name = nameSpeedCase(languageId, operation);
      return isSlower(baseSpeeds.get(name), headSpeeds.get(name));
    })
    .map((operation) => `${languageId}, ${TITLE_FOR_OPERATION[operation].toLowerCase()}`));
  const createCells = (languageId: string) => OPERATIONS.map((operation) => {
    const name = nameSpeedCase(languageId, operation);
    return createCell(baseSpeeds.get(name), headSpeeds.get(name));
  });
  return [
    '## Speed of Tab',
    '',
    createSummary(baseSpeeds.size > 0, slowCases),
    '',
    '<details>',
    '<summary>Milliseconds on the base branch → in this pull request</summary>',
    '',
    `| Language | ${OPERATIONS.map((operation) => TITLE_FOR_OPERATION[operation]).join(' | ')} |`,
    `| --- |${' ---: |'.repeat(OPERATIONS.length)}`,
    ...languageIds.map((languageId) => `| ${[languageId, ...createCells(languageId)].join(' | ')} |`),
    '',
    'The times are for a file with about 2,000 lines. They vary a little between runs.',
    '',
    '</details>',
    '',
  ].join('\n');
}

function createSummary(hasBase: boolean, slowCases: readonly string[]): string {
  if (!hasBase) {
    return 'The base branch cannot be measured, so there is no comparison.';
  }
  return slowCases.length === 0 ?
    `No case is ${MIN_SLOW_RATIO} times as slow as on the base branch.` :
    [
      `These cases take at least ${MIN_SLOW_RATIO} times as long as on the base branch:`, '',
      ...slowCases.map((slowCase) => `- ${slowCase}`),
    ].join('\n');
}

function isSlower(base: number | undefined, head: number | undefined): boolean {
  return base !== undefined && head !== undefined && head >= base * MIN_SLOW_RATIO &&
    head - base >= MIN_SLOW_MILLISECONDS;
}

function createCell(base: number | undefined, head: number | undefined): string {
  if (head === undefined) {
    return '-';
  }
  if (base === undefined) {
    return head.toFixed(1);
  }
  const text = `${base.toFixed(1)} → ${head.toFixed(1)} (${(head / base).toFixed(2)}x)`;
  return isSlower(base, head) ? `**${text}**` : text;
}
