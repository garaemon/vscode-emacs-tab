import * as assert from 'assert';
import { DecideIndents } from '../../indentDecision';
import { reindentLines } from './indentLines';

/** Code for a test. */
export interface ISample {
  readonly name: string;
  /** Code with the right indent. */
  readonly code: string;
}

/** Check that the code keeps its indent, and gets it back after losing it. */
export function defineSampleTests(
  decideIndents: DecideIndents, samples: readonly ISample[]): void {
  for (const { name, code } of samples) {
    test(name, () => {
      const lines = code.split('\n');
      assert.deepStrictEqual(reindentLines(decideIndents, lines), lines);
      const flatLines = lines.map((line) => line.trimStart());
      assert.deepStrictEqual(reindentLines(decideIndents, flatLines), lines);
    });
  }
}

/** Check that the code keeps an indent that the rules would not choose for the first line. */
export function defineStyleTests(
  decideIndents: DecideIndents, samples: readonly ISample[]): void {
  for (const { name, code } of samples) {
    test(name, () => {
      const lines = code.split('\n');
      const lastLine = lines.length - 1;
      const [decision] = decideIndents(lines, lastLine, lastLine);
      assert.ok(decision.kind === 'indent' && decision.baseLine !== null);
      const baseIndent = /^ */.exec(lines[decision.baseLine])?.[0] ?? '';
      assert.strictEqual(
        baseIndent + ' '.repeat(decision.levels * 4 + decision.columns) + lines[lastLine].trimStart(),
        lines[lastLine]);
    });
  }
}

/** Statements that JavaScript, C++, and similar languages share. */
export const COMMON_SAMPLES: readonly ISample[] = [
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
