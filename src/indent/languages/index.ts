import { IMachine } from '../machine';
import { CPP_MACHINE } from './c';
import { CSHARP_MACHINE } from './csharp';
import { DART_MACHINE } from './dart';
import { GO_MACHINE } from './go';
import { GROOVY_MACHINE } from './groovy';
import { JAVA_MACHINE } from './java';
import { JAVASCRIPT_MACHINE, TYPESCRIPT_MACHINE } from './javascript';
import { PHP_MACHINE } from './php';
import { RUST_MACHINE } from './rust';
import { SHELL_MACHINE } from './shell';
import { SWIFT_MACHINE } from './swift';

/** The transition tables by name. Languages with the same syntax share one. */
export const MACHINES: ReadonlyMap<string, IMachine<string>> = new Map<string, IMachine<string>>([
  ['cpp', CPP_MACHINE],
  ['javascript', JAVASCRIPT_MACHINE],
  ['csharp', CSHARP_MACHINE],
  ['dart', DART_MACHINE],
  ['go', GO_MACHINE],
  ['groovy', GROOVY_MACHINE],
  ['java', JAVA_MACHINE],
  ['php', PHP_MACHINE],
  ['rust', RUST_MACHINE],
  ['shell', SHELL_MACHINE],
  ['swift', SWIFT_MACHINE],
  ['typescript', TYPESCRIPT_MACHINE],
]);

const MACHINE_NAME_FOR_LANGUAGE: ReadonlyMap<string, string> = new Map([
  ['c', 'cpp'],
  ['cpp', 'cpp'],
  ['cuda-cpp', 'cpp'],
  ['hlsl', 'cpp'],
  ['objective-c', 'cpp'],
  ['objective-cpp', 'cpp'],
  ['javascript', 'javascript'],
  ['javascriptreact', 'javascript'],
  ['typescript', 'typescript'],
  ['typescriptreact', 'javascript'],
  ['csharp', 'csharp'],
  ['dart', 'dart'],
  ['go', 'go'],
  ['groovy', 'groovy'],
  ['java', 'java'],
  ['php', 'php'],
  ['rust', 'rust'],
  ['shellscript', 'shell'],
  ['swift', 'swift'],
]);

/** Find the transition table of a language. Return null if the language has none. */
export function findMachine(languageId: string): IMachine<string> | null {
  const name = MACHINE_NAME_FOR_LANGUAGE.get(languageId);
  return (name !== undefined && MACHINES.get(name)) || null;
}

/** List the languages that use a table. */
export function listLanguages(machineName: string): string[] {
  return [...MACHINE_NAME_FOR_LANGUAGE]
    .filter(([, name]) => name === machineName).map(([languageId]) => languageId);
}
