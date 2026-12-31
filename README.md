# vscode-emacs-tab

![screencast](emacs-tab.gif)

This plugin provides `emacs-tab.reindentCurrentLine`
command, which indents like emacs behavior.

1. Always indent a line to the same level
2. Move the cursor to the first character if cursor is in
the leading white spaces.
3. Reindent all the lines if some lines are selected.
4. In indentation based languages such as Python and YAML, press tab repeatedly
to go through the possible indents.

The command does what Tab does without this extension in these languages, because their
grammars are missing or too large: batch files, CoffeeScript, F#, Pug, Razor, ShaderLab, SQL and
Visual Basic.

In order to change 'tab' key behavior, please write the following lines
in your `keybindings.json`. Run `Preferences: Open Keyboard Shortcuts (JSON)`
from the command palette to open it. (`Preferences: Open Default Keyboard Shortcuts (JSON)`
is a different, read-only file.)

```json
[
  {
    "key": "tab",
    "command": "emacs-tab.reindentCurrentLine",
    "when": "editorTextFocus"
  }
]
```
