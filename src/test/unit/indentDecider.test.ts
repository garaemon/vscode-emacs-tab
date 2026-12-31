import * as assert from 'assert';
import { findIndentDecider } from '../../indentDecider';
import { GRAMMAR_DIRECTORY } from './treeDecider';

suite('Indent decider', () => {
  for (const languageId of ['javascript', 'dart']) {
    test(`indents ${languageId}`, async () => {
      const decideIndents = await findIndentDecider(GRAMMAR_DIRECTORY, languageId);
      assert.deepStrictEqual(
        decideIndents?.(['{', 'a();'], 1, 1),
        [{ kind: 'indent', baseLine: 0, levels: 1, columns: 0 }]);
    });
  }

  test('leaves other languages to the caller', async () => {
    assert.strictEqual(await findIndentDecider(GRAMMAR_DIRECTORY, 'python'), null);
  });

  test('leaves a language to the caller if its grammar does not load', async () => {
    const { error } = console;
    const messages: unknown[] = [];
    console.error = (message: unknown) => { messages.push(message); };
    try {
      const decideIndents = await findIndentDecider('/does-not-exist', 'typescriptreact');
      assert.strictEqual(decideIndents, null);
    } finally {
      console.error = error;
    }
    assert.deepStrictEqual(
      messages, ['vscode-emacs-tab: failed to load the grammar of tsx.']);
  });
});
