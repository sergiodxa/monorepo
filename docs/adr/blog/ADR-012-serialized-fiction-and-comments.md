# ADR-012: Serialized Fiction and Reader Comments

## Status

**Proposed** - 2026-12-14

## Background

The author publishes a long fanfic on Wattpad and wants it to have its canonical home on the
blog, with a reading experience good enough that readers choose the blog over Wattpad. Readers
must be able to comment on a chapter and on a single paragraph. Comments are useful on every
blog post too, so they are a blog-wide feature, and opening them to the public needs real
moderation.

## Context

### The manuscript

The work in progress is one Markdown file:

| Measure           | Value                                                                         |
| ----------------- | ----------------------------------------------------------------------------- |
| Chapters          | 88 so far, and still being written                                            |
| Words             | ~451,000 (~5,100 per chapter)                                                 |
| Paragraphs        | ~79,000 (~900 per chapter); most are one line of dialogue                     |
| Structure         | `# Chapter N - <Year>: <Title>`; the year is a part (First Year … Fifth Year) |
| Inline formatting | Italics, curly quotes, `---` scene breaks; no links, images or author's notes |

That shapes the design: the work is far too long for one page or one EPUB download on demand,
the parts matter for navigation, and paragraph comments must stay out of the way on a page
where nearly every line is its own paragraph.

### The blog today

- Posts live in D1 as `posts` plus key/value `post_meta`, typed by kind (articles, notes,
  TILs, tutorials, glossary, bookmarks, releases). The CMS edits bodies in `@sdxc/wysiwyg`
  and stores Markdown ([ADR-011](./ADR-011-cms-body-in-the-wysiwyg-editor.md)).
- Sign-in goes through the central OpenID Connect provider
  ([ADR-002](./ADR-002-centralized-auth.md)); `users` already distinguishes `admin` from
  `guest`, and abilities live in `app/policies/abilities.ts`.
- The provider, `apps/r3-auth`, lets anyone sign in with an emailed code, a passkey, a password or
  GitHub ([ADR-235](../ADR-235-grow-r3-auth-with-passkeys-and-email-codes.md)). A first sign-in
  already creates a `guest` row in `users`.
- The CMS asks for a second step, and `POST /.well-known/security-events` already forgets a person
  whose account was deleted. Both were built while the author was the only person signing in.
- Atom/RSS/JSON feeds, WebSub pings, EPUB export, full-text search, social cards, a job queue,
  R2 and KV are all in place.
- The app already depends on `@sdxc/spam`, `@sdxc/honeypot`, `@sdxc/rate-limit` and
  `@sdxc/mail`; `@sdxc/captcha`, `@sdxc/web-push` and `@sdxc/diff` are available.

## Decision

### 1. Stories, parts and chapters get their own tables

Fiction is not a post kind: a story has ordered children, its own metadata and its own reading
pages, which `post_meta` cannot express without ordering hacks.

```text
stories   id, slug, title, summary, fandom, rating (general|teen|mature|explicit),
          warnings (JSON), characters (JSON), relationships (JSON), tags (JSON),
          status (ongoing|complete|hiatus), cover_id (nullable), language, external_url,
          comments (open|members|closed), published_at, created_at, updated_at

parts     id, story_id, position, title                 -- "First Year", "Second Year", …

chapters  id, story_id, part_id, number, slug, title, summary,
          note_before, note_after, image_id (nullable), word_count,
          status (draft|scheduled|published),
          published_at, created_at, updated_at          -- unique (story_id, number)

blocks    id, chapter_id, position,
          kind (paragraph|break|thought|letter|note|article|sign|heading|quote|…),
          voice_id (nullable), markdown, text_hash      -- unique (chapter_id, position)

voices    id, story_id, name, color_light, color_dark, hand (nullable), position
                                                        -- unique (story_id, color_light) and (story_id, color_dark)

cast      id, story_id, voice_id, chapter_id, text      -- what a reader learns, and where

images    id, story_id, key, width, height, alt, credit (nullable), created_at
```

Ids are UUIDv7 from `@sdxc/uuid/v7`; a block's public id is a short base-36 form of it, used as
the paragraph's `id` attribute (`#p-3k9x2`). A chapter's body is its blocks in order, so the
reading page, EPUB, feeds and search read the same rows.

### 2. Paragraph ids survive editing

Paragraph comments and reading progress point at a block id, so an edit must keep the id of
every paragraph it does not replace:

