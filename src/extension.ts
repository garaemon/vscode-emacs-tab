'use strict';
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import * as json from 'comment-json';

// Rule configs
type IBracketRuleConfig = [string, string];

// Regular expressions in language-configuration.json are either a string or an object.
type RegExpConfig = string | { pattern: string; flags?: string };

interface IEnterRuleConfig {
  beforeText?: RegExpConfig;
  afterText?: RegExpConfig;
  previousLineText?: RegExpConfig;
  action?: { indent?: string };
}

interface IIndentationRuleConfig {
  unIndentedLinePattern?: RegExpConfig;
  increaseIndentPattern?: RegExpConfig;
  decreaseIndentPattern?: RegExpConfig;
  indentNextLinePattern?: RegExpConfig;
}

// An entry of contributes.languages in package.json of an extension.
interface ILanguageContribution {
  id: string;
  configuration?: string;
}

/**
 * The part of language-configuration.json that this extension uses.
 */
export interface ILanguageConfiguration {
  indentationRules?: IIndentationRuleConfig;
  onEnterRules?: IEnterRuleConfig[];
  brackets?: IBracketRuleConfig[];
  folding?: { offSide?: boolean };
}

class BracketRule {
  public openBracket: string;
  public closeBracket: string;
  public openRegExp: RegExp | null;
  public closeRegExp: RegExp | null;

  public constructor(config: IBracketRuleConfig) {
    this.openBracket = config[0];
    this.closeBracket = config[1];
    this.openRegExp = this.createOpenBracketRegExp(this.openBracket);
    this.closeRegExp = this.createCloseBracketRegExp(this.closeBracket);
  }

  private createOpenBracketRegExp(openBracket: string): RegExp | null {
    let str = escapeRegExpCharacters(openBracket);
    if (!/\B/.test(str.charAt(0))) {
      str = '\\b' + str;
    }
    str += '\\s*$';
    return createRegExp(str);
  }

  private createCloseBracketRegExp(closeBracket: string): RegExp | null {
    let str = escapeRegExpCharacters(closeBracket);
    if (!/\B/.test(str.charAt(str.length - 1))) {
      str = str + '\\b';
    }
    str = '^\\s*' + str;
    return createRegExp(str);
  }
}

class IndentationRule {
  private unIndentedLinePattern: RegExp | null = null;
  private increaseIndentPattern: RegExp | null = null;
  private decreaseIndentPattern: RegExp | null = null;
  private indentNextLinePattern: RegExp | null = null;

  public constructor(config: IIndentationRuleConfig) {
    if (!config) {
      return;
    }
    if (config.unIndentedLinePattern) {
      this.unIndentedLinePattern =
        createRegExp(config.unIndentedLinePattern);
    }
    if (config.increaseIndentPattern) {
      this.increaseIndentPattern =
        createRegExp(config.increaseIndentPattern);
    }
    if (config.decreaseIndentPattern) {
      this.decreaseIndentPattern =
        createRegExp(config.decreaseIndentPattern);
    }
    if (config.indentNextLinePattern) {
      this.indentNextLinePattern =
        createRegExp(config.indentNextLinePattern);
    }
  }

  public testUnIndentedLinePattern(line: string): boolean {
    if (this.unIndentedLinePattern) {
      return this.unIndentedLinePattern.test(line);
    }
    else {
      return false;
    }
  }

  public testIncreaseIndentPattern(line: string): boolean {
    if (this.increaseIndentPattern) {
      return this.increaseIndentPattern.test(line);
    }
    else {
      return false;
    }
  }

  public testDecreaseIndentPattern(line: string): boolean {
    if (this.decreaseIndentPattern) {
      return this.decreaseIndentPattern.test(line);
    } else {
      return false;
    }
  }

  public testIndentNextLinePattern(line: string): boolean {
    if (this.indentNextLinePattern) {
      return this.indentNextLinePattern.test(line);
    } else {
      return false;
    }
  }

