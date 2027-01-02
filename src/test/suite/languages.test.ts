import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { getBundledLanguageConfiguration, getLanguageConfiguration } from '../../extension';
import { LANGUAGE_LIMITATIONS } from './languageLimitations';

const FIXTURE_DIRECTORY = path.resolve(__dirname, '../../../test-fixtures');

// The extension cannot estimate the indent of a line in these languages, so it moves the selected
// lines together.
const LANGUAGES_WITH_SIGNIFICANT_INDENT: readonly string[] =
  ['bibtex', 'makefile', 'markdown', 'plaintext', 'python', 'yaml'];

// VSCode opens a file as plain text if it does not know the extension of the file. It knows BibTeX,
// but no extension provides a configuration for it (#70).
const LANGUAGES_WITHOUT_CONFIGURATION: readonly string[] = ['bibtex', 'plaintext'];

// The lines align with a column, which a tab per level cannot express.
const LANGUAGES_WITH_ALIGNED_LINES: readonly string[] = ['clojure', 'markdown'];

// The source files have this word in every line that starts inside a multi-line string. Tab on a
// selection must not change these lines (#52).
const STRING_LINE_MARKER = 'literal';

interface IFileStyle {
  readonly name: string;
  readonly indentUnit: string;
  readonly endOfLine: '\n' | '\r\n';
}

interface ISourceFile {
  readonly language: string;
  readonly content: string;
  readonly style: IFileStyle;
}

interface ISourceFileVariants {
  readonly original: ISourceFile;
  readonly converted: ISourceFile;
}

type EditorProvider = () => Promise<vscode.TextEditor>;

interface ISourceLine {
  readonly lineNumber: number;
  readonly text: string;
  readonly indent: string;
}

