import { BundledGrammar } from '../tree-indent/languages';
import { ISignificantIndentRules } from './rules';

const PYTHON_RULES: ISignificantIndentRules = {
  texts: new Set(['string']),
  indentedTexts: new Set(),
  multiLineQuotes: new Set(['"""', '\'\'\'']),
  isQuotedTextIndented: false,
  comments: new Set(['comment']),
  blockOpener: ':',
  blockLabels: new Set(),
  itemMarker: null,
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
  blockOpener: ':',
  blockLabels: new Set(['anchor', 'tag']),
  itemMarker: '-',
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
    ['python', { grammar: 'python', rules: PYTHON_RULES }],
    ['yaml', { grammar: 'yaml', rules: YAML_RULES }],
  ]);