1. On save, the server splits the new body into top-level blocks.
2. `@sdxc/diff` aligns the old blocks with the new by `text_hash`; an equal block keeps its id.
3. Inside a replaced hunk, an old and new block pair keep the old id when their text is similar
   enough (a typo fix or a reworded sentence); the rest get new ids.
4. A deleted block's comments move to the chapter, keeping the quoted text they were left on.

Every comment stores a snapshot of the paragraph it was left on, so its context never changes
under it.

### 2b. Every paragraph knows what kind of text it is, and who it belongs to

In the manuscript, quotes are speech, italics are thoughts and written words, and `---` is a scene
change. Measured on the 88 chapters:

| Text                      | Count                                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| Paragraphs with speech    | 27,228, and 91% of them carry no "she said", so a long exchange is easy to lose                          |
| Paragraphs all in italics | 1,131: 503 alone (thoughts, plus single lines of letters and notes) and 628 in runs of 2 to 12 (letters) |
| Bold                      | 35, all signs, badges and headlines                                                                      |
| Scene breaks              | 866, up to 18 a chapter                                                                                  |

Italics alone cannot tell a thought from a line of a letter, and nothing names who speaks, so each block
stores its `kind` and, where it has one, its `voice`: the character speaking or writing. Thoughts are
always Dracaena's, so they need no voice.

- **Speech takes its speaker's color,** like fansubs: only the words inside the quotes, never the
  narration around them. Every speaking character has a color of their own across the whole story, one
  for light themes and one for dark, each above 4.5:1 contrast, and the CMS refuses a color another
  character already has. Roughly 40 characters speak, more than there are hues anyone can tell apart at
  that contrast, so the main cast gets the most distinct ones, and the CMS warns when two characters who
  speak in the same chapter (up to 11 do) have colors too close to tell apart.
- **Letters look like letters:** a letter becomes a sheet of paper in its writer's hand, and notes
  passed across a table become slips, the writer's on one side and the reader's on the other. Each
  correspondent has a handwriting font, self-hosted and openly licensed, chosen to stay easy to read
  over a long letter and set to one letter height: Dancing Script for Narcissa, Caveat for Harry,
  Merienda for Dracaena and IM Fell English italic for Lucius. A new correspondent gets one in the CMS.
- **Newspapers look like newspapers:** an article (Witch Weekly in chapter 62, the Daily Prophet) is
  set as newsprint, with the paper's name, a headline, the standfirst, the byline and two columns where
  the screen has room.
- **Thoughts** are set in italics, indented and quieter than the text.
- **Signs and headlines** standing alone (the bold lines) are set as a printed notice across the column.
- **Scene breaks** are an ornament taken from the cover. The bottom bar splits the chapter's progress into
  its scenes, says "Scene 4 of 10", and each segment jumps to its scene. Resuming returns to the scene
  start when the reader was near it.
- **Every one of these is a reader setting,** in the "Aa" menu: speakers as colors, names (in
  the margin on wide screens, as a small capitalized name before the line on phones), both, which is
  the default, or off; letters and notes in handwriting or book text; newspapers as newsprint or book text; and
  "Plain reading" turns them all off at once. Settings follow the reader's account like the others.
- **Copy for Wattpad** and the EPUB drop the colors and fall back to italics, so nothing is lost there.

**Marking them up** uses the Markdown parser's own syntax, so the manuscript stays valid Markdown and
renders without the blog. An annotation on the line above a paragraph names its speaker, and a
registered tag wraps anything longer than one paragraph:

```text
{% .pansy %}
“That sounds dreadful.”

<letter from="mummy">
*My darling,*

*All my love,*

*Mummy*
</letter>

<note from="harry">
*You said three an hour ago.*
</note>

<article paper="Witch Weekly">
**MALFOY HEIRESS CAPTURES THE BOY WHO LIVED!**

*Young Love or Family Ambition?*

*By Rita Skeeter, Special Correspondent*
</article>

{% .sign %}
**POTTER STINKS**
```

Unmarked italics stay thoughts, and unmarked quotes stay uncolored. Inside a tag the italics are dropped,
since the tag already says what the text is. In the CMS the markers are not text: the editor shows each
block's kind and speaker in the margin, and a key changes them for the selected lines. A character is
added once per story, with their colors and hand.

**The first pass is automatic.** Before the import, every paragraph with speech and every italic run is
tagged on a copy of the manuscript, with the uncertain ones listed for review, so the author corrects
rather than starts from nothing.

### 3. How the author writes

Chapters are written in the CMS, one at a time; the manuscript import loads a story in bulk.

