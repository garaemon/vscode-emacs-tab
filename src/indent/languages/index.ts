import { IMachine } from '../machine';
import { CPP_MACHINE } from './c';
import { CSHARP_MACHINE } from './csharp';
import { DART_MACHINE } from './dart';
import { GROOVY_MACHINE } from './groovy';
import { SWIFT_MACHINE } from './swift';

/** The transition tables by name. Languages with the same syntax share one. */
export const MACHINES: ReadonlyMap<string, IMachine<string>> = new Map<string, IMachine<string>>([
  ['cpp', CPP_MACHINE],
  ['csharp', CSHARP_MACHINE],
  ['dart', DART_MACHINE],
  ['groovy', GROOVY_MACHINE],
  ['swift', SWIFT_MACHINE],
]);

const MACHINE_NAME_FOR_LANGUAGE: ReadonlyMap<string, string> = new Map([
  ['c', 'cpp'],
  ['cpp', 'cpp'],
  ['cuda-cpp', 'cpp'],
  ['hlsl', 'cpp'],
  ['objective-c', 'cpp'],
  ['objective-cpp', 'cpp'],
  ['csharp', 'csharp'],
  ['dart', 'dart'],
  ['groovy', 'groovy'],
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
