/** The tokens around a comment or a string. */
export interface ITextDelimiters {
  readonly opener: string;
  readonly closer: string;
}

/** The lines for a preprocessor, such as "#if". The parser does not see them. */
export interface IDirectiveRules {
  /** The start of a directive at the first column. */
  readonly start: RegExp;
  /** All comments and strings, because a line in one of them can look like a directive. */
  readonly texts: RegExp;
  /** A line with nothing but a macro. The grammar expects ";" after it. null if macros are rare. */
  readonly macro: RegExp | null;
}

/**
 * How the nodes of a grammar indent the lines in them. The names are the types of nodes. The lines
 * in a node without a rule continue the statement around the node, one level deeper.
 */
export interface IIndentRules {
  /** The closing token of each opening token. The lines between them are one level deeper. */
  readonly brackets: ReadonlyMap<string, string>;
  /** The tokens between two parts with brackets, such as "else" between "then" and "fi". */
  readonly bracketSeparators: ReadonlyMap<string, string>;
  /** The nodes whose "<" and ">" are brackets, not operators. */
  readonly angleBrackets: ReadonlySet<string>;
  /** The nodes that hold statements without brackets around them. */
  readonly statementLists: ReadonlySet<string>;
  /** The token that ends the label of a clause, such as ":" of "case". The body is deeper. */
  readonly clauses: ReadonlyMap<string, string>;
  /** The start of a line with the label of a clause. */
  readonly clauseStart: RegExp;
  /** How much deeper than the "switch" its clauses are. */
  readonly clauseLevels: 0 | 1;
  /** The tokens that end a clause in front of the next label, such as ";;". */
  readonly clauseEnds: ReadonlySet<string>;
  /** The start of a line that is as deep as the block around it, such as a label for "goto". */
  readonly outdentedStart: RegExp | null;
  /** The statements whose body can be a statement without brackets, such as "if (a)". */
  readonly controls: ReadonlySet<string>;
  /** The tokens and nodes that end the header of a control. The body follows. */
  readonly controlHeaderEnds: ReadonlySet<string>;
  /** The first tokens of the controls, for code with an error. */
  readonly controlKeywords: ReadonlySet<string>;
  /**
   * The first words of the headers that can have several lines without brackets, for code with an
   * error. The value tells what the braces after the header hold.
   */
  readonly headers: ReadonlyMap<string, 'clauses' | 'code'>;
  /** The parts of a statement that are as deep as the statement, such as "else". */
  readonly statementParts: ReadonlySet<string>;
  /** The nodes with braces that are the body of the statement around them. */
  readonly bodies: ReadonlySet<string>;
  /** The nodes and keywords whose braces do not indent the lines, such as "namespace". */
  readonly flatBodies: ReadonlySet<string>;
  /** The functions in an expression. Their bodies are relative to the line of the brace. */
  readonly lambdas: ReadonlySet<string>;
  /** The nodes in front of a declaration that can have a line of their own. */
  readonly annotations: ReadonlySet<string>;
  /** The nodes whose braces hold an expression, as parentheses do. */
  readonly expressionBraces: ReadonlySet<string>;
  /** The expressions whose lines are alike in parentheses, if the lines end with an operator. */
  readonly operatorExpressions: ReadonlySet<string>;
  readonly comments: ReadonlySet<string>;
  /** The nodes whose lines keep their indent, because it is a part of the program. */
  readonly texts: ReadonlySet<string>;
  /**
   * The nodes in `texts` that start in a line of their own, although the statement with the string
   * is above. No line is as deep as them.
   */
  readonly hereDocuments: ReadonlySet<string>;
  /** The nodes whose code the parser does not read, such as the arguments of a macro in Rust. */
  readonly tokenLists: ReadonlySet<string>;
  /** The nodes with code in another language, such as HTML in PHP. These rules do not apply. */
  readonly markups: ReadonlySet<string>;
  /**
   * Change code that the grammar misreads, before the parser sees it. The function keeps the number
   * of lines. It keeps the start of each line too, unless it empties the line. null if the grammar
   * needs no change.
   */
  readonly rewriteCode: ((code: string) => string) | null;
  /** The blocks of a template language around the elements. null if the language has none. */
  readonly templateBlocks: ITemplateBlockRules | null;
  /** The code of other languages with rules, such as JavaScript in HTML. null if there is none. */
  readonly embeddedCode: IEmbeddedCodeRules | null;
  /** null if the language has no preprocessor. */
  readonly directives: IDirectiveRules | null;
  /** The comments and strings that can have several lines, in case the code lacks an end. */
  readonly textDelimiters: readonly ITextDelimiters[];
  /** The elements of JSX, HTML or XML. null if the language has none. */
  readonly elements: IElementRules | null;
  /** The lists of Lisp. null if the language has none. */
  readonly forms: IFormRules | null;
  /** The tokens that the next line continues, for code with an error. */
  readonly trailingOperators: ReadonlySet<string>;
  /** The start of a line that continues the line above. */
  readonly leadingOperator: RegExp;
  readonly continuation: IContinuationRules;
}

