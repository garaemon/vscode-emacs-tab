import * as path from 'path';
import { findIndentDecider } from '../../indentDecider';
import { DecideIndents } from '../../indentDecision';
import { RULES_FOR_LANGUAGE } from '../../tree-indent/languages';

/** The directory with the grammars that the extension loads. */
export const GRAMMAR_DIRECTORY = path.resolve(__dirname, '../../../dist');

const deciders = new Map<string, DecideIndents>();

// Mocha defines the tests before it runs them, so only a hook can wait for the grammars.
suiteSetup(async () => {
  for (const languageId of RULES_FOR_LANGUAGE.keys()) {
    const decideIndents = await findIndentDecider(GRAMMAR_DIRECTORY, languageId);
    if (decideIndents !== null) {
      deciders.set(languageId, decideIndents);
    }
  }
});

/** Create the decider that the extension uses for the language. Only a running test can call it. */
export function createDecider(languageId: string): DecideIndents {
  return (lines, firstLine, lastLine) => {
    const decideIndents = deciders.get(languageId);
    if (decideIndents === undefined) {
      throw new Error(`There is no grammar for ${languageId}. Run "npm run copy-grammars".`);
    }
    return decideIndents(lines, firstLine, lastLine);
  };
}
