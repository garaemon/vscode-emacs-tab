export interface ILanguageSample {
  readonly language: string;
  readonly tabSize: number;
  readonly code: string;
}

/**
 * A line which the extension does not indent in the conventional way. `indent` is the number of
 * spaces which it gives to `line` now.
 */
export interface ILanguageLimitation {
  readonly language: string;
  readonly behavior: string;
  readonly previousLines: string;
  readonly line: string;
  readonly indent: number;
}

/**
 * Conventionally indented code. The extension gives every line exactly this indent.
 */
export const LANGUAGE_SAMPLES: readonly ILanguageSample[] = [
  {
    language: 'bat',
    tabSize: 4,
    code: `if exist foo.txt (
    echo found
) else (
    echo missing
)
echo done`,
  },
  {
    language: 'c',
    tabSize: 4,
    code: `int main(void) {
    int values[] = {
        1,
        2
    };
    if (values[0]) {
        return 1;
    } else {
        return 2;
    }
}`,
  },
  {
    language: 'cpp',
    tabSize: 4,
    code: `class Foo {
    void bar() {
        baz();
    }
};
namespace a {
    int b;
}`,
  },
  {
    language: 'csharp',
    tabSize: 4,
    code: `class Foo
{
    int Bar()
    {
        return 1;
    }
}`,
  },
  {
    language: 'css',
    tabSize: 4,
    code: `.foo {
    color: red;
}
@media print {
    .bar {
        margin: 0;
    }
}`,
  },
  {
    language: 'dart',
    tabSize: 4,
    code: `void main() {
    print('a');
    runApp(
        App(),
    );
}`,
  },
  {
    language: 'go',
    tabSize: 4,
    code: `func main() {
    switch a {
    case 1:
        foo()
    }
    b := []int{
        1,
    }
}`,
  },
  {
    language: 'groovy',
    tabSize: 4,
    code: `def foo() {
    if (a) {
        println b
    }
}`,
  },
  {
    language: 'hlsl',
    tabSize: 4,
    code: `float4 main() {
    return 0;
}`,
  },
  {
    language: 'html',
    tabSize: 4,
    code: `<div>
    <ul>
        <li>a</li>
        <li>
            b
        </li>
    </ul>
    <br>
    <p>c</p>
</div>`,
  },
  {
    language: 'java',
    tabSize: 4,
    code: `class Foo {
    void bar() {
        if (a) {
            b();
        } else {
            c();
        }
    }
}`,
  },
  {
    language: 'javascript',
    tabSize: 4,
    code: `function foo(a) {
    if (a) {
        bar();
    } else {
        baz({
            b: 1,
            c: [
                2,
            ],
        });
    }
}`,
  },
  {
    language: 'javascriptreact',
    tabSize: 4,
    code: `const a = () => {
    return (
        <Foo />
    );
};`,
  },
  {
    language: 'json',
    tabSize: 4,
    code: `{
    "a": [
        1,
        2
    ],
    "b": {
        "c": null
    }
}`,
  },
  {
    language: 'jsonc',
    tabSize: 4,
    code: `{
    "a": {
        "b": 1
    }
}`,
  },
  {
    language: 'julia',
    tabSize: 4,
    code: `function foo(a)
    if a
        1
    else
        2
    end
end`,
  },
  {
    language: 'less',
    tabSize: 4,
    code: `.a {
    .b {
        color: red;
    }
}`,
  },
  {
    language: 'lua',
    tabSize: 4,
    code: `function foo()
    if a then
        b()
    else
        c()
    end
    for i = 1, 2 do
        d()
    end
end`,
  },
  {
    language: 'objective-c',
    tabSize: 4,
    code: `- (void)foo {
    if (a) {
        [self bar];
    }
}`,
  },
  {
    language: 'perl',
    tabSize: 4,
    code: `sub foo {
    if ($a) {
        bar();
    }
}`,
  },
  {
    language: 'php',
    tabSize: 4,
    code: `<?php
function foo() {
    if ($a) {
        bar();
    } else {
        baz();
    }
}
switch ($a) {`,
  },
  {
    language: 'powershell',
    tabSize: 4,
    code: `function Foo {
    if ($a) {
        Bar
    }
}`,
  },
  {
    language: 'python',
    tabSize: 4,
    code: `class Foo:
    def bar(self):
        for a in b:
            c(
                a,
            )`,
  },
  {
    language: 'r',
    tabSize: 4,
    code: `foo <- function(a) {
    if (a) {
        b()
    }
}`,
  },
  {
    language: 'ruby',
    tabSize: 4,
    code: `class Foo
    def bar
        if a
            b
        else
            c
        end
        d.each do |e|
            f
        end
    end
end`,
  },
  {
    language: 'rust',
    tabSize: 4,
    code: `fn main() {
    match a {
        1 => {
            b();
        }
        _ => c(),
    }
    let d = [
        1,
    ];
}`,
  },
  {
    language: 'scss',
    tabSize: 4,
    code: `.a {
    .b {
        color: red;
    }
}`,
  },
  {
    language: 'shaderlab',
    tabSize: 4,
    code: `Shader "Foo" {
    SubShader {
        Pass {
            Cull Off
        }
    }
}`,
  },
  {
    language: 'shellscript',
    tabSize: 4,
    code: `foo() {
    echo a
}`,
  },
  {
    language: 'sql',
    tabSize: 4,
    code: `CREATE TABLE a (
    id INT,
    name TEXT
);`,
  },
  {
    language: 'swift',
    tabSize: 4,
    code: `class Foo {
    func bar() {
        baz(
            1
        )
    }
}`,
  },
  {
    language: 'typescript',
    tabSize: 4,
    code: `interface Foo {
    bar: string;
}
class Baz {
    qux(): void {
        a();
    }
}`,
  },
  {
    language: 'typescriptreact',
    tabSize: 4,
    code: `const a = () => {
    return (
        <Foo />
    );
};`,
  },
  {
    language: 'yaml',
    tabSize: 2,
    code: `a:
  b: 1
  c:
    d: 2`,
  },
];

