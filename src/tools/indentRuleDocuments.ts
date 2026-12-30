import * as path from 'path';
import { DecideIndents } from '../indentDecision';
import { RULES_FOR_LANGUAGE } from '../tree-indent/languages';
import { JAVASCRIPT_RULES } from '../tree-indent/languages/javascript';
import { createIndentRuleDocument } from './indentRuleDocument';
import { IDocument } from './stateMachineDocuments';

const DIRECTORY = path.resolve(__dirname, '../../docs/syntax-trees');

const JAVASCRIPT_EXAMPLE = [
  'switch (a) {',
  '    case 1:',
  '        if (b &&',
  '            c) {',
  '            d(() => {',
  '                e();',
  '            });',
  '        }',
  '}',
];

/** Create one document for each table of rules. */
export function createIndentRuleDocuments(
  createDecider: (languageId: string) => DecideIndents): IDocument[] {
  const languages = [...RULES_FOR_LANGUAGE]
    .filter(([, { rules }]) => rules === JAVASCRIPT_RULES).map(([languageId]) => languageId);
  const lines = JAVASCRIPT_EXAMPLE;
  const decisions = createDecider('javascript')(lines, 0, lines.length - 1);
  return [{
    filename: path.join(DIRECTORY, 'javascript.md'),
    content: createIndentRuleDocument(
      'JavaScript and TypeScript', languages, JAVASCRIPT_RULES, { lines, decisions }),
  }];
}
