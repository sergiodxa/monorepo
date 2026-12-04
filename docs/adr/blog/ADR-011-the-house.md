# ADR-011: The House — Rooms, Collection Topics and External Snapshots

## Status

**Accepted** - 2026-11-30

## Background

`sergiodxa.com` grew as a technical blog: the home page is a chronological list of
publications, the navigation is one pill per post kind, and every collection is a topic (a
saved search). The site should become a personal website — a digital home with an analog
soul — where the technical blog is one well-developed room among several: writing, the things
the author builds and learns, the stories he writes and reads, what he watches, listens to and
plays, and personal notes.

The existing architecture already carries most of this: one `posts` table discriminated by
`type` with attributes in `post_meta` (EAV), a kind registry (`app/models/kinds.ts`) every
listing, feed and federation path reads, topics whose `query` selects posts through the FTS
projection in `post_search`, and a precedent for keeping third-party data as a replaceable KV
snapshot (the sponsor roster in `CACHE`, refreshed by a cron job). The decision is how to add
the house on top of that with the smallest change to stored data and none to public URLs.

## Decision

The house is a presentation of four independent concepts:

| Concept     | Is                                     | Stored in                            |
| ----------- | -------------------------------------- | ------------------------------------ |
| Posts       | What the author publishes              | `posts` + `post_meta` (unchanged)    |
| Topics      | Collections the author organizes       | `topics` + new `type` + `topic_meta` |
| Integration | Activity the author performs elsewhere | `CACHE` KV snapshots, never D1       |
| Rooms       | Ways to present and explore the rest   | Application code (`config/rooms.ts`) |

### 1. Rooms are code

`config/rooms.ts` declares every room: slug, name, purpose line, theme, the post kinds and
topic types it shows by default, and the integrations it reads. There is no rooms table.

| Room           | Path              | By default shows                                                |
| -------------- | ----------------- | --------------------------------------------------------------- |
| Foyer          | `/`               | A curated glimpse of every room, then "Around the house lately" |
| Study          | `/study`          | Articles, tutorials, glossary, bookmarks, series topics         |
| Workshop       | `/workshop`       | Releases, project topics, the author's apps (`/apps`)           |
| Schoolroom     | `/schoolroom`     | TILs, notebook topics                                           |
| Library        | `/library`        | Chapters, story topics, manga from AniList                      |
| Screening Room | `/screening-room` | Posts referencing AniList anime, the AniList anime snapshots    |
| Music Room     | `/music-room`     | Posts referencing Apple Music, the Apple Music snapshots        |
| Game Room      | `/game-room`      | Posts filed there with `room`                                   |
| Living Room    | `/living-room`    | Notes with no external reference, posts filed there with `room` |
| Attic          | `/attic`          | Posts filed there with `room`, archived project topics          |

Membership is derived, never migrated: a post's **primary room** is its `room` meta when set,
else the default of its kind and references (a note referencing AniList belongs to the
Screening Room, any other note to the Living Room). A post also appears in the room of every
collection topic it belongs to, so an article in the `sdxc` project shows in the Study and the
Workshop while keeping its one canonical URL.

A room with no real content and no configured integration answers 404 and is left out of the
navigation; nothing is filled in with examples. The Garden is not declared.

### 2. Topics gain a type and `topic_meta`

Migration `0015` adds `topics.type TEXT NOT NULL DEFAULT 'topic'` and a `topic_meta` table
shaped exactly like `post_meta` (cascade on delete, `(topic_id, key)` and `(key, value)`
indexes). Every existing topic reads as `topic` with no data rewritten. The `Topics` model
gains `inheritance: "type"` and `metaTable`, and each specialized topic is an `extend()`:

| Type       | Renders as        | Metadata                                                        |
| ---------- | ----------------- | --------------------------------------------------------------- |
| `topic`    | The topic page    | —                                                               |
| `notebook` | A school folder   | `color`, `subject`, `sections` (one per line)                   |
| `story`    | A book            | `cover`, `synopsis`, `genres`, `fandom`, `status`, `authorship` |
| `project`  | A blueprint       | `logo`, `repository`, `website`, `status`, `kind`               |
| `series`   | A folder of parts | — (reading order is the query's `order:asc`)                    |

Title and description stay in their columns. Topic URLs do not change: the type picks the
renderer at `/topics/:slug`.

### 3. Membership is a search filter

A topic still selects its posts with `topics.query`. The query language gains one filter,
`topic:<topic id>`, which matches posts whose search projection names that topic. A post names
its topics in a `topics` meta field (a JSON array of topic ids, stored like tutorial tags), and a chapter names its story in
`story_id`; the projection writes both into `post_search.tags` as `@<id>` entries, which the
visible tags leave out. Membership therefore uses stable ids, keeps `post_search` and its FTS
schema unchanged, and is rebuilt on every post write like the rest of the projection. Existing
posts belong to nothing until edited, which needs no migration.

A specialized topic's query is `topic:<its own id>` plus whatever narrows it (`kind:chapter`
for a story), which keeps `topics.query` unique; `collectionValues()` picks the id before the
row is written so the query can name it. The author can still edit the query, so a notebook
can also gather every `tag:japanese` TIL.

### 4. One new post kind: `chapter`

