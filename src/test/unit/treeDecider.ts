import { Parser } from 'web-tree-sitter';
import { DecideIndents } from '../../indentDecision';
import { BundledGrammar, RULES_FOR_LANGUAGE } from '../../tree-indent/languages';
import { decideIndentsWithTree } from '../../tree-indent/treeIndenter';
import { createParser } from './syntaxTree';

const parsers = new Map<BundledGrammar, Parser>();

// Mocha defines the tests before it runs them, so only a hook can wait for the grammars.
suiteSetup(async () => {
  for (const { grammar } of RULES_FOR_LANGUAGE.values()) {
    parsers.set(grammar, parsers.get(grammar) ?? await createParser(grammar));
  }
});

/** Create the decider that the extension uses for the language. Only a running test can call it. */
export function createDecider(languageId: string): DecideIndents {
  return (lines, firstLine, lastLine) => {
    const languageRules = RULES_FOR_LANGUAGE.get(languageId);
    const parser = languageRules && parsers.get(languageRules.grammar);
    if (languageRules === undefined || parser === undefined) {
      throw new Error(`There is no parser for ${languageId}.`);
    }
    return decideIndentsWithTree(parser, languageRules.rules, lines, firstLine, lastLine);
  };
}
