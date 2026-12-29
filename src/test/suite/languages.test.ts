import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { LANGUAGE_LIMITATIONS } from './languageLimitations';

const FIXTURE_DIRECTORY = path.resolve(__dirname, '../../../test-fixtures');

interface ISourceLine {
  readonly lineNumber: number;
  readonly text: string;
  readonly indent: string;
}

async function openEditor(
  language: string, content: string, indentUnit: string): Promise<vscode.TextEditor> {
  const document = await vscode.workspace.openTextDocument({ language, content });
  const editor = await vscode.window.showTextDocument(document);
  editor.options = {
    insertSpaces: indentUnit !== '\t',
    tabSize: indentUnit === '\t' ? 4 : indentUnit.length,
  };
  return editor;
}

/**
 * Return the leading white spaces of the first indented line.
 */
function detectIndentUnit(content: string): string {
  const match = /^[ \t]+(?=\S)/m.exec(content);
  assert.ok(match, 'The fixture has no indented line.');
  return match[0];
}

/**
 * List the lines to press tab on. Blank lines are excluded, because tab indents them on purpose.
 */
function listSourceLines(document: vscode.TextDocument): ISourceLine[] {
  return Array.from({ length: document.lineCount }, (_, lineNumber) => document.lineAt(lineNumber))
    .filter((line) => !line.isEmptyOrWhitespace)
    .map((line) => ({
      lineNumber: line.lineNumber,
      text: line.text,
      indent: line.text.substring(0, line.firstNonWhitespaceCharacterIndex),
    }));
}

/**
 * List the columns to press tab at. The order is from right to left, so that no press starts where
 * the previous one left the cursor. That would count as pressing tab repeatedly.
 */
function listCursorColumns({ text, indent }: ISourceLine): number[] {
  const textMiddle = Math.floor((indent.length + text.length) / 2);
  const indentMiddle = Math.floor(indent.length / 2);
  return [...new Set([text.length, textMiddle, indent.length, indentMiddle, 0])];
}

function listWrongIndents(indent: string, indentUnit: string): string[] {
  return ['', indent.substring(indentUnit.length), `${indent} `, indent + indentUnit]
    .filter((wrongIndent, index, all) =>
      wrongIndent !== indent && all.indexOf(wrongIndent) === index);
}

async function pressTab(
  editor: vscode.TextEditor, lineNumber: number, column: number): Promise<void> {
  const cursor = new vscode.Position(lineNumber, column);
  editor.selection = new vscode.Selection(cursor, cursor);
  await vscode.commands.executeCommand('emacs-tab.reindentCurrentLine');
}

async function replaceLine(
  editor: vscode.TextEditor, lineNumber: number, text: string): Promise<void> {
  const succeeded = await editor.edit((edit) =>
    edit.replace(editor.document.lineAt(lineNumber).range, text));
  assert.ok(succeeded, `Failed to edit line ${lineNumber + 1}.`);
}

/**
 * Press tab at several columns of a correct line, and describe each unexpected result.
 */
async function findChangesOfCorrectLine(
  editor: vscode.TextEditor, line: ISourceLine): Promise<string[]> {
  const problems: string[] = [];
  for (const column of listCursorColumns(line)) {
    await pressTab(editor, line.lineNumber, column);
    const actualText = editor.document.lineAt(line.lineNumber).text;
    const actualColumn = editor.selection.active.character;
    const position = `line ${line.lineNumber + 1}, column ${column + 1}`;
    if (actualText !== line.text) {
      problems.push(`${position}: "${line.text}" became "${actualText}"`);
      await replaceLine(editor, line.lineNumber, line.text);
    } else if (actualColumn !== Math.max(column, line.indent.length)) {
      problems.push(`${position}: the cursor moved to column ${actualColumn + 1}`);
    }
  }
  return problems;
}

/**
 * Break the indent of a line in several ways, press tab, and describe each line that does not come
 * back.
 */
async function findUnrestoredLines(
  editor: vscode.TextEditor, line: ISourceLine, indentUnit: string): Promise<string[]> {
  const problems: string[] = [];
  for (const wrongIndent of listWrongIndents(line.indent, indentUnit)) {
    const wrongText = wrongIndent + line.text.substring(line.indent.length);
    await replaceLine(editor, line.lineNumber, wrongText);
    await pressTab(editor, line.lineNumber, 0);
    const actualText = editor.document.lineAt(line.lineNumber).text;
    if (actualText !== line.text) {
      problems.push(`line ${line.lineNumber + 1}: "${wrongText}" became "${actualText}"`);
      await replaceLine(editor, line.lineNumber, line.text);
    }
  }
  return problems;
}

for (const filename of fs.readdirSync(FIXTURE_DIRECTORY)) {
  suite(`Source code: ${filename}`, () => {
    const language = path.parse(filename).name;
    const content = fs.readFileSync(path.join(FIXTURE_DIRECTORY, filename), 'utf8');
    const indentUnit = detectIndentUnit(content);

    test('keeps every line at any cursor position', async () => {
      const editor = await openEditor(language, content, indentUnit);
      const problems: string[] = [];
      for (const line of listSourceLines(editor.document)) {
        problems.push(...await findChangesOfCorrectLine(editor, line));
      }
      assert.deepStrictEqual(problems, []);
    });

    test('restores every line after its indent is broken', async () => {
      const editor = await openEditor(language, content, indentUnit);
      const problems: string[] = [];
      for (const line of listSourceLines(editor.document)) {
        problems.push(...await findUnrestoredLines(editor, line, indentUnit));
      }
      assert.deepStrictEqual(problems, []);
    });
  });
}

suite('Known limitations', () => {
  for (const limitation of LANGUAGE_LIMITATIONS) {
    const { language, behavior, issueNumber, previousLines, line, indent } = limitation;
    test(`${language}: ${behavior} (#${issueNumber})`, async () => {
      // An odd number of spaces is never a valid indent here, so tab always has to change the line.
      const editor = await openEditor(language, `${previousLines}\n   ${line}`, '    ');
      const lastLineNumber = editor.document.lineCount - 1;
      await pressTab(editor, lastLineNumber, 0);
      assert.strictEqual(
        editor.document.lineAt(lastLineNumber).text, ' '.repeat(indent) + line);
    });
  }
});
