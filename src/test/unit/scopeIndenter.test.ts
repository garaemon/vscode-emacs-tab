import { CPP_MACHINE } from '../../indent/languages/c';
import { DART_MACHINE } from '../../indent/languages/dart';
import { GROOVY_MACHINE } from '../../indent/languages/groovy';
import { SWIFT_MACHINE } from '../../indent/languages/swift';
import { IMachine } from '../../indent/machine';
import { decideIndents } from '../../indent/scopeIndenter';
import { DecideIndents } from '../../indentDecision';
import {
  C_SAMPLES, C_STYLE_SAMPLES, COMMON_SAMPLES, CPP_SAMPLES, defineSampleTests, defineStyleTests,
} from './samples';

function createDecider(machine: IMachine<string>): DecideIndents {
  return (lines, firstLine, lastLine) => decideIndents(machine, lines, firstLine, lastLine);
}

suite('Indent: common syntax', () => {
  defineSampleTests(createDecider(CPP_MACHINE), COMMON_SAMPLES);
});

suite('Indent: C, for Objective-C', () => {
  defineSampleTests(createDecider(CPP_MACHINE), [...C_SAMPLES, ...CPP_SAMPLES]);
  defineStyleTests(createDecider(CPP_MACHINE), C_STYLE_SAMPLES);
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
