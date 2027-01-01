import * as assert from 'assert';
import * as vscode from 'vscode';
import { getBundledLanguageConfiguration } from '../../extension';

interface IOptions {
  insertSpaces?: boolean;
  tabSize?: number;
  eol?: vscode.EndOfLine;
  repeat?: number;
}

/**
 * Run the command on the text and return the result. "|" in the text is the cursor. If there are
 * two "|", the text between them is selected.
 */
async function reindent(
  language: string, text: string, options: IOptions = {}): Promise<string> {
  const document = await vscode.workspace.openTextDocument(
    { language, content: text.replace(/\|/g, '') });
  const editor = await vscode.window.showTextDocument(document);
  editor.options = {
    insertSpaces: options.insertSpaces ?? true,
    tabSize: options.tabSize ?? 4,
  };
  // The position has to be calculated before changing eol.
  const first = text.indexOf('|');
  const last = text.lastIndexOf('|');
  editor.selection = new vscode.Selection(
    document.positionAt(first), document.positionAt(last === first ? last : last - 1));
  if (options.eol) {
    await editor.edit((edit) => edit.setEndOfLine(options.eol!));
  }
  for (let i = 0; i < (options.repeat ?? 1); ++i) {
    await vscode.commands.executeCommand('emacs-tab.reindentCurrentLine');
  }
  const result = document.getText();
  if (last !== first) {
    return result;
  }
  const offset = document.offsetAt(editor.selection.active);
  return result.substring(0, offset) + '|' + result.substring(offset);
}

