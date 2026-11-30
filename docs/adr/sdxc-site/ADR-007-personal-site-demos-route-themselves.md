# ADR-007: Personal-Site Demos Route Their Own Pages

## Status

**Implemented** - 2026-11-29

## Background

The showcase's demo kinds each share one renderer that decides what a page is: a docs site has
pages, search and a feedback vote; a blog has one mixed feed, posts, an archive, topics and
search, drawn from a fixed set of views (`DemoBlogView`). That fits a kind whose sites differ in
design but agree on their content model.

A personal website does not agree on one. Its rooms or collections each keep their own model: a
serial's chapters in narrative order, photo albums, a record shelf, recipes, notes by maturity,
projects by status, an about page that is edited rather than republished. A fixed view union
would either grow a view for every room any site invents or force the rooms back into posts,
which is exactly the blog shape these demos exist to step away from.

## Decision

- Personal sites are a fifth demo kind, `personal` ("Personal site"), with folders under
  `resources/views/demo-personal/<slug>/` and `?kind=personal` on the showcase.
- A site's record (`DemoPersonalSite`) routes itself: `render(context)` receives the page path,
  its segments, the query and the request, and returns the page with its title, or `null` for
  the site's own 404. `submit(submission)` takes any form posted under the site and names the
  address to redirect to, so guestbooks and reading preferences stay plain POST forms.
- `pages()` lists every page path the site has, and one crawl test opens each and follows every
  link under the site, which replaces the per-view assertions a fixed view union allowed.
- The controller keeps what every demo shares: the document, `noindex`, the stream cache keyed
  by query and by the cookies the site names.

## Consequences

- Each site can give every room its own layout and URL scheme with no change to shared code.
- The shared controller cannot check a site's content model; a site's own tests and the crawl
  test carry that.
- Components a personal site builds locally (a chapter reader, a shelf, an album) are candidates
  for `@sdxc/ui`, proposed before they move.
