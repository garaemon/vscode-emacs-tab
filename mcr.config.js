const path = require('path');
const { pathToFileURL } = require('url');

const bundleUrl = pathToFileURL(path.join(__dirname, 'dist', 'extension.js')).href;

/** @type {import('monocart-coverage-reports').CoverageReportOptions} */
module.exports = {
  name: 'Code coverage',
  outputDir: 'coverage',
  reports: ['v8', 'console-details', 'markdown-details'],
  // Measure only the bundle, because pressing Tab runs it. Some tests also
  // import the copies in out/, and merging both copies distorts the numbers.
  // VS Code and Node.js write the drive letter of Windows in different cases.
  entryFilter: (entry) => entry.url.toLowerCase() === bundleUrl.toLowerCase(),
  // Leave out the dependencies, which are also in the bundle.
  sourceFilter: (sourcePath) =>
    /(^|\/)src\/.+\.ts$/.test(sourcePath) && !sourcePath.includes('web-tree-sitter'),
};