suite('Reindent current line', () => {
  test('moves the cursor to the first character', async () => {
    assert.strictEqual(await reindent('java', '{\n  |  foo;'), '{\n    |foo;');
  });

  test('keeps the cursor on the same character', async () => {
    assert.strictEqual(await reindent('java', '{\nfo|o;\n}'), '{\n    fo|o;\n}');
    assert.strictEqual(await reindent('java', '{\n    foo;\n    }|'), '{\n    foo;\n}|');
  });

  test('supports hard tabs (#38)', async () => {
    const options = { insertSpaces: false };
    assert.strictEqual(
      await reindent('go', 'func main() {\n|foo()\n}', options), 'func main() {\n\t|foo()\n}');
    assert.strictEqual(
      await reindent('go', 'func main() {\nfo|o()\n}', options), 'func main() {\n\tfo|o()\n}');
    assert.strictEqual(
      await reindent('go', 'func main() {\n|\tfoo()\n}', options), 'func main() {\n\t|foo()\n}');
  });

  test('does not add a new line in CRLF files (#13)', async () => {
    assert.strictEqual(
      await reindent('perl', 'if ($a) {\nfoo();|\n}\n', { eol: vscode.EndOfLine.CRLF }),
      'if ($a) {\r\n    foo();|\r\n}\r\n');
    assert.strictEqual(
      await reindent('perl', 'if ($a) {\n|\n}\n', { eol: vscode.EndOfLine.CRLF }),
      'if ($a) {\r\n    |\r\n}\r\n');
  });

  // The regular expressions of VS Code do not indent this, so it fails if no grammar is loaded.
  test('tells a type parameter from a tag with the syntax tree (#57)', async () => {
    const code = 'type A = {\n    b: <T>(\n        c: T\n    ) => void;\n';
    assert.strictEqual(
      await reindent('typescriptreact', `${code}|d: 1;\n};`), `${code}    |d: 1;\n};`);
  });

  test('indents an unfinished tag (#57)', async () => {
    for (const language of ['javascript', 'javascriptreact', 'typescriptreact']) {
      assert.strictEqual(
        await reindent(language, 'a = (\n    <b\n|c={1}'), 'a = (\n    <b\n        |c={1}');
    }
  });

  test('puts preprocessor directives at the first column (#54)', async () => {
    for (const language of ['c', 'cpp', 'objective-c']) {
      assert.strictEqual(
        await reindent(language, '{\n    a();\n    |#ifdef A'), '{\n    a();\n|#ifdef A');
      assert.strictEqual(
        await reindent(language, '{\n#ifdef A\n|b();'), '{\n#ifdef A\n    |b();');
      assert.strictEqual(
        await reindent(language, '{\n#define A \\\n  b(\n|c();'),
        '{\n#define A \\\n  b(\n    |c();');
    }
  });

  test('supports C (#37)', async () => {
    assert.strictEqual(
      await reindent('c', 'int main() {\n|return 0;\n}'), 'int main() {\n    |return 0;\n}');
  });

  test('leaves tab to VS Code in languages that the extension does not support', async () => {
    for (const language of
      ['bat', 'coffeescript', 'fsharp', 'jade', 'razor', 'shaderlab', 'sql', 'vb']) {
      assert.strictEqual(await reindent(language, '{\na|b'), '{\na   |b', language);
      assert.strictEqual(await reindent(language, '{\n|a\nb|'), '{\n    a\n    b', language);
    }
  });

  test('supports javascript and typescript', async () => {
    for (const language of ['javascript', 'typescript']) {
      assert.strictEqual(
        await reindent(language, 'const object = {\n|b: 1,'), 'const object = {\n    |b: 1,');
      assert.strictEqual(
        await reindent(language, 'const b = 1;\n    |const c = 2;'),
        'const b = 1;\n|const c = 2;');
    }
  });

  test('indents HTML in PHP (#34)', async () => {
    assert.strictEqual(
      await reindent('php', '<div class="a">\n|<p>foo</p>'), '<div class="a">\n    |<p>foo</p>');
    assert.strictEqual(
      await reindent('php', '<div>\n    <p>foo</p>\n    |</div>'),
      '<div>\n    <p>foo</p>\n|</div>');
    assert.strictEqual(
      await reindent('php', '<?php\nif ($a) {\n|foo();'), '<?php\nif ($a) {\n    |foo();');
    assert.strictEqual(
      await reindent('php', '<?php\n// @return array<string>\n|foo();'),
      '<?php\n// @return array<string>\n|foo();');
  });

  test('indents only the next statement of if without braces (#9)', async () => {
    for (const language of ['c', 'cpp', 'java', 'csharp', 'javascript']) {
      assert.strictEqual(
        await reindent(language, 'if (a(1) == 2)\n|return;'), 'if (a(1) == 2)\n    |return;');
      assert.strictEqual(
        await reindent(language, 'if (a)\n    return;\n    |foo();'),
        'if (a)\n    return;\n|foo();');
      assert.strictEqual(
        await reindent(language, 'if (a)\n    return;\n    |else'), 'if (a)\n    return;\n|else');
      assert.strictEqual(
        await reindent(language, 'for (;;)\n    if (a)\n        b();\n        |c();'),
        'for (;;)\n    if (a)\n        b();\n|c();');
      assert.strictEqual(await reindent(language, 'if (a)\n    |{'), 'if (a)\n|{');
      assert.strictEqual(
        await reindent(language, '{\n    if (a)\n        b();\n        |}'),
        '{\n    if (a)\n        b();\n|}');
    }
    assert.strictEqual(await reindent('cpp', 'if (a) b();\n|c();'), 'if (a) b();\n|c();');
  });

  // No syntax tree covers this language, so it uses the regular expressions.
  test('indents the statement after if without a syntax tree', async () => {
    const language = 'cpp_embedded_latex';
    assert.strictEqual(await reindent(language, 'if (a(1))\n|b();'), 'if (a(1))\n    |b();');
    assert.strictEqual(await reindent(language, 'if (a)\n    |{'), 'if (a)\n|{');
    assert.strictEqual(await reindent(language, 'if (a) b();\n|c();'), 'if (a) b();\n|c();');
    assert.strictEqual(
      await reindent(language, 'for (;;)\n    if (a)\n        b();\n        |c();'),
      'for (;;)\n    if (a)\n        b();\n|c();');
    assert.strictEqual(
      await reindent(language, 'for (;;)\n    if (a)\n        b();\n        |else'),
      'for (;;)\n    if (a)\n        b();\n    |else');
    assert.strictEqual(
      await reindent(language, 'if (a)\n    b();\nelse\n    c();\n    |d();'),
      'if (a)\n    b();\nelse\n    c();\n|d();');
  });

  test('aligns the stars of a comment without a syntax tree', async () => {
    assert.strictEqual(await reindent('css', '  /*\n|* a'), '  /*\n   |* a');
    assert.strictEqual(await reindent('css', '  /*\n   * a\n|* b'), '  /*\n   * a\n   |* b');
    assert.strictEqual(await reindent('css', 'a {\n    /*\n     * b\n     */\n|c'),
      'a {\n    /*\n     * b\n     */\n    |c');
  });

  test('indents by brackets in a language without a configuration (#70)', async () => {
    assert.strictEqual(await reindent('plaintext', 'foo(\n|a'), 'foo(\n    |a');
    assert.strictEqual(await reindent('plaintext', 'foo(\n    a\n    |)'), 'foo(\n    a\n|)');
    assert.strictEqual(await reindent('plaintext', '    foo\n|a'), '    foo\n    |a');
    assert.strictEqual(await reindent('plaintext', 'foo(a,\n|b'), 'foo(a,\n    |b');
    assert.strictEqual(await reindent('plaintext', 'foo(a,\n    |)'), 'foo(a,\n|)');
    assert.strictEqual(await reindent('plaintext', 'foo (a\n|b)'), 'foo (a\n|b)');
  });

  test('goes through the possible indents in a language without a configuration (#70)', async () => {
    const text = 'a\n    b\n|c';
    assert.strictEqual(await reindent('plaintext', text), 'a\n    b\n    |c');
    assert.strictEqual(await reindent('plaintext', text, { repeat: 2 }), 'a\n    b\n|c');
  });

  test('goes through the possible indents in python (#29)', async () => {
    const text = 'if foo:\n    if bar:\n        a = 1\n|b = 1';
    const expected = (indent: string) => `if foo:\n    if bar:\n        a = 1\n${indent}|b = 1`;
    assert.strictEqual(await reindent('python', text, { repeat: 1 }), expected('        '));
    assert.strictEqual(await reindent('python', text, { repeat: 2 }), expected('    '));
    assert.strictEqual(await reindent('python', text, { repeat: 3 }), expected(''));
    assert.strictEqual(await reindent('python', text, { repeat: 4 }), expected('        '));
  });

  test('goes through the possible indents in yaml (#29)', async () => {
    assert.strictEqual(
      await reindent('yaml', 'a:\n  b: 1\n|c:', { tabSize: 2, repeat: 2 }), 'a:\n  b: 1\n|c:');
  });

  test('aligns a key with the first key of an item in yaml', async () => {
    const expected = (indent: string) => `a:\n  - b:\n      c: 1\n${indent}|d:`;
    const text = expected('');
    assert.strictEqual(await reindent('yaml', text, { tabSize: 2, repeat: 2 }), expected('    '));
    assert.strictEqual(await reindent('yaml', text, { tabSize: 2, repeat: 3 }), expected('  '));
  });

  test('indents python with tabs', async () => {
    assert.strictEqual(
      await reindent('python', 'if a:\n\tif b:\n\t\tc\n|else:', { insertSpaces: false }),
      'if a:\n\tif b:\n\t\tc\n\t|else:');
  });

  test('returns to the indent of the statement after a string in several lines (#52)', async () => {
    assert.strictEqual(
      await reindent('javascript', '{\n    const a = `\nx {\n`;\n|b();'),
      '{\n    const a = `\nx {\n`;\n    |b();');
  });

  test('keeps a line in a string, but moves the cursor to its first character', async () => {
    assert.strictEqual(await reindent('javascript', '{\n    a = `\n|  b`;'), '{\n    a = `\n  |b`;');
  });

  test('does not change the indent repeatedly in other languages', async () => {
    assert.strictEqual(await reindent('cpp', '{\n|foo;', { repeat: 2 }), '{\n    |foo;');
  });
});

