import * as assert from 'assert';
import * as vscode from 'vscode';
import { LANGUAGE_LIMITATIONS, LANGUAGE_SAMPLES } from './languageSamples';

interface ITabPress {
  readonly language: string;
  readonly tabSize: number;
  readonly lines: readonly string[];
  readonly lineNumber: number;
}

// An odd number of spaces is never a valid indent in the tests, so the command always has to change
// the line.
const MISALIGNMENT = ' '.repeat(3);

// The command returns before VSCode applies the edit, so the tests wait for the change.
const MAX_WAIT_MILLISECONDS = 3000;

function waitForChange(document: vscode.TextDocument): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      subscription.dispose();
      resolve();
    };
    const timer = setTimeout(finish, MAX_WAIT_MILLISECONDS);
    const subscription = vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document === document && event.contentChanges.length > 0) {
        finish();
      }
    });
  });
}

/**
 * Misalign a line, press tab on it, and return the line after that.
 */
async function reindentMisalignedLine(tabPress: ITabPress): Promise<string> {
  // Opening a document while an editor of another language is active makes the extension cache the
  // configuration of the wrong language.
  await vscode.commands.executeCommand('workbench.action.closeAllEditors');
  const content = tabPress.lines
    .map((line, index) => index === tabPress.lineNumber ? MISALIGNMENT + line : line)
    .join('\n');
  const document = await vscode.workspace.openTextDocument(
    { language: tabPress.language, content });
  const editor = await vscode.window.showTextDocument(document);
  editor.options = { insertSpaces: true, tabSize: tabPress.tabSize };
  const cursor = new vscode.Position(tabPress.lineNumber, 0);
  editor.selection = new vscode.Selection(cursor, cursor);

  const change = waitForChange(document);
  await vscode.commands.executeCommand('emacs-tab.reindentCurrentLine');
  await change;
  return document.lineAt(tabPress.lineNumber).text;
}

suite('Reindent each line of well-formed code', () => {
  for (const { language, tabSize, code } of LANGUAGE_SAMPLES) {
    test(language, async () => {
      const lines = code.split('\n');
      const reindentedLines: string[] = [];
      for (const lineNumber of lines.keys()) {
        reindentedLines.push(
          await reindentMisalignedLine({ language, tabSize, lines, lineNumber }));
      }
      assert.strictEqual(reindentedLines.join('\n'), code);
    });
  }
});

suite('Known limitations', () => {
  for (const { language, behavior, previousLines, line, indent } of LANGUAGE_LIMITATIONS) {
    test(`${language}: ${behavior}`, async () => {
      const lines = [...previousLines.split('\n'), line];
      const reindentedLine = await reindentMisalignedLine(
        { language, tabSize: 4, lines, lineNumber: lines.length - 1 });
      assert.strictEqual(reindentedLine, ' '.repeat(indent) + line);
    });
  }
});
