'use strict';
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import * as json from 'comment-json';
import { foldMultiLineLiterals, ICommentConfig, IFoldedDocument } from './multi-line-literals';
import { findCandidateLister, findIndentDecider } from './indentDecider';
import { DecideIndents, IndentDecision, PlacedIndent } from './indentDecision';
import { ListIndentCandidates } from './significant-indent/indentCandidates';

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
  comments?: ICommentConfig;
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

// The configuration for a language that has none, such as one whose extension is installed only on the
// remote. Assume that the indent can be a part of the syntax, because nothing is known about it.
const FALLBACK_CONFIGURATION: ILanguageConfiguration = {
  brackets: [['{', '}'], ['[', ']'], ['(', ')']],
  indentationRules: {
    // Such as "@article{foo,". The comma keeps a parenthesis that wraps in plain text from matching.
    increaseIndentPattern: '[{(\\[][^{}()\\[\\]]*,\\s*$',
    decreaseIndentPattern: '^\\s*[})\\]]',
  },
  folding: { offSide: true },
};

const ADDITIONAL_CONFIGURATION_FOR_LANGUAGE: {
  [id: string]: ILanguageConfiguration;
} = {
  python: {
    indentationRules: {
      increaseIndentPattern:
        '^\\s*(?:def|class|for|if|elif|else|while|try|with|finally|except|async).*?:\\s*$',
    },
  },
  // These rules are for the lines of HTML. The syntax tree indents the code. HTML can also be
  // the body of a PHP block, such as "<?php if ($a): ?>".
  // The lookbehind avoids treating generics in PHPDoc, such as array<string>, as a tag.
  php: {
    indentationRules: {
      increaseIndentPattern:
        '(?<![\\w$<])<(?!\\?|(?:area|base|br|col|embed|frame|hr|html|img|input|link|meta|param|source|track|wbr)\\b|[^>]*\\/>)([-_\\.A-Za-z0-9]+)(?=\\s|>)\\b[^>]*>(?!.*<\\/\\1>)|<!--(?!.*-->)|' +
        '<\\?php\\s(?:.*\\{|(?:if|else|elseif|for|foreach|while|switch)\\b.*:)\\s*\\?>\\s*$',
      decreaseIndentPattern: '^\\s*(<\\/(?!html)[-_\\.A-Za-z0-9]+\\b[^>]*>|-->|' +
        '<\\?php\\s+(?:\\}|(?:else|elseif|endif|endfor|endforeach|endwhile|endswitch)\\b))',
    },
  },
};

// The files in resources/ keep the paths that they have in the built-in extensions of VSCode. This
// table lists the languages whose file is not <language id>/language-configuration.json.
const RESOURCE_FILE_FOR_LANGUAGE: ReadonlyMap<string, string> = new Map([
  ['c', 'cpp/language-configuration.json'],
  ['chatagent', 'prompt-basics/language-configuration.json'],
  ['cuda-cpp', 'cpp/language-configuration.json'],
  ['dockercompose', 'yaml/language-configuration.json'],
  ['dockerfile', 'docker/language-configuration.json'],
  ['git-commit', 'git-base/languages/git-commit.language-configuration.json'],
  ['git-rebase', 'git-base/languages/git-rebase.language-configuration.json'],
  ['ignore', 'git-base/languages/ignore.language-configuration.json'],
  ['ini', 'ini/ini.language-configuration.json'],
  ['instructions', 'prompt-basics/language-configuration.json'],
  ['javascript', 'javascript/javascript-language-configuration.json'],
  ['javascriptreact', 'javascript/javascript-language-configuration.json'],
  ['jsonc', 'json/language-configuration.json'],
  ['jsonl', 'json/language-configuration.json'],
  ['latex', 'latex/latex-language-configuration.json'],
  ['makefile', 'make/language-configuration.json'],
  ['markdown', 'markdown-basics/language-configuration.json'],
  ['objective-cpp', 'objective-c/language-configuration.json'],
  ['perl', 'perl/perl.language-configuration.json'],
  ['prompt', 'prompt-basics/language-configuration.json'],
  ['properties', 'ini/properties.language-configuration.json'],
  ['raku', 'perl/perl6.language-configuration.json'],
  ['skill', 'prompt-basics/language-configuration.json'],
  ['snippets', 'json/language-configuration.json'],
  ['tex', 'latex/latex-language-configuration.json'],
  ['typescript', 'typescript-basics/language-configuration.json'],
  ['typescriptreact', 'typescript-basics/language-configuration.json'],
  ['xml', 'xml/xml.language-configuration.json'],
  ['xsl', 'xml/xsl.language-configuration.json'],
]);

