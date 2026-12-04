# unified plugins @sdxc/markdown could cover

Download counts are npm weekly downloads for the week ending 2026-12-02. Status was checked
against the package source, not only its README.

## Summary

Most of unified's top tier is already covered, by `@sdxc/markdown` itself or by a sibling
package:

- **Built in:** GFM, footnotes, alerts, frontmatter (YAML plus Standard Schema), directives
  (as tags and annotations), raw HTML with sanitizing (as the allowlist), heading ids and a
  table of contents, smart punctuation, lint, plain text, HTML and Remix rendering, round-trip
  stringify, tree walking.
- **Sibling packages:** `@sdxc/highlight` (shiki, highlight.js, prism), `@sdxc/math` (KaTeX,
  MathJax), `@sdxc/diagram` (Mermaid), `@sdxc/emoji` (`:shortcode:`), `@sdxc/strings`
  (reading time, excerpts).
- **Not needed:** MDX (remark-mdx and `@mdx-js/mdx`, about 34M a week together). Registered
  tags with attribute schemas give custom components without a JavaScript runtime.

The gaps are mostly small rendering visitors that unified users install by habit, plus one
missing piece of the node model that several of them need.

## Status

The prerequisite and shortlist items 1–8 are built. Breaks and figures ship as opt-in plugins
(`@sdxc/markdown/plugin/breaks`, `/figures`). Item 6 grew into cross-references:
`Markdown.parse` takes `crossReferences` syntaxes (`github`, `gitlab`, `linear`, `wiki` or
`custom`, from `/cross-references`), finds them while parsing, and a visitor links them. Item 8,
wiki links, is the `wiki()` syntax, so the pages a document names are known before the walk. Heading anchors, external links and the lint additions are options on the existing
plugins, and item 3 (highlighted, numbered and diff lines) lives in `@sdxc/highlight`.

## Prerequisite: attributes on links and images

`Markdown.Link` and `Markdown.Image` have no `attributes` field, and annotations attach only
to blocks. So no visitor can give a link `rel` or `target`, or an image `width`, `height` or
`loading`, without swapping the node for an allowlisted element, which changes its type for
every later handler and loses the Remix renderer's link styling. An optional `attributes`
field on both, written as real attributes by the renderers, unblocks items 2 and the image
plugin below. Effort S.

## Shortlist

| #   | Proposal                                                                        | Replaces                                                                           | Weekly downloads replaced | Effort                |
| --- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------- | --------------------- |
| 1   | `headings({ anchor })`: a self-link in each heading                             | rehype-autolink-headings                                                           | 3.1M                      | S                     |
| 2   | `links({ external })`: `rel` and `target` on external links                     | rehype-external-links, remark-external-links                                       | 5.0M                      | S, after prerequisite |
| 3   | Line features in `@sdxc/highlight/markdown`: highlighted, numbered, diff, focus | @shikijs/transformers, rehype-prism-plus lines, rehype-pretty-code line features   | 10.5M                     | M                     |
| 4   | `plugin/figures`: an image alone in a paragraph becomes `figure` + `figcaption` | rehype-unwrap-images, rehype-figure, remark-captions, remark-images                | 0.15M                     | S                     |
| 5   | `plugin/breaks`: soft line breaks render as `<br>`                              | remark-breaks                                                                      | 9.6M                      | S                     |
| 6   | `plugin/github`: `#123`, `owner/repo#1`, `@user` and commit SHAs become links   | remark-github                                                                      | 1.0M                      | S–M                   |
| 7   | Lint: disable comments, an `undefined-reference` rule, cross-file anchors       | remark-message-control, remark-lint-no-undefined-references, remark-validate-links | 1.2M                      | S each                |
| 8   | `plugin/wiki-links`: `[[Page]]` and `[[Page\|label]]`                           | remark-wiki-link                                                                   | 0.06M                     | S                     |

Sketches, shaped like the existing plugins (a `Markdown.Visitor`, or an option on one):

