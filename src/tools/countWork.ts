/**
 * Print how much work each press of Tab takes, as JSON. The counts are the same on every computer.
 *
 * Run this file in a process of its own. Taking the call counts resets the counters of V8, so the
 * code coverage of the same process would be wrong.
 */
import { Profiler, Session } from 'inspector';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { Parser } from 'web-tree-sitter';
import { findIndentDecider } from '../indentDecider';
import { DecideIndents } from '../indentDecision';
import { IWorkCount } from './measurements';
import { createSpeedCases, ISpeedCase, listMeasuredLanguages, nameSpeedCase } from './speedCases';

const OUTPUT_DIRECTORY = path.resolve(__dirname, '..');
const GRAMMAR_DIRECTORY = path.resolve(__dirname, '../../dist');
const OUTPUT_URL = pathToFileURL(OUTPUT_DIRECTORY).href + '/';
const COPY_COUNTS: readonly number[] = [10, 20];

let parseCount = 0;
const parseCode = Parser.prototype.parse;
Parser.prototype.parse = function (...parameters) {
  ++parseCount;
  return parseCode.apply(this, parameters);
};

/** Return the number of function calls since the last call, only in the code of the extension. */
function takeCallCount(session: Session): number {
  let coverage: readonly Profiler.ScriptCoverage[] = [];
  // A session in the same thread calls back before post() returns.
  session.post('Profiler.takePreciseCoverage', (error, { result }) => {
    if (error) {
      throw error;
    }
    coverage = result;
  });
  return coverage.filter(({ url }) => url.startsWith(OUTPUT_URL) || url.startsWith(OUTPUT_DIRECTORY))
    .flatMap(({ functions }) => functions)
    .reduce((sum, { ranges }) => sum + ranges[0].count, 0);
}

function countWork(
  session: Session, decideIndents: DecideIndents, speedCase: ISpeedCase): IWorkCount {
  const { languageId, operation, lines, firstLine, lastLine } = speedCase;
  takeCallCount(session);
  parseCount = 0;
  decideIndents(lines, firstLine, lastLine);
  return {
    name: nameSpeedCase(languageId, operation),
    lineCount: lines.length,
    parseCount,
    callCount: takeCallCount(session),
  };
}

async function printWorkCounts(): Promise<void> {
  const session = new Session();
  session.connect();
  session.post('Profiler.enable');
  session.post('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
  const counts: IWorkCount[] = [];
  for (const languageId of listMeasuredLanguages()) {
    const decideIndents = await findIndentDecider(GRAMMAR_DIRECTORY, languageId);
    if (decideIndents === null) {
      throw new Error(`The grammar of ${languageId} does not load.`);
    }
    counts.push(...COPY_COUNTS.flatMap((copyCount) =>
      createSpeedCases(languageId, copyCount)
        .map((speedCase) => countWork(session, decideIndents, speedCase))));
  }
  console.log(JSON.stringify(counts));
}

printWorkCounts().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
