'use strict';
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import * as json from 'comment-json';

// Rule configs
type IBracketRuleConfig = [string, string];

interface IEnterRuleConfig {
  beforeText?: string;
  afterText?: string;
}

interface IIndentationRuleConfig {
  unIndentedLinePattern?: string;
  increaseIndentPattern?: string;
  decreaseIndentPattern?: string;
  indentNextLinePattern?: string;
}

interface ILanguageConfiguration {
  indentationRules?: IIndentationRuleConfig;
  onEnterRules?: IEnterRuleConfig[];
  brackets?: IBracketRuleConfig[];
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
  html: {
    indentationRules: {
      increaseIndentPattern:
        '<(?!\\?|(?:area|base|br|col|frame|hr|html|img|input|link|meta|param)\\b|[^>]*\\/>)([-_\\.A-Za-z0-9]+)(?=\\s|>)\\b[^>]*>(?!.*<\\/\\1>)|<!--(?!.*-->)|\\{[^}"\']*$',
      decreaseIndentPattern: '^\\s*(<\\/(?!html)[-_\\.A-Za-z0-9]+\\b[^>]*>|-->|\\})',
    },
    // TODO: support onEnterRules
  },
};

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
  } else {
    await reindentCurrentLine(editor, langConfig);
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
  const mergedConfiguration: ILanguageConfiguration = {
    indentationRules: undefined,
    brackets: [],
    onEnterRules: [],
  };
  if (a.indentationRules) {
    mergedConfiguration.indentationRules =
      Object.assign({}, a.indentationRules, b.indentationRules);
  } else {
    mergedConfiguration.indentationRules = b.indentationRules;
  }
  if (a.brackets) {
    mergedConfiguration.brackets = a.brackets.concat(b.brackets || []);
  } else {
    mergedConfiguration.brackets = b.brackets;
  }
  if (a.onEnterRules) {
    mergedConfiguration.onEnterRules =
      a.onEnterRules.concat(b.onEnterRules || []);
  } else {
    mergedConfiguration.onEnterRules = b.onEnterRules;
  }
  return mergedConfiguration;
}

/**
 * @param id {string} id of language
 * @return {Object} return language configuration
 */
function getLanguageConfiguration(id: string): ILanguageConfiguration | null {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return null;
  }
  const documentLanguageId: string = editor.document.languageId;
  let additionalConfiguration = {};
  if (documentLanguageId in ADDITIONAL_CONFIGURATION_FOR_LANGUAGE) {
    additionalConfiguration =
      ADDITIONAL_CONFIGURATION_FOR_LANGUAGE[documentLanguageId];
  }
  // walk through all the extensions
  for (const ext of vscode.extensions.all) {
    if (ext.packageJSON && ext.packageJSON.contributes &&
      ext.packageJSON.contributes.languages) {
      const packageLangData = ext.packageJSON.contributes.languages.find(
        (langData: any) => (langData.id === documentLanguageId));
      // packageLangData.configuration can be undefined. For example, configuration of the ROS
      // extension is undefined.
      if (packageLangData && packageLangData.configuration) {
        const langConfigFilepath =
          path.join(ext.extensionPath, packageLangData.configuration);
        const configFileContent = fs.readFileSync(langConfigFilepath).toString();
        return mergeLanguageConfiguration(
          json.parse(configFileContent) as ILanguageConfiguration,
          additionalConfiguration);
      }
    }
  }

  // If no language config is found, find the configuration from resources directory because
  // embedded language extension is not available if remote vscode is used.
  const resourceDir = path.join(__dirname, '../resources');
  const languageDirs = fs.readdirSync(resourceDir);
  for (const languageDir of languageDirs) {
    const languageName = path.basename(languageDir);
    if (languageName == documentLanguageId) {
      // Hit
      const langConfigFilepath =
        path.join(resourceDir, languageDir, 'language-configuration.json');
      const configFileContent = fs.readFileSync(langConfigFilepath).toString();
      return mergeLanguageConfiguration(
        json.parse(configFileContent) as ILanguageConfiguration,
        additionalConfiguration);
    }
  }
  return null;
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

function createRegExp(s: string): RegExp | null {
  try {
    return new RegExp(s);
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
