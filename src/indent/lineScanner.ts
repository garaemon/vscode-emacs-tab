import {
  Action, BranchOperation, hasStatements, IMachine, IRule, ISyntaxHints, listRules, NO_HINTS,
} from './machine';
import {
  appendToStatement, beginStatement, createFrame, finishLabel, finishStatement, IFrame, placeLine,
} from './statement';

/** The state between two lines. */
export interface IScanState<C extends string> {
  /** The frames that are open. The first one is the whole file, and the last one the innermost. */
  readonly frames: readonly IFrame<C>[];
  /** The frames before each "#if" that is open. */
  readonly branches: readonly (readonly IFrame<C>[])[];
}

/** Where the scanner is in a line. */
interface ICursor<C extends string> extends IScanState<C> {
  readonly line: number;
  /** The line that a frame opened here is relative to. */
  readonly anchorLine: number;
  readonly isAtLineStart: boolean;
  readonly hasSpace: boolean;
  /** The texts that start at the next line. The first one comes first. */
  readonly awaitedFrames: readonly IFrame<C>[];
}

interface IMatchedRule<C extends string> {
  readonly rule: IRule<C>;
  readonly token: string;
  /** The first group of the pattern. */
  readonly group: string;
}

/** Text that no rule matches is read word by word, so that no rule matches in a word. */
const PLAIN_TOKEN = /\s+|\w+|[^]/y;

export function createScanState<C extends string>(machine: IMachine<C>): IScanState<C> {
  return { frames: [createFrame(machine.start, 0, null)], branches: [] };
}

export function getInnermostFrame<C extends string>({ frames }: IScanState<C>): IFrame<C> {
  return frames[frames.length - 1];
}

/**
 * Read a line. This is the only function that changes the state.
 */
export function advanceLine<C extends string>(
  machine: IMachine<C>, state: IScanState<C>, text: string, line: number,
  hints: ISyntaxHints = NO_HINTS): IScanState<C> {
  let cursor: ICursor<C> = {
    ...state, line, anchorLine: line, isAtLineStart: true, hasSpace: true,
    awaitedFrames: [],
  };
  for (let offset = 0; offset < text.length;) {
    const matched = findRule(
      machine, cursor, { text, line, offset, isLineStart: cursor.isAtLineStart }, hints);
    const token = matched?.token ?? readPlainToken(text, offset);
    if (matched === null && token.trim() === '') {
      cursor = { ...cursor, hasSpace: true };
    } else {
      const startedCursor = cursor.isAtLineStart ?
        startStatement(machine, cursor, matched, text.substring(offset)) : cursor;
      cursor = {
        ...matched === null ?
          appendToken(machine, startedCursor, token) :
          applyAction(machine, startedCursor, matched),
        isAtLineStart: startedCursor.isAtLineStart && isComment(machine, matched),
        hasSpace: false,
      };
    }
    offset += token.length;
  }
  return finishLine(machine, cursor, text);
}

export interface ITokenPosition {
  /** The whole line. */
  readonly text: string;
  readonly line: number;
  readonly offset: number;
  readonly isLineStart: boolean;
}

/** Find the rule for the token at the position. */
export function findRule<C extends string>(
  machine: IMachine<C>, state: IScanState<C>, position: ITokenPosition,
  hints: ISyntaxHints): IMatchedRule<C> | null {
  const { text, line, offset, isLineStart } = position;
  const frame = getInnermostFrame(state);
  const closerMatch = frame.closer && matchAt(frame.closer, text, offset);
  if (closerMatch) {
    const action = { kind: 'close', closes: [frame.context], through: [] } as const;
    return { rule: { name: 'closer', match: /(?!)/, action }, token: closerMatch[0], group: '' };
  }
  const rules = listRules(machine, frame.context);
  for (const rule of rules) {
    if (rule.when === 'lineStart' && !isLineStart ||
      rule.when === 'statementStart' && !isLineStart && frame.statement.text !== '') {
      continue;
    }
    const startsNode =
      rule.node === undefined ? 'unknown' : hints.startsNode(rule.node, line, offset);
    if (startsNode === true) {
      return { rule, token: text[offset], group: '' };
    } else if (startsNode === false) {
      continue;
    }
    const match = matchAt(rule.match, text, offset);
    if (match && (rule.after === undefined || rule.after.test(frame.statement.text))) {
      return { rule, token: match[0], group: match[1] ?? '' };
    }
  }
  return null;
}

