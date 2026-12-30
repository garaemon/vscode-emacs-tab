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
export type Grammar = 'cpp' | 'javascript' | 'tsx' | 'typescript';

const CLOSER_FOR_OPENER: ReadonlyMap<string, string> =
  new Map([['(', ')'], ['[', ']'], ['{', '}'], ['${', '}']]);

const JSX_TAG = /^jsx_(?:opening|self_closing)_element$/;

const TEXT_NODE = new RegExp('^(?:' + [
  'comment', 'string', 'string_literal', 'char_literal', 'raw_string_literal', 'system_lib_string',
  'template_string', 'regex', 'preproc_arg',
].join('|') + ')$');

const TEXT_WITH_CODE = 'template_string';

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
      enterContext({ ...context, isInText: true }, node.startPosition.row);
    } else if (node.childCount === 0 && !node.isNamed) {
      const closer = CLOSER_FOR_OPENER.get(node.type);
      if (closer !== undefined) {
        enterContext(
          { closers: closer + context.closers, isInText: false }, node.startPosition.row);
      } else if (node.type === context.closers[0] && /[)\]}]/.test(node.type)) {
        enterContext({ ...context, closers: context.closers.substring(1) }, node.startPosition.row);
      }
    }
    if (!isText || node.type === TEXT_WITH_CODE) {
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
      enterContext(outerContext, column === 0 ? row - 1 : row);
    }
  };
  const visitChild = (node: Node | null) => {
    if (node?.type === 'template_substitution') {
      const outerContext = context;
      node.children.forEach(visitChild);
      enterContext(outerContext, node.endPosition.row);
    } else if (node) {
      visit(node);
    }
  };
  visit(tree.rootNode);
  enterContext(context, lineCount - 1);
  return lineContexts;
}
