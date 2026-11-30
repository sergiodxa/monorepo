---
title: Hesper Vane
headline: An author's home built like a small press, where serials are read in their own order, a chapter at a time, on the paper you choose
summary: The invented author Hesper Vane’s personal library, where serials with drawn covers read in their own order, beside short fiction, essays, shelves, notes and a workshop.
tagline: An author's home, read by the chapter
accent: "oklch(0.5 0.15 30)"
cover: home
shots:
  - id: home
    page: ""
    alt: The Hesper Vane front page on warm paper, the author's name set large over a row of rooms in small capitals, a short signed welcome, and The Weir at Hollin's dark green cover beside its first line.
  - id: serialising
    page: ""
    highlight: "[data-slot=hesper-vane-serialising]"
    alt: The Now serialising band, the tilted cover of The Weir at Hollin with its stepped weir and cinnabar lantern beside the opening line, the newest instalment and the date of Chapter Seven.
  - id: contents
    page: "library/the-weir-at-hollin"
    highlight: "[data-slot=hesper-vane-contents]"
    alt: The contents of The Weir at Hollin grouped into Part One and Part Two, the interlude indented and italic between Chapter Two and Chapter Three with a note on why it was published late, and Chapter Seven greyed as expected in December.
  - id: published
    page: "library/the-weir-at-hollin?order=published"
    highlight: "[data-slot=hesper-vane-contents]"
    alt: The same contents in order of publication, numbered one to seven by date, the interlude last with a note that it reads after Chapter Two.
  - id: chapter
    page: "library/the-weir-at-hollin/the-ledger-of-returns"
    alt: The interlude's chapter page, a track of seven bars showing three of seven in reading order, the title centred under its part, and an aside in a cinnabar rule explaining it is out of order on purpose.
  - id: settings
    page: "settings"
    highlight: "[data-slot=hesper-vane-settings]"
    alt: The reading settings form, size chips drawn as specimens of Aa, line lengths, papers shown in their own colours and faces in their own type, beside a specimen paragraph with a cinnabar drop cap.
  - id: shelf
    page: "reading"
    highlight: "[data-slot=hesper-vane-shelf]"
    alt: The Read this year shelf, five cloth spines of different heights and widths standing on a dark ledge with their titles running up the spine.
  - id: card
    page: "reading/the-unlit-coast"
    highlight: "[data-slot=hesper-vane-card]"
    alt: A typed library catalogue card for The Unlit Coast, ruled with a red margin line and a punched hole, surname first, with the author's note in cinnabar italic.
  - id: phone
    page: "library/the-weir-at-hollin/candlemas"
    viewport: phone
    alt: Chapter Four, Candlemas, on a phone, the position track above the title and the first line opening on a cinnabar drop cap and small capitals.
---

Hesper Vane is the home on the web of an invented author who writes novels in instalments, short fiction and essays, reads a great deal, and makes things in a shed: a typesetting program, a hand-bound almanac, a frost probe, cards for bell-ringers. Neither she nor her books exist. The site is a personal-site demo built from [@sdxc/ui](/api/ui) and [@sdxc/u](/api/u), drawn like a small press's list: laid paper, iron-gall ink, one cinnabar rule and an old-style serif, with every cover drawn in code.

It is the demo to read for a site whose centre is fiction. The library holds three serials, each with its own jacket, synopsis, status and contents grouped into parts, and a chapter reader that follows the story's own order whatever the calendar says, keeps your place, and sets the page the way you read, all without a script.

## The brief

A personal website is a home, not a blog with extra sections. The brief for this one asked for the home of an author of fiction and nonfiction with other creative and technical interests, and for a complete serialized-fiction reading experience inside it: a library, original covers, synopses and metadata, genres and publication status, a chapter index, dedicated chapter pages with previous and next, reading progress, comfortable typography and reading preferences. One rule mattered more than the rest: chapters follow narrative order, independent of when they were published.

