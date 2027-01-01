import * as path from 'path';
import { DecideIndents } from '../indentDecision';
import { RULES_FOR_LANGUAGE } from '../tree-indent/languages';
import { createIndentRuleDocument } from './indentRuleDocument';

const DIRECTORY = path.resolve(__dirname, '../../docs/syntax-trees');

export interface IDocument {
  readonly filename: string;
  readonly content: string;
}

interface ITable {
  /** The document is named after this language. The other languages of the table use it too. */
  readonly languageId: string;
  readonly title: string;
  readonly example: readonly string[];
}

const TABLES: readonly ITable[] = [
  {
    languageId: 'javascript',
    title: 'JavaScript and TypeScript',
    example: [
      'switch (a) {',
      '    case 1:',
      '        if (b &&',
      '            c) {',
      '            d(() => {',
      '                e();',
      '            });',
      '        }',
      '}',
    ],
  },
  {
    languageId: 'cpp',
    title: 'C and C++',
    example: [
      'namespace a {',
      'template <typename T>',
      'class B : public C {',
      'public:',
      '    B(T d)',
      '        : d_(d) {',
      '#ifdef E',
      '        f();',
      '#endif',
      '    }',
      '};',
      '}',
    ],
  },
  {
    languageId: 'objective-c',
    title: 'Objective-C',
    example: [
      '@implementation A',
      '- (void)b',
      '{',
      '    [c d:^{',
      '        e();',
      '    }];',
      '}',
      '@end',
    ],
  },
  {
    languageId: 'csharp',
    title: 'C#',
    example: [
      '[A]',
      'class B',
      '{',
      '    int C() =>',
      '        d switch',
      '        {',
      '            1 => 2,',
      '        };',
      '}',
    ],
  },
  {
    languageId: 'dart',
    title: 'Dart',
    example: [
      'class A {',
      '    final a = b',
      '            .c();',
      '    void d() {',
      '        e',
      '            ..f()',
      '            ..g();',
      '    }',
      '}',
    ],
  },
  {
    languageId: 'swift',
    title: 'Swift',
    example: [
      'func a() {',
      '    switch b {',
      '    case .c:',
      '        d { e in',
      '            f(e)',
      '        }',
      '    }',
      '}',
    ],
  },
  {
    languageId: 'groovy',
    title: 'Groovy',
    example: [
      'class A {',
      '    def b() {',
      '        c d: 1,',
      '            e: 2',
      '        f.each { g ->',
      '            h()',
      '        }',
      '    }',
      '}',
    ],
  },
  {
    languageId: 'java',
    title: 'Java',
    example: [
      '@A',
      'class B',
      '    implements C {',
      '    int d = switch (e) {',
      '        case 1 -> 2;',
      '        default -> f',
      '            .g();',
      '    };',
      '}',
    ],
  },
  {
    languageId: 'go',
    title: 'Go',
    example: [
      'func a() {',
      '    b := []int{',
      '        1,',
      '    }',
      'c:',
      '    switch d {',
      '    case 1:',
      '        break c',
      '    }',
      '}',
    ],
  },
  {
    languageId: 'rust',
    title: 'Rust',
    example: [
      'fn a<T>(b: T) -> C',
      'where',
      '    T: D,',
      '{',
      '    match b {',
      '        E',
      '        | F => g',
      '            .h(),',
      '    }',
      '}',
    ],
  },
  {
    languageId: 'php',
    title: 'PHP',
    example: [
      '<?php',
      'if ($a):',
      '    $b',
      '        ->c([',
      '            1,',
      '        ]);',
      'else:',
      '    d();',
      'endif;',
    ],
  },
  {
    languageId: 'shellscript',
    title: 'Shell scripts',
    example: [
      'if a &&',
      '    b',
      'then',
      '    case $c in',
      '        d | e)',
      '            f',
      '            ;;',
      '    esac',
      'fi',
    ],
  },
  {
    languageId: 'css',
    title: 'CSS, SCSS, and Less',
    example: [
      '@media print {',
      '    .a,',
      '    .b {',
      '        color: red;',
      '        transition: c 1s,',
      '            d 2s;',
      '    }',
      '}',
    ],
  },
  {
    languageId: 'json',
    title: 'JSON',
    example: ['{', '    "a": [', '        1,', '        {', '            "b": 2', '        }', '    ]', '}'],
  },
  {
    languageId: 'clojure',
    title: 'Clojure',
    example: [
      '(defn a [b]',
      '  (let [c 1',
      '        d {:e 2',
      '           :f 3}]',
      '    (g c',
      '       d)',
      '    (h',
      '     b)))',
    ],
  },
  {
    languageId: 'dockerfile',
    title: 'Dockerfile',
    example: ['FROM a', 'RUN b && \\', '    c \\', '    && d', 'CMD ["e"]'],
  },
  {
    languageId: 'julia',
    title: 'Julia',
    example: [
      'module A',
      'function b(c)',
      '    if c &&',
      '        d',
      '        e(c) do f',
      '            f',
      '        end',
      '    else',
      '        g',
      '    end',
      'end',
      'end',
    ],
  },
  {
    languageId: 'lua',
    title: 'Lua',
    example: [
      'local function a()',
      '    if b and',
      '        c then',
      '        d(function()',
      '            e()',
      '        end)',
      '    else',
      '        f = {',
      '            1,',
      '        }',
      '    end',
      'end',
    ],
  },
  {
    languageId: 'r',
    title: 'R',
    example: [
      'a <- function(b) {',
      '    if (b)',
      '        c()',
      '    b %>%',
      '        d(function(e) {',
      '            f',
      '        })',
      '}',
    ],
  },
  {
    languageId: 'ruby',
    title: 'Ruby',
    example: [
      'def a(b)',
      '    c = b',
      '        .d',
      '    case c',
      '    when 1',
      '        e do |f|',
      '            f',
      '        end',
      '    end',
      'rescue G',
      '    h',
      'end',
    ],
  },
  {
    languageId: 'perl',
    title: 'Perl',
    example: [
      'sub a {',
      '    my $b = {',
      '        c => 1,',
      '        d => 2,',
      '    };',
      '    return $b',
      '        unless $e;',
      '}',
    ],
  },
  {
    languageId: 'powershell',
    title: 'PowerShell',
    example: [
      'function Get-A {',
      '    param(',
      '        [string]',
      '        $B',
      '    )',
      '    Get-C |',
      '        Where-Object {',
      '            $_',
      '        }',
      '}',
    ],
  },
  {
    languageId: 'handlebars',
    title: 'Handlebars',
    example: [
      '{{#if a}}',
      '    <p>',
      '        {{b}}',
      '    </p>',
      '{{else}}',
      '    {{c',
      '        d=1',
      '    }}',
      '{{/if}}',
    ],
  },
  {
    languageId: 'html',
    title: 'HTML',
    example: [
      '<html>',
      '<body>',
      '    <a',
      '        href="b">c</a>',
      '    <hr>',
      '    <script>',
      '        if (d) {',
      '            e();',
      '        }',
      '    </script>',
      '</body>',
      '</html>',
    ],
  },
  {
    languageId: 'xml',
    title: 'XML',
    example: [
      '<a>',
      '    <b',
      '        c="d"/>',
      '    <e>',
      '        f',
      '    </e>',
      '</a>',
    ],
  },
];

/** Create one document for each table of rules. */
export function createIndentRuleDocuments(
  createDecider: (languageId: string) => DecideIndents): IDocument[] {
  return TABLES.map(({ languageId, title, example }) => {
    const table = RULES_FOR_LANGUAGE.get(languageId);
    if (table === undefined) {
      throw new Error(`There are no rules for ${languageId}.`);
    }
    const languages = [...RULES_FOR_LANGUAGE]
      .filter(([, { rules }]) => rules === table.rules).map(([name]) => name);
    const decisions = createDecider(languageId)(example, 0, example.length - 1);
    return {
      filename: path.join(DIRECTORY, `${languageId}.md`),
      content: createIndentRuleDocument(
        title, languages, table.rules, { language: languageId, lines: example, decisions }),
    };
  });
}