export interface IEmbeddedCodeRules {
  /** The node with the code. It follows the opening tag. */
  readonly node: string;
  /** The first entry that fits the opening tag wins. The node holds no code if none fits. */
  readonly languages: readonly IEmbeddedLanguage[];
}

export interface IEmbeddedLanguage {
  readonly openingTag: RegExp;
  /** null if the lines keep their indent. */
  readonly languageId: string | null;
}

/** How much deeper the second line of a statement is. */
export interface IContinuationRules {
  readonly levels: 1 | 2;
  /** The start of a line that is only one level deeper, such as ".." in Dart. */
  readonly oneLevelStart: RegExp | null;
}

export const ONE_LEVEL_CONTINUATION: IContinuationRules = { levels: 1, oneLevelStart: null };

/** Matches no line. */
export const NO_LINE = /^(?!)/;

/** A table for a language that has only brackets. Other tables add their nodes to it. */
export const BRACKET_RULES: IIndentRules = {
  brackets: new Map([['{', '}'], ['(', ')'], ['[', ']']]),
  bracketSeparators: new Map(),
  angleBrackets: new Set(),
  statementLists: new Set(),
  clauses: new Map(),
  clauseStart: NO_LINE,
  clauseLevels: 0,
  clauseEnds: new Set(),
  outdentedStart: null,
  controls: new Set(),
  controlHeaderEnds: new Set(),
  controlKeywords: new Set(),
  headers: new Map(),
  statementParts: new Set(),
  bodies: new Set(),
  flatBodies: new Set(),
  lambdas: new Set(),
  annotations: new Set(),
  expressionBraces: new Set(),
  operatorExpressions: new Set(),
  comments: new Set(['comment']),
  texts: new Set(),
  hereDocuments: new Set(),
  tokenLists: new Set(),
  markups: new Set(),
  rewriteCode: null,
  templateBlocks: null,
  embeddedCode: null,
  directives: null,
  textDelimiters: [],
  elements: null,
  forms: null,
  trailingOperators: new Set(),
  leadingOperator: NO_LINE,
  continuation: ONE_LEVEL_CONTINUATION,
};

/** How to align the lines in a list such as "(a b c)". */
export interface IFormRules {
  /** The nodes that can be the name of a function or a macro. */
  readonly names: ReadonlySet<string>;
  /** The names whose lines are two columns deeper. The lines of others align with the argument. */
  readonly bodyStart: RegExp;
  /** The names without arguments, such as "do". The lines align with an element behind the name. */
  readonly plainBodyStart: RegExp;
  /** The names whose lists are methods, such as "deftype". */
  readonly methodOwnerStart: RegExp;
}

/** Blocks such as "{{#if a}}", "{{else}}", and "{{/if}}". */
export interface ITemplateBlockRules {
  /** The nodes with the tags and the children. */
  readonly block: string;
  readonly openingTag: string;
  readonly closingTag: string;
  /** A tag without children. In an ERROR node, the parser also reads a closing tag as one. */
  readonly singleTag: string;
  /** The start of a line that is as deep as the opening tag, such as "else" or a closing tag. */
  readonly partStart: RegExp;
  readonly closingTagStart: RegExp;
}

export interface IElementRules {
  /** The nodes with the tags and the children. */
  readonly elements: ReadonlySet<string>;
  readonly openingTag: string;
  readonly closingTag: string;
  readonly selfClosingTag: string;
  /** The start of an element whose children are as deep as the element. null if there is none. */
  readonly flatStart: RegExp | null;
  /** The start of an element without children and without a closing tag, such as "<br>". */
  readonly voidStart: RegExp | null;
  /** The start of an element whose lines keep their indent, such as "<pre>". */
  readonly textStart: RegExp | null;
}
