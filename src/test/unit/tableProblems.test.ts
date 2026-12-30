import * as assert from 'assert';
import { MACHINES } from '../../indent/languages';
import { TYPESCRIPT_MACHINE } from '../../indent/languages/javascript';
import { findTableProblems } from './tableProblems';

suite('Transition tables', () => {
  for (const [name, machine] of MACHINES) {
    test(`${name} has no mistake`, () => {
      assert.deepStrictEqual(findTableProblems(machine), []);
    });
  }

  test('reports a context that no rule leaves', () => {
    const { contexts } = TYPESCRIPT_MACHINE;
    const machine = {
      ...TYPESCRIPT_MACHINE,
      contexts: { ...contexts, blockComment: { ...contexts.blockComment, rules: [] } },
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule leaves it']);
  });

  test('reports a context that no rule opens', () => {
    const machine = {
      ...TYPESCRIPT_MACHINE,
      sharedRules: TYPESCRIPT_MACHINE.sharedRules.filter(({ name }) => name !== '/*'),
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule opens it']);
  });
});
