import * as assert from 'assert';
import { Parser } from 'web-tree-sitter';
import { findCandidateLister } from '../../indentDecider';
import { ListIndentCandidates } from '../../significant-indent/indentCandidates';
import { GRAMMAR_DIRECTORY } from './treeDecider';

interface ICandidateSample {
  readonly name: string;
  /** The last line is the one to indent. Its own indent does not matter. */
  readonly code: string;
  /** The widths of the candidates. The most likely one comes first. */
  readonly widths: readonly number[];
}

const INDENT_WIDTH = 4;

const PYTHON_SAMPLES: readonly ICandidateSample[] = [
  { name: 'leaves the first line at the first column', code: 'a', widths: [0] },
  { name: 'follows a comment without any code', code: '    # a\nb', widths: [4] },
  { name: 'indents a body', code: 'if a:  # b\nc', widths: [4, 0] },
  { name: 'keeps the depth of the statement above', code: 'if a:\n    b\nc', widths: [4, 0] },
  { name: 'indents a blank line in a body', code: 'if a:\n\n', widths: [4, 0] },
  {
    name: 'puts else below the nearest if',
    code: 'if a:\n    if b:\n        c\nelse:',
    widths: [4, 0],
  },
  { name: 'puts else below an if in one line', code: 'def a():\n    if b: c\nelse:', widths: [4, 0] },
  { name: 'puts elif below elif', code: 'if a:\n    b\nelif c:\n    d\nelif e:', widths: [0] },
  { name: 'ignores else without an owner', code: 'def a():\n    b\nelse:', widths: [4, 0] },
  {
    name: 'puts finally below except',
    code: 'def a():\n    try:\n        b\n    except C:\n        d\nfinally:',
    widths: [4, 0],
  },
  {
    name: 'puts case below the case above',
    code: 'match a:\n    case 1:\n        b\ncase 2:',
    widths: [4, 0],
  },
  { name: 'leaves the block after return', code: 'def a():\n    if b:\n        return c\nd', widths: [4, 0] },
  { name: 'stays at the first column after pass', code: 'pass\na', widths: [0] },
  { name: 'indents a body after a signature in several lines', code: 'def a(\n    b,\n):\nc', widths: [4, 0] },
  { name: 'indents the contents of brackets', code: 'a = [\n1', widths: [4, 0] },
  { name: 'aligns the contents behind a bracket', code: 'ab(c,\nd', widths: [3, 0] },
  { name: 'aligns the second line in brackets with the first', code: 'a(\n      b,\nc', widths: [6, 0] },
  { name: 'puts a closing bracket below the statement', code: 'a = [\n    1,\n]', widths: [0] },
  {
    name: 'puts an inner closing bracket below its line',
    code: 'a(\n    b(\n        c\n)',
    widths: [4, 0],
  },
  { name: 'indents nested brackets', code: 'a(\n    b(\nc', widths: [8, 0] },
  { name: 'indents a line after a backslash', code: 'a = b + \\\nc', widths: [4, 0] },
  { name: 'follows a comment in a body', code: 'if a:\n  # b\nc', widths: [2, 0] },
  { name: 'follows a comment that leaves the body', code: 'if a:\n    b\n# c\nd', widths: [0] },
  { name: 'keeps the depth in a string', code: 'a = f"""\n  literal:\nliteral', widths: [2, 0] },
];

const YAML_SAMPLES: readonly ICandidateSample[] = [
  { name: 'indents the value of a key', code: 'a:\nb: 1', widths: [4, 0] },
  { name: 'indents the value after an anchor', code: 'a: &b !c\nd: 1', widths: [4, 0] },
  { name: 'goes through the depths of the keys', code: 'a:\n  b:\n    c: 1\nd: 1', widths: [4, 2, 0] },
  { name: 'aligns the keys of an item', code: 'a:\n  - b: 1\nc: 2', widths: [4, 2, 0] },
  { name: 'indents a value in an item', code: '- a:\nb: 1', widths: [6, 2, 0] },
  { name: 'aligns the items', code: 'a:\n  - b: 1\n    c: 2\n- d', widths: [2, 0] },
  { name: 'starts a list below a value', code: 'a:\n  b: 1\n- c', widths: [2, 0] },
  { name: 'indents behind an empty item', code: '-\na: 1', widths: [2, 0] },
  { name: 'indents the text after "|"', code: 'a: |\nliteral', widths: [4, 0] },
  { name: 'keeps the depth in a text after "|"', code: 'a: |\n  literal\n   literal\nb', widths: [3, 0] },
  { name: 'indents a quoted text', code: 'a: "literal\nliteral', widths: [4, 0] },
  { name: 'indents a list in brackets', code: 'a: [\nb', widths: [4, 0] },
  { name: 'reads tabs', code: 'a:\n\tb:\n\t\tc: 1\nd', widths: [2, 1, 0] },
  { name: 'puts a closing bracket below the key', code: '- a: [\n    b\n]', widths: [2, 0] },
];

const MAKEFILE_SAMPLES: readonly ICandidateSample[] = [
  { name: 'indents the recipe of a target', code: 'a: b c\necho 1', widths: [4, 0] },
  { name: 'keeps the depth in a recipe', code: 'a:\n\tb\nc', widths: [1, 0] },
  { name: 'puts a target at the first column', code: 'a:\n\tb\n\nc.o: d', widths: [0, 1] },
  { name: 'puts a variable at the first column', code: 'a:\n\tb\nC := d', widths: [0, 1] },
  { name: 'keeps the depth of variables', code: 'ifdef A\n  B = 1\nC = 2', widths: [2, 0] },
  { name: 'puts endif below the condition', code: 'ifeq (a,b)\n  C = 1\nendif', widths: [0] },
  { name: 'puts endef below define', code: 'define a\nb: c\nendef', widths: [0] },
  { name: 'indents a line after a backslash', code: 'A = b \\\nc', widths: [4, 0] },
  { name: 'aligns further lines after a backslash', code: 'A = b \\\n  c \\\nd', widths: [2, 0] },
  { name: 'puts a closing bracket below the statement', code: '$(a b, \\\n  c \\\n)', widths: [0] },
];