suite('Reindent selection (#3, #19)', () => {
  // The code of PHP starts after this tag.
  const getPrologue = (language: string) => language === 'php' ? '<?php\n' : '';

  test('reindents each line', async () => {
    for (const language of ['c', 'cpp', 'java', 'javascript', 'php']) {
      assert.strictEqual(
        await reindent(
          language, getPrologue(language) + '|if (a) {\nfoo();\n\n        bar();\n    }|'),
        getPrologue(language) + 'if (a) {\n    foo();\n\n    bar();\n}', language);
    }
  });

  test('uses the indent before the selection', async () => {
    assert.strictEqual(
      await reindent('cpp', '{\n|if (a) {\nfoo();\n}\n|}'),
      '{\n    if (a) {\n        foo();\n    }\n}');
  });

  test('returns to the original indent after arguments in several lines', async () => {
    assert.strictEqual(
      await reindent('cpp', '|foo(a,\nb);\nbar();|'), 'foo(a,\n    b);\nbar();');
  });

  test('moves a macro in several lines together (#54)', async () => {
    assert.strictEqual(
      await reindent('c', '|{\n    #define A \\\n        b(); \\\n        c()\nd();\n}|'),
      '{\n#define A \\\n    b(); \\\n    c()\n    d();\n}');
  });

  test('keeps the shape of a block comment', async () => {
    assert.strictEqual(
      await reindent('java', '{\n|/**\n* foo(a,\n* b\n*/\nbar();|\n}'),
      '{\n    /**\n     * foo(a,\n     * b\n     */\n    bar();\n}');
  });

  test('does not change the lines in a string (#52)', async () => {
    const strings: readonly [string, string][] = [
      ['javascript', '`\n  x\n      y ${a ? `\n  }` : 1}\n`;'],
      ['go', '`\n  x\n      y\n`'],
      ['java', '"""\n  x\n      y\n""";'],
      ['cpp', 'R"(\n  x\n      y\n)";'],
      ['php', '<<<EOT\n  x\n      y\n  EOT;'],
      ['rust', '"\n  x\n      y\n";'],
      ['shellscript', '"\n  x\n      y\n"'],
    ];
    for (const [language, text] of strings) {
      const name = language === 'php' ? '$a' : 'a';
      assert.strictEqual(
        await reindent(language, `${getPrologue(language)}|{\n${name} = ${text}\nb;\n}|`),
        `${getPrologue(language)}{\n    ${name} = ${text}\n    b;\n}`, language);
    }
  });

  test('reindents the HTML and the code of PHP', async () => {
    assert.strictEqual(
      await reindent(
        'php', '|<ul>\n<?php\nforeach ($a as $b) {\n?>\n<li>\n<?= $b ?>\n</li>\n<?php\n}\n?>\n</ul>|'),
      '<ul>\n    <?php\n    foreach ($a as $b) {\n        ?>\n        <li>\n            <?= $b ?>\n' +
      '        </li>\n        <?php\n    }\n    ?>\n</ul>');
  });

  test('does not change the lines in a here document (#52)', async () => {
    const text = '{\n    cat <<EOF >out\n  a\n    b\nEOF\n    foo\n}';
    assert.strictEqual(await reindent('shellscript', `|${text}|`), text);
  });

  test('moves the lines in a comment with the first line (#52)', async () => {
    assert.strictEqual(
      await reindent('c', '|{\n/* a\n     b\n   c */\nd();\n}|'),
      '{\n    /* a\n         b\n       c */\n    d();\n}');
  });

  test('indents only the next statement of if without braces', async () => {
    for (const language of ['cpp', 'java', 'javascript', 'php']) {
      assert.strictEqual(
        await reindent(language, getPrologue(language) + '|{\nif (a)\nfoo();\nbar();\n}|'),
        getPrologue(language) + '{\n    if (a)\n        foo();\n    bar();\n}', language);
    }
  });

  test('keeps relative indent in makefile', async () => {
    assert.strictEqual(
      await reindent('makefile', '|all: foo\n\tcc foo.c|', { insertSpaces: false }),
      'all: foo\n\tcc foo.c');
  });

  test('keeps relative indent in python', async () => {
    assert.strictEqual(
      await reindent('python', 'if a:\n|for b in c:\n    d()\ne()|'),
      'if a:\n    for b in c:\n        d()\n    e()');
  });

  test('keeps relative indent in a language without a configuration (#70)', async () => {
    assert.strictEqual(
      await reindent('plaintext', 'foo(\n|a:\n  b|'), 'foo(\n    a:\n      b');
  });

  test('works if the selection is in a line', async () => {
    assert.strictEqual(await reindent('cpp', '{\n|fo|o();'), '{\n    foo();');
  });
});

