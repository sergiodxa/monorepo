# ADR-221: `@sdxc/wysiwyg`, a rich-text editor whose state is the Markdown tree

## Status

**Accepted** - 2026-12-08. Steps 1 to 4 of the plan are built; tables are still to come.

## Background

Apps that take long-form text (posts, docs, comments, status page notices) ask people to write
Markdown in a `<textarea>`. People who do not know Markdown want a rich editor, and the apps want
what they already store and render: a `Markdown.Document` from `@sdxc/markdown`, which `toRemix`,
`toHTML` and `Markdown.stringify` already consume.

## Context

Existing editors (ProseMirror, Lexical, Tiptap, Slate) keep their own document model. Using one
means converting between its model and the Markdown tree on every load and save, keeping two
schemas in step, and losing whatever one side cannot express, such as registered tags and
annotations.

`Markdown.Document` is plain JSON with a `type` on every node, so it can be the editor's state
directly. What an editor adds on top is input handling, selection and normalization.

## Decision

Build `@sdxc/wysiwyg`, its own package depending on `@sdxc/markdown`, so apps that only
parse and render Markdown never install an editor. Its only state is a `Markdown.Document`, and
the DOM is a view of that state.

The package has two entry points. `@sdxc/wysiwyg` holds the state, every editing function, pure
over JSON, and the `Editor` instance that runs them and attaches to any `contenteditable`
element. `@sdxc/wysiwyg/ui` holds the `WysiwygEditor` Remix component that draws an `Editor`.
[ADR-222](./ADR-222-wysiwyg-editor-instance-and-extensions.md) records the instance and how the
editor is extended.

### Selection

A point is the node path of a textblock (a paragraph, heading or code block) and a character
offset into its text. Lists, items, quotes and alerts are containers the caret walks into; any
other block is an island the caret skips whole.

Inside a textblock, editing reads the inline tree as a flat list of runs: stretches of text
carrying the marks around them, and atoms (an image, a hard break, an inline tag) that count as
one character. Bold, italic, strikethrough, inline code and links are all marks, so typing,
deleting and formatting slice and join runs by offset, and the tree is rebuilt from runs.

### Rendering

The editor draws editable content with its own DOM view rather than `toRemix`. Composition edits
the DOM the browser shows, the caret has to map to an exact character offset, and an unchanged
block has to keep its element between edits, none of which a virtual DOM diff over the same
nodes allows. Every textblock and container element carries its node path (`data-path="0.2.1"`),
and a block whose node object is unchanged keeps its element and is only renumbered when it moves.

Registered tags and every other island render inside a non-editable element, each as its own
Remix root, through `toRemix` with the caller's components. A registered tag draws a field for
each attribute that holds text, a number or a flag, and a nested `WysiwygEditor` over its
content, with an `Editor` instance of its own; its changes come back as the whole edited tag. Islands keep input and editor events to
themselves, so the nested editor never reaches the one around it.

### Input

The editor listens to `beforeinput`, cancels it, and maps each `inputType` to a pure function over
the tree: `insertText`, `insertParagraph`, `deleteContentBackward`, `formatBold`, `insertFromPaste`
and the rest. Each function returns a new tree and a selection. The view draws again and puts the
cursor back from that selection. A deletion by word or line uses the browser's target range, so
word boundaries are the platform's. Ctrl/Cmd shortcuts for undo, redo and the marks are read on
`keydown` as well, since not every browser sends them as input types.

Composition (IME, dead keys, Android keyboards) cannot be cancelled. During composition the editor
lets the browser change the DOM. On `compositionend` it compares the text of the block where
composition started with that block's text in the state from before, and applies the difference
as typing, so composed text takes the marks of the text before it; the block is then rebuilt. An
`input` event the editor did not cancel is read back the same way. A browser test drives this
through Chromium's own IME pipeline (`Input.imeSetComposition`).

### Normalization

Every change ends with one normalization pass, so a tree has exactly one form:

- Runs are rebuilt with adjacent text merged, empty marks removed and marks nested in a fixed
  order: link, bold, italic, strikethrough, inline code.
- Whitespace at the edge of a bold, italic or struck span moves outside it, since Markdown cannot
  write a delimiter beside whitespace (`** b**` does not parse as bold).
- Soft breaks become spaces on load; they draw as spaces, and a caret cannot sit on a source line
  break.
