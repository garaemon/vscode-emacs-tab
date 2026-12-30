import { hasStatements, IMachine, ISyntaxHints, NO_HINTS } from './machine';
import {
  advanceLine, createScanState, findClosedFrameIndex, findRule, getInnermostFrame, isComment,
  IScanState,
} from './lineScanner';
import { IFrame, IPlace, placeLine } from './statement';

/**
 * - indent: put the line `levels` levels and `columns` columns deeper than the base line.
 * - keep: do not touch the line, because its indent is a part of a string.
 * - unknown: the line is not in the language of the machine.
 * - follow: keep the distance to another line, because the line has a shape of its own.
 */
export type IndentDecision =
  | (IPlace & { readonly kind: 'indent'; readonly columns: number })
  | { readonly kind: 'keep' }
  | { readonly kind: 'unknown' }
  | { readonly kind: 'follow'; readonly line: number };

/**
 * Decide the indent of every line from `firstLine` to `lastLine`. A decision refers only to the
 * lines above, and does not depend on the indent of any line.
 */
export function decideIndents<C extends string>(
  machine: IMachine<C>, lines: readonly string[], firstLine: number,
  lastLine: number, hints: ISyntaxHints = NO_HINTS): IndentDecision[] {
  const decisions: IndentDecision[] = [];
  let state = createScanState(machine);
  for (let line = 0; line <= lastLine; ++line) {
    if (line >= firstLine) {
      decisions.push(decideIndent(machine, state, lines, line, hints));
    }
    state = advanceLine(machine, state, lines[line], line, hints);
  }
  return decisions;
}

function decideIndent<C extends string>(
  machine: IMachine<C>, state: IScanState<C>, lines: readonly string[],
  line: number, hints: ISyntaxHints): IndentDecision {
  const frame = getInnermostFrame(state);
  const context = machine.contexts[frame.context];
  switch (context.holds) {
    case 'code':
    case 'element':
      return { kind: 'indent', columns: 0, ...placeCode(machine, state, lines[line], line, hints) };
    case 'string':
      return { kind: 'keep' };
    case 'comment':
      return decideCommentIndent(frame, lines, line);
    case 'markup':
      return { kind: 'unknown' };
    case 'directive':
      return { kind: 'follow', line: frame.openingLine };
    default: {
      const unreachable: never = context;
      throw new Error(`Unknown context: ${JSON.stringify(unreachable)}`);
    }
  }
}

function placeCode<C extends string>(
  machine: IMachine<C>, state: IScanState<C>, lineText: string, line: number,
  hints: ISyntaxHints): IPlace {
  const frame = getInnermostFrame(state);
  const context = machine.contexts[frame.context];
  const text = lineText.trimStart();
  if (!hasStatements(context)) {
    throw new Error(`${frame.context} has no statements.`);
  }
  const matched = text === '' ? null : findRule(
    machine, state,
    { text: lineText, line, offset: lineText.length - text.length, isLineStart: true }, hints);
  const action = matched?.rule.action;
  switch (action?.kind) {
    case 'close': {
      const index = action.isInBody ? null : findClosedFrameIndex(state, action);
      if (index !== null) {
        return { baseLine: state.frames[index].anchorLine, levels: 0 };
      }
      break;
    }
    case 'replace':
      return { baseLine: frame.anchorLine, levels: 0 };
    case 'label':
      return { baseLine: frame.labelLine ?? frame.anchorLine, levels: 0 };
    case 'push':
      if (machine.contexts[action.to].holds === 'directive') {
        return { baseLine: null, levels: 0 };
      }
      break;
    default:
      break;
  }
  return placeLine(
    context, machine.controlHeader, frame, line, isComment(machine, matched) ? '' : text).place;
}

/**
 * Align the lines of a comment whose lines all start with "*". Other comments keep their shape,
 * such as a comment that contains a drawing.
 */
function decideCommentIndent<C extends string>(
  { openingLine }: IFrame<C>, lines: readonly string[], line: number): IndentDecision {
  const isAligned = /^\s*\/\*/.test(lines[openingLine]) &&
    lines.slice(openingLine + 1, line + 1)
      .every((commentLine) => /^\s*(?:\*|$)/.test(commentLine));
  if (!isAligned && lines[line].trim() !== '') {
    return { kind: 'follow', line: openingLine };
  }
  let previousLine = line - 1;
  while (previousLine > openingLine && lines[previousLine].trim() === '') {
    --previousLine;
  }
  return {
    kind: 'indent',
    baseLine: previousLine,
    levels: 0,
    columns: isAligned && previousLine === openingLine ? 1 : 0,
  };
}
