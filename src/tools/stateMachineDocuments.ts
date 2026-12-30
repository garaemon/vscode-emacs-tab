import * as fs from 'fs';
import * as path from 'path';
import { listLanguages, MACHINES } from '../indent/languages';
import { createStateMachineDocument, embedDiagram } from './stateMachineDocument';

const DIRECTORY = path.resolve(__dirname, '../../docs/state-machines');

export interface IDocument {
  readonly filename: string;
  readonly content: string;
}

/**
 * Create one document for each transition table, and put the diagrams of all tables in README.md.
 */
export function createStateMachineDocuments(): IDocument[] {
  const documents = [...MACHINES].map(([name, machine]) => ({
    filename: path.join(DIRECTORY, `${name}.md`),
    content: createStateMachineDocument(name, listLanguages(name), machine),
  }));
  const overviewFilename = path.join(DIRECTORY, 'README.md');
  const overview = fs.readFileSync(overviewFilename, 'utf8').replace(/\r\n/g, '\n');
  const nextOverview = [...MACHINES].reduce(
    (content, [name, machine]) => embedDiagram(content, name, machine), overview);
  return [...documents, { filename: overviewFilename, content: nextOverview }];
}