async function openEditor(
  { language, content, style: { indentUnit } }: ISourceFile): Promise<vscode.TextEditor> {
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
 * Return a style which differs from the file in the line ending, and in the indent if possible.
 */
function getConvertedStyle(language: string, content: string): IFileStyle {
  if (LANGUAGES_WITH_ALIGNED_LINES.includes(language)) {
    return { name: 'CRLF', indentUnit: detectIndentUnit(content), endOfLine: '\r\n' };
  }
  return detectIndentUnit(content) === '\t' ?
    { name: 'spaces and CRLF', indentUnit: '    ', endOfLine: '\r\n' } :
    { name: 'hard tabs and CRLF', indentUnit: '\t', endOfLine: '\r\n' };
}

function isInString(line: string): boolean {
  // The line that opens a here document also has the word, because the word is the terminator.
  return line.toLowerCase().includes(STRING_LINE_MARKER) && !line.includes('<<');
}

/**
 * Replace the indent of every line except blank lines and the lines in a multi-line string.
 */
function replaceIndents(content: string, getNextIndent: (indent: string) => string): string {
  return content.replace(/^([ \t]*)([^ \t\r\n].*)/gm, (line: string, indent: string, text: string) =>
    isInString(line) ? line : getNextIndent(indent) + text);
}

function applyStyle(content: string, style: IFileStyle): string {
  const originalUnit = detectIndentUnit(content);
  return content.split(/\r?\n/)
    .map((line) => {
      if (isInString(line)) {
        return line;
      }
      const text = line.trimStart();
      const indent = line.substring(0, line.length - text.length);
      return indent.split(originalUnit).join(style.indentUnit) + text;
    })
    .join(style.endOfLine);
}

function readSourceFile(filename: string): ISourceFileVariants {
  const language = path.parse(filename).name;
  const content = fs.readFileSync(path.join(FIXTURE_DIRECTORY, filename), 'utf8');
  const originalStyle: IFileStyle = {
    name: 'original style', indentUnit: detectIndentUnit(content), endOfLine: '\n',
  };
  const convertedStyle = getConvertedStyle(language, content);
  return {
    original: { language, content: applyStyle(content, originalStyle), style: originalStyle },
    converted: { language, content: applyStyle(content, convertedStyle), style: convertedStyle },
  };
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
 * List the lines whose indent does not belong to a multi-line string.
 */
function listCodeLines(document: vscode.TextDocument): ISourceLine[] {
  return listSourceLines(document).filter(({ text }) => !isInString(text));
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

/**
 * List the wrong indents to try, except the empty one, which the common tests cover.
 */
function listWrongIndents(indent: string, indentUnit: string): string[] {
  const shallowerIndent = indent.substring(indentUnit.length);
  return shallowerIndent === '' ? [`${indent} `] : [shallowerIndent, `${indent} `];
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
 * Replace the whole text of the editor.
 */
async function resetText(editor: vscode.TextEditor, content: string): Promise<void> {
  const { document } = editor;
  if (document.getText() === content) {
    return;
  }
  const end = document.lineAt(document.lineCount - 1).range.end;
  const succeeded = await editor.edit((edit) =>
    edit.replace(new vscode.Range(new vscode.Position(0, 0), end), content));
  assert.ok(succeeded, 'Failed to replace the text.');
}

/**
 * Replace the whole text, select from the line to the end, and press tab.
 */
async function pressTabOnSelection(
  editor: vscode.TextEditor, content: string, firstLineNumber: number): Promise<string> {
  await resetText(editor, content);
  const { document } = editor;
  const end = document.lineAt(document.lineCount - 1).range.end;
  editor.selection = new vscode.Selection(new vscode.Position(firstLineNumber, 0), end);
  await vscode.commands.executeCommand('emacs-tab.reindentCurrentLine');
  return document.getText();
}

function hasSignificantIndent(language: string): boolean {
  return LANGUAGES_WITH_SIGNIFICANT_INDENT.includes(language);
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
 * Press tab on the line with each of the wrong indents, and describe each line that does not come
 * back.
 */
async function findUnrestoredLines(
  editor: vscode.TextEditor, line: ISourceLine,
  wrongIndents: readonly string[]): Promise<string[]> {
  const problems: string[] = [];
  for (const wrongIndent of wrongIndents) {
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

/**
 * Define the tests which run on a file in every style.
 */
function defineCommonTests(file: ISourceFile, prepareEditor: EditorProvider): void {
  test('keeps every line at any cursor position', async () => {
    const editor = await prepareEditor();
    const problems: string[] = [];
    for (const line of listCodeLines(editor.document)) {
      problems.push(...await findChangesOfCorrectLine(editor, line));
    }
    assert.deepStrictEqual(problems, []);
  });

  test('restores every line after it loses its indent', async () => {
    const editor = await prepareEditor();
    const problems: string[] = [];
    for (const line of listCodeLines(editor.document)) {
      problems.push(...await findUnrestoredLines(editor, line, line.indent === '' ? [] : ['']));
    }
    assert.deepStrictEqual(problems, []);
    assert.strictEqual(editor.document.getText(), file.content);
  });

  test('restores the selection after every line moves right', async () => {
    const editor = await prepareEditor();
    const movedContent = replaceIndents(
      file.content, (indent) => file.style.indentUnit + indent);
    assert.strictEqual(await pressTabOnSelection(editor, movedContent, 0), file.content);
  });
}

/**
 * Define the tests which run on a file only in its original style, because they take long or do not
 * depend on the style.
 */
function defineOriginalStyleTests(file: ISourceFile, prepareEditor: EditorProvider): void {
  const { language, content, style } = file;

  test('restores every line after its indent becomes wrong', async () => {
    const editor = await prepareEditor();
    const problems: string[] = [];
    for (const line of listCodeLines(editor.document)) {
      const wrongIndents = listWrongIndents(line.indent, style.indentUnit);
      problems.push(...await findUnrestoredLines(editor, line, wrongIndents));
    }
    assert.deepStrictEqual(problems, []);
  });

  test('keeps the selection from every line to the end', async () => {
    const editor = await prepareEditor();
    for (const { lineNumber } of listSourceLines(editor.document)) {
      assert.strictEqual(
        await pressTabOnSelection(editor, content, lineNumber), content,
        `The selection starts at line ${lineNumber + 1}.`);
    }
  });

  if (LANGUAGES_WITH_SIGNIFICANT_INDENT.includes(language)) {
    return;
  }

  test('restores the selection after every line loses its indent', async () => {
    const editor = await prepareEditor();
    const flatContent = replaceIndents(content, () => '');
    assert.strictEqual(await pressTabOnSelection(editor, flatContent, 0), content);
  });

  test('keeps every line when tab is pressed repeatedly', async () => {
    const editor = await prepareEditor();
    for (const { lineNumber, indent } of listCodeLines(editor.document)) {
      await pressTab(editor, lineNumber, indent.length);
      await pressTab(editor, lineNumber, indent.length);
    }
    assert.strictEqual(editor.document.getText(), content);
  });
}

/**
 * Define a suite whose tests share one editor, because opening an editor takes most of the time of a
 * short test. Each test gets the editor with the original content.
 */
function defineSourceFileSuite(
  title: string, file: ISourceFile,
  defineTests: (file: ISourceFile, prepareEditor: EditorProvider) => void): void {
  suite(title, () => {
    let sharedEditor: vscode.TextEditor | null = null;
    defineTests(file, async () => {
      sharedEditor = sharedEditor ?? await openEditor(file);
      await resetText(sharedEditor, file.content);
      return sharedEditor;
    });
  });
}

for (const filename of fs.readdirSync(FIXTURE_DIRECTORY)) {
  const { original, converted } = readSourceFile(filename);
  defineSourceFileSuite(`Source code: ${filename}`, original, (file, prepareEditor) => {
    defineCommonTests(file, prepareEditor);
    defineOriginalStyleTests(file, prepareEditor);
  });
  defineSourceFileSuite(
    `Source code: ${filename} (${converted.style.name})`, converted, defineCommonTests);
}

suite('Configurations of the source files', () => {
  for (const filename of fs.readdirSync(FIXTURE_DIRECTORY)) {
    test(filename, () => {
      const language = path.parse(filename).name;
      if (LANGUAGES_WITHOUT_CONFIGURATION.includes(language)) {
        assert.strictEqual(getLanguageConfiguration(language), null);
      } else {
        assert.ok(getBundledLanguageConfiguration(language));
      }
    });
  }
});

suite('Known limitations', () => {
  for (const limitation of LANGUAGE_LIMITATIONS) {
    const { language, behavior, issueNumber, previousLines, line, indent } = limitation;
    test(`${language}: ${behavior} (#${issueNumber})`, async () => {
      // An odd number of spaces is never a valid indent here, so tab always has to change the line.
      const editor = await openEditor({
        language,
        content: `${previousLines}\n   ${line}`,
        style: { name: 'spaces', indentUnit: '    ', endOfLine: '\n' },
      });
      const lastLineNumber = editor.document.lineCount - 1;
      await pressTab(editor, lastLineNumber, 0);
      assert.strictEqual(
        editor.document.lineAt(lastLineNumber).text, ' '.repeat(indent) + line);
    });
  }
});