The art direction was literary and editorial. Independent publishers, literary magazines and personal libraries, never an online bookstore or a fan-fiction platform. So there are no cards with ratings on the home, no "start your free trial", no infinite feed. The house has rooms (the library, short fiction, the study's essays, a reading room, a commonplace book, a workshop, an about and a now page) and each room keeps its own content model and its own layout.

## A front room, not a feed

The home opens with the author's name set large like a title page, a fleuron, and the rooms as one row of small capitals. Under it is a short welcome, written as a letter and signed. Then the serial on the go takes the page: its cover large and slightly turned, as a book lies on a table, beside its first line as a pull quote, the second paragraph of its synopsis, the newest instalment and the date the next one is expected.

![The Now serialising band, the tilted cover of The Weir at Hollin with its stepped weir and cinnabar lantern beside the opening line, the newest instalment and the date of Chapter Seven](/showcase/hesper-vane/serialising.webp "The serial on the go leads the front room, with its first line rather than a pitch.")

Below it every room is introduced by what is newest or most loved in it, each in a different shape: the library face out on one ledge, essays as a dated contents list beside the commonplace book's latest entries in a narrower column, the nightstand's spines beside the latest review, the workshop as four numbered labels. Last comes "Lately, around the house", a record of what changed across every room. It is there as a record, never as the way in.

## Two honest orders

Each story's page puts the jacket and a short table of facts in a sticky column, and the title, strap, genres, synopsis and status note beside it. A band offers the ways in: begin at Chapter One, or read the newest. A reader who kept their place sees "Continue where you left off" first. A short note says what kind of book it is before the reader commits to it.

The contents are a printed book's contents page: parts as headings in small capitals, chapters ruled beneath with their date and reading time on the right. The Weir at Hollin has an interlude, the ledger the heroine opens at the end of Chapter Two, which the author published six weeks after Chapter Six. In reading order it sits where it belongs, indented and set in italic, with a note saying why it went out late.

![The contents of The Weir at Hollin grouped into Part One and Part Two, the interlude indented and italic between Chapter Two and Chapter Three with a note on why it was published late, and Chapter Seven greyed as expected in December](/showcase/hesper-vane/contents.webp "Reading order is the book; the interlude sits where it is read, with a note on when it came out.")

A switch above the list shows the other order honestly. `?order=published` lists every instalment by date, numbered, and any chapter that moved says which one it reads after. Nothing in one order is derived from the other: each chapter records its part and position, and separately its publication date.

![The same contents in order of publication, numbered one to seven by date, the interlude last with a note that it reads after Chapter Two](/showcase/hesper-vane/published.webp "The record of publication, kept beside the book rather than replacing it.")

## A reader that sets the page

A chapter page drops the large masthead for a slim one, so the page opens on the text. A hairline of cinnabar across the top of the window fills as you scroll, driven by the browser's scroll timeline, with no script, and it stays hidden where that is unsupported. Under the breadcrumb, a track of one bar per chapter shows where you are in reading order, each bar a link, the ones behind you filled. The interlude's page says, in an aside, that it is out of order on purpose.

![The interlude's chapter page, a track of seven bars showing three of seven in reading order, the title centred under its part, and an aside in a cinnabar rule explaining it is out of order on purpose](/showcase/hesper-vane/chapter.webp "Position in the story is the track, never the calendar.")

The prose is set as a book page: paragraphs indented rather than spaced, the first opening on a cinnabar drop cap and a line of small capitals, section breaks as an asterism, hyphenation on. At the end, a "Keep my place here" button and the previous and next chapters in the story's own order, through the kit's `Pager`.

The reading settings fold under the title in a native disclosure and live on their own page too: size, line length, paper (white, sepia, night, or the device's own) and face. Each choice is a radio button drawn as a specimen of itself: the papers in their colours, the faces in their type, the sizes as Aa at that size. It is one POST form. The settings apply to every chapter, story and essay, and the paper to the whole house.

![The reading settings form, size chips drawn as specimens of Aa, line lengths, papers shown in their own colours and faces in their own type, beside a specimen paragraph with a cinnabar drop cap](/showcase/hesper-vane/settings.webp "Every option is a specimen of what it does.")

The site reads both choices from cookies it lists, `hv-reader` and `hv-place`, so the cached copy of a page is kept per value and no reader gets another's settings. Each post answers with a `303` that sets its cookie (scoped to the site's path, `SameSite=Lax`, `HttpOnly`, kept for a year) and lands back on the same page with a one-line acknowledgement. Keeping your place turns the button into "Your place is kept here", and the library, the story's page and the front room then offer to continue at that chapter.

## A reading room with real shelves

The reading room groups books by where they live in the house: the nightstand, the year's finished books, the ones that never leave the desk. Each shelf is a row of cloth spines standing on a ledge. Height follows the edition and width the page count, the title runs up the spine, and when the row wraps on a phone each new row lands on its own ledge, because the ledge is painted on a background the rows align to.

![The Read this year shelf, five cloth spines of different heights and widths standing on a dark ledge with their titles running up the spine](/showcase/hesper-vane/shelf.webp "Spines vary in height and width like the books they stand for.")

Every book opens on a typed catalogue card, surname first, with a red margin line and a punched hole, and the author's note on why she keeps it in her own colour. A reviewed book's review follows the card, with its stars through the kit's `Rating`.

![A typed library catalogue card for The Unlit Coast, ruled with a red margin line and a punched hole, surname first, with the author's note in cinnabar italic](/showcase/hesper-vane/card.webp "A book's page starts where a library's did: on a card.")

## The rest of the house

Short fiction stands as chapbooks, each with where it first appeared, and reads on one page in the reader's settings. Essays are a contents list with a topic filter that is a plain link. The commonplace book sets each kind of entry its own way: a thought in roman, a quotation in italic with its source, a list run in, the date and kind in the margin. The workshop lists projects as labels on a bench, by status, each with a write-up and the tools it took. Now is a page rewritten in place. Search reads the full text of every room with a GET form and shows the passage each match was found in. The 404 says the page was misfiled and offers the search and every room.

On a phone the masthead's rooms wrap to two centred lines, the catalogue and the reading room stack, and a chapter keeps its measure, its drop cap and its position track.

![Chapter Four, Candlemas, on a phone, the position track above the title and the first line opening on a cinnabar drop cap and small capitals](/showcase/hesper-vane/phone.webp "On a phone the chapter keeps its measure, drop cap and place.")

## Takes after

- [robinsloan.com](https://www.robinsloan.com/) for fiction, nonfiction and software side by side on one author's site, and for treating a serial's publication as part of the work.
- [maggieappleton.com](https://maggieappleton.com/) for a taxonomy where each kind of writing gets its own shape instead of one post type.
- [taniarascia.com](https://www.taniarascia.com/) for curated shelves of reading kept beside technical writing.
- [carolynyoo.com](https://www.carolynyoo.com/) and her essay on [making a website feel like home](https://cyoo.substack.com/p/making-my-website-feel-like-home) for warm paper, analogue texture and the sense of a personal room.
