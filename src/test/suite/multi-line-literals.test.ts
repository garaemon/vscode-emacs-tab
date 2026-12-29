import * as assert from 'assert';
import { foldMultiLineLiterals } from '../../multi-line-literals';

const C_COMMENTS = { lineComment: '//', blockComment: ['/*', '*/'] as [string, string] };

function fold(languageId: string, text: string): readonly string[] {
  return foldMultiLineLiterals(text.split('\n'), languageId, C_COMMENTS).codeLines;
}

suite('Fold multi-line literals', () => {
  test('moves the code after a string to its first line', () => {
    assert.deepStrictEqual(fold('go', 'foo(`\na\n`, b)\nc'), ['foo("", b)', '', '', 'c']);
  });

  test('folds the expressions in a template', () => {
    assert.deepStrictEqual(fold('javascript', 'a = `${b(`}\n`)}\n`;'), ['a = "";', '', '']);
  });

  test('folds a comment', () => {
    assert.deepStrictEqual(fold('c', 'a; /* b\n c */ d;\ne;'), ['a;  d;', '', 'e;']);
  });

  test('keeps a comment whose lines start with "*"', () => {
    const lines = ['/**', ' * a', ' */', 'b;'];
    assert.deepStrictEqual(fold('java', lines.join('\n')), lines);
  });

  test('ignores delimiters in other literals', () => {
    for (const line of ['"`"', "'`'", '// `', '/* ` */', 'a = /[`/]`/;', '"/*"']) {
      const lines = [line, 'a', '`b`', '/* c */'];
      assert.deepStrictEqual(fold('javascript', lines.join('\n')), lines, line);
    }
  });

  test('ignores a string without the end', () => {
    assert.deepStrictEqual(fold('javascript', 'a = `\nb'), ['a = `', 'b']);
  });

  test('does not take a lifetime in rust for a string', () => {
    const lines = ["fn f<'a>(x: &'a str) {", '"b"'];
    assert.deepStrictEqual(fold('rust', lines.join('\n')), lines);
  });

  test('folds here documents', () => {
    const { codeLines, literalLines } = foldMultiLineLiterals(
      ['a <<A <<-"B" | c', "it's", 'A', '\tB', 'd $# "e"'], 'shellscript', { lineComment: '#' });
    assert.deepStrictEqual(codeLines, ['a <<A <<-"B" | c', '', '', '', 'd $# "e"']);
    assert.deepStrictEqual([...literalLines.keys()], [1, 2, 3]);
  });

  test('ignores quotes in HTML of php', () => {
    const lines = ["<p>don't</p>", '<?php a(); ?>', "<p>don't</p>", '<?php b();'];
    assert.deepStrictEqual(fold('php', lines.join('\n')), lines);
  });
});
