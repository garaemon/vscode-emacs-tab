// Copy the WebAssembly files and the licenses of tree-sitter to dist/, because
// the package of the extension does not contain node_modules/.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RUNTIME = 'node_modules/web-tree-sitter';
const GRAMMARS = 'node_modules/@vscode/tree-sitter-wasm';

const TARGET_FOR_SOURCE = {
  [`${RUNTIME}/web-tree-sitter.wasm`]: 'web-tree-sitter.wasm',
  [`${RUNTIME}/LICENSE`]: 'web-tree-sitter.LICENSE.txt',
  [`${GRAMMARS}/wasm/tree-sitter-javascript.wasm`]: 'tree-sitter-javascript.wasm',
  [`${GRAMMARS}/wasm/tree-sitter-tsx.wasm`]: 'tree-sitter-tsx.wasm',
  [`${GRAMMARS}/wasm/tree-sitter-typescript.wasm`]: 'tree-sitter-typescript.wasm',
  [`${GRAMMARS}/LICENSE`]: 'tree-sitter-wasm.LICENSE.txt',
};

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
for (const [source, target] of Object.entries(TARGET_FOR_SOURCE)) {
  fs.copyFileSync(path.join(ROOT, source), path.join(ROOT, 'dist', target));
}