/**
 * Current behavior which differs from the convention of the language. If a change of the extension
 * fixes one of them, move the code to LANGUAGE_SAMPLES.
 */
export const LANGUAGE_LIMITATIONS: readonly ILanguageLimitation[] = [
  {
    language: 'c',
    behavior: 'does not indent the body of case',
    previousLines: 'switch (a) {\n    case 1:',
    line: 'foo();',
    indent: 4,
  },
  {
    language: 'c',
    behavior: 'keeps case as deep as the previous statement',
    previousLines: 'switch (a) {\n    case 1:\n        break;',
    line: 'default:',
    indent: 8,
  },
  {
    language: 'cpp',
    behavior: 'indents access specifiers like members',
    previousLines: 'class Foo {',
    line: 'public:',
    indent: 4,
  },
  {
    language: 'javascript',
    behavior: 'does not indent the body of case',
    previousLines: 'switch (a) {\n    case 1:',
    line: 'foo();',
    indent: 4,
  },
  {
    language: 'javascript',
    behavior: 'keeps case as deep as the previous statement',
    previousLines: 'switch (a) {\n    case 1:\n        break;',
    line: 'default:',
    indent: 8,
  },
  {
    language: 'javascriptreact',
    behavior: 'does not indent the children of JSX elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'typescriptreact',
    behavior: 'does not indent the children of JSX elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'php',
    behavior: 'closes switch one level too deep',
    previousLines: 'switch ($a) {\n    case 1:\n        foo();',
    line: '}',
    indent: 4,
  },
  {
    language: 'python',
    behavior: 'keeps else as deep as the previous statement',
    previousLines: 'if a:\n    b()',
    line: 'else:',
    indent: 4,
  },
  {
    language: 'python',
    behavior: 'does not indent the body after a multi-line signature',
    previousLines: 'def foo(\n    a,\n):',
    line: 'return a',
    indent: 0,
  },
  {
    language: 'shellscript',
    behavior: 'does not indent the body of if',
    previousLines: 'if [ -n "$1" ]; then',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'shellscript',
    behavior: 'does not indent the body of for',
    previousLines: 'for i in 1 2; do',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'shellscript',
    behavior: 'does not indent the patterns of case',
    previousLines: 'case $1 in',
    line: 'a)',
    indent: 0,
  },
  {
    language: 'groovy',
    behavior: 'does not indent the body of closures with parameters',
    previousLines: 'foo.each { it ->',
    line: 'println it',
    indent: 0,
  },
  {
    language: 'clojure',
    behavior: 'does not indent the body of forms',
    previousLines: '(defn add [a b]',
    line: '(+ a b))',
    indent: 0,
  },
  {
    language: 'coffeescript',
    behavior: 'does not indent the body of functions',
    previousLines: 'square = (x) ->',
    line: 'x * x',
    indent: 0,
  },
  {
    language: 'coffeescript',
    behavior: 'does not indent the body of if',
    previousLines: 'if ready',
    line: 'start()',
    indent: 0,
  },
  {
    language: 'dockerfile',
    behavior: 'does not indent continued lines',
    previousLines: 'RUN apt-get update && \\',
    line: 'apt-get install -y git',
    indent: 0,
  },
  {
    language: 'fsharp',
    behavior: 'does not indent the body of let',
    previousLines: 'let add a b =',
    line: 'a + b',
    indent: 0,
  },
  {
    language: 'handlebars',
    behavior: 'does not indent the children of elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'handlebars',
    behavior: 'does not indent the body of blocks',
    previousLines: '{{#if foo}}',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'makefile',
    behavior: 'does not indent recipes',
    previousLines: 'all: foo',
    line: 'echo a',
    indent: 0,
  },
  {
    language: 'markdown',
    behavior: 'keeps list items at the same level',
    previousLines: '- a',
    line: '- b',
    indent: 0,
  },
  {
    language: 'jade',
    behavior: 'does not indent the children of elements',
    previousLines: 'div',
    line: 'p foo',
    indent: 0,
  },
  {
    language: 'razor',
    behavior: 'does not indent the children of elements',
    previousLines: '<div>',
    line: '<p>a</p>',
    indent: 0,
  },
  {
    language: 'restructuredtext',
    behavior: 'does not indent the body of directives',
    previousLines: '.. note::',
    line: 'foo',
    indent: 0,
  },
  {
    language: 'xml',
    behavior: 'does not indent the children of elements',
    previousLines: '<a>',
    line: '<b>c</b>',
    indent: 0,
  },
  {
    language: 'yaml',
    behavior: 'keeps keys as deep as the previous line',
    previousLines: 'a:\n  b: 1',
    line: 'c:',
    indent: 2,
  },
];
