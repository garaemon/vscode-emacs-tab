import { Language, Node, Parser, Tree } from 'web-tree-sitter';

/** What is open at the start of a line. */
export interface ILineContext {
  /**
   * The closing brackets that are missing. The innermost one comes first. In JSX, ">" stands for an
   * unfinished tag, and "<" for an element without its closing tag.
   */
  readonly closers: string;
  readonly isInText: boolean;
}

/** The names of the grammars in @vscode/tree-sitter-wasm. */
export type Grammar =
  | 'bash' | 'c-sharp' | 'cpp' | 'go' | 'java' | 'javascript' | 'php' | 'rust' | 'tsx'
  | 'typescript';

const CLOSER_FOR_OPENER: ReadonlyMap<string, string> =
  new Map([
    ['(', ')'], ['[', ']'], ['{', '}'], ['${', '}'], ['$(', ')'], ['#[', ']'],
  ]);

const JSX_TAG = /^jsx_(?:opening|self_closing)_element$/;

const TEXT_NODE = new RegExp('^(?:' + [
  'comment', 'string', 'string_literal', 'char_literal', 'raw_string_literal', 'system_lib_string',
  'template_string', 'regex', 'preproc_arg', 'line_comment', 'block_comment', 'character_literal',
  'verbatim_string_literal', 'interpolated_string_expression', 'interpreted_string_literal',
  'rune_literal', 'encapsed_string', 'heredoc', 'nowdoc', 'raw_string', 'heredoc_body',
  'ansi_c_string', 'text_interpolation', 'text',
].join('|') + ')$');

const TEXT_WITH_CODE = /^(?:template_string|string|interpolated_string_expression|heredoc_body)$/;

/** The brackets of these nodes are a part of a word or a pattern. */
const PLAIN_BRACKET_PARENT = /^(?:case_item|test_command)$/;

export async function createParser(grammar: Grammar): Promise<Parser> {
  await Parser.init();
  const parser = new Parser();
  parser.setLanguage(await Language.load(
    require.resolve(`@vscode/tree-sitter-wasm/wasm/tree-sitter-${grammar}.wasm`)));
  return parser;
}

/**
 * List the context of each line. Return null if the syntax tree has an error, because the tree
 * says nothing reliable about such a file.
 */
export function listLineContexts(
  parser: Parser, lines: readonly string[]): ILineContext[] | null {
  const tree = parser.parse(lines.join('\n'));
  if (tree === null) {
    return null;
  }
  try {
    return tree.rootNode.hasError ? null : readLineContexts(tree, lines.length);
  } finally {
    tree.delete();
  }
}

function readLineContexts(tree: Tree, lineCount: number): ILineContext[] {
  const lineContexts: ILineContext[] = [];
  let context: ILineContext = { closers: '', isInText: false };
  const outerContexts: ILineContext[] = [];
  const enterContext = (nextContext: ILineContext, row: number) => {
    while (lineContexts.length <= row) {
      lineContexts.push(context);
    }
    context = nextContext;
  };
  const visit = (node: Node) => {
    const isText = TEXT_NODE.test(node.type);
    const isTag = JSX_TAG.test(node.type);
    const outerContext = context;
    if (isTag) {
      enterContext({ closers: '>' + context.closers, isInText: false }, node.startPosition.row);
    } else if (node.type === 'jsx_closing_element') {
      enterContext({ ...context, closers: context.closers.substring(1) }, node.startPosition.row);
    } else if (isText) {
      // The first line of a here document is in the text already.
      const row = node.startPosition.row - (node.type === 'heredoc_body' ? 1 : 0);
      enterContext({ ...context, isInText: true }, row);
    } else if (node.childCount === 0 && !node.isNamed &&
      !PLAIN_BRACKET_PARENT.test(node.parent?.type ?? '')) {
      const closer = CLOSER_FOR_OPENER.get(node.type);
      if (closer !== undefined) {
        outerContexts.push(context);
        enterContext(
          { closers: closer + context.closers, isInText: false }, node.startPosition.row);
      } else if (node.type === context.closers[0] && /[)\]}]/.test(node.type)) {
        enterContext(outerContexts.pop() ?? context, node.startPosition.row);
      }
    }
    if (!isText || TEXT_WITH_CODE.test(node.type)) {
      node.children.forEach(visitChild);
    }
    if (isTag) {
      const closers = node.type === 'jsx_opening_element' ?
        '<' + outerContext.closers : outerContext.closers;
      enterContext({ closers, isInText: false }, node.endPosition.row);
    }
    if (isText) {
      // A comment can end with the line break.
      const { row, column } = node.endPosition;
      enterContext(outerContext, column === 0 && node.type !== 'heredoc_body' ? row - 1 : row);
    }
  };
  const visitChild = (node: Node | null) => {
    if (node) {
      visit(node);
    }
  };
  visit(tree.rootNode);
  enterContext(context, lineCount - 1);
  return lineContexts;
}
