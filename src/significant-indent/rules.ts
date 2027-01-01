/** How to indent a language whose blocks are represented by indentation. */
export interface ISignificantIndentRules {
  /** The nodes whose contents are not code, such as a string. */
  readonly texts: ReadonlySet<string>;
  /** The texts that start at the end of a line, and go on until the indent ends them. */
  readonly indentedTexts: ReadonlySet<string>;
  /** The quotes that can have several lines between them. */
  readonly multiLineQuotes: ReadonlySet<string>;
  /** Whether every line between the quotes is deeper than the statement around them. */
  readonly isQuotedTextIndented: boolean;
  readonly comments: ReadonlySet<string>;
  /** The tokens that are only a part of the indent. */
  readonly indentTokens: ReadonlySet<string>;
  /** Whether the parser needs the tabs at the start of a line. */
  readonly hasSignificantTabs: boolean;
  /** The token that opens a block. null if only items have contents. */
  readonly blockOpener: string | null;
  /** Whether code can follow the block opener in its line. */
  readonly hasCodeBehindOpener: boolean;
  /** The tokens that can follow a block opener without a value, such as an anchor in YAML. */
  readonly blockLabels: ReadonlySet<string>;
  /** The start of an item, such as "-". The contents of the item start behind it. */
  readonly itemStart: RegExp | null;
  /** The start of a line that is as deep as the last line of this kind, whatever is above it. */
  readonly outerStart: RegExp | null;
  /** The first words of a line that can own a line with the word of the key, such as "if" for "else". */
  readonly partOwners: ReadonlyMap<string, ReadonlySet<string>>;
  /** The first words of a statement that ends its block, such as "return". */
  readonly blockEnds: ReadonlySet<string>;
  /** The last character of a line that the next line continues. */
  readonly lineContinuation: string | null;
}
