import * as assert from 'assert';
import { performance } from 'perf_hooks';
import { findParser } from '../../syntax/parsers';
import { reindentLines } from './indentLines';
import { COMMON_SAMPLES, defineSampleTests } from './samples';
import { createDecider, GRAMMAR_DIRECTORY } from './treeDecider';

for (const languageId of ['javascript', 'typescript', 'typescriptreact']) {
  suite(`Tree indent: common syntax in ${languageId}`, () => {
    defineSampleTests(createDecider(languageId), COMMON_SAMPLES);
  });
}

suite('Tree indent: JavaScript and TypeScript', () => {
  defineSampleTests(createDecider('typescript'), [
    {
      name: 'indents the members of a union (#53)',
      code: 'type Foo =\n    | Bar\n    | { a: 1 };\nlet a;',
    },
    {
      name: 'indents the members of a class after a header in several lines',
      code: 'class A<T = B>\n    extends C {\n    d = 1;\n    *e() {\n        f();\n    }\n}',
    },
    {
      name: 'indents a conditional expression',
      code: 'const a = b ?\n    c :\n    d;\nconst e = {\n    f: g\n        ? h\n        : i,\n    j,\n};',
    },
    {
      name: 'indents a body after an arrow',
      code: 'const a = (b) =>\n    c(b);\nd(() => {\n    e();\n}, () => {\n    f();\n});\ng();',
    },
    {
      name: 'ends a statement without a semicolon',
      code: 'function a() {\n    const b = c\n    d()\n    e++\n    return\n}',
    },
    {
      name: 'reads a regular expression',
      code: "{\n    a = b.replace(/['\"{(/]/g, c) / d;\n    e(/[(]/);\n    f = g / h / (i);\n}",
    },
    {
      name: 'indents type arguments',
      code: 'type A = B<\n    C,\n    D\n>;\nlet e;',
    },
    {
      name: 'indents type parameters of an arrow function',
      code: 'const a = <\n    B,\n    C\n>(d: B) => {\n    e();\n};\nf();',
    },
    {
      name: 'reads a semicolon in front of a bracket',
      code: '{\n    ;[a, b] = [b, a]\n    ;[c, d] = [d, c]\n}',
    },
    {
      name: 'indents a union in type arguments',
      code: 'a<\n    | B\n    | C\n>();',
    },
    {
      name: 'indents the members of a type after an operator',
      code: 'const a = b<\n    C &\n        D & {\n            e: 1;\n        }\n>();',
    },
    {
      name: 'puts a comment after a statement without a semicolon',
      code: 'type A = (b: C) => D<C>\n\n// e\ntype F = G',
    },
    {
      name: 'puts a comment before a label in the case above',
      code: 'switch (a) {\n    case 1:\n        // b\n    case 2:\n        c();\n        // d\n}',
    },
    {
      name: 'treats default as a name outside switch',
      code: 'const a = {\n    default: 1,\n    case: 2,\n};\nexport default {\n    b,\n};',
    },
  ]);

  test('indents an expression with thousands of lines', function() {
    this.timeout(30000);
    const lines = ['a = b +', ...Array.from({ length: 2000 }, () => '    c +'), '    d'];
    const lastLine = lines.length - 1;
    for (const brokenLines of [lines, [...lines, '}']]) {
      assert.deepStrictEqual(createDecider('typescript')(brokenLines, lastLine, lastLine), [
        { kind: 'indent', baseLine: lastLine - 1, levels: 0, columns: 0 }]);
    }
  });

  test('does not touch a template, but indents the code in it', () => {
    const lines = ['{', 'a = `', '  b {', '  ${c(', 'd)}', 'e`;', 'f();', '}'];
    assert.deepStrictEqual(reindentLines(createDecider('typescript'), lines), [
      '{', '    a = `', '  b {', '  ${c(', '      d)}', 'e`;', '    f();', '}']);
  });
});

