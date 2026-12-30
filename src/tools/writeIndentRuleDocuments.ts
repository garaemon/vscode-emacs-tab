import * as fs from 'fs';
import * as path from 'path';
import { DecideIndents } from '../indentDecision';
import { findIndentDecider } from '../indentDecider';
import { RULES_FOR_LANGUAGE } from '../tree-indent/languages';
import { createIndentRuleDocuments } from './indentRuleDocuments';

const GRAMMAR_DIRECTORY = path.resolve(__dirname, '../../dist');

async function writeDocuments(): Promise<void> {
  const deciders = new Map<string, DecideIndents>();
  for (const languageId of RULES_FOR_LANGUAGE.keys()) {
    const decideIndents = await findIndentDecider(GRAMMAR_DIRECTORY, languageId);
    if (decideIndents !== null) {
      deciders.set(languageId, decideIndents);
    }
  }
  const documents = createIndentRuleDocuments((languageId) => {
    const decideIndents = deciders.get(languageId);
    if (decideIndents === undefined) {
      throw new Error(`The grammar of ${languageId} does not load.`);
    }
    return decideIndents;
  });
  for (const { filename, content } of documents) {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, content);
  }
}

writeDocuments().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