- **The import:** `sdxc run stories import <file> --story <slug>` reads the Markdown manuscript, splits
  it on `# Chapter <number, in digits or words> - <Part>: <Title>`, creates the parts and adds every
  chapter as a draft. `--dry-run` lists what it found. Into a local story that already has chapters it
  syncs instead: a chapter whose number exists is updated in place, keeping its status and the ids of
  the paragraphs it keeps, a new number comes in as a draft, and chapters the file leaves out are left
  alone. `--remote` only fills a story with no chapters; production chapters are edited in the CMS.
- **Tagging:** the author turns a plain chapter into tagged Markdown on their own computer, with a
  local AI agent or by hand, following the format in the blog's README. The blog holds no AI key
  and calls no model.
- **Publishing the backlog:** the story page in the CMS publishes every draft up to a chapter picked from
  a list of the drafts, now or at a later time. That announces nothing: no push, email, WebSub ping or
  fediverse post for the old chapters. One chapter is published or scheduled from its own page.
- **CMS:** a Stories section beside the post kinds. "New chapter" offers the next number in the last
  chapter's part; a pasted first line like `# Chapter Eighty-Nine - Fifth Year: The Title` fills the
  number, part and title. A chapter's page edits its text as tagged Markdown in a plain text box, saved
  with the id rules above, beside its details, author's notes, status and date, and links to a preview
  that shows the page as readers will see it, drafts included. New speakers become characters awaiting
  review.
- **Scene breaks:** a line holding only `---` is always a scene break, in the import and in a paste.
  Markdown reads one directly under a paragraph as making that paragraph a heading, which happens once
  in the manuscript (chapter 65).

**Images.** A story has a cover, upright like a book's, and a chapter may open with one wide image.

- **The cover is required to publish.** A story can be drafted and imported without one, but none of
  its chapters can be published or scheduled until it has a cover, and a cover can be replaced but
  not removed. A chapter's image is always optional, and a chapter without one leaves no gap.
- **Adding them:** upload fields on the story and chapter pages of the CMS.
- **Files:** PNG, JPEG or WebP up to 10 MB, checked by content. A cover must be taller than wide and a
  chapter image wider than tall. `@sdxc/image` re-encodes each to WebP in several widths, which also
  drops its metadata, and the original is kept for ebooks and downloads. They live in a new `stories`
  R2 bucket beside the EPUBs, at addresses named after their content, so they cache forever.
- **Text:** the cover's alternative text starts as "Cover of <title>". A chapter image's is written by
  the author; left empty, the image counts as decoration. Both take an optional artist credit, shown
  under the image.

### 4. How readers read

Pages, under `/stories` (mapped before the generic `/:postType/:postSlug` route):

| Page                                                 | Content                                                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `/stories`                                           | Every story with cover, summary, rating, status, word count, last update                                      |
| `/stories/:story`                                    | Story page, laid out below                                                                                    |
| `/stories/:story/:number`                            | Short link that redirects to the chapter; short enough to type from an app that does not make links clickable |
| `/stories/:story/:number-:slug`                      | One chapter, opening with its image when it has one                                                           |
| `/stories/:story.epub`, `/stories/:story/:part.epub` | Downloads, built by a job when a chapter publishes and stored in R2                                           |
| `/stories/:story/feed.xml` (+ Atom, JSON)            | One entry per published chapter, pinged through WebSub                                                        |

The story page puts the book on one side and its contents on the other:

- **The cover stays in view** on the left while the chapters scroll, with one button under it: "Start
  reading" for a new reader, "Continue reading" and the chapter's name for one who has started. Follow,
  Ebook and Share are plain links below.
- **On the right,** the title, author and fandom; one line with the status, chapters, words and reading
  time; the opening of the summary with the rest one press away; tags as a quiet line of text; then
  the chapters. There are no tabs, so nothing is hidden behind one.
- **Chapters are grouped by part,** each a `<details>` with its number of chapters and reading time. A new
  reader finds the first part open, a returning one the part they are in. A row has the number, title and
  reading time, and the chapters of the last week their date.
- **Reading state is drawn in the list:** read chapters are dimmed, the current one says where the reader
  stopped, and chapters published since the last visit carry a dot and are counted above the list.
- **On a phone** the cover sits small beside the title, with the button across the full width below.
- **The page is the same for everyone when it leaves the server,** so it caches; the reading state is
  filled in by the browser. Drafts never appear here, only in the CMS.

The chapter page is the product, so it is built for long sessions on a phone:

- **Typography first.** One readable column, a serif text face, comfortable measure and
  leading, real scene breaks for `---`, dialogue spacing tuned for one-line paragraphs, and no
  ads, banners or pop-ups.
