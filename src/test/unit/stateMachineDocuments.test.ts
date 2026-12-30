import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { createStateMachineDocuments } from '../../tools/stateMachineDocuments';

suite('State machine documents', () => {
  for (const { filename, content } of createStateMachineDocuments()) {
    test(`${path.basename(filename)} is up to date`, () => {
      const committedContent = fs.readFileSync(filename, 'utf8').replace(/\r\n/g, '\n');
      assert.strictEqual(committedContent, content, 'Run "npm run docs:state-machines".');
    });
  }
});
