# @sdxc/wysiwyg

A rich-text editor whose only state is a Markdown document tree from [`@sdxc/markdown`](https://www.npmjs.com/package/@sdxc/markdown).

## Installation

```sh
npm add @sdxc/wysiwyg @sdxc/markdown
```

Install [`@remix-run/component`](https://www.npmjs.com/package/@remix-run/component) as well to draw the editor with the components in `@sdxc/wysiwyg/ui`; the `Editor` itself needs no framework.

## Usage

### Edit a document with pure functions

Every edit is a function from one `EditorState` to the next, over plain JSON, so it runs on a server, in a test or in the browser alike:

```ts
import { Markdown } from "@sdxc/markdown";
import { createState, insertText, toggleMark } from "@sdxc/wysiwyg";

let parsed = Markdown.parse("world");
if (parsed.status !== "success") throw parsed.error;

let state = createState(parsed.data.document);
state = insertText(toggleMark(state, "strong"), "Hello");
Markdown.stringify(state.document); // { status: "success", data: "**Hello**world\n" }
```

### Put the editor in a form

Create an `Editor` once, in the component's setup, and keep it: every command, event and undo goes through that instance. `WysiwygEditor` draws it, and with a `name` it keeps a hidden field holding the document tree as JSON. Parse the stored Markdown on the server and pass the tree in, as JSON text since an island's props cross to the browser as JSON, so the browser loads no Markdown parser or stringifier:

```tsx
import type { Handle } from "@remix-run/component";
import type { Markdown } from "@sdxc/markdown";

import { clientEntry } from "@remix-run/component";
import { Editor } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

export const PostBody = clientEntry(
	import.meta.url,
	function PostBody(handle: Handle<{ name: string; document: string }>) {
		let editor = new Editor(JSON.parse(handle.props.document) as Markdown.Document);

		return () => (
			<WysiwygEditor
				editor={editor}
				name={handle.props.name}
				aria-label="Post body"
				aria-placeholder="Start writing…"
			/>
		);
	},
);
```

On submit, check the tree with [`@sdxc/markdown/schema`](https://www.npmjs.com/package/@sdxc/markdown) and write it back as Markdown:

```ts
import { Markdown } from "@sdxc/markdown";
import { documentSchema } from "@sdxc/markdown/schema";
import * as s from "remix/data-schema";

let document = s.parse(documentSchema, JSON.parse(String(form.get("body"))));
let written = Markdown.stringify(document);
```

The editor speaks document trees only: a tree goes in and a tree comes out, and your server converts to and from Markdown. For writers who paste and copy Markdown, add `markdownClipboard()` from `@sdxc/wysiwyg/markdown-clipboard`: pasted plain text reads as Markdown and copying writes Markdown as the plain text, at the cost of the parser and stringifier in the bundle (about 25 KB gzipped). The field still posts the tree.

A form reset puts back the document the editor mounted with. Writers type Markdown as they would in the textarea: `# ` makes a heading, `- ` a list, `**bold**` bolds once the closing delimiter is typed, and Cmd/Ctrl+B, I, E and Z do what they do in any editor.

### Drive it from a toolbar

`editor.run(command)` applies an edit as one undo step. The `select` event carries the state whenever the selection or the marks the next typed text takes change, so a button shows whether it is pressed:

```tsx
import type { Handle } from "@remix-run/component";
import type { Markdown } from "@sdxc/markdown";

import { on } from "@remix-run/component";
import { Editor, hasMark, setBlockType, toggleMark } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

function Body(handle: Handle<{ document: Markdown.Document }>) {
	let editor = new Editor(handle.props.document);
	let state = editor.state;
	editor.addEventListener(
		"select",
		(event) => {
			state = event.state;
			void handle.update();
		},
		{ signal: handle.signal },
	);
	let keepFocus = on("mousedown", (event) => event.preventDefault());

	return () => (
		<div>
			<button
				type="button"
				aria-pressed={hasMark(state, "strong")}
				mix={[keepFocus, on("click", () => editor.run((s) => toggleMark(s, "strong")))]}
			>
				Bold
			</button>
			<button
				type="button"
				mix={[
					keepFocus,
					on("click", () => editor.run((s) => setBlockType(s, { type: "heading", level: 2 }))),
				]}
			>
				Heading
			</button>
			<WysiwygEditor editor={editor} name="body" aria-label="Body" />
		</div>
	);
}
```

Cancelling `mousedown` keeps the focus and the selection in the editor while the button is pressed. `WysiwygSelectionPopover` floats the same buttons over selected text instead. The [toolbar guide](https://sdxc.dev/pkg/wysiwyg/guides/toolbar) covers both.

## API

### `@sdxc/wysiwyg`

#### `new Editor(document: Markdown.Document, options?: Editor.Options)`

One editor: the document, the selection and the undo history, drawn into at most one element at a time. It works without an element, so a server or a test drives it the same way.

- `options.extensions`: How the editor responds to keys, typing and paste. Replaces the defaults, so spread `defaultExtensions()` to keep them.
- `options.markdown`: The `Markdown.Options` an extension reads pasted text with, matching what the app parses with.

#### `editor.serialize(document?): string`

The document as a form posts it: the tree as JSON without positions.

#### `editor.writeClipboard(data: DataTransfer, range: BlockRange)`

Writes blocks to a clipboard or drag: JSON under `BLOCKS_MIME_TYPE`, which an editor pastes whole, `text/html` while attached, and plain text.

#### `editor.state: EditorState`

The current document, selection and pending marks.

#### `editor.run(command: (state: EditorState) => EditorState, kind?: string): void`

Applies an editing function as one undo step, after the extensions' filters. Edits run with the `insertText` kind within a second of each other join into one step, as typing does.

#### `editor.isEmpty`, `editor.clear(): void`, `editor.reset(document): void`

`isEmpty` is true while the document is one empty paragraph. `clear()` empties it and `reset(document)` loads another, each as one undo step that keeps focus, as a composer does after sending.

#### `editor.readOnly`, `editor.disabled`

Set either to refuse typing, keys, paste, drop, `run`, undo and block moves, and to lock what islands draw. Selection, copy, `apply`, `amend`, `clear` and `reset` still work. `readOnly` keeps the element focusable with `aria-readonly`; `disabled` takes it out of the tab order with `aria-disabled`. `editor.editable` is true while neither is set.

#### `editor.undo(): void`, `editor.redo(): void`

Step back and forward through this editor's own edits; patches applied with `apply` stay.

#### `editor.apply(patch: Patch, options?: { origin?: string }): void`

Applies a patch made elsewhere, such as another person's edit. The selection keeps its place in the text, undo skips it, filters do not run, and `change` carries the `origin`. A patch to the paragraph the writer is composing in with an input method draws once the composition ends, so the composition is never cut off. Throws a `RangeError` when the patch names a place the document does not have.

#### `editor.amend(command: (state: EditorState) => EditorState): void`

Applies an edit that stays out of undo, such as a finished upload swapping its URL in. `change` reports it as this editor's own, so collaborators and the posted value see it, and undo steps are rebased over it.

#### `editor.insertFiles(files: File[]): boolean`

Hands files to the extensions' `files` at the selection, as an "Insert image" button does with a file input's files. Returns whether an extension took them.

#### `editor.attach(element: HTMLElement, options?: Editor.AttachOptions): void`

Makes `element` editable and draws the document into it, owning everything inside. `options.signal` detaches it when it aborts, and `options.views` draws nodes no extension draws. `editor.detach()` releases it, and `editor.root` is the attached element.

#### `editor.decorate(source: (state: EditorState) => Decoration[], options?: { signal?: AbortSignal }): void`

Draws what `source` returns for every state until `signal` aborts, for decorations owned by something outside the editor, such as a search box. `editor.redecorate()` redraws them after the source's own input changes.

#### `editor.blockId(path: Path): string`, `editor.findBlock(id: string): Path | undefined`

Give the block at `path` a stable id, as an edit, and find it again after other edits move it.

#### `editor.selectedBlocks`, `editor.selectBlocks(anchor, focus?)`, `editor.deselectBlocks()`, `editor.moveBlocks(target)`

Select top-level blocks as units, as Escape or a block handle does, and move them to stand before the block at `target`. While blocks are selected the text selection spans them, so a command such as `setBlockType` applies to all of them.

#### `editor.rectAt(point: Point)`, `editor.selectionRect()`

The viewport box of a point or of the selection while attached, for placing a popover.

#### Events: `change` and `select`

`change` (`EditorChangeEvent`) carries the new `document`, the `patch` that made it and the `origin` (`undefined` for an edit made in this editor). `select` (`EditorSelectEvent`) carries the `state` after the selection or pending marks change.

#### `createState(document: Markdown.Document, selection?: Selection): EditorState`

Starts a state on a document: positions dropped, inline content normalized, the caret at the start of the first textblock. Anything that must match an editor's tree, such as a collaboration server, starts from `createState(document).document`.

#### Editing functions

Each takes a state and returns the next one, so it runs through `editor.run` or on its own.

- `insertInline(state, node)` puts an inline node, such as a mention pill tag, over the selection as one character the caret steps over and a delete removes whole.
- `insertText(state, text)`, `insertParagraph(state)`, `insertLineBreak(state)`, `deleteBackward(state)`, `deleteForward(state)` and `deleteSelection(state)` type and delete the way the keyboard does, lifting a list item or quoted paragraph out at its start.
- `toggleMark(state, "strong" | "emphasis" | "strikethrough" | "code")` formats the selected range, or the next typed text on a caret; `hasMark(state, type)` answers whether the selection carries it.
- `setLink(state, href: string | null)` links or unlinks the selection, or the link around the caret.
- `setBlockType(state, { type: "paragraph" } | { type: "heading", level } | { type: "code", language? })` turns every textblock the selection touches into that type; `blockTypeAt(state)` reads it back.
- `toggleList(state, "bullet" | "ordered" | "task")`, `toggleBlockquote(state)` and `toggleChecked(state, itemPath)`; `listKindAt(document, path)` reads the list kind around a path.
- `insertBlock(state, block)` puts a block in place of the caret's block when that is empty, or after it, `insertThematicBreak(state)` a divider, and `wrapBlocks(state, wrap)` replaces the blocks the selection touches with what `wrap` returns.
- `applyInput(state, { inputType, data })` maps a `beforeinput` input type to one of the above, or `undefined` for one the editor does not edit with.

#### Building commands

- `textblockAt(document, path)`, `nodeAt(document, path)` and `runsAt(document, path)` read the node at a path; `runsOf(block)` reads a textblock as runs of equally marked text and atoms, and `withRuns(block, runs)` writes them back.
- `replaceAt(document, path, nodes)` swaps the node at `path` for any number of nodes, copying only its ancestors.
- `settle(document, selection, marks?)` ends a command: it normalizes the document and carries the selection across. `normalize(document)` alone puts a document in that form.
- `caret(point)`, `isCollapsed(selection)`, `ordered(selection)` and `comparePoints(a, b)` work with selections; `deleteBetween(state, from, to)` removes text within one textblock.
- `isBlockTag(node)` tells whether a tag holds blocks the caret walks into.

#### Blocks and ids

- `blocksOfSelection(selection)` returns the top-level `BlockRange` a selection touches, and `selectionOverBlocks(state, range)` a text selection across a range.
- `moveBlocks(state, range, target)` returns `{ state, range }` with the blocks moved; `removeBlocks(state, range)` deletes them; `blocksText(blocks)` is the text a reader sees in them; `selectedContent(state)` is the blocks a text selection covers, its ends cut, as copying writes them.
- `withBlockId(state, path)` returns `{ state, id }` with a unique id written on the block; `blockIdAt(document, path)` and `findBlock(document, id)` read it back.

#### Paste

- `fromHTML(body: PastedNode): Markdown.Block[]` maps parsed HTML, a `DOMParser` body or [`@sdxc/html`](https://www.npmjs.com/package/@sdxc/html)'s tree, to blocks.
- `fromText(text): Markdown.Block[]` reads plain text as paragraphs, line breaks kept and web addresses linked.
- `insertBlocks(state, blocks)` inserts blocks at the selection, joining a pasted paragraph to the text around the caret.

#### Code blocks

- `selectedCodeLines(state)` returns the `CodeLines` (`{ path, block, from, to }`, lines counted from 1) a selection covers inside one code block.
- `setLineMark(state, mark | null, marks)` marks those lines with the attribute `mark`, such as `highlight=[5]`, taking them out of every other attribute in `marks`, or clears them; `lineMarkAt(state, marks)` reads the mark they share. `markLines(block, from, to, mark, marks)`, `sharedMark(block, from, to, marks)`, `markOf(block, line, marks)` and `markedLines(block, name)` do the same on one block.
- `followLineMarks(next, previous, marks)` moves the marks of the block at the caret along as lines are added or removed above them, for an extension's `filter`; `followLines(previous, next, marks)` does it for two versions of one block.

#### Images and uploads

- `insertImages(state, images: ImageSource[])` inserts `{ src, alt? }` images at the selection; `mapImages(state, change)` rewrites or, returning `null`, removes images at any depth.
- `uploads({ upload, accept?, failed? }): Extension` shows each pasted, dropped or inserted image at once from a `blob:` URL, then swaps in the `{ src, alt? }` that `upload(file)` resolves to through `editor.amend`. A rejected upload removes the placeholder and calls `failed(file, error)`. `accept(file)` defaults to `image/*` files.

```ts
let editor = new Editor(document, {
	extensions: [
		...defaultExtensions(),
		uploads({ upload: async (file) => ({ src: await send(file) }) }),
	],
});
```

A form posted while an upload runs carries its `blob:` URL, so the server accepts only the image URLs it serves.

#### History and patches

- `createHistory()`, `record(history, before, after, kind, time)`, `undo(history, current)`, `redo(history, current)` and `rebase(history, patch)` keep the patches between states, so undo holds what changed rather than whole documents. `undo` and `redo` return `{ history, state }`, or `undefined` with nothing to step to.
- `diff(before, after): Patch`, `applyPatch(document, patch)`, `invert(before, patch)`, `transform(patch, over)` and `mapSelection(selection, before, patch, after)` work with the JSON patches every edit is; `pointerOfPath(path)` is the JSON Pointer of a node.

#### Extensions

An `Extension` changes how the editor responds; every field is optional, and a later extension wins where two overlap.

- `keys`: Commands by combination, such as `Mod-b` or `Mod-Shift-z`, where `Mod` is Cmd or Ctrl. `null` removes every earlier command for that key, and a command returning `false` lets the key through.
- `rules`: `InputRule`s run after each typed character. `blockRule(pattern, transform)` handles a prefix typed at the start of a paragraph, `markRule(pattern, type)` text between delimiters, its pattern capturing the opening delimiter, the text and the closing one, and `shortcodeRule(lookup)` a completed `:name:`, written as the text or inline node `lookup(name)` returns, outside code.
- `paste(context)`, `pastedHTML(node)`, `pastedText(text, options)` and `pasted(blocks, context)` take part in a paste: the whole paste, the parsed HTML, the plain text, then the blocks it produced.
- `copiedText(blocks)`: The plain text copied blocks carry.
- `views`: `NodeViewFactory`s by tag name or node type. A `NodeView` with a `content` element keeps the node's blocks, or a code block's text, editable inside it.
- `decorations(state, editor)`: `Decoration`s drawn over the document and never saved: a text range with a named highlight, a block with attributes, or one line of a code block (`{ block, line, attributes }`) with attributes. Each code line is drawn as a `[data-line]` element.
- `filter(next, previous)`: Rewrites an edit made in this editor, or refuses it by returning `null`.
- `markdown`: The parse options the extension needs: the `tags` it edits, an `html` allowlist, `crossReferences` syntaxes. Parse and render with `markdownOptions(extensions, options?)`, which adds them to your own `Markdown.Options`.
- `update(editor)`: Runs after every change of state, for an extension that follows the selection.
- `files(files, { state, editor })`: Takes pasted, dropped or `insertFiles` files and returns the state they leave; a paste or drop no extension takes carries on as before.

`defaultExtensions()` holds `defaultKeys()` (undo, redo and the mark shortcuts), `blockKeys()` (block selection), `markdownRules()` (Markdown typed as you write) and `linkOnPaste()` (a URL pasted over text links it). `keyName(event)` and `normalizeKey(name)` read keys in the form `keys` uses, and `applyInputRules(state, rules)` runs rules outside an editor.

#### `slashCommands(commands?: SlashCommand[]): Suggestions<SlashCommand>`

A menu opened by `/` at the start of a line, filtering by each command's `label` and `keywords` and running the picked one. Defaults to `defaultSlashCommands()`, the headings, lists, quote, code block and divider.

#### `mentions(options: { items, trigger?, node? }): Suggestions<Item>`

A menu opened by `@` (or `trigger`) anywhere in a line. `items(query, { signal })` is your lookup, aborted on the next keystroke, and picking an item writes `@label` linked to its `href`, or as plain text for an item without one, which a page parsing `github()` references links. `node(item)` writes an inline node instead, such as a `<mention>` tag drawn as a pill.

#### `crossReferences(syntax, options?): CrossReferences`

Highlights every reference the [`@sdxc/markdown/plugin/cross-references`](https://www.npmjs.com/package/@sdxc/markdown) syntaxes recognize, with the parser's own rules, as `::highlight(reference)`; the text stays what was typed. `options.resolve(references, { signal })` answers what each reference points at or `null` for one that does not exist, drawn as `::highlight(reference-unknown)`; each reference is asked once, `delay` (300 ms) after the document rests. `highlight` and `unknown` rename the highlights, `info(reference)` reads an answer and `references(state)` lists every reference with its points. A `crossReference` node in a loaded or pasted document becomes its written text.

#### `referenceSuggestions(options: { items, trigger? }): Suggestions<Item>`

A menu opened by `#` (or `trigger`) that replaces the trigger and query with the picked item's `written` text, such as `#123` or `acme/api#4`, and a space.

#### `new Suggestions(options: Suggestions.Options<Item>)`

The extension behind both: a `trigger`, `startOfBlock`, an `items` lookup and a `select(item, { state, range })` that returns the next state. It exposes `open`, `query`, `items`, `index` and `loading`, `highlight(index)`, `pick(index?)` and `dismiss()`, and fires `change`. `triggerAt(state, trigger, startOfBlock)` finds a trigger and query before the caret.

#### `createAuthority(version?: number): Authority`

The server side of a shared document: its version and its most recent commits, stored wherever the document lives.

#### `acceptPush(authority: Authority, push: Push, options?: { keep?: number }): PushOutcome`

Orders one push. Returns `{ status: "accepted", authority, commit }` for a push written against the current version, `{ status: "behind", commits }` with what the client is missing, or `{ status: "reload", version }` once the log, `keep` commits long (1,000 by default), no longer reaches the client's version. `commitsSince(authority, version)` reads the log.

#### `new Collaboration(editor: Editor, options: { client: string; version: number })`

The client side: collects local edits and fires `pending` when there are some to send. `push()` returns them once per round trip, `receive(commits)` applies commits in version order and rebases what is unconfirmed; when people delete the blocks each other kept at once, it sends an empty paragraph so every copy keeps somewhere to type, and `reset(document, version)` starts over after a `reload`. `presence(details?)` describes this client's selection, `setPeer(client, peer)` records someone else's and fires `peers`, `peers()` lists them, and `disconnect()` stops following the editor.

#### `TypedEventTarget<EventMap>`

The `EventTarget` `Editor`, `Collaboration` and `Suggestions` extend, typing `addEventListener` by event name.

### `@sdxc/wysiwyg/blocks`

#### `callouts()`, `toggles()`, `columns()`, `embeds(options?: EmbedsOptions)`

Extensions for blocks beyond Markdown's own, each saved as Markdown that renders without the editor: a GitHub alert (`> [!TIP]`), a `<toggle summary="…">` tag, a `<columns>` tag of `<column>` tags, and the tags [`@sdxc/markdown`](https://www.npmjs.com/package/@sdxc/markdown)'s embeds plugin writes. A video link pasted on an empty line becomes an embed.

- `options.providers`: The providers a link is matched against; defaults to `[youtube(), vimeo()]`. `gist` and `x` are re-exported too.
- `options.frame`: The player address for an embed tag, or `undefined` for a link card; defaults to `embedFrame`.

#### `codeBlocks(options?: CodeBlocksOptions)`

Draws code blocks as a `figure[data-view=code]` with a header to edit the fence: a file name field, a language picker and a button per line mark that marks or clears the selected lines. Every change is an undoable edit of the block's `language` and attributes, and marks follow their lines as lines are typed or deleted.

- `options.languages`: `{ value, label }[]` the picker offers; a block in another language keeps it.
- `options.title`: The attributes the file name field edits, the first one a block carries; defaults to `["title"]`.
- `options.marks`: `{ name, label }[]`, each an attribute listing line numbers; defaults to `highlight`, `add` and `remove`.
- `options.tokenizer`: Loads a `CodeTokenizer` once, on the first code block, and paints each run as the highlight `code-<type>`, which [`@sdxc/highlight`](https://www.npmjs.com/package/@sdxc/highlight)'s stylesheet colors.
- `options.labels`: The header's strings.

Style the parts by `data-slot` (`code-header`, `code-title`, `code-language`, `code-marks`, `code-mark`, `code-content`) and the lines by `[data-line][data-mark]`.

#### `calloutCommands()`, `toggleCommands()`, `columnCommands()`, `embedCommands()`

The slash commands that insert each block, to spread into `slashCommands`.

### `@sdxc/wysiwyg/markdown-clipboard`

#### `markdownClipboard(): Extension`

Markdown on the clipboard: pasted plain text reads as Markdown with the extensions' parse options, and copied blocks carry Markdown as their plain text. The document and the form field stay a tree. It is the one import that loads the Markdown parser and stringifier.

### `@sdxc/wysiwyg/ui`

#### `WysiwygEditor`

Draws an `Editor` as a `contenteditable` area and attaches it while mounted. Takes `editor`, `components` (drawing tags and other islands, as `toRemix` takes them, so an inline tag draws as it does on the page), `name` (posts the document from a hidden field, as JSON or as an extension writes it), `readOnly` and `disabled` (set on the editor live; `disabled` also disables the hidden field) and any `<div>` attribute. `aria-placeholder` shows while empty, it dispatches bubbling `wysiwyg:change` (`WysiwygChangeEvent`) and `wysiwyg:select` (`WysiwygSelectEvent`), and `--wysiwyg-*` custom properties restyle it: `--wysiwyg-border`, `--wysiwyg-padding`, `--wysiwyg-radius`, `--wysiwyg-min-height`, `--wysiwyg-line-height`, `--wysiwyg-focus-border`, `--wysiwyg-focus-ring`, `--wysiwyg-invalid-border` (with `aria-invalid="true"`), `--wysiwyg-placeholder-color` and `--wysiwyg-h1-size` to `--wysiwyg-h3-size`.

#### `WysiwygSuggestions`

A native popover below the caret, open while its `suggestions` are, for a slash menu, mentions or anything else built on `Suggestions`. Takes `suggestions`, `editor` and a child function `(item, { active }) => RemixNode`; the arrow keys move its highlight from the editor and Enter or Tab picks.

#### `WysiwygSelectionPopover`

A toolbar floating over selected text, placed with CSS anchor positioning, shown while text is selected in `editor`. A press inside it keeps the editor's selection, and its fields still take focus.

#### `WysiwygBlockHandle`

A grip beside the block under the pointer, for `editor`: a click selects the block, and a drag moves it, or every selected block. Give it `popovertarget` to open a menu whose commands then apply to the selected blocks.

#### `WysiwygPeers`

Everyone else's caret in a shared document, from a `sync` (`Collaboration`), each labelled with their name and colored through `--wysiwyg-peer-color` on `[data-peer]`.

#### `remixView(Component): NodeViewFactory`

Draws a node with a Remix component that receives `WysiwygViewProps`: the `node` and `replace(node)`, which writes an edited node back as one undo step. Render `WysiwygContent` where the node's blocks go to keep them editable; without it the node is drawn whole.

#### `anchorsOf(editor: Editor): AnchorNames`

The CSS anchor names `WysiwygEditor` keeps over the `caret`, the `selection` and the hovered `block`, for a popover of your own placed with `position-anchor`.

### Types

- `EditorState` is `{ document, selection, marks }`. A `Selection` is an `anchor` and a `focus` `Point`, each a textblock's `Path` (node indices from the root) and a character `offset`, where an inline atom such as an image counts as one.
- `Run`, `Mark` and `MarkType` describe a textblock's content as `runsOf` returns it; `Textblock` is a paragraph, heading or code block.
- `BlockType` and `ListKind` are what `setBlockType` and `toggleList` take.
- `Patch` is a list of JSON Patch `Operation`s; `History` and `Step` are what the history functions keep.
- `Commit`, `Push`, `PushOutcome`, `Authority` and `Peer` are the messages and stored state of a shared document.
- `Extension`, `KeyCommand`, `PasteContext`, `FilesContext`, `ImageSource`, `UploadOptions`, `PastedNode`, `InputRule`, `InputRuleMatch`, `Decoration`, `NodeView`, `NodeViewContext`, `NodeViewFactory`, `ViewLookup` and `IslandRenderer` are what extensions and views are written against.
- `SlashCommand` is `{ label, keywords?, run(state) }`; `Mention` is `{ label, href }`; `SuggestRange` is the `from` and `to` of a trigger and its query.
- `BlockRange` is `{ from, to }`, both top-level indices included; `BlockSelection` adds the `anchor` and `focus` blocks.

## Pattern: Shortcuts And Markdown Typing Rules

A command is any function over the state, so a shortcut, a typing rule and a button all run the same one. Add an extension after `defaultExtensions()`: its keys run first, and `null` frees a key the defaults take.

```ts
import type { EditorState, Extension } from "@sdxc/wysiwyg";

import {
	blockRule,
	defaultExtensions,
	Editor,
	markRule,
	runsOf,
	settle,
	textblockAt,
	replaceAt,
	withRuns,
} from "@sdxc/wysiwyg";

function clearFormatting(state: EditorState): EditorState {
	let path = state.selection.focus.path;
	let block = textblockAt(state.document, path);
	if (!block) return state;
	let runs = runsOf(block).map((run) => ({ ...run, marks: [] }));
	return settle(replaceAt(state.document, path, [withRuns(block, runs)]), state.selection);
}

let formatting: Extension = {
	keys: {
		"Mod-\\": (editor) => editor.run(clearFormatting, "format"),
		"Mod-u": null,
	},
	rules: [blockRule(/^!! $/, clearFormatting), markRule(/(==)([^=]+)(==)$/, "strikethrough")],
};

let editor = new Editor(document, { extensions: [...defaultExtensions(), formatting] });
```

The [commands guide](https://sdxc.dev/pkg/wysiwyg/guides/commands) walks through writing one.

## Pattern: A Slash Menu And Mentions

`slashCommands()` and `mentions()` are extensions with state of their own. Give each to the editor and draw it with `WysiwygSuggestions`, which renders the items you return:

```tsx
import type { Mention, SlashCommand } from "@sdxc/wysiwyg";

import {
	defaultExtensions,
	defaultSlashCommands,
	Editor,
	mentions,
	slashCommands,
} from "@sdxc/wysiwyg";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";

let slash = slashCommands([
	...defaultSlashCommands(),
	{ label: "Clear formatting", keywords: ["plain"], run: clearFormatting },
]);
let people = mentions<Mention>({
	async items(query, { signal }) {
		let response = await fetch(`/people?q=${encodeURIComponent(query)}`, { signal });
		return response.json();
	},
});
let editor = new Editor(document, { extensions: [...defaultExtensions(), slash, people] });

<>
	<WysiwygEditor editor={editor} name="body" aria-label="Post body" />
	<WysiwygSuggestions suggestions={slash} editor={editor} aria-label="Insert block">
		{(command: SlashCommand, { active }) => (
			<span aria-current={active ? "true" : undefined}>{command.label}</span>
		)}
	</WysiwygSuggestions>
	<WysiwygSuggestions suggestions={people} editor={editor} aria-label="Mention">
		{(person: Mention) => person.label}
	</WysiwygSuggestions>
</>;
```

A mention saves as a Markdown link, so it renders everywhere. To save a pill instead, register an inline tag and map each item to it with `node`, then draw the tag with the same component in `WysiwygEditor`'s `components` and on the page:

```ts
let position = { start: { line: 1, column: 1, offset: 0 }, end: { line: 1, column: 1, offset: 0 } };
let people = mentions<Mention>({
	items: searchPeople,
	node: (person) => ({
		type: "tag",
		name: "mention",
		attributes: { handle: person.label },
		children: [],
		position,
	}),
});
let extensions = [
	...defaultExtensions(),
	people,
	{ markdown: { tags: { mention: { content: "none" } } } },
];
```

The pill is one character: the caret steps over it, Backspace removes it whole, and copying and pasting text around it keeps the tag, across paragraphs too. The signal aborts when the next keystroke replaces the query, so a slow answer never shows over a newer one.

## Pattern: Issue And Pull Request References

Keep `#123`, `@octo` and `ENG-381` as the text the writer typed, so the page that renders the comment links them with the same syntaxes. `crossReferences` highlights what the page will link as it is typed, and `resolve` flags the ones that do not exist:

```tsx
import { github } from "@sdxc/markdown/plugin/cross-references";
import {
	crossReferences,
	defaultExtensions,
	Editor,
	markdownOptions,
	mentions,
	referenceSuggestions,
} from "@sdxc/wysiwyg";

const SYNTAX = [github({ repository: "acme/app" })] as const;

let references = crossReferences(SYNTAX, {
	async resolve(found, { signal }) {
		let response = await fetch("/references", {
			method: "POST",
			body: JSON.stringify(found.map((reference) => reference.written)),
			signal,
		});
		return response.json(); // one `{ title }` or `null` per reference, in order
	},
});
let issues = referenceSuggestions<{ written: string; title: string }>({
	items: (query, { signal }) => searchIssues(query, signal), // [{ written: "#123", title }]
});
let people = mentions<{ label: string }>({
	items: (query, { signal }) => searchUsers(query, signal),
});
let extensions = [...defaultExtensions(), references, issues, people];
let options = markdownOptions(extensions); // parse the stored comment with these
let editor = new Editor(document, { extensions });
```

```css
::highlight(reference) {
	color: var(--link-color);
}
::highlight(reference-unknown) {
	text-decoration: wavy underline;
}
```

The extension adds its syntaxes to `markdownOptions`, so the page parses the saved Markdown with the same ones and links them with the `crossReferences` visitor. A mention without `href` writes plain `@octo` for the same reason.

## Pattern: Callouts, Toggles, Columns And Embeds

Each block in `@sdxc/wysiwyg/blocks` is an extension plus its slash commands, so a bundle holds only the blocks it uses. Toggles, columns and embeds are tags, so parse the stored Markdown with `markdownOptions` everywhere the document is read, or `<toggle>` arrives as raw HTML:

```tsx
import { Markdown } from "@sdxc/markdown";
import {
	defaultExtensions,
	defaultSlashCommands,
	Editor,
	markdownOptions,
	slashCommands,
} from "@sdxc/wysiwyg";
import {
	calloutCommands,
	callouts,
	columnCommands,
	columns,
	embedCommands,
	embeds,
	toggleCommands,
	toggles,
} from "@sdxc/wysiwyg/blocks";

let slash = slashCommands([
	...defaultSlashCommands(),
	...calloutCommands(),
	...toggleCommands(),
	...columnCommands(),
	...embedCommands(),
]);
let extensions = [...defaultExtensions(), callouts(), toggles(), columns(), embeds(), slash];

let options = markdownOptions(extensions);
let parsed = Markdown.parse(source, options);
if (parsed.status !== "success") throw parsed.error;
let editor = new Editor(parsed.data.document, { extensions, markdown: options });
```

Use the same options where the published page renders, with a component for `toggle`, `columns`, `column` and each embed tag. The [slash menu and blocks guide](https://sdxc.dev/pkg/wysiwyg/guides/slash-menu-and-blocks) shows the rendering side.

## Pattern: Custom Blocks, Filters And Decorations

An extension registers a tag and the view that draws it. `remixView` draws the node with your component, and `WysiwygContent` marks where its blocks go, so typing inside the card is typing in the document. A `filter` refuses edits that break the document's shape, and `decorate` highlights text without saving anything:

```tsx
import type { Handle } from "@remix-run/component";
import type { Markdown } from "@sdxc/markdown";
import type { Decoration, Editor, Extension } from "@sdxc/wysiwyg";
import type { WysiwygViewProps } from "@sdxc/wysiwyg/ui";

import { on } from "@remix-run/component";
import { runsOf, textblockAt } from "@sdxc/wysiwyg";
import { remixView, WysiwygContent } from "@sdxc/wysiwyg/ui";

function ProductBlock(handle: Handle<WysiwygViewProps<Markdown.Tag>>) {
	return () => {
		let { node, replace } = handle.props;
		return (
			<article>
				<input
					aria-label="SKU"
					value={String(node.attributes.sku ?? "")}
					mix={on("change", (event) =>
						replace({
							...node,
							attributes: { ...node.attributes, sku: event.currentTarget.value },
						}),
					)}
				/>
				<WysiwygContent />
			</article>
		);
	};
}

let products: Extension = {
	markdown: { tags: { product: { content: "blocks" } } },
	views: { product: remixView(ProductBlock) },
};

let keepTitle: Extension = {
	filter: (next) => (next.document.children[0]?.type === "heading" ? next : null),
};

function highlightSearch(editor: Editor, query: string, signal: AbortSignal) {
	editor.decorate(
		(state) =>
			state.document.children.flatMap((_, index): Decoration[] => {
				let block = textblockAt(state.document, [index]);
				if (!block) return [];
				let text = runsOf(block)
					.map((run) => (run.kind === "text" ? run.text : " "))
					.join("");
				let at = text.indexOf(query);
				if (at < 0) return [];
				let path = [index];
				return [
					{
						from: { path, offset: at },
						to: { path, offset: at + query.length },
						highlight: "search",
					},
				];
			}),
		{ signal },
	);
}
```

Style the matches with `::highlight(search)`. Filters run on edits typed, pasted or run in this editor, while patches applied from elsewhere arrive as they are. The [custom blocks guide](https://sdxc.dev/pkg/wysiwyg/guides/custom-blocks) covers each step.

## Pattern: Several People In One Document

The authority is a pure function over a version and a log, so it runs in any server, queue or database, over any transport that carries JSON. Start the stored document from `createState(document).document`, since patches address nodes by their place in the tree every editor starts from, and handle one push at a time per document:

```ts
import type { Markdown } from "@sdxc/markdown";
import type { Authority, Commit, Push } from "@sdxc/wysiwyg";

import { acceptPush, applyPatch, createAuthority, createState } from "@sdxc/wysiwyg";

interface Shared {
	authority: Authority;
	document: Markdown.Document;
}

function open(document: Markdown.Document): Shared {
	return { authority: createAuthority(), document: createState(document).document };
}

function receivePush(
	shared: Shared,
	push: Push,
	broadcast: (commits: Commit[]) => void,
	reply: (message: unknown) => void,
): Shared {
	let outcome = acceptPush(shared.authority, push);
	if (outcome.status === "accepted") {
		broadcast([outcome.commit]);
		return {
			authority: outcome.authority,
			document: applyPatch(shared.document, outcome.commit.patch),
		};
	}
	if (outcome.status === "behind") reply({ type: "commits", commits: outcome.commits });
	else reply({ type: "reload", document: shared.document, version: shared.authority.version });
	return shared;
}
```

On the client, `Collaboration` follows the editor. Send what `push()` returns whenever `pending` fires, pass commits to `receive`, and draw everyone else's caret with `WysiwygPeers`:

```tsx
import { Collaboration, Editor } from "@sdxc/wysiwyg";
import { WysiwygEditor, WysiwygPeers } from "@sdxc/wysiwyg/ui";

let editor = new Editor(document);
let sync = new Collaboration(editor, { client: clientId, version });

sync.addEventListener("pending", () => {
	let push = sync.push();
	if (push) socket.send(JSON.stringify({ type: "push", push }));
});
editor.addEventListener("select", () => {
	socket.send(
		JSON.stringify({
			type: "presence",
			peer: sync.presence({ name: "Ada", highlight: "peer-ada" }),
		}),
	);
});
socket.addEventListener("message", (event) => {
	let message = JSON.parse(event.data);
	if (message.type === "commits") sync.receive(message.commits);
	if (message.type === "reload") sync.reset(message.document, message.version);
	if (message.type === "presence") sync.setPeer(message.peer.client, message.peer);
});

<>
	<WysiwygEditor editor={editor} aria-label="Shared notes" />
	<WysiwygPeers sync={sync} />
</>;
```

Commits from others land through `editor.apply`, so they skip the writer's undo history. The [collaboration guide](https://sdxc.dev/pkg/wysiwyg/guides/collaboration) includes a test of two writers with no network.

## Pattern: Use It Without Remix

The `Editor` attaches to any element, so a binding for any framework creates the instance, attaches it, and aborts a signal to release it. Without `WysiwygEditor`, write the document into a form field on `change`:

```ts
import type { Markdown } from "@sdxc/markdown";

import { Editor } from "@sdxc/wysiwyg";

function mountEditor(
	element: HTMLElement,
	field: HTMLInputElement,
	document: Markdown.Document,
	signal: AbortSignal,
) {
	let editor = new Editor(document);
	editor.attach(element, { signal });
	editor.addEventListener(
		"change",
		(event) => {
			field.value = editor.serialize(event.document);
		},
		{ signal },
	);
	return editor;
}
```

Commands, `undo` and `state` keep working on the instance between attachments. The [guide for other frameworks](https://sdxc.dev/pkg/wysiwyg/guides/other-frameworks) wires it into a React component.

## Pattern: Test Commands Without A Browser

Commands are pure and the `Editor` runs without an element, so a test reads Markdown in and Markdown out, filters, history and slash commands included:

```ts
import { Markdown } from "@sdxc/markdown";
import { createState, Editor, insertText, setBlockType } from "@sdxc/wysiwyg";
import { calloutCommands } from "@sdxc/wysiwyg/blocks";
import { expect, test } from "vitest";

function parse(source: string) {
	let parsed = Markdown.parse(source);
	if (parsed.status !== "success") throw parsed.error;
	return parsed.data.document;
}

test("turns the paragraph into a heading", () => {
	let state = setBlockType(createState(parse("Hello")), { type: "heading", level: 2 });
	expect(Markdown.stringify(state.document)).toEqual({ status: "success", data: "## Hello\n" });
});

test("undoes typing as one step", () => {
	let editor = new Editor(parse("Hello"));
	editor.run((state) => insertText(state, "Hi "), "insertText");
	editor.undo();
	expect(Markdown.stringify(editor.state.document)).toEqual({ status: "success", data: "Hello\n" });
});

test("wraps the paragraph in a callout", () => {
	let caution = calloutCommands().find((command) => command.label === "Caution");
	let state = caution?.run(createState(parse("Careful")));
	expect(state && Markdown.stringify(state.document)).toEqual({
		status: "success",
		data: "> [!CAUTION]\n> Careful\n",
	});
});
```

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/wysiwyg": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
