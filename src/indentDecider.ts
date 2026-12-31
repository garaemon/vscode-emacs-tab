import { DecideIndents } from './indentDecision';
import { findParser } from './syntax/parsers';
import { RULES_FOR_LANGUAGE } from './tree-indent/languages';
import { decideIndentsWithTree } from './tree-indent/treeIndenter';

/**
 * Find how to indent a language with its syntax tree. Return null if the language has no rules, or
 * if its grammar does not load.
 */
export async function findIndentDecider(
  grammarDirectory: string, languageId: string): Promise<DecideIndents | null> {
  const languageRules = RULES_FOR_LANGUAGE.get(languageId);
  if (languageRules === undefined) {
    return null;
  }
  const { grammar, rules } = languageRules;
  const parser = await findParser(grammarDirectory, grammar);
  return parser && ((lines, firstLine, lastLine) =>
    decideIndentsWithTree(parser, rules, lines, firstLine, lastLine));
}
