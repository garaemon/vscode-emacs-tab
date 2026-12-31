import * as assert from 'assert';
import { reindentLines } from './indentLines';
import {
  C_SAMPLES, C_STYLE_SAMPLES, COMMON_SAMPLES, defineSampleTests, defineStyleTests, ISample,
} from './samples';
import { createDecider } from './treeDecider';

suite('Tree indent: C and C++', () => {
  defineSampleTests(createDecider('cpp'), [
    ...COMMON_SAMPLES,
    ...C_SAMPLES,
    {
      name: 'reads a macro without a semicolon',
      code: 'A_BEGIN\nnamespace a {\nstruct B {\n    C_D(e, f)\n    int g;\n};\n}\nA_END\nint h = I_J |\n    K_L;',
    },
    {
      name: 'indents a block that no statement owns',
      code: '{\n    a();\n    {\n        b();\n    }\n}\nint c[][2] = {\n    {1, 2},\n    {3, 4},\n};',
    },
    {
      name: 'ignores a directive in a comment and in a string',
      code: 'int a;\n/*\n#if B\n*/\nauto c = R"(\n#if D\n)";\nvoid e() {\n    f();\n}',
    },
    {
      name: 'indents each branch of a nested #if',
      code: 'void a() {\n#if B\n#if C\n    if (d) {\n#else\n    if (e) {\n#endif\n        f();\n    }\n#else\n    if (g) {\n        h();\n    }\n#endif\n}',
    },
    {
      name: 'aligns the name of a function with its type',
      code: 'static int\na(int b)\n{\n    return b;\n}',
    },
    {
      name: 'indents the code after an #if without an end',
      code: 'void a() {\n#ifdef B\n    c();\n    if (d) {\n        e();',
    },
  ]);
  defineStyleTests(createDecider('cpp'), C_STYLE_SAMPLES);

  test('keeps the shape of a directive in several lines', () => {
    const decisions = createDecider('c')(['a();', '#define B \\', '  c'], 1, 2);
    assert.deepStrictEqual(decisions, [
      { kind: 'indent', baseLine: null, levels: 0, columns: 0 }, { kind: 'follow', line: 1 },
    ]);
  });
});

suite('Tree indent: C#', () => {
  defineSampleTests(createDecider('csharp'), [
    ...COMMON_SAMPLES,
    {
      name: 'puts the brace of an unfinished block below the header',
      code: 'class A\n{\n    void B()\n    {\n        if (c)\n        {',
    },
    {
      name: 'puts the bracket of a lambda below the call',
      code: 'a.B(c =>\n{\n    d();\n});\ne();',
    },
    {
      name: 'reads a switch expression and an object',
      code: 'a = b switch\n{\n    1 => c,\n    _ => new D\n    {\n        E = 1,\n        F = 2,\n    },\n};',
    },
    {
      name: 'reads the strings that have no escape',
      code: 'a = @"\\";\nb = @"c"" {";\nd = $"{e["}"]} {{";\nf = $@"\\{g}";\nh();',
    },
    {
      name: 'puts the directives at the first column, except for #region',
      code: 'class A\n{\n    #region B\n    int c;\n    #endregion\n#if D\n    void E() {\n#else\n    void F() {\n' +
        '#endif\n        g();\n    }\n}',
    },
  ]);
});

suite('Tree indent: Java', () => {
  defineSampleTests(createDecider('java'), [
    ...COMMON_SAMPLES,
    {
      name: 'indents the arms of a switch expression',
      code: 'a = switch (b) {\n    case 1 -> c;\n    case 2 -> {\n        d();\n    }\n};\ne();',
    },
    {
      name: 'indents an enum and its methods',
      code: 'enum A {\n    B(1),\n    C(2);\n\n    int d() {\n        return 1;\n    }\n}',
    },
    {
      name: 'indents the body of a class whose header has several lines',
      code: 'class A\n    implements B,\n    C {\n    @D\n    int e;\n}',
    },
  ]);
});

suite('Tree indent: Go', () => {
  defineSampleTests(createDecider('go'), [
    {
      name: 'puts case at the depth of switch',
      code: 'switch a := b.(type) {\ncase int,\n    string:\n    c()\ndefault:\n    d()\n}\ne()',
    },
    {
      name: 'reads the semicolons of a header',
      code: 'switch a := b(); a {\ncase 1:\n    for i := 0; i < 1; i++ {\n        c()\n    }\n}',
    },
    {
      name: 'indents the body after a condition in several lines',
      code: 'if a ||\n    b {\n    c()\n}\nd()',
    },
    {
      name: 'puts a label one level less deep',
      code: 'func a() {\n    b()\nc:\n    for {\n        break c\n    }\n}',
    },
    {
      name: 'indents the elements of a literal',
      code: 'a := []B{\n    {C: 1, D: 2},\n    {\n        C: 3,\n    },\n}\ne()',
    },
  ]);
});

suite('Tree indent: Rust', () => {
  defineSampleTests(createDecider('rust'), [
    {
      name: 'indents the arms of match',
      code: 'match a {\n    B(c) if c > 1 => d(),\n    E { f }\n    | G { f } => {\n        h();\n    }\n    _ => i,\n}',
    },
    {
      name: 'puts where at the depth of the function',
      code: "fn a<'b, T>(c: &'b T) -> D\nwhere\n    T: E,\n    D: F,\n{\n    g();\n}",
    },
    {
      name: 'reads nested comments and raw strings',
      code: '/* { /* { */ { */\na(r##"{"#"##);\nb(\'{\');\nc();',
    },
    {
      name: 'indents a method chain',
      code: 'let a = b\n    .c(|d| {\n        e(d)\n    })\n    .f()?;\ng();',
    },
  ]);
});

