# Change Log
All notable changes to the "vscode-emacs-tab" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]
### Changed
- Decide the indent with a syntax tree in JavaScript, TypeScript, C, C++, Objective-C, HLSL, C#, Java, Go, Rust, PHP, Dart, Swift, Groovy, shell scripts, CSS, SCSS, Less, JSON, Lua, R, Ruby, Perl, PowerShell, HTML, Handlebars, XML, Python, YAML, Markdown, makefiles, Julia, Clojure and Dockerfile. [tree-sitter](https://tree-sitter.github.io/) creates the tree, and is now a part of the extension
- Tab does not change a line in a multi-line string in these languages
- Indent the code in `<script>` and `<style>` in HTML and Handlebars with the rules of JavaScript, JSON and CSS
- Align `public:` with `class`, and do not indent the body of `namespace` in C++ (#59). The lines after an indented one keep its style

- Choose a better indent on the first Tab in Python and YAML, such as for `else` and for the body after a signature in several lines (#60)

### Removed
- The support for batch files, CoffeeScript, F#, Pug, Razor, ShaderLab, SQL and Visual Basic. Tab does what it does without the extension there, because the grammars of these languages are missing or too large

### Fixed
- The children and the attributes of elements in JSX, TSX, XML and Handlebars, and blocks such as `{{#if}}` (#57)
- The body of `case` in these languages (#55)
- Statements in several lines in these languages, such as method chains, unions and conditions (#53)

## [0.4.1] - 2026-12-29
### Changed
- Update the development dependencies which have known vulnerabilities. The behavior of the extension does not change (#82)

## [0.4.0] - 2026-12-29
The first stable release with the changes of the pre-release 0.3.0.

## [0.3.0] - 2026-12-29
### Added
- Put the preprocessor directives of C and C++ at the first column (#54)
- Reindent all the lines in the selection (#3, #19). The contents of multi-line strings do not change (#52)
- Indent the body of closures with parameters in Swift and Groovy (#58)
- Press tab repeatedly to go through the possible indents in Python, YAML and other indentation based languages (#29)
- Indent the body of `if`, `for`, `while` and `case` in shell scripts (#56)
- Indent the next statement of `if`, `else`, `for` and `while` without braces (#9)
- Indent HTML in PHP files (#34)
- Indent by brackets if VSCode has no configuration of the language, instead of showing an error (#70)

### Changed
- Update the dependencies which have known vulnerabilities (#39)
- Run on the local machine if possible when a remote extension is used (#33). Tab uses only brackets for a language whose extension is installed only on the remote (#70)

### Fixed
- Wrong position of the cursor if hard tabs are used (#38)
- An extra new line was inserted in CRLF files (#13)
- "no language config" error in C, Perl, XML and other languages on remote environments (#37, #65)
- Indentation rules of JavaScript, TypeScript, C and C++ were not interpreted correctly