  public estimateIndentAction(validPreviousLine: string, currentLine: string):
    vscode.IndentAction | null {
    let nextIndentLevel: number = 0;
    let ruleMatched: boolean = false;
    if (this.testUnIndentedLinePattern(validPreviousLine)) {
      // do nothing
    } else if (this.testIncreaseIndentPattern(validPreviousLine)) {
      ruleMatched = true;
      ++nextIndentLevel;
    } else if (this.testIndentNextLinePattern(validPreviousLine)) {
      ruleMatched = true;
      ++nextIndentLevel;
    }

    if (this.testDecreaseIndentPattern(currentLine)) {
      ruleMatched = true;
      --nextIndentLevel;
    }
    if (ruleMatched) {
      if (nextIndentLevel === 0) {
        return vscode.IndentAction.None;
      } else if (nextIndentLevel > 0) {
        return vscode.IndentAction.Indent;
      } else if (nextIndentLevel < 0) {
        return vscode.IndentAction.Outdent;
      }
    }
    return null;
  }
}

const ADDITIONAL_CONFIGURATION_FOR_LANGUAGE: {
  [id: string]: ILanguageConfiguration;
} = {
  python: {
    indentationRules: {
      increaseIndentPattern:
        '^\\s*(?:def|class|for|if|elif|else|while|try|with|finally|except|async).*?:\\s*$',
    },
  },
};

// The names of the directories in resources/ come from the built-in extensions of VSCode. This table
// lists the language ids that differ from the directory name.
const RESOURCE_DIRECTORY_FOR_LANGUAGE: ReadonlyMap<string, string> = new Map([
  ['c', 'cpp'],
  ['cuda-cpp', 'cpp'],
  ['dockercompose', 'yaml'],
  ['dockerfile', 'docker'],
  ['jade', 'pug'],
  ['javascript', 'typescript-basics'],
  ['javascriptreact', 'typescript-basics'],
  ['jsonc', 'json'],
  ['jsonl', 'json'],
  ['makefile', 'make'],
  ['markdown', 'markdown-basics'],
  ['objective-cpp', 'objective-c'],
  ['snippets', 'json'],
  ['typescript', 'typescript-basics'],
  ['typescriptreact', 'typescript-basics'],
]);

let LANGUAGE_CONFIGURATION_CACHE: {
  [id: string]: ILanguageConfiguration
} = {};

async function runReindentCurrentLineCommand(debug: boolean): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showInformationMessage('No editor');
    return;
  }
  const documentLanguageId: string = editor.document.languageId;

  if (!(documentLanguageId in LANGUAGE_CONFIGURATION_CACHE)) {
    const languageConfig = getLanguageConfiguration(documentLanguageId);
    if (languageConfig) {
      LANGUAGE_CONFIGURATION_CACHE[documentLanguageId] = languageConfig;
    }
    else {
      vscode.window.showInformationMessage(
        `no language config for ${documentLanguageId}`);
      return;
    }
  }

  const langConfig = LANGUAGE_CONFIGURATION_CACHE[documentLanguageId];
  if (debug) {
    const [previousLine, currentLine] =
      getPreviousAndCurrentLine(editor.document, editor.selection.active.line);
    vscode.window.showInformationMessage(convertIndentActionToString(
      estimateIndentAction(previousLine, currentLine, langConfig)));
  } else if (editor.selection.isEmpty) {
    await reindentCurrentLine(editor, langConfig);
  } else {
    await reindentSelection(editor, langConfig);
  }
}

export function activate(context: vscode.ExtensionContext) {
  // Cleanup cache when the extension is activated.
  LANGUAGE_CONFIGURATION_CACHE = {};

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'emacs-tab.reindentCurrentLine', () => runReindentCurrentLineCommand(false)),
    vscode.commands.registerCommand(
      'emacs-tab.debugEstimateIndentLevel', () => runReindentCurrentLineCommand(true)));
}