suite('Tree indent: PHP', () => {
  const inPhp = ({ name, code }: ISample): ISample => ({ name, code: `<?php\n${code}` });
  defineSampleTests(createDecider('php'), [
    ...COMMON_SAMPLES.map(inPhp),
    {
      name: 'indents an unfinished "if" that ends with a word',
      code: '<?php\nfunction a() {\n    if ($b):\n        c();\n    elseif ($d):',
    },
    {
      name: 'indents the body after an unfinished "else:"',
      code: '<?php\nfunction a() {\n    if ($b):\n        c();\n    else:\n        d();',
    },
    {
      name: 'indents the statements that end with a word',
      code: '<?php\nif ($a):\n    b();\nelseif ($c):\n    foreach ($d as $e):\n        f();\n    endforeach;\n' +
        'else:\n    g();\nendif;\nh();',
    },
    {
      name: 'reads the end tag in a comment, and an attribute',
      code: '<?php\n// a ?>\n<p>don\'t</p>\n<?php\n#[B(1)]\nc();',
    },
    {
      name: 'reads a here document',
      code: "<?php\na(<<<EOT\n{ ' EOTA\nEOT, 1);\nb();",
    },
  ]);

  defineStyleTests(createDecider('php'), [{
    name: 'follows the tag after HTML',
    code: '<?php\nif ($a) {\n    ?>\n    <p>\n    <?php\n    b();',
  }]);

  test('leaves HTML to the caller', () => {
    const [decision] = createDecider('php')(['<?php a(); ?>', '<p>'], 1, 1);
    assert.deepStrictEqual(decision, { kind: 'unknown' });
  });

  test('leaves the first tag after HTML to the caller', () => {
    const [decision] = createDecider('php')(['<ul>', '<?php', 'a();'], 1, 1);
    assert.deepStrictEqual(decision, { kind: 'unknown' });
  });
});

suite('Tree indent: shell scripts', () => {
  defineSampleTests(createDecider('shellscript'), [
    {
      name: 'indents if, elif, and else',
      code: 'if a; then\n    b\nelif c\nthen\n    d\nelse # e\n    f\nfi\ng',
    },
    {
      name: 'indents loops after a pipe',
      code: 'a | while read -r b; do\n    c\ndone | d\ne',
    },
    {
      name: 'indents the clauses of case',
      code: 'case $a in\n    -b | --c)\n        d\n        ;;\n    "e)") f ;;\n    (g)\n        h ;;\nesac\ni',
    },
    {
      name: 'reads case in one line',
      code: 'case $a in *b*) c ;; esac\nd',
    },
    {
      name: 'indents a command that continues after a line break',
      code: 'a \\\n    -b \\\n    -c\nd &&\n    e\nf |\n    g\nh',
    },
    {
      name: 'reads keywords as words in arguments',
      code: 'echo if\necho case a in\necho {\necho done\na=do\nb',
    },
    {
      name: 'indents the body after a pattern in several lines',
      code: 'case $a in\n    -b | \\\n        -c)\n        d\n        ;;\nesac',
    },
    {
      name: 'puts a comment before else in the body',
      code: 'if a &&\n    b; then\n    c\n    # d\nelse\n    # e\n    f\nfi',
    },
    {
      name: 'indents an unfinished ";;" with the body',
      code: 'a() {\n    case $b in\n        c)\n            d\n            ;',
    },
    {
      name: 'puts elif at the depth of an unfinished if',
      code: 'a() {\n    if b; then\n        c\n    elif d',
    },
    {
      name: 'reads quotes in an expansion in quotes',
      code: 'a="$(b "${c:-"}"}" \')\')"\nd=$((1 << 2))\ne=${#f}\ng',
    },
  ]);

  test('ignores the indent of a pattern without its text', () => {
    const lines = ['case a in', '    )', '    {'];
    assert.deepStrictEqual(reindentLines(createDecider('shellscript'), lines), lines);
  });

  test('reads here documents', () => {
    const lines = ['a <<B', 'if {', '"', 'B', 'cat <<-\'C\' | d', '\tC', 'e'];
    assert.deepStrictEqual(
      createDecider('shellscript')(lines, 0, 6).map(({ kind }) => kind),
      ['indent', 'keep', 'keep', 'keep', 'indent', 'keep', 'indent']);
  });

  test('changes the second of two here documents in one line, see #93', () => {
    const lines = ['a <<B <<-\'C\'', 'if {', 'B', 'if {', 'C'];
    const [, firstText, , secondText] = createDecider('shellscript')(lines, 0, 4);
    assert.deepStrictEqual([firstText.kind, secondText.kind], ['keep', 'indent']);
  });

  test('takes "if" after a block between two pipes for an argument, see #93', () => {
    const lines = ['while a; do', 'b | {', 'c', '} | d', 'if e &&', 'f; then', 'g', 'fi', 'done'];
    const decision = createDecider('shellscript')(lines, 0, 8)[4];
    assert.deepStrictEqual(decision, { kind: 'indent', columns: 0, baseLine: 1, levels: 1 });
  });
});
