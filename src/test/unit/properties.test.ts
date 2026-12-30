import * as fc from 'fast-check';
import * as assert from 'assert';
import { MACHINES } from '../../indent/languages';
import { JAVASCRIPT_MACHINE } from '../../indent/languages/javascript';
import { advanceLine, createScanState } from '../../indent/lineScanner';
import { decideIndents } from '../../indent/scopeIndenter';
import { INDENT_WIDTH, reindentLines } from './indentLines';

const RUN_COUNT = 1000;

// Tokens that open, close, or continue something in one of the languages.
const token = fc.constantFrom(
  '{', '}', '(', ')', '[', ']', '<', '>', '"', "'", '`', '${', '/*', '*/', '*', '//', '/', '\\',
  ';', ',', ':', '::', '=', '=>', '+', '?', '.', '#if', '#else', '#endif', '#define A', 'if', 'else',
  'for', 'do', 'while (a)', 'if (a)', 'switch (a) {', 'case 1:', 'default:', 'public:', 'enum',
  'class A', 'namespace a {', 'return', 'a', '1', '', '<a', '<a>', '</a>', '/>', '<>', '</>', '={');
const line = fc.tuple(fc.nat({ max: 9 }), fc.array(token, { maxLength: 6 }))
  .map(([indent, tokens]) => ' '.repeat(indent) + tokens.join(' '));
const brokenCode = fc.array(line, { minLength: 1, maxLength: 12 });

/** A tree of statements, printed with the right indent. */
type Print = (depth: number) => string[];

function indentText(depth: number, text: string): string {
  return ' '.repeat(depth * INDENT_WIDTH) + text;
}

const { statement } = fc.letrec<{ statement: Print }>((tie) => {
  const body = fc.array(tie('statement'), { maxLength: 3 });
  const printBody = (statements: readonly Print[], depth: number) =>
    statements.flatMap((print) => print(depth));
  return {
    statement: fc.oneof(
      { maxDepth: 4, withCrossShrink: true },
      fc.constantFrom('a();', 'b = "}{(";', "c = '[';", '// } {', '/* ( */ d();', 'e(1, [2]);')
        .map((text): Print => (depth) => [indentText(depth, text)]),
      fc.tuple(fc.constantFrom('if (a) {', 'while (b) {', 'for (;;) {', 'do {'), body)
        .map(([header, statements]): Print => (depth) => [
          indentText(depth, header),
          ...printBody(statements, depth + 1),
          indentText(depth, header === 'do {' ? '} while (a);' : '}'),
        ]),
      fc.tuple(body, body).map(([thenBody, elseBody]): Print => (depth) => [
        indentText(depth, 'if (a &&'),
        indentText(depth + 1, 'b) {'),
        ...printBody(thenBody, depth + 1),
        indentText(depth, '} else {'),
        ...printBody(elseBody, depth + 1),
        indentText(depth, '}'),
      ]),
      fc.array(body, { minLength: 1, maxLength: 3 }).map((clauses): Print => (depth) => [
        indentText(depth, 'switch (a) {'),
        ...clauses.flatMap((clause, index) => [
          indentText(depth + 1, `case ${index}:`), ...printBody(clause, depth + 2)]),
        indentText(depth, '}'),
      ]),
      tie('statement').map((print): Print => (depth) => {
        const statementLines = print(depth + 1);
        // The body of a control statement without braces is one statement, not a comment.
        return statementLines[0].trimStart().startsWith('//') ?
          statementLines.map((text) => text.substring(INDENT_WIDTH)) :
          [indentText(depth, 'while (a)'), ...statementLines];
      }),
    ),
  };
});
const validCode = fc.array(statement, { minLength: 1, maxLength: 4 })
  .map((statements) => statements.flatMap((print) => print(0)));

const { element } = fc.letrec<{ element: Print }>((tie) => {
  const attribute = fc.constantFrom('b="}>"', "c='<d'", 'e={f}', 'g', '{...h}', 'i={(j) => j > 1}');
  const children = fc.array(fc.oneof({ maxDepth: 4, withCrossShrink: true },
    fc.constantFrom("it's (", 'if a', 'else // b', '{c}', '{/* < */}', '<d />', '<e f="g">h</e>')
      .map((text): Print => (depth) => [indentText(depth, text)]),
    tie('element'),
    tie('element').map((print): Print => (depth) => [
      indentText(depth, '{a && ('), ...print(depth + 1), indentText(depth, ')}')]),
  ), { maxLength: 3 });
  return {
    element: fc.tuple(fc.array(attribute, { maxLength: 3 }), fc.boolean(), children)
      .map(([attributes, isSplit, prints]): Print => (depth) => [
        ...isSplit ? [
          indentText(depth, '<a'),
          ...attributes.map((text) => indentText(depth + 1, text)),
          indentText(depth, '>'),
        ] : [indentText(depth, `<${['a', ...attributes].join(' ')}>`)],
        ...prints.flatMap((print) => print(depth + 1)),
        indentText(depth, '</a>'),
      ]),
  };
});
const validJsx = element.map((print) => ['a = (', ...print(1), ');', 'b();']);

suite('Properties: JSX', () => {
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
  suite(`Properties: ${name}`, () => {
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
