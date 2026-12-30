import * as fs from 'fs';
import * as path from 'path';
import { Language, Parser } from 'web-tree-sitter';

/** The grammars that scripts/copyGrammars.js copies to dist/. */
type BundledGrammar = 'javascript' | 'tsx';

const GRAMMAR_FOR_LANGUAGE: ReadonlyMap<string, BundledGrammar> = new Map([
  ['javascript', 'javascript'],
  ['javascriptreact', 'javascript'],
  ['typescriptreact', 'tsx'],
]);

const parsers = new Map<BundledGrammar, Promise<Parser | null>>();

/**
 * Find the parser of a language. Return null if the language has none, or if WebAssembly does not
 * work here. The first call for a grammar loads its file.
 */
export async function findParser(directory: string, languageId: string): Promise<Parser | null> {
  const grammar = GRAMMAR_FOR_LANGUAGE.get(languageId);
  if (grammar === undefined) {
    return null;
  }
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
