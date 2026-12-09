# @sdxc/wysiwyg

A rich-text editor whose only state is a Markdown document tree from [`@sdxc/markdown`](https://www.npmjs.com/package/@sdxc/markdown).

## Installation

```sh
npm add @sdxc/wysiwyg @sdxc/markdown @remix-run/component
```

`@remix-run/component` is needed only for the `@sdxc/wysiwyg/ui` component.

## Usage

Mount the editor on a parsed document. It posts the document as Markdown under `name`, and
dispatches `wysiwyg:change` with the document after every edit:

```tsx
import { on } from "@remix-run/component";
import { Markdown } from "@sdxc/markdown";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

let parsed = Markdown.parse(source, { tags: { callout: {} } });

<form method="post">
	<WysiwygEditor
		document={parsed.data.document}
		markdown={{ tags: { callout: {} } }}
		name="body"
		aria-label="Post body"
		mix={on("wysiwyg:change", (event) => preview(event.document))}
	/>
	<button>Save</button>
</form>;
```

Drive it from a toolbar with the same functions the keyboard uses:

```tsx
import { toggleList, toggleMark } from "@sdxc/wysiwyg";
import { editorFor } from "@sdxc/wysiwyg/ui";

editorFor(button.closest("form"))?.run((state) => toggleMark(state, "strong"));
editorFor(button.closest("form"))?.run((state) => toggleList(state, "task"));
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

### `@sdxc/wysiwyg/ui`

- `WysiwygEditor` takes `document`, `markdown` (the parse options pasted text uses),
  `components` (how islands draw, as `toRemix` takes them), `name`, and any `<div>` attribute.
  Registered tags draw as islands with a field per attribute and an editor of their own.
  `aria-placeholder` shows while the document is empty. Its frame takes `--wysiwyg-border`, `--wysiwyg-padding`, `--wysiwyg-radius`,
  `--wysiwyg-min-height`, `--wysiwyg-line-height`, `--wysiwyg-focus-border` and `--wysiwyg-focus-ring`.
- `editorFor(element)` returns the `Editor` in or around an element.
- `Editor` runs on any `contenteditable` element without Remix: `run(command)`, `undo()`,
  `redo()`, `state` and `dispose()`.
- `WysiwygChangeEvent` (`wysiwyg:change`, carrying `document`) and `WysiwygSelectEvent`
  (`wysiwyg:select`, carrying `state`) bubble from the editable element.

## Versioning

Releases are dated (`2026.12.8`) and make no compatibility promise; pin an exact version.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