suite('Show the estimated indent', () => {
  const messages: string[] = [];
  const { showInformationMessage } = vscode.window;

  setup(() => {
    messages.length = 0;
    Object.assign(vscode.window, {
      showInformationMessage: async (message: string) => { messages.push(message); },
    });
  });

  teardown(() => {
    Object.assign(vscode.window, { showInformationMessage });
  });

  /** Run the command with the cursor in the last line, and return its message. */
  async function showIndent(language: string, content: string): Promise<string | undefined> {
    const document = await vscode.workspace.openTextDocument({ language, content });
    const editor = await vscode.window.showTextDocument(document);
    const { end } = document.lineAt(document.lineCount - 1).range;
    editor.selection = new vscode.Selection(end, end);
    await vscode.commands.executeCommand('emacs-tab.debugEstimateIndentLevel');
    return messages[0];
  }

  test('names the line that the indent is relative to', async () => {
    assert.strictEqual(await showIndent('javascript', 'a(\nb'), '1 level from line 1');
  });

  test('names the first column', async () => {
    assert.strictEqual(await showIndent('javascript', 'a'), '0 level from the first column');
  });

  test('names the columns of a comment', async () => {
    assert.strictEqual(
      await showIndent('javascript', '/*\n* a'), '0 level and 1 column from line 1');
  });

  test('describes a line in a string', async () => {
    assert.strictEqual(await showIndent('javascript', 'a = `\nb'), 'Keep the indent in the string');
  });

  test('describes a line in a comment', async () => {
    assert.strictEqual(await showIndent('javascript', '/* a\nb'), 'Follow line 1');
  });

  test('describes a line of HTML in PHP', async () => {
    assert.strictEqual(
      await showIndent('php', '<a>\n</a>'), 'Use the rules for the lines around the code');
  });

  test('describes a line in a language without a syntax tree', async () => {
    assert.strictEqual(await showIndent('plaintext', 'a(\nb'), 'Indent');
  });

  test('describes a line in a language with significant indent', async () => {
    assert.strictEqual(await showIndent('python', 'if a:\nb'), '1 level from line 1');
  });

  test('tells that a language is not supported', async () => {
    assert.strictEqual(await showIndent('vb', 'If a Then\nb()'), 'vb is not supported');
  });

  test('tells that no file is open', async () => {
    await vscode.commands.executeCommand('workbench.action.closeAllEditors');
    await vscode.commands.executeCommand('emacs-tab.reindentCurrentLine');
    assert.deepStrictEqual(messages, ['No editor']);
  });
});

suite('Bundled language configurations', () => {
  test('are found by language id', () => {
    for (const id of ['c', 'cpp', 'dockerfile', 'git-commit', 'ini', 'javascript', 'latex',
      'makefile', 'markdown', 'perl', 'properties', 'python', 'raku', 'typescriptreact', 'xml',
      'xsl', 'yaml']) {
      assert.ok(getBundledLanguageConfiguration(id), id);
    }
    assert.strictEqual(getBundledLanguageConfiguration('unknown'), null);
  });
});
