import * as assert from 'assert';
import { CPP_MACHINE } from '../../indent/languages/c';
import { CSHARP_MACHINE } from '../../indent/languages/csharp';
import { DART_MACHINE } from '../../indent/languages/dart';
import { GO_MACHINE } from '../../indent/languages/go';
import { GROOVY_MACHINE } from '../../indent/languages/groovy';
import { JAVA_MACHINE } from '../../indent/languages/java';
import { PHP_MACHINE } from '../../indent/languages/php';
import { RUST_MACHINE } from '../../indent/languages/rust';
import { SHELL_MACHINE } from '../../indent/languages/shell';
import { SWIFT_MACHINE } from '../../indent/languages/swift';
import { IMachine } from '../../indent/machine';
import { decideIndents } from '../../indent/scopeIndenter';
import { DecideIndents } from '../../indentDecision';
import { reindentLines } from './indentLines';
import { COMMON_SAMPLES, defineSampleTests, defineStyleTests, ISample } from './samples';

function createDecider(machine: IMachine<string>): DecideIndents {
  return (lines, firstLine, lastLine) => decideIndents(machine, lines, firstLine, lastLine);
}

suite('Indent: common syntax', () => {
  defineSampleTests(createDecider(CPP_MACHINE), COMMON_SAMPLES);
});

suite('Indent: C and C++', () => {
  defineSampleTests(createDecider(CPP_MACHINE), [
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
  defineStyleTests(createDecider(CPP_MACHINE), [
    { name: 'follows an indented namespace (#59)', code: 'namespace a {\n    int b;\n    int c;' },
    { name: 'follows case at the depth of switch', code: 'switch (a) {\ncase 1:\n    b();\ncase 2:' },
    { name: 'follows an access specifier with one space', code: 'class A {\n public:\n    A();\n private:' },
    { name: 'follows aligned arguments', code: 'foo(a,\n    b,\n    c' },
  ]);
});

suite('Indent: Java', () => {
  defineSampleTests(createDecider(JAVA_MACHINE), [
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
  defineSampleTests(createDecider(CSHARP_MACHINE), [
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
  defineSampleTests(createDecider(GO_MACHINE), [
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
  defineSampleTests(createDecider(RUST_MACHINE), [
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
  defineSampleTests(createDecider(DART_MACHINE), [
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
  defineSampleTests(createDecider(SWIFT_MACHINE), [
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
  defineSampleTests(createDecider(GROOVY_MACHINE), [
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
  defineSampleTests(createDecider(PHP_MACHINE), [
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

  defineStyleTests(createDecider(PHP_MACHINE), [{
    name: 'follows the tag after HTML',
    code: '<?php\nif ($a) {\n    ?>\n    <p>\n    <?php\n    b();',
  }]);

  test('leaves HTML to the caller', () => {
    const [decision] = decideIndents(PHP_MACHINE, ['<?php a(); ?>', '<p>'], 1, 1);
    assert.deepStrictEqual(decision, { kind: 'unknown' });
  });
});

suite('Indent: shell scripts', () => {
  defineSampleTests(createDecider(SHELL_MACHINE), [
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

  test('ignores the indent of a pattern without its text', () => {
    const lines = ['case a in', '    )', '    {'];
    assert.deepStrictEqual(reindentLines(createDecider(SHELL_MACHINE), lines), lines);
  });

  test('reads two here documents', () => {
    const lines = ['a <<B <<-\'C\'', 'if {', 'B', '"', '\tC', 'd'];
    assert.deepStrictEqual(
      decideIndents(SHELL_MACHINE, lines, 0, 5).map(({ kind }) => kind),
      ['indent', 'keep', 'keep', 'keep', 'keep', 'indent']);
  });
});
