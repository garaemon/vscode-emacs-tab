import { hasStatements, IMachine } from './machine';
import {
  advanceLine, createScanState, findClosedFrameIndex, findRule, getInnermostFrame, isComment,
  IScanState,
} from './lineScanner';
import { decideCommentIndent, IndentDecision, IPlace } from '../indentDecision';
import { placeLine } from './statement';

/**
 * Decide the indent of every line from `firstLine` to `lastLine`. A decision refers only to the
 * lines above, and does not depend on the indent of any line.
 */
export function decideIndents<C extends string>(
  machine: IMachine<C>, lines: readonly string[], firstLine: number,
  lastLine: number): IndentDecision[] {
  const decisions: IndentDecision[] = [];
  let state = createScanState(machine);
  for (let line = 0; line <= lastLine; ++line) {
    if (line >= firstLine) {
      decisions.push(decideIndent(machine, state, lines, line));
    }
    state = advanceLine(machine, state, lines[line], line);
  }
  return decisions;
}

function decideIndent<C extends string>(
  machine: IMachine<C>, state: IScanState<C>, lines: readonly string[],
  line: number): IndentDecision {
  const frame = getInnermostFrame(state);
  const context = machine.contexts[frame.context];
  switch (context.holds) {
    case 'code':
      return { kind: 'indent', columns: 0, ...placeCode(machine, state, lines[line], line) };
    case 'string':
      return { kind: 'keep' };
    case 'comment':
      return decideCommentIndent(lines, frame.openingLine, line);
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
  machine: IMachine<C>, state: IScanState<C>, lineText: string,
  line: number): IPlace {
  const frame = getInnermostFrame(state);
  const context = machine.contexts[frame.context];
  const text = lineText.trimStart();
  if (!hasStatements(context)) {
    throw new Error(`${frame.context} has no statements.`);
  }
  const matched = text === '' ? null : findRule(
    machine, state,
    { text: lineText, offset: lineText.length - text.length, isLineStart: true });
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
