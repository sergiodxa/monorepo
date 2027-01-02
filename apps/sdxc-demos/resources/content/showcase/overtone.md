---
title: Overtone
headline: A personal blog laid out like a desktop app, with a sidebar of sections, a list of posts and the open post beside it, every pane scrolling on its own
summary: An invented audio developer's blog about sound in the browser, drawn as a three-pane app shell from @sdxc/ui that still works one page per address on a phone.
tagline: A blog that works like an app
accent: "oklch(0.52 0.2 290)"
cover: feed
shots:
  - id: feed
    page: ""
    alt: The Overtone front page as an app, a grey sidebar of sections with counts, a list of every post with its kind above each title, and a welcome pane with a level-meter strip, the featured essay and recent activity.
  - id: post
    page: "articles/the-audio-thread-has-no-patience"
    alt: The essay The audio thread has no patience open in the detail pane, selected as a violet pill in the Writing list, with 1 of 4 and arrows in its title bar.
  - id: sidebar
    page: "?type=notes"
    highlight: "[data-slot=overtone-sidebar]"
    alt: The sidebar, the blog's mark and name over All and five sections with their counts, Notes selected as a solid violet pill, then Browse and the author's own links.
  - id: list
    page: "tutorials/drum-machine-samples"
    highlight: "[data-slot=overtone-list]"
    alt: The Guides list column under its title bar, four dense rows of title, two-line lead and date, the second part of the drum machine series selected.
  - id: series
    page: "tutorials/drum-machine-samples"
    highlight: "[data-slot=series-nav]"
    alt: The series box on part two of Build a drum machine, its three parts numbered with the current one marked.
  - id: archive
    page: "archive"
    highlight: "[data-slot=archive-list]"
    alt: The archive filling the detail pane with the list folded away, one line per post with its day, its kind in small capitals and its title.
  - id: not-found
    page: "articles/render-quantum"
    alt: The 404 for a mistyped address, its path in monospace, a search box filled with render quantum and the glossary entry it most likely meant.
  - id: phone
    page: ""
    viewport: phone
    alt: Overtone on a phone, the list of every post alone on screen under its title bar, with a sheet button and the sections as a scrolling row of filters.
  - id: phone-post
    page: "notes/anchor-your-ramps"
    viewport: phone
    alt: A note open on a phone, its title bar holding a back link to Notes and 2 of 4 with arrows, the note's text set for reading beneath.
---

Overtone is an invented personal blog: Noor Halvorsen, an audio developer in Bergen, writing about sound in the browser, from the Web Audio API and AudioWorklet to latency and the maths under a level meter. Neither she nor the blog exists. The demo is built from [@sdxc/ui](/pkg/ui) with [@sdxc/u](/pkg/u), [@sdxc/markdown](/pkg/markdown) and [@sdxc/rss](/pkg/rss), and it asks what a blog becomes when it is laid out like the apps its readers work in all day: a sidebar of sections, a list of posts, and the post itself open beside the list, so moving from one post to the next never loses your place.

## The brief

Most blogs are documents. A reader opens the home page, picks a post, reads it, and presses Back to find the next one, scrolling down the home page again to where they were. That works for a blog read once a month. It works less well for a blog with five kinds of post and a reader who wants to go through every note, or every part of a series, in a row.

Desktop apps solved that years ago. A mail client, a notes app or a feed reader keeps the list on screen while you read, marks the item you are on, and lets you step to the next one without leaving. Overtone borrows that shape for a personal blog, and keeps everything a blog owes its readers: every post has its own address, every page renders on the server and works with script off, and a phone gets a layout of its own rather than three squeezed columns.

The constraints were the same as every demo blog's. The root is one mixed feed of every kind in date order, here the "All" section of the sidebar. A kind is a filter on that feed through `?type=`, which is how selecting a section works, and a kind's bare address redirects to it. Eighteen Markdown posts across five kinds, labelled as the app's sections (Writing, Guides, Notes, Bookmarks and Glossary), give every row and page shape something to draw.

