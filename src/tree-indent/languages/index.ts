import { IIndentRules } from '../indentRules';
import { JAVASCRIPT_RULES } from './javascript';

/** The grammars that scripts/copyGrammars.js copies to dist/. */
export type BundledGrammar = 'javascript' | 'tsx' | 'typescript';

export interface ILanguageRules {
  readonly grammar: BundledGrammar;
  readonly rules: IIndentRules;
}

/** The rules by the identifier that VS Code gives the language. */
export const RULES_FOR_LANGUAGE: ReadonlyMap<string, ILanguageRules> = new Map([
  ['javascript', { grammar: 'javascript', rules: JAVASCRIPT_RULES }],
  ['javascriptreact', { grammar: 'javascript', rules: JAVASCRIPT_RULES }],
  ['typescript', { grammar: 'typescript', rules: JAVASCRIPT_RULES }],
  ['typescriptreact', { grammar: 'tsx', rules: JAVASCRIPT_RULES }],
]);
