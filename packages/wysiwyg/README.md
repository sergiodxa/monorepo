# @sdxc/wysiwyg

A rich-text editor whose only state is a Markdown document tree from [`@sdxc/markdown`](https://www.npmjs.com/package/@sdxc/markdown).

## Installation

```sh
npm add @sdxc/wysiwyg @sdxc/markdown @remix-run/component
```

`@remix-run/component` is needed only for the `@sdxc/wysiwyg/ui` component.

## Usage

Create an `Editor` from a parsed document and keep it. Draw it with `WysiwygEditor`, which posts
the document as Markdown under `name`, and drive it through the instance:

```tsx
import { Markdown } from "@sdxc/markdown";
import { Editor, toggleMark } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

let markdown = { tags: { callout: {} } };
let editor = new Editor(Markdown.parse(source, markdown).data.document, { markdown });

editor.addEventListener("change", (event) => preview(event.document));
bold.addEventListener("click", () => editor.run((state) => toggleMark(state, "strong")));

<form method="post">
	<WysiwygEditor editor={editor} name="body" aria-label="Post body" />
	<button>Save</button>
</form>;
```

The instance needs no framework. Attach it to any element, and abort the signal to release it:

```ts
let controller = new AbortController();
editor.attach(element, { signal: controller.signal });
```

Every edit is a pure function over JSON, so it runs anywhere:

```ts
import { createState, insertText, toggleMark } from "@sdxc/wysiwyg";

let state = createState(document);
state = toggleMark(state, "strong");
state = insertText(state, "Hello");
Markdown.stringify(state.document); // "**Hello**…"
```

## API

### State

- `createState(document, selection?)` starts an editor on a document: positions dropped,
  inline content normalized, the caret at the start.
- `EditorState` is `{ document, selection, marks }`. A `Point` is a textblock's node path and a
  character offset, where an inline atom (image, hard break, inline tag) counts as one.
- `normalize(document)` puts a document in the one form every edit ends in.

### Editing functions

Each takes a state and returns the next one.

- `insertText`, `insertParagraph`, `insertLineBreak`, `deleteBackward`, `deleteForward`,
  `deleteSelection` type and delete the way the keyboard does, lifting a list item or quoted
  paragraph out at its start.
- `toggleMark(state, "strong" | "emphasis" | "strikethrough" | "code")` and `hasMark` format a
  range, or the next typed text on a caret.
- `setLink(state, href | null)` links or unlinks a range or the link around the caret.
- `setBlockType(state, { type: "paragraph" | "heading" | "code", … })` and `blockTypeAt`.
- `toggleList(state, "bullet" | "ordered" | "task")`, `listKindAt`, `toggleBlockquote` and
  `toggleChecked(state, itemPath)`.
- `applyInput(state, { inputType, data })` maps a `beforeinput` input type to one of the above.

### Paste

- `fromHTML(body)` maps parsed HTML (a `DOMParser` body, or `@sdxc/html`'s) to blocks.
- `fromText(text, options?)` reads plain text as Markdown.
- `insertBlocks(state, blocks)` inserts blocks at the selection, joining a pasted paragraph to
  the text around the caret.

### History

`createHistory()`, `record(history, before, kind, time)`, `undo(history, state)` and
`redo(history, state)` keep two stacks of states; typing within a second is one step.

### `Editor`

- `new Editor(document, { markdown? })` holds the state and history; `markdown` is the parse
  options pasted text uses.
- `state`, `run(command, kind?)`, `undo()` and `redo()` work with or without an element.
- `attach(element, { islands?, signal? })` makes the element editable and draws into it, one
  element at a time; `detach()` or aborting `signal` releases it. `root` is the attached element.
- `change` (`EditorChangeEvent`, carrying `document`) and `select` (`EditorSelectEvent`, carrying
  `state`) fire on the instance.

### `@sdxc/wysiwyg/ui`

- `WysiwygEditor` takes `editor`, `components` (how islands draw, as `toRemix` takes them),
  `name`, and any `<div>` attribute. It re-dispatches the editor's events from its element as
  bubbling `wysiwyg:change` and `wysiwyg:select`, and a form reset puts back the document it
  mounted with. Registered tags draw as islands with a field per attribute and an editor of their
  own. `aria-placeholder` shows while the document is empty. Its frame takes `--wysiwyg-border`,
  `--wysiwyg-padding`, `--wysiwyg-radius`, `--wysiwyg-min-height`, `--wysiwyg-line-height`,
  `--wysiwyg-focus-border` and `--wysiwyg-focus-ring`.

## Versioning

Releases are dated (`2026.12.8`) and make no compatibility promise; pin an exact version.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
