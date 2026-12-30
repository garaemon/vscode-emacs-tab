import * as assert from 'assert';
import * as fs from 'fs';
import { createIndentRuleDocuments } from '../../tools/indentRuleDocuments';
import { createDecider } from './treeDecider';

suite('Indent rule documents', () => {
  test('are up to date', () => {
    for (const { filename, content } of createIndentRuleDocuments(createDecider)) {
      const committedContent = fs.readFileSync(filename, 'utf8').replace(/\r\n/g, '\n');
      assert.strictEqual(committedContent, content, 'Run "npm run docs:indent-rules".');
    }
  });
});
