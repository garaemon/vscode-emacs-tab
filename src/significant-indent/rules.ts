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
  /** The token that opens a block at the end of a line. */
  readonly blockOpener: string;
  /** The tokens that can follow a block opener without a value, such as an anchor in YAML. */
  readonly blockLabels: ReadonlySet<string>;
  /** The token in front of an item, such as "-". The contents of the item start behind it. */
  readonly itemMarker: string | null;
  /** The first words of a line that can own a line with the word of the key, such as "if" for "else". */
  readonly partOwners: ReadonlyMap<string, ReadonlySet<string>>;
  /** The first words of a statement that ends its block, such as "return". */
  readonly blockEnds: ReadonlySet<string>;
  /** The last character of a line that the next line continues. */
  readonly lineContinuation: string | null;
}