suite('Tree indent: JSX', () => {
  defineSampleTests(createDecider('typescriptreact'), [
    {
      name: 'indents the children of an element (#57)',
      code: 'const a = (\n    <div>\n        <p>b</p>\n        <c.D />\n    </div>\n);\ne();',
    },
    {
      name: 'indents nested elements and fragments (#57)',
      code: 'return <>\n    <a>\n        <b>\n            c\n        </b>\n    </a>\n</>;\nd();',
    },
    {
      name: 'indents attributes in several lines (#57)',
      code: 'a(\n    <b\n        c="d"\n        {...e}\n        f\n    >\n        g\n    </b>,\n' +
        '    <h\n        i={1}\n    />\n);',
    },
    {
      name: 'indents attributes after one in the first line (#57)',
      code: '<a b={1}\n    c={2}\n    d>\n    e\n</a>;\nf();',
    },
    {
      name: 'indents code in braces (#57)',
      code: '<a b={{\n    c: 1,\n    d: 2,\n}}>\n    {e.map((f) => (\n        <g key={f}>\n            {f}\n' +
        '        </g>\n    ))}\n    {h && <i>\n        j\n    </i>}\n    k\n</a>;',
    },
    {
      name: 'indents an expression in braces that an operator splits',
      code: '<a\n    b={\n        c +\n        d\n    }>\n    {e &&\n        f}\n</a>;',
    },
    {
      name: 'indents an element in an attribute (#57)',
      code: '<a b=<c>\n    d\n</c>>\n    e\n</a>;\nf();',
    },
    {
      name: 'indents an element in a conditional expression (#57)',
      code: 'return a ? (\n    <b />\n) : (\n    <c>\n        d\n    </c>\n);',
    },
    {
      name: 'ignores quotes, brackets, comments, and keywords in the text of an element (#57)',
      code: "<a>\n    if it's ( [ http://b `\n    else do\n    c /* d\n    {/* } </a> */}\n    e\n</a>;\nf();",
    },
    {
      name: 'reads comments and strings in a tag (#57)',
      code: '<a // >\n    b="{\'>"\n    /* > */\n    c=\'"\'\n>\n    d\n</a>;\ne();',
    },
    {
      name: 'reads type arguments in a tag (#57)',
      code: '<A<B<c>> d={1}>\n    e\n</A>;\nf();',
    },
    {
      name: 'does not take a type parameter for a tag',
      code: 'const a = <T,>(b: T) => b;\nconst c = <T extends D>(e: T) => {\n    f();\n};\n' +
        'const g = <T = string,>(h: T) => h;\ntype I = <T>(j: T) => void;\nk();',
    },
    {
      name: 'does not take a comparison for a tag',
      code: 'if (a <b && c> d) {\n    e();\n}\nf = g <h;\ni();',
    },
    {
      name: 'leaves an unclosed element with the block around it',
      code: 'function a() {\n    return (\n        <b>\n            <c>\n}\nd();',
    },
  ]);

  test('does not touch an attribute that is a string in several lines', () => {
    const lines = ['<a', 'b="c', '  d">', 'e', '</a>;'];
    assert.deepStrictEqual(reindentLines(createDecider('typescriptreact'), lines), [
      '<a', '    b="c', '  d">', '    e', '</a>;']);
  });
});

suite('Tree indent: TypeScript', () => {
  defineSampleTests(createDecider('typescript'), [
    {
      name: 'does not take a type assertion for a tag',
      code: 'const a = <B>c;\nd(<E>f, <G>{\n    h: 1,\n});\ni();',
    },
  ]);
});

suite('Tree indent: declarations', () => {
  defineSampleTests(createDecider('typescript'), [
    {
      name: 'keeps the depth after a decorator',
      code: '@A()\nclass B {\n    @C\n    d() {\n        e();\n    }\n}',
    },
    {
      name: 'puts a brace in a line of its own at the depth of the statement',
      code: 'function a(b,\n    c)\n{\n    if (b)\n    {\n        c();\n    }\n}',
    },
    {
      name: 'puts a comment before else at the depth of the statement',
      code: 'if (a) {\n    b();\n}\n// c\nelse {\n    d();\n}',
    },
  ]);

  test('keeps the shape of a comment without stars', () => {
    const lines = ['{', '/* a', '     b', '', '   c */', 'd();', '}'];
    assert.deepStrictEqual(reindentLines(createDecider('typescript'), lines), [
      '{', '    /* a', '         b', '', '       c */', '    d();', '}']);
  });
});