/**
 * Find the frame that a closing token leaves. Return null if the token closes nothing.
 */
export function findClosedFrameIndex<C extends string>(
  { frames }: IScanState<C>, action: Extract<Action<C>, { kind: 'close' }>): number | null {
  for (let index = frames.length - 1; index > 0; --index) {
    if (action.closes.includes(frames[index].context)) {
      return index;
    }
    if (!action.through.includes(frames[index].context)) {
      return null;
    }
  }
  return null;
}

/** @return true if the token of the rule is not a part of a statement. */
export function isComment<C extends string>(
  machine: IMachine<C>, matched: IMatchedRule<C> | null): boolean {
  const action = matched?.rule.action;
  switch (action?.kind) {
    case 'skip':
      return action.leaves === '';
    case 'push': {
      const context = machine.contexts[action.to];
      return context.holds === 'comment' || context.holds === 'directive';
    }
    default:
      return false;
  }
}

/**
 * Finish the previous statement if the line starts a new one. A closing bracket or a label belongs
 * to the frame, not to a statement in it.
 */
function startStatement<C extends string>(
  machine: IMachine<C>, cursor: ICursor<C>, matched: IMatchedRule<C> | null,
  text: string): ICursor<C> {
  const frame = getInnermostFrame(cursor);
  const context = machine.contexts[frame.context];
  const kind = matched?.rule.action.kind;
  if (!hasStatements(context) || isComment(machine, matched) ||
    kind === 'close' || kind === 'replace' || kind === 'label') {
    return cursor;
  }
  return replaceInnermostFrame(cursor, placeLine(
    context, machine.controlHeader, frame, cursor.line, text).frame);
}

function applyAction<C extends string>(
  machine: IMachine<C>, cursor: ICursor<C>, { rule: { action }, token, group }: IMatchedRule<C>,
): ICursor<C> {
  const frame = getInnermostFrame(cursor);
  switch (action.kind) {
    case 'push': {
      const { frames, branches } = applyBranch(cursor, action.branch);
      const { statement } = frame;
      const context = machine.contexts[action.to];
      const anchorLine =
        action.anchor === 'statement' && !cursor.isAtLineStart && statement.text !== '' ?
          statement.line : cursor.anchorLine;
      const outerFrame = frames[frames.length - 1];
      return {
        ...cursor,
        branches,
        frames: [
          ...frames.slice(0, -1),
          context.summary === '' ?
            outerFrame : beginStatement(outerFrame, cursor.line, cursor.isAtLineStart),
          createFrame(
            action.to, cursor.line, anchorLine, createCloser(action.closer, group)),
        ],
        anchorLine,
      };
    }
    case 'awaitText':
      return {
        ...cursor,
        awaitedFrames: [...cursor.awaitedFrames, createFrame(
          action.to, cursor.line, cursor.anchorLine, createCloser(action.closer, group))],
      };
    case 'replace':
      return replaceInnermostFrame(cursor, createFrame(
        action.to, cursor.line, cursor.isAtLineStart ? cursor.line : frame.anchorLine));
    case 'close': {
      const index = findClosedFrameIndex(cursor, action);
      return index === null ? cursor : closeFrames(machine, cursor, index);
    }
    case 'endStatement':
      return replaceInnermostFrame(cursor, finishStatement(frame));
    case 'label':
      return replaceInnermostFrame(cursor, finishLabel(frame, cursor.line));
    case 'skip':
      return action.leaves === '' ? cursor : appendToken(machine, cursor, action.leaves);
    default: {
      const unreachable: never = action;
      throw new Error(`Unknown action for ${token}: ${JSON.stringify(unreachable)}`);
    }
  }
}

