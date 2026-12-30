import { ICodeContext } from './machine';

/** A control statement without braces whose body is the next statement, such as "if (a)". */
interface IControl {
  readonly line: number;
  readonly acceptsElse: boolean;
}

export interface IStatement {
  /**
   * The code of the statement so far. Frames are replaced with their summaries, so "if (a &&" and
   * "b)" in two lines become "if ()". It is empty before the first token.
   */
  readonly text: string;
  readonly line: number;
  readonly startsLine: boolean;
  /** The last line that continues the statement. */
  readonly continuationLine: number | null;
  /** The control statements around the statement. The outermost one is the first. */
  readonly controls: readonly IControl[];
}

export interface IFrame<C extends string> {
  readonly context: C;
  /** The pattern that closes the frame, or null if the rules of the context close it. */
  readonly closer: RegExp | null;
  /** The line that contains the opening token. */
  readonly openingLine: number;
  /** The line whose indent is the base of the frame. The frame of the whole file has none. */
  readonly anchorLine: number | null;
  readonly statement: IStatement;
  /** The controls of the finished statement, which "else" can continue. */
  readonly finishedControls: readonly IControl[];
  /** The line that starts the last finished statement. */
  readonly siblingLine: number | null;
  /** The line of the last label, such as "public:". */
  readonly labelLine: number | null;
}

/** An indent relative to the current indent of another line. */
export interface IPlace {
  /** null stands for the first column. */
  readonly baseLine: number | null;
  readonly levels: number;
}

const EMPTY_STATEMENT: IStatement = {
  text: '', line: 0, startsLine: false, continuationLine: null, controls: [],
};

const DO_WHILE = /^do\b.* while ?\(\)$/;
const IF_WITHOUT_ELSE = /(?<![.\w$])(?:else)?if\b(?!.*(?<![.\w$])else$|.*(?<![.\w$])else (?!if\b))/;

export function createFrame<C extends string>(
  context: C, openingLine: number, anchorLine: number | null,
  closer: RegExp | null = null): IFrame<C> {
  return {
    context, closer, openingLine, anchorLine, statement: EMPTY_STATEMENT, finishedControls: [],
    siblingLine: null, labelLine: null,
  };
}

/** Record where the next statement starts, unless the frame is in a statement already. */
export function beginStatement<C extends string>(
  frame: IFrame<C>, line: number, startsLine: boolean): IFrame<C> {
  const { statement } = frame;
  return statement.text === '' ? { ...frame, statement: { ...statement, line, startsLine } } : frame;
}

export function appendToStatement<C extends string>(
  frame: IFrame<C>, token: string, hasSpace: boolean): IFrame<C> {
  if (token === '') {
    return frame;
  }
  const { statement } = frame;
  const separator = statement.text !== '' && hasSpace ? ' ' : '';
  return { ...frame, statement: { ...statement, text: statement.text + separator + token } };
}

export function finishStatement<C extends string>(frame: IFrame<C>): IFrame<C> {
  const { statement } = frame;
  if (statement.text === '') {
    return frame;
  }
  const controls = [
    ...statement.controls,
    { line: statement.line, acceptsElse: IF_WITHOUT_ELSE.test(statement.text) },
  ];
  const isInOwnLine = statement.controls.length > 0 || statement.startsLine;
  return {
    ...frame,
    statement: EMPTY_STATEMENT,
    finishedControls: controls,
    siblingLine: isInOwnLine ? controls[0].line : frame.siblingLine,
  };
}

/** Finish a label, and forget the statement that it belongs to. */
export function finishLabel<C extends string>(frame: IFrame<C>, line: number): IFrame<C> {
  return { ...finishStatement(frame), statement: EMPTY_STATEMENT, labelLine: line };
}

export interface IPlacedLine<C extends string> {
  /** The frame just before the first token of the line. */
  readonly frame: IFrame<C>;
  readonly place: IPlace;
}

