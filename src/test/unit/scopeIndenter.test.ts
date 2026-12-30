import * as assert from 'assert';
import { CPP_MACHINE } from '../../indent/languages/c';
import { CSHARP_MACHINE } from '../../indent/languages/csharp';
import { DART_MACHINE } from '../../indent/languages/dart';
import { GO_MACHINE } from '../../indent/languages/go';
import { GROOVY_MACHINE } from '../../indent/languages/groovy';
import { JAVA_MACHINE } from '../../indent/languages/java';
import { JAVASCRIPT_MACHINE, TYPESCRIPT_MACHINE } from '../../indent/languages/javascript';
import { PHP_MACHINE } from '../../indent/languages/php';
import { RUST_MACHINE } from '../../indent/languages/rust';
import { SHELL_MACHINE } from '../../indent/languages/shell';
import { SWIFT_MACHINE } from '../../indent/languages/swift';
import { IMachine } from '../../indent/machine';
import { decideIndents } from '../../indent/scopeIndenter';
import { reindentLines } from './indentLines';

interface ISample {
  readonly name: string;
  /** Code with the right indent. */
  readonly code: string;
}

/** Check that the code keeps its indent, and gets it back after losing it. */
function defineSampleTests(machine: IMachine<string>, samples: readonly ISample[]): void {
  for (const { name, code } of samples) {
    test(name, () => {
      const lines = code.split('\n');
      assert.deepStrictEqual(reindentLines(machine, lines), lines);
      const flatLines = lines.map((line) => line.trimStart());
      assert.deepStrictEqual(reindentLines(machine, flatLines), lines);
    });
  }
}

/** Check that the code keeps an indent that the machine would not choose for the first line. */
function defineStyleTests(machine: IMachine<string>, samples: readonly ISample[]): void {
  for (const { name, code } of samples) {
    test(name, () => {
      const lines = code.split('\n');
      const lastLine = lines.length - 1;
      const [decision] = decideIndents(machine, lines, lastLine, lastLine);
      assert.ok(decision.kind === 'indent' && decision.baseLine !== null);
      const baseIndent = /^ */.exec(lines[decision.baseLine])?.[0] ?? '';
      assert.strictEqual(
        baseIndent + ' '.repeat(decision.levels * 4 + decision.columns) + lines[lastLine].trimStart(),
        lines[lastLine]);
    });
  }
}

const COMMON_SAMPLES: readonly ISample[] = [
  {
    name: 'indents the body of case (#55)',
    code: 'switch (a) {\n    case 1:\n        b();\n        break;\n    case 2: {\n        c();\n    }\n' +
      '    default:\n        d();\n}\ne();',
  },
  {
    name: 'indents a switch in a case (#55)',
    code: 'switch (a) {\n    case 1:\n        switch (b) {\n            default:\n                c();\n' +
      '        }\n        d();\n    case 2:\n        e();\n}',
  },
  {
    name: 'indents a method chain (#53)',
    code: '{\n    a\n        .b()\n        .c();\n    d();\n}',
  },
  {
    name: 'indents an expression that an operator splits (#53)',
    code: 'a = 1 +\n    2 +\n    3;\nb = 4;',
  },
  {
    name: 'indents the body of if after a condition in several lines (#53)',
    code: 'if (a &&\n    b)\n    c();\nif (d &&\n    e) {\n    f();\n}\ng();',
  },
  {
    name: 'finds the if of else',
    code: 'for (;;)\n    if (a)\n        while (b)\n            c();\n    else if (d)\n        e();\n    else\n' +
      '        f();\ng();',
  },
  {
    name: 'keeps the depth after else in the same line as the brace',
    code: 'if (a) {\n    b();\n} else if (c) {\n    d();\n}\nelse {\n    e();\n}\nf();',
  },
  {
    name: 'indents do and while',
    code: 'do\n    a();\nwhile (b);\ndo {\n    c();\n} while (d);\ne();',
  },
  {
    name: 'indents nested arguments',
    code: 'foo(a, b(\n    c,\n    d\n), [\n    e\n]);\nf();',
  },
  {
    name: 'ignores brackets in strings and comments',
    code: "{\n    a(')', \"(\"); // {\n    /* ( */ b();\n    c();\n}",
  },
  {
    name: 'aligns a comment with stars',
    code: '{\n    /**\n     * a {\n     *\n     */\n    b();\n}',
  },
  {
    name: 'leaves an unclosed bracket with the block around it',
    code: '{\n    if (a(b {\n        c();\n    }\n}\nd();',
  },
  { name: 'ignores a closing bracket without an opening one', code: 'a();\n)\n}\nb();' },
];

suite('Indent: common syntax', () => {
  defineSampleTests(JAVASCRIPT_MACHINE, COMMON_SAMPLES);
  defineSampleTests(CPP_MACHINE, COMMON_SAMPLES);
});

suite('Indent: JavaScript and TypeScript', () => {
  defineSampleTests(JAVASCRIPT_MACHINE, [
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
      name: 'treats default as a name outside switch',
      code: 'const a = {\n    default: 1,\n    case: 2,\n};\nexport default {\n    b,\n};',
    },
  ]);

  test('does not touch a template, but indents the code in it', () => {
    const lines = ['{', 'a = `', '  b {', '  ${c(', 'd)}', 'e`;', 'f();', '}'];
    assert.deepStrictEqual(reindentLines(JAVASCRIPT_MACHINE, lines), [
      '{', '    a = `', '  b {', '  ${c(', '      d)}', 'e`;', '    f();', '}']);
  });
});