- Empty lists, items, quotes and alerts are removed, and neighbouring lists with the same
  `ordered` are joined, since Markdown would read them back as one.
- A document that ends with an island gets an empty paragraph after it, which `Markdown.stringify`
  writes as nothing.

Normalization never adds or removes a textblock before another, so the n-th textblock is still the
n-th afterwards, which is how every edit carries the selection across it.

A stored code block's content ends in a newline. The editor treats that newline as storage: the
caret's text excludes it and every edit puts it back.

### Paste

Pasted HTML maps to Markdown nodes, keeping only what Markdown can represent: headings,
paragraphs, lists and task boxes, quotes, code with its language, rules, and bold, italic,
strikethrough, code, links, images and line breaks, including formatting a word processor writes
as inline styles. The mapping reads a structural node shape that a browser's `DOMParser` output
and `@sdxc/html`'s parsed tree both have: the browser parses with `DOMParser`, and the tests parse
with `@sdxc/html`, so no HTML parser ships to the browser. Pasted plain text goes through
`Markdown.parse` with the app's options, so pasting Markdown source works. A paste into a code
block inserts plain text.

### History

Undo and redo keep a stack of states, which costs little because the trees are immutable. Typed
text within a second of the previous keystroke joins its undo step.

### Output

The `Editor` instance dispatches `change` carrying the document after each edit, and `select`
carrying the state when the selection or pending marks change, for a toolbar. The component
re-dispatches both from its element as bubbling `wysiwyg:change` and `wysiwyg:select`. Given a
`name`, the component also keeps a hidden field holding the document as Markdown, so a plain form
posts it.

`Markdown.Node` requires a `position`, so the editor keeps one empty position on every node
rather than offsets the first edit would make wrong; a caller that needs positions parses the
stringified text again on save.

### Scope

The first version covers paragraphs, headings, bold, italic, strikethrough, inline code, links,
lists, task lists, quotes, code blocks and registered tags. Tables and other blocks with editing
rules of their own come later, each as an island with its own small editor; until then they draw
read-only through `toRemix`.

### Testing

Every editing function is a pure function over JSON and is tested on the threads pool, each case
written as the Markdown before and after with the selection marked in it. The editor itself runs
in Vitest Browser Mode, including composition, word deletion, selection restore, paste, undo and
islands, since those depend on a real browser.

## Consequences

### Positive

- Apps store and render what they already do; there is no second document model to convert.
- Registered tags and the rest of the package's extensions are editable without a separate schema.
- Editing logic is pure and tested without a browser.
- A form that posted a `<textarea>` of Markdown keeps working with the editor in its place.

### Negative

- Browser input quirks are ours to handle, IME first among them, where custom editors most often
  fail. Only Chromium is tested; Safari's and Firefox's composition sequences are read back by the
  same comparison but are not covered by a test.
- Features mature editors already have (collaboration, tables, drag and drop) have to be built.
- Copying out of the editor copies its drawn HTML, so a registered tag pasted back arrives as its
  island's text rather than as the tag.

## Implementation Plan

1. A prototype of text input and composition in a paragraph, in a browser test, to settle the IME
   approach before anything else.
2. The selection model and node paths, then the editing functions and normalization.
3. Paste, history and the `change` event.
4. Registered tags as islands.
5. Tables.

## Current Progress

- [x] Composition prototype: Chromium sends composition as non-cancelable `beforeinput` and every
      other edit as cancelable, which settled reading composition back on `compositionend`
- [x] Selection, node paths, editing functions and normalization
- [x] Paste, history, `wysiwyg:change` and `wysiwyg:select`
- [x] Registered tags as islands with attribute fields and a nested editor
- [ ] Tables
- [ ] Copy as Markdown, so tags survive a copy and paste inside the editor

## Alternatives Considered

- **ProseMirror (or Tiptap) with a schema that mirrors the Markdown nodes.** Proven input handling,
  but a dependency and a second document model translated on every load and save, with
  extensions represented twice.
- **Lexical or Slate.** Both are built around React, which application UI here does not use.
- **A `<textarea>` with a live preview.** No new code, but it keeps Markdown syntax in front of the
  people the editor is for.
- **Drawing editable content with `toRemix`.** One renderer for reading and editing, but the
  component runtime's diff fights the DOM changes composition makes, and its output carries no
  node paths.