## One shell, three panes

The whole blog is one [SplitView](/pkg/ui/components/split-view) from the app kit, filling the viewport. The sidebar, the list and the detail pane are its three panes, and each scrolls on its own, so the list stays where you left it while a long essay scrolls beside it. The view's layout comes from the address alone: a feed or a section shows the list beside an overview, a post shows its section's list with the post selected, and the archive, topics, search, about page, sign-up and 404 fold the list away and give the detail pane the width.

![The essay The audio thread has no patience open in the detail pane, selected as a violet pill in the Writing list, with 1 of 4 and arrows in its title bar](/showcase/overtone/post.webp "A post is the same shell with its section's list beside it and its own row selected.")

The sidebar is quiet on purpose: a few percent darker than the page, 13px rows with 16px icons, counts at the end of each section. It reads its rows from the root [Sidebar](/pkg/ui/components/sidebar)'s group, label and menu parts. All and the five sections come first, then a Browse group for the archive, topics and search, then a group named after the author with the about page, the newsletter, the RSS feed and her profiles elsewhere, each of those marked with an arrow out.

![The sidebar, the blog's mark and name over All and five sections with their counts, Notes selected as a solid violet pill, then Browse and the author's own links](/showcase/overtone/sidebar.webp "The current section is a solid pill in the brand, the one loud thing in the chrome.")

The selected row, in the sidebar and in the list, is a solid pill in the blog's signal violet with its text on the pill's own colour. Everything else in the chrome is graphite, so the eye finds where it is at once. Dark mode is drawn from the same two scales and keeps the same hierarchy.

## A list you can step through

The list column has its own title bar, sticky, translucent and blurred, naming the section and how many posts it holds, with search and the feed at its end. Each post is a whole-row link drawn with the blog kit's [PostEntry](/pkg/ui/components/post-entry): its kind with an icon when the list mixes kinds, the title, a lead clamped to two lines, and a meta line with the date, the reading time for an essay, the part for a guide in a series, and the host for a bookmark.

![The Guides list column under its title bar, four dense rows of title, two-line lead and date, the second part of the drum machine series selected](/showcase/overtone/list.webp "Rows are dense enough to scan a section at a glance, and the open post is marked.")

Every row carries the split view's item marker, so once script loads, `j` and `k` step through the list and open the next post, and following a link from the sheet closes it. The detail pane is a Remix frame named after it: opening a post the visible list holds, from a row, the arrows, `j` and `k` or a link in the prose, reloads only that frame while the address bar moves to the post, so the sidebar and the list stay mounted with their scroll, their width and the selection, which a small island moves to the new row. A direct load of the same address renders the whole shell on the server, with the pane inlined. Without script every row is still a link and every key-free path works. The detail pane's title bar repeats the idea for a reader on a trackpad: "2 of 4" and an up and a down arrow step to the newer and older post of the same section, the way a mail app steps through messages.

The detail pane never sits empty. Beside "All" it holds a welcome: a strip of level bars as the blog's signature, who writes it, the featured essay on a tinted surface, what was published lately as a [Timeline](/pkg/ui/components/timeline), and an [AuthorCard](/pkg/ui/components/author-card) with the newsletter form. Beside a section it holds that section's overview: what it collects, its newest post, its series in order and its topics.

## Reading in a pane

A post opens in the detail pane through the blog kit's [ArticleLayout](/pkg/ui/components/article-layout), with the prose set at 17px in the system face through [Typeset](/pkg/ui/components/typeset), code in [CodeBlock](/pkg/ui/components/code-block) and asides as [Callout](/pkg/ui/components/callout). A pane is narrower than a page, so the outline folds into the layout's sticky Contents bar instead of a rail, and the bar sits just under the pane's own title bar, which the layout's `stickyTop` accounts for.

