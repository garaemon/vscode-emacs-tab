import * as assert from 'assert';
import * as vscode from 'vscode';

interface IOptions {
  insertSpaces?: boolean;
  tabSize?: number;
  eol?: vscode.EndOfLine;
  repeat?: number;
}

/**
 * Run the command on the text and return the result. "|" in the text is the cursor. If there are
 * two "|", the text between them is selected.
 */
async function reindent(
  language: string, text: string, options: IOptions = {}): Promise<string> {
  const document = await vscode.workspace.openTextDocument(
    { language, content: text.replace(/\|/g, '') });
  const editor = await vscode.window.showTextDocument(document);
  editor.options = {
    insertSpaces: options.insertSpaces ?? true,
    tabSize: options.tabSize ?? 4,
  };
  // The position has to be calculated before changing eol.
  const first = text.indexOf('|');
  const last = text.lastIndexOf('|');
  editor.selection = new vscode.Selection(
    document.positionAt(first), document.positionAt(last === first ? last : last - 1));
  if (options.eol) {
    await editor.edit((edit) => edit.setEndOfLine(options.eol!));
  }
  for (let i = 0; i < (options.repeat ?? 1); ++i) {
    await vscode.commands.executeCommand('emacs-tab.reindentCurrentLine');
  }
  const result = document.getText();
  if (last !== first) {
    return result;
  }
  const offset = document.offsetAt(editor.selection.active);
  return result.substring(0, offset) + '|' + result.substring(offset);
}

suite('Reindent current line', () => {
  test('moves the cursor to the first character', async () => {
    assert.strictEqual(await reindent('java', '{\n  |  foo;'), '{\n    |foo;');
  });
});