function appendToken<C extends string>(
  machine: IMachine<C>, cursor: ICursor<C>, token: string): ICursor<C> {
  if (!hasStatements(machine.contexts[getInnermostFrame(cursor).context])) {
    return cursor;
  }
  const frame = beginStatement(getInnermostFrame(cursor), cursor.line, cursor.isAtLineStart);
  return replaceInnermostFrame(cursor, appendToStatement(frame, token, cursor.hasSpace));
}

/** Leave the frame at the index and the frames in it. */
function closeFrames<C extends string>(
  machine: IMachine<C>, cursor: ICursor<C>, index: number): ICursor<C> {
  const closedFrame = cursor.frames[index];
  const { holds, summary } = machine.contexts[closedFrame.context];
  const frame = cursor.frames[index - 1];
  const outerFrame = holds === 'markup' ?
    { ...finishStatement(frame), siblingLine: cursor.line } :
    appendToStatement(frame, summary, true);
  return {
    ...cursor,
    frames: [...cursor.frames.slice(0, index - 1), outerFrame],
    anchorLine: holds === 'markup' ? cursor.line : closedFrame.anchorLine ?? cursor.line,
  };
}

function applyBranch<C extends string>(
  { frames, branches }: IScanState<C>, operation: BranchOperation | undefined): IScanState<C> {
  switch (operation) {
    case undefined:
      return { frames, branches };
    case 'start':
      return { frames, branches: [...branches, frames] };
    case 'alternative':
      return { frames: branches[branches.length - 1] ?? frames, branches };
    case 'end':
      return { frames, branches: branches.slice(0, -1) };
    default: {
      const unreachable: never = operation;
      throw new Error(`Unknown operation: ${unreachable}`);
    }
  }
}

function replaceInnermostFrame<C extends string>(
  cursor: ICursor<C>, frame: IFrame<C>): ICursor<C> {
  return { ...cursor, frames: [...cursor.frames.slice(0, -1), frame] };
}

function finishLine<C extends string>(
  machine: IMachine<C>, cursor: ICursor<C>, text: string): IScanState<C> {
  const context = machine.contexts[getInnermostFrame(cursor).context];
  if (cursor.awaitedFrames.length > 0) {
    // The innermost frame is the text that comes first.
    const frames = [...cursor.frames, ...[...cursor.awaitedFrames].reverse()];
    return { frames, branches: cursor.branches };
  }
  if (hasStatements(context) || !context.endsAtLineBreak || text.endsWith('\\')) {
    return { frames: cursor.frames, branches: cursor.branches };
  }
  return finishLine(machine, closeFrames(machine, cursor, cursor.frames.length - 1), text);
}

function readPlainToken(text: string, offset: number): string {
  PLAIN_TOKEN.lastIndex = offset;
  return PLAIN_TOKEN.exec(text)?.[0] ?? text.substring(offset);
}

function createCloser(source: string | undefined, group: string): RegExp | null {
  return source === undefined ?
    null : new RegExp(source.replace('$1', () => group.replace(/[^\w\s]/g, '\\$&')));
}

function matchAt(pattern: RegExp, text: string, offset: number): RegExpExecArray | null {
  const stickyPattern = getStickyPattern(pattern);
  stickyPattern.lastIndex = offset;
  return stickyPattern.exec(text);
}

const stickyPatterns = new WeakMap<RegExp, RegExp>();

function getStickyPattern(pattern: RegExp): RegExp {
  const cachedPattern = stickyPatterns.get(pattern);
  if (cachedPattern) {
    return cachedPattern;
  }
  const stickyPattern = new RegExp(pattern.source, 'y');
  stickyPatterns.set(pattern, stickyPattern);
  return stickyPattern;
}
