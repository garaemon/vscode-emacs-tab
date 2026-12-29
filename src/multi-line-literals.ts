type LiteralKind = 'string' | 'comment';

interface ILiteralLine {
  readonly kind: LiteralKind;
  /** The line whose code contains the literal. */
  readonly openingLine: number;
}

/**
 * The lines of a document whose multi-line literals are folded into the line that opens them.
 */
export interface IFoldedDocument {
  /**
   * The code of each line. The code after a literal belongs to the line that opens the literal, and
   * the other lines of the literal are empty.
   */
  readonly codeLines: readonly string[];
  /** The lines that start inside a literal. */
  readonly literalLines: ReadonlyMap<number, ILiteralLine>;
}

/** The delimiters of comments. The format is the same as language-configuration.json. */
export interface ICommentConfig {
  lineComment?: string | { comment: string } | null;
  blockComment?: [string, string] | null;
}

interface IHereDocument {
  readonly terminator: RegExp;
}

/**
 * - code: text to skip, such as a string that cannot have several lines.
 * - literal: a string or a comment. findEnd returns the offset after it, or null if it is not
 *   closed.
 * - hereDocument: the operator before a string that starts at the next line.
 */
type LiteralRule =
  { readonly type: 'code'; readonly opening: RegExp } |
  {
    readonly type: 'literal';
    readonly kind: LiteralKind;
    readonly opening: RegExp;
    readonly findEnd: (text: string, offset: number, opening: RegExpExecArray) => number | null;
  } |
  {
    readonly type: 'hereDocument';
    readonly opening: RegExp;
    readonly parse: (opening: RegExpExecArray) => IHereDocument;
  };

const SINGLE_LINE_STRINGS: LiteralRule = {
  type: 'code',
  opening: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/,
};

const JAVASCRIPT_RULES: readonly LiteralRule[] = [
  { type: 'literal', kind: 'string', opening: /`/, findEnd: findTemplateEnd },
  SINGLE_LINE_STRINGS,
  {
    // A regular expression can contain a quote. The lookbehind excludes division operators.
    type: 'code',
    opening: /(?<=(?:^|[=(,:;!&|?{}[]|=>|\breturn)\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\//,
  },
];

const JAVA_RULES: readonly LiteralRule[] = [
  createStringRule(/"""/, '"""', true),
  SINGLE_LINE_STRINGS,
];

const GROOVY_RULES: readonly LiteralRule[] = [
  createStringRule(/"""/, '"""', true),
  createStringRule(/'''/, "'''", true),
  SINGLE_LINE_STRINGS,
];

const CPP_RULES: readonly LiteralRule[] = [
  {
    type: 'literal',
    kind: 'string',
    opening: /R"([^()\\\s"]{0,16})\(/,
    findEnd: (text, offset, opening) => findDelimiterEnd(text, offset, `)${opening[1]}"`, false),
  },
  SINGLE_LINE_STRINGS,
];

