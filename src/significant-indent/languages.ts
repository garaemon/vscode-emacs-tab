import { BundledGrammar } from '../tree-indent/languages';
import { ISignificantIndentRules } from './rules';

const PYTHON_RULES: ISignificantIndentRules = {
  texts: new Set(['string']),
  indentedTexts: new Set(),
  multiLineQuotes: new Set(['"""', '\'\'\'']),
  isQuotedTextIndented: false,
  comments: new Set(['comment']),
  indentTokens: new Set(),
  hasSignificantTabs: false,
  blockOpener: ':',
  hasCodeBehindOpener: false,
  blockLabels: new Set(),
  itemStart: null,
  outerStart: null,
  partOwners: new Map([
    ['else', new Set(['if', 'elif', 'for', 'while', 'except', 'async'])],
    ['elif', new Set(['if', 'elif'])],
    ['except', new Set(['try', 'except'])],
    ['finally', new Set(['try', 'except', 'else'])],
    ['case', new Set(['case'])],
  ]),
  blockEnds: new Set(['return', 'raise', 'break', 'continue', 'pass']),
  lineContinuation: '\\',
};

const YAML_RULES: ISignificantIndentRules = {
  texts: new Set(['anchor', 'block_scalar', 'double_quote_scalar', 'single_quote_scalar']),
  indentedTexts: new Set(['block_scalar']),
  multiLineQuotes: new Set(['"', '\'']),
  isQuotedTextIndented: true,
  comments: new Set(['comment']),
  indentTokens: new Set(),
  hasSignificantTabs: false,
  blockOpener: ':',
  hasCodeBehindOpener: false,
  blockLabels: new Set(['anchor', 'tag']),
  itemStart: /^-(?:\s|$)/,
  outerStart: null,
  partOwners: new Map(),
  blockEnds: new Set(),
  lineContinuation: null,
};

const CONDITIONS: ReadonlySet<string> = new Set(['ifeq', 'ifneq', 'ifdef', 'ifndef', 'else']);

const MAKEFILE_RULES: ISignificantIndentRules = {
  texts: new Set(['raw_text']),
  indentedTexts: new Set(),
  multiLineQuotes: new Set(),
  isQuotedTextIndented: false,
  comments: new Set(['comment']),
  indentTokens: new Set(['\t']),
  hasSignificantTabs: true,
  blockOpener: ':',
  hasCodeBehindOpener: true,
  blockLabels: new Set(),
  itemStart: null,
  // A directive, a variable, or a target.
  outerStart: new RegExp(
    '^(?:(?:ifn?eq|ifn?def|else|endif|endef|-?include|define|export|override)\\b|[\\w.-]+\\s*(?:[+?!]|::?|\\s)=|' +
    '[\\w.$(){}/%*-][^=\\s:"\']*(?:\\s+[^=\\s:"\']+)*\\s*::?(?:\\s|$))'),
  partOwners: new Map([
    ['else', CONDITIONS],
    ['endif', CONDITIONS],
    ['endef', new Set(['define'])],
  ]),
  blockEnds: new Set(),
  lineContinuation: '\\',
};

const MARKDOWN_RULES: ISignificantIndentRules = {
  texts: new Set(['code_fence_content', 'html_block', 'indented_code_block', 'inline']),
  indentedTexts: new Set(['indented_code_block']),
  multiLineQuotes: new Set(['```', '~~~']),
  isQuotedTextIndented: false,
  comments: new Set(),
  indentTokens: new Set(['block_continuation']),
  hasSignificantTabs: true,
  blockOpener: null,
  hasCodeBehindOpener: false,
  blockLabels: new Set(),
  itemStart: /^(?:[-*+]|\d+[.)])(?:\s|$)/,
  outerStart: /^#{1,6}\s/,
  partOwners: new Map(),
  blockEnds: new Set(),
  lineContinuation: null,
};

export interface ISignificantIndentLanguage {
  readonly grammar: BundledGrammar;
  readonly rules: ISignificantIndentRules;
}

/** The rules by the identifier that VS Code gives the language. */
export const SIGNIFICANT_INDENT_LANGUAGES: ReadonlyMap<string, ISignificantIndentLanguage> =
  new Map<string, ISignificantIndentLanguage>([
    ['dockercompose', { grammar: 'yaml', rules: YAML_RULES }],
    ['makefile', { grammar: 'make', rules: MAKEFILE_RULES }],
    ['markdown', { grammar: 'markdown', rules: MARKDOWN_RULES }],
    ['python', { grammar: 'python', rules: PYTHON_RULES }],
    ['yaml', { grammar: 'yaml', rules: YAML_RULES }],
  ]);
