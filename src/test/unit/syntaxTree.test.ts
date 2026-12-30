import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { sync as globSync } from 'glob';
import { CPP_MACHINE } from '../../indent/languages/c';
import { CSHARP_MACHINE } from '../../indent/languages/csharp';
import { GO_MACHINE } from '../../indent/languages/go';
import { JAVA_MACHINE } from '../../indent/languages/java';
import { JAVASCRIPT_MACHINE, TYPESCRIPT_MACHINE } from '../../indent/languages/javascript';
import { PHP_MACHINE } from '../../indent/languages/php';
import { RUST_MACHINE } from '../../indent/languages/rust';
import { SHELL_MACHINE } from '../../indent/languages/shell';
import { advanceLine, createScanState, IScanState } from '../../indent/lineScanner';
import { hasStatements, IMachine } from '../../indent/machine';
import { createParser, Grammar, ILineContext, listLineContexts } from './syntaxTree';

const REPOSITORY = path.resolve(__dirname, '../../..');
const MAX_FILE_LENGTH = 150000;

interface ICorpus {
  readonly grammar: Grammar;
  readonly machine: IMachine<string>;
  /** Patterns of glob. They are relative to the repository. */
  readonly patterns: readonly string[];
  /** Fails the test if the patterns stop matching. */
  readonly minFileCount: number;
}

// The packages in node_modules/ are real code in many styles, and package-lock.json fixes them.
const CORPORA: readonly ICorpus[] = [
  {
    grammar: 'javascript',
    machine: JAVASCRIPT_MACHINE,
    patterns: [
      'test-fixtures/*.{js,jsx}',
      'node_modules/{acorn,ajv,comment-json,eslint,esprima,fast-check,glob,mocha,semver}/**/*.js',
    ],
    minFileCount: 300,
  },
  {
    grammar: 'typescript',
    machine: TYPESCRIPT_MACHINE,
    patterns: ['test-fixtures/*.ts', 'src/**/*.ts', 'node_modules/{ajv,@types}/**/*.ts'],
    minFileCount: 100,
  },
  {
    grammar: 'tsx',
    machine: JAVASCRIPT_MACHINE,
    patterns: ['test-fixtures/*.tsx'],
    minFileCount: 1,
  },
  {
    grammar: 'cpp',
    machine: CPP_MACHINE,
    patterns: ['test-fixtures/*.{c,cpp}'],
    minFileCount: 2,
  },
  {
    grammar: 'rust',
    machine: RUST_MACHINE,
    patterns: ['test-fixtures/*.rs', 'node_modules/**/*.rs'],
    minFileCount: 2,
  },
  {
    grammar: 'bash',
    machine: SHELL_MACHINE,
    patterns: ['test-fixtures/*.sh', '.husky/*'],
    minFileCount: 1,
  },
  {
    grammar: 'c-sharp', machine: CSHARP_MACHINE, patterns: ['test-fixtures/*.cs'], minFileCount: 1,
  },
  { grammar: 'go', machine: GO_MACHINE, patterns: ['test-fixtures/*.go'], minFileCount: 1 },
  { grammar: 'java', machine: JAVA_MACHINE, patterns: ['test-fixtures/*.java'], minFileCount: 1 },
  { grammar: 'php', machine: PHP_MACHINE, patterns: ['test-fixtures/*.php'], minFileCount: 1 },
];

// The summaries of these contexts do not tell what closes them.
const CLOSER_FOR_CONTEXT: ReadonlyMap<string, string> =
  new Map([['hole', '}'], ['tag', '>'], ['children', '<']]);

function describeState(machine: IMachine<string>, { frames }: IScanState<string>): ILineContext {
  const closers = frames.map(({ context }) => CLOSER_FOR_CONTEXT.get(context) ??
    /[)\]}]$/.exec(machine.contexts[context].summary)?.[0] ?? '');
  const { context } = frames[frames.length - 1];
  return {
    closers: closers.reverse().join(''),
    isInText: !hasStatements(machine.contexts[context]),
  };
}

/** Compare the state of the machine with the syntax tree at the start of each line. */
function findDifferences(
  machine: IMachine<string>, lines: readonly string[],
  expectedContexts: readonly ILineContext[]): string[] {
  const differences: string[] = [];
  let state = createScanState(machine);
  lines.forEach((text, line) => {
    const actual = JSON.stringify(describeState(machine, state));
    const expected = JSON.stringify(expectedContexts[line]);
    // The grammars have no consistent nodes for a directive in several lines, and for the HTML
    // around PHP.
    const { context } = state.frames[state.frames.length - 1];
    if (actual !== expected &&
      !['directive', 'markup'].includes(machine.contexts[context].holds)) {
      differences.push(`line ${line + 1}: ${actual} instead of ${expected}`);
    }
    state = advanceLine(machine, state, text, line);
  });
  return differences;
}

suite('Comparison with tree-sitter', () => {
  for (const { grammar, machine, patterns, minFileCount } of CORPORA) {
    test(grammar, async function() {
      this.timeout(60000);
      const parser = await createParser(grammar);
      const filenames = patterns.flatMap((pattern) =>
        globSync(pattern, { cwd: REPOSITORY, absolute: true, nodir: true }));
      let comparedFileCount = 0;
      const problems: string[] = [];
      for (const filename of filenames) {
        const text = fs.readFileSync(filename, 'utf8');
        const lines = text.split(/\r?\n/);
        const expectedContexts =
          text.length > MAX_FILE_LENGTH ? null : listLineContexts(parser, lines);
        if (expectedContexts) {
          ++comparedFileCount;
          const [firstDifference] = findDifferences(machine, lines, expectedContexts);
          if (firstDifference) {
            problems.push(`${filename}, ${firstDifference}`);
          }
        }
      }
      assert.deepStrictEqual(problems, []);
      assert.ok(comparedFileCount >= minFileCount, `Only ${comparedFileCount} files are compared.`);
    });
  }
});
