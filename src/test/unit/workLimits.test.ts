import * as assert from 'assert';
import { execFileSync } from 'child_process';
import * as path from 'path';
import { IWorkCount, parseWorkCounts } from '../../tools/measurements';
import { listMeasuredLanguages, nameSpeedCase, Operation, OPERATIONS } from '../../tools/speedCases';

const COUNT_WORK = path.resolve(__dirname, '../../tools/countWork.js');

interface IWorkLimits {
  /** The parser reads the whole file once, and each script in HTML once more. */
  readonly maxParseCount: number;
  /** Twice as many lines should take twice as much work, and searching a node takes a bit more. */
  readonly maxGrowthPerLine: number;
  /** The function calls for each line of the file. A tree finds one line without the other ones. */
  readonly maxCallsPerLine: Readonly<Record<Operation, number>>;
}

const LIMITS: IWorkLimits = {
  maxParseCount: 1,
  maxGrowthPerLine: 1.1,
  maxCallsPerLine: { oneLine: 10, unfinishedCode: 10, wholeFile: 400 },
};

/** The grammar of SCSS finds errors in complete Less code, and their number varies with the length. */
const LESS_LIMITS: IWorkLimits = {
  ...LIMITS,
  maxGrowthPerLine: 1.2,
  maxCallsPerLine: { ...LIMITS.maxCallsPerLine, oneLine: 16 },
};

/** The files repeat a fixture with a script and a style sheet. */
const HTML_LIMITS: IWorkLimits = { ...LIMITS, maxParseCount: 100 };

const LIMITS_FOR_LANGUAGE: ReadonlyMap<string, IWorkLimits> =
  new Map([['handlebars', HTML_LIMITS], ['html', HTML_LIMITS], ['less', LESS_LIMITS]]);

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
    const { maxParseCount, maxGrowthPerLine, maxCallsPerLine } =
      LIMITS_FOR_LANGUAGE.get(languageId) ?? LIMITS;
    for (const operation of OPERATIONS) {
      test(`stays below the limits in ${nameSpeedCase(languageId, operation)}`, () => {
        const [short, long] =
          counts.filter(({ name }) => name === nameSpeedCase(languageId, operation));

        const callsPerLine = long.callCount / long.lineCount;
        const growthPerLine = callsPerLine / (short.callCount / short.lineCount);

        assert.ok(long.parseCount <= maxParseCount, `The code is parsed ${long.parseCount} times.`);
        assert.ok(callsPerLine > 0, 'The calls are not counted.');
        assert.ok(callsPerLine <= maxCallsPerLine[operation],
          `${callsPerLine.toFixed(1)} calls per line exceed ${maxCallsPerLine[operation]}.`);
        assert.ok(growthPerLine <= maxGrowthPerLine,
          `Twice as many lines take ${growthPerLine.toFixed(2)} times as many calls per line.`);
      });
    }
  }
});
