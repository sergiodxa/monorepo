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

let editor = new Editor(Markdown.parse(source).data.document);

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

### History and patches

- `createHistory()`, `record`, `undo`, `redo` and `rebase` keep the patches between states, so
  undo holds what changed rather than whole documents; typing within a second is one step.
- `diff(before, after)`, `applyPatch`, `invert`, `transform` and `mapSelection` work with the
  JSON patches every edit is.

### Blocks and selection

- `blockIdAt`, `findBlock` and `withBlockId` give blocks stable ids.
- `blocksOfSelection`, `selectionOverBlocks`, `moveBlocks`, `removeBlocks` and `blocksMarkdown`
  select, move, delete and copy whole blocks.
- `insertBlock(state, block)` and `wrapBlocks(state, wrap)` build commands that add or wrap blocks.

### Extensions

An `Extension` changes how the editor responds; every field is optional:

- `keys` (combinations such as `Mod-b`, `null` to remove one) and `rules` (`blockRule`,
  `markRule`, run after each typed character). `defaultExtensions()` holds `defaultKeys()`,
  `markdownRules()` and `linkOnPaste()`.
- `paste`, `pastedHTML` and `pasted` take part in a paste at each stage.
- `views` draw nodes by tag name or node type; a `NodeView` with a `content` element keeps the
  node's blocks editable.
- `decorations(state)` draws highlights and block attributes that are never saved.
- `filter(next, previous)` rewrites or refuses (`null`) an edit made in the editor.
- `tags` registers Markdown tags; parse with `markdownOptions(extensions, options)` to read them.

`slashCommands(commands?)` and `mentions({ items })` are `Suggestions` extensions, and
`defaultSlashCommands()` lists the block types.

### `Editor`

- `new Editor(document, { markdown?, extensions? })` holds the state and history.
- `state`, `run(command, kind?)`, `apply(patch, { origin? })`, `undo()` and `redo()` work with
  or without an element.
- `attach(element, { views?, signal? })` makes the element editable and draws into it;
  `detach()` or aborting `signal` releases it. `root` is the attached element.
- `decorate(source, { signal })` adds decorations from outside; `redecorate()` redraws them.
- `change` (`EditorChangeEvent`) and `select` (`EditorSelectEvent`) fire on the instance.

### Sync

- `createAuthority()`, `acceptPush(authority, push)` and `commitsSince` order pushes on any
  server, storage and transport.
- `new Collaboration(editor, { client, version })` sends local edits (`pending`, `push()`),
  applies commits (`receive`, `reset`) and carries everyone's selection (`presence`, `setPeer`).

### `@sdxc/wysiwyg/blocks`

`callouts()`, `toggles()`, `columns()` and `embeds({ providers?, frame? })`, each with its
slash commands (`calloutCommands()` and so on), saved as Markdown that renders without the editor.

### `@sdxc/wysiwyg/ui`

- `WysiwygEditor` takes `editor`, `components`, `name`, and any `<div>` attribute. It posts the
  document as Markdown under `name`, re-dispatches `wysiwyg:change` and `wysiwyg:select`, and
  restyles through `--wysiwyg-*` custom properties.
- `WysiwygSuggestions` draws a slash menu or mention list, `WysiwygSelectionPopover` a toolbar
  over selected text, `WysiwygBlockHandle` a grip that selects and drags blocks, and
  `WysiwygPeers` everyone else's caret.
- `remixView(Component)` draws a node with a Remix component, with `WysiwygContent` where its
  blocks go.

## Versioning

Releases are dated (`2026.12.8`) and make no compatibility promise; pin an exact version.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
