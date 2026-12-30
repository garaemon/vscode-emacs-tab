import { CPP_MACHINE } from '../../indent/languages/c';
import { CSHARP_MACHINE } from '../../indent/languages/csharp';
import { DART_MACHINE } from '../../indent/languages/dart';
import { GROOVY_MACHINE } from '../../indent/languages/groovy';
import { SWIFT_MACHINE } from '../../indent/languages/swift';
import { IMachine } from '../../indent/machine';
import { decideIndents } from '../../indent/scopeIndenter';
import { DecideIndents } from '../../indentDecision';
import { COMMON_SAMPLES, defineSampleTests, defineStyleTests } from './samples';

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