/**
 * Convert vscode.IndentAction to string.
 * @param {vscode.IndentAction} action
 * @return {string}
 */
function convertIndentActionToString(action: vscode.IndentAction): string {
  if (action === vscode.IndentAction.Indent) {
    return 'Indent';
  } else if (action === vscode.IndentAction.IndentOutdent) {
    return 'IndentOutdent';
  } else if (action === vscode.IndentAction.Outdent) {
    return 'Outdent';
  } else if (action === vscode.IndentAction.None) {
    return 'Keep';
  } else {
    return '';
  }
}

/**
 * @return {string[]} pair of the valid previous line and the line
 */
function getPreviousAndCurrentLine(document: vscode.TextDocument, line: number): string[] {
  // Lookup valid previous line because the line consisted of white spaces gives
  // no effect on indentation.
  const previousLine = getValidPreviousLineNumber(document, line);
  return [
    previousLine === null ? '' : document.lineAt(previousLine).text,
    document.lineAt(line).text
  ];
}

function mergeLanguageConfiguration(
  a: ILanguageConfiguration,
  b: ILanguageConfiguration): ILanguageConfiguration {
  return {
    indentationRules: a.indentationRules || b.indentationRules,
    brackets: (a.brackets || []).concat(b.brackets || []),
    onEnterRules: (a.onEnterRules || []).concat(b.onEnterRules || []),
    folding: a.folding || b.folding,
  };
}

function readLanguageConfiguration(id: string, filepath: string): ILanguageConfiguration {
  const configFileContent = fs.readFileSync(filepath).toString();
  return mergeLanguageConfiguration(
    json.parse(configFileContent) as ILanguageConfiguration,
    ADDITIONAL_CONFIGURATION_FOR_LANGUAGE[id] || {});
}

/**
 * @param id {string} id of language
 * @return {Object} return language configuration
 */
function getLanguageConfiguration(id: string): ILanguageConfiguration | null {
  // walk through all the extensions
  for (const ext of vscode.extensions.all) {
    const languages: ILanguageContribution[] = ext.packageJSON?.contributes?.languages || [];
    // Some extensions, such as the ROS extension, declare a language without a configuration.
    const langData = languages.find((data) => data.id === id && data.configuration);
    if (langData?.configuration) {
      return readLanguageConfiguration(id, path.join(ext.extensionPath, langData.configuration));
    }
  }
  return getBundledLanguageConfiguration(id);
}

/**
 * Find the configuration in resources/. The built-in extensions of VSCode are not visible in a
 * remote window, so this is the only source there.
 */
export function getBundledLanguageConfiguration(id: string): ILanguageConfiguration | null {
  const filepath = path.join(
    __dirname, '../resources', RESOURCE_DIRECTORY_FOR_LANGUAGE.get(id) ?? id,
    'language-configuration.json');
  return fs.existsSync(filepath) ? readLanguageConfiguration(id, filepath) : null;
}

/**
 * VSCode reindents lines only by its own indentationRules. It breaks the indent of blocks if the
 * rules do not cover braces or control statements without braces, such as "if (foo)".
 */
function canReindentByVSCode(
  languageId: string, languageConfiguration: ILanguageConfiguration): boolean {
  const rules = languageConfiguration.indentationRules;
  if (!rules || languageConfiguration.folding?.offSide ||
    languageId in ADDITIONAL_CONFIGURATION_FOR_LANGUAGE) {
    return false;
  }
  return new IndentationRule(rules).testIncreaseIndentPattern('{') &&
    (!!rules.indentNextLinePattern ||
      !(languageConfiguration.onEnterRules || []).some((rule) =>
        rule.previousLineText && rule.action?.indent === 'outdent'));
}

