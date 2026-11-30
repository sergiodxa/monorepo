# ADR-210: `@sdxc/ui/reading` and `@sdxc/ui/personal`

## Status

**Accepted** - 2026-11-29.

## Background

Three personal-site demos on sdxc.dev (a house, an author's library and a cabinet of
curiosities) were built from `@sdxc/ui` and each drew the parts it lacked in its own folder:
a serial's contents in two orders, reading settings, book covers and shelves, a pinned
scrapbook wall, a specimen tray, a contact sheet, a guestbook, a now page, a change log and
more. Several were drawn twice or three times under different names. None fits `/blog`,
which is about posts in a stream, or the root, which holds components any page uses.

## Decision

1. **`@sdxc/ui/reading`** (`packages/ui/src/reading/`) holds long-form and serial reading:
   `SerialContents`, `ProgressTrack`, `ReadingProgress`, `ReaderSettings`, `BookCover`,
   `Bookshelf`, `BookProse` and `MarginEntry`. It serves a book app as much as a personal site.
2. **`@sdxc/ui/personal`** (`packages/ui/src/personal/`) holds a personal site's collections
   and pages: `Wall` with `Pinned` and `Tape`, `SpecimenTray` with `Ruler`, `ContactSheet`,
   `FilmStrip`, `CatalogueCard`, `RecipeCard`, `Guestbook`, `NowPage`, `ChangeLog` and
   `CrossRefs`.
3. **Pieces another kit already owns join that kit**: `SpecimenLabel`, `SegmentedMeter` and
   `Breadcrumbs`' current item at the root; `SiteHeader.Tabs` in `/landing`; `RecordShelf`,
   `SleeveStack`, `TrackList.Note` and `TrackList.Side` in `/audio`; `PlottingChart` and
   `RouteMap` in `/map`; `TimecodeStrip` in `/video`; `GrowthStage`, `Backlinks` and
   `LinkGraph` in `/blog`. `@sdxc/markdown/remix` gains an unstyled option, so the element
   wrapping rendered Markdown sets its headings and rules.
4. **A demo's own art stays in the demo.** The house drawing and its rooms, a site's cabinet
   front and its grouped lists are one site's identity, not components, and are not upstreamed.

## Consequences

- Each new component is composable (a root sharing data with its parts through context,
  lists as `items` with a render function) and restyles through `--ui-<component>-*`
  properties, so the three demos keep their art direction while drawing from the kit.
- Both namespaces build on the root only, which `packages/ui/src/namespaces.test.ts` holds.