const PERL_RULES: readonly LiteralRule[] = [
  createHereDocumentRule(/<<(~?)(["']?)([A-Za-z_]\w*)\2/),
  SINGLE_LINE_STRINGS,
];

const STRING_RULES_FOR_LANGUAGE: ReadonlyMap<string, readonly LiteralRule[]> = new Map([
  ['cpp', CPP_RULES],
  ['csharp', [
    createStringRule(/"""/, '"""', false),
    {
      type: 'literal',
      kind: 'string',
      opening: /(?:@\$?|\$@)"/,
      // A doubled quote is an escaped quote.
      findEnd: (text, offset) => findPatternEnd(text, offset, /(?:[^"]|"")*"/y),
    },
    SINGLE_LINE_STRINGS,
  ]],
  ['cuda-cpp', CPP_RULES],
  ['dart', GROOVY_RULES],
  ['go', [createStringRule(/`/, '`', false), SINGLE_LINE_STRINGS]],
  ['groovy', GROOVY_RULES],
  ['java', JAVA_RULES],
  ['javascript', JAVASCRIPT_RULES],
  ['javascriptreact', JAVASCRIPT_RULES],
  ['julia', JAVA_RULES],
  ['kotlin', JAVA_RULES],
  ['lua', [
    {
      type: 'literal',
      kind: 'string',
      opening: /\[(=*)\[/,
      findEnd: (text, offset, opening) => findDelimiterEnd(text, offset, `]${opening[1]}]`, false),
    },
    SINGLE_LINE_STRINGS,
  ]],
  ['objective-cpp', CPP_RULES],
  ['perl', PERL_RULES],
  ['php', [
    { type: 'code', opening: /\?>(?:(?!<\?)[^])*/ },
    // "#[" starts an attribute.
    { type: 'code', opening: /(?:#(?!\[)|\/\/)(?:(?!\?>).)*/ },
    {
      type: 'hereDocument',
      opening: /<<<[ \t]*(["']?)([A-Za-z_]\w*)\1(?=\n)/,
      parse: (opening) => ({ terminator: new RegExp(`^[ \\t]*${opening[2]}\\b`, 'gm') }),
    },
    createStringRule(/"/, '"', true),
    createStringRule(/'/, "'", true),
  ]],
  ['powershell', [
    createStringRule(/@"(?=\n)/, '\n"@', false),
    createStringRule(/@'(?=\n)/, "\n'@", false),
    SINGLE_LINE_STRINGS,
  ]],
  ['r', [createStringRule(/"/, '"', true), createStringRule(/'/, "'", true)]],
  ['ruby', [createHereDocumentRule(/<<([~-]?)(["'`]?)([A-Z_]\w*)\2/), SINGLE_LINE_STRINGS]],
  ['rust', [
    {
      type: 'literal',
      kind: 'string',
      opening: /\br(#*)"/,
      findEnd: (text, offset, opening) => findDelimiterEnd(text, offset, `"${opening[1]}`, false),
    },
    createStringRule(/"/, '"', true),
    // Skip only characters, because "'" also starts a lifetime.
    { type: 'code', opening: /'(?:\\.|[^'\\\n])'/ },
  ]],
  ['scala', JAVA_RULES],
  ['shellscript', [
    { type: 'code', opening: /\\./ },
    createHereDocumentRule(/(?<!<)<<(-?)[ \t]*(["']?)([A-Za-z_]\w*)\2/),
    createStringRule(/"/, '"', true),
    createStringRule(/'/, "'", false),
  ]],
  ['swift', JAVA_RULES],
  ['typescript', JAVASCRIPT_RULES],
  ['typescriptreact', JAVASCRIPT_RULES],
]);

/**
 * Find the strings and the block comments that have several lines, and fold them. Ignore the
 * comments whose lines start with "*", because their lines are indented like code.
 */
export function foldMultiLineLiterals(
  lines: readonly string[], languageId: string, comments: ICommentConfig): IFoldedDocument {
  const text = lines.join('\n');
  const rules = [
    ...createCommentRules(comments),
    ...STRING_RULES_FOR_LANGUAGE.get(languageId) ?? [SINGLE_LINE_STRINGS],
  ];
  const nextRule = new RegExp(rules.map((rule) => `(?:${removeGroups(rule)})`).join('|'), 'g');
  const folder = new LiteralFolder(text, lines.length);
  if (languageId === 'php') {
    folder.addCode(Math.max(text.indexOf('<?'), 0));
  }

  for (;;) {
    nextRule.lastIndex = folder.offset;
    const start = nextRule.exec(text)?.index ?? text.length;
    if (folder.foldHereDocumentBefore(start)) {
      continue;
    }
    folder.addCode(start);
    if (start === text.length) {
      return folder.getResult();
    }
    applyFirstRule(folder, text, rules);
  }
}

/**
 * Fold the preprocessor directives of C, so that they do not affect the indent of the code around
 * them. The lines after a backslash belong to the directive.
 */
export function foldPreprocessorDirectives(
  { codeLines, literalLines }: IFoldedDocument): IFoldedDocument {
  const nextCodeLines = [...codeLines];
  const nextLiteralLines = new Map(literalLines);
  let directiveLine: number | null = null;
  codeLines.forEach((code, line) => {
    if (directiveLine !== null) {
      nextLiteralLines.set(line, { kind: 'comment', openingLine: directiveLine });
    } else if (!literalLines.has(line) && isPreprocessorDirective(code)) {
      directiveLine = line;
    }
    if (directiveLine !== null) {
      nextCodeLines[line] = '';
      directiveLine = code.endsWith('\\') ? directiveLine : null;
    }
  });
  return { codeLines: nextCodeLines, literalLines: nextLiteralLines };
}

export function isPreprocessorDirective(line: string): boolean {
  return /^\s*#/.test(line);
}

function applyFirstRule(folder: LiteralFolder, text: string, rules: readonly LiteralRule[]): void {
  for (const rule of rules) {
    const pattern = new RegExp(rule.opening.source, 'y');
    pattern.lastIndex = folder.offset;
    const opening = pattern.exec(text);
    if (!opening) {
      continue;
    }
    const openingEnd = pattern.lastIndex;
    if (rule.type === 'literal') {
      const end = rule.findEnd(text, openingEnd, opening);
      if (end !== null) {
        folder.addLiteral(rule.kind, end);
        return;
      }
    } else if (rule.type === 'hereDocument') {
      folder.expectHereDocument(rule.parse(opening), openingEnd);
    }
    folder.addCode(openingEnd);
    return;
  }
  // The joined pattern is looser than the rules because it has no back references.
  folder.addCode(folder.offset + 1);
}

/**
 * Splits a text into code and literals from the beginning to the end.
 */
class LiteralFolder {
  public offset = 0;
  private line = 0;
  /** The line that receives the code. It stays at the opening line after a literal. */
  private codeLine = 0;
  private hereDocuments: IHereDocument[] = [];
  private hereDocumentOffset = 0;
  private readonly codeLines: string[];
  private readonly literalLines = new Map<number, ILiteralLine>();

  public constructor(private readonly text: string, lineCount: number) {
    this.codeLines = new Array<string>(lineCount).fill('');
  }

  public getResult(): IFoldedDocument {
    return { codeLines: this.codeLines, literalLines: this.literalLines };
  }

  public addCode(end: number): void {
    this.text.substring(this.offset, end).split('\n').forEach((code, index) => {
      if (index > 0) {
        this.codeLine = ++this.line;
      }
      this.codeLines[this.codeLine] += code;
    });
    this.offset = end;
  }

  public addLiteral(kind: LiteralKind, end: number): void {
    const literal = this.text.substring(this.offset, end);
    const [, ...followingLines] = literal.split('\n');
    const isAligned = kind === 'comment' &&
      followingLines.every((line) => line.trimStart().startsWith('*'));
    if (followingLines.length === 0 || isAligned) {
      this.addCode(end);
      return;
    }
    this.codeLines[this.codeLine] += kind === 'string' ? '""' : '';
    this.skipLines(kind, followingLines.length);
    this.offset = end;
  }

  public expectHereDocument(hereDocument: IHereDocument, openingEnd: number): void {
    if (this.hereDocuments.length === 0) {
      const lineEnd = this.text.indexOf('\n', openingEnd);
      this.hereDocumentOffset = lineEnd < 0 ? this.text.length : lineEnd;
    }
    this.hereDocuments.push(hereDocument);
  }

  /**
   * @return {boolean} true if the expected here documents start before the offset.
   */
  public foldHereDocumentBefore(offset: number): boolean {
    if (this.hereDocuments.length === 0 || offset < this.hereDocumentOffset) {
      return false;
    }
    this.addCode(Math.max(this.hereDocumentOffset, this.offset));
    for (const { terminator } of this.hereDocuments) {
      terminator.lastIndex = this.offset + 1;
      if (terminator.test(this.text)) {
        const body = this.text.substring(this.offset, terminator.lastIndex);
        this.skipLines('string', body.split('\n').length - 1);
        this.offset = terminator.lastIndex;
      }
    }
    this.hereDocuments = [];
    return true;
  }

  private skipLines(kind: LiteralKind, count: number): void {
    for (let i = 0; i < count; ++i) {
      this.literalLines.set(++this.line, { kind, openingLine: this.codeLine });
    }
  }
}

function createCommentRules({ lineComment, blockComment }: ICommentConfig): LiteralRule[] {
  const rules: LiteralRule[] = [];
  if (blockComment) {
    const [opening, closing] = blockComment;
    rules.push({
      type: 'literal',
      kind: 'comment',
      opening: new RegExp(escapeRegExp(opening)),
      findEnd: (text, offset) => findDelimiterEnd(text, offset, closing, false),
    });
  }
  const prefix = typeof lineComment === 'string' ? lineComment : lineComment?.comment;
  if (prefix) {
    // "#" is not a comment in the middle of a word, such as "$#" in shell scripts.
    const boundary = prefix === '//' ? '' : '(?<!\\S)';
    rules.push({ type: 'code', opening: new RegExp(`${boundary}${escapeRegExp(prefix)}.*`) });
  }
  return rules;
}

function createStringRule(opening: RegExp, closing: string, hasEscape: boolean): LiteralRule {
  return {
    type: 'literal',
    kind: 'string',
    opening,
    findEnd: (text, offset) => findDelimiterEnd(text, offset, closing, hasEscape),
  };
}

/**
 * @param {RegExp} opening its groups are the flag that allows an indented terminator, the quote,
 *   and the terminator.
 */
function createHereDocumentRule(opening: RegExp): LiteralRule {
  return {
    type: 'hereDocument',
    opening,
    parse: ([, indentFlag, , word]) => ({
      terminator: new RegExp(`^${indentFlag ? '[ \\t]*' : ''}${word}$`, 'gm'),
    }),
  };
}

function findDelimiterEnd(
  text: string, offset: number, delimiter: string, hasEscape: boolean): number | null {
  const pattern = new RegExp(`${hasEscape ? '\\\\[^]|' : ''}${escapeRegExp(delimiter)}`, 'g');
  pattern.lastIndex = offset;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (match[0] === delimiter) {
      return pattern.lastIndex;
    }
  }
  return null;
}

function findPatternEnd(text: string, offset: number, pattern: RegExp): number | null {
  pattern.lastIndex = offset;
  return pattern.test(text) ? pattern.lastIndex : null;
}

/**
 * Find the end of a template literal. The expressions in "${}" can contain other templates.
 */
function findTemplateEnd(text: string, offset: number): number | null {
  const token = /\\[^]|`|\$\{/g;
  token.lastIndex = offset;
  for (let match = token.exec(text); match; match = token.exec(text)) {
    if (match[0] === '`') {
      return token.lastIndex;
    }
    if (match[0] === '${') {
      const end = findExpressionEnd(text, token.lastIndex);
      if (end === null) {
        return null;
      }
      token.lastIndex = end;
    }
  }
  return null;
}

function findExpressionEnd(text: string, offset: number): number | null {
  const token = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[`{}]/g;
  token.lastIndex = offset;
  let depth = 1;
  for (let match = token.exec(text); match; match = token.exec(text)) {
    if (match[0] === '{') {
      ++depth;
    } else if (match[0] === '}' && --depth === 0) {
      return token.lastIndex;
    } else if (match[0] === '`') {
      const end = findTemplateEnd(text, token.lastIndex);
      if (end === null) {
        return null;
      }
      token.lastIndex = end;
    }
  }
  return null;
}

/** Drop back references, whose numbers change when the patterns are joined. */
function removeGroups(rule: LiteralRule): string {
  return rule.opening.source.replace(/\\[12]/g, '["\'`]?');
}

function escapeRegExp(text: string): string {
  return text.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
}
