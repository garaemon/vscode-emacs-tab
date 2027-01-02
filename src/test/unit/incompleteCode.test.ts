import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { sync as globSync } from 'glob';
import { DecideIndents, IndentDecision } from '../../indentDecision';
import { IIncompleteCode, IScenario, SCENARIOS } from './incompleteCode';
import { createDecider } from './treeDecider';

const REPOSITORY = path.resolve(__dirname, '../../..');
const MAX_FILE_LENGTH = 30000;
/** The number of lines that each scenario tries in a language. */
const SAMPLE_COUNT = 300;

interface ICorpus {
  readonly languageId: string;
  /** Patterns of glob. They are relative to the repository. */
  readonly patterns: readonly string[];
  /**
   * How much lower the accuracy can be than the one of the scenario, from 0 to 1. One wrong line
   * weighs more in a small corpus.
   */
  readonly tolerance: number;
  /** The names of scenarios with a known limitation, and the accuracy that they reach. */
  readonly limitations?: ReadonlyMap<string, number>;
  /** The names of scenarios that fit no line of the corpus. */
  readonly unfitScenarios?: ReadonlySet<string>;
}

// The packages in node_modules/ are real code, and package-lock.json fixes them.
const CORPORA: readonly ICorpus[] = [
  {
    languageId: 'javascript',
    patterns: ['test-fixtures/*.js', 'node_modules/{eslint/lib/rules,semver}/**/*.js'],
    tolerance: 0,
  },
  {
    languageId: 'javascriptreact',
    patterns: ['test-fixtures/*.jsx'],
    tolerance: 0,
  },
  {
    languageId: 'typescript',
    patterns: ['test-fixtures/*.ts', 'src/**/*.ts'],
    tolerance: 0,
  },
  {
    languageId: 'typescriptreact',
    patterns: ['test-fixtures/*.tsx'],
    tolerance: 0,
  },
  {
    languageId: 'c',
    patterns: ['test-fixtures/*.c'],
    tolerance: 0,
  },
  {
    languageId: 'cpp',
    patterns: ['test-fixtures/*.cpp'],
    tolerance: 0,
  },
  {
    languageId: 'csharp',
    patterns: ['test-fixtures/*.cs'],
    // The corpus is small, and "break" without its semicolon is a large share of it.
    tolerance: 0.05,
  },
  {
    languageId: 'go',
    patterns: ['test-fixtures/*.go', 'node_modules/flatted/**/*.go'],
    tolerance: 0,
  },
  {
    languageId: 'hlsl',
    patterns: ['test-fixtures/*.hlsl'],
    tolerance: 0,
    // The C++ grammar reads ": SV_TARGET {" as a bit field and an initializer in an open "struct".
    // See https://github.com/garaemon/vscode-emacs-tab/issues/95.
    limitations: new Map([['a block above has no closing bracket', 0.6]]),
  },
  {
    languageId: 'handlebars',
    patterns: ['test-fixtures/*.handlebars'],
    tolerance: 0,
    // An unfinished "</" does not end a script, and "}" does not end a tag.
    // See https://github.com/garaemon/vscode-emacs-tab/issues/104.
    limitations: new Map([['the line is not finished', 0.9]]),
  },
  {
    languageId: 'html',
    patterns: ['test-fixtures/*.html'],
    tolerance: 0,
    // The parser closes all elements in front of an unfinished tag.
    // See https://github.com/garaemon/vscode-emacs-tab/issues/104.
    limitations: new Map([['the file ends in the middle of the line', 0.9]]),
  },
  {
    languageId: 'xml',
    patterns: ['test-fixtures/*.xml'],
    tolerance: 0,
    // Each line has a tag, and a line with brackets is another scenario.
    unfitScenarios: new Set(['a line above has an error', 'a line below has an error']),
  },
  {
    languageId: 'java',
    patterns: ['test-fixtures/*.java'],
    tolerance: 0,
  },
  {
    languageId: 'dart',
    patterns: ['test-fixtures/*.dart'],
    tolerance: 0.03,
  },
  {
    languageId: 'groovy',
    patterns: ['test-fixtures/*.groovy'],
    tolerance: 0,
  },
  {
    languageId: 'objective-c',
    patterns: ['test-fixtures/*.m'],
    tolerance: 0,
  },
  {
    languageId: 'swift',
    patterns: ['test-fixtures/*.swift'],
    tolerance: 0,
  },
  {
    languageId: 'css',
    patterns: ['test-fixtures/*.css', 'node_modules/**/*.css'],
    tolerance: 0,
  },
  {
    languageId: 'scss',
    patterns: ['test-fixtures/*.scss'],
    tolerance: 0,
  },
  {
    languageId: 'less',
    patterns: ['test-fixtures/*.less'],
    tolerance: 0,
  },
  {
    languageId: 'json',
    patterns: ['test-fixtures/*.json', 'package.json'],
    tolerance: 0,
    // JSON has no statements, and each line has quotes.
    unfitScenarios: new Set([
      'the line is blank', 'the line is blank, and the file ends there', 'a line above has an error',
      'a line below has an error',
    ]),
  },
  {
    languageId: 'clojure',
    patterns: ['test-fixtures/*.clj'],
    tolerance: 0,
    // No line starts with a closing bracket, and Clojure has no statements.
    unfitScenarios: new Set([
      'the block around the line has no closing bracket', 'the line is blank',
      'the line is blank, and the file ends there', 'a line above has an error',
      'a line below has an error', 'a block above has no closing bracket',
    ]),
  },
  {
    languageId: 'dockerfile',
    patterns: ['test-fixtures/*.dockerfile'],
    tolerance: 0,
    // Without the "\\" above, the line starts an instruction. No bracket has several lines.
    limitations: new Map([['a line above has an error', 0]]),
    unfitScenarios: new Set([
      'the block around the line has no closing bracket', 'the line is blank',
      'the line is blank, and the file ends there', 'a block above has no closing bracket',
    ]),
  },
  {
    languageId: 'julia',
    patterns: ['test-fixtures/*.jl'],
    tolerance: 0,
  },
  {
    languageId: 'lua',
    patterns: ['test-fixtures/*.lua'],
    tolerance: 0,
  },
  {
    languageId: 'r',
    patterns: ['test-fixtures/*.r'],
    tolerance: 0,
  },
  {
    languageId: 'perl',
    patterns: ['test-fixtures/*.pl'],
    tolerance: 0,
  },
  {
    languageId: 'powershell',
    patterns: ['test-fixtures/*.ps1'],
    tolerance: 0,
  },
  {
    languageId: 'ruby',
    patterns: ['test-fixtures/*.rb'],
    tolerance: 0,
  },
  {
    languageId: 'php',
    patterns: ['test-fixtures/*.php', 'node_modules/flatted/**/*.php'],
    tolerance: 0.01,
  },
  {
    languageId: 'rust',
    patterns: ['test-fixtures/*.rs', 'node_modules/flatted/**/*.rs'],
    tolerance: 0,
  },
  {
    languageId: 'shellscript',
    patterns: ['test-fixtures/*.sh'],
    tolerance: 0.01,
    // The tree breaks if a line in "case" has an unclosed quote.
    // See https://github.com/garaemon/vscode-emacs-tab/issues/101.
    limitations: new Map([
      ['the file ends in the middle of the line', 0.93],
      ['the line is not finished', 0.93],
    ]),
  },
];

