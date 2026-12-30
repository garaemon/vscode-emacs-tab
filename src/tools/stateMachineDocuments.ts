import * as path from 'path';
import { listLanguages, MACHINES } from '../indent/languages';
import { createStateMachineDocument } from './stateMachineDocument';

const DIRECTORY = path.resolve(__dirname, '../../docs/state-machines');

export interface IDocument {
  readonly filename: string;
  readonly content: string;
}

export function createStateMachineDocuments(): IDocument[] {
  return [...MACHINES].map(([name, machine]) => ({
    filename: path.join(DIRECTORY, `${name}.md`),
    content: createStateMachineDocument(name, listLanguages(name), machine),
  }));
}