suite('Indent: JSX', () => {
  defineSampleTests(JAVASCRIPT_MACHINE, [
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
    assert.deepStrictEqual(reindentLines(JAVASCRIPT_MACHINE, lines), [
      '<a', '    b="c', '  d">', '    e', '</a>;']);
  });
});

suite('Indent: TypeScript', () => {
  defineSampleTests(TYPESCRIPT_MACHINE, [
    {
      name: 'does not take a type assertion for a tag',
      code: 'const a = <B>c;\nd(<E>f, <G>{\n    h: 1,\n});\ni();',
    },
  ]);
});

suite('Indent: C and C++', () => {
  defineSampleTests(CPP_MACHINE, [
    {
      name: 'aligns access specifiers with the class (#59)',
      code: 'class A : public B {\npublic:\n    A();\nprivate slots:\n    void c();\n};',
    },
    {
      name: 'does not indent the body of a namespace (#59)',
      code: 'namespace a {\nnamespace b::c {\nstruct D {\n    int e;\n};\n}\n}\nextern "C" {\nint f();\n}',
    },
    {
      name: 'aligns a label of goto with the function',
      code: 'int a() {\n    goto end;\nend:\n    return 0;\n}',
    },
    {
      name: 'puts a directive at the first column (#54)',
      code: '{\n    a();\n#define B \\\nb(\n    c();\n#pragma d\n    e();\n}',
    },
    {
      name: 'counts the brackets of one branch of #if',
      code: '{\n#ifdef A\n    if (a) {\n#elif B\n    if (b) {\n#else\n    if (c) {\n#endif\n        d();\n    }\n}\ne();',
    },
    {
      name: 'indents the initializers of a constructor',
      code: 'A::A(int b)\n    : b_(b)\n    , c_(0) {\n    d();\n}',
    },
    {
      name: 'indents an enum and an initializer',
      code: 'enum class A : int {\n    B,\n    C = 1,\n};\nint d[] = {\n    1\'000,\n    2,\n};\nF f{\n    1,\n    2,\n};',
    },
    {
      name: 'keeps the depth after a template header',
      code: 'template <typename T>\nclass A {\n    template <typename U>\n    void b() {\n        *c = 1;\n        &d;\n    }\n};',
    },
    {
      name: 'indents a lambda',
      code: 'auto a = [&](int b) {\n    return b;\n};\nc([] {\n    d();\n});\ne();',
    },
  ]);
  defineStyleTests(CPP_MACHINE, [
    { name: 'follows an indented namespace (#59)', code: 'namespace a {\n    int b;\n    int c;' },
    { name: 'follows case at the depth of switch', code: 'switch (a) {\ncase 1:\n    b();\ncase 2:' },
    { name: 'follows an access specifier with one space', code: 'class A {\n public:\n    A();\n private:' },
    { name: 'follows aligned arguments', code: 'foo(a,\n    b,\n    c' },
  ]);
});

suite('Indent: Java', () => {
  defineSampleTests(JAVA_MACHINE, [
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

suite('Indent: C#', () => {
  defineSampleTests(CSHARP_MACHINE, [
    ...COMMON_SAMPLES,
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

suite('Indent: Go', () => {
  defineSampleTests(GO_MACHINE, [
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

suite('Indent: Rust', () => {
  defineSampleTests(RUST_MACHINE, [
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

suite('Indent: Dart', () => {
  defineSampleTests(DART_MACHINE, [
    {
      name: 'indents the body of case',
      code: 'switch (a) {\n    case 1:\n        b();\n    default:\n        c();\n}',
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

suite('Indent: Swift', () => {
  defineSampleTests(SWIFT_MACHINE, [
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

suite('Indent: Groovy', () => {
  defineSampleTests(GROOVY_MACHINE, [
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

suite('Indent: PHP', () => {
  const inPhp = ({ name, code }: ISample): ISample => ({ name, code: `<?php\n${code}` });
  defineSampleTests(PHP_MACHINE, [
    ...COMMON_SAMPLES.map(inPhp),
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

  defineStyleTests(PHP_MACHINE, [{
    name: 'follows the tag after HTML',
    code: '<?php\nif ($a) {\n    ?>\n    <p>\n    <?php\n    b();',
  }]);

  test('leaves HTML to the caller', () => {
    const [decision] = decideIndents(PHP_MACHINE, ['<?php a(); ?>', '<p>'], 1, 1);
    assert.deepStrictEqual(decision, { kind: 'unknown' });
  });
});

suite('Indent: shell scripts', () => {
  defineSampleTests(SHELL_MACHINE, [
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
      name: 'reads quotes in an expansion in quotes',
      code: 'a="$(b "${c:-"}"}" \')\')"\nd=$((1 << 2))\ne=${#f}\ng',
    },
  ]);

  test('reads two here documents', () => {
    const lines = ['a <<B <<-\'C\'', 'if {', 'B', '"', '\tC', 'd'];
    assert.deepStrictEqual(
      decideIndents(SHELL_MACHINE, lines, 0, 5).map(({ kind }) => kind),
      ['indent', 'keep', 'keep', 'keep', 'keep', 'indent']);
  });
});