/**
 * Decide whether a line continues the statement of the frame, and where the line belongs.
 * @param nextText the code of the line without the indent. It is empty for a comment.
 */
export function placeLine<C extends string>(
  context: ICodeContext<C>, controlHeader: RegExp | null, frame: IFrame<C>, line: number,
  nextText: string): IPlacedLine<C> {
  const { statement } = frame;
  if (context.holds === 'element') {
    // Words such as "else" are text here, not keywords.
    const finishedFrame = finishStatement(frame);
    return { frame: finishedFrame, place: placeSibling(context, finishedFrame) };
  }
  if (statement.text === '') {
    return placeNewStatement(context, frame, nextText);
  }
  const { continuation } = context;
  const startsWithOperator = continuation.before.test(nextText);
  // The bracket opens the body of a header that ends with a list of types, or of a lambda.
  const opensBody = nextText.startsWith('{') && /(?:,|=>|->)$/.test(statement.text);
  if (startsWithOperator || !opensBody && continuation.after.test(statement.text)) {
    const levelsBefore =
      continuation.oneLevelBefore?.test(nextText) ? 1 : continuation.levelsBefore;
    const levels = startsWithOperator ? levelsBefore : continuation.levelsAfter;
    return {
      frame: { ...frame, statement: { ...statement, continuationLine: line } },
      place: placeContinuation(context, frame, levels),
    };
  }
  if (nextText.startsWith('{')) {
    return { frame, place: { baseLine: statement.line, levels: 0 } };
  }
  if (controlHeader?.test(statement.text) && !DO_WHILE.test(statement.text)) {
    const control: IControl = {
      line: statement.line, acceptsElse: IF_WITHOUT_ELSE.test(statement.text),
    };
    const bodyFrame = {
      ...frame, statement: { ...EMPTY_STATEMENT, controls: [...statement.controls, control] },
    };
    return placeNewStatement(context, bodyFrame, nextText);
  }
  return placeNewStatement(context, finishStatement(frame), nextText);
}

function placeContinuation<C extends string>(
  context: ICodeContext<C>, frame: IFrame<C>, levels: number): IPlace {
  const { statement } = frame;
  if (statement.continuationLine !== null) {
    return { baseLine: statement.continuationLine, levels: 0 };
  }
  // The rest of an expression after "foo(" is as deep as an expression in its own line.
  if (context.continuation.levelsAfter === 0 && !statement.startsLine) {
    return placeFirstStatement(context, frame);
  }
  return { baseLine: statement.line, levels };
}

function placeFirstStatement<C extends string>(
  context: ICodeContext<C>, frame: IFrame<C>): IPlace {
  return { baseLine: frame.anchorLine, levels: frame.anchorLine === null ? 0 : context.levels };
}

function placeNewStatement<C extends string>(
  context: ICodeContext<C>, frame: IFrame<C>, nextText: string): IPlacedLine<C> {
  const { controls } = frame.statement;
  if (controls.length > 0) {
    return { frame, place: { baseLine: controls[controls.length - 1].line, levels: 1 } };
  }
  if (/^else(?:if)?\b/.test(nextText)) {
    const ifIndex = frame.finishedControls.map(({ acceptsElse }) => acceptsElse).lastIndexOf(true);
    if (ifIndex >= 0) {
      return {
        frame: {
          ...frame,
          statement: { ...EMPTY_STATEMENT, controls: frame.finishedControls.slice(0, ifIndex) },
        },
        place: { baseLine: frame.finishedControls[ifIndex].line, levels: 0 },
      };
    }
  }
  return { frame, place: placeSibling(context, frame) };
}

function placeSibling<C extends string>(context: ICodeContext<C>, frame: IFrame<C>): IPlace {
  return frame.siblingLine === null ?
    placeFirstStatement(context, frame) : { baseLine: frame.siblingLine, levels: 0 };
}
