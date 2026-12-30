import * as assert from 'assert';
import { JAVASCRIPT_MACHINE } from '../../indent/languages/javascript';
import { NO_HINTS } from '../../indent/machine';
import { decideIndents } from '../../indent/scopeIndenter';
import { findJsxTags } from '../../syntax/jsxTags';
import { createParser } from './syntaxTree';

suite('Tags in a syntax tree', () => {
  test('finds a tag', async () => {
    const hints = findJsxTags(await createParser('tsx'), ['a = <b />;']);
    assert.strictEqual(hints.startsNode('jsxTag', 0, 4), true);
  });

  test('counts columns like JavaScript', async () => {
    const hints = findJsxTags(await createParser('tsx'), ['a = "\u3042\u{1f600}" + <b />;']);
    assert.strictEqual(hints.startsNode('jsxTag', 0, 12), true);
  });

  test('finds a comparison and a type parameter', async () => {
    const hints = findJsxTags(await createParser('tsx'), ['a <b;', 'c = <D,>(e: D) => e;']);
    assert.strictEqual(hints.startsNode('jsxTag', 0, 2), false);
    assert.strictEqual(hints.startsNode('jsxTag', 1, 4), false);
  });

  test('knows nothing about an unfinished tag', async () => {
    const hints = findJsxTags(await createParser('tsx'), ['a = <b', 'c']);
    assert.strictEqual(hints.startsNode('jsxTag', 0, 4), 'unknown');
  });

  test('decides against the state machine', async () => {
    const lines = ['a = {} as {', 'b: <C>(', 'd: C', ') => void;', 'e: 1;', '};'];
    const hints = findJsxTags(await createParser('tsx'), lines);
    assert.notDeepStrictEqual(
      decideIndents(JAVASCRIPT_MACHINE, lines, 4, 4, NO_HINTS),
      decideIndents(JAVASCRIPT_MACHINE, lines, 4, 4, hints));
    assert.deepStrictEqual(
      decideIndents(JAVASCRIPT_MACHINE, lines, 4, 4, hints),
      [{ kind: 'indent', baseLine: 1, levels: 0, columns: 0 }]);
  });
});
