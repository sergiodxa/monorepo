# ADR-222: The `@sdxc/wysiwyg` editor is an instance apps keep, extended through one interface

## Status

**Accepted** - 2026-12-08. All nine steps are built.

## Background

[ADR-221](./ADR-221-wysiwyg-editor.md) built the editor with the `Editor` class created inside
`WysiwygEditor`'s mount, so nothing outside the component held it. A toolbar found it again with
`editorFor(element)`, a lookup by DOM element. The editor's behavior (shortcuts, paste, how each
node draws) was fixed inside the package, so an app could add commands but not change how the
editor reacts to input.

Two uses ask for more: a CMS that draws its own blocks and enforces its own rules, and a Notion-like
product with blocks that are selected, moved and referenced, slash menus, mentions and several
people editing one document.

## Decision

### The editor is an instance

`Editor` is a framework-free `EventTarget`, exported from `@sdxc/wysiwyg`, in the shape of the
`@sdxc/ui` behaviors. An app constructs it, keeps it, and hands it to whatever draws it:

```ts
let editor = new Editor(document, { markdown });
editor.run((state) => toggleMark(state, "strong"));
editor.addEventListener("select", (event) => redrawToolbar(event.state));
editor.attach(element, { islands, signal });
```

- `state`, `run`, `undo` and `redo` work before and without `attach`, so a server or a test drives
  the editor with no DOM.
- `attach` draws into one element at a time; attaching another releases the first, and the
  attachment ends when `signal` aborts or on `detach()`.
- `change` and `select` fire on the instance.
- `WysiwygEditor` takes `editor` as a prop and only draws, attaches it while mounted, posts a hidden
  field and handles form reset. It re-dispatches the instance's events from its element as bubbling
  `wysiwyg:change` and `wysiwyg:select`, so a Remix ancestor listens with `on()`.
- A React or other binding constructs the instance, attaches it to a ref and subscribes to the
  events it needs; it writes no editing logic.
- `editorFor` is removed.

The helpers a command author needs (reading and replacing nodes by path, the text-block and run
views, settling a selection) are exported as named functions beside the commands, which are pure
functions over a state and tree-shake independently.

### Edits produce patches

