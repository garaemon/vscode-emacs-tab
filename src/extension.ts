'use strict';
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import * as json from 'comment-json';
import {
  foldMultiLineLiterals, foldPreprocessorDirectives, ICommentConfig, IFoldedDocument,
  isPreprocessorDirective,
} from './multi-line-literals';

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
  /** The first and the last line of a clause of "case". VSCode has no such rule. */
  caseClause?: { start: string; end: string };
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

// Such as "-h | --help)". A function definition and a subshell have an opening parenthesis.
const SHELL_CASE_PATTERN = '^\\s*\\(?[^\\s()#][^()]*\\)';

// The same rule as the one of C++ in VSCode. Some languages do not have it.
const BRACELESS_CONTROL_CONFIGURATION: ILanguageConfiguration = {
  onEnterRules: [{
    previousLineText: '^\\s*(((else ?)?if|for(each)?|while)\\s*\\(.*\\)\\s*|else\\s*)$',
    action: { indent: 'outdent' },
  }],
};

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
  ...Object.fromEntries(
    ['csharp', 'dart', 'java', 'objective-c', 'objective-cpp'].map(
      (id) => [id, BRACELESS_CONTROL_CONFIGURATION])),
  groovy: {
    ...BRACELESS_CONTROL_CONFIGURATION,
    indentationRules: createClosureRule('->'),
  },
  swift: { indentationRules: createClosureRule('\\bin') },
  // PHP files usually contain HTML too, but the rules of PHP only cover PHP itself. HTML can also be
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
  shellscript: {
    indentationRules: {
      increaseIndentPattern:
        `^(?!\\s*#)(?:.*;|)\\s*(?:then|do|else)\\s*(?:#.*)?$|^\\s*case\\s.*\\sin\\s*$|${SHELL_CASE_PATTERN}\\s*$`,
      decreaseIndentPattern: '^\\s*(?:fi|done|esac|else|elif)\\b',
    },
    caseClause: { start: SHELL_CASE_PATTERN, end: ';[;&]&?\\s*$' },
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
  ['jade', 'pug/language-configuration.json'],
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

async function runReindentCurrentLineCommand(debug: boolean): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showInformationMessage('No editor');
    return;
  }
  const documentLanguageId: string = editor.document.languageId;

  if (!(documentLanguageId in LANGUAGE_CONFIGURATION_CACHE)) {
    LANGUAGE_CONFIGURATION_CACHE[documentLanguageId] =
      getLanguageConfiguration(documentLanguageId) ?? FALLBACK_CONFIGURATION;
  }

  const langConfig = LANGUAGE_CONFIGURATION_CACHE[documentLanguageId];
  if (debug) {
    const [previousLine, currentLine] = getPreviousAndCurrentLine(
      (line) => editor.document.lineAt(line).text, editor.selection.active.line);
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
 * Create a rule for the languages whose closures have the parameters after the bracket, such as
 * "{ a in" in Swift. VSCode has no indentation rules for them, so the rule covers brackets too.
 */
function createClosureRule(parameterEnd: string): IIndentationRuleConfig {
  return {
    increaseIndentPattern: `[{([]\\s*$|\\{[^{}]*${parameterEnd}\\s*$`,
    decreaseIndentPattern: '^\\s*[})\\]]',
  };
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
    caseClause: a.caseClause || b.caseClause,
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
  const caseClauseLine = findCaseClauseLineNumber(readLine, previousLine, languageConfiguration);
  if (caseClauseLine !== null) {
    return caseClauseLine;
  }
  const previousText = readLine(previousLine).trim();
  const isStatementEnd =
    !/^(?:\{|\/\/|\/\*|\*)|[-+*/%&|^=<>?:,.\\([{]$/.test(previousText);
  // The parenthesis in a pattern of "case" closes nothing.
  const casePattern = createRegExp(languageConfiguration.caseClause?.start ?? '(?!)');
  const openingLine = findOpeningLineNumber(
    (line) => casePattern ? readLine(line).replace(casePattern, '') : readLine(line), previousLine);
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
 * Find the first line of the clause of "case" that the line ends. Return null if it does not end a
 * clause.
 */
function findCaseClauseLineNumber(
  readLine: LineReader, line: number, { caseClause }: ILanguageConfiguration): number | null {
  if (!caseClause || !createRegExp(caseClause.end)?.test(readLine(line))) {
    return null;
  }
  const start = createRegExp(caseClause.start);
  if (start?.test(readLine(line))) {
    return line;
  }
  const endIndent = getIndent(readLine(line));
  for (let startLine = line - 1; startLine >= 0; --startLine) {
    const text = readLine(startLine);
    // The clauses of a nested "case" are not shallower than the end of the outer clause.
    if (start?.test(text) && getIndent(text).length < endIndent.length) {
      return startLine;
    }
  }
  return null;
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

const LANGUAGES_WITH_PREPROCESSOR: readonly string[] =
  ['c', 'cpp', 'cuda-cpp', 'objective-c', 'objective-cpp'];

function foldLiterals(
  document: vscode.TextDocument, languageConfiguration: ILanguageConfiguration): IFoldedDocument {
  const lines = Array.from(
    { length: document.lineCount }, (_, line) => document.lineAt(line).text);
  if (isIndentSignificant(document.languageId, languageConfiguration)) {
    return { codeLines: lines, literalLines: new Map() };
  }
  const foldedDocument =
    foldMultiLineLiterals(lines, document.languageId, languageConfiguration.comments ?? {});
  return LANGUAGES_WITH_PREPROCESSOR.includes(document.languageId) ?
    foldPreprocessorDirectives(foldedDocument) : foldedDocument;
}

/**
 * @return {boolean} true if the line is a preprocessor directive, which starts at the first column.
 */
function isDirectiveLine(
  document: vscode.TextDocument, line: number, { literalLines }: IFoldedDocument): boolean {
  return LANGUAGES_WITH_PREPROCESSOR.includes(document.languageId) && !literalLines.has(line) &&
    isPreprocessorDirective(document.lineAt(line).text);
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

  const foldedDocument = foldLiterals(document, languageConfiguration);
  const { codeLines, literalLines } = foldedDocument;
  const readLine = literalLines.has(position.line) ?
    (line: number) => document.lineAt(line).text : (line: number) => codeLines[line];
  const isRepeated = lastReindentState !== null &&
    lastReindentState.uri === document.uri.toString() &&
    lastReindentState.version === document.version &&
    lastReindentState.position.isEqual(position);
  const deepestIndent = isDirectiveLine(document, position.line, foldedDocument) ?
    '' : estimateIndent(editor, readLine, position.line, languageConfiguration);
  // The correct indent is ambiguous in these languages, so go through the candidates like Emacs.
  const candidates = isRepeated && languageConfiguration.folding?.offSide ?
    listIndentCandidates(readLine, position.line, deepestIndent, getTabSize(editor)) :
    [deepestIndent];
  const nextIndent = candidates[(candidates.indexOf(currentIndent) + 1) % candidates.length];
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
  lastReindentState = {
    uri: document.uri.toString(),
    version: document.version,
    position: nextPosition
  };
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
  editor: vscode.TextEditor, languageConfiguration: ILanguageConfiguration): Promise<void> {
  const document = editor.document;
  const lines = listSelectedLines(editor);
  const nextIndents = isIndentSignificant(document.languageId, languageConfiguration) ?
    shiftLines(editor, lines, languageConfiguration) :
    estimateIndentOfLines(editor, lines, languageConfiguration);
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
  const foldedDocument = foldLiterals(editor.document, languageConfiguration);
  const { codeLines, literalLines } = foldedDocument;
  const nextIndents = new Map<number, string>();
  const readLine = (line: number) => {
    const nextIndent = nextIndents.get(line);
    return nextIndent === undefined ? codeLines[line] : nextIndent + codeLines[line].trimStart();
  };
  for (const line of lines) {
    const literal = literalLines.get(line);
    if (isDirectiveLine(editor.document, line, foldedDocument)) {
      nextIndents.set(line, '');
    } else if (!literal) {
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

function shiftIndent(editor: vscode.TextEditor, indent: string, levelDifference: number): string {
  return levelDifference === 0 ? indent : convertIndentLevelToString(
    Math.max(countIndent(indent, getTabSize(editor)) + levelDifference, 0), editor);
}

function shiftLines(
  editor: vscode.TextEditor, lines: readonly number[],
  languageConfiguration: ILanguageConfiguration): Map<number, string> {
  if (lines.length === 0) {
    return new Map();
  }
  const readLine = (line: number) => editor.document.lineAt(line).text;
  const getLevel = (indent: string) => countIndent(indent, getTabSize(editor));
  const firstLine = lines[0];
  const levelDifference =
    getLevel(estimateIndent(editor, readLine, firstLine, languageConfiguration)) -
    getLevel(getIndent(readLine(firstLine)));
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
