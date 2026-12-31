import * as assert from 'assert';
import { MACHINES } from '../../indent/languages';
import { DART_MACHINE } from '../../indent/languages/dart';
import { findTableProblems } from './tableProblems';

suite('Transition tables', () => {
  for (const [name, machine] of MACHINES) {
    test(`${name} has no mistake`, () => {
      assert.deepStrictEqual(findTableProblems(machine), []);
    });
  }

  test('reports a context that no rule leaves', () => {
    const { contexts } = DART_MACHINE;
    const machine = {
      ...DART_MACHINE,
      contexts: { ...contexts, blockComment: { ...contexts.blockComment, rules: [] } },
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule leaves it']);
  });

  test('reports a context that no rule opens', () => {
    const machine = {
      ...DART_MACHINE,
      sharedRules: DART_MACHINE.sharedRules.filter(({ name }) => name !== '/*'),
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule opens it']);
  });
});