````ts
headings({ levels: [2, 3], anchor: { position: "append", label: (text) => `Link to ${text}` } });
links({
	base: "https://example.com/",
	external: { rel: ["noopener", "noreferrer"], target: "_blank" },
});
createHighlightVisitor({ lines: true }); // ```ts {% highlight="1,3-5" numbers %}
figures({ caption: "title", unwrap: true });
breaks();
github({ repository: "owner/repo", mentions: true, issues: true, commits: true });
lint(document, { path: "guides/a.md", files: new Map([["guides/b.md", ["setup"]]]) });
wikiLinks({ resolve: (target) => `/notes/${slug(target)}` });
````

Notes on the shortlist:

- **3** belongs in `@sdxc/highlight`, which already splits tokens by line. Both renderers need
  a per-line output path, and the HTML renderer should draw the code block's `title`/`path`
  header the Remix `Fence` already draws (it writes only `data-title` today).
- **6** and **8** are `text` visitors. Adjacent text nodes are merged before a visitor sees
  them, and link text and inline code never reach a `text` handler, so neither needs the
  parser.
- **7**'s comment directives use the existing `{/* */}` comment node, which renderers omit.

## Next tier

- **Embeds:** a `video()` provider for `.mp4` and `.webm` URLs, and an async `oembed()`
  provider (rehype-video, `@remark-embedder/core`, remark-oembed). S each.
- **Images:** `plugin/images` with an async size callback and `loading`/`decoding` defaults,
  after the prerequisite (rehype-img-size). M.
- **Heading shift:** `headings({ shift: 1 })` to embed one document under another's heading
  (remark-behead, rehype-shift-heading, remark-normalize-headings). S.
- **Accessible emoji:** `role="img"` and `aria-label` from `@sdxc/emoji/markdown`
  (rehype-accessible-emojis). S.
- **Code titles in HTML:** draw the `title`/`path` header in `toHTML` (rehype-code-titles). S.
- **Dollar math:** `$…$` and `$$…$$` as an opt-in parse option feeding `@sdxc/math`
  (remark-math, 14M a week). It must be read before emphasis, so it cannot be a visitor. M.
- **CJK-friendly emphasis:** a parse option, only if CJK content matters (remark-cjk-friendly,
  5.8M a week). M.

## Skip

- MDX and everything around it: replaced by registered tags.
- Shorthand syntaxes for `sub`, `sup`, `mark`, `ins`, `abbr` and definition lists: the HTML
  allowlist already covers the elements, and `~sub~` collides with GFM's single-tilde
  strikethrough.
- HTML minifying and formatting, and wrapping output in a full document: `toHTML` emits no
  indentation, and the page shell is the app's job.
- twoslash, retext and spell checking, citations, Obsidian callouts: heavy or niche.
- Filesystem and network plugins (code import, copying linked files, dead-URL checks): build
  or app tooling, not a parser's concern on Workers.

## Already covered, for reference

| Plugin                                    | Weekly downloads | Covered by                          |
| ----------------------------------------- | ---------------- | ----------------------------------- |
| remark-gfm                                | 72.9M            | Built in                            |
| rehype-raw, rehype-sanitize               | 33.4M, 23.9M     | Built in (allowlisted HTML)         |
| remark-math + rehype-katex                | 14.0M, 11.9M     | `@sdxc/math` (GitHub's math syntax) |
| remark-frontmatter                        | 8.8M             | Built in, with schema validation    |
| remark-directive                          | 7.2M             | Tags and annotations                |
| rehype-highlight, @shikijs/rehype         | 6.9M, 1.2M       | `@sdxc/highlight`                   |
| rehype-slug, remark-toc, mdast-util-toc   | 5.9M, 0.4M, 0.5M | `plugin/headings`                   |
| remark-smartypants                        | 5.7M             | `plugin/typography`                 |
| remark-emoji, remark-gemoji               | 3.0M, 0.2M       | `@sdxc/emoji`                       |
| remark-github-blockquote-alert            | 1.4M             | Built in                            |
| reading-time, remark-reading-time         | 1.2M, 0.4M       | `toPlainText` with `@sdxc/strings`  |
| remark-html, strip-markdown, rehype-react | 0.8M, 0.5M, 0.7M | `toHTML`, `toPlainText`, `toRemix`  |
| remark-lint and its presets               | 0.4M             | `plugin/lint`                       |
| rehype-mermaid, remark-mermaidjs          | 0.4M             | `@sdxc/diagram`                     |
| remark-heading-id                         | 46K              | `{% #id %}` annotations             |
