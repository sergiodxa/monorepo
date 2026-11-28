# ADR-208: `@sdxc/ui/blog`, and Reading Components Move to the Root

## Status

**Accepted** - 2026-11-28.

## Background

Four blog demos on sdxc.dev (a logbook, an editorial index, a digital garden and a classic
two-column blog) were built from `@sdxc/ui` with no blog kit. Each drew the same parts in its
own file: a post row that takes a different shape per kind of post, a byline, tag links, a
host chip on link posts, a series box, a year-grouped archive, a tag cloud, sidebar widgets,
a masthead, an author card, a newsletter form and an article page with an outline rail. About
10,500 lines of view code repeated those parts four times.

All four article pages also used `TableOfContents`, `AnchorHeading`, `CodeBlock` and `Callout`
from `@sdxc/ui/docs`. ADR-186 lets a namespace build on the root only, so a blog kit could
not import them where they were.

## Decision

1. **`@sdxc/ui/blog` is a new namespace** (`packages/ui/src/blog/`, a barrel plus per-module
   subpaths): `PostEntry` (compound, `layout` `stack` | `margin` | `row`, `featured`),
   `PostStream`, `PostByline`, `TagList`, `LinkHost`, `SeriesNav`, `ArchiveList`, `TagCloud`,
   `Widget`, `BlogMasthead`, `AuthorCard`, `NewsletterForm` and `ArticleLayout`.
2. **The components take plain values.** Posts, kinds of post, Markdown and feeds stay in
   the app; a post body is `children`, dates are ISO day strings rendered as `<time>`.
3. **`TableOfContents`, `AnchorHeading`, `CodeBlock`, `Callout` and `CopyButton` move to the
   root**, with the `tocSpy` and `copyFeedback` mixins and the `revealInScroller` util,
   because two namespaces now need them. Their islands load as `@sdxc/ui/table-of-contents`
   and `@sdxc/ui/copy-button`. There are no aliases at the old paths.
4. **Two general components join the root**: `FilterLinks` (filter links with counts) and
   `Pager` (previous/next links), since neither is specific to blogs.

## Consequences

- Imports of the five moved components and two mixins from `@sdxc/ui/docs` change to
  `@sdxc/ui`, and a browser entry mapping `@sdxc/ui/docs/table-of-contents` or
  `@sdxc/ui/docs/copy-button` renames the key; the breaking release lists each step.
- The four blog demos draw their parts from the kit and keep only their art direction.
- Glossary-term previews (a hover card on a term in running text) and backlinks are left out
  until the platform's `interestfor` is supported widely enough, and a list of `PostEntry`
  covers backlinks today.