function estimateIndentAction(
  validPreviousLine: string, currentLine: string,
  languageConfiguration: ILanguageConfiguration): vscode.IndentAction {
  const bracketsArray = languageConfiguration.brackets;
  const currentLineWithoutLeadingWhiteSpaces = currentLine.replace(/^\s*/, '');
  // 1 indentPattern
  if (languageConfiguration.indentationRules) {
    const indentationRule =
      new IndentationRule(languageConfiguration.indentationRules);
    const indentationRuleIndentAction =
      indentationRule.estimateIndentAction(validPreviousLine, currentLine);
    if (indentationRuleIndentAction !== null) {
      return indentationRuleIndentAction;
    }
  }
  // 2 special indent-outdent
  if (validPreviousLine.length > 0 &&
    currentLineWithoutLeadingWhiteSpaces.length > 0 && bracketsArray) {
    for (const bracketConfig of bracketsArray) {
      const bracket = new BracketRule(bracketConfig);
      if (bracket.openRegExp && bracket.closeRegExp && bracket.openRegExp.test(validPreviousLine) &&
        bracket.closeRegExp.test(currentLineWithoutLeadingWhiteSpaces)) {
        return vscode.IndentAction.IndentOutdent;
      }
    }
  }

  // 3 open bracket based logic
  if (validPreviousLine.length > 0 && bracketsArray) {
    for (const bracketConfig of bracketsArray) {
      const bracket = new BracketRule(bracketConfig);
      if (bracket.openRegExp && bracket.openRegExp.test(validPreviousLine)) {
        return vscode.IndentAction.Indent;
      }
    }
  }

  // 4 close bracket based logic
  if (currentLineWithoutLeadingWhiteSpaces.length > 0 && bracketsArray) {
    for (const bracketConfig of bracketsArray) {
      const bracket = new BracketRule(bracketConfig);
      if (bracket.closeRegExp && bracket.closeRegExp.test(currentLineWithoutLeadingWhiteSpaces)) {
        return vscode.IndentAction.Outdent;
      }
    }
  }

  // 5 indentRules based logic. not yet supported
  return vscode.IndentAction.None;
}