/**
 * Each corpus has a few lines whose indent depends on the missing code, such as "public" without
 * its colon. They would be too large a share of a small corpus.
 */
const ACCEPTED_PROBLEM_COUNT = 2;

/** A line of a complete file that has the indent which the rules choose. */
interface ISample {
  readonly filename: string;
  readonly lines: readonly string[];
  readonly line: number;
  readonly levelWidth: number;
}

function countSpaces(text: string): number {
  return text.length - text.trimStart().length;
}

/** Compute the width of the indent, or return null if the decision keeps the current one. */
function computeWidth(
  decision: IndentDecision, lines: readonly string[], levelWidth: number): number | null {
  return decision.kind !== 'indent' ? null :
    (decision.baseLine === null ? 0 : countSpaces(lines[decision.baseLine])) +
      decision.levels * levelWidth + decision.columns;
}

const LEVEL_WIDTHS: readonly number[] = [2, 3, 4, 8];

function listSamples(decide: DecideIndents, filename: string): ISample[] {
  const text = fs.readFileSync(filename, 'utf8');
  const lines = text.split(/\r?\n/);
  if (text.length > MAX_FILE_LENGTH) {
    return [];
  }
  const decisions = decide(lines, 0, lines.length - 1);
  const samplesByWidth = LEVEL_WIDTHS.map((levelWidth) => [...lines.keys()]
    .filter((line) => lines[line].trim() !== '' && !/^\s*(?:\/\/|\/?\*)/.test(lines[line]) &&
      computeWidth(decisions[line], lines, levelWidth) === countSpaces(lines[line]))
    .map((line) => ({ filename, lines, line, levelWidth })));
  // The text of a string can have another indent, so take the width that fits the most lines.
  return samplesByWidth.reduce((best, samples) => samples.length > best.length ? samples : best);
}

function describeCode({ lines, line }: IIncompleteCode, filename: string): string {
  return `${path.relative(REPOSITORY, filename)}:\n${lines.slice(Math.max(line - 5, 0), line + 1).join('\n')}`;
}

/** Check that a line gets the indent that it has in the complete file. */
function checkScenario(
  decide: DecideIndents, samples: readonly ISample[],
  { minAccuracy, breakCode }: IScenario): void {
  const problems: string[] = [];
  let checkedCount = 0;
  for (const { filename, lines, line, levelWidth } of samples) {
    const code = breakCode(lines, line);
    if (code !== null) {
      ++checkedCount;
      const [decision] = decide(code.lines, code.line, code.line);
      if (computeWidth(decision, code.lines, levelWidth) !== countSpaces(lines[line])) {
        problems.push(describeCode(code, filename));
      }
    }
  }
  const accuracy = 1 - problems.length / checkedCount;
  const isAccurate =
    accuracy >= minAccuracy || problems.length <= ACCEPTED_PROBLEM_COUNT;
  assert.ok(checkedCount > 0, 'No line fits the scenario.');
  assert.ok(isAccurate, `${accuracy} of ${checkedCount}\n${problems.join('\n\n')}`);
}

for (const { languageId, patterns, tolerance, limitations, unfitScenarios } of CORPORA) {
  suite(`Incomplete code: ${languageId}`, function() {
    this.timeout(60000);
    const decide = createDecider(languageId);
    let samples: readonly ISample[] = [];

    suiteSetup(() => {
      const allSamples = patterns
        .flatMap((pattern) => globSync(pattern, { cwd: REPOSITORY, absolute: true, nodir: true }))
        .flatMap((filename) => listSamples(decide, filename));
      const step = Math.max(allSamples.length / SAMPLE_COUNT, 1);
      samples = allSamples.filter((_, index) => Math.floor(index % step) === 0);
    });

    for (const scenario of SCENARIOS.filter(({ name }) => !unfitScenarios?.has(name))) {
      const minAccuracy = limitations?.get(scenario.name) ?? scenario.minAccuracy - tolerance;
      test(scenario.name, () =>
        checkScenario(decide, samples, { ...scenario, minAccuracy }));
    }
  });
}
