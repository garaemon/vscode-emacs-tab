import * as assert from 'assert';
import { MACHINES } from '../../indent/languages';
import { CSHARP_MACHINE } from '../../indent/languages/csharp';
import { findTableProblems } from './tableProblems';

suite('Transition tables', () => {
  for (const [name, machine] of MACHINES) {
    test(`${name} has no mistake`, () => {
      assert.deepStrictEqual(findTableProblems(machine), []);
    });
  }

  test('reports a context that no rule leaves', () => {
    const { contexts } = CSHARP_MACHINE;
    const machine = {
      ...CSHARP_MACHINE,
      contexts: { ...contexts, blockComment: { ...contexts.blockComment, rules: [] } },
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule leaves it']);
  });

  test('reports a context that no rule opens', () => {
    const machine = {
      ...CSHARP_MACHINE,
      sharedRules: CSHARP_MACHINE.sharedRules.filter(({ name }) => name !== '/*'),
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule opens it']);
  });
});
