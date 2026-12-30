import * as fs from 'fs';
import * as path from 'path';
import { Language, Parser } from 'web-tree-sitter';
import { BundledGrammar } from '../tree-indent/languages';

/** The parsers by the filename of their grammar. */
const parsers = new Map<string, Promise<Parser | null>>();

/**
 * Find the parser of a grammar. Return null if the grammar does not load, for example because
 * WebAssembly does not work here. The first call for a grammar reads its file.
 */
export async function findParser(
  directory: string, grammar: BundledGrammar): Promise<Parser | null> {
  const filename = path.join(directory, `tree-sitter-${grammar}.wasm`);
  const loadingParser = parsers.get(filename) ?? loadParser(directory, filename).catch((error) => {
    console.error(`vscode-emacs-tab: failed to load the grammar of ${grammar}.`, error);
    return null;
  });
  parsers.set(filename, loadingParser);
  return loadingParser;
}

async function loadParser(directory: string, filename: string): Promise<Parser> {
  await Parser.init({ locateFile: () => path.join(directory, 'web-tree-sitter.wasm') });
  const parser = new Parser();
  parser.setLanguage(await Language.load(await fs.promises.readFile(filename)));
  return parser;
}
