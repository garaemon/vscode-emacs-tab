import * as fs from 'fs';
import * as path from 'path';
import { Language, Parser } from 'web-tree-sitter';
import { BundledGrammar } from '../tree-indent/languages';

const parsers = new Map<BundledGrammar, Promise<Parser | null>>();

/**
 * Find the parser of a grammar. Return null if WebAssembly does not work here. The first call for a
 * grammar loads its file.
 */
export async function findParser(
  directory: string, grammar: BundledGrammar): Promise<Parser | null> {
  const loadingParser = parsers.get(grammar) ?? loadParser(directory, grammar).catch((error) => {
    console.error(`vscode-emacs-tab: failed to load the grammar of ${grammar}.`, error);
    return null;
  });
  parsers.set(grammar, loadingParser);
  return loadingParser;
}

async function loadParser(directory: string, grammar: BundledGrammar): Promise<Parser> {
  await Parser.init({ locateFile: () => path.join(directory, 'web-tree-sitter.wasm') });
  const parser = new Parser();
  parser.setLanguage(await Language.load(
    await fs.promises.readFile(path.join(directory, `tree-sitter-${grammar}.wasm`))));
  return parser;
}
