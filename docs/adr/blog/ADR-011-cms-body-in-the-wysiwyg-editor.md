# ADR-011: CMS Bodies in the WYSIWYG Editor, Parsed on the Server

## Status

**Implemented** - 2026-12-09

## Background

The CMS edited every long post body (articles, tutorials and weekly releases) in a Markdown
textarea. `@sdxc/wysiwyg` now edits a Markdown document tree directly, with a toolbar, a `/`
block menu and suggestion menus, and the bodies stay Markdown in D1: the public pages, feeds,
EPUB, ActivityPub and the MCP server all read that text.

## Context

- A body is plain GitHub Flavored Markdown in `post_meta`, with no frontmatter. Mermaid fences
  and bare YouTube lines become tags only when the post page renders, so the stored source
  needs nothing beyond what the editor edits.
- `Markdown.stringify` never reproduces a source byte for byte: it chooses its own emphasis,
  list and fence markers. "Unchanged" therefore means the same rendered page.
- The editor normalizes inline content: hard-wrapped lines join into one line, and a code
  block at the end gets an empty paragraph after it. Neither changes the rendered page.
- `@sdxc/wysiwyg`'s core loads no Markdown parser or stringifier
  ([ADR-223](../ADR-223-wysiwyg-markdown-stays-on-the-server.md)): its field posts the document
  tree as JSON, and `@sdxc/markdown/schema` validates such a tree on the server.

## Decision

1. **Load:** the server parses the stored body with `editorDocument()`
   (`app/services/editor-document.ts`), which returns the editor's normalized tree as JSON
   without source positions. The writing column passes it to the `CmsBodyEditor` island, so
   the browser opens on a ready tree and never parses the body on load. The island's props
   carry the tree as a JSON string, because the serializable-props type of `clientEntry`
   cannot expand the recursive document type.
2. **Save:** `WysiwygEditor`'s `name` keeps a hidden field with the document as JSON, posted
   as `content_document`. The article, tutorial, release, note and TIL validators read it with
   `DOCUMENT_BODY` (`app/http/validators/cms/body.ts`), which checks the tree with
   `documentSchema` through `@sdxc/validate`, writes it with `Markdown.stringify`, and folds it
   into `content`. The controllers, X-length checks and models keep receiving the Markdown
   string they did from the textarea, and a malformed tree fails validation.
3. **Fallback:** a body the parser stops on opens in the previous emoji textarea, so it can
   still be fixed by hand. It posts Markdown under `content`, which the validators keep when
   no `content_document` arrives.
4. **Features:** headings (H2, H3), bold, italic, strikethrough, inline code, links, bulleted
   and numbered lists, quotes, code blocks and images in the toolbar; the default slash menu
   (text, H1–H3, lists, checklist, quote, code block, divider); `:` emoji suggestions writing
   the glyph, as the textarea did.

## Consequences

- **Positive:** every published post (310 on 2026-12-09) and every seeded body renders the
  same page after a load and save with no edit, and a second save writes the same Markdown
  as the first. `editor-document.test.ts` holds this for each construct the posts use.
- **Positive:** testing that corpus found an editor bug: emphasis around a bold word split
  into three pieces. The fix landed in `@sdxc/wysiwyg`.
- **Negative:** the first save of an old post rewrites its Markdown into the stringifier's
  form (`_` emphasis, joined lines), which shows as a large diff in the stored text even
  though the page is the same.
- **Positive:** notes and TILs open in the same editor, and their count of X's limit follows
  the `input` event the editor fires from its field, recounted on every edit from the tree's
  plain text (`shortText`, links weighed by their address), so the count needs no parser.
  The save-time check still weighs the stored Markdown.
- **Positive:** the CMS's client chunks hold no Markdown parser or stringifier.
- **Neutral:** the sidebar text areas (glossary definition, bookmark and topic descriptions)
  keep their textareas.
