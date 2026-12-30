/**
 * Print how long each press of Tab takes, as JSON. The argument is the directory of a checkout with
 * compiled code. The cases come from the checkout of this file, so that two versions of the
 * extension get the same input.
 */
import * as path from 'path';
import { performance } from 'perf_hooks';
import { DecideIndents } from '../indentDecision';
import { ISpeed } from './measurements';
import { createSpeedCases, ISpeedCase, listMeasuredLanguages, nameSpeedCase } from './speedCases';

/** About 2,000 lines for most languages. */
const COPY_COUNT = 20;
/** V8 needs some runs to optimize the code. */
const WARM_UP_COUNT = 3;
const RUN_COUNT = 5;

function measureCase(
  decideIndents: DecideIndents, { lines, firstLine, lastLine }: ISpeedCase): number {
  const times = Array.from({ length: WARM_UP_COUNT + RUN_COUNT }, () => {
    const startTime = performance.now();
    decideIndents(lines, firstLine, lastLine);
    return performance.now() - startTime;
  });
  // Other programs only make a run slower, so the fastest run is the most stable one.
  return Math.min(...times.slice(WARM_UP_COUNT));
}

async function printSpeeds(root: string): Promise<void> {
  const { findIndentDecider }: typeof import('../indentDecider') =
    await import(path.join(root, 'out', 'indentDecider.js'));
  const speeds: ISpeed[] = [];
  for (const languageId of listMeasuredLanguages()) {
    const decideIndents = await findIndentDecider(path.join(root, 'dist'), languageId);
    if (decideIndents !== null) {
      speeds.push(...createSpeedCases(languageId, COPY_COUNT).map((speedCase) => ({
        name: nameSpeedCase(languageId, speedCase.operation),
        milliseconds: measureCase(decideIndents, speedCase),
      })));
    }
  }
  console.log(JSON.stringify(speeds));
}

printSpeeds(path.resolve(process.argv[2] ?? '.')).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
