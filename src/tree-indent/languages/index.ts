import { IIndentRules } from '../indentRules';
import { CLOJURE_RULES } from './clojure';
import { CPP_RULES } from './cpp';
import { CSHARP_RULES } from './csharp';
import { CSS_RULES } from './css';
import { DART_RULES } from './dart';
import { DOCKERFILE_RULES } from './dockerfile';
import { GO_RULES } from './go';
import { GROOVY_RULES } from './groovy';
import { HANDLEBARS_RULES } from './handlebars';
import { HTML_RULES } from './html';
import { JAVA_RULES } from './java';
import { JAVASCRIPT_RULES } from './javascript';
import { JSON_RULES } from './json';
import { JULIA_RULES } from './julia';
import { LUA_RULES } from './lua';
import { OBJECTIVE_C_RULES } from './objectiveC';
import { PERL_RULES } from './perl';
import { PHP_RULES } from './php';
import { POWERSHELL_RULES } from './powershell';
import { R_RULES } from './r';
import { RUBY_RULES } from './ruby';
import { RUST_RULES } from './rust';
import { SHELL_RULES } from './shell';
import { SWIFT_RULES } from './swift';
import { XML_RULES } from './xml';

/** The grammars that scripts/copyGrammars.js copies to dist/. */
export type BundledGrammar =
  | 'bash' | 'c-sharp' | 'clojure' | 'cpp' | 'dart' | 'dockerfile' | 'glimmer' | 'go' | 'groovy'
  | 'html' | 'java' | 'javascript' | 'json' | 'julia' | 'lua' | 'make' | 'markdown'
  | 'objc' | 'perl' | 'php' | 'powershell' | 'python' | 'r' | 'ruby' | 'rust' | 'scss'
  | 'swift' | 'tsx' | 'typescript' | 'xml' | 'yaml';

export interface ILanguageRules {
  readonly grammar: BundledGrammar;
  readonly rules: IIndentRules;
}

/** The rules by the identifier that VS Code gives the language. */
export const RULES_FOR_LANGUAGE: ReadonlyMap<string, ILanguageRules> = new Map<string, ILanguageRules>([
  ['c', { grammar: 'cpp', rules: CPP_RULES }],
  ['clojure', { grammar: 'clojure', rules: CLOJURE_RULES }],
  ['cpp', { grammar: 'cpp', rules: CPP_RULES }],
  ['csharp', { grammar: 'c-sharp', rules: CSHARP_RULES }],
  ['css', { grammar: 'scss', rules: CSS_RULES }],
  ['cuda-cpp', { grammar: 'cpp', rules: CPP_RULES }],
  ['dart', { grammar: 'dart', rules: DART_RULES }],
  ['dockerfile', { grammar: 'dockerfile', rules: DOCKERFILE_RULES }],
  ['go', { grammar: 'go', rules: GO_RULES }],
  ['groovy', { grammar: 'groovy', rules: GROOVY_RULES }],
  ['hlsl', { grammar: 'cpp', rules: CPP_RULES }],
  ['handlebars', { grammar: 'glimmer', rules: HANDLEBARS_RULES }],
  ['html', { grammar: 'html', rules: HTML_RULES }],
  ['java', { grammar: 'java', rules: JAVA_RULES }],
  ['javascript', { grammar: 'javascript', rules: JAVASCRIPT_RULES }],
  ['javascriptreact', { grammar: 'javascript', rules: JAVASCRIPT_RULES }],
  ['json', { grammar: 'json', rules: JSON_RULES }],
  ['jsonc', { grammar: 'json', rules: JSON_RULES }],
  ['jsonl', { grammar: 'json', rules: JSON_RULES }],
  ['julia', { grammar: 'julia', rules: JULIA_RULES }],
  ['less', { grammar: 'scss', rules: CSS_RULES }],
  ['lua', { grammar: 'lua', rules: LUA_RULES }],
  ['objective-c', { grammar: 'objc', rules: OBJECTIVE_C_RULES }],
  ['objective-cpp', { grammar: 'objc', rules: OBJECTIVE_C_RULES }],
  ['perl', { grammar: 'perl', rules: PERL_RULES }],
  ['php', { grammar: 'php', rules: PHP_RULES }],
  ['powershell', { grammar: 'powershell', rules: POWERSHELL_RULES }],
  ['r', { grammar: 'r', rules: R_RULES }],
  ['ruby', { grammar: 'ruby', rules: RUBY_RULES }],
  ['rust', { grammar: 'rust', rules: RUST_RULES }],
  ['scss', { grammar: 'scss', rules: CSS_RULES }],
  ['shellscript', { grammar: 'bash', rules: SHELL_RULES }],
  ['snippets', { grammar: 'json', rules: JSON_RULES }],
  ['swift', { grammar: 'swift', rules: SWIFT_RULES }],
  ['typescript', { grammar: 'typescript', rules: JAVASCRIPT_RULES }],
  ['typescriptreact', { grammar: 'tsx', rules: JAVASCRIPT_RULES }],
  ['xml', { grammar: 'xml', rules: XML_RULES }],
  ['xsl', { grammar: 'xml', rules: XML_RULES }],
]);
