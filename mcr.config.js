const path = require('path');
const { pathToFileURL } = require('url');

// A lower number, in total or for one file, fails the command.
const MIN_PERCENTAGE = 80;

// VS Code and Node.js write the drive letter of Windows in different cases.
const createUrl = (...names) =>
  pathToFileURL(path.join(__dirname, ...names)).href.toLowerCase();

const BUNDLE_URL = createUrl('dist', 'extension.js');

// The unit tests run these modules in out/. The other modules count only when
// VS Code runs them in the bundle. Merging both copies of a module distorts the
// numbers, so each module counts from one place.
const UNIT_TESTED_MODULE = /^(?:significant-indent\/|syntax\/|tree-indent\/|indentDecider\.|indentDecision\.)/;
const OUTPUT_URL = createUrl('out') + '/';
const IGNORED_PREFIX = 'ignored/';

function isUnitTestedOutput(url) {
  const lowerCaseUrl = url.toLowerCase();
  return lowerCaseUrl.startsWith(OUTPUT_URL) &&
    UNIT_TESTED_MODULE.test(url.substring(OUTPUT_URL.length));
}

/** Rename the copies in the bundle, so that sourceFilter leaves them out. */
function markBundledCopy(filePath, { distFile = '' }) {
  const [, modulePath] = /(?:^|\/)src\/(.+)$/.exec(filePath) ?? [];
  const isInBundle = /(?:^|[/\\])dist[/\\]extension\.js$/.test(distFile);
  return modulePath !== undefined && isInBundle && UNIT_TESTED_MODULE.test(modulePath) ?
    IGNORED_PREFIX + modulePath : filePath;
}

/** Describe each metric of the summary that is too low. */
function listLowMetrics(name, summary) {
  return ['bytes', 'statements', 'branches', 'functions', 'lines']
    // A file without a branch or a function has no percentage for it.
    .filter((metric) => summary[metric].total > 0 && !(summary[metric].pct >= MIN_PERCENTAGE))
    .map((metric) => `${name}: ${summary[metric].pct} % of the ${metric}`);
}

function failOnLowCoverage(results) {
  const files = results?.files ?? [];
  const lowMetrics = files.length === 0 ? ['The report has no files.'] : [
    ...listLowMetrics('Total', results.summary),
    ...files.flatMap(({ sourcePath, summary }) => listLowMetrics(sourcePath, summary)),
  ];
  if (lowMetrics.length > 0) {
    console.error([
      `The tests must cover at least ${MIN_PERCENTAGE} % of each file:`, ...lowMetrics,
    ].join('\n'));
    process.exitCode = 1;
  }
}

/** @type {import('monocart-coverage-reports').CoverageReportOptions} */
module.exports = {
  name: 'Code coverage',
  outputDir: 'coverage',
  reports: ['v8', 'console-details', 'markdown-details'],
  entryFilter: ({ url }) => url.toLowerCase() === BUNDLE_URL || isUnitTestedOutput(url),
  sourcePath: markBundledCopy,
  // Leave out the dependencies, which are also in the bundle.
  sourceFilter: (sourcePath) =>
    /(^|\/)src\/.+\.ts$/.test(sourcePath) && !sourcePath.includes('web-tree-sitter'),
  onEnd: failOnLowCoverage,
};
