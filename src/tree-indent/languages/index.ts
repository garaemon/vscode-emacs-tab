import { IIndentRules } from '../indentRules';
import { CPP_RULES } from './cpp';
import { CSHARP_RULES } from './csharp';
import { GO_RULES } from './go';
import { JAVA_RULES } from './java';
import { JAVASCRIPT_RULES } from './javascript';
import { PHP_RULES } from './php';
import { RUST_RULES } from './rust';
import { SHELL_RULES } from './shell';

/** The grammars that scripts/copyGrammars.js copies to dist/. */
export type BundledGrammar = 
  | 'bash' | 'c-sharp' | 'cpp' | 'go' | 'java' | 'javascript' | 'php' | 'rust' | 'tsx'
  | 'typescript';

export interface ILanguageRules {
  readonly grammar: BundledGrammar;
  readonly rules: IIndentRules;
}

/** The rules by the identifier that VS Code gives the language. */
export const RULES_FOR_LANGUAGE: ReadonlyMap<string, ILanguageRules> = new Map<string, ILanguageRules>([
  ['c', { grammar: 'cpp', rules: CPP_RULES }],
  ['cpp', { grammar: 'cpp', rules: CPP_RULES }],
  ['csharp', { grammar: 'c-sharp', rules: CSHARP_RULES }],
  ['cuda-cpp', { grammar: 'cpp', rules: CPP_RULES }],
  ['go', { grammar: 'go', rules: GO_RULES }],
  ['hlsl', { grammar: 'cpp', rules: CPP_RULES }],
  ['java', { grammar: 'java', rules: JAVA_RULES }],
  ['javascript', { grammar: 'javascript', rules: JAVASCRIPT_RULES }],
  ['javascriptreact', { grammar: 'javascript', rules: JAVASCRIPT_RULES }],
  ['php', { grammar: 'php', rules: PHP_RULES }],
  ['rust', { grammar: 'rust', rules: RUST_RULES }],
  ['shellscript', { grammar: 'bash', rules: SHELL_RULES }],
  ['typescript', { grammar: 'typescript', rules: JAVASCRIPT_RULES }],
  ['typescriptreact', { grammar: 'tsx', rules: JAVASCRIPT_RULES }],
]);
