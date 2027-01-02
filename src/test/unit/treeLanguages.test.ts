import * as assert from 'assert';
import { reindentLines } from './indentLines';
import {
  C_SAMPLES, C_STYLE_SAMPLES, COMMON_SAMPLES, CPP_SAMPLES, defineSampleTests, defineStyleTests, ISample,
} from './samples';
import { createDecider } from './treeDecider';

suite('Tree indent: C and C++', () => {
  defineSampleTests(createDecider('cpp'), [
    ...COMMON_SAMPLES,
    ...C_SAMPLES,
    ...CPP_SAMPLES,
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

suite('Tree indent: Dart', () => {
  defineSampleTests(createDecider('dart'), [
    {
      name: 'indents an unfinished clause',
      code: 'class A {\n    void b(C c) {\n        switch (d) {\n            case E.f:\n                g(',
    },
    {
      name: 'indents an unfinished class with a header in several lines',
      code: 'abstract class A<B>\n        implements C<B> {\n    void d(',
    },
    {
      name: 'indents the body of case',
      code: 'void f() {\n    switch (a) {\n        case 1:\n            b();\n        default:\n            c();\n    }\n}',
    },
    {
      name: 'indents cascades one level and other operators two levels',
      code: 'a\n    ..b()\n    ..c();\nd = e\n        .f()\n        .g();',
    },
    {
      name: 'indents named parameters',
      code: 'A b({\n    int c = 1,\n    int d = 2,\n}) {\n    e();\n}',
    },
    {
      name: 'reads the code in a string',
      code: "a = '${b ? '}' : \"{\"}';\nc = r'\\';\nd();",
    },
  ]);
});

suite('Tree indent: Swift', () => {
  defineSampleTests(createDecider('swift'), [
    {
      name: 'puts the case of an enum in its braces',
      code: 'enum A {\n    case b\n    case c(D)\n}',
    },
    {
      name: 'indents the case of an unfinished enum',
      code: 'import A\nenum B {\n    case',
    },
    {
      name: 'ends a statement with an optional type',
      code: 'class A: B {\n    var c: (() -> Void)?\n    var d: E?\n    deinit {',
    },
    {
      name: 'indents the body of an unfinished guard with several conditions',
      code: 'func a() {\n    guard let b = c,\n        let d = e else {\n        f(',
    },
    {
      name: 'indents the body of an unfinished protocol',
      code: 'protocol A {\n    var b: C { get }',
    },
    {
      name: 'puts a label after an empty clause at the depth of switch',
      code: 'switch a {\ncase .b:\ncase .c:\n    d()\n}',
    },
    {
      name: 'puts case at the depth of switch',
      code: 'switch a {\ncase .b(let c) where c > 1:\n    d()\n@unknown default:\n    break\n}\ne()',
    },
    {
      name: 'indents the body after a list of conditions',
      code: 'if let a = b,\n    let c = d {\n    e()\n}\nf()',
    },
    {
      name: 'indents a closure with parameters (#58)',
      code: 'a.b { c in\n    d(c)\n}\ne { [weak self] in\n    f()\n}\ng()',
    },
    {
      name: 'reads the code in a string',
      code: 'a = "\\(b["{"]) {"\nc = #"\\"#\nd()',
    },
  ]);
});

suite('Tree indent: Groovy', () => {
  defineSampleTests(createDecider('groovy'), [
    {
      name: 'reads "else" after a semicolon',
      code: 'for (a in b)\n    if (c)\n        d();\n    else if (e)\n        f();\n    else\n        g();\nh();',
    },
    {
      name: 'indents a chain of closures',
      code: 'def a() {\n    return [1, 2]\n        .collect { it * 2 }\n        .findAll { it > 1 }\n        .join(1)\n}',
    },
    {
      name: 'indents a closure with parameters (#58)',
      code: 'a.each { b, c ->\n    d()\n}\ne()',
    },
    {
      name: 'indents the arguments of a call without parentheses',
      code: 'a b: 1,\n    c: 2\nd()',
    },
    {
      name: 'reads a regular expression',
      code: 'if (a =~ /[{"]/) {\n    b()\n}\nc()',
    },
  ]);
});

suite('Tree indent: Objective-C', () => {
  defineSampleTests(createDecider('objective-c'), [
    ...C_SAMPLES,
    {
      name: 'puts methods at the depth of the class',
      code: '@interface A : B {\n    int c;\n}\n@property int d;\n- (void)e;\n@end\n@implementation A\n' +
        '- (void)e {\n    [self f];\n}\n+ (int)g\n{\n    return 1;\n}\n@end',
    },
    {
      name: 'puts an unfinished method at the depth of the class',
      code: '@implementation A\n- (void)b {\n    c();\n}\n- (void',
    },
    {
      name: 'indents a block and a message in several lines',
      code: '[a b:c\n    d:e];\n[a b:^{\n    c();\n}];\nd(e, ^(int f) {\n    g();\n});',
    },
    {
      name: 'indents literals and control blocks',
      code: 'a = @{\n    @"b" : @[\n        @1,\n    ],\n};\n@try {\n    c();\n} @catch (D *d) {\n    e();\n}',
    },
  ]);
  defineStyleTests(createDecider('objective-c'), C_STYLE_SAMPLES);
});

suite('Tree indent: CSS, SCSS and Less', () => {
  defineSampleTests(createDecider('css'), [
    {
      name: 'indents blocks, and aligns selectors',
      code: '.a,\n.b > c {\n    d: e;\n}\n@media (f: 1px) {\n    .g {\n        h: i;\n    }\n}',
    },
    {
      name: 'aligns the steps of an animation',
      code: '@keyframes a {\n    from,\n    50% {\n        b: c;\n    }\n    to {\n        b: d;\n    }\n}',
    },
    {
      name: 'indents a value in several lines',
      code: 'a {\n    b: c(\n        1,\n        2\n    );\n    d: e 1s,\n        f 2s;\n    g: h;\n}',
    },
    {
      name: 'indents the code after a property without a value',
      code: 'a {\n    b\n}\n\n.c {\n    d: e;\n}',
    },
  ]);
  defineSampleTests(createDecider('scss'), [
    {
      name: 'indents nested rules',
      code: '@mixin a($b) {\n    .c {\n        &:hover {\n            @include d;\n        }\n    }\n}',
    },
    {
      name: 'indents @if and @else',
      code: 'a {\n    @if $b == c {\n        d: e;\n    } @else {\n        d: f;\n    }\n}',
    },
    {
      name: 'aligns the lines of a comment with ///',
      code: '/// a\n/// @b c\n$d: e;\n\n/// f\n/// g\n@mixin h {\n    i: j;\n}',
    },
    {
      name: 'indents a map',
      code: '$a: (\n    b: 1,\n    c: (\n        d: 2,\n    ),\n);\n$e: f;',
    },
  ]);
  defineSampleTests(createDecider('less'), [
    {
      name: 'indents the code after a variable and a call of a mixin',
      code: '@a: 1px;\n.b(@c: 2px) {\n    d: @c;\n}\n.e {\n    .b(3px);\n    f: @a;\n    &:hover {\n        g: h;\n    }\n}',
    },
    {
      name: 'indents a mixin with a condition',
      code: '.a() when (@b = 1) {\n    c: d;\n}\n.e {\n    f: g;\n}',
    },
  ]);
});

suite('Tree indent: JSON', () => {
  defineSampleTests(createDecider('jsonc'), [
    {
      name: 'indents objects and arrays',
      code: '{\n    "a": [\n        1,\n        {\n            "b": {}\n        }\n    ],\n    "c": 2\n}',
    },
    {
      name: 'reads comments and a comma at the end',
      code: '{\n    // {\n    "a": [\n        1, /* [ */\n        2,\n    ],\n    "b": 3,\n}',
    },
    {
      name: 'indents the lines after a missing comma',
      code: '{\n    "a": {\n        "b": 1\n        "c": 2\n    }\n    "d": 3\n}',
    },
  ]);
});

suite('Tree indent: Lua', () => {
  defineSampleTests(createDecider('lua'), [
    {
      name: 'indents each kind of block',
      code: 'if a then\n    b()\nelseif c then\n    d()\nelse\n    e()\nend\nrepeat\n    f()\nuntil g\ndo\n    h()\nend\ni()',
    },
    {
      name: 'indents functions in tables and in calls',
      code: 'local a = {\n    b = function(c)\n        return c\n    end,\n    d = 1,\n}\na.b(function()\n    e()\nend)\nf()',
    },
    {
      name: 'indents a statement in several lines',
      code: 'local a = b\n    and c\n    or d\nlocal e = "f" ..\n    "g"\nh:i()\n    :j()\nk()',
    },
    {
      name: 'indents unfinished blocks',
      code: 'function a:b(c)\n    for _, d in ipairs(c) do\n        if d then\n            e()\n        else\n            f({',
    },
    {
      name: 'does not read a keyword at the start of a name',
      code: 'do\n    ending = 1\n    until_then = 2\nend',
    },
  ]);
});

suite('Tree indent: Julia', () => {
  defineSampleTests(createDecider('julia'), [
    {
      name: 'does not indent the body of a module',
      code: 'module A\nusing B\nmutable struct C\n    d::E\nend\nend',
    },
    {
      name: 'indents each kind of block',
      code: 'if a\n    b()\nelseif c\n    d()\nelse\n    e()\nend\ntry\n    f()\ncatch g\n    h()\nfinally\n    i()\nend\nj',
    },
    {
      name: 'indents functions in calls',
      code: 'a(b) do c\n    d(\n        c,\n    )\nend\ne = map([\n    1,\n]) do f\n    f\nend',
    },
    {
      name: 'indents a statement in several lines',
      code: 'a = b +\n    c\nd(e) =\n    f(e)\ng = h ?\n    i :\n    j\nk',
    },
    {
      name: 'reads "end" in brackets as an index',
      code: 'for a in b[2:end]\n    c\nend\nd',
    },
    {
      name: 'indents unfinished blocks',
      code: 'function a(b)\n    for c in b\n        if c\n            d()\n        else\n            e([',
    },
    {
      name: 'indents the first line after an unfinished else',
      code: 'function a(b)\n    if b\n        c()\n    else\n        d()',
    },
  ]);
});

suite('Tree indent: Clojure', () => {
  defineSampleTests(createDecider('clojure'), [
    {
      name: 'indents a body by two columns',
      code: '(defn a\n  "literal"\n  [b]\n  (when b\n    (c/with-d [e f]\n      (g))))\n(h)',
    },
    {
      name: 'aligns a body that starts behind the name',
      code: '(do (a)\n    (b))\n(do\n  (a)\n  (b))',
    },
    {
      name: 'aligns the arguments of a function',
      code: '(a b\n   c\n   (d\n    e))\n(:f g\n    h)\n((i)\n j)',
    },
    {
      name: 'aligns the elements of a collection',
      code: '(let [a {:b 1\n         :c 2}\n      d #{1\n          2}]\n  a)',
    },
    {
      name: 'indents methods',
      code: '(defrecord A [b]\n  C\n  (d [this]\n    b))\n(letfn [(e [f]\n          f)]\n  (e 1))',
    },
    {
      name: 'puts a bracket of its own below the opening one',
      code: '(a\n b\n)\n[\n c\n]',
    },
    {
      name: 'indents unfinished lists',
      code: '(defn a [b]\n  (let [c (d b\n             e)\n        f',
    },
  ]);
});

suite('Tree indent: Dockerfile', () => {
  defineSampleTests(createDecider('dockerfile'), [
    {
      name: 'indents the lines after a backslash',
      code: 'FROM a AS b\nRUN c && \\\n    # d\n    e \\\n    && f\nENV G=h \\\n    I=j\nCMD ["k", \\\n    "l"]\n# m\nEXPOSE 1',
    },
    {
      name: 'indents the line after an unfinished instruction',
      code: 'FROM a\nRUN b && \\\n    c \\\n    d',
    },
  ]);
});

suite('Tree indent: R', () => {
  defineSampleTests(createDecider('r'), [
    {
      name: 'indents functions, blocks and calls',
      code: 'a <- function(b,\n    c = 1) {\n    if (b) {\n        d()\n    } else {\n        e(\n            c\n        )\n    }\n}\nf',
    },
    {
      name: 'indents a body without braces',
      code: 'if (a)\n    b()\nfor (c in d)\n    e(c)\nwhile (f)\n    g()\nrepeat\n    h()\ni()',
    },
    {
      name: 'indents a chain of pipes',
      code: 'a %>%\n    b() %>%\n    c(function(d) {\n        d\n    })\ne |>\n    f()\ng',
    },
    {
      name: 'indents an unfinished chain in a block',
      code: 'a <- function(b) {\n    b %>%\n        c() %>%\n        d(',
    },
  ]);
});

suite('Tree indent: Ruby', () => {
  defineSampleTests(createDecider('ruby'), [
    {
      name: 'indents classes, methods and blocks',
      code: 'module A\n    class B < C\n        private\n\n        def d(e)\n            e.each do |f|\n                f\n            end\n        end\n    end\nend',
    },
    {
      name: 'indents each kind of condition',
      code: 'if a\n    b\nelsif c\n    d\nelse\n    e\nend\nunless f\n    g\nend\nh if i\nuntil j\n    k\nend',
    },
    {
      name: 'puts "when" and "in" at the depth of "case"',
      code: 'case a\nwhen 1, 2\n    b\nwhen 3 then c\nelse\n    d\nend\ncase e\nin [f]\n    f\nend',
    },
    {
      name: 'puts "rescue" at the depth of the method or the block',
      code: 'def a\n    b\nrescue C => d\n    e\nelse\n    f\nensure\n    g\n    h\nend\ni do\n    j\nrescue K\n    l\nend\nbegin\n    m\nrescue\n    n\nend',
    },
    {
      name: 'indents a chain and an expression in several lines',
      code: 'a = b\n    .c\n    .d { |e| e }\nf = g &&\n    h\ni j: 1,\n    k: 2\nl',
    },
    {
      name: 'indents unfinished blocks',
      code: 'class A\n    def b\n        c.each do |d|\n            if d\n                e(',
    },
  ]);

  test('keeps the lines of a here document', () => {
    const lines = ['def a', '    b <<~C', '  d {', '    C', '    e', 'end'];
    assert.deepStrictEqual(reindentLines(createDecider('ruby'), lines), lines);
  });
});

suite('Tree indent: Perl', () => {
  defineSampleTests(createDecider('perl'), [
    {
      name: 'indents blocks and hashes',
      code: 'sub a {\n    my %b = (\n        c => 1,\n        d => [\n            2,\n        ],\n    );\n    if ($e) {\n        f();\n    }\n    elsif ($g) {\n        h();\n    } else {\n        i();\n    }\n}',
    },
    {
      name: 'indents a condition after its statement',
      code: 'return $a\n    unless $b;\n$c = $d\n    || $e;\nf();',
    },
    {
      name: 'puts "catch" at the depth of "try"',
      code: 'try {\n    a();\n}\ncatch {\n    b();\n};\nc();',
    },
    {
      name: 'indents an unfinished "if" after a statement',
      code: 'sub a {\n    my $b = 1;\n    if ($b &&\n        $c',
    },
  ]);

  test('keeps the lines of a string', () => {
    const lines = ['sub a {', '    b(<<EOM);', '  <c>{', '$d', 'EOM', '    e(qr/', '  [f]', '/x);', '}'];
    assert.deepStrictEqual(reindentLines(createDecider('perl'), lines), lines);
  });
});

suite('Tree indent: PowerShell', () => {
  defineSampleTests(createDecider('powershell'), [
    {
      name: 'indents functions, parameters and blocks',
      code: 'function Get-A {\n    [CmdletBinding()]\n    param(\n        [Parameter(Mandatory)]\n        [string]\n        $B,\n        $C = 1\n    )\n    if ($B) {\n        D\n    }\n    elseif ($C) {\n        E\n    } else {\n        F\n    }\n}',
    },
    {
      name: 'indents switch and try',
      code: 'switch ($a) {\n    1 { B }\n    default {\n        C\n    }\n}\ntry {\n    D\n} catch [E] {\n    F\n}\nfinally {\n    G\n}',
    },
    {
      name: 'indents hash tables, arrays and pipelines',
      code: '$a = @{\n    B = 1\n    C = @(\n        "d", # e\n        "f"\n    )\n}\nGet-G |\n    Where-Object {\n        $_\n    } |\n    Set-H\nI',
    },
    {
      name: 'reads the parameters after "using"',
      code: 'using namespace A.B\n\nparam(\n    [string]\n    $C\n)\nD',
    },
    {
      name: 'indents unfinished blocks',
      code: 'function A {\n    foreach ($b in $c) {\n        D @{\n            E = 1',
    },
  ]);
});

suite('Tree indent: Handlebars', () => {
  defineSampleTests(createDecider('handlebars'), [
    {
      name: 'indents blocks',
      code: '{{#if a}}\n    <p>\n        {{b}}\n    </p>\n{{else if c}}\n    d\n{{else}}\n    {{#each e as |f|}}\n        <g />\n    {{/each}}\n{{/if}}\nh',
    },
    {
      name: 'indents arguments in several lines',
      code: '{{a\n    b=1\n}}\n{{#c\n    d=2\n}}\n    <E\n        @f={{g}}\n    />\n{{/c}}',
    },
    {
      name: 'indents unfinished blocks',
      code: '<div>\n    {{#if a}}\n        b\n    {{else}}\n        {{#each c}}\n            <p>\n                d',
    },
    {
      name: 'reads closing tags after an unfinished element',
      code: '<div>\n    <br>\n    {{#if a}}\n        {{b}}\n    {{~/if}}\n    c',
    },
    {
      name: 'indents JavaScript and CSS in an element',
      code: '<body>\n    <style>\n        a > b {\n            c: "d";\n        }\n    </style>\n    <input type="text">\n    <script>\n        if (a < b) {\n            c();\n        }\n    </script>\n    <p>e</p>\n</body>',
    },
    {
      name: 'indents an unfinished script',
      code: '<body>\n    <script>\n        a(function() {\n            b(',
    },
  ]);

  test('keeps the lines of comments and templates', () => {
    const lines = ['{{#if a}}', '    {{!-- b', '  c --}}', '    <script type="text/x">', ' d', '    </script>', '{{/if}}'];
    assert.deepStrictEqual(reindentLines(createDecider('handlebars'), lines), lines);
  });
});

suite('Tree indent: HTML', () => {
  defineSampleTests(createDecider('html'), [
    {
      name: 'indents elements, but not the children of "<html>"',
      code: '<!DOCTYPE html>\n<html lang="a">\n<head>\n    <title>b</title>\n</head>\n<body>\n    <p>\n        c\n        <b>d</b>\n    </p>\n</body>\n</html>',
    },
    {
      name: 'indents attributes in several lines',
      code: '<div>\n    <a\n        b="c"\n        d>\n        e\n    </a>\n    <input\n        f="g"\n    >\n</div>',
    },
    {
      name: 'reads elements without a closing tag',
      code: '<div>\n    a<br>\n    b\n    <hr class="c">\n    <!-- d -->\n    <ul>\n        <li>e\n        <li>f\n    </ul>\n</div>',
    },
    {
      name: 'indents JavaScript, CSS and JSON in an element',
      code: '<body>\n    <script type="module">\n        a({\n            b: 1,\n        });\n\n        c();\n    </script>\n    <style media="d">\n        e {\n            f: g;\n        }\n    </style>\n    <script type="application/ld+json">\n        {\n            "h": 1\n        }\n    </script>\n</body>',
    },
    {
      name: 'indents JavaScript after the tag in the same line',
      code: '<script>a(function() {\n    b();\n});\n</script>\n<p>c</p>',
    },
    {
      name: 'indents an unfinished script',
      code: '<body>\n    <script>\n        a(function() {\n            b(',
    },
    {
      name: 'indents an unfinished closing tag',
      code: '<div>\n    <p>\n        a\n    </',
    },
  ]);

  test('keeps the lines of preformatted text, templates and comments', () => {
    const lines = [
      '<div>', '    <pre>', ' a', '   b', '</pre>', '    <script type="text/template">', '  <c>',
      '    </script>', '    <!-- d', '  e -->', '    <b>f</b>', '</div>',
    ];
    assert.deepStrictEqual(reindentLines(createDecider('html'), lines), lines);
  });

  test('keeps the shape of comments and strings in a script', () => {
    const lines =
      ['<script>', '    /* a', '  b */', '    /*', '     * c', '     */', '    d(`', ' e`);', '</script>'];
    assert.deepStrictEqual(reindentLines(createDecider('html'), lines), lines);
  });

  test('indents a blank line at the end of the file', () => {
    const lines = ['<html>', '<body>', '    <div>', '        <br>', ''];
    assert.deepStrictEqual(createDecider('html')(lines, 4, 4),
      [{ kind: 'indent', baseLine: 3, levels: 0, columns: 0 }]);
  });
});

suite('Tree indent: XML', () => {
  defineSampleTests(createDecider('xml'), [
    {
      name: 'indents elements and attributes',
      code: '<?xml version="1.0"?>\n<!-- a -->\n<b>\n    <c d="e"/>\n    <f\n        g="h">\n        i\n        j\n    </f>\n</b>',
    },
    {
      name: 'indents a document without its closing tags',
      code: '<a>\n    <b>\n        <c>d</c>\n        <e',
    },
  ]);

  test('keeps the lines of character data', () => {
    const lines = ['<a>', '    <b><![CDATA[', '  <c>', 'd', ']]></b>', '    <e/>', '</a>'];
    assert.deepStrictEqual(reindentLines(createDecider('xml'), lines), lines);
  });
});
