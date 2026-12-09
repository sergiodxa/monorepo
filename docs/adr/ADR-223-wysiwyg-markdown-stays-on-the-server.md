# ADR-223: The `@sdxc/wysiwyg` core loads no Markdown; the document tree crosses the wire as JSON

## Status

**Implemented** - 2026-12-09

## Background

[ADR-222](./ADR-222-wysiwyg-editor-instance-and-extensions.md) made the editor an instance whose
only state is a `Markdown.Document`. The tree is JSON already, yet the editor still parsed and
stringified Markdown in the browser in three places: the `name` field posted Markdown, pasted plain
text was parsed as Markdown, and copied blocks (and blocks pasted into a code block) were written as
Markdown.

`Markdown` is a class with static `parse` and `stringify`, so one value import keeps both in a
bundle. A plain `Editor` with `WysiwygEditor` and a toolbar measured 49.6 KB gzipped
(`@remix-run/component` external), about half of it the parser and the stringifier. Apps that
store Markdown parse it on the server anyway to render it, so the browser copy was paid for twice.

## Decision

### The editor speaks document trees

The editor takes a `Markdown.Document` and gives one back; nothing in its API takes or returns
Markdown text. Turning stored Markdown into a tree, and a posted tree back into Markdown, is the
server's job.

- `WysiwygEditor`'s `name` field always holds the document as JSON with positions left out.
  `editor.serialize()` writes that value, so a binding for another framework posts the same thing.
- Copying selected blocks (and dragging them with the block handle) writes three clipboard types:
  the blocks as JSON under `BLOCKS_MIME_TYPE` (`application/x-wysiwyg-blocks+json`), which an
  editor pastes back without loss; `text/html` from the drawn blocks; and their plain text.
  `editor.writeClipboard(data, range)` does it.
- A paste reads, in order: blocks under `BLOCKS_MIME_TYPE`, then HTML, then plain text. Plain text
  pastes as paragraphs, line breaks kept as hard breaks and web addresses linked, so the embeds
  extension still turns a pasted video link into a player.
- A paste into a code block, and `insertBlocks` into one, inserts plain text.

### Markdown on the clipboard is an extension

Two optional `Extension` fields carry the clipboard's Markdown: `pastedText(text, options)` and
`copiedText(blocks)`. The latest extension that defines one wins. `markdownClipboard()`, exported
from its own subpath `@sdxc/wysiwyg/markdown-clipboard`, fills both with `Markdown.parse` and
`Markdown.stringify`. It is the only import in the package that loads them, so a page opts into
their size by importing it. It changes the clipboard only; the form field still posts the tree.

### The server validates the tree

`@sdxc/markdown/schema` exports `documentSchema`, a `remix/data-schema` schema of the whole tree
built with `lazy()` for its recursion. It checks every node type, keeps block and inline children
apart, accepts only allowlisted element names, drops unknown keys (a cross-reference keeps its
syntax's fields), and fills a missing `position` or `attributes`, so its output is a
`Markdown.Document` that goes straight to `Markdown.stringify`. `@remix-run/data-schema` is an
optional peer of `@sdxc/markdown`, needed by this entry and by `plugin/frames`.

A form-backed editor becomes: parse on the server, pass the tree to the island, post JSON, parse it
with `documentSchema`, stringify on the server, store Markdown. A page that seeds the field with
stored Markdown parses it on the server and passes the tree in.

## Consequences

- The measured core build (`Editor`, `defaultExtensions()`, `WysiwygEditor` and
  `WysiwygSelectionPopover`, minified with `Bun.build`) is 24.8 KB gzipped, down from 49.6 KB, with
  no parser and no stringifier in it. With `markdownClipboard()` it is 50.3 KB, as before.
- `@sdxc/markdown` stays a required dependency of `@sdxc/wysiwyg`. Its types are everywhere, and
  three runtime imports remain outside the opt-in subpath: `toRemix` from `@sdxc/markdown/remix`
  draws islands in `WysiwygEditor`, `referenceMatcher` from the cross-references plugin finds
  references as they are typed, and `@sdxc/wysiwyg/blocks` re-exports the embeds providers. None
  of them pulls in the parser or the stringifier.
- Every server receiving the field must change: validate the JSON with `documentSchema` and
  stringify it. The demos on sdxc.dev and the blog CMS do this, and the demos also add
  `markdownClipboard()` so their writers paste and copy Markdown.
- Plain text pasted from another app no longer turns `# Title` into a heading without the
  extension. Rich content pasted from another page still arrives through its HTML.
- `blocksMarkdown` is gone; `blocksText(blocks)` writes the text a reader sees, and `fromText(text)`
  takes no parse options.

## Alternatives Considered

- **Split `@sdxc/markdown` into tree-shakable `parse` and `stringify` functions.** Rejected: it
  changes the package's `Markdown` API for every consumer to serve one, and the editor would still
  ship whichever half its clipboard used.
- **Load the stringifier only behind `name`.** Keeps the parser in every bundle for paste, and
  still posts a format the server has to parse again to validate.
- **An extension that switches the field back to posting Markdown.** Puts the stringifier back in
  the browser and gives the field two formats a server must tell apart; one format keeps every
  server's validation the same.
- **A `defaultExtensions({ clipboard: false })` switch.** Inverts the default so every page pays
  for Markdown unless it opts out; an opt-in subpath makes the smaller bundle the default.
