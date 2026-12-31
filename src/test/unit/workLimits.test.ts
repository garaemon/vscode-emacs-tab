import * as assert from 'assert';
import { execFileSync } from 'child_process';
import * as path from 'path';
import { IWorkCount, parseWorkCounts } from '../../tools/measurements';
import { listMeasuredLanguages, nameSpeedCase, Operation, OPERATIONS } from '../../tools/speedCases';

const COUNT_WORK = path.resolve(__dirname, '../../tools/countWork.js');

const MAX_PARSE_COUNT = 1;
// Twice as many lines should take twice as much work, and searching a node takes a bit more.
const MAX_GROWTH_PER_LINE = 1.1;

/** The function calls for each line of the file. A tree finds one line without the other ones. */
const CALL_LIMITS: Readonly<Record<Operation, number>> =
  { oneLine: 10, unfinishedCode: 10, wholeFile: 400 };

suite('Work of one press of Tab', () => {
  let counts: readonly IWorkCount[] = [];

  suiteSetup(function () {
    this.timeout(60000);
    // The counters of V8 are also the source of the code coverage, so leave the coverage out.
    const { NODE_V8_COVERAGE: _, ...environment } = process.env;
    counts = parseWorkCounts(
      execFileSync(process.execPath, [COUNT_WORK], { encoding: 'utf8', env: environment }));
  });

  for (const languageId of listMeasuredLanguages()) {
    for (const operation of OPERATIONS) {
      test(`stays below the limits in ${nameSpeedCase(languageId, operation)}`, () => {
        const [short, long] =
          counts.filter(({ name }) => name === nameSpeedCase(languageId, operation));

        const callsPerLine = long.callCount / long.lineCount;
        const growthPerLine = callsPerLine / (short.callCount / short.lineCount);

        assert.ok(long.parseCount <= MAX_PARSE_COUNT, `The code is parsed ${long.parseCount} times.`);
        assert.ok(callsPerLine > 0, 'The calls are not counted.');
        assert.ok(callsPerLine <= CALL_LIMITS[operation],
          `${callsPerLine.toFixed(1)} calls per line exceed ${CALL_LIMITS[operation]}.`);
        assert.ok(growthPerLine <= MAX_GROWTH_PER_LINE,
          `Twice as many lines take ${growthPerLine.toFixed(2)} times as many calls per line.`);
      });
    }
  }
});
