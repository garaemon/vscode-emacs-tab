import * as assert from 'assert';
import { MACHINES } from '../../indent/languages';
import { JAVA_MACHINE } from '../../indent/languages/java';
import { findTableProblems } from './tableProblems';

suite('Transition tables', () => {
  for (const [name, machine] of MACHINES) {
    test(`${name} has no mistake`, () => {
      assert.deepStrictEqual(findTableProblems(machine), []);
    });
  }

  test('reports a context that no rule leaves', () => {
    const { contexts } = JAVA_MACHINE;
    const machine = {
      ...JAVA_MACHINE,
      contexts: { ...contexts, blockComment: { ...contexts.blockComment, rules: [] } },
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule leaves it']);
  });

  test('reports a context that no rule opens', () => {
    const machine = {
      ...JAVA_MACHINE,
      sharedRules: JAVA_MACHINE.sharedRules.filter(({ name }) => name !== '/*'),
    };
    assert.deepStrictEqual(findTableProblems(machine), ['blockComment: no rule opens it']);
  });
});