suite('Tree indent: code that ends too early', () => {
  test('aligns the stars of a comment without its end', () => {
    const lines = ['{', 'a();', '/**', '* b {', '', '* c'];
    assert.deepStrictEqual(reindentLines(createDecider('typescript'), lines), [
      '{', '    a();', '    /**', '     * b {', '', '     * c']);
  });

  test('aligns a blank line in a comment without its end', () => {
    assert.deepStrictEqual(createDecider('typescript')(['/**', ' * a', ''], 2, 2), [
      { kind: 'indent', baseLine: 1, levels: 0, columns: 0 }]);
  });

  test('does not touch a template without its end', () => {
    const lines = ['{', 'a = `', '  b {', '    ${c} (', 'd'];
    assert.deepStrictEqual(reindentLines(createDecider('typescript'), lines), [
      '{', '    a = `', '  b {', '    ${c} (', 'd']);
  });

  defineSampleTests(createDecider('typescriptreact'), [
    { name: 'indents a body after if', code: '{\n    if (a(b))\n        c(' },
    { name: 'indents a body after else', code: '{\n    if (a)\n        b();\n    else\n        c(' },
    {
      name: 'finds the if of else',
      code: '{\n    if (a)\n        if (b)\n            c();\n        else\n            d();\n    else\n        e(',
    },
    {
      name: 'ends a body without braces after one statement',
      code: '{\n    if (a)\n        while (b)\n            c();\n    d(',
    },
    {
      name: 'ends a body without braces that is not finished',
      code: '{\n    if (a)\n        b();\n    else if (c)\n        d();\n    e = {\n        f: [',
    },
    { name: 'indents a body after for', code: '{\n    for (;;)\n        a(' },
    { name: 'indents a body after do', code: '{\n    do\n        a(' },
    { name: 'indents arguments', code: 'a(b, {\n    c: [\n        d,\n        e' },
    { name: 'closes a bracket', code: '{\n    a(b, {\n        c\n    });\n    d(' },
    { name: 'indents type arguments', code: '{\n    a = new B<\n        C,\n        D' },
    { name: 'indents a union in type arguments', code: '{\n    a = b<\n        | C\n        | D' },
    {
      name: 'indents the body of case',
      code: '{\n    switch (a) {\n        case 1:\n            b();\n        case 2:\n            c(',
    },
    { name: 'puts default at the depth of case', code: 'switch (a) {\n    case 1:\n        b();\n    default' },
    { name: 'indents the lines after an operator', code: '{\n    a = b +\n        c +\n        d(' },
    { name: 'indents a method chain', code: '{\n    a\n        .b()\n        .c(' },
    {
      name: 'aligns the lines of a condition',
      code: '{\n    if (\n        a &&\n        b ||\n        c(',
    },
    {
      name: 'aligns the lines of an expression in an attribute',
      code: '{\n    a = <b\n        c={\n            d +\n            e(',
    },
    {
      name: 'indents the lines after an unfinished tag',
      code: '{\n    a = <b c="d">\n        <e f={g(\n            h',
    },
    {
      name: 'closes an element after an unfinished one',
      code: 'a = (\n    <b>\n        <c>\n            {d(\n        </c>\n        {e(',
    },
    { name: 'indents attributes', code: '{\n    a = <b\n        c={1}\n        d="e"\n        f' },
    { name: 'closes a tag', code: '{\n    a = <b\n        c={1}\n    >\n        <d />\n        e {f(' },
    { name: 'indents children', code: '{\n    a = <b>\n        <c>\n            d\n            {e(' },
    {
      name: 'indents after an element that ends',
      code: '{\n    a = <b>\n        <c>\n            d\n        </c>\n        <e\n            f\n        />\n        {g(',
    },
  ]);
});

suite('Tree indent: speed', () => {
  const lineCount = 5000;
  // The work took over 3 seconds when each line read the whole list, and takes about 0.1 now.
  const maxMilliseconds = 1500;

  function measureDecisions(lines: readonly string[]): number {
    const decideIndents = createDecider('typescript');
    const startTime = performance.now();
    decideIndents(lines, 0, lines.length - 1);
    return performance.now() - startTime;
  }

  test('decides a long list in linear time', () => {
    const lines = ['const a = [', ...Array<string>(lineCount).fill('{ b: [1] },'), '];'];
    assert.ok(measureDecisions(lines) < maxMilliseconds);
  });

  test('decides a long list without its end in linear time', () => {
    const lines = ['f([', ...Array<string>(lineCount).fill('{ b: 1 },')];
    assert.ok(measureDecisions(lines) < maxMilliseconds);
  });

  test('parses code with an error only once', async () => {
    const parser = await findParser(GRAMMAR_DIRECTORY, 'typescript');
    assert.ok(parser);
    const parseCode = parser.parse;
    let parseCount = 0;
    parser.parse = (...parameters) => {
      ++parseCount;
      return parseCode.apply(parser, parameters);
    };
    try {
      createDecider('typescript')(['/* a */', 'b = `c`;', 'if (d(e {', 'f();'], 3, 3);
    } finally {
      parser.parse = parseCode;
    }
    assert.strictEqual(parseCount, 1);
  });
});
