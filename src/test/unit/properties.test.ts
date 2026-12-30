import * as fc from 'fast-check';
import * as assert from 'assert';
import { MACHINES } from '../../indent/languages';
import { JAVASCRIPT_MACHINE } from '../../indent/languages/javascript';
import { advanceLine, createScanState } from '../../indent/lineScanner';
import { decideIndents } from '../../indent/scopeIndenter';
import { createValidCode, findSyntax, validJsx } from './codeGenerator';
import { reindentLines } from './indentLines';

const RUN_COUNT = 1000;

// Tokens that open, close, or continue something in one of the languages.
const token = fc.constantFrom(
  '{', '}', '(', ')', '[', ']', '<', '>', '"', "'", '`', '${', '/*', '*/', '*', '//', '/', '\\',
  ';', ',', ':', '::', '=', '=>', '+', '?', '.', '#if', '#else', '#endif', '#define A', 'if', 'else',
  'for', 'do', 'while (a)', 'if (a)', 'switch (a) {', 'case 1:', 'default:', 'public:', 'enum',
  'class A', 'namespace a {', 'return', 'a', '1', '', '<a', '<a>', '</a>', '/>', '<>', '</>', '={',
  'then', 'fi', 'done', 'case a in', 'a)', ';;', 'esac', '$(', '<<EOF', 'EOF', '<?php', '?>',
  'endif', '#region', 'where', 'match a {', '|');
const line = fc.tuple(fc.nat({ max: 9 }), fc.array(token, { maxLength: 6 }))
  .map(([indent, tokens]) => ' '.repeat(indent) + tokens.join(' '));
const brokenCode = fc.array(line, { minLength: 1, maxLength: 12 });

suite('Properties: JSX', function() {
  this.timeout(30000);

  test('keeps valid code', () => {
    fc.assert(fc.property(validJsx, (lines) => {
      assert.deepStrictEqual(reindentLines(JAVASCRIPT_MACHINE, lines), lines);
    }), { numRuns: RUN_COUNT });
  });

  test('restores valid code that lost its indent', () => {
    fc.assert(fc.property(validJsx, (lines) => {
      const flatLines = lines.map((text) => text.trimStart());
      assert.deepStrictEqual(reindentLines(JAVASCRIPT_MACHINE, flatLines), lines);
    }), { numRuns: RUN_COUNT });
  });

  test('closes every element', () => {
    fc.assert(fc.property(validJsx, (lines) => {
      const lastState = lines.reduce(
        (state, text, index) => advanceLine(JAVASCRIPT_MACHINE, state, text, index),
        createScanState(JAVASCRIPT_MACHINE));
      assert.deepStrictEqual(lastState.frames.map(({ context }) => context), ['file']);
    }), { numRuns: RUN_COUNT });
  });
});

for (const [name, machine] of MACHINES) {
  suite(`Properties: ${name}`, function() {
    // 1000 runs take more than the default of 2 seconds on a busy computer.
    this.timeout(30000);
    const validCode = createValidCode(findSyntax(name));

    test('decides the indent of any line from the lines above', () => {
      fc.assert(fc.property(brokenCode, (lines) => {
        decideIndents(machine, lines, 0, lines.length - 1).forEach((decision, index) => {
          if (decision.kind === 'indent') {
            assert.ok(decision.baseLine === null || decision.baseLine < index);
            assert.ok(decision.levels >= 0 && decision.columns >= 0);
          } else if (decision.kind === 'follow') {
            assert.ok(decision.line < index);
          }
        });
      }), { numRuns: RUN_COUNT });
    });

    test('ignores the indent of the line', () => {
      fc.assert(fc.property(brokenCode, fc.nat({ max: 12 }), (lines, indent) => {
        const last = lines.length - 1;
        const movedLines = [...lines.slice(0, last), ' '.repeat(indent) + lines[last].trimStart()];
        assert.deepStrictEqual(
          decideIndents(machine, movedLines, last, last), decideIndents(machine, lines, last, last));
      }), { numRuns: RUN_COUNT });
    });

    test('ignores the lines below', () => {
      fc.assert(fc.property(brokenCode, brokenCode, (lines, linesBelow) => {
        const last = lines.length - 1;
        assert.deepStrictEqual(
          decideIndents(machine, [...lines, ...linesBelow], 0, last),
          decideIndents(machine, lines, 0, last));
      }), { numRuns: RUN_COUNT });
    });

    test('changes nothing the second time', () => {
      fc.assert(fc.property(brokenCode, (lines) => {
        const nextLines = reindentLines(machine, lines);
        assert.deepStrictEqual(reindentLines(machine, nextLines), nextLines);
      }), { numRuns: RUN_COUNT });
    });

    test('keeps valid code', () => {
      fc.assert(fc.property(validCode, (lines) => {
        assert.deepStrictEqual(reindentLines(machine, lines), lines);
      }), { numRuns: RUN_COUNT });
    });

    test('restores valid code that lost its indent', () => {
      fc.assert(fc.property(validCode, (lines) => {
        const flatLines = lines.map((text) => text.trimStart());
        assert.deepStrictEqual(reindentLines(machine, flatLines), lines);
      }), { numRuns: RUN_COUNT });
    });
  });
}
