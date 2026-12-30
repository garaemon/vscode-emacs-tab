/**
 * What a rule does to the stack of frames. The innermost frame is the last one.
 *
 * - push: open a frame.
 * - replace: turn the innermost frame into another one.
 * - close: leave the nearest frame of `closes`. The frames of `through` may be unclosed inside it.
 *   Nothing happens if another frame is in between.
 * - awaitText: open a frame at the end of the line, such as "cat <<EOF".
 * - endStatement: finish a statement or an element of a list.
 * - label: finish a line that stands at the depth of the bracket, such as "public:" in C++.
 * - skip: read the text. The statement gets `leaves` instead of it.
 */
export type Action<C extends string> =
  | {
    readonly kind: 'push';
    readonly to: C;
    /**
     * The line whose indent is the base of the frame: the line that holds the token, or the line
     * that starts the statement.
     */
    readonly anchor: 'line' | 'statement';
    /** How a preprocessor directive affects the frames around it. */
    readonly branch?: BranchOperation;
    /**
     * The regular expression that closes the frame, if it depends on the opening token. "$1" stands
     * for the text of the first group of `match`.
     */
    readonly closer?: string;
  }
  | { readonly kind: 'awaitText'; readonly to: C; readonly closer: string }
  | { readonly kind: 'replace'; readonly to: C }
  | {
    readonly kind: 'close';
    readonly closes: readonly C[];
    readonly through: readonly C[];
    /** A line that starts with the token is as deep as the statements, not as the opening line. */
    readonly isInBody?: true;
  }
  | { readonly kind: 'endStatement' }
  | { readonly kind: 'label' }
  | { readonly kind: 'skip'; readonly leaves: string };

/**
 * The alternatives of "#if" can each open the same bracket, so each one starts with the frames of
 * the line before "#if".
 */
export type BranchOperation = 'start' | 'alternative' | 'end';

/** The nodes that a syntax tree can find for a machine. */
export type SyntaxNode = 'jsxTag';

/** What a syntax tree knows about the tokens of a file. */
export interface ISyntaxHints {
  /**
   * Tell whether the token starts the node. Return "unknown" if the code around it is not finished
   * or has an error.
   */
  startsNode(node: SyntaxNode, line: number, column: number): boolean | 'unknown';
}

/** The hints for a file without a syntax tree. */
export const NO_HINTS: ISyntaxHints = { startsNode: () => 'unknown' };

export interface IRule<C extends string> {
  /** The label in the diagram. */
  readonly name: string;
  readonly match: RegExp;
  /** A position is a statement start if it is a line start, too. */
  readonly when?: 'lineStart' | 'statementStart';
  /** What the statement before the token has to look like. See IStatement.text. */
  readonly after?: RegExp;
  /**
   * The node of a syntax tree that the token starts. If a tree knows the token, the tree decides,
   * and `match` and `after` do not matter.
   */
  readonly node?: SyntaxNode;
  readonly action: Action<C>;
}

export interface ICodeContext<C extends string> {
  /**
   * - code: the shared rules apply, and a statement can have several lines.
   * - element: a tag or the children of an element. Only the rules of the context apply, and every
   *   line is as deep as the one before.
   */
  readonly holds: 'code' | 'element';
  /** What the statement around the frame gets in place of the frame, such as "()". */
  readonly summary: string;
  /** The depth of the first statement from the line that opens the frame. */
  readonly levels: 0 | 1;
  readonly continuation: IContinuation;
  /** Rules of this context only. They come before the shared rules. */
  readonly rules: readonly IRule<C>[];
}

/** How a statement in several lines looks. */
export interface IContinuation {
  /** The end of a line which the next line continues. */
  readonly after: RegExp;
  /** The depth of the first line that continues a statement because of `after`. */
  readonly levelsAfter: 0 | 1 | 2;
  /** The start of a line that continues the previous one. */
  readonly before: RegExp;
  /** The depth of the first line that continues a statement because of `before`. */
  readonly levelsBefore: 0 | 1 | 2;
  /** The start of a line that is one level deep in spite of `levelsBefore`, such as "..a" in Dart. */
  readonly oneLevelBefore?: RegExp;
}

export interface ITextContext<C extends string> {
  /**
   * - string: the indent of the lines inside is a part of the program.
   * - comment: the lines inside keep their shape.
   * - directive: the first line starts at the first column.
   * - markup: another language, which the machine cannot indent. The code after it is as deep as
   *   the token that closes the frame, such as "<?php".
   */
  readonly holds: 'string' | 'comment' | 'directive' | 'markup';
  readonly summary: string;
  /** Whether the line break closes the frame, unless a backslash is before it. */
  readonly endsAtLineBreak: boolean;
  readonly rules: readonly IRule<C>[];
}

export type Context<C extends string> = ICodeContext<C> | ITextContext<C>;

/** @return true if the lines in the context get an indent of their own. */
export function hasStatements<C extends string>(context: Context<C>): context is ICodeContext<C> {
  return context.holds === 'code' || context.holds === 'element';
}

/**
 * The transition table of a language. C is the union of the names of its contexts.
 */
export interface IMachine<C extends string> {
  readonly start: C;
  /**
   * The end of a control statement whose body can be a statement without brackets, such as
   * "if ()". It is null if the language has no such statement.
   */
  readonly controlHeader: RegExp | null;
  /** Rules that every context with code has. */
  readonly sharedRules: readonly IRule<C>[];
  readonly contexts: Readonly<Record<C, Context<C>>>;
}

/** Find the rules of a context. The first rule that matches wins. */
export function listRules<C extends string>(
  machine: IMachine<C>, name: C): readonly IRule<C>[] {
  const context = machine.contexts[name];
  return context.holds === 'code' ? [...context.rules, ...machine.sharedRules] : context.rules;
}
