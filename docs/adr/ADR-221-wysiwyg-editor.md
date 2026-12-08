# ADR-221: `@sdxc/wysiwyg`, a rich-text editor whose state is the Markdown tree

## Status

Proposed — 2026-12-08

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

### Rendering

The editor renders the tree with `toRemix` inside a `contenteditable` root, and each element
carries its node path (`data-path="0.2.1"`). Registered tags such as `<callout>` render as
non-editable islands with their own controls for attributes and content.

### Input

The editor listens to `beforeinput`, cancels it, and maps each `inputType` to a pure function over
the tree: `insertText`, `insertParagraph`, `deleteContentBackward`, `formatBold`, `insertFromPaste`
and the rest. Each function returns a new tree and a selection. The view renders again and puts
the cursor back from that selection, written as a node path and an offset.

Composition (IME, dead keys, Android keyboards) cannot be cancelled. During composition the editor
lets the browser change the DOM, then reads the composed text back into the tree on
`compositionend` and renders again.

### Normalization

Every change ends with one normalization pass, so a tree has exactly one form: adjacent text nodes
merged, empty marks removed, marks nested in a fixed order. This keeps `Markdown.stringify` output
stable between edits.

### Paste

Pasted HTML is parsed with `@sdxc/html` and mapped to Markdown nodes, keeping only what Markdown
can represent. Pasted plain text goes through `Markdown.parse`, so pasting Markdown source works.

### History

Undo and redo keep a stack of trees, which costs little because the trees are immutable.

### Output

The editor dispatches a typed `change` event carrying the document. Positions go stale after the
first edit, so the editor drops them; a caller that needs them parses the stringified text again
on save.

### Scope

The first version covers paragraphs, headings, bold, italic, strikethrough, inline code, links,
lists, task lists, quotes, code blocks and registered tags. Tables and other blocks with editing
rules of their own come later, each as an island with its own small editor.

### Testing

Every editing function is a pure function over JSON and is tested on the threads pool. The editor
itself runs in Vitest Browser Mode, including composition, selection restore and paste, since
those depend on a real browser.

## Consequences

### Positive

- Apps store and render what they already do; there is no second document model to convert.
- Registered tags and the rest of the package's extensions are editable without a separate schema.
- Editing logic is pure and tested without a browser.

### Negative

- Browser input quirks are ours to handle, IME first among them, where custom editors most often
  fail.
- Features mature editors already have (collaboration, tables, drag and drop) have to be built.

## Implementation Plan

1. A prototype of text input and composition in a paragraph, in a browser test, to settle the IME
   approach before anything else.
2. The selection model and node paths, then the editing functions and normalization.
3. Paste, history and the `change` event.
4. Registered tags as islands.
5. Tables.

## Alternatives Considered

- **ProseMirror (or Tiptap) with a schema that mirrors the Markdown nodes.** Proven input handling,
  but a dependency and a second document model translated on every load and save, with
  extensions represented twice.
- **Lexical or Slate.** Both are built around React, which application UI here does not use.
- **A `<textarea>` with a live preview.** No new code, but it keeps Markdown syntax in front of the
  people the editor is for.