Each committed edit records a patch from the state before to the state after: JSON Patch `add`,
`remove` and `replace` addressed by JSON Pointer, plus `splice` for text, which keeps where in the
string a change happened. The patch is the diff of the two documents, which skips every subtree
the edit left as the same object, so its cost follows the edit rather than the document. The diff
keeps operations fine-grained (setting a block's type, splicing text), so concurrent edits to one
block can be merged.

- The `change` event carries the patch and its `origin`.
- `editor.apply(patch, { origin })` applies a patch made elsewhere: it redraws, maps the local
  selection through the patch and rebases local undo history over it, so an undo takes back only
  local edits. A patch arriving while an input method composes applies at once and carries the
  composition's starting state with it.
- `transform(patch, over)` rewrites a patch to apply after another written against the same
  document: indices shift, splices shift, and an operation inside something removed is dropped.
  Text two people type at one place lands in the order the patches were applied, which is the one
  rule an authority that orders patches needs.
- `mapSelection(selection, before, patch, after)` carries a selection through a patch, for the
  local caret, decorations and comments.
- Undo history stores, per step, the patch that undoes it and the selection to return to.

### Several people editing

The package defines the sync protocol and leaves transport and storage to the app: an authority
holds the current version and a log of recent commits; a client sends its pending patch with the
version it was based on; the authority accepts it when that version is current, and otherwise
returns the commits the client is missing, or asks it to reload once its log no longer reaches
that far. `acceptPush(authority, push)` is that function, pure over the log, so it runs in any
server, a Durable Object, a database transaction or a test, and the app stores the authority and
the document and broadcasts each commit.

`new Collaboration(editor, { client, version })` follows one editor: it collects local patches,
hands them out through `push()` when `pending` fires, and `receive(commits)` applies commits in
version order. A commit of its own confirms its edits; anyone else's is applied the way the
authority will order it, from the confirmed document with the unconfirmed edits replayed over the
commit, so every client reaches the authority's document. `transform` reads each operation of a
patch against what the ones before it leave, and an operation carried past a later one keeps its
place at a tie, which keeps every client's typing through any interleaving.

Presence (remote carets and selections) travels beside patches: `presence()` gives this client's
selection with its version, `setPeer` stores another's, and the selection is carried forward
through the commits since it was sent. Selections draw as a highlight through `editor.decorate`,
and `WysiwygPeers` draws each caret with its name.

A CRDT, such as a Yjs binding for offline-first or peer-to-peer editing, is a separate package
when needed; it plugs into the same patches and mapping.

### Blocks have ids

A block gets an id the first time something refers to it (`editor.blockId(path)`, for a comment,
a link or a mention) and keeps it through edits, moves and type changes; a split leaves it on the
first half. The id is the block's `{% #id %}` annotation, so documents nothing points into save
clean, an id the author wrote is the block's id, and giving one is an ordinary patch other copies
receive, kept out of undo. Patches keep addressing blocks by path, since `transform` already
carries a path past blocks added or removed before it.

### Extensions

One interface carries every way of changing the editor's behavior, and the built-in behavior is
written as extensions (`defaultExtensions()`), so every default can be replaced:

```ts
interface Extension {
	keys?: Record<string, KeyCommand | null>;
	rules?: InputRule[];
	paste?: (context: PasteContext) => EditorState | undefined;
	pastedHTML?: (node: PastedNode) => PastedNode;
	pasted?: (blocks: Markdown.Block[], context: PasteContext) => Markdown.Block[];
	update?: (editor: Editor) => void;
	views?: Record<string, NodeViewFactory>;
	decorations?: (state: EditorState, editor: Editor) => Decoration[];
	filter?: (next: EditorState, previous: EditorState) => EditorState | null;
	markdown?: Omit<Markdown.Options, "frontmatter">;
}
```

- **Keys** map shortcuts to commands; spreading `defaultKeys()` and overriding or nulling an entry
  remaps or removes it. Commands for one key run latest extension first, and one returning
  `false` lets the key through, which is how a closed suggestion menu leaves Enter alone.
- **Rules** turn Markdown typed at the start of a line (`## `, `- `, `1. `, `> `, `[ ] `, a fence)
  or a closed delimiter (`**x**`) into the node it writes, as one undo step that returns the
  typed characters.
- **Paste** runs in three stages: `paste` may take the whole paste (a URL pasted over a selection
  links it, by default), `pastedHTML` rewrites parsed HTML before it maps to Markdown (cleaning a
  word processor's wrappers), and `pasted` rewrites the resulting blocks (a lone URL becomes an
  embed tag).
- **Update** runs after every change of state, for an extension that follows the selection, such
  as a suggestion menu.
- **Views** draw any node type or tag name. A view returns its element, optionally a content
  element where the editor draws the node's editable children inside the same selection and
  history, `update(node)` to take a changed node in place, and `destroy()`. A view with no content
  element is what an island is. `@sdxc/wysiwyg/ui` provides `remixView(Component)`, whose
  component renders `WysiwygContent` where the blocks go; the view is reused while the text inside
  it changes, so the component keeps its state. A tag holding blocks is a container the caret
  walks into, edited like a quote, and `WysiwygEditor` frames one no extension draws with its name
  and attribute fields; a tag with no blocks or with text content stays an island.
- **Decorations** mark text ranges and blocks without being saved (search matches, spellcheck,
  comments, remote selections). A range joins a named highlight of the CSS Custom Highlight API,
  styled with `::highlight(name)`, and a block takes attributes, so the editable text is never
  wrapped. They are recomputed from every new state and on `editor.redecorate()`, for when what
  they depend on, such as a search query, changes outside the editor.
- **Filters** rewrite an edit made in this editor or reject it with `null` (read-only regions,
  length limits, a CMS's structure rules); a rejected edit leaves nothing to undo. Normalization
  runs after a filter that rewrites, so the round trip to Markdown holds whatever an extension
  does. A patch given to `apply()` has already been accepted by whoever ordered it, so filters
  leave it alone.

### Markdown plugins

Every `@sdxc/markdown` plugin works with the editor, by when it runs:

- **Parse-time plugins** (tags, the `html` allowlist, `crossReferences` syntaxes, the `frame`
  tag) are options of `Markdown.parse`. An extension declares the ones it needs in `markdown`,
  and `markdownOptions(extensions, options)` merges them into the app's own, so pasted
  Markdown, the editor's document and the rendered page parse alike. `markdown` replaces the
  earlier `tags` field: one field for every parse option, present and future.
- **Walk-time plugins** (`typography`, `breaks`, `headings`, `links`, `figures`, `embeds`,
  `variables`, the `crossReferences` visitor) rewrite a parsed document for display. The editor
  holds the document as written, so they run where the saved Markdown renders; an extension may
  preview one with decorations.

Cross-references are the first plugin built this way. A reference stays the text typed: a
`crossReference` node that loads or is pasted becomes its `written` text, the caret edits it
character by character, and the saved Markdown is exactly what the writer typed, which the
page's parse recognizes again. `crossReferences(syntax, { resolve })` highlights each reference
with `referenceMatcher` from the plugin, the parser's own matching outside code and links, so
the editor highlights exactly what the page links; `resolve` is asked once per reference and a
`null` answer draws a second highlight, so `#9999` shows it will not link.
`referenceSuggestions()` completes `#` as plain text, and `mentions` writes a plain `@handle`
for an item without `href`. Keeping references as nodes (atoms) was rejected: an atom is one
character to the caret, so `#12` could not be edited into `#123`, and a reference typed
character by character would have to be converted into a node mid-word.

### Selection, blocks and menus

- Top-level blocks can be selected as units (`editor.selectBlocks`), islands included: Escape
  selects the blocks the text selection touches, the arrows and Shift-click move and extend it,
  and the blocks delete, move, copy and cut as Markdown together. While blocks are selected the
  state's text selection spans them, so every command converts all of them, and the browser's
  caret is ignored and hidden.
- `WysiwygBlockHandle` draws a grip beside the block under the pointer, placed through an anchor
  over that block: a click selects the block, dragging moves it, and `popovertarget` opens the
  app's own "turn into" menu.
- A `Suggestions` extension (`new Suggestions({ trigger, items, select })`) drives the slash
  menu, mentions and emoji: `items(query, { signal })` is the app's async lookup, aborted on the
  next keystroke, and the inserted node holds what it needs to draw, so drawing stays
  synchronous. `slashCommands()` and `mentions()` are built on it; a mention is a Markdown link,
  so it renders anywhere. `WysiwygSuggestions` draws any of them.
- Menus and the floating selection toolbar are native popovers placed with CSS anchor
  positioning: the component keeps one anchor over the selection and one at the caret, named per
  editor by `anchorsOf(editor)`. The anchors stay visible empty boxes, since the browser hides
  whatever is anchored to a hidden anchor. `editor.rectAt(point)` and `editor.selectionRect()`
  serve bindings that place things themselves. `WysiwygSelectionPopover` is that toolbar: open
  while text is selected and the editor or the toolbar has focus, keeping the selection through a
  press on its buttons.

### Blocks set

`@sdxc/wysiwyg/blocks` provides opt-in blocks, each a function returning one extension (its tag
definitions, its views and any filter) beside a function returning its slash commands, so an
app's bundle holds only the blocks it imports:

- `callouts()` draws the existing `alert` node with a picker for its kind.
- `toggles()` adds `<toggle summary="…">`, drawn as an open `<details>`; folding it is the view's
  own state and never an edit.
- `columns()` adds `<columns>` of `<column>` tags laid out as a grid, with a filter refusing any
  edit that would leave blocks loose in the row.
- `embeds()` draws the tags `@sdxc/markdown/plugin/embeds` makes of a link (`youtube`, `vimeo`,
  any provider passed in) as sandboxed players, and `embed` as a link card for a link no provider
  claims; a link pasted on an empty line becomes the provider's tag.

`markdownOptions(extensions)` gives the tag definitions to `Markdown.parse` and the renderer, so
the document round-trips outside the editor. A tag an extension registers as holding blocks is
given an empty paragraph when the editor receives it with none, since Markdown saves an empty
block as nothing and the caret needs a textblock to enter. An app's own blocks, such as a
database view rendering its own component, are a tag and a view written the same way.

### Long documents

`WysiwygEditor` sets `content-visibility: auto` with a remembered intrinsic size
(`--wysiwyg-block-size`) on every top-level block except the ones the selection starts and ends
in, which the editor marks `data-caret`; Chrome's input methods compose in the wrong place inside
a contained block. Off-screen blocks then skip layout and paint, while selection, find in page and
assistive technology keep working over the whole DOM.

Measured on 5,000 blocks in headless Chromium: drawing the document takes about 17 ms and a
keystroke about 5 ms, half of each without `content-visibility`; the script part of a keystroke is
about 2 ms. Each document's textblock index is computed once and cached by the document, block
painting touches only the elements whose marks change, and finding a textblock's element searches
only its top-level block. The remaining per-edit walk over the top-level elements reuses every
unchanged one, so incremental normalization and drawing wait until a document shows they are
needed.

## Consequences

### Positive

- Any framework drives the same editor; a binding is attach, detach and event wiring.
- A CMS changes how nodes draw, what input does and which edits are allowed, without forking.
- Patches give multiplayer, incremental saves, decorations that stay anchored and lighter history
  from one mechanism.
- The sync protocol runs on whatever server and storage an app already has.

### Negative

- Every edit now computes a patch, and every operation kind needs a mapping rule against every
  other.
- Views with editable content inside them put two renderers over one subtree, the editor's and
  the view's, and the boundary between them needs careful tests.
- Server-ordered sync merges long offline sessions slowly; that case waits for a CRDT package.

### Neutral

- Everything an extension adds still saves as Markdown, as a registered tag or HTML, which is how
  it renders anyway.

## Implementation Plan

1. The instance-first `Editor`, the component's bubbling events and the exported helpers.
2. Fine-grained patches, `mapPoint`, `apply` and patch-based history.
3. Block ids.
4. The extension interface with the current shortcuts, paste and island drawing as
   `defaultExtensions()`; key remapping, typing rules, the paste stages and `suggest`.
5. Views with editable content, block selection and block handles.
6. Decorations, filters and the selection and caret anchors.
7. `@sdxc/wysiwyg/blocks`.
8. The sync protocol and presence.
9. Profiling a 5,000-block document and `content-visibility` on blocks.

## Current Progress

- [x] Instance-first `Editor` and `WysiwygEditor` drawing a given editor
- [x] Patches, `transform`, `apply` and patch-based history
- [x] Block ids
- [x] Extensions: keys, typing rules, the paste stages, `Suggestions`, the slash menu and mentions
- [x] Views, block selection and handles
- [x] Caret and selection anchors
- [x] Decorations, filters and the selection popover
- [x] Blocks set
- [x] Sync protocol and presence
- [x] Long documents

## Alternatives Considered

- **Keeping the editor inside the component with a lookup.** What ADR-221 shipped; it ties every
  caller to the DOM and to Remix.
- **Static helper methods on `Editor`.** They read as needing an instance and do not tree-shake.
- **A CRDT as the document.** Offline-first and peer-to-peer, but the Markdown tree would become a
  projection of another model, against ADR-221's central decision.