- **Reader settings** in a popover: text size, font (serif, sans, dyslexia-friendly), line
  spacing, width, and theme (light, sepia, dark, follow system). Applied before first paint so
  nothing flashes.
- **Resume where you stopped.** The page records the last paragraph in view; the story page
  and the chapter link offer to jump back to it.
- **Both follow a signed-in reader.** `reader_settings` (user_id, settings as JSON, updated_at) and
  `reading_progress` (user_id, story_id, chapter_id, block_id, updated_at; one row per story) keep
  them on the account. The browser keeps a copy in `localStorage` either way: it is what a cached
  page can read before first paint, and all an anonymous reader has. Signing in merges the two, and
  the newest of each wins. Progress is sent when the reader pauses or leaves, not on every scroll.
- **Navigation:** previous/next at the top and bottom, ← / → keys, a chapter list popover with
  the part headers, a thin progress bar for the chapter, and "N min left" for it.
- **Mature content:** a story rated mature or explicit shows its warnings on a one-time
  interstitial, federates behind a content warning, and its warnings show on the story page
  without spoiling anything.
- **Offline and fast:** chapters are cached at the edge; a service worker keeps the chapters a
  reader opened (and the next one) for reading on a train. Everything works without
  JavaScript except reader settings, progress and comment posting.
- **Follow a story,** three ways:
  - feeds (RSS, Atom, JSON) pinged through WebSub;
  - web push (`@sdxc/web-push`), a subscription per browser;
  - email: one click for a reader who is signed in. A `story_subscriptions` row links them to the
    story, and a job sends one email per new chapter with a one-click unsubscribe. Push and feeds
    need no account.
- **"Your stories"** on the story index, from the same progress: stories this reader started, with
  progress and how many chapters came out since their last visit.
- **Images never move the text.** Their size is known before they load, each screen gets a width
  that fits it, and the ebook carries the cover and every chapter image.
- **Sharing:** a social card per chapter, made with its image or else the story's cover, and a "copy link to paragraph" action that links to
  `#p-<id>` and highlights it on arrival.

### 4b. Pages that only a reader of this story gets

Both pages show only what the reader has reached, from their progress, so a newcomer is never spoiled:

- **Who's who:** every character met so far, with their color and what the story has said about them up
  to that chapter. The author writes each fact once in the CMS, tied to the chapter where the reader
  learns it (`cast`), and the page shows the facts up to the reader's chapter. A character's name in the
  margin of a speech line links here.
- **Dracaena's correspondence:** every letter and note the reader has read, in order, as the sheets they
  were on the chapter page, each linking back to its place. It comes from the blocks already marked as
  letters and notes, so it needs no writing of its own.

The pages are cached per chapter (`?through=<n>`), and the browser asks for the one matching its own
progress, so a cached page never holds anything past it.

### 5. Comments, everywhere, signed in through r3-auth

One `comments` table serves posts and chapters. Reading, kudos, push and feeds need no account;
commenting and following by email do.

```text
commenters  user_id (primary key, references users), email_key,
            trust (new|trusted|shadowbanned), approved_count, reply_emails (on|off), created_at

comments    id, subject_type (post|chapter), subject_id, block_id (nullable),
            parent_id (nullable), user_id (nullable), is_author, body, body_hash, quote (nullable),
            status (pending|published|hidden|spam|deleted), review_reason (nullable),
            spam_score, spam_signals (JSON), ip_hash, edited_at, created_at, updated_at
```

- **Signing in:** "Sign in to comment" posts straight to the blog's login action, with the chapter
  and paragraph as `next`, so the reader skips the blog's own login page and returns to the same
  line. A draft is kept in the browser for a day and is back in the form on return. Without
  JavaScript the reader signs in first and writes after.
- **Name, username and picture come from Auth.** The blog keeps the copy it already has in `users`
  and never edits it. The form shows "Commenting as Jane (@jane)" with a "Change your display name" link to the
  provider's `/portal?page=edit-profile`, which leads back to the chapter. A change shows on every
  earlier comment too. The copy is refreshed at sign-in and when the person opens the comment form.
- **Nobody's address shows in their name.** r3-auth names a new email account `user-7f3a9c` until the
  person picks a name. Accounts made before that may still be named after their address, so everyone
  confirms the name before their first comment. Display name and username are separate fields there,
  so the link says "Change your display name".
- **One identity per mailbox:** the provider treats `jane+a@` and `jane+b@` as two accounts.
  `email_key` is an HMAC of the address with provider aliases folded (Gmail dots, `+tags`), and a
  ban or a trust level applies to every account sharing one.