const MARKDOWN_SAMPLES: readonly ICandidateSample[] = [
  { name: 'aligns a list item with the one above', code: '- a\n- b', widths: [0, 2] },
  { name: 'aligns a numbered item', code: '1. a\n   - b\n- c', widths: [3, 5, 0] },
  { name: 'aligns a text with the one of the item', code: '10. a\nb', widths: [4, 0] },
  { name: 'keeps the depth in an item', code: '- a\n\n  b\nc', widths: [2, 0] },
  { name: 'puts a heading at the first column', code: '- a\n\n# b', widths: [0, 2] },
  { name: 'keeps the shape of a code block', code: '```\na\n  b\nc', widths: [2, 0] },
  { name: 'puts the end of a code block below its start', code: '- a\n  ```sh\n    b\n```', widths: [2, 0] },
  { name: 'keeps the depth of an indented code block', code: 'a\n\n    b\n      c\nd', widths: [6, 4, 0] },
];

/** An error above must not change the depth of a line in a later statement. */
const INCOMPLETE_PYTHON_SAMPLES: readonly ICandidateSample[] = [
  { name: 'a missing bracket', code: 'a = (b\nif c:\n    d\ne', widths: [4, 0] },
  { name: 'a missing quote', code: 'a = "b\nif c:\n    d\ne', widths: [4, 0] },
  { name: 'a statement that makes no sense', code: 'if = = (\nif c:\n    d\ne', widths: [4, 0] },
  { name: 'a bracket without its pair', code: 'a = )\nif c:\nd', widths: [4, 0] },
];

const INCOMPLETE_YAML_SAMPLES: readonly ICandidateSample[] = [
  { name: 'a missing bracket', code: 'a: [1\nb:\n  c: 1\nd', widths: [2, 0] },
  { name: 'a missing quote', code: 'a: "b\nb:\n  c: 1\nd', widths: [2, 0] },
  { name: 'a key without a colon', code: 'a:\n  b\n  c: 1\nd:\n  e: 1\nf', widths: [2, 0] },
];

/** Compute the width of each candidate from the indents of the code. */
const INCOMPLETE_MAKEFILE_SAMPLES: readonly ICandidateSample[] = [
  { name: 'a missing bracket', code: 'A = $(b\nc:\n\td\ne', widths: [1, 0] },
  { name: 'a condition without an end', code: 'ifeq (a\nb:\n\tc\nd', widths: [1, 0] },
  { name: 'a recipe without a target', code: '\ta\nb:\nc', widths: [4, 0] },
];

function measureCandidates(listCandidates: ListIndentCandidates, code: string): number[] {
  const lines = code.split('\n');
  return listCandidates(lines, lines.length - 1).map(({ baseLine, levels, columns }) => {
    const baseText = baseLine === null ? '' : lines[baseLine];
    return baseText.length - baseText.trimStart().length + levels * INDENT_WIDTH + columns;
  });
}

function defineCandidateTests(languageId: string, samples: readonly ICandidateSample[]): void {
  for (const { name, code, widths } of samples) {
    test(name, async () => {
      const listCandidates = await findCandidateLister(GRAMMAR_DIRECTORY, languageId);
      assert.ok(listCandidates, `There is no grammar for ${languageId}.`);
      assert.deepStrictEqual(measureCandidates(listCandidates, code), widths);
    });
  }
}

suite('Significant indent: Python', () => defineCandidateTests('python', PYTHON_SAMPLES));
suite('Significant indent: YAML', () => defineCandidateTests('yaml', YAML_SAMPLES));
suite('Significant indent: makefile', () => defineCandidateTests('makefile', MAKEFILE_SAMPLES));
suite('Significant indent: Markdown', () => defineCandidateTests('markdown', MARKDOWN_SAMPLES));
suite('Significant indent: makefile after an error', () =>
  defineCandidateTests('makefile', INCOMPLETE_MAKEFILE_SAMPLES));
suite('Significant indent: Python after an error', () =>
  defineCandidateTests('python', INCOMPLETE_PYTHON_SAMPLES));
suite('Significant indent: YAML after an error', () =>
  defineCandidateTests('yaml', INCOMPLETE_YAML_SAMPLES));

suite('Significant indent: other languages', () => {
  test('have no candidates', async () => {
    assert.strictEqual(await findCandidateLister(GRAMMAR_DIRECTORY, 'javascript'), null);
  });

  test('parses a file full of errors only a few times', async () => {
    const listCandidates = await findCandidateLister(GRAMMAR_DIRECTORY, 'yaml');
    const lines = Array.from({ length: 300 }, () => ['a: [1', '- "b', ' c', '}: {']).flat();
    const parseCode = Parser.prototype.parse;
    let parseCount = 0;
    Parser.prototype.parse = function (...parameters) {
      ++parseCount;
      return parseCode.apply(this, parameters);
    };
    try {
      listCandidates?.([...lines, 'd'], lines.length);
    } finally {
      Parser.prototype.parse = parseCode;
    }
    assert.ok(parseCount > 1 && parseCount < 10, `The code is parsed ${parseCount} times.`);
  });
});
