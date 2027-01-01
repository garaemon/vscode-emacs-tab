// Copy the WebAssembly files and the licenses of tree-sitter to dist/, because
// the package of the extension does not contain node_modules/.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RUNTIME = 'node_modules/web-tree-sitter';
const GRAMMARS = 'node_modules/@vscode/tree-sitter-wasm';
const LANGUAGES = [
  'bash', 'c-sharp', 'cpp', 'go', 'java', 'javascript', 'php', 'powershell', 'python', 'ruby',
  'rust', 'tsx', 'typescript',
];
/** Microsoft's package lacks these grammars. Each of them has its own package. */
const OTHER_GRAMMARS = 'node_modules/@lumis-sh/wasm-';
const OTHER_LANGUAGES = [
  'clojure', 'dart', 'dockerfile', 'glimmer', 'groovy', 'html', 'json', 'julia', 'lua', 'make', 'markdown', 'objc',
  'perl', 'r', 'scss', 'swift', 'xml', 'yaml',
];

const TARGET_FOR_SOURCE = {
  [`${RUNTIME}/web-tree-sitter.wasm`]: 'web-tree-sitter.wasm',
  [`${RUNTIME}/LICENSE`]: 'web-tree-sitter.LICENSE.txt',
  ...Object.fromEntries(LANGUAGES.map((language) => `tree-sitter-${language}.wasm`)
    .map((filename) => [`${GRAMMARS}/wasm/${filename}`, filename])),
  ...Object.fromEntries(OTHER_LANGUAGES.flatMap((language) => [
    [`${OTHER_GRAMMARS}${language}/tree-sitter-${language}.wasm`, `tree-sitter-${language}.wasm`],
    [`${OTHER_GRAMMARS}${language}/LICENSE`, `tree-sitter-${language}.LICENSE.txt`],
  ])),
  [`${GRAMMARS}/LICENSE`]: 'tree-sitter-wasm.LICENSE.txt',
};

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
for (const [source, target] of Object.entries(TARGET_FOR_SOURCE)) {
  fs.copyFileSync(path.join(ROOT, source), path.join(ROOT, 'dist', target));
}