- **The author:** the "Author" badge appears only on comments by an `admin` user.
- **Where:** a comment section at the end of every chapter and post. On a chapter, any
  paragraph also takes a comment. A paragraph with comments shows a small count in the margin
  (beside the text on a phone); hovering, focusing or tapping a paragraph reveals a
  "Comment" button. The thread opens in a side panel on wide screens and a sheet on phones
  (the Popover API), so the reader never loses their place. Readers who want a clean page turn
  paragraph markers off in reader settings.
- **Shape:** one level of replies, plain text with `||spoiler||` marks, at most 1,000
  characters. The commenter can edit for 15 minutes (the author at any time) and delete any time; a deleted
  comment with replies keeps its place as `[deleted]`, whoever deleted it and whatever the reason.
- **Replies:** each reply to your comment emails you once, when readers can see it, so a held reply
  waits for its approval. A reply that opens with someone's `@username` goes to them; any other goes to
  whoever started the thread or, when they wrote it themselves, to whoever else replied last. The email has a one-click unsubscribe, and its signed link opens a page
  that turns reply emails off or back on without signing in. The author gets the new-comment email instead.
- **Held comments stay visible to whoever wrote them:** a comment waiting for review shows in its place to
  its own commenter, marked "Waiting for review", on every visit and device they sign in on. The author
  sees it in the moderation queue, and nobody else sees it or finds it in a count.
- **Spoilers by design:** comments belong to the chapter they were written on, so a reader
  sees only what readers at the same point said.

### 6. Moderation

Cheapest layers first:

1. **The form is not in the page.** The chapter shows a "Write a comment" button; pressing it
   fetches the form (with a freshly signed token) into the page and moves focus to it. Without
   JavaScript the button is a form `POST` that returns the chapter with the form open. A bot
   reading the HTML finds no form to fill; it has to run a browser and press the button.
2. **Bots out before anything is stored:** an account, `@sdxc/captcha` with invisible Turnstile on
   comments from commenters who are not trusted, `@sdxc/honeypot`, and the signed form token,
   which refuses a submission made less than 3 seconds after the form opened or a day later.
3. **Sign-in is the provider's to protect.** It already limits codes per address and per IP. Its
   Turnstile check on the email step must be on before comments open.
4. **Comment rate limits** stop bursts, never a day's reading: 3 a minute per commenter and 5 a
   minute per IP hash (IPv6 grouped by `/64`), counted by Cloudflare's rate limiter bindings
   through `@sdxc/rate-limit`. A reader who leaves one or two comments on every chapter they read
   may leave a hundred in a day. **Circuit breaker:** when more than 20 comments are pending, or
   the site receives more than 60 comments in 10 minutes, every new comment from a commenter
   who is not trusted is held. The CMS has a manual "hold everything" switch too.
5. **Always reviewed by the author:** a comment containing a link, an email address or a phone
   number waits for manual approval, whoever wrote it, trusted commenters included. The same
   text (`body_hash`) posted twice in 24 hours anywhere on the site is refused as a duplicate.
6. **Blocked terms:** a list in the CMS, each term marked `hold` or `reject`, matched on
   normalized text (case, accents, zero-width characters, look-alike letters and digits,
   repeated letters), so `f.r.e.e` and `frrreee` still match. Auth names go through the same
   list. The matcher becomes a package (below).
7. **Scoring:** every comment goes through `@sdxc/spam`: `spam` refuses it, `unsure` holds it,
   and only `ham` moves on to trust.
8. **Trust:** a new commenter's first three comments wait for approval; after three approved,
   their clean comments publish at once. One comment marked spam drops them back to `new`.
9. **Shadow bans:** a banned commenter keeps commenting and sees their comments as published, but
   nobody else sees them, so nobody replies to them either. The ban follows the account and its
   `email_key`, so a new browser, IP or address alias is the same commenter; a new mailbox starts
   as `new`, with its first comments held. A ban also holds every comment from the same IP hash for
   30 days. The `email_key` of a banned person is kept for a year after their account is deleted,
   so deleting it does not lift the ban, and the privacy page says so.
10. **Reports:** anyone can report a comment with a reason (spam, harassment, spoiler, other),
    one report per account or IP. Three reports hide it until reviewed.
11. **Per page:** each story, chapter and post has comments `open`, `trusted` (commenters
    already trusted) or `closed`; closing keeps existing comments visible and read-only.