function escapeRegExpCharacters(s: string): string {
  return s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

function createRegExp(config: RegExpConfig): RegExp | null {
  try {
    return typeof config === 'string' ?
      new RegExp(config) : new RegExp(config.pattern, config.flags);
  } catch (err) {
    return null;
  }
}

/**
 * @param {string} indentLine
 * @param {number} tabSize
 * @return {number} indent level.
 */
function countIndent(indentLine: string, tabSize: number): number {
  const tabCount = (indentLine.match(/\t/g) || []).length;
  const spaceCount = (indentLine.match(/ /g) || []).length;
  const spaceCountAsIndent = spaceCount / tabSize;
  return tabCount + spaceCountAsIndent;
}

/**
 * @param {number} indentLevel
 * @param {vscode.TextEditor} editor
 * @return {string}
 */
function convertIndentLevelToString(indentLevel: number, editor: vscode.TextEditor): string {
  const tabSize = getTabSize(editor);
  if (editor.options.insertSpaces) {
    return ' '.repeat(Math.round(indentLevel * tabSize));
  }
  const tabCount = Math.floor(indentLevel);
  return '\t'.repeat(tabCount) + ' '.repeat(Math.round((indentLevel - tabCount) * tabSize));
}

/**
 * @return {number} tab size of the editor. It respects language specific settings and the
 *   indentation detected from the content.
 */
function getTabSize(editor: vscode.TextEditor): number {
  return editor.options.tabSize as number;
}

/**
 * @return {string} ideal leading spaces of the line.
 */
function estimateIndent(
  editor: vscode.TextEditor, line: number,
  languageConfiguration: ILanguageConfiguration): string {
  const document = editor.document;
  const tabSize = getTabSize(editor);
  const previousLine = getValidPreviousLineNumber(document, line);
  if (previousLine === null) {
    return '';
  }
  const currentIndent = getIndent(document.lineAt(line).text);
  const baseIndent = getIndent(document.lineAt(previousLine).text);
  const baseLevel = countIndent(baseIndent, tabSize);

  const [previousText, currentText] = getPreviousAndCurrentLine(document, line);
  const indentAction = estimateIndentAction(previousText, currentText, languageConfiguration);
  let idealLevel = baseLevel;
  if (indentAction === vscode.IndentAction.Indent) {
    idealLevel = baseLevel + 1;
  } else if (indentAction === vscode.IndentAction.Outdent) {
    idealLevel = Math.max(baseLevel - 1, 0);
  }

  if (idealLevel === countIndent(currentIndent, tabSize)) {
    return currentIndent;
  }
  // If no need to change indent level, just use exactly the same indent to the base line.
  return idealLevel === baseLevel ? baseIndent : convertIndentLevelToString(idealLevel, editor);
}

/**
 * Reindent current line and move the cursor to the first character if the cursor is in the leading
 * white spaces.
 */
async function reindentCurrentLine(
  editor: vscode.TextEditor, languageConfiguration: ILanguageConfiguration): Promise<void> {
  const document = editor.document;
  const position = editor.selection.active;
  const currentIndent = getIndent(document.lineAt(position.line).text);

  const nextIndent = estimateIndent(editor, position.line, languageConfiguration);
  if (nextIndent !== currentIndent) {
    const succeeded = await editor.edit((edit) => edit.replace(
      new vscode.Range(position.line, 0, position.line, currentIndent.length), nextIndent));
    if (!succeeded) {
      return;
    }
  }
  const nextPosition = new vscode.Position(
    position.line,
    nextIndent.length + Math.max(position.character - currentIndent.length, 0));
  editor.selection = new vscode.Selection(nextPosition, nextPosition);
}

/**
 * Reindent all the lines in the selection.
 */
async function reindentSelection(
  editor: vscode.TextEditor, languageConfiguration: ILanguageConfiguration): Promise<void> {
  if (canReindentByVSCode(editor.document.languageId, languageConfiguration)) {
    await vscode.commands.executeCommand('editor.action.reindentselectedlines');
    return;
  }

  // The structure of the code is not reliable without the rules. Reindent the first line and move
  // the other lines together in order to keep the relative indent.
  const document = editor.document;
  const tabSize = getTabSize(editor);
  const { start, end } = editor.selection;
  // Ignore the last line if no character in the line is selected.
  const lastLine = end.character === 0 ? end.line - 1 : end.line;
  const lines: number[] = [];
  for (let line = start.line; line <= lastLine; ++line) {
    if (!document.lineAt(line).isEmptyOrWhitespace) {
      lines.push(line);
    }
  }
  if (lines.length === 0) {
    return;
  }
  const levelOf = (indent: string) => countIndent(indent, tabSize);
  const levelDifference =
    levelOf(estimateIndent(editor, lines[0], languageConfiguration)) -
    levelOf(getIndent(document.lineAt(lines[0]).text));
  if (levelDifference === 0) {
    return;
  }
  await editor.edit((edit) => {
    for (const line of lines) {
      const indent = getIndent(document.lineAt(line).text);
      edit.replace(
        new vscode.Range(line, 0, line, indent.length),
        convertIndentLevelToString(Math.max(levelOf(indent) + levelDifference, 0), editor));
    }
  });
}

function getValidPreviousLineNumber(document: vscode.TextDocument, line: number): number | null {
  for (let previousLine = line - 1; previousLine >= 0; --previousLine) {
    if (!document.lineAt(previousLine).isEmptyOrWhitespace) {
      return previousLine;
    }
  }
  return null;
}

/**
 * get leading spaces.
 * @param {string} line
 * @return {string}
 */
function getIndent(line: string): string {
  return line.substring(0, line.length - line.trimStart().length);
}