![The series box on part two of Build a drum machine, its three parts numbered with the current one marked](/showcase/overtone/series.webp "A guide in a series lists every part above its body, the current one marked.")

The title bar does one more thing where the browser supports scroll-driven animations: its title fades in as the post's own heading scrolls under it, the way a large title collapses into a native app's navigation bar, and its hairline fades in with the first rows of scroll. It is all CSS on a `scroll()` timeline of the pane, and where timelines are missing, or the reader prefers reduced motion, the bar simply shows its title from the start.

Each kind gets the page it needs. An essay has a byline with its reading time, an author card and the newsletter at its end. A note is its title and its text. A bookmark leads with a button to the page it saves and the host as a [LinkHost](/pkg/ui/components/link-host) chip. A glossary term sets its definition as the lead. Every post ends on the older and newer posts across the whole blog through [Pager](/pkg/ui/components/pager), with captions naming their kinds, and related posts drawn as the list's own rows.

## Pages that need the whole width

The archive, topics, search and the rest fold the list column away. The archive is the kit's [ArchiveList](/pkg/ui/components/archive-list), one dense line per post with its day, its kind and its title, narrowed by the same section filter as the feed. Topics weigh every tag in a [TagCloud](/pkg/ui/components/tag-cloud) above a list of what each covers, and a topic's own page brings the list back with that topic's posts.

![The archive filling the detail pane with the list folded away, one line per post with its day, its kind in small capitals and its title](/showcase/overtone/archive.webp "With the list folded away, the archive takes the pane's full width.")

Search is a plain GET form, so a result page is an address a reader can share, and its results are the list's own rows narrowed by section with counts taken from the matches. A mistyped address answers 404 inside the shell, shows the path, fills the search box with the words in it and offers what those words match.

![The 404 for a mistyped address, its path in monospace, a search box filled with render quantum and the glossary entry it most likely meant](/showcase/overtone/not-found.webp "A wrong link to articles/render-quantum offers the glossary entry it meant.")

## A phone is its own layout

Below 64rem the sidebar becomes a sheet, the split view's own sidebar pane opened as a popover by a button in the title bar, with light dismiss and no script needed to open it. Below 48rem each address shows one pane: the list on the feed and a section, the post on a post, with a back link to its section in the title bar. A row of [FilterLinks](/pkg/ui/components/filter-links) under the list's title bar carries the sections on a phone, scrolling sideways, so changing section is one tap rather than two.

![Overtone on a phone, the list of every post alone on screen under its title bar, with a sheet button and the sections as a scrolling row of filters](/showcase/overtone/phone.webp "On a phone the list is the page, and the sections scroll sideways above it.")

![A note open on a phone, its title bar holding a back link to Notes and 2 of 4 with arrows, the note's text set for reading beneath](/showcase/overtone/phone-post.webp "A post on a phone keeps its way back and its way forward in the title bar.")

The theme is one wrapper's tokens: a violet brand scale at hue 290, graphite neutrals leaning faintly toward it, the platform's own interface face for chrome and prose alike, and small radii. The newsletter form posts and redirects to its confirmation, so an address never lands in a URL, and the RSS feed at `rss.xml` is built by `@sdxc/rss` from the same posts the panes read.

## Takes after

- [Brian Lovin's site, 2021–2025](https://brianlovin.com) — the personal site that showed a blog could work like an app, with a grey sidebar, a list column and a detail pane; Overtone takes the pattern and draws it from the app kit's split view.
- [Apple Mail](https://www.apple.com/macos/) — three panes, a selected row in a solid accent, and arrows in the toolbar to step through messages; Overtone's "2 of 4" and its arrows come from there.
- [Reeder](https://reederapp.com) — a feed reader whose sidebar, list and article each scroll on their own; Overtone keeps that independence and adds an overview so no pane is ever blank.
- [Linear](https://linear.app) — dense rows, quiet chrome and `j`/`k` through a list; Overtone's rows and keyboard layer follow the same restraint.