The CMS gets a moderation queue (pending, reported, spam) with approve, hide, delete, mark as
spam (training the `@sdxc/spam` classifier), and shadow ban; each card shows the comment, its
context paragraph, why it was held, and that commenter's and that IP's other comments. Every
action is recorded in `moderation_actions` (who, what, when, why), and the author gets an
email when the queue has items waiting.

**Privacy:** the raw IP is never stored. `ip_hash` is an HMAC with a secret rotated monthly,
cleared from comments after 90 days. The blog has no privacy page of its own today, so one is
written: what is kept (email, name, comments, progress, settings, subscriptions), for how long, and how to delete it.

**New package, `@sdxc/blocked-terms`:** a matcher that takes a list of terms with an action
each and returns the matches in a text, folding Unicode confusables (the UTS #39 skeleton),
accents, zero-width and separator characters, leetspeak and repeated letters, with word
boundaries so a term does not match inside an innocent word. It also ships a check for
`@sdxc/spam`, so a blocked term can add to a spam score as well as hold a comment. Names,
comments and any other user text use it.

**Email delivery:** everything goes through `@sdxc/mail` and the blog's existing `send_email`
binding (`CloudflareTransport`): reply emails, chapter emails and moderation alerts. The provider
sends its own sign-in codes. Chapter emails are one message per subscriber from a job, batched, with
`List-Unsubscribe` one-click headers. A newsletter service (`@sdxc/newsletter` speaks
Buttondown and Kit) is the fallback if the subscriber list outgrows Cloudflare's sending limits
or needs campaign features.

### 7. Kudos

A reader gives a chapter kudos with one tap at the end of it, with no account and no captcha.

```text
story_kudos  chapter_id, voter_hash, ip_hash, amount, created_at   -- primary key (chapter_id, voter_hash)
```

- **One row per reader per chapter:** `voter_hash` is an HMAC, keyed per chapter, of the reader's
  identity: the account when signed in, else a signed, anonymous cookie set on the first kudos,
  so kudos rows from one reader cannot be linked across chapters. Tapping again takes it back. Both
  identities are looked up, so a reader who signs in later keeps the kudos they gave.
- **IP caps the stuffing:** 30 readers per IP per chapter and 300 per IP per day. Counting one
  reader per IP alone would lose readers behind a shared IP (a household, a school, a mobile
  carrier's shared addresses), while a cleared cookie still cannot add more than the cap.
- **No page token:** the button loads as the reader reaches the chapter's end, so a minimum time on
  the page would refuse a reader who taps right away. The caps and the cross-site check stand in.
- **A frame on a cached page:** the chapter page ships a working button without a count, the same
  for every reader, and an uncached lazy frame fills in the count and the reader's own heart.
  Without JavaScript, the button is a form `POST` that returns to the chapter.
- **A hold gives more:** a tap is one kudos, and pressing and holding adds one with every small heart
  that pops out, up to 10 per reader per chapter, stored as an `amount` on the reader's one row.
  The form sends the total reached, so a repeated send changes nothing. A hold never takes kudos
  back; a tap on a given button takes back all of them. The IP caps count readers.
- **Shown:** the count in the button, the story's total and each chapter's count on the story page,
  and both beside the reads in the CMS. The edge keeps the story page an hour at most, so its counts
  catch up without a purge per tap. Removing one IP's burst from the CMS waits until it happens.

### 7b. Comment likes

A heart on each published comment, one like per reader, with the reader identity and cookie of kudos.

```text
story_comment_likes  comment_id, voter_hash, ip_hash, created_at   -- primary key (comment_id, voter_hash)
```

- **Keyed per chapter:** `voter_hash` is keyed per chapter (or per story, for its own comments), so
  one read answers every like a reader gave in a thread.
- **The cached thread stays shared:** a like purges the thread's tag, so its counts are current, and
  the device notes which comments it liked to fill those hearts without another request. The
  reader's own thread takes both from the server.
- **Sent in place:** the heart posts on its own and reads JSON back instead of reloading the thread's
  frame, which would lose an open reply. Without JavaScript it is a form `POST`.

### 8. Wattpad and the fediverse

The blog becomes the canonical home, and Wattpad stays as the place readers discover the story.

- **Wattpad cross-posting:** each chapter in the CMS has "Copy for Wattpad", which copies the
  chapter as rich text (paragraphs, italics, scene breaks) with a note at the top selling
  what the blog does that Wattpad does not: no ads and no app, reading settings (sepia, dark,
  dyslexia-friendly font, text size), offline reading and EPUB downloads, for example "Read it
  ad-free, offline or as an ebook, with your own font and theme: <link>". If the author
  publishes on the blog first, the note says so ("new chapters arrive there first"), and the CMS
  reminds the author when a chapter is due on Wattpad. Pasted text carries no images, so a
  chapter's image has a download button beside it.
- **Measuring it:** the link carries the standard
  `utm_source=wattpad&utm_medium=referral&utm_campaign=<story>&utm_content=chapter-<n>`. The
  chapter page counts arrivals per `utm_source` per chapter (a counter, nothing about the
  reader) and its canonical URL drops the parameters, so the CMS shows how much traffic Wattpad
  sends without splitting the page's address. The chapter stores its Wattpad
  URL so the CMS can list which chapters are posted where.
- **Fediverse:** the blog's ActivityPub actor announces every chapter when it publishes, as an
  `Article` with the story and chapter title, the chapter summary and a link; a mature or
  explicit story's chapters carry `sensitive` and its rating and warnings as the content
  warning. Fediverse replies arrive in the comments moderation queue as held comments.
- **Main blog feed and home page:** chapters stay out of both. They appear in the story feeds,
  the sitemap, search, and a "Stories" link in the site navigation.

New abilities: `comments.create`, `comments.moderate`, `stories.write` in
`app/policies/abilities.ts`.

### 9. What changes in the blog's sign-in

The blog's sign-in was written for one editor. Opening it to readers changes these:

| Today                                                                                                                                                                | Change                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A login with no `next` lands on the CMS dashboard, which sends a guest to the feed                                                                                   | An admin lands on the dashboard; anyone else lands on the stories index                                                                                                                                                                                                 |
| The login page talks about CMS tools                                                                                                                                 | Its text covers readers, and names the page they came from                                                                                                                                                                                                              |
| Signing out wipes everything the browser holds for the site                                                                                                          | It stays, so a shared computer keeps nothing. Progress and settings are sent to the account first, and come back at the next sign-in                                                                                                                                    |
| `users.username` is unique, and the copy is refreshed only at sign-in, so a username given up by one reader and taken by another makes the second one's sign-in fail | Auth alone keeps usernames unique. The blog's copy drops the constraint, since an old copy can briefly repeat a name. `email` stays unique, and a stale row holding an address someone else now proved gives it up                                                      |
| `users.email` is refreshed only at sign-in, and a session lasts a year                                                                                               | Reply emails go to the blog's own copy, so someone who changed their address gets them at the old one until they sign in again. Chapter emails read the current address first, with `ManagementClient` from `@sdxc/auth` against the provider's `GET /api/subjects/:id` |
| `Users.forget` deletes a guest's row and looks only at posts                                                                                                         | It also deletes their `commenters` row, progress, settings and subscriptions. A comment with replies keeps its place as `[deleted]`, with no name, text or reason; one without replies goes                                                                             |
| `guest` holds no abilities                                                                                                                                           | `guest` gets `comments.create`; `comments.moderate` and `stories.write` stay with `admin`                                                                                                                                                                               |
| Post and chapter pages are cached and shared by everyone                                                                                                             | They stay so and hold nothing about the reader. Comments load in a frame, as below                                                                                                                                                                                      |

**Comments are Remix frames, and only a frame reloads.** The chapter page is cached at the edge
until a chapter changes and holds nothing that a comment changes. Its comments are a lazy `<Frame>`
whose fallback links to `…/comments`, the thread as a page of its own for a browser without
JavaScript. As the reader nears it, the frame loads the published thread (`?frame`), the same for
every reader, cached at the edge under the chapter's `comments:<id>` tag for a day at most, and
purged when a comment is published, edited, moderated or deleted. A reader who only reads never
runs the Worker for comments, and a new comment never purges the chapter.

- **Write a comment** and **Reply** reload that frame with the reader's version (`?frame&you`,
  `no-store`): the form or "Sign in to comment", their comments with Edit and Delete in place, the
  reply open, and the cursor in the box (`focus=compose` or `focus=reply:<id>`).
- **Every write reloads only its frame.** A form inside a thread posts through the frame (an island
  calls `handle.frame.reload` with the form's fields), and the server, seeing `X-Remix-Frame`, answers
  a 303 to the reader's version with the notice and the comment to bring into view
  (`&comment=<id>`). A refused comment comes back at once (422) with its text still in the box. The
  same form posted without the island is a plain `POST` that returns to the thread's page.
- A paragraph's thread is the same route for one block, a `<Frame>` inside the paragraph dialog,
  keyed by paragraph; a paragraph with no comments opens on the reader's version with the form.
- Paragraph counts come from a small response cached under the same tag; the page's script draws them
  as the buttons beside each paragraph.
- **Pages purge as narrowly as they can.** A chapter page carries its story's tag and its own; a save
  that keeps the chapter's number, title, slug, part, status and date purges only that chapter and
  the story's page, feed and ebooks (`story-index:<slug>`), since every other chapter page lists the
  chapter unchanged. Anything else purges the story.

The CMS's Users screen gains each person's trust and comments. "Manage account" links to
the provider's `/portal`, where a reader changes their address or deletes their account.

**In r3-auth, before comments open:** deploy the neutral usernames and the Turnstile check, with its
keys set. Google sign-in would help too, since most Wattpad readers are likely to have it; comments
do not wait for it.

## Consequences

- **Positive:** the story lives in the author's own database and domain, with no ads, and the
  same rows feed the pages, EPUB, feeds and search.
- **Positive:** comments with real moderation become available on every post.
- **Positive:** the author writes wherever they like and pastes each chapter in as Markdown; one
  import brings in everything written so far.
- **Negative:** paragraph comments and progress depend on the block diff keeping ids, which
  needs careful tests (typo fixes, split and merged paragraphs, reordering).
- **Positive:** the provider proves the address, so the blog stores no codes or comment sessions,
  readers can use a passkey, and bans and trust survive new browsers and IPs.
- **Positive:** the form appears only after a button press and an account costs a mailbox,
  so most spam bots never reach a comment at all.
- **Negative:** the first comment means leaving the page to sign in, which
  some readers will skip.
- **Negative:** comments depend on the provider being up. Reading does not.
- **Negative:** the blog now stores readers' email addresses, which brings deletion requests,
  a privacy page to keep accurate, and email deliverability to watch.
- **Negative:** a determined troll with many mailboxes still returns; first-comments-held,
  the IP hold after a ban and the circuit breaker contain it.
- **Negative:** Turnstile adds a third-party script, loaded only when the comment form opens.
- **Neutral:** ~79,000 block rows in D1, read one chapter (~900 rows) at a time and cached at
  the edge.

## Implementation Plan

1. **Storage and import:** migrations for stories, parts, chapters, blocks and images; models; the
   block diff with its tests; voices; `stories import` with the markers. Tag a copy of the
   manuscript with speakers and letters, review it, and import it as drafts.
2. **CMS:** Stories section, story and chapter pages, Markdown paste, cover and chapter image uploads,
   publishing the backlog, scheduling, preview. It comes before the public pages because a story needs
   its cover to be published.
3. **Reading:** story index, story page, chapter page with voices, letters, scene breaks and
   navigation, reader settings, progress, feeds,
   WebSub and EPUB jobs. Publish the story.
4. **Comments:** the sign-in changes in section 9 first; `@sdxc/blocked-terms`; the tables,
   privacy page, chapter and post comment sections behind the "Write a comment" button, the
   moderation layers and the CMS queue.
5. **Paragraph comments:** margin counts, the side panel and sheet, paragraph links.
6. **Following:** web push, email subscriptions, "Your stories".
7. **Kudos and distribution:** kudos, "Copy for Wattpad" with arrival counts, ActivityPub
   announcements.
8. **Story extras:** Who's who and Dracaena's correspondence.
9. **Polish:** offline reading, social cards per chapter, search over chapters, mature content
   interstitial.

## Alternatives Considered

- **A new post kind:** chapters need order, parts and per-paragraph ids; `post_meta` would need
  all three bolted on.
- **A separate app or a CMS split:** rebuilds feeds, search, auth and the CMS for one story.
- **A Wattpad-like platform for other writers:** the value is in this story's reading
  experience; multi-author publishing adds moderation and accounts at a scale this does not
  need.
- **Email codes sent by the blog itself:** the plan while the provider offered only GitHub. It
  would now be a second copy of the provider's code flow, without passkeys.
- **Signing in with Wattpad:** Wattpad offers no public OAuth or OpenID Connect sign-in.
- **A pen name kept by the blog:** a second profile to edit, and a reader would have a different name
  in each app. Fixing how Auth names new accounts solves the leak for every app.
- **Anonymous comments keyed on a cookie:** one step to comment, but bans and trust vanish with
  a cleared cookie, and replies cannot be emailed.
- **Visible bans:** a banned troll who sees the ban makes a new identity at once; a shadow ban
  keeps them writing into a page only they can see.
- **Paragraph ids by position:** any edit above a paragraph would move every comment below it.
- **One kudos per IP:** simplest to store, but every reader behind a shared address after the
  first would be refused, which on mobile networks can be thousands of people.