let LANGUAGE_CONFIGURATION_CACHE: {
  [id: string]: ILanguageConfiguration
} = {};

// The state just after the last reindent. If the command is called again without any change, it
// means that tab is pressed repeatedly.
interface IReindentState {
  uri: string;
  version: number;
  position: vscode.Position;
}

let lastReindentState: IReindentState | null = null;

const GRAMMAR_DIRECTORY = path.join(__dirname, '../dist');

/**
 * The languages without a grammar in the packages that this extension uses. The grammars of F# and
 * SQL exist, but they would add 16 MB. "jade" and "pug" are the same language, and so are "razor"
 * and "aspnetcorerazor".
 */
const UNSUPPORTED_LANGUAGES: ReadonlySet<string> = new Set([
  'aspnetcorerazor', 'bat', 'coffeescript', 'fsharp', 'jade', 'pug', 'razor', 'shaderlab', 'sql',
  'vb',
]);

async function runReindentCurrentLineCommand(debug: boolean): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showInformationMessage('No editor');
    return;
  }
  const documentLanguageId: string = editor.document.languageId;
  if (UNSUPPORTED_LANGUAGES.has(documentLanguageId)) {
    await (debug ?
      vscode.window.showInformationMessage(`${documentLanguageId} is not supported`) :
      // The key does what it does without this extension.
      vscode.commands.executeCommand('tab'));
    return;
  }

  if (!(documentLanguageId in LANGUAGE_CONFIGURATION_CACHE)) {
    LANGUAGE_CONFIGURATION_CACHE[documentLanguageId] =
      getLanguageConfiguration(documentLanguageId) ?? FALLBACK_CONFIGURATION;
  }

  const langConfig = LANGUAGE_CONFIGURATION_CACHE[documentLanguageId];
  // Wait before reading the editor, because the user can type while the grammar loads.
  const decideIndents = await findIndentDecider(GRAMMAR_DIRECTORY, documentLanguageId);
  const listCandidates = await findCandidateLister(GRAMMAR_DIRECTORY, documentLanguageId);
  if (listCandidates && debug) {
    const [decision] = listCandidates(readLines(editor.document), editor.selection.active.line);
    vscode.window.showInformationMessage(convertIndentDecisionToString(decision));
  } else if (decideIndents && debug) {
    const line = editor.selection.active.line;
    const [decision] = decideIndents(readLines(editor.document), line, line);
    vscode.window.showInformationMessage(convertIndentDecisionToString(decision));
  } else if (decideIndents && editor.selection.isEmpty) {
    await reindentLineWithDecision(editor, decideIndents, langConfig);
  } else if (decideIndents) {
    await replaceIndents(editor, estimateIndentsWithDecisions(editor, decideIndents, langConfig));
  } else if (debug) {
    const [previousLine, currentLine] = getPreviousAndCurrentLine(
      (line) => editor.document.lineAt(line).text, editor.selection.active.line);
    vscode.window.showInformationMessage(
      NAME_FOR_INDENT_ACTION[estimateIndentAction(previousLine, currentLine, langConfig)]);
  } else if (editor.selection.isEmpty) {
    await reindentCurrentLine(editor, langConfig, listCandidates);
  } else {
    await reindentSelection(editor, langConfig, listCandidates);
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

const NAME_FOR_INDENT_ACTION: Readonly<Record<vscode.IndentAction, string>> = {
  [vscode.IndentAction.Indent]: 'Indent',
  [vscode.IndentAction.IndentOutdent]: 'IndentOutdent',
  [vscode.IndentAction.Outdent]: 'Outdent',
  [vscode.IndentAction.None]: 'Keep',
};

function convertIndentDecisionToString(decision: IndentDecision): string {
  switch (decision.kind) {
    case 'keep':
      return 'Keep the indent in the string';
    case 'unknown':
      return 'Use the rules for the lines around the code';
    case 'follow':
      return `Follow line ${decision.line + 1}`;
    case 'indent': {
      const base = decision.baseLine === null ? 'the first column' : `line ${decision.baseLine + 1}`;
      const column = decision.columns === 0 ? '' : ` and ${decision.columns} column`;
      return `${decision.levels} level${column} from ${base}`;
    }
    default: {
      const unreachable: never = decision;
      throw new Error(`Unknown decision: ${JSON.stringify(unreachable)}`);
    }
  }
}

/**
 * Return the text of a line. While several lines are reindented, the text of the lines that are
 * already processed differs from the document.
 */
type LineReader = (line: number) => string;

/**
 * @return {string[]} pair of the valid previous line and the line
 */
function getPreviousAndCurrentLine(readLine: LineReader, line: number): string[] {
  // Lookup valid previous line because the line consisted of white spaces gives
  // no effect on indentation.
  const previousLine = getValidPreviousLineNumber(readLine, line);
  return [previousLine === null ? '' : readLine(previousLine), readLine(line)];
}

/**
 * Create a pattern which matches if either of the patterns matches.
 */
function mergePattern(a?: RegExpConfig, b?: RegExpConfig): RegExpConfig | undefined {
  if (!a || !b) {
    return a || b;
  }
  const source = (config: RegExpConfig) => typeof config === 'string' ? config : config.pattern;
  // Put b first in order not to change the group number referred from b.
  return {
    pattern: `(?:${source(b)})|(?:${source(a)})`,
    flags: typeof a === 'string' ? undefined : a.flags
  };
}

function mergeLanguageConfiguration(
  a: ILanguageConfiguration,
  b: ILanguageConfiguration): ILanguageConfiguration {
  const mergedConfiguration: ILanguageConfiguration = {
    indentationRules: a.indentationRules || b.indentationRules,
    brackets: (a.brackets || []).concat(b.brackets || []),
    onEnterRules: (a.onEnterRules || []).concat(b.onEnterRules || []),
    folding: a.folding || b.folding,
    comments: a.comments || b.comments,
  };
  if (a.indentationRules && b.indentationRules) {
    mergedConfiguration.indentationRules = {
      ...a.indentationRules,
      increaseIndentPattern: mergePattern(
        a.indentationRules.increaseIndentPattern, b.indentationRules.increaseIndentPattern),
      decreaseIndentPattern: mergePattern(
        a.indentationRules.decreaseIndentPattern, b.indentationRules.decreaseIndentPattern),
    };
  }
  return mergedConfiguration;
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
/**
 * Find the configuration in the installed extensions, or in resources/.
 */
export function getLanguageConfiguration(id: string): ILanguageConfiguration | null {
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
    __dirname, '../resources',
    RESOURCE_FILE_FOR_LANGUAGE.get(id) ?? path.join(id, 'language-configuration.json'));
  return fs.existsSync(filepath) ? readLanguageConfiguration(id, filepath) : null;
}

function listBracelessControlPatterns(languageConfiguration: ILanguageConfiguration): RegExp[] {
  return (languageConfiguration.onEnterRules || []).flatMap((rule) => {
    if (!rule.previousLineText || rule.action?.indent !== 'outdent') {
      return [];
    }
    return createRegExp(rule.previousLineText) ?? [];
  });
}

/**
 * @return {boolean} true if the line is a control statement without braces, such as "if (foo)",
 *   which affects only the next statement.
 */
function isBracelessControlLine(
  line: string, languageConfiguration: ILanguageConfiguration): boolean {
  const patterns = listBracelessControlPatterns(languageConfiguration);
  if (!patterns.some((pattern) => pattern.test(line))) {
    return false;
  }
  // The patterns also match "if (foo) bar()", where the first parenthesis is closed in the middle.
  const text = line.trim();
  let depth = 0;
  for (let i = text.indexOf('('); i >= 0 && i < text.length; ++i) {
    if (text[i] === '(') {
      ++depth;
    } else if (text[i] === ')' && --depth === 0) {
      return i === text.length - 1;
    }
  }
  return true;
}

function estimateIndentAction(
  validPreviousLine: string, currentLine: string,
  languageConfiguration: ILanguageConfiguration): vscode.IndentAction {
  const bracketsArray = languageConfiguration.brackets;
  const currentLineWithoutLeadingWhiteSpaces = currentLine.replace(/^\s*/, '');
  // 0 control statement without braces
  if (isBracelessControlLine(validPreviousLine, languageConfiguration)) {
    return currentLineWithoutLeadingWhiteSpaces.startsWith('{') ?
      vscode.IndentAction.None : vscode.IndentAction.Indent;
  }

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
  editor: vscode.TextEditor, readLine: LineReader, line: number,
  languageConfiguration: ILanguageConfiguration): string {
  const tabSize = getTabSize(editor);
  const previousLine = getValidPreviousLineNumber(readLine, line);
  if (previousLine === null) {
    return '';
  }
  const [previousText, currentText] = getPreviousAndCurrentLine(readLine, line);
  const currentIndent = getIndent(currentText);
  if (currentText.trimStart().startsWith('*')) {
    if (isBlockCommentStart(previousText)) {
      return getIndent(previousText) + ' ';
    } else if (previousText.trimStart().startsWith('*')) {
      return getIndent(previousText);
    }
  }
  const baseIndent = getIndent(
    readLine(findBaseLineNumber(readLine, previousLine, currentText, languageConfiguration)));
  const baseLevel = countIndent(baseIndent, tabSize);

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

function isBlockCommentStart(text: string): boolean {
  return /^\s*\/\*(?!.*\*\/)/.test(text);
}

/**
 * Find the line whose indent is the base of the line after previousLine. If previousLine ends the
 * body of control statements without braces, it is the line of the outermost control statement, or
 * the "if" that currentText belongs to if currentText starts with "else".
 */
function findBaseLineNumber(
  readLine: LineReader, previousLine: number, currentText: string,
  languageConfiguration: ILanguageConfiguration): number {
  const previousText = readLine(previousLine).trim();
  const isStatementEnd =
    !/^(?:\{|\/\/|\/\*|\*)|[-+*/%&|^=<>?:,.\\([{]$/.test(previousText);
  const openingLine = findOpeningLineNumber(readLine, previousLine);
  if (!isStatementEnd || isBracelessControlLine(previousText, languageConfiguration)) {
    return openingLine;
  }
  const isElse = /^\s*else\b/.test(currentText);
  let statementLine = findIfLineNumber(readLine, openingLine);
  for (;;) {
    const controlLine = getValidPreviousLineNumber(readLine, statementLine);
    if (controlLine === null ||
      !isBracelessControlLine(readLine(controlLine), languageConfiguration)) {
      return statementLine;
    }
    if (isElse && /^\s*(?:else\s+)?if\b/.test(readLine(controlLine))) {
      return controlLine;
    }
    statementLine = findIfLineNumber(readLine, controlLine);
  }
}

/**
 * Find the first line of the "if" statement that the line continues with "else". Return the line
 * itself if it does not start with "else".
 */
function findIfLineNumber(readLine: LineReader, line: number): number {
  if (!/^\s*(?:\}\s*)?else\b/.test(readLine(line))) {
    return line;
  }
  const indent = getIndent(readLine(line));
  for (let ifLine = line - 1; ifLine >= 0; --ifLine) {
    if (getIndent(readLine(ifLine)) === indent && /^\s*if\b/.test(readLine(ifLine))) {
      return ifLine;
    }
  }
  return line;
}

/**
 * Find the line that opened the block comment or the bracket that previousLine closes. Return
 * previousLine if it closes nothing.
 */
function findOpeningLineNumber(readLine: LineReader, previousLine: number): number {
  if (/^\s*\*(?:.*\*)?\/\s*$/.test(readLine(previousLine))) {
    let commentLine = previousLine - 1;
    while (commentLine >= 0 && !isBlockCommentStart(readLine(commentLine))) {
      --commentLine;
    }
    return commentLine >= 0 ? commentLine : previousLine;
  }

  let unmatchedCount = countUnmatchedBrackets(readLine(previousLine)).closing;
  for (let line = previousLine - 1; line >= 0 && unmatchedCount > 0; --line) {
    const { closing, opening } = countUnmatchedBrackets(readLine(line));
    if (opening >= unmatchedCount) {
      return line;
    }
    unmatchedCount += closing - opening;
  }
  return previousLine;
}

interface IUnmatchedBrackets {
  readonly closing: number;
  readonly opening: number;
}

function countUnmatchedBrackets(text: string): IUnmatchedBrackets {
  // Brackets in strings and comments do not affect the structure.
  const code = text.replace(/^\s*[#*].*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*$/g, '');
  let closing = 0;
  let opening = 0;
  for (const character of code) {
    if ('([{'.includes(character)) {
      ++opening;
    } else if (')]}'.includes(character)) {
      if (opening > 0) {
        --opening;
      } else {
        ++closing;
      }
    }
  }
  return { closing, opening };
}

/**
 * List the indents which the line can have in the languages whose blocks are represented by
 * indentation. The deepest one comes first.
 */
function listIndentCandidates(
  readLine: LineReader, line: number, deepestIndent: string, tabSize: number): string[] {
  const candidates = [deepestIndent];
  let level = countIndent(deepestIndent, tabSize);
  let previousLine = getValidPreviousLineNumber(readLine, line);
  while (previousLine !== null && level > 0) {
    const indent = getIndent(readLine(previousLine));
    if (countIndent(indent, tabSize) < level) {
      candidates.push(indent);
      level = countIndent(indent, tabSize);
    }
    previousLine = getValidPreviousLineNumber(readLine, previousLine);
  }
  return candidates;
}

function readLines(document: vscode.TextDocument): string[] {
  return Array.from({ length: document.lineCount }, (_, line) => document.lineAt(line).text);
}

function foldLiterals(
  document: vscode.TextDocument, languageConfiguration: ILanguageConfiguration): IFoldedDocument {
  const lines = readLines(document);
  if (isIndentSignificant(document.languageId, languageConfiguration)) {
    return { codeLines: lines, literalLines: new Map() };
  }
  return foldMultiLineLiterals(lines, document.languageId, languageConfiguration.comments ?? {});
}

/**
 * Reindent current line and move the cursor to the first character if the cursor is in the leading
 * white spaces.
 */
async function reindentCurrentLine(
  editor: vscode.TextEditor, languageConfiguration: ILanguageConfiguration,
  listCandidates: ListIndentCandidates | null): Promise<void> {
  const document = editor.document;
  const position = editor.selection.active;
  const currentIndent = getIndent(document.lineAt(position.line).text);

  const isRepeated = lastReindentState !== null &&
    lastReindentState.uri === document.uri.toString() &&
    lastReindentState.version === document.version &&
    lastReindentState.position.isEqual(position);
  // The correct indent is ambiguous in some languages, so go through the candidates like Emacs.
  const candidates = estimateIndentCandidates(
    editor, position.line, languageConfiguration, listCandidates)
    .slice(0, isRepeated ? undefined : 1);
  const nextIndent = candidates[(candidates.indexOf(currentIndent) + 1) % candidates.length];
  const nextPosition = await applyIndentAtCursor(editor, nextIndent);
  if (nextPosition === null) {
    return;
  }
  lastReindentState = {
    uri: document.uri.toString(),
    version: document.version,
    position: nextPosition
  };
}

/** List the indents that the line can have. The most likely one comes first. */
function estimateIndentCandidates(
  editor: vscode.TextEditor, line: number, languageConfiguration: ILanguageConfiguration,
  listCandidates: ListIndentCandidates | null): string[] {
  const { document } = editor;
  const getLineIndent = (baseLine: number) => getIndent(document.lineAt(baseLine).text);
  if (listCandidates) {
    return listCandidates(readLines(document), line).map((decision) =>
      convertDecisionToIndent(editor, decision, getLineIndent, getLineIndent(line)));
  }
  const { codeLines, literalLines } = foldLiterals(document, languageConfiguration);
  const readLine = literalLines.has(line) ?
    (codeLine: number) => document.lineAt(codeLine).text :
    (codeLine: number) => codeLines[codeLine];
  const deepestIndent = estimateIndent(editor, readLine, line, languageConfiguration);
  return languageConfiguration.folding?.offSide ?
    listIndentCandidates(readLine, line, deepestIndent, getTabSize(editor)) : [deepestIndent];
}

/**
 * Change the indent of the line of the cursor. Move the cursor to the first character if it is in
 * the indent. Return the position of the cursor, or null if the document cannot be edited.
 */
async function applyIndentAtCursor(
  editor: vscode.TextEditor, nextIndent: string): Promise<vscode.Position | null> {
  const position = editor.selection.active;
  const currentIndent = getIndent(editor.document.lineAt(position.line).text);
  if (nextIndent !== currentIndent) {
    const succeeded = await editor.edit((edit) => edit.replace(
      new vscode.Range(position.line, 0, position.line, currentIndent.length), nextIndent));
    if (!succeeded) {
      return null;
    }
  }
  const nextPosition = new vscode.Position(
    position.line,
    nextIndent.length + Math.max(position.character - currentIndent.length, 0));
  editor.selection = new vscode.Selection(nextPosition, nextPosition);
  return nextPosition;
}

async function reindentLineWithDecision(
  editor: vscode.TextEditor, decideIndents: DecideIndents,
  languageConfiguration: ILanguageConfiguration): Promise<void> {
  const { line } = editor.selection.active;
  const lines = readLines(editor.document);
  const [decision] = decideIndents(lines, line, line);
  if (decision.kind === 'unknown') {
    await reindentCurrentLine(editor, languageConfiguration, null);
    return;
  }
  const getLineIndent = (baseLine: number) => getIndent(lines[baseLine]);
  await applyIndentAtCursor(editor, decision.kind === 'indent' ?
    convertDecisionToIndent(editor, decision, getLineIndent, getLineIndent(line)) :
    getLineIndent(line));
}

/**
 * Estimate the indents of the selected lines. A line uses the new indents of the lines above.
 */
function estimateIndentsWithDecisions(
  editor: vscode.TextEditor, decideIndents: DecideIndents,
  languageConfiguration: ILanguageConfiguration): Map<number, string> {
  const nextIndents = new Map<number, string>();
  const selectedLines = listSelectedLines(editor);
  if (selectedLines.length === 0) {
    return nextIndents;
  }
  const [firstLine] = selectedLines;
  const lines = readLines(editor.document);
  const decisions = decideIndents(lines, firstLine, selectedLines[selectedLines.length - 1]);
  const getNextIndent = (line: number) => nextIndents.get(line) ?? getIndent(lines[line]);
  const tabSize = getTabSize(editor);
  const readLine = createReindentedLineReader(
    foldLiterals(editor.document, languageConfiguration).codeLines, nextIndents);
  for (const line of selectedLines) {
    const decision = decisions[line - firstLine];
    if (decision.kind === 'indent') {
      nextIndents.set(line, convertDecisionToIndent(
        editor, decision, getNextIndent, getIndent(lines[line])));
    } else if (decision.kind === 'follow') {
      const levelDifference = countIndent(getNextIndent(decision.line), tabSize) -
        countIndent(getIndent(lines[decision.line]), tabSize);
      nextIndents.set(line, shiftIndent(editor, getIndent(lines[line]), levelDifference));
    } else if (decision.kind === 'unknown') {
      nextIndents.set(line, estimateIndent(editor, readLine, line, languageConfiguration));
    }
  }
  return nextIndents;
}

function convertDecisionToIndent(
  editor: vscode.TextEditor,
  { baseLine, levels, columns }: PlacedIndent,
  getLineIndent: (line: number) => string, currentIndent: string): string {
  const baseIndent = baseLine === null ? '' : getLineIndent(baseLine);
  const indent = baseIndent + ' '.repeat(columns);
  const level = countIndent(indent, getTabSize(editor)) + levels;
  if (level === countIndent(currentIndent, getTabSize(editor))) {
    // Keep a mix of tabs and spaces that has the right width.
    return currentIndent;
  }
  return levels === 0 ? indent : convertIndentLevelToString(level, editor);
}

/**
 * @return {boolean} true if the indent is a part of the syntax, so that it cannot be estimated from
 *   the other parts of the code.
 */
function isIndentSignificant(
  languageId: string, languageConfiguration: ILanguageConfiguration): boolean {
  return languageConfiguration.folding?.offSide === true || languageId === 'makefile';
}

/**
 * Reindent the lines in the selection one by one. If the indent is a part of the syntax, reindent
 * only the first line and move the other lines by the same amount.
 */
async function reindentSelection(
  editor: vscode.TextEditor, languageConfiguration: ILanguageConfiguration,
  listCandidates: ListIndentCandidates | null): Promise<void> {
  const document = editor.document;
  const lines = listSelectedLines(editor);
  await replaceIndents(editor, isIndentSignificant(document.languageId, languageConfiguration) ?
    shiftLines(editor, lines, languageConfiguration, listCandidates) :
    estimateIndentOfLines(editor, lines, languageConfiguration));
}

async function replaceIndents(
  editor: vscode.TextEditor, nextIndents: ReadonlyMap<number, string>): Promise<void> {
  const { document } = editor;
  await editor.edit((edit) => {
    for (const [line, nextIndent] of nextIndents) {
      const indent = getIndent(document.lineAt(line).text);
      if (indent !== nextIndent) {
        edit.replace(new vscode.Range(line, 0, line, indent.length), nextIndent);
      }
    }
  });
}

/**
 * @return {number[]} line numbers in the selection except blank lines.
 */
function listSelectedLines(editor: vscode.TextEditor): number[] {
  const { start, end } = editor.selection;
  // The last line is not selected visually if the selection ends at its first column.
  const lastLine = end.character === 0 ? end.line - 1 : end.line;
  const lines: number[] = [];
  for (let line = start.line; line <= lastLine; ++line) {
    if (!editor.document.lineAt(line).isEmptyOrWhitespace) {
      lines.push(line);
    }
  }
  return lines;
}

/**
 * Estimate the indents of the lines. Lines inside a string are left out, because their indent is a
 * part of the string. Lines inside a comment move by the same amount as the line that opens it.
 */
function estimateIndentOfLines(
  editor: vscode.TextEditor, lines: readonly number[],
  languageConfiguration: ILanguageConfiguration): Map<number, string> {
  const { codeLines, literalLines } = foldLiterals(editor.document, languageConfiguration);
  const nextIndents = new Map<number, string>();
  const readLine = createReindentedLineReader(codeLines, nextIndents);
  for (const line of lines) {
    const literal = literalLines.get(line);
    if (!literal) {
      nextIndents.set(line, estimateIndent(editor, readLine, line, languageConfiguration));
    } else if (literal.kind === 'comment') {
      const { openingLine } = literal;
      const openingIndent = getIndent(editor.document.lineAt(openingLine).text);
      const nextIndent = nextIndents.get(openingLine) ?? openingIndent;
      const levelDifference = countIndent(nextIndent, getTabSize(editor)) -
        countIndent(openingIndent, getTabSize(editor));
      nextIndents.set(line, shiftIndent(
        editor, getIndent(editor.document.lineAt(line).text), levelDifference));
    }
  }
  return nextIndents;
}

/** Create a reader that returns each line with its new indent, once the map has one. */
function createReindentedLineReader(
  lines: readonly string[], nextIndents: ReadonlyMap<number, string>): LineReader {
  return (line) => {
    const nextIndent = nextIndents.get(line);
    return nextIndent === undefined ? lines[line] : nextIndent + lines[line].trimStart();
  };
}

function shiftIndent(editor: vscode.TextEditor, indent: string, levelDifference: number): string {
  return levelDifference === 0 ? indent : convertIndentLevelToString(
    Math.max(countIndent(indent, getTabSize(editor)) + levelDifference, 0), editor);
}

function shiftLines(
  editor: vscode.TextEditor, lines: readonly number[],
  languageConfiguration: ILanguageConfiguration,
  listCandidates: ListIndentCandidates | null): Map<number, string> {
  if (lines.length === 0) {
    return new Map();
  }
  const readLine = (line: number) => editor.document.lineAt(line).text;
  const getLevel = (indent: string) => countIndent(indent, getTabSize(editor));
  const firstLine = lines[0];
  const [nextIndent] =
    estimateIndentCandidates(editor, firstLine, languageConfiguration, listCandidates);
  const levelDifference = getLevel(nextIndent) - getLevel(getIndent(readLine(firstLine)));
  return new Map(lines.map((line) =>
    [line, shiftIndent(editor, getIndent(readLine(line)), levelDifference)]));
}

function getValidPreviousLineNumber(readLine: LineReader, line: number): number | null {
  for (let previousLine = line - 1; previousLine >= 0; --previousLine) {
    if (readLine(previousLine).trim() !== '') {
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