A chapter differs in validation (it needs a story and a chapter number), in ordering (narrative
order, independent of publication date) and in rendering (previous/next within the story), so
it is a registry kind: stored type `chapter`, topic `chapters` (seeded by migration, like every
kind's listing), permalink `/chapters/:slug`, federated as an `Article`. Its meta is `title`,
`slug`, `content`, `story_id`, `chapter_number` (text, parsed as a number before sorting) and
`spoilers`. `posts.type` is an unconstrained `VARCHAR` in SQL, so the kind is a TypeScript
change only. The model validates that the story exists and is a story topic and that no live
chapter of the story holds the same number; EAV gives neither guarantee.

No other kind is added. A learning note is an article or TIL in a notebook; a review is an
article with an external reference; a note about an episode is a note with an external
reference.

### 5. External references live on the post

Notes and articles gain optional meta: `external_provider` (`anilist` | `apple-music`),
`external_type` (`anime`, `manga`, `song`, `album`, `playlist`), `external_id`,
`external_activity_id`, `external_episode`, and the context that keeps the post meaningful if
the provider disappears: `external_title`, `external_url`, `external_image`. `spoilers` marks
content that hides behind a disclosure. Imported activity never becomes a post.

### 6. Integrations are KV snapshots

Each provider has a module under `app/services/integrations/` that fetches, validates with
`remix/data-schema`, normalizes, and writes `{ version, syncedAt, data }` to `CACHE` under
`integrations:<provider>:<snapshot>`, without an expiration. A failed fetch or validation
leaves the previous snapshot in place and logs the failure. `integrations.sync` runs on the
existing daily `0 14 * * *` trigger (the account's cron count stays the same), and the CMS can
queue it by hand. A page reading a missing snapshot omits the widget.

- **AniList**: public GraphQL queries for the user name in the `ANILIST_USER` var (empty turns it
  off), two requests per sync under the current 30-per-minute limit, adult entries left out — anime and manga lists by
  status, favourites, and list activity. An activity keeps AniList's `createdAt` (when it was
  registered) and its progress text as given ("3 - 5"); no per-episode time is invented.
- **Apple Music**: a developer token signed from `APPLE_MUSIC_*` secrets, and a Music User
  Token the author grants once through MusicKit JS on a CMS page, kept in `AUTH` KV and never
  in a snapshot. Only playlists the author marks public are synced. Recently played items carry
  no timestamps, so they form a "Recently played" shelf and never enter the dated activity list.
  A library playlist has a public link only through its catalog twin, so an unshared playlist
  shows without one. `APPLE_MUSIC_TEAM_ID`, `APPLE_MUSIC_KEY_ID` and `APPLE_MUSIC_PRIVATE_KEY`
  are optional secrets; without them the sync does nothing.

AniList's terms forbid using the API as a backup or storage service; the snapshots hold only
the author's own recent lists and activity that pages show, replaced on every sync.

### 7. The Foyer and the activity list

`/` keeps its ActivityPub negotiation, cache policy and `h-feed`. Its top becomes the house:
an introduction and one preview per room, each drawn in the room's own material and showing
real content. The chronological list stays below as "Around the house lately", built from an
application-level union of D1 posts and dated external activity. Feeds (RSS, Atom, JSON Feed),
ActivityPub and Webmentions keep publishing posts only.

### 8. Shared identity, room themes

The global palette (black, emerald, cool silver) stays the house identity. A room re-themes
the semantic tones by overriding the raw `--ui-color-*` scales under `[data-room="…"]` in
`resources/css/rooms.css`, and declares its materials (paper, walnut, blueprint grid, velvet)
there as `--room-*` properties, so components keep styling through `@sdxc/u` tones. Immersion
falls as content nears: room pages are the most expressive, listings use object metaphors,
and reading pages keep the reading column with only the room's accent. Motion is hover/focus
only and disappears under `prefers-reduced-motion`.

### 9. Learning notes annotate through registered tags

`@sdxc/markdown` has no highlight or directive syntax, but it parses registered tags
(`<name attr="v">…</name>`, attributes checked by a schema) and `toRemix` maps each tag name to
a component. TILs and notes parse with a fixed set of annotation tags (`app/services/annotations.ts`)
— `<mark color>`, `<circle>`, `<underline color>`, `<correction was>`, `<margin>`,
`<sticky color>`, `<flashcard front>` — rendered as handwritten details over readable body type
(`resources/components/annotations.tsx`). Articles and tutorials keep parsing exactly as before, so
no existing body changes how it renders, and a body whose annotations fail to validate falls back
to a plain parse instead of failing the page.

### 10. The hallway and the evening rooms

The main navigation is the hallway: the Foyer and the rooms the author's own posts keep
furnished (Study, Workshop, Schoolroom, Living Room); every other open room is reached from the
Foyer's doors. Each kind's listing (`/articles`, `/til`, …) stays linked from the footer and
lights up its room in the hallway. Room pages, collection pages and the Foyer render in their
room's evening palette (dark); reading pages keep the reader's own scheme and the house palette.

### 11. URLs do not move

Every existing URL, feed, canonical, ActivityPub id and Webmention target stays. Rooms are
new paths; a post keeps one canonical URL whichever rooms show it. `/p/:id` is not introduced.

## Consequences

- The schema change is one column, one table and two indexes, all additive; the migration
  replays on an empty database and existing rows read unchanged.
- Topic search stays post-only; topics are found by browsing rooms and `/topics`.
- A post's membership in several collections is one meta field, so the CMS edits it as a
  list of topics, and the projection is the single place queries read it from.
- Room-specific components stay in the app until a second user appears. Candidates for
  `@sdxc/ui`: paper sheet, school folder, blueprint surface, media case (VHS/DVD/jewel case),
  cassette, cartridge, index card, sticky note.
- Rooms that are not populated yet (Game Room, Attic) exist in code and appear the day real
  content lands, with no deploy.
