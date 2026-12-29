import * as assert from 'assert';
import * as vscode from 'vscode';
import { getBundledLanguageConfiguration } from '../../extension';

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

  test('keeps the cursor on the same character', async () => {
    assert.strictEqual(await reindent('java', '{\nfo|o;\n}'), '{\n    fo|o;\n}');
    assert.strictEqual(await reindent('java', '{\n    foo;\n    }|'), '{\n    foo;\n}|');
  });

  test('supports hard tabs (#38)', async () => {
    const options = { insertSpaces: false };
    assert.strictEqual(
      await reindent('go', 'func main() {\n|foo()\n}', options), 'func main() {\n\t|foo()\n}');
    assert.strictEqual(
      await reindent('go', 'func main() {\nfo|o()\n}', options), 'func main() {\n\tfo|o()\n}');
    assert.strictEqual(
      await reindent('go', 'func main() {\n|\tfoo()\n}', options), 'func main() {\n\t|foo()\n}');
  });

  test('does not add a new line in CRLF files (#13)', async () => {
    assert.strictEqual(
      await reindent('perl', 'if ($a) {\nfoo();|\n}\n', { eol: vscode.EndOfLine.CRLF }),
      'if ($a) {\r\n    foo();|\r\n}\r\n');
    assert.strictEqual(
      await reindent('perl', 'if ($a) {\n|\n}\n', { eol: vscode.EndOfLine.CRLF }),
      'if ($a) {\r\n    |\r\n}\r\n');
  });

  test('supports C (#37)', async () => {
    assert.strictEqual(
      await reindent('c', 'int main() {\n|return 0;\n}'), 'int main() {\n    |return 0;\n}');
  });

  test('supports vb', async () => {
    const lines = ['Module Foo', '    Sub Main()', '        If a Then', '            b()',
      '        Else', '            c()', '        End If', '    End Sub', 'End Module'];
    for (let i = 1; i < lines.length; ++i) {
      const previousLines = lines.slice(0, i).join('\n');
      assert.strictEqual(
        await reindent('vb', `${previousLines}\n|${lines[i].trim()}`),
        `${previousLines}\n${lines[i].replace(/\S/, '|$&')}`);
    }
  });

  test('closes an empty block in shaderlab', async () => {
    assert.strictEqual(await reindent('shaderlab', 'Pass {\n    |}'), 'Pass {\n|}');
  });

  test('supports javascript and typescript', async () => {
    for (const language of ['javascript', 'typescript']) {
      assert.strictEqual(
        await reindent(language, 'const object = {\n|b: 1,'), 'const object = {\n    |b: 1,');
      assert.strictEqual(
        await reindent(language, 'const b = 1;\n    |const c = 2;'),
        'const b = 1;\n|const c = 2;');
    }
  });
});

suite('Bundled language configurations', () => {
  test('are found by language id', () => {
    for (const id of ['c', 'cpp', 'dockerfile', 'javascript', 'makefile', 'markdown', 'python',
      'typescriptreact', 'yaml']) {
      assert.ok(getBundledLanguageConfiguration(id), id);
    }
    assert.strictEqual(getBundledLanguageConfiguration('unknown'), null);
  });
});
