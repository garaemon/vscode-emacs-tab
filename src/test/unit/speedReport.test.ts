import * as assert from 'assert';
import { parseSpeeds, parseWorkCounts } from '../../tools/measurements';
import { createSpeedReport, findMedianSpeeds } from '../../tools/speedReport';

suite('Speed report', () => {
  function createReport(base: number | null, head: number): string {
    return createSpeedReport(
      ['go'], new Map(base === null ? [] : [['go: oneLine', base]]),
      new Map([['go: oneLine', head]]));
  }

  test('finds the median of each case', () => {
    const rounds = [9, 1, 2].map((milliseconds) => [{ name: 'a', milliseconds }]);
    assert.deepStrictEqual([...findMedianSpeeds(rounds)], [['a', 2]]);
  });

  test('shows both times and their ratio', () => {
    assert.ok(createReport(10, 12).includes('| go | 10.0 → 12.0 (1.20x) | - | - |'));
  });

  test('names a slow case', () => {
    assert.ok(createReport(10, 15).includes('\n- go, one line\n'));
  });

  test('does not name a small difference in a short time', () => {
    assert.ok(createReport(0.1, 0.9).includes('No case is 1.5 times as slow'));
  });

  test('shows the time without a base', () => {
    assert.ok(createReport(null, 12).includes('| go | 12.0 | - | - |'));
  });

  test('says that the base is missing', () => {
    assert.ok(createReport(null, 12).includes('The base branch cannot be measured'));
  });

  test('rejects speeds of another shape', () => {
    assert.throws(() => parseSpeeds('[{ "name": "a" }]'), /Unexpected measurements/);
  });

  test('rejects counts of another shape', () => {
    assert.throws(() => parseWorkCounts('{}'), /Unexpected measurements/);
  });
});
